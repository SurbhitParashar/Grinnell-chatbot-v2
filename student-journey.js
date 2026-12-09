import {campusDay,shiftDay} from './calendar-model.js';
const journeyKey='persona-student-journey-v1';
const journeyEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const journeyResources=[
 {id:'aid',title:'Scholarships & grants',url:'https://www.grinnell.edu/admission/financial-aid/types-aid/scholarships',why:'Review aid routes and eligibility with Financial Aid.'},
 {id:'career',title:'Career exploration & preparation',url:'https://www.grinnell.edu/students/career',why:'Find advising, networking and application support.'},
 {id:'internships',title:'Internship opportunities',url:'https://career.grinnell.edu/channels/internships/',why:'Explore internships and prepare for work experience.'},
 {id:'research',title:'Research opportunities',url:'https://www.grinnell.edu/node/3994',why:'Explore faculty research and build a proposal.'},
 {id:'support',title:'Student support',url:'https://www.grinnell.edu/about/leadership/offices-services/student-affairs',why:'Find college support and the right office to contact.'}
];
export const journeyKinds=['Research','Internship','Project','Coursework','Presentation','Hackathon','LeetCode','Service learning','Leadership','Creative work','Note'];
const journeyGlyphs={Research:'Re',Internship:'In',Project:'Pj',Coursework:'Cw',Presentation:'Pr',Hackathon:'Hk',LeetCode:'Lc','Service learning':'Sv',Leadership:'Ld','Creative work':'Cr',Note:'Nt'};
const journeyPurposes={general:{label:'General',phrase:'a recommendation',order:[]},research:{label:'Research',phrase:'a research opportunity',order:['Research','Project','Presentation','Coursework','Hackathon','LeetCode']},internship:{label:'Internship or job',phrase:'an internship or job',order:['Internship','Project','Hackathon','Leadership','LeetCode','Research']},grad:{label:'Graduate school',phrase:'graduate school',order:['Research','Presentation','Coursework','Project','Creative work']},scholarship:{label:'Scholarship',phrase:'a scholarship',order:['Service learning','Leadership','Research','Creative work','Project']}};
const journeyStages=[['drafting','Drafting'],['asked','Asked'],['agreed','Agreed'],['submitted','Submitted'],['thanked','Thanked']];
const journeyAskPurpose={Research:'research',Internship:'internship',Job:'internship','Graduate school':'grad',Scholarship:'scholarship',Other:'general'};

// ---- Pure date helpers (dates are YYYY-MM-DD in Grinnell time)
const journeyNoon=d=>Date.parse(d+'T12:00:00Z');
export function journeyDays(from,to){return Math.round((journeyNoon(to)-journeyNoon(from))/864e5);}
export function journeyFormatDay(d,today=campusDay()){const t=new Date(journeyNoon(d));if(isNaN(t))return d||'';const opts={month:'short',day:'numeric',timeZone:'UTC'};if(d.slice(0,4)!==today.slice(0,4))opts.year='numeric';return t.toLocaleDateString('en-US',opts);}
export function journeyCountdown(d,today=campusDay()){const n=journeyDays(today,d);return n===0?'today':n===1?'tomorrow':n>1?`in ${n} days`:n===-1?'1 day late':`${-n} days late`;}
export function journeySemester(d){const [y,m]=String(d).split('-').map(Number);if(!y||!m)return {key:'undated',label:'Undated',order:-1};if(m>=8)return {key:y+'-F',label:'Fall '+y,season:'F',year:y,order:y*3+2};if(m>=6)return {key:y+'-U',label:'Summer '+y,season:'U',year:y,order:y*3+1};return {key:y+'-S',label:'Spring '+y,season:'S',year:y,order:y*3};}
// Index 0-7 on a four-year bar (Fall/Spring pairs); summer joins the spring before it.
export function journeyBarIndex(d,startFall){const s=journeySemester(d);if(s.season==='F')return (s.year-startFall)*2;if(s.season)return (s.year-1-startFall)*2+1;return -1;}
export function journeyStartFall(year,today=campusDay()){const n=Number(year);if(!(n>=1&&n<=4))return null;const [y,m]=today.split('-').map(Number);return (m>=8?y:y-1)-(n-1);}

// ---- Read a one-line description of something that happened. Deterministic: no model call.
const journeyKindWords=[['LeetCode',/\bleet ?code\b/i],['Hackathon',/\bhack(?:athon| day)\b/i],['Internship',/\bintern(?:ship|ed|ing)?\b/i],['Research',/\b(?:research|lab|poster|thesis|literature review|experiment)\b/i],['Service learning',/\b(?:volunteer\w*|service|tutor\w*|community)\b/i],['Presentation',/\b(?:present\w*|talk|conference|spoke|symposium)\b/i],['Creative work',/\b(?:exhibit\w*|perform\w*|concert|recital|poem|zine|gallery|short story)\b/i],['Leadership',/\b(?:led|president|captain|organi[sz]ed|chair\w*|founded|mentored)\b/i],['Coursework',/\b(?:class|course|assignment|midterm|final project|essay|problem set)\b/i],['Project',/\b(?:built|project|prototype|app|website|made|designed|shipped)\b/i]];
const journeySkillWords=[['Python',/\bpython\b/i],['JavaScript',/\b(?:javascript|js)\b/i],['Java',/\bjava\b/i],['SQL',/\bsql\b/i],['R',/\bin r\b|\br studio\b|\brstudio\b/i],['React',/\breact\b/i],['Statistics',/\bstatistic\w*\b/i],['Data analysis',/\bdata\b|\banalysis\b|\banaly[sz]ed\b/i],['Machine learning',/\bmachine learning\b|\bml\b/i],['Algorithms',/\b(?:leet ?code|algorithm\w*)\b/i],['Writing',/\b(?:wrote|writing|essay|zine|poem)\b/i],['Public speaking',/\b(?:present\w*|talk|spoke|conference)\b/i],['Research methods',/\b(?:research|experiment|literature review)\b/i],['Leadership',/\b(?:led|president|captain|organi[sz]ed|chair\w*)\b/i],['Teamwork',/\b(?:team|group|together)\b/i],['Design',/\b(?:design\w*|figma)\b/i],['Teaching',/\btutor\w*|\bteach\w*/i]];
const journeyMonths=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const journeyWeekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
export function journeyGuess(text,today=campusDay()){
 let t=String(text||'').trim().replace(/\s+/g,' ');let date=today;
 const take=re=>{const m=t.match(re);if(m)t=(t.slice(0,m.index)+t.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim();return m;};
 let m;
 if((m=take(/\b\d{4}-\d{2}-\d{2}\b/)))date=m[0];
 else if(take(/\b(?:on )?yesterday\b/i))date=shiftDay(today,-1);
 else if(take(/\b(?:today|this morning|this afternoon|tonight)\b/i))date=today;
 else if(take(/\blast week\b/i))date=shiftDay(today,-7);
 else if((m=take(/\b(\d{1,2}) days? ago\b/i)))date=shiftDay(today,-Number(m[1]));
 else if((m=take(/\b(?:on |last )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i))){const back=(new Date(journeyNoon(today)).getUTCDay()-journeyWeekdays.indexOf(m[1].toLowerCase())+7)%7;date=shiftDay(today,-back);}
 else if((m=take(/\b(?:on )?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? (\d{1,2})\b/i))){const mo=journeyMonths.indexOf(m[1].slice(0,3).toLowerCase())+1,day=Number(m[2]);let y=Number(today.slice(0,4));const pad=n=>String(n).padStart(2,'0');let d=`${y}-${pad(mo)}-${pad(day)}`;if(d>today)d=`${y-1}-${pad(mo)}-${pad(day)}`;if(!isNaN(journeyNoon(d)))date=d;}
 const source=String(text||'');
 const kind=(journeyKindWords.find(([,re])=>re.test(source))||['Note'])[0];
 let count=0,unit='';const c=source.match(/\b(\d{1,5})\s+(?:leet ?code\s+)?(problems?|questions?|hours?|pages?|performances?|shifts?|sessions?|events?)\b/i)||source.match(/\b(\d{1,5})\s+leet ?code\b/i);
 if(c){count=Number(c[1]);unit=(c[2]||'problems').toLowerCase().replace(/^(problem|question|hour|page|performance|shift|session|event)$/,'$1s');}
 const skills=journeySkillWords.filter(([,re])=>re.test(source)).map(([s])=>s).slice(0,4).join(', ');
 const title=(t.replace(/^(?:i|we)\s+/i,'').replace(/[.!\s]+$/,'')||source).slice(0,140);
 return {title:title.charAt(0).toUpperCase()+title.slice(1),kind,date,count,unit,skills,notes:source.slice(0,2000)};
}

export function emptyJourney(){return {version:1,profile:{name:'',major:'',year:'',interests:'',goals:'',useInChat:false},entries:[],bookmarks:[],reminders:[],pcard:null,asks:[],settings:{reflect:false},reflected:{}};}
function journeyNormalize(s){const base=emptyJourney();if(s?.version!==1||!s.profile||!['entries','bookmarks','reminders'].every(k=>Array.isArray(s[k])))return null;return {...base,...s,profile:{...base.profile,...s.profile},asks:Array.isArray(s.asks)?s.asks:[],settings:{...base.settings,...(s.settings||{})},reflected:s.reflected&&typeof s.reflected==='object'?s.reflected:{}};}
const journeyCountText=e=>Number(e.count)>0?`${e.count} ${e.unit||(e.kind==='LeetCode'?'problems':'logged')}`:'';
export function facultyBrief(state,{purpose='general',ids=null,to=''}={}){
 const p=state.profile,info=journeyPurposes[purpose]||journeyPurposes.general,rank=k=>{const i=info.order.indexOf(k);return i<0?99:i;};
 const entries=state.entries.filter(e=>ids?ids.includes(e.id):e.share).sort((a,b)=>rank(a.kind)-rank(b.kind)||String(b.date||'').localeCompare(String(a.date||'')));
 return [`STUDENT BRIEF: ${p.name||'Your name'}`,...(to?[`Prepared for: ${to}`]:[]),`Major: ${p.major||'Not entered'} | Year: ${p.year||'Not entered'}`,`Interests: ${p.interests||'Not entered'}`,`Goals: ${p.goals||'Not entered'}`,'',`Purpose: context for a conversation about ${info.phrase}. This is a student-authored record, not an endorsement or verified transcript.`,'',
  ...entries.flatMap(e=>[`${e.date||'Undated'} | ${e.kind||'Note'} | ${e.title}`,e.notes||'',e.skills?'Skills: '+e.skills:'',journeyCountText(e)?'Count: '+journeyCountText(e):'',e.url?'Evidence: '+e.url:'','']),
  ...(!entries.length?['No experiences selected yet. Add entries and choose which to include.','']:[]),
  'Suggested request:',`Would you be comfortable discussing whether you could write a recommendation for ${info.phrase} based on our work together? I can share this brief, relevant work, my goals and the deadline. Please let me know what additional context would help.`].filter((x,i,a)=>!(x===''&&a[i-1]==='')).join('\n');
}
export function journeyRecommendations(profile){const year=profile.year,major=profile.major||'';const majorFocus=/computer|computing|\bcs\b|data|math/i.test(major)?'Build a small project, record your problem-solving approach, and bring your code or analysis to a faculty conversation.':/biology|chemistry|physics|science|neuro/i.test(major)?'Keep a research question, methods notes and results in your timeline; discuss lab or research opportunities with an adviser.':/history|english|literature|art|music|philosophy/i.test(major)?'Collect writing, creative work and critical reflections into a portfolio to discuss with faculty.':/economics|sociology|psychology|political|anthropology/i.test(major)?'Document fieldwork, data analysis or community projects, including your methods and what you learned.':'Bring one specific project or research question to an adviser and record what you learn.';return {majorFocus,focus:year==='1'?'Explore interests, meet an adviser, and record your first projects.':year==='2'?'Build depth through research, internships and a faculty relationship.':year==='3'?'Develop a focused portfolio and plan applications with your advisers.':year==='4'?'Prepare your portfolio, recommendation requests and transition plan.':'Set your major and year to shape your next steps.',resources:[...journeyResources].sort((a,b)=>{const order=year==='1'?['support','career','research','aid','internships']:year==='4'?['career','internships','research','aid','support']:['research','internships','career','aid','support'];return order.indexOf(a.id)-order.indexOf(b.id);})};}
const journeyStarters={'1':[['Log a class project','Worked on a class project: '],['Save an adviser meeting','@reminder'],['Note a club you joined','Joined a club: ']],'2':[['Log research or lab work','Helped with research: '],['Log a project you built','Built a project: '],['Save an application deadline','@reminder']],'3':[['Log an internship','Started an internship: '],['Ask a professor for a letter','@ask'],['Save an application deadline','@reminder']],'4':[['Ask a professor for a letter','@ask'],['Log your thesis or capstone work','Worked on my capstone: '],['Save a graduate school deadline','@reminder']]};

export function setupStudentJourney({toast,saveCalendar,openJourney}){
 let state=emptyJourney();try{state=journeyNormalize(JSON.parse(localStorage.getItem(journeyKey)))||state;}catch{}
 const root=document.querySelector('#journey-view'),esc=journeyEscape;
 let pending=null,undoState=null,undoTimer=null;const filter={q:'',kind:'',sem:'',brief:false};
 function persist(next){try{localStorage.setItem(journeyKey,JSON.stringify(next));state=next;updateBadge();return true;}catch{toast('Could not save your journey on this device.');return false;}}
 function change(fn){const next=structuredClone(state);fn(next);return persist(next);}
 const today=()=>campusDay();
 // Everything that should surface in Daily Do's today.
 function due(){
  const d=today(),out=[];
  for(const r of state.reminders){if(r.done)continue;
   if(r.date<=d)out.push({id:r.id,subject:r.title,body:'Saved reminder for '+r.date,date:r.date});
   else if(Number(r.lead)>0&&!r.leadDone&&d>=shiftDay(r.date,-Number(r.lead)))out.push({id:'lead:'+r.id,subject:'Coming up: '+r.title,body:`${r.title} is due ${journeyFormatDay(r.date,d)} (${journeyCountdown(r.date,d)}).`,date:d});}
  for(const a of state.asks){const done=a.dismissed||{},who=a.person;
   if(['drafting','asked'].includes(a.status)&&a.deadline&&d>=shiftDay(a.deadline,-7)&&!done.follow)out.push({id:`ask:${a.id}:follow`,subject:`Follow up with ${who}`,body:`Your ${a.purpose.toLowerCase()} recommendation is due ${journeyFormatDay(a.deadline,d)} (${journeyCountdown(a.deadline,d)}). Status: ${a.status}.`,date:d});
   if(a.status==='agreed'&&a.deadline&&d>=shiftDay(a.deadline,-3)&&!done.check)out.push({id:`ask:${a.id}:check`,subject:`Check that ${who} has submitted`,body:`The ${a.purpose.toLowerCase()} recommendation is due ${journeyFormatDay(a.deadline,d)}.`,date:d});
   if(a.status==='submitted'&&!done.thanks)out.push({id:`ask:${a.id}:thanks`,subject:`Send a thank-you to ${who}`,body:`${who} submitted your ${a.purpose.toLowerCase()} recommendation. A short thank-you note is a good close.`,date:d});}
  if(state.settings.reflect){const dow=new Date(journeyNoon(d)).getUTCDay();if([5,6,0].includes(dow)){const friday=shiftDay(d,-((dow+2)%7));if(!state.reflected[friday])out.push({id:'reflect:'+friday,subject:'Anything worth logging from this week?',body:'Open Journey and type one line about something you worked on, learned or finished this week.',date:d,question:'Show my timeline'});}}
  return out;
 }
 function updateBadge(){const badge=document.querySelector('#journey-count');if(badge){const n=due().length;badge.textContent=n||'';badge.hidden=!n;}}
 const yearLabel=y=>y==='4'?'Final year':y?'Year '+y:'';
 const loose=()=>state.entries.filter(e=>(e.kind||'Note')==='Note');
 const moments=()=>state.entries.filter(e=>(e.kind||'Note')!=='Note');

 function barHtml(){
  const start=journeyStartFall(state.profile.year,today());
  if(start===null)return `<button class="jr-bar-empty" data-journey="profile">Set your college year to see your four years</button>`;
  const counts=Array(8).fill(0),now=journeyBarIndex(today(),start);for(const e of moments()){const i=journeyBarIndex(e.date,start);if(i>=0&&i<8)counts[i]++;}
  const segs=counts.map((n,i)=>{const state_=i<now?'past':i===now?'now':'future';const label=`${i%2?'Spring':'Fall'} ${start+Math.floor(i/2)+(i%2)}`;return `<li class="${state_}" title="${label}: ${n} ${n===1?'moment':'moments'}"><span class="jr-ticks">${n>5?`<b>${n}</b>`:'<i></i>'.repeat(n)}</span></li>`;}).join('');
  const total=counts.reduce((a,b)=>a+b,0);
  return `<div class="jr-bar" role="img" aria-label="Four years from Fall ${start}: ${total} moments recorded, current semester ${now+1} of 8"><ol>${segs}</ol><div class="jr-bar-years" aria-hidden="true">${[1,2,3,4].map(n=>`<span>Y${n}</span>`).join('')}</div></div>`;
 }
 function aiLine(){const on=state.profile.useInChat,n=state.entries.filter(e=>e.share).length;return `<p class="jr-ai"><span class="jr-ai-dot ${on?'on':''}" aria-hidden="true"></span>${on?`AI chat can use your profile${n===0?'':n<=3?` and ${n} selected ${n===1?'moment':'moments'}`:` and up to 3 of ${n} selected moments`}.`:'AI chat does not see your Journey.'} <button data-journey="privacy">${on?'Review':'What would it see?'}</button></p>`;}
 function menuHtml(){
  const pc=state.pcard,age=pc?journeyDays(String(pc.updated).slice(0,10),today()):0;
  return `<div class="dd-menu jr-menu"><button class="dd-menu-toggle" data-menu aria-label="More journey options" aria-expanded="false" aria-controls="jr-menu-pop"><span aria-hidden="true">···</span></button><div class="dd-menu-pop" id="jr-menu-pop" hidden>
   <button data-journey="profile">Edit profile</button>
   <div class="jr-wallet"><button data-journey="pcard">P-card balance</button><p>${pc?`<strong>${esc(pc.currency)} ${Number(pc.amount).toFixed(2)}</strong> · checked ${age<=0?'today':age===1?'yesterday':age+' days ago'}${age>=14?' · <em>worth checking again</em>':''}`:'Not recorded'}</p></div>
   <button data-journey="export">Download backup</button><button data-journey="import">Restore from backup</button>
   <label class="jr-menu-check"><input type="checkbox" data-setting="reflect" ${state.settings.reflect?'checked':''}> Friday reflection in Daily Do's</label>
   <p>Your Journey is saved in this browser only. Download a backup to keep a copy or move it to another device.</p></div></div>`;
 }
 function previewHtml(){
  if(!pending)return '';const g=pending,meta=[journeyFormatDay(g.date,today()),journeySemester(g.date).label,journeyCountText(g),g.skills&&'Skills: '+g.skills].filter(Boolean);
  return `<div class="jr-preview" role="status"><p class="jr-preview-head"><span class="jr-glyph k-${esc(g.kind.replace(/\s/g,'-').toLowerCase())}" aria-hidden="true">${journeyGlyphs[g.kind]}</span><span><small>${esc(g.kind==='Note'?'Loose note':g.kind)}</small><strong>${esc(g.title)}</strong></span></p><p class="jr-preview-meta">${meta.map(esc).join(' · ')}</p><div class="jr-preview-actions"><button class="jr-primary" data-preview="save">Save</button><button data-preview="edit">Edit details</button><button data-preview="cancel">Cancel</button></div><small class="jr-fine">Persona read the type and date from your words. Saved privately, not added to your brief.</small></div>`;
 }
 function noteHtml(){
  const p=state.profile,rec=journeyRecommendations(p);
  const starters=!moments().length?(journeyStarters[p.year]||[['Set your major and year','@profile'],['Log something you built or studied','Worked on: '],['Save an important date','@reminder']]):[];
  return `<p class="jr-note"><span>Persona</span>${esc(rec.focus)}${p.major?' '+esc(rec.majorFocus):''}</p>${starters.length?`<div class="jr-starters">${starters.map(([label,v])=>`<button data-starter="${esc(v)}">${esc(label)}</button>`).join('')}</div>`:''}`;
 }
 function datesHtml(){
  const d=today(),open=state.reminders.filter(r=>!r.done).sort((a,b)=>a.date.localeCompare(b.date));
  return `<section class="jr-sec" aria-label="Coming up"><header><h2>Coming up</h2><button data-journey="reminder">Add important date</button></header>${open.length?`<ol class="jr-rows">${open.map(r=>`<li class="jr-date ${r.date<d?'late':r.date===d?'today':''}"><span class="jr-when"><strong>${esc(journeyFormatDay(r.date,d))}</strong><small>${esc(journeyCountdown(r.date,d))}</small></span><span class="jr-what">${esc(r.title)}${Number(r.lead)>0?`<small>Early reminder ${r.lead==1?'1 day':r.lead+' days'} before</small>`:''}</span><span class="jr-row-actions"><button data-complete-reminder="${esc(r.id)}" aria-label="Mark ${esc(r.title)} done">Done</button><button data-delete-reminder="${esc(r.id)}" aria-label="Remove ${esc(r.title)} reminder">Remove</button></span></li>`).join('')}</ol>`:'<p class="jr-empty">No dates yet. Deadlines you save here show up in Daily Do\'s when they are due.</p>'}</section>`;
 }
 function asksHtml(){
  const d=today(),asks=[...state.asks].sort((a,b)=>(a.status==='thanked')-(b.status==='thanked')||String(a.deadline||'9').localeCompare(String(b.deadline||'9')));
  return `<section class="jr-sec" aria-label="Recommendations"><header><h2>Recommendations</h2><button data-journey="ask">Ask a professor</button></header>${asks.length?`<ol class="jr-rows">${asks.map(a=>{const i=journeyStages.findIndex(([k])=>k===a.status),next=journeyStages[i+1];return `<li class="jr-ask ${a.status}"><div class="jr-ask-main"><strong>${esc(a.person)}</strong><small>${esc(a.purpose)}${a.deadline?` · due ${esc(journeyFormatDay(a.deadline,d))} (${esc(journeyCountdown(a.deadline,d))})`:''}</small><ol class="jr-stages" aria-label="Status: ${esc(journeyStages[i]?.[1]||a.status)}">${journeyStages.map(([k,l],j)=>`<li class="${j<i?'done':j===i?'now':''}"><span>${l}</span></li>`).join('')}</ol></div><span class="jr-row-actions">${next?`<button data-ask-next="${esc(a.id)}">Mark ${next[1].toLowerCase()}</button>`:''}<button data-ask-brief="${esc(a.id)}" aria-label="Build brief for ${esc(a.person)}">Brief</button><button data-ask-edit="${esc(a.id)}" aria-label="Edit ${esc(a.person)} request">Edit</button><button data-delete-ask="${esc(a.id)}" aria-label="Remove ${esc(a.person)} request">Remove</button></span></li>`;}).join('')}</ol>`:'<p class="jr-empty">Track who you have asked for a letter. Persona reminds you to follow up before the deadline and to say thank you.</p>'}</section>`;
 }
 function trayHtml(){
  const notes=loose();if(!notes.length)return '';
  return `<div class="jr-tray"><h3>Loose notes <span>${notes.length}</span></h3><ol>${notes.map(n=>{const g=journeyGuess(n.notes||n.title,n.date||today());return `<li><p>${esc(n.title)}</p><span class="jr-tray-hint">${g.kind!=='Note'?`Looks like ${esc(g.kind.toLowerCase())}${g.skills?' · '+esc(g.skills):''}`:'Add a type, date and skills to make it part of your story'}</span><span class="jr-row-actions"><button data-promote="${esc(n.id)}">Make it a moment</button><button data-delete-entry="${esc(n.id)}" aria-label="Delete ${esc(n.title)}">Delete</button></span></li>`;}).join('')}</ol></div>`;
 }
 function storyBody(){
  const d=today(),q=filter.q.trim().toLowerCase();
  const list=moments().filter(e=>(!filter.kind||e.kind===filter.kind)&&(!filter.sem||journeySemester(e.date).key===filter.sem)&&(!filter.brief||e.share)&&(!q||[e.title,e.notes,e.skills,e.kind].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(!moments().length)return '<p class="jr-empty">Your story starts with one moment. Type it in the line at the top.</p>';
  if(!list.length)return '<p class="jr-empty">No moments match. <button class="jr-link" data-clear-filter>Clear filters</button></p>';
  const groups=new Map();for(const e of list){const s=journeySemester(e.date);if(!groups.has(s.key))groups.set(s.key,{s,items:[]});groups.get(s.key).items.push(e);}
  return [...groups.values()].sort((a,b)=>b.s.order-a.s.order).map(({s,items})=>`<section class="jr-chapter"><h3>${esc(s.label)}<span>${items.length} ${items.length===1?'moment':'moments'}</span></h3><ol>${items.map(e=>`<li class="jr-moment"><span class="jr-glyph k-${esc(String(e.kind).replace(/\s/g,'-').toLowerCase())}" aria-hidden="true">${journeyGlyphs[e.kind]||'Nt'}</span><div class="jr-moment-body"><p class="jr-m-meta">${esc(e.kind)} · ${esc(journeyFormatDay(e.date,d))}${journeyCountText(e)?' · '+esc(journeyCountText(e)):''}${e.share?' · <em>in brief</em>':''}</p><h4>${esc(e.title)}</h4>${e.notes&&e.notes!==e.title?`<p class="jr-m-notes">${esc(e.notes)}</p>`:''}${e.skills?`<p class="jr-m-skills">${e.skills.split(',').map(s=>s.trim()).filter(Boolean).slice(0,5).map(esc).join(' · ')}</p>`:''}<div class="jr-m-actions">${e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener">Evidence</a>`:''}<button data-edit-entry="${esc(e.id)}" aria-label="Edit ${esc(e.title)}">Edit</button><button data-delete-entry="${esc(e.id)}" aria-label="Delete ${esc(e.title)}">Delete</button></div></div></li>`).join('')}</ol></section>`).join('');
 }
 function storyHtml(){
  const ms=moments(),sems=[...new Map(ms.map(e=>{const s=journeySemester(e.date);return [s.key,s];})).values()].sort((a,b)=>b.order-a.order),kinds=journeyKinds.filter(k=>ms.some(e=>e.kind===k));
  return `<section class="jr-sec jr-story" aria-label="Story"><header><h2>Story <span>${ms.length}</span></h2></header>${ms.length>1?`<div class="jr-filter"><input type="search" data-filter="q" value="${esc(filter.q)}" placeholder="Search your story" aria-label="Search your story"><select data-filter="kind" aria-label="Filter by type"><option value="">All types</option>${kinds.map(k=>`<option ${filter.kind===k?'selected':''}>${esc(k)}</option>`).join('')}</select><select data-filter="sem" aria-label="Filter by semester"><option value="">All semesters</option>${sems.map(s=>`<option value="${s.key}" ${filter.sem===s.key?'selected':''}>${esc(s.label)}</option>`).join('')}</select><label class="jr-filter-check"><input type="checkbox" data-filter="brief" ${filter.brief?'checked':''}> In brief</label></div>`:''}${trayHtml()}<div class="jr-story-body">${storyBody()}</div></section>`;
 }
 function skillsHtml(){
  const tally=new Map();for(const e of moments())for(const s of String(e.skills||'').split(',').map(x=>x.trim()).filter(Boolean)){const k=s.toLowerCase();const v=tally.get(k)||{name:s,n:0};v.n++;tally.set(k,v);}
  const text=moments().map(e=>[e.title,e.notes,e.skills].join(' ')).join(' ').toLowerCase();
  const gaps=String(state.profile.interests||'').split(/[,;]/).map(s=>s.trim()).filter(s=>s&&!text.includes(s.toLowerCase())).slice(0,5);
  const units=new Map();for(const e of moments())if(Number(e.count)>0){const u=e.unit||(e.kind==='LeetCode'?'problems':'logged');units.set(u,(units.get(u)||0)+Number(e.count));}
  if(!tally.size&&!gaps.length&&!units.size)return '';
  const skills=[...tally.values()].sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
  return `<section class="jr-sec" aria-label="Skills index"><header><h2>Skills index</h2></header>${skills.length?`<ul class="jr-skill-list">${skills.map(s=>`<li><button data-skill="${esc(s.name)}" aria-label="Show moments with ${esc(s.name)}">${esc(s.name)}<span>${s.n}</span></button></li>`).join('')}</ul>`:''}${units.size?`<p class="jr-counts">${[...units].map(([u,n])=>`<strong>${n}</strong> ${esc(u)}`).join(' · ')}</p>`:''}${gaps.length?`<p class="jr-gap">Interests with no moment yet: ${gaps.map(esc).join(', ')}</p>`:''}</section>`;
 }
 function savedHtml(){
  const rec=journeyRecommendations(state.profile),suggested=rec.resources.filter(r=>!state.bookmarks.some(b=>b.url===r.url)).slice(0,3);
  return `<section class="jr-sec" aria-label="Saved"><header><h2>Saved</h2><button data-journey="bookmark">Save a link or tip</button></header><ol class="jr-rows">${state.bookmarks.map(b=>`<li class="jr-saved"><span class="jr-what">${b.url?`<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.title)}</a>`:`<strong>${esc(b.title)}</strong>`}${b.note?`<small>${esc(b.note)}</small>`:''}</span><span class="jr-row-actions"><button data-bookmark-reminder="${esc(b.id)}" aria-label="Remind me about ${esc(b.title)}">Remind me</button><button data-delete-bookmark="${esc(b.id)}" aria-label="Remove ${esc(b.title)}">Remove</button></span></li>`).join('')}${suggested.map(r=>`<li class="jr-saved suggested"><span class="jr-what"><a href="${r.url}" target="_blank" rel="noopener">${esc(r.title)}</a><small>${esc(r.why)}</small></span><span class="jr-row-actions"><button data-save-resource="${r.id}" aria-label="Bookmark ${esc(r.title)}">Save</button></span></li>`).join('')}</ol>${suggested.length?`<p class="jr-fine">Suggested links are official Grinnell pages, ordered for ${esc(yearLabel(state.profile.year)||'your year')}.</p>`:''}</section>`;
 }
 function undoHtml(){return undoState?`<div class="jr-undo" role="status"><span>${esc(undoState.text)}</span><button data-journey-undo>Undo</button></div>`:'';}
 function render(){
  const p=state.profile,kicker=[p.major,yearLabel(p.year),journeySemester(today()).label].filter(Boolean).join(' · ');
  updateBadge();
  root.innerHTML=`<header class="jr-head"><div class="jr-head-row"><div><p class="jr-kicker">${esc(kicker)}</p><h1>${esc(p.name||'Your journey')}</h1></div><div class="jr-tools"><button class="jr-tool" data-journey="brief">Faculty brief</button>${menuHtml()}</div></div>${barHtml()}${aiLine()}</header>
  <form class="jr-capture" data-capture><label for="jr-capture-input" class="jr-capture-label">What happened?</label><div class="jr-capture-row"><input id="jr-capture-input" name="capture" maxlength="300" autocomplete="off" placeholder="e.g. Presented my poster at the symposium yesterday"><button type="submit">Log it</button></div><p class="jr-capture-alt"><button type="button" data-journey="entry">Add experience</button><span aria-hidden="true">·</span><button type="button" data-journey="notes">Collect notes</button></p></form>
  ${previewHtml()}${noteHtml()}${datesHtml()}${asksHtml()}${storyHtml()}${skillsHtml()}${savedHtml()}${undoHtml()}`;
 }
 function refreshStory(){const body=root.querySelector('.jr-story-body');if(body)body.innerHTML=storyBody();}
 function remove(collection,id,label){const before=structuredClone(state);if(!change(n=>{n[collection]=n[collection].filter(x=>x.id!==id);}))return;clearTimeout(undoTimer);undoState={text:`Removed “${String(label||'item').slice(0,60)}”.`,before};undoTimer=setTimeout(()=>{undoState=null;root.querySelector('.jr-undo')?.remove();},7000);render();}

 const modal=document.querySelector('#modal'),content=document.querySelector('#modal-content');
 const field=(label,name,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
 const select=(label,name,options,value)=>`<label>${label}<select name="${name}" aria-label="${label}">${options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`;}).join('')}</select></label>`;
 function showForm(kind,item={}){openJourney();const p=state.profile;let body='';
  if(kind==='profile')body=field('Name','name',p.name,'text','maxlength="100"')+field('Major','major',p.major,'text','maxlength="100"')+`<label>Year<select name="year" aria-label="Year"><option value="">Choose your year</option>${[1,2,3,4].map(n=>`<option value="${n}" ${p.year==n?'selected':''}>${n===4?'Final year':'Year '+n}</option>`).join('')}</select></label>`+field('Interests (comma separated)','interests',p.interests,'text','maxlength="400"')+`<label>Goals<textarea name="goals" maxlength="800">${esc(p.goals)}</textarea></label><label class="journey-check"><input name="useInChat" type="checkbox" ${p.useInChat?'checked':''}>Use my profile and selected experiences to personalize AI chat (relevant details are sent to Groq).</label>`;
  if(kind==='entry')body=field('Experience title','title',item.title,'text','required maxlength="140"')+`<label>Type<select name="kind" aria-label="Experience type">${journeyKinds.map(k=>`<option ${(item.kind||'Project')===k?'selected':''}>${k}</option>`).join('')}</select></label>`+field('Date','date',item.date||today(),'date','required')+`<label>Your contribution and progress<textarea name="notes" maxlength="2000" placeholder="What did you do, and what came of it?">${esc(item.notes||'')}</textarea></label>`+field('Skills (comma separated)','skills',item.skills,'text','maxlength="300"')+field('Evidence URL (optional)','url',item.url,'url')+`<div class="jr-form-pair">${field('Count (optional)','count',item.count||0,'number','min="0" max="100000" step="1"')}${field('Counting what?','unit',item.unit||(item.kind==='LeetCode'?'problems':''),'text','maxlength="30" placeholder="problems, hours, pages"')}</div><label class="journey-check"><input name="share" type="checkbox" ${item.share?'checked':''}>Include in faculty brief and personalized chat</label>`;
  if(kind==='notes')body='<label>Paste notes, one item per line<textarea name="notes" required maxlength="6000" placeholder="Built a prototype with my project group\nQuestions to ask my adviser"></textarea></label><p>Each line becomes a private loose note. Use “Make it a moment” later to add a type, date and skills.</p>';
  if(kind==='bookmark')body=field('Resource or tip','title',item.title,'text','required maxlength="180"')+field('URL (optional)','url',item.url,'url')+field('Why you saved it','note',item.note,'text','maxlength="400"');
  if(kind==='reminder')body=field('Reminder','title',item.title,'text','required maxlength="180"')+field('Date','date',item.date||today(),'date','required')+select('Early reminder','lead',[['0','None'],['1','1 day before'],['3','3 days before'],['7','1 week before']],item.lead||'0')+`<label class="journey-check"><input type="checkbox" name="calendar">Also block time in my calendar (Grinnell time)</label><div class="jr-form-pair">${field('Start','time',item.time||'09:00','time')}${select('Length','duration',[['15','15 minutes'],['30','30 minutes'],['60','1 hour']],'15')}</div>`;
  if(kind==='ask')body=field('Professor or mentor','person',item.person,'text','required maxlength="120"')+select('Purpose','purpose',Object.keys(journeyAskPurpose),item.purpose||'Research')+field('Deadline (optional)','deadline',item.deadline||'','date')+select('Status','status',journeyStages,item.status||'drafting')+`<label>Notes<textarea name="notes" maxlength="1000" placeholder="Where to submit, what they asked for">${esc(item.notes||'')}</textarea></label><p>Persona adds a follow-up to Daily Do's a week before the deadline, a check three days before, and a thank-you reminder once it is submitted.</p>`;
  if(kind==='pcard')body=field('Recorded balance','amount',state.pcard?.amount??'','number','required min="0" max="1000000" step="0.01"')+`<label>Currency<select name="currency" aria-label="Currency">${['USD','INR','EUR','GBP'].map(c=>`<option ${state.pcard?.currency===c?'selected':''}>${c}</option>`).join('')}</select></label><p>Enter the amount you checked yourself. No account number or login is needed. This is not a live card connection.</p>`;
  if(kind==='privacy')body=`<label class="journey-check"><input name="useInChat" type="checkbox" ${p.useInChat?'checked':''}>Let AI chat use my profile and selected moments (sent to Groq with a question).</label><div class="jr-privacy"><p><strong>Sent when this is on</strong></p><ul><li>Your profile: name, major, year, interests and goals</li><li>Up to 3 moments marked “in brief” that best match your question: title, date, type, the first 400 characters of notes, and skills</li></ul><p><strong>Never sent</strong></p><ul><li>Loose notes and moments not in your brief</li><li>Dates, recommendation requests and saved links</li><li>Your P-card record</li></ul><p>Questions answered directly from Journey, like “show my timeline”, stay on this device.</p></div>`;
  const titles={profile:'Your profile',entry:item.id?'Edit experience':'Record an experience',notes:'Collect your notes',bookmark:'Save for later',reminder:'Important date',ask:item.id?'Edit recommendation request':'Ask a professor',pcard:'P-card record',privacy:'What AI chat can see'};
  content.innerHTML=`<h2>${titles[kind]}</h2><form class="journey-form">${body}<button class="primary" type="submit">Save</button></form>`;modal.showModal();
  const form=content.querySelector('form');if(kind==='entry'){const kindSel=form.querySelector('[name=kind]'),unit=form.querySelector('[name=unit]');kindSel.onchange=()=>{if(kindSel.value==='LeetCode'&&!unit.value)unit.value='problems';};}
  form.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),id=item.id||crypto.randomUUID();
   for(const k of ['date','deadline'])if(d[k]&&!/^\d{4}-\d{2}-\d{2}$/.test(d[k]))return;
   if(d.url&&!/^https?:\/\//i.test(d.url)){toast('Use an http or https evidence link.');return;}
   if(d.amount!==undefined&&(!Number.isFinite(Number(d.amount))||Number(d.amount)<0)){toast('Enter a valid balance.');return;}
   const okay=change(n=>{
    if(kind==='profile')n.profile={...d,useInChat:d.useInChat==='on'};
    if(kind==='privacy')n.profile.useInChat=d.useInChat==='on';
    if(kind==='entry'){const entry={title:d.title,kind:d.kind,date:d.date,notes:d.notes,skills:d.skills,url:d.url,unit:String(d.unit||'').trim(),id,count:Number(d.count)||0,share:d.share==='on'};n.entries=n.entries.filter(x=>x.id!==id);n.entries.push(entry);}
    if(kind==='notes')for(const line of d.notes.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30))n.entries.push({id:crypto.randomUUID(),title:line.slice(0,140),notes:line,date:today(),kind:'Note',count:0,share:false});
    if(kind==='bookmark')n.bookmarks.push({...d,id});
    if(kind==='reminder'){n.reminders=n.reminders.filter(x=>x.id!==id);n.reminders.push({id,title:d.title,date:d.date,done:false,lead:Number(d.lead)||0,leadDone:false});}
    if(kind==='ask'){const prev=n.asks.find(x=>x.id===id);n.asks=n.asks.filter(x=>x.id!==id);n.asks.push({id,person:d.person,purpose:d.purpose,deadline:d.deadline,status:d.status,notes:d.notes,dismissed:prev?.dismissed||{},created:prev?.created||today()});}
    if(kind==='pcard')n.pcard={amount:Number(d.amount),currency:d.currency,updated:new Date().toISOString()};});
   if(!okay)return;let calendarSaved=true;
   if(kind==='reminder'&&d.calendar==='on'){const [h,m]=(d.time||'09:00').split(':').map(Number),end=h*60+m+Number(d.duration||15),endTime=`${String(Math.min(23,Math.floor(end/60))).padStart(2,'0')}:${String(end>=1440?59:end%60).padStart(2,'0')}`;calendarSaved=await saveCalendar({id:'journey-'+id,title:d.title,date:d.date,startTime:d.time||'09:00',endTime,kind:'personal',sample:false});}
   modal.close();render();
   const where=kind==='entry'?(d.kind==='Note'?'Saved to loose notes.':`Saved to ${journeySemester(d.date).label}.`):'Saved to your journey on this device.';
   toast(calendarSaved?where:'Reminder saved, but the calendar block could not be saved.');};
 }
 function brief(opts={}){openJourney();
  let purpose=journeyPurposes[opts.purpose]?opts.purpose:'general';const all=[...moments(),...loose()];let chosen=new Set(all.filter(e=>e.share).map(e=>e.id));
  content.innerHTML=`<h2>Faculty brief</h2><p class="jr-modal-lede">Your own account of your work, for a professor you plan to ask. It is not a letter, an endorsement or a transcript.</p>
  <div class="jr-brief-grid"><div class="jr-brief-side"><fieldset class="jr-purpose"><legend>Purpose</legend>${Object.entries(journeyPurposes).map(([k,v])=>`<label><input type="radio" name="brief-purpose" value="${k}" ${k===purpose?'checked':''}> ${esc(v.label)}</label>`).join('')}</fieldset><label class="jr-brief-to">Prepared for (optional)<input id="brief-to" maxlength="120" value="${esc(opts.to||'')}" placeholder="Professor's name"></label><fieldset class="jr-include"><legend>Include</legend>${all.length?all.map(e=>`<label><input type="checkbox" data-brief-entry="${esc(e.id)}" ${chosen.has(e.id)?'checked':''}> <span>${esc(e.title)}<small>${esc(e.kind||'Note')} · ${esc(journeyFormatDay(e.date||today(),today()))}</small></span></label>`).join(''):'<p>No experiences yet.</p>'}</fieldset><p class="jr-fine">Changing these rebuilds the text. Ticks here do not change what AI chat can see.</p></div>
  <div class="jr-paper"><textarea id="faculty-brief" class="faculty-brief" aria-label="Faculty briefing" spellcheck="true"></textarea></div></div>
  <div class="jr-brief-actions"><button id="copy-brief">Copy</button><button id="print-brief">Print or save PDF</button><button class="primary" id="download-brief">Download briefing</button></div>`;
  modal.showModal();
  const area=content.querySelector('#faculty-brief'),to=content.querySelector('#brief-to');
  const rebuild=()=>{area.value=facultyBrief(state,{purpose,ids:[...chosen],to:to.value.trim()});};rebuild();
  content.querySelector('.jr-brief-side').onchange=e=>{const t=e.target;if(t.name==='brief-purpose')purpose=t.value;if(t.dataset.briefEntry){t.checked?chosen.add(t.dataset.briefEntry):chosen.delete(t.dataset.briefEntry);}rebuild();};
  to.oninput=rebuild;
  content.querySelector('#copy-brief').onclick=async()=>{try{await navigator.clipboard.writeText(area.value);toast('Brief copied.');}catch{area.select();toast('Select all and copy the text.');}};
  content.querySelector('#print-brief').onclick=()=>{const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0;right:0;bottom:0';document.body.append(f);f.contentDocument.write(`<!doctype html><title>Faculty brief</title><pre style="font:12pt/1.5 Georgia,serif;white-space:pre-wrap;margin:2cm">${esc(area.value)}</pre>`);f.contentDocument.close();f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),60000);};
  content.querySelector('#download-brief').onclick=()=>download(area.value,'student-faculty-brief.txt','text/plain;charset=utf-8');
 }
 function download(text,name,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function restore(){const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.onchange=async()=>{const file=input.files?.[0];if(!file)return;let next=null;try{if(file.size>2e6)throw 0;next=journeyNormalize(JSON.parse(await file.text()));}catch{}
  if(!next){toast('That file is not a Journey backup.');return;}
  openJourney();content.innerHTML=`<h2>Restore from backup</h2><p>This replaces what is in Journey on this device.</p><table class="jr-restore"><tr><th></th><th>Now</th><th>Backup</th></tr><tr><td>Experiences and notes</td><td>${state.entries.length}</td><td>${next.entries.length}</td></tr><tr><td>Dates</td><td>${state.reminders.length}</td><td>${next.reminders.length}</td></tr><tr><td>Recommendation requests</td><td>${state.asks.length}</td><td>${next.asks.length}</td></tr></table><div class="jr-brief-actions"><button class="primary" id="confirm-restore">Replace my Journey</button></div>`;modal.showModal();
  content.querySelector('#confirm-restore').onclick=()=>{if(persist(next)){modal.close();render();toast('Journey restored from backup.');}};};input.click();}
 function savePending(){if(!pending)return;const g=pending,id=crypto.randomUUID();if(change(n=>n.entries.push({id,title:g.title,kind:g.kind,date:g.date,notes:g.notes,skills:g.skills,count:g.count,unit:g.unit,url:'',share:false}))){pending=null;render();toast(g.kind==='Note'?'Saved to loose notes.':`Saved to ${journeySemester(g.date).label}.`);root.querySelector('#jr-capture-input')?.focus();}}

 const menuParts=()=>({toggle:root.querySelector('[data-menu]'),pop:root.querySelector('#jr-menu-pop')});
 function setMenu(open){const {toggle,pop}=menuParts();if(!toggle)return;toggle.setAttribute('aria-expanded',String(open));pop.hidden=!open;if(open)pop.querySelector('button')?.focus();}
 root.addEventListener('submit',e=>{if(!e.target.matches('[data-capture]'))return;e.preventDefault();const v=e.target.capture.value.trim();if(!v){e.target.capture.focus();return;}pending=journeyGuess(v,today());render();root.querySelector('[data-preview="save"]')?.focus();});
 root.addEventListener('input',e=>{if(e.target.dataset.filter==='q'){filter.q=e.target.value;refreshStory();}});
 root.addEventListener('change',e=>{const t=e.target;if(t.dataset.filter&&t.dataset.filter!=='q'){filter[t.dataset.filter]=t.type==='checkbox'?t.checked:t.value;refreshStory();}if(t.dataset.setting==='reflect'){change(n=>{n.settings.reflect=t.checked;});toast(t.checked?'Friday reflection on. It appears in Daily Do\'s from Friday to Sunday.':'Friday reflection off.');}});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){const {pop,toggle}=menuParts();if(pop&&!pop.hidden){setMenu(false);toggle.focus();}else if(pending){pending=null;render();}}});
 root.addEventListener('click',e=>{
  const {pop}=menuParts(),b=e.target.closest('button');
  if(b?.dataset.menu!==undefined){setMenu(pop.hidden);return;}
  if(pop&&!pop.hidden&&!e.target.closest('.dd-menu-pop'))setMenu(false);
  if(!b)return;if(b.closest('.dd-menu-pop'))setMenu(false);
  const type=b.dataset.journey;
  if(type==='brief'){brief();return;}if(type==='export'){download(JSON.stringify(state,null,1),`persona-journey-backup-${today()}.json`,'application/json');toast('Backup downloaded. Keep the file somewhere safe.');return;}if(type==='import'){restore();return;}
  if(type){showForm(type);return;}
  if(b.dataset.preview){const a=b.dataset.preview;if(a==='save')savePending();else if(a==='edit'){const g=pending;pending=null;render();showForm('entry',{...g,kind:g.kind==='Note'?'Project':g.kind});}else{pending=null;render();root.querySelector('#jr-capture-input')?.focus();}return;}
  if(b.dataset.starter!==undefined){const v=b.dataset.starter;if(v==='@reminder')showForm('reminder');else if(v==='@ask')showForm('ask');else if(v==='@profile')showForm('profile');else{const input=root.querySelector('#jr-capture-input');input.value=v;input.focus();input.setSelectionRange(v.length,v.length);}return;}
  if(b.dataset.journeyUndo!==undefined&&undoState){const before=undoState.before;undoState=null;clearTimeout(undoTimer);if(persist(before)){render();toast('Restored.');}return;}
  if(b.dataset.skill){filter.q=b.dataset.skill;filter.kind='';filter.sem='';filter.brief=false;render();root.querySelector('.jr-story')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(b.dataset.clearFilter!==undefined){Object.assign(filter,{q:'',kind:'',sem:'',brief:false});render();return;}
  if(b.dataset.saveResource){const r=journeyResources.find(x=>x.id===b.dataset.saveResource);if(r&&!state.bookmarks.some(x=>x.url===r.url))change(n=>n.bookmarks.push({id:crypto.randomUUID(),title:r.title,url:r.url,note:r.why}));render();return;}
  if(b.dataset.editEntry){showForm('entry',state.entries.find(x=>x.id===b.dataset.editEntry));return;}
  if(b.dataset.promote){const n=state.entries.find(x=>x.id===b.dataset.promote);if(n){const g=journeyGuess(n.notes||n.title,n.date||today());showForm('entry',{...n,kind:g.kind==='Note'?'Project':g.kind,skills:n.skills||g.skills,count:n.count||g.count,unit:n.unit||g.unit});}return;}
  if(b.dataset.bookmarkReminder){showForm('reminder',{title:state.bookmarks.find(x=>x.id===b.dataset.bookmarkReminder)?.title});return;}
  if(b.dataset.askNext){change(n=>{const a=n.asks.find(x=>x.id===b.dataset.askNext);const i=journeyStages.findIndex(([k])=>k===a?.status);if(a&&journeyStages[i+1])a.status=journeyStages[i+1][0];});render();return;}
  if(b.dataset.askBrief){const a=state.asks.find(x=>x.id===b.dataset.askBrief);if(a)brief({purpose:journeyAskPurpose[a.purpose]||'general',to:a.person});return;}
  if(b.dataset.askEdit){showForm('ask',state.asks.find(x=>x.id===b.dataset.askEdit));return;}
  for(const [attribute,collection,key] of [['deleteEntry','entries','title'],['deleteBookmark','bookmarks','title'],['deleteReminder','reminders','title'],['deleteAsk','asks','person']])if(b.dataset[attribute]){const item=state[collection].find(x=>x.id===b.dataset[attribute]);remove(collection,b.dataset[attribute],item?.[key]);return;}
  if(b.dataset.completeReminder){change(n=>{const r=n.reminders.find(x=>x.id===b.dataset.completeReminder);if(r)r.done=true;});render();}
 });

 // ---- Chat answers (local, never sent to the model)
 const base=(title,sections,actions=[])=>({localOnly:true,sample:false,badge:'Your journey',title,sections,placeIds:[],links:[],agentActions:actions});
 const action=(type,label,data={})=>({id:'journey:'+type+(data.purpose?'-'+data.purpose:''),type:'journey',label,data:{kind:type,...data}});
 function answer(q){
  if(/\b(who (?:still )?owes me|my recommendation (?:requests?|letters?)|recommendation (?:tracker|requests?|status)|letters? (?:i'?m|i am) waiting)\b/i.test(q)){const open=state.asks.filter(a=>!['submitted','thanked'].includes(a.status));return base(open.length?'Recommendations still in progress':'No open recommendation requests',[{body:open.length?`${open.length} of ${state.asks.length} requests are not submitted yet. This is your own tracker; it does not check with professors.`:state.asks.length?'Every request you track is submitted. Remember to say thank you.':'You are not tracking any requests yet.'},...(open.length?[{table:{columns:['Who','Purpose','Status','Deadline'],rows:open.map(a=>[a.person,a.purpose,journeyStages.find(([k])=>k===a.status)?.[1]||a.status,a.deadline?`${journeyFormatDay(a.deadline,today())} (${journeyCountdown(a.deadline,today())})`:'None set'])}}]:[])],[action('ask','Ask a professor'),action('open','Open my journey')]);}
  if(/\bwhat (?:did|have) i (?:do|done|did|worked on)\b.*\b(?:this|last) (?:semester|term)\b|\bmy (?:semester|term) so far\b/i.test(q)){const last=/\blast (?:semester|term)\b/i.test(q),cur=journeySemester(today());const keys=[...new Set(moments().map(e=>journeySemester(e.date)))].sort((a,b)=>b.order-a.order);const target=last?keys.find(s=>s.order<cur.order):cur;const items=target?moments().filter(e=>journeySemester(e.date).key===target.key):[];return base(target?`${target.label}: ${items.length} ${items.length===1?'moment':'moments'}`:'Nothing recorded for that semester',[{body:items.length?'From your own Journey records.':'No moments are recorded for that semester yet. Type one line in Journey to add one.'},...items.slice(0,10).map(e=>({heading:e.title,body:`${e.kind} · ${journeyFormatDay(e.date,today())}${e.notes&&e.notes!==e.title?' · '+e.notes.slice(0,160):''}`}))],[action('open','Open my journey')]);}
  if(/\b(?:what should|what to|what can i) (?:go|put|include|add) (?:in|into|to) my (?:faculty )?brief\b/i.test(q)){const purpose=/research|lab/i.test(q)?'research':/intern|job/i.test(q)?'internship':/grad/i.test(q)?'grad':/scholarship/i.test(q)?'scholarship':'general';const info=journeyPurposes[purpose],rank=k=>{const i=info.order.indexOf(k);return i<0?99:i;};const picks=moments().slice().sort((a,b)=>rank(a.kind)-rank(b.kind)||String(b.date).localeCompare(String(a.date))).slice(0,4);return base(`For ${info.phrase}: what to include`,[{body:picks.length?'These moments fit best, ranked by type and then by how recent they are. Pick the ones a professor saw firsthand.':'No moments yet. Add a few experiences first.'},...picks.map(e=>({heading:e.title,body:`${e.kind} · ${journeyFormatDay(e.date,today())}${e.share?' · already in brief':''}`}))],[action('brief','Open the brief builder',{purpose})]);}
  if(/\b(p[ -]?card|pcard)\b/i.test(q))return base('Your recorded P-card balance',[{body:state.pcard?`${state.pcard.currency} ${Number(state.pcard.amount).toFixed(2)}, entered on ${String(state.pcard.updated).slice(0,10)}. This is your manual record, not a live balance.`:'No balance is recorded yet. Check your card account, then save the amount here; I cannot access its balance.'}],[action('pcard','Update balance')]);
  if(/\b(lor|letter of recommendation|recommendation letter|faculty brief|referral brief)\b/i.test(q))return base('Help your professor see your progress',[{body:'Build a briefing from your goals, interests and selected experiences, then review it before asking a professor who knows your work.'},{body:facultyBrief(state)}],[action('brief','Review & download brief'),action('ask','Track the request'),action('entry','Add an experience')]);
  if(/^(?:log|record|add to (?:my )?timeline)\b/i.test(q)){const g=journeyGuess(q.replace(/^(?:log|record|add to (?:my )?timeline)\s*:?\s*/i,''),today());showForm('entry',{...g,kind:g.kind==='Note'?'Project':g.kind});return base('Add this to your story',[{body:'Review the experience, date and visibility, then save it to your timeline.'}]);}
  if(/\b(my timeline|my achievements|my progress|leetcode progress|my journey)\b/i.test(q)){const solved=state.entries.filter(e=>e.kind==='LeetCode').reduce((n,e)=>n+(Number(e.count)||0),0);return base('Your progress so far',[{body:`You have ${moments().length} recorded experiences${loose().length?` and ${loose().length} loose notes`:''}${solved?`, with ${solved} LeetCode problems logged`:''}. These are your own records, not a synced account.`},...moments().slice(-5).map(e=>({heading:e.title,body:journeyFormatDay(e.date,today())+(e.notes?' / '+e.notes:'')}))],[action('open','Open my journey'),action('entry','Add an experience')]);}
  if(/\b(my bookmarks|saved resources|saved tips|important dates|my deadlines|due reminders)\b/i.test(q))return base('Saved and coming up',[{body:state.bookmarks.length+' bookmarks and '+state.reminders.filter(r=>!r.done).length+' open reminders.'},{table:{columns:['Reminder','Date','Status'],rows:state.reminders.filter(r=>!r.done).map(r=>[r.title,r.date,r.date<today()?'Overdue':r.date===today()?'Today':journeyCountdown(r.date,today())])}},...state.bookmarks.slice(0,8).map(b=>({heading:b.title,body:b.note||b.url||''}))],[action('open','Review saved items'),action('reminder','Add a deadline')]);
  if(/\b(?:remind me|mark (?:a |the |my )?deadline|save (?:a |the |my )?deadline)\b/i.test(q)){const date=q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0]||(/tomorrow/i.test(q)?shiftDay(today(),1):today());showForm('reminder',{title:q.slice(0,180),date});return base('Let’s pin that date',[{body:'Review the reminder date before saving. You can add an early reminder and a calendar block.'}]);}
  if(/\b(teams|imessage|fragmented notes)\b/i.test(q))return base('Collect your notes in one place',[{body:'Teams and iMessage are not connected yet. Paste your notes now; each line becomes a private loose note you can turn into a moment later.'}],[action('notes','Paste notes')]);
  if(/\b(my profile|personalize|curated support|support for my year)\b/i.test(q)){const r=journeyRecommendations(state.profile);return base('Support for your next chapter',[{body:r.focus},{body:state.profile.major?`${state.profile.major}: ${r.majorFocus}`:'Add your major, year and goals to personalize your support.'}],[action('profile','Edit my profile'),action('open','Explore resources')]);}
  return null;
 }
 function completeReminder(id){return change(n=>{
  if(id.startsWith('lead:')){const r=n.reminders.find(r=>r.id===id.slice(5));if(r)r.leadDone=true;return;}
  if(id.startsWith('ask:')){const [,askId,kind]=id.split(':'),a=n.asks.find(a=>a.id===askId);if(a){a.dismissed={...(a.dismissed||{}),[kind]:true};if(kind==='thanks')a.status='thanked';}return;}
  if(id.startsWith('reflect:')){n.reflected={...(n.reflected||{}),[id.slice(8)]:true};return;}
  const r=n.reminders.find(r=>r.id===id);if(r)r.done=true;});}
 updateBadge();setInterval(updateBadge,60000);
 return {render,answer,completeReminder,
  open(kind,data={}){if(kind==='brief')brief(data);else if(kind==='open'){openJourney();render();}else showForm(kind,data);},
  context(q){if(!state.profile.useInChat)return null;const terms=q.toLowerCase().split(/\W+/).filter(t=>t.length>2);return {profile:state.profile,experiences:state.entries.filter(e=>e.share).map(e=>({e,score:terms.filter(t=>(e.title+' '+(e.notes||'')+' '+(e.skills||'')).toLowerCase().includes(t)).length})).sort((a,b)=>b.score-a.score).slice(0,3).map(({e})=>({title:e.title,date:e.date,kind:e.kind,notes:String(e.notes||'').slice(0,400),skills:e.skills})),suggestedFocus:journeyRecommendations(state.profile).focus};},
  reminders:()=>due().map(r=>({id:'journey-'+r.id,journeyId:r.id,kind:'notification',sender:'Your journey',subject:r.subject,body:r.body,date:r.date,time:'Today',status:'pending',action:'task',question:r.question}))};
}
