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
    const visible=state.items.filter(i=>filter==='done'?i.status==='done':filter==='later'?i.date>campusDay()&&i.status!=='done':outstanding(i)&&(filter==='all'||i.kind===filter));
    if(!visible.some(i=>i.id===selected))selected=null;
    root.innerHTML=`<div class="daily-simple-head"><h1>Daily Do's</h1><button class="subtle-button" data-daily="all" ${working.size?'disabled':''}>Handle inbox</button></div><div class="daily-simple-tools"><div class="daily-filters" role="group" aria-label="Filter daily items">${[['all','All'],['email','Email'],['task','Tasks'],['notification','Alerts'],['done','Handled'],['later','Later']].map(([id,label])=>`<button data-daily-filter="${id}" aria-pressed="${filter===id}">${label}</button>`).join('')}</div><label class="daily-toggle"><input id="daily-auto" type="checkbox" ${state.autoReply?'checked':''}>Auto-reply</label></div><div class="daily-simple-list">${visible.map(i=>`<div class="daily-simple-entry"><div class="daily-simple-row"><button class="daily-check" data-daily="${i.kind==='task'?'handle':'open'}" data-id="${clean(i.id)}" aria-label="${i.kind==='task'?'Complete':'Open'} ${clean(i.subject)}" ${working.has(i.id)||i.status==='done'?'disabled':''}>${i.status==='done'?'&#10003;':working.has(i.id)?'&#8230;':i.kind==='task'?'&#9675;':i.kind==='email'?'@':'!'}</button><button class="daily-item" data-daily-item="${clean(i.id)}" aria-expanded="${selected===i.id}"><span class="daily-item-text"><strong>${clean(i.subject)}</strong>${i.kind!=='task'?`<span>${clean(i.sender)}</span>`:''}</span><span class="daily-chevron">${selected===i.id?'&#8722;':'&#8250;'}</span></button></div>${selected===i.id?`<div class="daily-detail">${detail(i)}</div>`:''}</div>`).join('')||'<p class="daily-empty">All clear.</p>'}</div><form id="daily-task-form"><input name="task" aria-label="New task" placeholder="Add a task" maxlength="160" required><button type="submit" aria-label="Add task">+</button></form><div class="daily-simple-footer"><button class="subtle-button" data-daily="generate" ${working.size?'disabled':''}>&#8635; Generate more</button><button class="daily-icon-button" data-daily="incoming" aria-label="Add incoming message" title="Add incoming message">&#9993;+</button><details class="daily-info"><summary aria-label="Workspace information">i</summary><p>Local simulation. Replies stay in this browser; nothing is sent externally.</p></details></div>`;
  }
  function detail(i){const busy=working.has(i.id),isDone=i.status==='done';return `<p class="daily-message">${clean(i.body)}</p>${i.date>campusDay()?`<p class="daily-muted">Scheduled for ${clean(dayLabel(i.date))}</p>`:''}${i.kind==='email'?`<label class="daily-draft-label" for="daily-reply">${isDone?'Reply in workspace':'Suggested reply'}</label><textarea id="daily-reply" maxlength="3000" ${isDone||busy?'readonly':''}>${clean(i.sentReply||i.reply||'')}</textarea><p class="daily-muted">${isDone?'Recorded locally; not delivered to an email provider.':'Local reply only'}</p>`:''}${i.action==='reply-book'?`<p class="daily-muted">Calendar: ${i.startTime} - ${i.endTime}</p>`:''}${i.task?`<p class="daily-muted">Add task: ${clean(i.task)}</p>`:''}${busy?'<p role="status" class="daily-progress">Working...</p>':''}<div class="daily-detail-actions">${!isDone?`<button class="primary" data-daily="handle" data-id="${clean(i.id)}" ${busy?'disabled':''}>${busy?'Working...':i.kind==='task'?'Mark complete':i.kind==='email'?'Reply & handle':'Handle this'}</button><button class="subtle-button" data-daily="snooze" data-id="${clean(i.id)}" ${busy?'disabled':''}>Tomorrow</button>`:'<span class="daily-complete">&#10003; Handled</span>'}</div>`;}
  async function handle(id){
    const item=state.items.find(i=>i.id===id);if(!item||item.status==='done'||working.has(id))return;
    const draft=(selected===id?root.querySelector('#daily-reply')?.value:undefined)??item.reply;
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
    if(b.dataset.dailyItem){selected=selected===b.dataset.dailyItem?null:b.dataset.dailyItem;render();return;}
    if(b.dataset.daily==='open'){selected=selected===b.dataset.id?null:b.dataset.id;render();return;}
    if(b.dataset.daily==='calendar')openCalendar();
    if(b.dataset.daily==='handle')await handle(b.dataset.id);
    if(b.dataset.daily==='all'){const ids=state.items.filter(i=>outstanding(i)&&i.kind!=='task').map(i=>i.id);for(const id of ids)await handle(id);if(!ids.length)toast('Your inbox is already clear.');}
    if(b.dataset.daily==='snooze'){if(commit(n=>{const i=n.items.find(i=>i.id===b.dataset.id);i.date=shiftDay(campusDay(),1);log(n,i,'Moved to tomorrow: '+i.subject);})){render();toast('Moved to tomorrow.');}}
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
      const batch=[make(emails[(round*2)%emails.length],'email'),make(alerts[(round*2)%alerts.length],'notification'),make({sender:'Your planner',subject:ideas[round%ideas.length],body:'Make time for this today, or move it to tomorrow.'},'task'),make(emails[(round*2+1)%emails.length],'email'),make(alerts[(round*2+1)%alerts.length],'notification')];
      if(commit(n=>{n.items.unshift(...batch);n.generatedBatches=round+1;log(n,batch[0],'Added 2 emails, 2 alerts, and 1 task.');})){filter='all';selected=null;render();root.scrollTo({top:0,behavior:'smooth'});toast('Added 2 emails, 2 alerts, and 1 task.');if(state.autoReply)for(const item of batch.filter(i=>i.kind==='email'))await handle(item.id);}

    }
    if(b.dataset.daily==='incoming'){const item={id:crypto.randomUUID(),date:campusDay(),kind:'email',sender:'Study group',subject:'Can you share your discussion topic?',body:'We are planning our next study session. Please let us know which topic you would like to review.',time:new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',timeZone:'America/Chicago'}),priority:'normal',action:'reply',reply:'Thanks for organizing. I would like to review the most recent class topic and work through a few practice questions.',status:'pending'};if(commit(n=>n.items.unshift(item))){filter='all';selected=null;render();if(state.autoReply)await handle(item.id);}}
  });
  return {render};
}
