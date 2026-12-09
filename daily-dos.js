import { campusDay, shiftDay } from './calendar-model.js';
import { invitationFrom, invitationReply } from './inbox-events.js';

const DAILY_KEY='persona-daily-dos-v1';
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function dailyChatAnswer(state,question,previousIds=[]){
  const norm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const q=norm(question).replace(/\bmails?\b/g,'emails'),day=campusDay(),items=state.items;
  const explicit=/\b(daily dos?|daily to dos?|to do|todos?|tasks?|inbox|emails?|messages?|notifications?|notices?|alerts?|anything urgent|needs? my attention|on my to do list|suggested repl(?:y|ies)|unread|what (?:should|do) i (?:do|have to do) today|what(?:s| is) (?:left|pending)|what have i (?:done|completed))\b/.test(q);
  const follow=previousIds.length&&/^(?:(?:show|give|tell) (?:me )?)?(?:more|details|more details|suggested reply|reply|what should i reply(?: to (?:it|that))?|what about (?:it|that|those|them)|is (?:it|that) urgent|are (?:those|they) done)(?: please)?$/.test(q);
  const terms=q.split(' ').filter(t=>t.length>2&&!['what','does','did','say','said','tell','about','from','with','have','show','this','that','reply','email','message','the','for','and','please','suggested','details','more','read','task','tasks','today'].includes(t));
  const searchText=q.match(/\b(?:emails?|inbox|messages?|notes?)\s+(?:(?:for|about|mentioning|from|on|regarding)\s+)(.+)$/)?.[1];
  const ignored=new Set(['any','are','can','you','does','there','that','this','did','have','mine','please','they','tell','need','should','what','bring','the','for','and','from','about']);
  const wanted=(searchText||'').split(' ').filter(t=>t.length>2&&!ignored.has(t));
  const scored=items.filter(i=>i.date<=day).map(i=>{const title=norm(i.subject+' '+i.sender).split(' '),body=norm(i.body).split(' ');
    return {i,score:wanted.length?wanted.reduce((n,t)=>n+(title.includes(t)?3:body.includes(t)?1:0),0):terms.filter(t=>title.includes(t)).length};
  });
  const best=Math.max(0,...scored.map(x=>x.score));
  const named=(best>=2||best>0&&(wanted.length||/\b(say|said|reply|from|about|ask|bring)\b/.test(q)))?scored.filter(x=>x.score===best).map(x=>x.i):[];
  if(!/daily dos?/.test(q) && (/\b(email address|contact|password|set up email|access email|email account|email login|who (?:should|can|do) i email|how (?:can|do) i email|write (?:an? )?email to|draft (?:an? )?email to|things to do|there to do|what to do (?:on campus|tonight))\b/.test(q) || /\bto do\b/.test(q) && !/\b(?:my |daily )to do|to do (?:list|today)|what (?:do|should) i (?:have to )?do/.test(q)))return null;
  if(!explicit&&!follow&&!(named.length&&/\b(say|said|reply|sent|remind|ask|bring)\b/.test(q)))return null;
  const base={localOnly:true,sample:false,badge:"Daily Do's",placeIds:[],links:[],dailyItemIds:[],dailyContext:[],followups:['What are my pending tasks?','Show unread emails','Any university notices?']};
  if(/\b(connect|connected|sync)\b/.test(q)&&/\b(gmail|outlook|slack|account|inbox|email)\b/.test(q)&&!named.length)return {...base,title:'Bring an email into Persona',sections:[{body:'Daily Do’s searches messages saved in this app. Paste an email from your account to include it here. Replies are recorded on this device.'}],agentActions:[{id:'inbox:add',type:'inbox-add',label:'Add an email',data:{}}]};
  let matches=named.length||wanted.length?named:follow?items.filter(i=>previousIds.includes(i.id)):items.filter(i=>i.date<=day);
  if(!named.length){if(/\btomorrow\b/.test(q))matches=items.filter(i=>i.date===shiftDay(day,1));else if(/\b(next week|future)\b/.test(q))matches=items.filter(i=>i.date>day);}
  const completed=/\b(done|completed|handled|replied|sent replies)\b/.test(q),unread=/\b(unread)\b/.test(q);
  if(completed)matches=matches.filter(i=>i.status==='done');else if(!named.length&&!follow&&!/\b(all|everything|history)\b/.test(q))matches=matches.filter(i=>i.status==='pending');
  if(unread)matches=matches.filter(i=>i.kind!=='task'&&!i.read);
  if(/\b(tasks?|to do list|todo list)\b/.test(q))matches=matches.filter(i=>i.kind==='task');
  if(/\b(emails?|messages?|inbox)\b/.test(q))matches=matches.filter(i=>i.kind==='email'||i.kind==='message');
  if(/\b(notices?|alerts?|notifications?|university updates)\b/.test(q))matches=matches.filter(i=>i.kind==='notification');
  if(/\b(urgent|important|priority)\b/.test(q))matches=matches.filter(i=>i.priority==='high');
  if(/\b(overdue|yesterday)\b/.test(q))matches=matches.filter(i=>i.date<day);
  if(!matches.length)return {...base,title:'No matching Daily Do\'s items',sections:[{body:'There are no matching items in your current workspace. Ask for all Daily Do\'s items or add more in the Daily Do\'s tab.'}]};
  const shown=matches.slice(0,20),reply=/\b(reply|replies|respond|response|draft)\b/.test(q),action=/\b(send|complete|mark|delete|ignore|dismiss|handle)\b/.test(q);
  const sections=[{body:`${matches.length} matching ${matches.length===1?'item':'items'} in your workspace.${matches.length>20?' Showing the first 20.':''}${action?' Open the item below to review and take action. No item was changed by this question.':''}`}];
  if(shown.length===1||named.length||reply){for(const i of shown){sections.push({heading:i.subject,body:i.body,facts:[['From',i.sender],['Date',i.date],['Status',i.status==='done'?'Handled':i.read?'Pending':'Pending / unread'],...(i.startTime?[['Time',`${i.startTime} - ${i.endTime} (Grinnell time)`]]:[]),...(i.location?[['Location',i.location]]:[])]});if(i.sentReply)sections.push({heading:'Recorded reply',body:i.sentReply});else if(i.reply)sections.push({heading:'Suggested reply',body:i.reply});}}
  else sections.push({table:{columns:['Item','From','Type','Date','Status'],rows:shown.map(i=>[i.subject,i.sender,i.kind,i.date,i.status==='done'?'Handled':i.kind==='task'?'Pending':i.read?'Read / pending':'Unread'])}});
  if(reply)sections.push({body:'Replies can be reviewed and edited in Daily Do\'s. They are recorded in this app; no external account is connected.'});
  return {...base,title:shown.length===1?shown[0].subject:'Your Daily Do\'s',sections,dailyItems:shown.filter(i=>i.status==='pending').map(i=>({id:i.id,subject:i.subject})),dailyItemIds:shown.filter(i=>i.status==='pending').map(i=>i.id),dailyContext:shown.map(i=>i.id)};
}
function campusInvitations(day) {
  const invitations = [
    ['build','Computing club','Creative coding studio','Bring a laptop and build a small interactive artwork with other students.',1,'17:00','18:00','Noyce Science Center'],
    ['prairie','Campus volunteers','Prairie volunteer walk','Join us outdoors for a guided walk and a habitat cleanup.',2,'10:00','11:30','Rosenfield Center'],
    ['zines','Student writers','Poetry and zine night','Bring a poem or a sketch to trade with other writers and artists.',3,'18:30','19:30','Burling Library']
  ];
  return invitations.map(([key,sender,title,activity,offset,startTime,endTime,location]) => {
    const date = shiftDay(day,offset);
    return {id:'invite-'+key+'-'+day, date:day, kind:'email', sender, subject:title,
      body:activity+' You’re invited on '+date+' from '+startTime+' to '+endTime+' at '+location+'.',
      invitation:{title,date,startTime,endTime,location},reply:'Thanks for the invitation to '+title+'! Is there anything I should bring or sign up for beforehand?',
      status:'pending',priority:'normal',action:'reply',time:'Today'};
  });
}
export function dailySeed(day=campusDay()) {
  return {version:1,invitationEdition:1,autoReply:false,items:[
    {id:'adviser-'+day,date:day,kind:'email',sender:'Academic adviser',subject:'Confirm our afternoon check-in',body:'Can you join a check-in today from 3:30 to 4:00 pm? Bring your course questions. We will meet at the advising office.',time:'09:15',priority:'high',action:'reply-book',startTime:'15:30',endTime:'16:00',location:'Advising office',reply:'Thank you for the invitation. I can join the check-in from 3:30 to 4:00 pm and will bring my course questions.',status:'pending'},
    {id:'project-'+day,date:day,kind:'email',sender:'Project group',subject:'Your slides for the project meeting',body:'Please prepare your two slides before our next group meeting. Let us know that you have seen this so we can plan the review.',time:'09:40',priority:'normal',action:'reply',reply:'Thanks for the reminder. I have seen your message and added preparing my two slides to my task list.',task:'Prepare two project slides',status:'pending'},
    {id:'library-'+day,date:day,kind:'notification',sender:'Library',subject:'Return your library book',body:'A book is due today. Set aside a moment to return it or check renewal options with the library.',time:'10:05',priority:'high',action:'task',task:'Return or renew library book',status:'pending'},
    {id:'club-'+day,date:day,kind:'email',sender:'Music club',subject:'Interested in an evening jam?',body:'We are gathering at 6 pm tomorrow for a music jam in Bucksbaum Arts Center. Bring an instrument or come to listen. We finish at 7 pm.',invitation:{title:'Evening music jam',date:shiftDay(day,1),startTime:'18:00',endTime:'19:00',location:'Bucksbaum Arts Center'},time:'10:20',priority:'normal',action:'reply',reply:'Thanks for inviting me! Is there a particular room where we should meet?',status:'pending'},
    {id:'reading-'+day,date:day,kind:'task',sender:'Your planner',subject:'Read before your next class',body:'Spend 25 minutes on your assigned reading and note one question to discuss.',time:'Today',priority:'normal',action:'complete',status:'pending'},
    ...campusInvitations(day)
  ],activity:[]};
}
export function setupDailyDos({getCalendar,saveCalendar,removeCalendar=()=>false,placeFor=()=>null,openCalendar,toast,getReminders=()=>[],completeReminder=()=>false}) {
  const root=document.querySelector('#daily-view');
  let state=dailySeed(),selected=null,working=new Set(),steps=new Map(),skipped=new Set();
  try{
    const saved=JSON.parse(localStorage.getItem(DAILY_KEY));
    if(saved?.version===1&&Array.isArray(saved.items)&&Array.isArray(saved.activity)){
      state=saved;
      if(!state.invitationEdition && state.items.some(i=>/^adviser-\d{4}-\d{2}-\d{2}$/.test(i.id))){
        state.items.push(...campusInvitations(campusDay()).filter(invite=>!state.items.some(i=>i.id===invite.id)));
        state.invitationEdition=1;
        localStorage.setItem(DAILY_KEY,JSON.stringify(state));
      }
    }else localStorage.setItem(DAILY_KEY,JSON.stringify(state));
  }catch{/* A search can still use the in-memory inbox. */}
  function commit(change){const next=structuredClone(state);change(next);try{localStorage.setItem(DAILY_KEY,JSON.stringify(next));state=next;return true;}catch{toast('Could not save Daily Do\u2019s. Check browser storage and retry.');return false;}}
  function log(next,item,text){next.activity.unshift({id:crypto.randomUUID(),itemId:item.id,text,time:new Date().toISOString()});next.activity=next.activity.slice(0,100);}
  const due=i=>i.date<=campusDay();
  const outstanding=i=>due(i)&&i.status==='pending';
  const replyable=i=>i.kind==='email'||i.kind==='message';
  // ---- Agent plan: what Persona understood and what it will do, built only from the item's own data.
  const choices=new Map();let progress=null,receipt=null,receiptTimer=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const initials=s=>String(s||'?').replace(/^your\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'?';
  const kindLabel=i=>i.source||(i.journeyId?'Reminder':i.kind==='email'?'Email':i.kind==='message'?'Message':i.kind==='task'?'Task':'College notice');
  const kindClass=i=>i.journeyId?'reminder':(i.invitation||i.action==='reply-book')?'event':i.kind==='notification'?'notice':i.kind==='task'?'task':'email';
  const time12=t=>{if(!/^\d\d:\d\d$/.test(t||''))return t||'';const [h,m]=t.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'pm':'am'}`;};
  const range=(a,b)=>`${time12(a)}–${time12(b)}`;
  const dayName=d=>{const today=campusDay();if(d===today)return 'today';if(d===shiftDay(today,1))return 'tomorrow';const t=new Date(d+'T12:00:00');return isNaN(t)?d:t.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});};
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  function eventsFor(i){
    if(i.action==='reply-book'&&i.startTime&&i.endTime)return [{key:'book',event:{id:'daily-'+i.id,title:'Adviser check-in',date:i.date,startTime:i.startTime,endTime:i.endTime,location:i.location,kind:'personal',sample:false}}];
    const v=i.invitation;if(v?.date&&/^\d\d:\d\d$/.test(v.startTime||'')&&/^\d\d:\d\d$/.test(v.endTime||'')&&v.endTime>v.startTime)return [{key:'event',event:{id:'daily-event-'+i.id,title:v.title||i.subject,date:v.date,startTime:v.startTime,endTime:v.endTime,location:v.location||'',kind:'personal',sample:false}}];
    return [];
  }
  const clash=e=>getCalendar().find(c=>c.id!==e.id&&c.date===e.date&&c.startTime<e.endTime&&e.startTime<c.endTime);
  function planFor(i){
    const pick=choices.get(i.id)||{};
    const steps=[{key:'main',fixed:true,on:true,label:i.journeyId?'Mark this reminder done':replyable(i)?'Send your reply':i.kind==='task'?'Mark this task complete':'Mark this notice as read'}];
    for(const {key,event} of eventsFor(i)){const c=clash(event);steps.push({key,event,clash:c,on:pick[key]??key==='book',label:key==='book'?`Block ${range(event.startTime,event.endTime)} ${dayName(event.date)} on your calendar`:`Add “${event.title}” to your calendar`,detail:`${cap(dayName(event.date))} · ${range(event.startTime,event.endTime)}${event.location?' · '+event.location:''}`});}
    if(i.task)steps.push({key:'task',on:pick.task??replyable(i),label:`Add task “${i.task}”`});
    return steps;
  }
  function readFor(i,steps){
    const ev=steps.find(s=>s.event);
    if(i.journeyId)return 'A reminder from your Journey. Mark it done when it is finished.';
    if(ev)return `${i.sender} wants you at “${ev.event.title}” ${dayName(ev.event.date)}. ${ev.clash?`It runs into ${ev.clash.title}, so check before you confirm. `:'Your calendar is clear for it. '}I drafted a reply.`;
    if(replyable(i)&&i.task)return `${i.sender} is asking you to ${i.task.charAt(0).toLowerCase()+i.task.slice(1)}. I drafted a reply and can add it to your tasks.`;
    if(replyable(i))return `${i.sender} is waiting to hear back. I drafted a reply you can edit.`;
    if(i.kind==='notification')return i.task?`A heads-up from ${i.sender}. Suggested follow-up: ${i.task.charAt(0).toLowerCase()+i.task.slice(1)}.`:`A heads-up from ${i.sender}. Nothing to send, just mark it read.`;
    return `On your list for today${i.priority==='high'?' and marked urgent':''}.`;
  }
  function primaryLabel(i,steps){
    const on=k=>steps.some(s=>s.key===k&&s.on),parts=[i.journeyId?'Mark done':replyable(i)?'Send reply':i.kind==='task'?'Complete':'Mark read'];
    if(on('book'))parts.push('book');if(on('event'))parts.push('add event');if(on('task'))parts.push('add task');
    return parts.length>2?parts.slice(0,-1).join(', ')+' & '+parts.at(-1):parts.join(' & ');
  }
  // ---- Phase 2 presentation: docket header, ticket stubs, list view and the "done today" ledger.
  let view='focus';
  const chicago=(opts,t=new Date())=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',...opts}).format(t);
  const chicagoDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
  const longDate=()=>chicago({weekday:'long',month:'long',day:'numeric'});
  const actionWord=i=>i.journeyId?'Done':eventsFor(i).length?'RSVP':replyable(i)?'Reply':i.kind==='task'?'Complete':'Read';
  function stepHtml(i,s,busy){
    const status=s.event?`<span class="agent-free ${s.clash?'clash':''}">${s.clash?`Clashes with ${clean(s.clash.title)}, ${range(s.clash.startTime,s.clash.endTime)}`:'Free at that time'}</span>`:'';
    const body=`<strong>${clean(s.label)}</strong>${status}`;
    if(s.key==='main')return `<li class="agent-step on fixed"><span class="agent-tick" aria-hidden="true">✓</span><div class="agent-step-body">${body}${replyable(i)?`<textarea id="daily-reply" aria-label="Suggested reply" rows="3" maxlength="3000" ${busy?'readonly':''}>${clean(i.reply||'')}</textarea><small class="agent-note">Edit freely. Recorded on this device; no email leaves Persona.</small>`:''}</div></li>`;
    return `<li class="agent-step ${s.on?'on':''}"><label><input type="checkbox" data-step-toggle="${s.key}" ${s.on?'checked':''} ${busy?'disabled':''}><span class="agent-tick" aria-hidden="true">✓</span><span class="agent-step-body">${body}</span></label></li>`;
  }
  function receiptHtml(){
    if(!receipt)return '';
    return `<div class="agent-receipt" role="status"><div><strong>Done · ${clean(receipt.title)}</strong><p>${receipt.lines.map(clean).join(' · ')}</p>${receipt.note?`<small>${clean(receipt.note)}</small>`:''}</div>${receipt.undo?'<button class="agent-undo" data-daily="undo">Undo</button>':''}</div>`;
  }
  function showReceipt(next){clearTimeout(receiptTimer);receipt=next;receiptTimer=setTimeout(()=>{receipt=null;root.querySelector('.agent-receipt')?.remove();},7000);}
  // A minimal day strip (7 am–11 pm): existing blocks in grey, the invitation outlined.
  function stripHtml(e,c){
    const start=7*60,span=16*60,pos=t=>{const [h,m]=t.split(':').map(Number);return Math.max(0,Math.min(100,(h*60+m-start)/span*100));};
    const busy=getCalendar().filter(b=>b.date===e.date&&b.id!==e.id&&b.startTime&&b.endTime);
    const bar=(a,b,cls,title)=>`<i class="${cls}" style="left:${pos(a).toFixed(2)}%;width:${Math.max(.8,pos(b)-pos(a)).toFixed(2)}%" title="${clean(title)}"></i>`;
    const label=`${cap(dayName(e.date))}, 7 am to 11 pm: ${busy.length} existing ${busy.length===1?'block':'blocks'}${c?'; the invitation overlaps one':''}`;
    return `<div class="dd-strip" role="img" aria-label="${clean(label)}"><div class="dd-strip-track">${busy.map(b=>bar(b.startTime,b.endTime,'busy',`${b.title}, ${range(b.startTime,b.endTime)}`)).join('')}${bar(e.startTime,e.endTime,'slot'+(c?' clash':''),`${e.title}, ${range(e.startTime,e.endTime)}`)}</div><div class="dd-strip-scale" aria-hidden="true">${[9,12,15,18,21].map(h=>`<span style="left:${((h*60-start)/span*100).toFixed(2)}%">${h%12||12}${h<12?'a':'p'}</span>`).join('')}</div></div>`;
  }
  function ticketHtml(s){
    const e=s.event,d=new Date(e.date+'T12:00:00'),place=e.location?placeFor(e.location):null;
    if(isNaN(d))return '';
    return `<div class="dd-ticket ${s.clash?'clash':''}"><div class="dd-ticket-date" aria-hidden="true"><span>${d.toLocaleDateString('en-US',{weekday:'short'})}</span><strong>${d.getDate()}</strong><span>${d.toLocaleDateString('en-US',{month:'short'})}</span></div><div class="dd-ticket-body"><p class="dd-ticket-when"><strong>${range(e.startTime,e.endTime)}</strong> · ${clean(cap(dayName(e.date)))}</p>${e.location?`<p class="dd-ticket-where">${clean(e.location)}${place?` <button class="dd-ticket-link" data-campus-destination="${clean(place)}">Directions</button>`:''}</p>`:''}${stripHtml(e,s.clash)}</div></div>`;
  }
  function headHtml(all,queue){
    const day=campusDay(),open=all.filter(outstanding),done=state.items.filter(i=>i.status==='done'&&i.date===day).length,total=open.length+done;
    const urgent=open.filter(i=>i.priority==='high').length,drafts=open.filter(i=>replyable(i)&&i.reply).length,timed=open.filter(i=>eventsFor(i).length).length,later=open.length-queue.length;
    const facts=open.length?[done&&`${done} done`,`${open.length} left`,urgent&&`${urgent} urgent`,drafts&&`${drafts} ${drafts===1?'reply':'replies'} drafted`,timed&&`${timed} with a time`,later&&`${later} set aside`].filter(Boolean):[done?`All ${done} handled`:'Nothing waiting'];
    const segs=[...Array(Math.min(done,30)).fill('done'),...queue.map(i=>i.id===selected&&view==='focus'?'now':'open'),...Array(later).fill('later')].slice(0,30);
    return `<header class="dd-head"><div class="dd-head-row"><div><p class="dd-date">${clean(longDate())}</p><h1>Daily Do's</h1></div><div class="dd-tools"><div class="dd-switch" role="group" aria-label="Daily Do's view"><button data-view="focus" aria-pressed="${view==='focus'}">Focus</button><button data-view="list" aria-pressed="${view==='list'}">List</button></div><div class="dd-menu"><button class="dd-menu-toggle" data-menu aria-label="More options" aria-expanded="false" aria-controls="dd-menu-pop"><span aria-hidden="true">···</span></button><div class="dd-menu-pop" id="dd-menu-pop" hidden><button data-daily="generate" ${working.size?'disabled':''}>Generate more</button><button data-daily="import">Add an email</button><p>These messages live on this device. Paste an email from Gmail or Outlook to include it. Replies are recorded here and never sent.</p></div></div></div></div>${total?`<div class="dd-tally" role="img" aria-label="${done} of ${total} handled today">${segs.map(s=>`<i class="${s}"></i>`).join('')}</div>`:''}<p class="dd-summary">${facts.map(clean).join(' · ')}</p></header>`;
  }
  function ledgerHtml(){
    const day=campusDay(),rows=state.activity.filter(a=>{try{return chicagoDay(a.time)===day;}catch{return false;}});
    if(!rows.length)return '';
    return `<section class="dd-ledger" aria-label="Done today"><header><strong>Done today</strong><span>${clean(longDate())}</span></header><ol>${rows.map(a=>`<li><time>${clean(chicago({hour:'numeric',minute:'2-digit'},new Date(a.time)))}</time><span>${clean(a.text)}</span></li>`).join('')}</ol><footer><span>${rows.length} ${rows.length===1?'entry':'entries'}</span><span>Kept on this device</span></footer></section>`;
  }
  function rowHtml(i){
    const timed=/^\d\d:\d\d$/.test(i.time||'');
    return `<li><button class="dd-row kind-${kindClass(i)}" data-open-item="${clean(i.id)}"><span class="dd-row-time ${timed?'':'untimed'}">${clean(timed?i.time:kindLabel(i))}</span><span class="dd-row-main"><strong>${clean(i.subject)}</strong><small>${clean(i.sender)}${i.priority==='high'?' · <em>urgent</em>':''}</small></span><span class="dd-row-act">${actionWord(i)}</span></button></li>`;
  }
  function listHtml(queue,laterItems){
    const groups=[['Invitations',i=>eventsFor(i).length>0],['Needs a reply',i=>replyable(i)],['Notices',i=>i.kind==='notification'&&!i.journeyId],['Tasks & reminders',()=>true]];
    const bucket=new Map(groups.map(([t])=>[t,[]]));for(const i of queue)bucket.get(groups.find(([,f])=>f(i))[0]).push(i);
    const section=(title,rows,cls='')=>rows.length?`<section class="dd-group ${cls}"><h2>${title}<span>${rows.length}</span></h2><ol>${rows.map(rowHtml).join('')}</ol></section>`:'';
    const html=[...bucket].map(([t,rows])=>section(t,rows)).join('')+section('Set aside',laterItems,'later');
    return `<div class="dd-list">${html||'<p class="dd-list-empty">Nothing waiting. Use the ··· menu to add an email or generate more.</p>'}</div>${ledgerHtml()}`;
  }
  function focusHtml(i,steps,busy,running){
    if(!i)return `<div class="daily-deck-empty agent-empty"><h2>All caught up.</h2><p>Nothing needs you right now.</p>${skipped.size?'<button class="subtle-button" data-daily="review">Review skipped items</button>':''}</div>${ledgerHtml()}`;
    const ev=steps.find(s=>s.event);
    return `<article class="daily-swipe-card agent-card kind-${kindClass(i)}" tabindex="0" aria-label="${clean(i.subject)}">
        <div class="agent-card-head"><span class="agent-avatar" aria-hidden="true">${clean(initials(i.sender))}</span><div class="agent-who"><p class="daily-card-sender">${clean(i.sender)}</p><span>${clean(kindLabel(i))} · ${clean(i.time||'Today')}</span></div>${i.priority==='high'?'<span class="agent-urgent">Urgent</span>':''}</div>
        <h2>${clean(i.subject)}</h2>
        <p class="daily-card-summary">${clean(i.summary||i.body)}</p>
        ${ev?ticketHtml(ev):''}
        <p class="dd-note"><span>Persona</span>${clean(readFor(i,steps))}</p>
        ${running?`<section class="agent-plan running" aria-label="Persona is working"><h3>Working on it</h3><ol class="agent-progress" role="status">${progress.steps.map(s=>`<li class="${s.state}"><span class="agent-tick" aria-hidden="true">${s.state==='done'?'✓':s.state==='failed'?'!':''}</span>${clean(s.label)}</li>`).join('')}</ol></section>`
        :`<section class="agent-plan" aria-label="Persona’s plan"><h3>Persona will</h3><ol>${steps.map(s=>stepHtml(i,s,busy)).join('')}</ol></section>`}
      </article>
      <div class="daily-swipe-controls agent-actions"><button class="agent-later" data-daily="skip" aria-label="Ignore for now" ${busy?'disabled':''}><span aria-hidden="true">←</span> Later</button>
        <div class="agent-extras">${replyable(i)&&!i.journeyId?`<button class="agent-link" data-daily="open" data-id="${clean(i.id)}">Open email</button>`:''}<button class="agent-link" data-question="${clean(i.question||(i.journeyId?'Show my important dates':`What did ${i.sender} say?`))}" ${busy?'disabled':''}>Ask Persona</button></div>
        <button class="agent-go" data-daily="handle" data-id="${clean(i.id)}" aria-label="${i.journeyId?'Mark as read':replyable(i)?'Send suggested reply':i.kind==='task'?'Complete task':'Mark as read'}" ${busy?'disabled':''}>${clean(primaryLabel(i,steps))} <span aria-hidden="true">→</span></button></div>`;
  }
  function render(){
    const all=[...state.items,...getReminders()],queue=all.filter(i=>outstanding(i)&&!skipped.has(i.id)),laterItems=all.filter(i=>outstanding(i)&&skipped.has(i.id));
    const i=queue.find(i=>i.id===selected)||queue[0];selected=i?.id||null;
    const busy=working.size>0,steps=i?planFor(i):[],running=progress&&progress.id===i?.id;
    root.innerHTML=headHtml(all,queue)+receiptHtml()+(view==='list'?listHtml(queue,laterItems):focusHtml(i,steps,busy,running));
    const reply=root.querySelector('#daily-reply');if(reply)grow(reply);
  }
  const grow=el=>{el.style.height='auto';el.style.height=Math.min(260,el.scrollHeight+2)+'px';};
  function skip(){if(working.size||!selected)return;if(!getReminders().some(i=>i.id===selected)&&!commit(n=>{n.items.find(i=>i.id===selected).read=false;}))return;skipped.add(selected);selected=null;render();}
  // Touch gestures belong to the card, never to its editable reply.
  let gesture=null;
  root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||working.size||e.target.closest('textarea,button,a,input,label')||!e.target.closest('.daily-swipe-card'))return;
    gesture={x:e.clientX,y:e.clientY,id:e.pointerId,card:e.target.closest('.daily-swipe-card')};
  });
  root.addEventListener('pointermove',e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
    if(Math.abs(y)>Math.abs(x)+16){gesture.card.style.transform='';gesture=null;return;}
    gesture.card.style.transform=`translateX(${Math.max(-90,Math.min(90,x))}px) rotate(${x/50}deg)`;
  });
  root.addEventListener('pointerup',e=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
    gesture.card.style.transform='';gesture=null;
    if(Math.abs(x)<65||Math.abs(x)<Math.abs(y)*1.3)return;
    if(x>0)void handle(selected);else skip();
  });
  root.addEventListener('pointercancel',()=>{if(gesture)gesture.card.style.transform='';gesture=null;});
  root.addEventListener('keydown',e=>{
    const pop=root.querySelector('#dd-menu-pop');
    if(e.key==='Escape'&&pop&&!pop.hidden){pop.hidden=true;const t=root.querySelector('[data-menu]');t.setAttribute('aria-expanded','false');t.focus();return;}
    if(e.target.closest('textarea,input,button,summary,label')||working.size||view!=='focus')return;
    if(e.key==='ArrowLeft'){e.preventDefault();skip();}
    if(e.key==='ArrowRight'&&selected){e.preventDefault();void handle(selected);}
  });
  async function handle(id){
    const item=[...state.items,...getReminders()].find(i=>i.id===id);if(!item||item.status==='done'||working.has(id))return;
    if(item.journeyId){if(completeReminder(item.journeyId)){showReceipt({title:item.subject,lines:['Reminder marked done']});render();}return;}
    const draft=(selected===id?root.querySelector('#daily-reply')?.value:undefined)??item.reply;
    if(replyable(item)&&!String(draft||'').trim()){toast('Write a reply before handling this message.');return;}
    // Capture edits before asynchronous rendering so switching items cannot change a sent reply.
    if(replyable(item)&&!commit(n=>{n.items.find(i=>i.id===id).reply=draft.trim();}))return;
    const plan=planFor(item).filter(s=>s.on),find=k=>plan.find(s=>s.key===k);
    const doing={book:s=>`Checking your calendar and blocking ${range(s.event.startTime,s.event.endTime)}`,event:s=>`Adding “${s.event.title}” to your calendar`,task:()=>`Adding task “${item.task}”`,
      main:()=>replyable(item)?'Saving your reply':item.kind==='task'?'Marking the task complete':'Marking the notice as read'};
    // Calendar work runs first so a conflict stops everything before the reply is recorded.
    const order=['book','event','task','main'].filter(k=>find(k));
    working.add(id);clearTimeout(receiptTimer);receipt=null;
    progress={id,steps:[{key:'read',label:`Reading ${item.sender}’s message`,state:'active'},...order.map(k=>({key:k,label:doing[k](find(k)),state:'pending'}))]};render();
    const advance=async ms=>{await wait(ms);const cur=progress.steps.find(s=>s.state==='active');if(cur)cur.state='done';const next=progress.steps.find(s=>s.state==='pending');if(next)next.state='active';render();};
    const created=[];
    try{
      await advance(420);
      for(const key of order){
        const s=find(key);
        if(s.event){
          const c=clash(s.event);
          if(c&&key==='book'){progress.steps.find(p=>p.key===key).state='failed';render();toast('Calendar conflict with '+c.title+'. Edit your calendar before handling this invitation.');await wait(900);return;}
          if(!getCalendar().some(e=>e.id===s.event.id)){if(!await saveCalendar(s.event)){progress.steps.find(p=>p.key===key).state='failed';render();await wait(900);return;}created.push(s.event.id);}
        }
        await advance(key==='main'?300:360);
      }
      const taskId='task-'+id,addTask=!!find('task')&&!state.items.some(i=>i.id===taskId);
      const lines=[replyable(item)?'Reply saved':item.kind==='task'?'Task completed':'Marked as read'];
      if(find('book'))lines.push(`Calendar blocked ${range(item.startTime,item.endTime)} ${dayName(item.date)}`);
      if(find('event'))lines.push(`“${find('event').event.title}” added to your calendar`);
      if(addTask)lines.push(`Task added: ${item.task}`);
      const before=structuredClone(state.items.find(i=>i.id===id));let activityId;
      if(commit(n=>{const current=n.items.find(i=>i.id===id);current.status='done';current.read=true;if(replyable(item))current.sentReply=draft.trim();
        if(addTask)n.items.push({id:taskId,date:item.date,kind:'task',sender:'Your agent',subject:item.task,body:'Created from: '+item.subject,time:'Today',priority:item.priority,action:'complete',status:'pending'});
        log(n,item,`${item.sender}: ${lines.join('; ')}.`);activityId=n.activity[0].id;
      }))showReceipt({title:item.sender,lines,note:replyable(item)?'Recorded on this device. No email was sent.':'',undo:{id,before,taskId:addTask?taskId:null,events:created,activityId}});
      else for(const eventId of created)removeCalendar(eventId);
    }finally{working.delete(id);progress=null;render();}
  }
  function undo(){
    const u=receipt?.undo;if(!u||working.size)return;
    for(const eventId of u.events)removeCalendar(eventId);
    if(commit(n=>{const k=n.items.findIndex(i=>i.id===u.id);if(k>=0)n.items[k]=u.before;if(u.taskId)n.items=n.items.filter(i=>i.id!==u.taskId);n.activity=n.activity.filter(a=>a.id!==u.activityId);})){
      clearTimeout(receiptTimer);receipt=null;skipped.delete(u.id);selected=u.id;render();toast('Undone. The item is back in your list.');
    }
  }
  root.addEventListener('input',e=>{if(e.target.id==='daily-reply'){grow(e.target);const item=state.items.find(i=>i.id===selected);if(item&&!working.has(item.id))commit(n=>{n.items.find(i=>i.id===selected).reply=e.target.value;});}});
  root.addEventListener('change',e=>{const key=e.target.dataset?.stepToggle;if(!key||!selected||working.size)return;choices.set(selected,{...(choices.get(selected)||{}),[key]:e.target.checked});render();root.querySelector(`[data-step-toggle="${key}"]`)?.focus();});
  root.addEventListener('click',async e=>{
    const toggle=root.querySelector('[data-menu]'),pop=root.querySelector('#dd-menu-pop'),setMenu=open=>{if(!toggle)return;toggle.setAttribute('aria-expanded',String(open));pop.hidden=!open;if(open)pop.querySelector('button')?.focus();};
    const b=e.target.closest('button');
    if(b?.dataset.menu!==undefined){setMenu(pop.hidden);return;}
    if(pop&&!pop.hidden&&!e.target.closest('.dd-menu-pop'))setMenu(false);
    if(!b)return;
    if(b.closest('.dd-menu-pop'))setMenu(false);
    if(b.dataset.view&&b.dataset.view!==view){view=b.dataset.view;render();return;}
    if(b.dataset.openItem){skipped.delete(b.dataset.openItem);selected=b.dataset.openItem;view='focus';render();root.querySelector('.daily-swipe-card')?.focus({preventScroll:true});root.scrollTo?.({top:0});return;}
    if(b.dataset.daily==='import')addEmail();
    if(b.dataset.daily==='handle')await handle(b.dataset.id);
    if(b.dataset.daily==='skip')skip();
    if(b.dataset.daily==='undo')undo();
    if(b.dataset.daily==='open')readEmail(b.dataset.id);
    if(b.dataset.daily==='review'){skipped.clear();render();}
    if(b.dataset.daily==='generate'){
      if(working.size)return;
      const ideas=['Review your lecture notes','Prepare questions for your adviser','Finish your reading response','Organize your project files','Practice your presentation','Update your internship resume','Plan your study breaks','Review the next assignment','Outline your research idea','Prepare for the study group','Check your course deadlines','Organize your weekly priorities'];
      const round=state.generatedBatches||0;
      const emails=[
        {sender:'Academic Advising',subject:'What would you like to discuss?',body:'We are preparing for your next advising conversation. Please share the topics you would like to cover.',reply:'Thank you for checking in. I would like to discuss course planning and how my current interests fit my academic goals. Please let me know what I should prepare.'},
        {sender:'Careers, Life, and Service',subject:'Your resume review',body:'Would you like help reviewing your resume before you apply for internships? Reply with the kind of opportunities you are considering.',reply:'Yes, I would appreciate a resume review. I am exploring internship opportunities related to my field of study. Could you share the next steps for arranging a review?',task:'Prepare resume for review'},
        {sender:'Computer Science Department',subject:'Topics for the next student discussion',body:'We are gathering ideas for a student discussion. Is there a computing topic you would like the group to explore?',reply:'I would enjoy a discussion about practical AI applications and responsible use of technology. Thank you for collecting student suggestions.'},
        {sender:'Student Affairs',subject:'Help us plan student activities',body:'We would like to hear what activities would make campus life more enjoyable for you. Reply with an idea or preference.',reply:'Thank you for asking. I would be interested in small-group activities that help students meet across different majors, especially music and collaborative projects.'},
        {sender:'Library Research Support',subject:'Support for your research project',body:'If you are beginning a research project, we can help you identify useful sources. Tell us what you are working on.',reply:'Thank you for offering to help. I am narrowing down my research topic and would appreciate guidance on finding reliable sources. Could you let me know how to arrange a research consultation?'},
        {sender:'Residence Life',subject:'Your feedback on shared spaces',body:'We are collecting suggestions about shared study and community spaces. Is there anything you would like us to consider?',reply:'Thank you for inviting feedback. More quiet study options and clear information about shared-space availability would be helpful.'}
      ];
      const alerts=[
        {sender:'Registrar',subject:'Review your course plan',body:'Take a moment to review your planned courses and note any questions for your adviser. Check the official registrar page for current registration dates.',task:'Review course plan and adviser questions'},
        {sender:'College Library',subject:'Check your borrowing account',body:'Review your library account for outstanding loans and renewal options before your next visit.',task:'Check library loans and renewal options'},
        {sender:'Information Technology Services',subject:'Review your account recovery settings',body:'Use the official college account portal to review your recovery information. Do not share your password or verification codes here.',task:'Review account recovery settings in the college portal'},
        {sender:'Student Affairs',subject:'Update your campus contact information',body:'Check that your contact details are current in the college student portal.',task:'Review contact details in the student portal'},
        {sender:'Academic Advising',subject:'Get ready for your advising conversation',body:'Bring your course ideas and a short list of questions to your next advising conversation.',task:'Write three questions for your adviser'},
        {sender:'Campus Recreation',subject:'Plan your next recreation break',body:'Explore the college recreation page for current activities and opening hours before making a plan.',task:'Check campus recreation activities'}
      ];
      const make=(item,kind)=>({id:crypto.randomUUID(),date:campusDay(),kind,time:'Today',priority:'normal',status:'pending',action:kind==='email'?'reply':kind==='notification'?'task':'complete',...item});
      const invites=campusInvitations(campusDay());
      const batch=[{...invites[round%invites.length],id:crypto.randomUUID()},make(alerts[(round*2)%alerts.length],'notification'),make({sender:'Your planner',subject:ideas[round%ideas.length],body:'Make time for this today, or move it to tomorrow.'},'task'),make(emails[(round*2+1)%emails.length],'email'),make(alerts[(round*2+1)%alerts.length],'notification')];
      if(commit(n=>{n.items.unshift(...batch);n.generatedBatches=round+1;log(n,batch[0],'Added 2 emails, 2 alerts, and 1 task.');})){selected=null;render();root.scrollTo({top:0,behavior:'smooth'});toast('Added 2 emails, 2 alerts, and 1 task.');}

    }

  });
  function readEmail(id){
    const item=state.items.find(i=>i.id===id);
    if(!item){toast('This message is no longer in your Persona inbox.');return;}
    if(!item.read)commit(n=>{n.items.find(i=>i.id===id).read=true;});
    const content=document.querySelector('#modal-content'),modal=document.querySelector('#modal');
    content.innerHTML=`<h2>${clean(item.subject)}</h2><p>${clean(item.sender)} · ${clean(item.date)}</p><p style="white-space:pre-wrap">${clean(item.body)}</p>${item.sentReply?`<h3>Recorded reply</h3><p>${clean(item.sentReply)}</p>`:''}`;
    if(!modal.open)modal.showModal();
  }
  function addEmail(afterSave){
    const content=document.querySelector('#modal-content'),modal=document.querySelector('#modal');
    content.innerHTML=`<h2>Add an email</h2><p>Paste a message to search it in Persona on this device.</p><form class="journey-form"><label>From<input name="sender" required maxlength="100"></label><label>Subject<input name="subject" required maxlength="140"></label><label>Message<textarea name="body" required maxlength="5000"></textarea></label><label>Received<input name="date" type="date" required value="${campusDay()}" max="${campusDay()}"></label><details><summary>Event details, if listed</summary><label>Event date<input name="eventDate" type="date"></label><label>Start<input name="start" type="time"></label><label>End<input name="end" type="time"></label><label>Place<input name="place" maxlength="180"></label></details><button class="primary">Save to Persona inbox</button></form>`;
    if(!modal.open)modal.showModal();
    content.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const d=Object.fromEntries(new FormData(e.target));
      if(!d.subject.trim()||!d.sender.trim()||!d.body.trim()){toast('Enter a sender, subject and message.');return;}
      if(d.start&&d.end&&d.end<=d.start){toast('End time must be after start time.');return;}
      const item={id:crypto.randomUUID(),kind:'email',source:'Added email',sender:d.sender.trim(),subject:d.subject.trim(),body:d.body.trim(),date:d.date,action:'reply',status:'pending',priority:'normal',time:d.date,reply:''};
      if(d.eventDate||d.start||d.end||d.place)item.invitation={title:item.subject,date:d.eventDate,startTime:d.start,endTime:d.end,location:d.place.trim()};
      const invite=invitationFrom(item);
      item.reply=invite?invitationReply(invite):'Thanks for the update about '+item.subject+'. Is there a next step you need from me?';
      if(commit(n=>n.items.unshift(item))){modal.close();render();toast('Email saved to your Persona inbox.');afterSave?.();}
    };
  }
  return {render,readEmail,addEmail,snapshot:()=>structuredClone([...state.items,...getReminders()]),answer:(q,ids=[])=>dailyChatAnswer({...state,items:[...state.items,...getReminders()]},q,ids),openItem(id){const item=[...state.items,...getReminders()].find(i=>i.id===id);if(item){skipped.delete(id);selected=id;view='focus';}render();}};
}
