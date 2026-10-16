import { campusDay, shiftDay, dayLabel } from './calendar-model.js';

const DAILY_KEY='persona-daily-dos-v1';
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function dailySeed(day=campusDay()) {
  return {version:1,autoReply:false,items:[
    {id:'adviser-'+day,date:day,kind:'email',sender:'Academic adviser',subject:'Confirm our afternoon check-in',body:'Can you join a check-in today from 3:30 to 4:00 pm? Bring your course questions. We will meet at the advising office.',time:'09:15',priority:'high',action:'reply-book',startTime:'15:30',endTime:'16:00',location:'Advising office',reply:'Thank you for the invitation. I can join the check-in from 3:30 to 4:00 pm and will bring my course questions.',status:'pending'},
    {id:'project-'+day,date:day,kind:'email',sender:'Project group',subject:'Your slides for the project meeting',body:'Please prepare your two slides before our next group meeting. Let us know that you have seen this so we can plan the review.',time:'09:40',priority:'normal',action:'reply',reply:'Thanks for the reminder. I have seen your message and added preparing my two slides to my task list.',task:'Prepare two project slides',status:'pending'},
    {id:'library-'+day,date:day,kind:'notification',sender:'Library',subject:'Return your library book',body:'A book is due today. Set aside a moment to return it or check renewal options with the library.',time:'10:05',priority:'high',action:'task',task:'Return or renew library book',status:'pending'},
    {id:'club-'+day,date:day,kind:'email',sender:'Music club',subject:'Interested in an evening jam?',body:'We are gathering at 6 pm. Reply if you would like more details before deciding whether to join.',time:'10:20',priority:'normal',action:'reply',reply:'Thanks for reaching out! Could you share the location and any details I should know before joining?',status:'pending'},
    {id:'reading-'+day,date:day,kind:'task',sender:'Your planner',subject:'Read before your next class',body:'Spend 25 minutes on your assigned reading and note one question to discuss.',time:'Today',priority:'normal',action:'complete',status:'pending'}
  ],activity:[]};
}
export function setupDailyDos({getCalendar,saveCalendar,openCalendar,toast}) {
  const root=document.querySelector('#daily-view');
  let state=dailySeed(),filter='all',selected=null,working=new Set(),steps=new Map();
  try{const saved=JSON.parse(localStorage.getItem(DAILY_KEY));if(saved?.version===1&&Array.isArray(saved.items)&&Array.isArray(saved.activity))state=saved;}catch{/* Fresh workspace. */}
  function commit(change){const next=structuredClone(state);change(next);try{localStorage.setItem(DAILY_KEY,JSON.stringify(next));state=next;return true;}catch{toast('Could not save Daily Do\u2019s. Check browser storage and retry.');return false;}}
  function log(next,item,text){next.activity.unshift({id:crypto.randomUUID(),itemId:item.id,text,time:new Date().toISOString()});next.activity=next.activity.slice(0,100);}
  const due=i=>i.date<=campusDay();
  const outstanding=i=>due(i)&&i.status==='pending';
  function render(){
    const pending=state.items.filter(outstanding),done=state.items.filter(i=>i.status==='done'&&due(i));
    const visible=state.items.filter(i=>filter==='done'?i.status==='done':filter==='later'?i.date>campusDay()&&i.status!=='done':outstanding(i)&&(filter==='all'||i.kind===filter));
    if(!visible.some(i=>i.id===selected))selected=visible[0]?.id||null;
    const item=state.items.find(i=>i.id===selected);
    const agenda=getCalendar().filter(e=>e.date===campusDay()).sort((a,b)=>a.startTime.localeCompare(b.startTime));
    root.innerHTML=`<div class="daily-heading"><div><span class="eyebrow">YOUR PERSONAL COMMAND CENTER</span><h1>Daily Do's</h1><p>${clean(dayLabel(campusDay()))} <span> / Grinnell time</span></p></div><button class="primary" data-daily="all" ${working.size?'disabled':''}>Handle my inbox <span>&rarr;</span></button></div>
      <div class="daily-summary"><div><strong>${pending.length}</strong><span>need your attention</span></div><div><strong>${agenda.length}</strong><span>on your calendar today</span></div><div><strong>${done.length}</strong><span>handled</span></div></div>
      <div class="daily-connection"><span class="status-dot"></span><span>Local workspace &middot; Inbox and agent actions are simulated. No email account is connected; nothing is sent externally.</span></div>
      <div class="daily-layout"><div class="daily-inbox"><div class="daily-inbox-top"><h2>Attention, organized.</h2><button data-daily="incoming" class="subtle-button">+ Incoming message</button></div><div class="daily-filters" role="group" aria-label="Filter daily items">${[['all','All'],['email','Email'],['task','Tasks'],['notification','Alerts'],['done','Handled'],['later','Later']].map(([id,label])=>`<button data-daily-filter="${id}" aria-pressed="${filter===id}">${label}</button>`).join('')}</div><div class="daily-items">${visible.map(i=>`<button class="daily-item ${selected===i.id?'active':''}" data-daily-item="${clean(i.id)}"><span class="daily-avatar ${i.kind}">${i.kind==='email'?'@':i.kind==='task'?'&#10003;':'!'}</span><span class="daily-item-text"><span class="daily-item-meta">${clean(i.sender)} <small>${clean(i.time)}</small></span><strong>${clean(i.subject)}</strong><span>${working.has(i.id)?clean(steps.get(i.id)||'Working...'):i.date<campusDay()&&i.status==='pending'?'Overdue':i.status==='done'?'Handled':i.priority==='high'?'Needs attention':clean(i.kind)}</span></span><span class="daily-chevron">&rsaquo;</span></button>`).join('')||'<div class="daily-empty"><h3>All clear here.</h3><p>Switch a filter or add a task to plan what is next.</p></div>'}</div><form id="daily-task-form"><input name="task" aria-label="New task" placeholder="Add something you need to do..." maxlength="160" required><button type="submit" aria-label="Add task">+</button></form></div>
      <div class="daily-detail">${item?detail(item):'<div class="daily-empty"><span class="daily-orbit">&#10003;</span><h2>A little more breathing room.</h2><p>Your agent workspace is ready when something needs attention.</p></div>'}</div></div>
      <div class="daily-bottom"><section class="daily-panel"><div class="daily-inbox-top"><h2>Today's timeline</h2><button class="subtle-button" data-daily="calendar">Calendar &rarr;</button></div>${agenda.map(e=>`<div class="daily-timeline"><time>${e.startTime}</time><div><strong>${clean(e.title)}</strong><span>${e.endTime} &middot; ${clean(e.location||'Your time')}</span></div></div>`).join('')||'<p class="daily-muted">No calendar blocks today. Add one in chat or Calendar.</p>'}</section><section class="daily-panel"><div class="daily-inbox-top"><h2>Agent activity</h2><label class="daily-toggle"><input id="daily-auto" type="checkbox" ${state.autoReply?'checked':''}>Auto-reply</label></div><p class="daily-muted">When enabled, new incoming messages receive a reply inside this workspace.</p><div aria-live="polite">${working.size?`<p class="daily-progress"><span class="status-dot"></span>${clean([...steps.values()].at(-1)||'Working...')}</p>`:''}${state.activity.slice(0,6).map(a=>`<div class="daily-activity"><span>&#10003;</span><p>${clean(a.text)}<small>${new Date(a.time).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'})}</small></p></div>`).join('')||'<p class="daily-muted">Actions and replies will appear here as they happen.</p>'}</div></section></div><div class="daily-refill"><button class="subtle-button" data-daily="generate" ${working.size?'disabled':''}>&#8635; Generate more tasks</button><span>Adds 5 items for today</span></div>`;
  }
  function detail(i){const busy=working.has(i.id),isDone=i.status==='done';return `<div class="daily-detail-top"><span class="kind-label">${clean(i.kind)} / ${clean(i.sender)}</span><span class="daily-priority">${isDone?'Handled':i.priority==='high'?'Priority':'For you'}</span></div><h2>${clean(i.subject)}</h2><p class="daily-message">${clean(i.body)}</p>${i.date>campusDay()?`<p class="daily-muted">Scheduled for ${clean(dayLabel(i.date))}</p>`:''}${i.kind==='email'?`<label class="daily-draft-label" for="daily-reply">${isDone?'Reply in workspace':'Suggested reply'}</label><textarea id="daily-reply" maxlength="3000" ${isDone||busy?'readonly':''}>${clean(i.sentReply||i.reply||'Thank you for your message. I will follow up shortly.')}</textarea><p class="daily-muted">${isDone?'Recorded locally; not delivered to an email provider.':'Edit the reply or let your agent use it as written.'}</p>`:''}<div class="daily-plan"><h3>${isDone?'What happened':'Agent action plan'}</h3><ul>${i.kind==='email'?'<li>Record your reply in the workspace outbox</li>':''}${i.action==='reply-book'?`<li>Block ${i.startTime} - ${i.endTime} in your calendar</li>`:''}${i.task?`<li>Create task: ${clean(i.task)}</li>`:''}<li>${i.kind==='task'?'Mark this task complete':'Move this item to Handled'}</li></ul></div>${busy?`<p role="status" class="daily-progress">${clean(steps.get(i.id))}</p>`:''}<div class="daily-detail-actions">${!isDone?`<button class="primary" data-daily="handle" data-id="${clean(i.id)}" ${busy?'disabled':''}>${busy?'Agent working...':i.kind==='task'?'Mark complete':i.kind==='email'?'Reply & handle':'Handle this'}</button><button class="subtle-button" data-daily="snooze" data-id="${clean(i.id)}" ${busy?'disabled':''}>Tomorrow</button>`:'<span class="daily-complete">&#10003; Done in this workspace</span>'}</div>`;}
  async function handle(id){
    const item=state.items.find(i=>i.id===id);if(!item||item.status==='done'||working.has(id))return;
    const draft=selected===id?root.querySelector('#daily-reply')?.value:item.reply;
    if(item.kind==='email'&&!String(draft||'').trim()){toast('Write a reply before handling this message.');return;}
    // Capture edits before asynchronous rendering so switching items cannot change a sent reply.
    if(item.kind==='email'&&!commit(n=>{n.items.find(i=>i.id===id).reply=draft.trim();}))return;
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
      if(commit(n=>{const current=n.items.find(i=>i.id===id);current.status='done';if(item.kind==='email')current.sentReply=draft.trim();
        if(item.task&&!n.items.some(i=>i.id==='task-'+id))n.items.push({id:'task-'+id,date:item.date,kind:'task',sender:'Your agent',subject:item.task,body:'Created from: '+item.subject,time:'Today',priority:item.priority,action:'complete',status:'pending'});
        log(n,item,item.kind==='email'?`Reply recorded for ${item.sender}${item.action==='reply-book'?'; calendar blocked':''}${item.task?'; task added':''}.`:item.kind==='task'?`Completed: ${item.subject}.`:`Task added: ${item.task}.`);
      }))toast(item.kind==='email'?'Reply handled in your workspace. No external email was sent.':'Done. Your workspace is updated.');
    }finally{working.delete(id);steps.delete(id);render();}
  }
  root.addEventListener('input',e=>{if(e.target.id==='daily-reply'){const item=state.items.find(i=>i.id===selected);if(item&&!working.has(item.id))commit(n=>{n.items.find(i=>i.id===selected).reply=e.target.value;});}});
  root.addEventListener('change',e=>{if(e.target.id==='daily-auto'){commit(n=>n.autoReply=e.target.checked);render();}});
  root.addEventListener('submit',e=>{if(e.target.id!=='daily-task-form')return;e.preventDefault();const title=new FormData(e.target).get('task').trim();if(!title)return;if(commit(n=>n.items.unshift({id:crypto.randomUUID(),date:campusDay(),kind:'task',sender:'You',subject:title.slice(0,160),body:'Your personal task for today.',time:'Today',priority:'normal',action:'complete',status:'pending'}))){filter='task';render();}});
  root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.dailyFilter){filter=b.dataset.dailyFilter;render();return;}
    if(b.dataset.dailyItem){selected=b.dataset.dailyItem;render();if(matchMedia('(max-width:760px)').matches)root.querySelector('.daily-detail').scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(b.dataset.daily==='calendar')openCalendar();
    if(b.dataset.daily==='handle')await handle(b.dataset.id);
    if(b.dataset.daily==='all'){const ids=state.items.filter(i=>outstanding(i)&&i.kind!=='task').map(i=>i.id);for(const id of ids)await handle(id);if(!ids.length)toast('Your inbox is already clear.');}
    if(b.dataset.daily==='snooze'){if(commit(n=>{const i=n.items.find(i=>i.id===b.dataset.id);i.date=shiftDay(campusDay(),1);log(n,i,'Moved to tomorrow: '+i.subject);})){render();toast('Moved to tomorrow.');}}
    if(b.dataset.daily==='generate'){
      if(working.size)return;
      const ideas=['Review your lecture notes','Prepare questions for your adviser','Finish your reading response','Organize your project files','Practice your presentation','Update your internship resume','Plan your study breaks','Review the next assignment','Outline your research idea','Prepare for the study group','Check your course deadlines','Organize your weekly priorities'];
      const round=state.generatedBatches||0;
      const batch=Array.from({length:5},(_,i)=>({id:crypto.randomUUID(),date:campusDay(),kind:'task',sender:'Your planner',subject:ideas[(round*5+i)%ideas.length],body:'Set aside time today to work on this. Mark it complete when finished, or move it to tomorrow.',time:'Today',priority:i===0?'high':'normal',action:'complete',status:'pending'}));
      if(commit(n=>{n.items.unshift(...batch);n.generatedBatches=round+1;log(n,batch[0],'Added 5 new tasks for today.');})){filter='task';selected=batch[0].id;render();root.scrollTo({top:0,behavior:'smooth'});toast('5 new tasks added for today.');}
    }
    if(b.dataset.daily==='incoming'){const item={id:crypto.randomUUID(),date:campusDay(),kind:'email',sender:'Study group',subject:'Can you share your discussion topic?',body:'We are planning our next study session. Please let us know which topic you would like to review.',time:new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',timeZone:'America/Chicago'}),priority:'normal',action:'reply',reply:'Thanks for organizing. I would like to review the most recent class topic and work through a few practice questions.',status:'pending'};if(commit(n=>n.items.unshift(item))){filter='all';selected=item.id;render();if(state.autoReply)await handle(item.id);}}
  });
  return {render};
}
