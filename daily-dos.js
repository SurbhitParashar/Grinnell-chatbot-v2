import { campusDay } from './calendar-model.js';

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
  let state=dailySeed(),selected=null,working=new Set(),steps=new Map(),skipped=new Set();
  try{const saved=JSON.parse(localStorage.getItem(DAILY_KEY));if(saved?.version===1&&Array.isArray(saved.items)&&Array.isArray(saved.activity))state=saved;}catch{/* Fresh workspace. */}
  function commit(change){const next=structuredClone(state);change(next);try{localStorage.setItem(DAILY_KEY,JSON.stringify(next));state=next;return true;}catch{toast('Could not save Daily Do\u2019s. Check browser storage and retry.');return false;}}
  function log(next,item,text){next.activity.unshift({id:crypto.randomUUID(),itemId:item.id,text,time:new Date().toISOString()});next.activity=next.activity.slice(0,100);}
  const due=i=>i.date<=campusDay();
  const outstanding=i=>due(i)&&i.status==='pending';
  const replyable=i=>i.kind==='email'||i.kind==='message';
  function render(){
    const queue=state.items.filter(i=>outstanding(i)&&!skipped.has(i.id));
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
      <div class="daily-simple-footer"><button class="subtle-button" data-daily="generate" ${busy?'disabled':''}>&#8635; Generate more</button><details class="daily-info"><summary aria-label="Workspace information">i</summary><p>Local workspace. No Gmail, Outlook, or Slack account is connected. Replies are recorded here, not delivered externally.</p></details></div>`;
  }
  function skip(){if(working.size||!selected)return;if(!commit(n=>{n.items.find(i=>i.id===selected).read=false;}))return;skipped.add(selected);selected=null;render();}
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
    const item=state.items.find(i=>i.id===id);if(!item||item.status==='done'||working.has(id))return;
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
      const batch=[make(emails[(round*2)%emails.length],'email'),make(alerts[(round*2)%alerts.length],'notification'),make({sender:'Your planner',subject:ideas[round%ideas.length],body:'Make time for this today, or move it to tomorrow.'},'task'),make(emails[(round*2+1)%emails.length],'email'),make(alerts[(round*2+1)%alerts.length],'notification')];
      if(commit(n=>{n.items.unshift(...batch);n.generatedBatches=round+1;log(n,batch[0],'Added 2 emails, 2 alerts, and 1 task.');})){selected=null;render();root.scrollTo({top:0,behavior:'smooth'});toast('Added 2 emails, 2 alerts, and 1 task.');}

    }

  });
  return {render};
}
