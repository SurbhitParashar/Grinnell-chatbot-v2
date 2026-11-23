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
export function setupDailyDos({getCalendar,saveCalendar,openCalendar,toast,getReminders=()=>[],completeReminder=()=>false}) {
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
  function render(){
    const queue=[...state.items,...getReminders()].filter(i=>outstanding(i)&&!skipped.has(i.id));
    const i=queue.find(i=>i.id===selected)||queue[0];selected=i?.id||null;
    const busy=working.size>0;
    root.innerHTML=`<div class="daily-deck-head"><h1>Daily Do's</h1><span>${queue.length} left</span></div>
      ${i?`<article class="daily-swipe-card" tabindex="0" aria-label="${clean(i.subject)}">
        <div class="daily-card-meta"><span>${clean(i.source|| (i.kind==='email'?'Email':i.kind==='message'?'Message':i.kind==='task'?'Task':'College notice'))}</span><span>${clean(i.time||'Today')}</span></div>
        <p class="daily-card-sender">${clean(i.sender)}</p><h2>${clean(i.subject)}</h2>
        <p class="daily-card-summary">${clean(i.summary||i.body)}</p>
        ${replyable(i)?`<label class="daily-draft-label" for="daily-reply">Suggested reply</label><textarea id="daily-reply" maxlength="3000" ${busy?'readonly':''}>${clean(i.reply||'')}</textarea>`:''}
        ${i.action==='reply-book'?`<p class="daily-muted">Also blocks your calendar: ${clean(i.startTime)} - ${clean(i.endTime)}</p>`:''}
        ${replyable(i)&&i.task?`<p class="daily-muted">Also adds: ${clean(i.task)}</p>`:''}
        ${busy?'<p role="status" class="daily-progress">Working...</p>':''}
      </article><div class="daily-swipe-controls"><button data-daily="skip" aria-label="Ignore for now" ${busy?'disabled':''}>&larr;</button><span class="daily-swipe-legend">Later <span>&middot;</span> ${replyable(i)?'Reply':i.kind==='task'?'Complete':'Mark read'}</span><button data-daily="handle" data-id="${clean(i.id)}" aria-label="${replyable(i)?'Send suggested reply':i.kind==='task'?'Complete task':'Mark as read'}" ${busy?'disabled':''}>&rarr;</button></div>`:
      `<div class="daily-deck-empty"><h2>All caught up.</h2>${skipped.size?'<button class="subtle-button" data-daily="review">Review skipped items</button>':''}</div>`}
      <div class="daily-simple-footer"><button class="subtle-button" data-daily="generate" ${busy?'disabled':''}>&#8635; Generate more</button><details class="daily-info"><summary aria-label="Workspace information">i</summary><p>These messages live on this device. You can paste an email from Gmail or Outlook. Replies are saved here.</p><button class="subtle-button" data-daily="import">Add an email</button></details></div>`;
  }
  function skip(){if(working.size||!selected)return;if(!getReminders().some(i=>i.id===selected)&&!commit(n=>{n.items.find(i=>i.id===selected).read=false;}))return;skipped.add(selected);selected=null;render();}
  // Touch gestures belong to the card, never to its editable reply.
  let gesture=null;
  root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||working.size||e.target.closest('textarea,button,a,input')||!e.target.closest('.daily-swipe-card'))return;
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
    if(e.target.closest('textarea,input,button,summary')||working.size)return;
    if(e.key==='ArrowLeft'){e.preventDefault();skip();}
    if(e.key==='ArrowRight'&&selected){e.preventDefault();void handle(selected);}
  });
  async function handle(id){
    const item=[...state.items,...getReminders()].find(i=>i.id===id);if(!item||item.status==='done'||working.has(id))return;
    if(item.journeyId){if(completeReminder(item.journeyId)){toast('Reminder marked done.');render();}return;}
    const draft=(selected===id?root.querySelector('#daily-reply')?.value:undefined)??item.reply;
    if(replyable(item)&&!String(draft||'').trim()){toast('Write a reply before handling this message.');return;}
    // Capture edits before asynchronous rendering so switching items cannot change a sent reply.
    if(replyable(item)&&!commit(n=>{n.items.find(i=>i.id===id).reply=draft.trim();}))return;
    working.add(id);steps.set(id,'Reading the request and preparing actions...');render();
    try{
      await new Promise(r=>setTimeout(r,550));steps.set(id,item.action==='reply-book'?'Checking your calendar...':'Preparing your reply and next steps...');render();
      if(item.action==='reply-book'){
        const event={id:'daily-'+item.id,title:'Adviser check-in',date:item.date,startTime:item.startTime,endTime:item.endTime,location:item.location,kind:'personal',sample:false};
        const conflict=getCalendar().find(e=>e.id!==event.id&&e.date===event.date&&e.startTime<event.endTime&&event.startTime<e.endTime);
        if(conflict){toast('Calendar conflict with '+conflict.title+'. Edit your calendar before handling this invitation.');return;}
        if(!await saveCalendar(event))return;
      }
      await new Promise(r=>setTimeout(r,450));
      if(commit(n=>{const current=n.items.find(i=>i.id===id);current.status='done';current.read=true;if(replyable(item))current.sentReply=draft.trim();
        if(replyable(item)&&item.task&&!n.items.some(i=>i.id==='task-'+id))n.items.push({id:'task-'+id,date:item.date,kind:'task',sender:'Your agent',subject:item.task,body:'Created from: '+item.subject,time:'Today',priority:item.priority,action:'complete',status:'pending'});
        log(n,item,replyable(item)?`Reply recorded for ${item.sender}${item.action==='reply-book'?'; calendar blocked':''}${item.task?'; task added':''}.`:item.kind==='task'?`Completed: ${item.subject}.`:`Read: ${item.subject}.`);
      }))toast(replyable(item)?'Reply handled in your workspace. No external email was sent.':'Done. Your workspace is updated.');
    }finally{working.delete(id);steps.delete(id);render();}
  }
  root.addEventListener('input',e=>{if(e.target.id==='daily-reply'){const item=state.items.find(i=>i.id===selected);if(item&&!working.has(item.id))commit(n=>{n.items.find(i=>i.id===selected).reply=e.target.value;});}});
  root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.daily==='import')addEmail();
    if(b.dataset.daily==='handle')await handle(b.dataset.id);
    if(b.dataset.daily==='skip')skip();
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
  return {render,readEmail,addEmail,snapshot:()=>structuredClone([...state.items,...getReminders()]),answer:(q,ids=[])=>dailyChatAnswer({...state,items:[...state.items,...getReminders()]},q,ids),openItem(id){const item=[...state.items,...getReminders()].find(i=>i.id===id);if(item){skipped.delete(id);selected=id;}render();}};
}
