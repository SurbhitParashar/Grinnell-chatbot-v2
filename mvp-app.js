import { setupStudentJourney } from './student-journey.js';
import { createChatMemory, answerMemory, askPersona } from './agent-chat.js';
import { CAMPUS_PLACES } from './campus-landmarks.js';
import { campusNavigationRequest, findCampusPlaces, campusMapQuestion } from './campus-navigation.js';
import { setupDailyDos } from './daily-dos.js';
import { inboxEventAnswer, invitationFrom } from './inbox-events.js';
import { demoAnswer, mvpTopics, OFFICIAL_MAP, officialLinks } from './mvp-data.js';
import { CAMPUS_ZONE, campusDay, shiftDay, weekStart, dayLabel, sampleClasses, validEvent, overlap, parseCalendarRequest, agendaAnswer } from './calendar-model.js';
import { mountCampusMap } from './mvp-map.js';
import { setupVoice } from './mvp-voice.js';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,6500);}
const stopVoice=setupVoice($,toast,text=>send(text));
let blocks=[];try{blocks=JSON.parse(localStorage.getItem('grinnell-calendar-v1')||'[]').filter(validEvent);}catch{/* Empty local calendar. */}
let pendingRoute=null;
const chatMemory=createChatMemory();let restoringChat=false;
let lastAnswer=null,busy=false,selectedDay=campusDay(),week=weekStart(selectedDay),calendarMode='week',eventCatalog=new Map();
const persist=()=>localStorage.setItem('grinnell-calendar-v1',JSON.stringify(blocks));
const safeUrl=url=>{try{const u=new URL(url);return u.protocol==='https:'?u.href:'#';}catch{return '#';}};
const link=(label,url)=>`<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const mapFrame=()=>`<div class="campus-map-canvas" aria-label="Interactive Grinnell campus map"></div>`;
function showTab(name){stopVoice();for(const tab of ['chat','map','calendar','daily','journey']){document.getElementById(`${tab}-view`).hidden=tab!==name;const button=$(`[data-tab="${tab}"]`);if(tab===name)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}if(name==='map')mountCampusMap($('#full-map'));if(name==='calendar')renderCalendar();if(name==='daily')dailyDos.render();if(name==='journey')journey.render();}
function registerEvents(events){events.forEach(e=>eventCatalog.set(e.id,e));}
function renderEvent(e){registerEvents([e]);const saved=blocks.find(b=>b.id===e.id);return `<article class="event-card"><span class="kind-label">${e.sample?'Suggested plan':'Personal event'}</span><h3>${esc(e.title)}</h3><p>${esc(dayLabel(e.date))} · ${e.startTime}–${e.endTime} · Grinnell time</p><p>${esc(e.location)}</p><p>${esc(e.description)}</p><div class="event-actions"><button class="primary" data-save="${esc(e.id)}">${saved?'Saved · view calendar':'Block my calendar'}</button><button ${findCampusPlaces(e.location)[0]?`data-campus-destination="${findCampusPlaces(e.location)[0].id}"`:"data-map"}>Directions on campus</button>${e.sample?`<button data-register="${esc(e.id)}">College registration</button>`:''}</div></article>`;}
function renderAnswer(answer,before=null){$('#chat-welcome')?.remove();if(!answer.localOnly&&!answer.agentActions?.length && ![answer.followups,answer.links,answer.dailyItems,answer.events,answer.placeIds].some(list=>list?.length) && !answer.calendar)answer.agentActions=[{id:'journey:save-answer',type:'journey',label:'Save this & set a reminder',data:{kind:'reminder',title:answer.title||'Follow up on my question'}}];if(!answer.placeIds){const text=[answer.title,...answer.sections.flatMap(s=>[s.body||'',...(s.facts||[]).flat()])].join(' ');answer.placeIds=findCampusPlaces(text).map(p=>p.id);}lastAnswer=answer;if(!restoringChat)chatMemory.add('assistant',answerMemory(answer),answer);const el=document.createElement('article');el.agentActions=answer.agentActions||[];el.inboxSearch=answer.inboxSearch;const mapActionPlaces=new Set((answer.agentActions||[]).filter(a=>a.type==='map').map(a=>a.data?.placeId));el.className='message assistant-message';el.innerHTML=`<span class="answer-badge">${esc(answer.badge||(answer.sample?'Campus guide':'Grinnell · public information'))}</span><h2 class="answer-title">${esc(answer.title)}</h2>${answer.notice?`<p class="answer-notice" role="note">${esc(answer.notice)}</p>`:''}${answer.sections.map(s=>`<section class="answer-section">${s.heading?`<h3>${esc(s.heading)}</h3>`:''}${s.body?`<p>${esc(s.body)}</p>`:''}${s.list?.length?`<ol class="answer-list">${s.list.map(item=>`<li>${esc(item)}</li>`).join('')}</ol>`:''}${s.facts?`<dl class="facts">${s.facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}${s.table?`<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(s.heading||answer.title)}"><table><thead><tr>${s.table.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}</section>`).join('')}${(answer.events||[]).map(renderEvent).join('')}${answer.calendar?`<div class="table-wrap"><table><thead><tr><th>Day</th><th>Time</th><th>Class</th></tr></thead><tbody>${sampleClasses(answer.calendarDay).filter(e=>!answer.onlyDay||e.date===answer.calendarDay).map(e=>`<tr><td>${esc(dayLabel(e.date))}</td><td>${e.startTime}–${e.endTime}</td><td>${esc(e.title)}</td></tr>`).join('')}</tbody></table></div><button class="subtle-button" data-calendar>Open full timetable</button>`:''}${answer.map?`<div class="inline-map">${mapFrame()}</div><div class="links">${link('Open official map',OFFICIAL_MAP)}</div>`:''}<div class="campus-chat-links">${[...new Set(answer.placeIds||[])].filter(id=>!mapActionPlaces.has(id)).map(id=>CAMPUS_PLACES.find(p=>p.id===id)).filter(Boolean).map(p=>`<button class="subtle-button" ${answer.routeStartText?`data-question="${esc(`directions from ${answer.routeStartText} to ${p.name}`)}"`:`data-campus-destination="${p.id}"`}>Directions to ${esc(p.name)}</button>`).join('')}</div><div class="campus-chat-links">${(answer.dailyItems||[]).map(i=>`<button class="subtle-button" data-daily-item="${esc(i.id)}">Open: ${esc(i.subject)}</button>`).join('')}</div><div class="links">${(answer.links||[]).map(l=>link(l.label,l.url)).join('')}</div><div class="agent-action-list">${(answer.agentActions||[]).map((a,i)=>`<button class="subtle-button" data-agent-action="${esc(a.id)}">${esc(a.label)}</button>`).join('')}</div><div class="followups">${(answer.followups||[]).map(q=>`<button data-question="${esc(q)}">${esc(q)}</button>`).join('')}${answer.explore?'<button data-explore>Browse example questions</button>':''}</div>`;$('#conversation').insertBefore(el,before);el.querySelectorAll('.campus-map-canvas').forEach(mountCampusMap);if(!restoringChat)el.scrollIntoView({block:'start',behavior:'smooth'});return el;}
function renderWelcome(){
  if($('#conversation').children.length||$('#chat-welcome'))return;
  const hour=Number(new Intl.DateTimeFormat('en-US',{hour:'numeric',hourCycle:'h23',timeZone:'America/Chicago'}).format(new Date()));
  const greeting=hour<5?'Up late?':hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
  let open=0;try{open=dailyDos.snapshot().filter(i=>i.status==='pending'&&i.date<=campusDay()).length;}catch{/* Daily Do's not ready. */}
  const ideas=[[open?`Go through my ${open} Daily Do’s`:'What are my daily do’s?','What are my daily do’s?'],['Where can I eat?','Where can I eat?'],['What’s on today?','What events are happening today?'],['Find a quiet study spot','Where can I study quietly?'],['Directions to Burling Library','Take me to Burling Library'],['Block study time tomorrow','Block my calendar for study tomorrow at 6 pm']];
  const el=document.createElement('section');el.id='chat-welcome';el.className='chat-welcome';el.setAttribute('aria-label','Suggestions');
  el.innerHTML=`<p class="welcome-kicker">Persona · your Grinnell companion</p><h1>${greeting}. What do you need?</h1><p class="welcome-copy">Ask in your own words: places, food, events, deadlines or your day. I can open directions, block time and check your Daily Do’s.</p><div class="welcome-ideas">${ideas.map(([label,q])=>`<button type="button" data-question="${esc(q)}">${esc(label)}</button>`).join('')}</div><button type="button" class="welcome-more" data-explore>Browse example questions</button>`;
  $('#conversation').before(el);
}
function addMessage(text,before=null){$('#chat-welcome')?.remove();if(!restoringChat)chatMemory.add('user',text);const el=document.createElement('div');el.className='message user-message';el.textContent=text;$('#conversation').insertBefore(el,before);el.querySelectorAll('.campus-map-canvas').forEach(mountCampusMap);if(!restoringChat)el.scrollIntoView({block:'end'});}
async function saveEvent(event,{fromChat=false,quiet=false}={}){
  if(!validEvent(event)){toast('Choose a valid date and start/end time.');return false;}
  let saved=blocks.find(e=>e.id===event.id);
  if(saved){if(quiet)return true;toast('Already saved in your calendar.');if(!fromChat)showTab('calendar');return true;}
  let conflict;
  conflict=[...sampleClasses(event.date),...blocks].find(e=>overlap(event,e));saved={...event};blocks.push(saved);try{persist();}catch{blocks=blocks.filter(e=>e.id!==event.id);toast('Storage is unavailable. The event was not saved.');return false;}
  let message='Saved in your calendar on this device.';
  if(conflict)message+=` Time overlaps with ${conflict.title}.`;
  if(fromChat)renderAnswer({localOnly:true,sample:!!event.sample,badge:'Your calendar',title:'Time blocked',sections:[{body:message,facts:[['Event',event.title],['When',`${dayLabel(event.date)}, ${event.startTime}–${event.endTime} (America/Chicago)`],['Location',event.location||'Not specified']]}],events:[],links:[],agentActions:[calendarViewAction(event.date)]});
  else if(!quiet)toast(message);
  selectedDay=event.date;week=weekStart(selectedDay);if(!$('#calendar-view').hidden)renderCalendar();return true;
}
async function send(text){const q=String(text||'').trim();if(!q||busy)return;busy=true;$('#send-button').disabled=true;$('#message-input').value='';$('#message-input').style.height='auto';showTab('chat');addMessage(q);
  const thinking=document.createElement('div');thinking.className='message thinking';thinking.innerHTML='<i></i><i></i><i></i><span>Putting the details together…</span>';$('#conversation').append(thinking);
  try{await new Promise(resolve=>setTimeout(resolve,450));thinking.remove();
    const recalled=chatMemory.recall(q);
    if(recalled){pendingRoute=null;renderAnswer(recalled);return;}
    const signUp=previousEventRequest(q,lastAnswer);
    if(signUp){pendingRoute=null;const event=signUp;renderAnswer({sample:true,badge:'Registration preparation',title:`Sign up: ${event.title}`,placeIds:[],sections:[{body:'I opened the sign-up steps. Saving your interest blocks the time on this device. Finish any actual registration on the college listing.'}],events:[event],links:[]});await runAgentAction({type:'register',data:{event}});return;}
    const inboxInput={previous:lastAnswer,items:dailyDos.snapshot(),calendar:blocks,journey:journey.context(q),turns:chatMemory.turns.slice(0,-1)};
    if(/^(?:(?:please|can you|could you)\s+)*(?:add|import|paste) (?:an? |my |this )?(?:e-?mail|message)(?: to (?:my |the )?(?:persona|inbox|app))?[.!?]?$/i.test(q)){
      renderAnswer({localOnly:true,badge:'Persona inbox',title:'Add a message',sections:[{body:'Paste the invitation as you received it. I can use its details to find a match and help you plan.'}],placeIds:[],agentActions:[{id:'inbox:add',type:'inbox-add',label:'Add an email',data:{}}]});
      dailyDos.addEmail();return;
    }
    const invitation=inboxEventAnswer(q,inboxInput);
    if(invitation){
      pendingRoute=null;
      if(invitation.requestedBooking)await saveInboxEvent(invitation.inboxSearch.ids[0],invitation.inboxSearch);
      else renderAnswer(invitation);
      return;
    }
    const journeyAnswer=journey.answer(q);if(journeyAnswer){renderAnswer(journeyAnswer);return;}
    const parsed=parseCalendarRequest(q,lastAnswer?.events||[]);
    if(parsed?.event){await saveEvent(parsed.event,{fromChat:true});return;}
    if(parsed?.needsDetails){renderAnswer({sample:false,title:'Let’s choose the time',sections:[{body:'Tell me the event name, date, and time—for example, “block my calendar for study tomorrow at 6 pm for 45 minutes.” Or enter the details below.'}],events:parsed.choices||[],links:[]});openEventForm(parsed.date);return;}
    const agenda=agendaAnswer(q,blocks);if(agenda){pendingRoute=null;renderAnswer(agenda);return;}
    const dailyAnswer=dailyDos.answer(q,lastAnswer?.dailyContext||[]);
    if(dailyAnswer){pendingRoute=null;renderAnswer(dailyAnswer);return;}
    const replyPlaces=findCampusPlaces(q);
    const routeReply=pendingRoute&&replyPlaces.length&&!/\b(from|to|where|directions?|route|show|near)\b/i.test(q);
    const routeQuery=routeReply?(pendingRoute.needsStart?`directions from ${q} to ${pendingRoute.destinationText}`:`directions from ${pendingRoute.startText} to ${q}`):q;
    if(!routeReply)pendingRoute=null;
    const mapQuestion=campusMapQuestion(routeQuery);
    if(mapQuestion){
      renderAnswer({sample:false,badge:'Campus map',title:mapQuestion.title,placeIds:[],sections:[{body:mapQuestion.body}],links:[],followups:mapQuestion.questions||[]});
      if(mapQuestion.type!=='answer'){showTab('map');const api=mountCampusMap($('#full-map'));if(mapQuestion.type==='nearby')api.nearby(mapQuestion);else api.explore({...mapQuestion,showList:!!mapQuestion.filter});}return;
    }
    const navigation=campusNavigationRequest(routeQuery,(lastAnswer?.placeIds||[]).map(id=>CAMPUS_PLACES.find(p=>p.id===id)).filter(Boolean));
    if(navigation?.needsStart&&!navigation.starts.length&&navigation.places.length){
      pendingRoute=null;
      renderAnswer({sample:false,badge:'Campus directions',title:'Pin your starting point',placeIds:[],sections:[{body:`Opening the map. Tap where "${navigation.startText}" is to mark your starting point. This is your own saved pin, not an official college landmark. Choose the destination in the map panel.`}],links:[]});
      showTab('map');mountCampusMap($('#full-map')).pickStart(navigation.startText,navigation.places);return;
    }
    if(navigation?.needsStart){
      pendingRoute=navigation;
      renderAnswer({sample:false,badge:'Campus directions',title:'Which starting place do you mean?',placeIds:[],sections:[{body:navigation.starts.length?`There is more than one match for "${navigation.startText}". Choose your starting place.`:`I cannot identify "${navigation.startText}" in the campus map. Tell me the entrance name or a nearby building. I will keep your destination: ${navigation.destinationText}.`}],links:[],followups:[...navigation.starts.map(p=>`directions from ${p.name} to ${navigation.destinationText}`),`directions from my current location to ${navigation.destinationText}`]});return;
    }
    if(navigation?.startText&&!navigation.places.length){
      pendingRoute=navigation;
      renderAnswer({sample:false,badge:'Campus directions',title:'Which destination do you mean?',placeIds:[],sections:[{body:`I could not identify "${navigation.destinationText}". Tell me a campus building name. Your starting point is still ${navigation.startText}.`}],links:[]});return;
    }
    if(navigation?.places.length){
      const places=navigation.places;
      pendingRoute=places.length>1&&navigation.startText?navigation:null;
      renderAnswer({sample:false,badge:'Campus directions',routeStartText:navigation.startText,title:places.length===1?places[0].name:'Which place do you mean?',placeIds:places.map(p=>p.id),sections:[{body:places.length===1?(navigation.start?`Opening directions from ${navigation.start.name} to ${places[0].name} in the Map tab.`:'Opening this place in the Map tab. Use your current location or choose a campus starting place.'):'Choose a destination below to open directions inside the Map tab.',facts:places.length===1&&places[0].address?[['Address',places[0].address]]:undefined}],links:[]});
      if(places.length===1){showTab('map');mountCampusMap($('#full-map')).startNavigation(places[0].id,navigation.start);}return;
    }
    thinking.querySelector('span').textContent='Connecting the dots and finding next steps...';$('#conversation').append(thinking);
    const lookup=(kind,filters)=>{
      if(kind==='inbox_invitations')return inboxEventAnswer(q,{...inboxInput,filters},true);
      if(kind==='agenda')return agendaAnswer(q,blocks,campusDay(),true);
      const localQuestions={unread_email:'Show unread emails',pending_tasks:'What are my pending tasks?',campus_notices:'Any university notices?'};
      return localQuestions[kind]?dailyDos.answer(localQuestions[kind]):null;
    };
    const allowProfile=!!inboxInput.journey;
    const previous=chatMemory.previousPublic(q,lastAnswer,allowProfile);
    const answer=await askPersona(q,{previous,...chatMemory.context(q,allowProfile),journey:inboxInput.journey,lookup,onRetry:()=>{thinking.querySelector('span').textContent='Persona is busy. Trying again in a few seconds…';}});
    if(allowProfile)answer.profileContext=true;
    thinking.remove();renderAnswer(answer);
  }catch{toast('Something went wrong. Please try again.');}finally{thinking.remove();busy=false;$('#send-button').disabled=false;}}
// "Sign me up for the first one" / "register me for it" after event cards: pick the event locally.
function previousEventRequest(q,previous){
  const events=previous?.events||[];if(!events.length||!/\b(?:sign (?:me )?up|register|registration|rsvp|enrol+)\b/i.test(q))return null;
  const order={first:0,'1st':0,second:1,'2nd':1,third:2,'3rd':2};
  const ordinal=q.toLowerCase().match(/\b(first|1st|second|2nd|third|3rd|last)\b/)?.[1];
  if(ordinal)return ordinal==='last'?events.at(-1):events[order[ordinal]]||null;
  const named=events.find(e=>q.toLowerCase().includes(e.title.toLowerCase().split(' ').slice(-2).join(' ')));
  if(named)return named;
  return events.length===1&&/\b(?:it|that|this|one)\b/i.test(q)?events[0]:null;
}
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const timeText=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
// Calendar helpers (prefixed: the mobile bundle shares one top-level scope).
const calNarrow=()=>matchMedia('(max-width:640px)').matches;
const calWeekday=(day,style='short')=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{weekday:style,timeZone:'UTC'});
const calHour=h=>h===0?'12 AM':h<12?h+' AM':h===12?'12 PM':h-12+' PM';
function calNow(){const p=new Intl.DateTimeFormat('en-US',{timeZone:CAMPUS_ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const v=t=>Number(p.find(x=>x.type===t)?.value||0);return v('hour')%24*60+v('minute');}
// The day's shape between 8 AM and 10 PM: one mark per event, sample classes and your blocks drawn differently.
function calPrint(list){const from=480,span=840;return `<span class="cal-print" aria-hidden="true">${list.map(e=>{const a=Math.max(from,minutes(e.startTime)),b=Math.min(from+span,minutes(e.endTime));return b>a?`<i class="${e.kind==='class'?'is-class':'is-mine'}" style="left:${(a-from)/span*100}%;width:${(b-a)/span*100}%"></i>`:'';}).join('')}</span>`;}
function calNote(day,list,today){
 const name=day===today?'Today':calWeekday(day,'long');
 if(!list.length)return day<today?`${name} had nothing on it.`:`${name} is open. Tap a time to block it.`;
 const classes=list.filter(e=>e.kind==='class').length,mine=list.length-classes;
 const count=[classes?`${classes} ${classes===1?'class':'classes'}`:'',mine?`${mine} ${mine===1?'block':'blocks'} of yours`:''].filter(Boolean).join(' and ');
 if(day<today)return `${name} had ${count}.`;
 const now=day===today?calNow():0,next=list.find(e=>minutes(e.endTime)>now);
 if(!next)return `${name}: ${count}, all done. The rest of the day is yours.`;
 let gap=null,cursor=Math.max(480,now);
 for(const e of list){if(!gap&&minutes(e.startTime)-cursor>=90)gap=[cursor,minutes(e.startTime)];cursor=Math.max(cursor,minutes(e.endTime));}
 if(!gap&&1320-cursor>=90)gap=[cursor,1320];
 const lead=minutes(next.startTime)<=now?`${next.title} is on now, until ${next.endTime}`:`Next is ${next.title} at ${next.startTime}${next.location?` in ${next.location}`:''}`;
 return `${name}: ${count}. ${lead}.${gap?` You’re free from ${timeText(gap[0])} to ${timeText(gap[1])}.`:''}`;
}
function calEventButton(e,extra=''){return `<button class="time-event ${calDur(e)<60?'compact-event':''} ${e.kind==='class'?'class-event':'personal-event'}" data-event="${esc(e.id)}" ${extra} aria-label="${esc(e.title)}, ${e.startTime} to ${e.endTime}${e.kind==='class'?', sample class':''}"><strong>${esc(e.title)}</strong><span>${e.startTime} &ndash; ${e.endTime}</span><small>${esc(e.location||'')}</small></button>`;}
const calDur=e=>minutes(e.endTime)-minutes(e.startTime);
function renderCalendar(){
 const weekDays=Array.from({length:7},(_,i)=>shiftDay(week,i));
 const days=calendarMode==='day'?[selectedDay]:weekDays;
 const all=[...sampleClasses(week),...blocks.filter(b=>b.kind!=='class')].filter(e=>weekDays.includes(e.date));registerEvents(all);
 const today=campusDay(),agenda=calendarMode==='week'&&calNarrow();
 const on=day=>all.filter(e=>e.date===day).sort((a,b)=>minutes(a.startTime)-minutes(b.startTime));
 const noteDay=calendarMode==='day'?selectedDay:weekDays.includes(today)?today:weekDays[0];
 const range=days.length>1?`${esc(dayLabel(days[0]))} &ndash; ${esc(dayLabel(days.at(-1)))}`:esc(new Date(selectedDay+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}));
 const head=`<header class="cal-head"><div class="cal-head-row"><div><p class="cal-range">${range}</p><h1>${new Date(selectedDay+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})}</h1></div><button class="primary" id="add-event">Add event</button></div>
 <div class="calendar-controls"><div class="date-controls"><button data-week="-1" aria-label="Previous ${calendarMode}">&lsaquo;</button><button class="subtle-button" id="calendar-today" ${days.includes(today)?'aria-current="date"':''}>Today</button><button data-week="1" aria-label="Next ${calendarMode}">&rsaquo;</button></div><div class="view-switch" role="group" aria-label="Calendar view"><button data-calendar-mode="week" aria-pressed="${calendarMode==='week'}">Week</button><button data-calendar-mode="day" aria-pressed="${calendarMode==='day'}">Day</button></div></div>
 <p class="cal-note">${esc(calNote(noteDay,on(noteDay),today))}</p>
 <p class="cal-legend"><span><i class="is-class"></i>Sample class plan, not your enrolled courses</span><span><i class="is-mine"></i>Your blocks</span><span class="cal-zone">Grinnell time</span></p></header>`;
 // Week strip: every day of the week with its shape. In day view it is how you move between days.
 const stripButtons=weekDays.map(day=>`<button data-day="${day}" class="date-heading ${day===today?'is-today':''} ${calendarMode==='day'&&day===selectedDay?'is-selected':''} ${day<today?'is-past':''}" aria-label="${esc(calWeekday(day,'long'))}, ${esc(dayLabel(day))}, ${on(day).length} ${on(day).length===1?'item':'items'}" ${calendarMode==='day'&&day===selectedDay?'aria-current="date"':''}><span>${calWeekday(day)}</span><strong>${Number(day.slice(-2))}</strong>${calPrint(on(day))}</button>`).join('');
 let body;
 if(agenda){
  body=`<ol class="cal-agenda">${weekDays.map(day=>{const list=on(day);return `<li class="cal-aday ${day===today?'is-today':''} ${day<today?'is-past':''}"><button class="cal-aday-head" data-day="${day}"><span>${day===today?'Today':esc(calWeekday(day,'long'))}</span><small>${esc(new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}))}</small>${calPrint(list)}</button>${list.length?`<ul>${list.map(e=>`<li>${calEventButton(e)}</li>`).join('')}</ul>`:day<today?'':`<button class="cal-free" data-slot="${day}" data-time="17:00">Nothing yet. Block some time</button>`}</li>`;}).join('')}</ol>`;
 } else {
  const nowMin=calNow();
  body=`<div class="calendar-scroll"><div class="time-grid ${calendarMode}" style="--days:${days.length}">${calendarMode==='week'?`<div class="grid-head"><span class="zone-label"></span>${stripButtons}</div>`:''}<div class="grid-body"><div class="hour-labels">${Array.from({length:24},(_,h)=>`<span style="top:${h*64}px">${h?calHour(h):''}</span>`).join('')}</div>${days.map(day=>{
  const list=on(day);
  const groups=[];for(const e of list){let g=groups.at(-1);if(!g||minutes(e.startTime)>=g.end){g={events:[],end:0};groups.push(g);}g.events.push(e);g.end=Math.max(g.end,minutes(e.endTime));}
  return `<div class="day-column ${day===today?'today-column':''} ${day<today?'past-column':''}" data-date="${day}">${Array.from({length:48},(_,i)=>`<button class="time-slot" data-slot="${day}" data-time="${timeText(i*30)}" aria-label="Block ${day} at ${timeText(i*30)}"></button>`).join('')}${day===today?`<div class="cal-now" style="top:${nowMin/60*64}px"><span>${timeText(nowMin)}</span></div>`:''}${groups.flatMap(g=>g.events.map((e,i)=>calEventButton(e,`style="top:${minutes(e.startTime)/60*64}px;height:${Math.max(24,calDur(e)/60*64-3)}px;left:calc(${i*100/g.events.length}% + 3px);width:calc(${100/g.events.length}% - 6px)"`))).join('')}</div>`;}).join('')}</div></div></div>`;
 }
 $('#calendar-view').innerHTML=head+(calendarMode==='day'?`<div class="cal-strip">${stripButtons}</div>`:'')+body;
 const scroller=$('.calendar-scroll');if(scroller)scroller.scrollTop=(days.includes(today)?Math.max(7*64,(calNow()/60-1.5)*64):7*64)-12;
 // Phone week list: start at today, with past days a scroll away.
 const todayRow=$('.cal-aday.is-today');if(todayRow&&todayRow.previousElementSibling)$('.cal-agenda').scrollTop=todayRow.offsetTop;
}
// Keep the now line moving without re-rendering (re-rendering would reset scroll).
setInterval(()=>{const line=$('.cal-now');if(!line||$('#calendar-view').hidden)return;const n=calNow();line.style.top=n/60*64+'px';line.firstElementChild.textContent=timeText(n);},60000);
matchMedia('(max-width:640px)').addEventListener('change',()=>{if(!$('#calendar-view').hidden&&calendarMode==='week')renderCalendar();});
function openEventForm(date='',start='17:00',existing=null){
 const d=existing?.date||date||selectedDay;
 $('#modal-content').innerHTML=`<h2>${existing?'Edit your block':'Make time for something'}</h2><p>Saved on this device. Times use America/Chicago.</p><form class="event-form" id="event-form" data-edit="${esc(existing?.id||'')}"><label>Event name<input name="title" required maxlength="160" placeholder="Study session" value="${esc(existing?.title||'')}" /></label><label>Date<input name="date" type="date" required value="${esc(d)}" /></label><div class="time-fields"><label>Start<input name="startTime" type="time" required value="${existing?.startTime||start}" /></label><label>End<input name="endTime" type="time" required value="${existing?.endTime||timeText(Math.min(1439,minutes(start)+60))}" /></label></div><label>Location (optional)<input name="location" maxlength="300" placeholder="Burling Library" value="${esc(existing?.location||'')}" /></label><p class="form-error" id="form-error" role="alert" hidden></p><button class="primary" type="submit">Save event</button></form>`;$('#modal').showModal();
}
function viewEvent(id){const e=eventCatalog.get(id);if(!e)return;$('#modal-content').innerHTML=`<span class="kind-label">${e.kind==='class'?'Class':'Your time block'}</span><h2>${esc(e.title)}</h2><p>${esc(dayLabel(e.date))} &middot; ${e.startTime}&ndash;${e.endTime}<br>Grinnell time</p><p>${esc(e.location||'No location set')}</p><div class="event-actions"><button ${findCampusPlaces(e.location)[0]?`data-campus-destination="${findCampusPlaces(e.location)[0].id}"`:"data-map"}>Directions on campus</button>${e.kind!=='class'?`<button data-edit-event="${esc(e.id)}">Edit block</button><button data-remove="${esc(e.id)}">Delete block</button>`:''}</div>`;$('#modal').showModal();}
function explore(){const topics=[{title:'My journey & support',questions:['Show my timeline','What did I do this semester?','Who still owes me a recommendation?','What should go in my brief for research?','Help me prepare a LOR','Log a hackathon project','Show my bookmarks','Remind me about my scholarship deadline tomorrow','What is my P-card balance?','Personalize my support','Collect fragmented notes']},{title:"Daily Do's & messages",questions:["What are my daily do's?","What are my pending tasks?","Check my email for events that match my interests","Any unread invites up my alley?","Add an email to Persona","Show unread emails","Any university notices?","Anything urgent?","What did music club say?","Suggested reply to music club","What have I completed?"]},{title:'Maps, places & walking directions',questions:['Where is Burling Library?','Take me to JRC','Directions from Noyce to Burling','How far is Renfrow Hall from Burling Library?','Show visitor parking','Find parking near Burling Library','Where is the nearest library?','Where are accessible entrances near Noyce?','Show campus restrooms','Where can I find a wheelchair-accessible route?','Show all residence halls','Show outdoor sculptures','Show the campus in 3D','Where am I?','Are there campus road closures?']},...mvpTopics,{title:'Events & calendar',questions:['What events are happening today?','Where is orientation?','Show my timetable','Block my calendar for study tomorrow at 6 pm']},{title:'Faculty & alumni',questions:['Tell me about Samuel Rebelsky','Who is Kumail Nanjiani?','Tell me about Herbie Hancock','Find a professor','Can you connect me with someone from the 2021 batch in CSE?','How do I contact the Dean of the College?']}];$('#modal-content').innerHTML=`<h2>Grinnell, just ask.</h2><p>Persona uses Groq AI with compact chat history and relevant campus information. Persona searches your Daily Do’s messages on this device. Add an email there to include it. Chat stays in this tab session; New chat clears it. Campus guidance includes prepared information and public directory listings. Suggested events and the initial class plan are not confirmed college schedules or your enrolled courses. Calendar blocks save on this device; official registration happens on the college website.</p><div class="question-list">${topics.map(t=>`<details><summary>${esc(t.title)}</summary>${t.questions.map(q=>`<button data-question="${esc(q)}">${esc(q)} ↗</button>`).join('')}</details>`).join('')}</div>`;$('#modal').showModal();}
document.addEventListener('click',async e=>{
  const target=e.target.closest('button,a');if(!target)return;
  if(target.dataset.agentAction){const action=target.closest('.assistant-message')?.agentActions?.find(a=>a.id===target.dataset.agentAction);if(action)await runAgentAction(action,target);}
  if(target.dataset.tab)showTab(target.dataset.tab);
  if(target.dataset.dailyItem){showTab('daily');dailyDos.openItem(target.dataset.dailyItem);}
  if(target.dataset.campusDestination){$('#modal').close();showTab('map');mountCampusMap($('#full-map')).startNavigation(target.dataset.campusDestination);}
  if(target.hasAttribute('data-map')){$('#modal').close();showTab('map');}if(target.hasAttribute('data-calendar'))showTab('calendar');
  if(target.hasAttribute('data-explore')||target.id==='about-demo')explore();
  if(target.dataset.question){$('#modal').close();send(target.dataset.question);}
  if(target.dataset.save){const event=eventCatalog.get(target.dataset.save);if(blocks.some(b=>b.id===event.id)){selectedDay=event.date;week=weekStart(selectedDay);showTab('calendar');}else{target.disabled=true;try{if(await saveEvent(event))target.textContent='Saved · view calendar';}finally{target.disabled=false;}}}
  if(target.dataset.register){const event=eventCatalog.get(target.dataset.register);$('#modal-content').innerHTML=`<h2>${esc(event.title)}</h2><p>To find an organized event and reserve a place, use the college registration page. Saving a calendar block does not register you with the college.</p><div class="links">${link('College events & registration',officialLinks.events)}</div>`;$('#modal').showModal();}
  if(target.dataset.week){const delta=Number(target.dataset.week)*(calendarMode==='week'?7:1);selectedDay=shiftDay(selectedDay,delta);week=weekStart(selectedDay);renderCalendar();}
  if(target.dataset.day){selectedDay=target.dataset.day;calendarMode='day';renderCalendar();}
  if(target.dataset.calendarMode){calendarMode=target.dataset.calendarMode;renderCalendar();}
  if(target.id==='calendar-today'){selectedDay=campusDay();week=weekStart(selectedDay);renderCalendar();}
  if(target.dataset.slot)openEventForm(target.dataset.slot,target.dataset.time);
  if(target.dataset.event)viewEvent(target.dataset.event);
  if(target.dataset.editEvent)openEventForm('',undefined,eventCatalog.get(target.dataset.editEvent));
  if(target.dataset.remove){const before=blocks;blocks=blocks.filter(b=>b.id!==target.dataset.remove);try{persist();$('#modal').close();renderCalendar();toast('Block deleted.');}catch{blocks=before;toast('Could not update device storage.');}}
  if(target.id==='add-event')openEventForm();
  if(target.id==='modal-close')$('#modal').close();
  if(target.tagName==='A'&&window.PERSONA_NATIVE&&window.ReactNativeWebView){e.preventDefault();window.ReactNativeWebView.postMessage(JSON.stringify({channel:'persona-link',url:target.href}));}
});
$('#chat-form').addEventListener('submit',e=>{e.preventDefault();send($('#message-input').value);});
$('#message-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.target.value);}});
$('#message-input').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,130)+'px';});
document.addEventListener('submit',async e=>{if(e.target.id!=='event-form')return;e.preventDefault();const form=e.target;const editing=form.dataset.edit;const event={...Object.fromEntries(new FormData(form)),id:editing||`personal-${crypto.randomUUID()}`,kind:'personal',sample:false};if(!validEvent(event)){$('#form-error').hidden=false;$('#form-error').textContent='End time must be after start time on a valid date.';return;}
 if(editing){const before=blocks;blocks=blocks.map(b=>b.id===editing?event:b);try{persist();selectedDay=event.date;week=weekStart(selectedDay);$('#modal').close();showTab('calendar');toast('Block updated.');}catch{blocks=before;toast('Could not update device storage.');}return;}
 form.querySelector('button').disabled=true;if(await saveEvent(event)){$('#modal').close();showTab('calendar');}else form.querySelector('button').disabled=false;});

const journey=setupStudentJourney({toast,saveCalendar:event=>saveEvent(event),openJourney:()=>showTab('journey')});
const dailyDos=setupDailyDos({getReminders:()=>journey.reminders(),completeReminder:id=>journey.completeReminder(id),getCalendar:()=>[...sampleClasses(campusDay()),...blocks],placeFor:text=>findCampusPlaces(text||'')[0]?.id||null,saveCalendar:event=>saveEvent(event,{quiet:true}),removeCalendar:id=>{const before=blocks;blocks=blocks.filter(b=>b.id!==id);try{persist();return true;}catch{blocks=before;return false;}},openCalendar:()=>showTab('calendar'),toast});

function calendarViewAction(date){
 return {id:'view:calendar',type:'workspace',label:'View my calendar',data:{tab:'calendar',date}};
}
async function saveInboxEvent(id,search){
 const invite=invitationFrom(dailyDos.snapshot().find(item=>item.id===id));
 if(!invite||!validEvent(invite.event)||invite.event.date<campusDay()){
   renderAnswer({localOnly:true,badge:'Persona inbox',title:'Check the invitation first',sections:[{body:'I need an upcoming date and both times from the sender to save this invitation.'}],placeIds:[],agentActions:invite?[{id:'inbox:read-'+id,type:'inbox-read',label:'Read the email',data:{itemId:id}}]:[]});return;
 }
 const event=invite.event,already=blocks.some(e=>e.id===event.id);
 const conflict=[...blocks,...sampleClasses(event.date)].find(e=>e.id!==event.id && overlap(event,e));
 const saved=already || await saveEvent(event);
 renderAnswer({localOnly:true,badge:'Your calendar',title:saved?(already?'Already on your calendar':'Time blocked'):'Couldn’t save the time',
   inboxSearch:search,placeIds:[],sections:[{body:saved?event.title+' is on your Persona calendar.':'Your browser could not save this block. You can retry from the email.',
   facts:[['When',dayLabel(event.date)+' · '+event.startTime+'–'+event.endTime+' Grinnell time'],...(event.location?[['Where',event.location]]:[]),...(conflict?[['Also scheduled',conflict.title]]:[])]}],
   agentActions:[calendarViewAction(event.date),{id:'inbox:read-'+id,type:'inbox-read',label:'Read the invitation',data:{itemId:id}}]});
}
async function runAgentAction(action,button){
 if(action.type==='journey'){journey.open(action.data.kind,action.data);}
 else if(action.type==='inbox-read')dailyDos.readEmail(action.data.itemId);
 else if(action.type==='inbox-add'){
  const search=button.closest('.assistant-message')?.inboxSearch;
  dailyDos.addEmail(()=>{const result=inboxEventAnswer(search?.query||'Show my invites',{previous:{inboxSearch:search},items:dailyDos.snapshot(),journey:journey.context(''),turns:chatMemory.turns,calendar:blocks},true);if(result)renderAnswer(result);});
 }
 else if(action.type==='inbox-save'){
  button.disabled=true;try{await saveInboxEvent(action.data.itemId,button.closest('.assistant-message')?.inboxSearch);}finally{button.disabled=false;}
 }
 else if(action.type==='workspace' && action.data.tab==='calendar'){selectedDay=action.data.date||campusDay();week=weekStart(selectedDay);showTab('calendar');}
 else if(action.type==='draft'){
  renderAnswer({sample:false,badge:'Message draft',title:'A question you can send',placeIds:[],sections:[{body:'Hi! I’m a Grinnell student trying to find out the following.'},{body:action.data.question},{body:'Could you point me to the person who handles this and let me know my next step? Thank you!'}],links:[{label:'Find the right office in the Grinnell directory',url:'https://www.grinnell.edu/people'}]});
 }
 else if(action.type==='map'){showTab('map');mountCampusMap($('#full-map')).startNavigation(action.data.placeId);}
 else if(action.type==='daily'){showTab('daily');dailyDos.openItem(action.data.itemId);}
 else if(action.type==='calendar'){button.disabled=true;try{if(await saveEvent(action.data.event)){button.textContent='Saved in your calendar';renderAnswer({sample:false,badge:'Action completed',title:'Time saved',placeIds:[],sections:[{body:`${action.data.event.title} is saved in your calendar on this device. This does not register you with the college.`}],events:[action.data.event],links:[]});}}finally{button.disabled=false;}}
 else if(action.type==='question')send(action.data.question);
 else if(action.type==='link')window.open(safeUrl(action.data.url),'_blank','noopener,noreferrer');
 else if(action.type==='register'){
  const event=action.data.event;
  $('#modal-content').innerHTML=`<span class="kind-label">Registration preparation</span><h2>${esc(event.title)}</h2><p>${esc(dayLabel(event.date))} &middot; ${esc(event.startTime)} - ${esc(event.endTime)} &middot; ${esc(event.location)}</p><p>I can save your interest and block this time in your app. This suggested plan is not a confirmed college event or registration. Finish any actual sign-up through the college listing.</p><button class="primary" id="prepare-registration">Save interest & block time</button><div class="links">${link('Check official registration',event.url)}</div>`;
  $('#modal').showModal();$('#prepare-registration').onclick=async e=>{e.target.disabled=true;try{if(!await saveEvent(event))return;const records=JSON.parse(localStorage.getItem('persona-registration-plans')||'{}');records[event.id]={eventId:event.id,title:event.title,status:'prepared',date:new Date().toISOString()};localStorage.setItem('persona-registration-plans',JSON.stringify(records));e.target.textContent='Prepared - time saved';renderAnswer({sample:false,badge:'Action completed',title:'Registration plan prepared',placeIds:[],sections:[{body:`Your interest in ${event.title} is saved and the time is blocked in your local calendar. College registration is not submitted or confirmed; use the official listing to finish.`}],events:[event],links:[{label:'Official registration',url:event.url}]});toast('Interest saved and calendar blocked. College registration still needs completion.');}catch{toast('Could not save registration interest. Your calendar may already contain the block.');}finally{e.target.disabled=false;}};
 }
}
function restoreConversation(){
 const transcript=chatMemory.turns.slice(),log=$('#conversation');
 let start=transcript.length;
 const more=document.createElement('button');
 more.className='subtle-button';more.textContent='Show earlier messages';
 function loadPage(initial){
   const end=start,anchor=initial?null:more.nextElementSibling;
   const top=anchor?.getBoundingClientRect().top;
   start=Math.max(0,end-40);
   if(start && transcript[start].role==='assistant')start--;
   const latest=lastAnswer;
   restoringChat=true;
   try{
     for(const t of transcript.slice(start,end)){
       if(t.role==='user')addMessage(t.content,anchor);else if(t.answer)renderAnswer(t.answer,anchor);
     }
   }finally{restoringChat=false;if(!initial)lastAnswer=latest;}
   if(start && initial)log.prepend(more);
   if(!start)more.remove();
   if(anchor)log.scrollBy({top:anchor.getBoundingClientRect().top-top,behavior:'instant'});
   else if(log.children.length)log.scrollTo({top:log.scrollHeight,behavior:'instant'});
 }
 more.onclick=()=>loadPage(false);
 loadPage(true);
}
restoreConversation();renderWelcome();
$('#new-chat').addEventListener('click',()=>{if(busy)return;chatMemory.clear();lastAnswer=null;pendingRoute=null;$('#conversation').replaceChildren();renderWelcome();$('#message-input').focus();toast('New chat started. Your calendar and Daily Do’s are unchanged.');});
