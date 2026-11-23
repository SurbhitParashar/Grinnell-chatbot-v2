export const CAMPUS_ZONE = 'America/Chicago';
export function campusDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: CAMPUS_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = type => parts.find(p => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function shiftDay(day, offset) { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); }
export function weekStart(day) { const weekday = new Date(`${day}T12:00:00Z`).getUTCDay(); return shiftDay(day, -(weekday + 6) % 7); }
export function dayLabel(day) { return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }); }
export function validEvent(e) {
  if (!e || typeof e.id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(e.id) || typeof e.title !== 'string' || !e.title.trim() || e.title.length > 160) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.endTime)) return false;
  const d = new Date(`${e.date}T12:00:00Z`);
  return !isNaN(d) && d.toISOString().slice(0, 10) === e.date && e.endTime > e.startTime && (!e.location || typeof e.location === 'string' && e.location.length <= 300);
}
export function overlap(a, b) { return a.date === b.date && a.startTime < b.endTime && b.startTime < a.endTime; }
export function sampleClasses(day = campusDay()) {
  const monday = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => i).flatMap(i => {
    if (i > 4) return [];
    const date = shiftDay(monday, i);
    const courses = i % 2 === 0 ? [['09:00','09:50','CSC 151 · Intro to Computer Science','Noyce Science Center'],['11:00','11:50','MAT 123 · Calculus','Noyce Science Center']] : [['10:00','11:20','First-Year Tutorial','Humanities and Social Studies Center'],['14:00','15:20','SOC 111 · Introduction to Sociology','Humanities and Social Studies Center']];
    return courses.map(([startTime,endTime,title,location], n) => ({ id:`class-${date}-${n}`,title,date,startTime,endTime,location,kind:'class',sample:true,description:'Initial class plan. Check your student portal for enrolled courses and confirmed meeting times.' }));
  });
}
export function parseCalendarRequest(question, candidates = [], day = campusDay()) {
  if (/\b(how (do|can|to)|where (do|can)|don['\u2019]t|do not|never|cancel|remove|delete)\b/i.test(question)) return null;
  // Nouns in questions like "what's on my schedule?" and "borrow a book"
  // must not launch the calendar editor.
  const mutation=/^(?:(?:hey|ok(?:ay)?|yes|please|can you|could you|would you|will you|i (?:want|need)(?: you)? to|lets|let's)[,\s]+)*(?:block|book|reserve|schedule|add|save)\b/i;
  if (!mutation.test(question.trim())) return null;
  if (/^(?:book (?:club|loan|return|recommendations?)|(?:add|drop)(?: or (?:add|drop))? (?:a |my )?(?:course|class)\b(?!.*\b(?:am|pm|calendar)\b))/i.test(question.trim()) || /\b(?:bookmark|timeline|journey|inbox|email)\b/i.test(question) && !/\bcalendar\b/i.test(question)) return null;
  let q=question.toLowerCase().replace(/\b([ap])\s*\.?\s*m\b\.?/g,'$1m');
  q=q.replace(/\bon\s+(?:the\s+)?(\d{1,2})\b(?![-\d])/g,'on $1th');
  const ordinals=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth','twenty first','twenty second','twenty third','twenty fourth','twenty fifth','twenty sixth','twenty seventh','twenty eighth','twenty ninth','thirtieth','thirty first'];
  for(let i=ordinals.length-1;i>=0;i--)q=q.replace(new RegExp('\\b'+ordinals[i].replace(' ','[ -]')+'\\b','g'),`${i+1}th`);
  const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
  q=q.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?=\s*(?:am|pm|to\b|and\b|hours?\b))/g,w=>String(numbers.indexOf(w)));
  const named=candidates.filter(e=>q.includes(e.title.toLowerCase())||e.title.toLowerCase().split(/\W+/).filter(w=>w.length>4).some(w=>q.includes(w)));
  const months=['january','february','march','april','may','june','july','august','september','october','november','december'];
  let date='',datePart='',assumption='';
  const iso=q.match(/\b\d{4}-\d{2}-\d{2}\b/);
  const ordinal=q.match(/\b(?:on\s+(?:the\s+)?)?(\d{1,2})(?:st|nd|rd|th)\b(?:\s+(?:of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(\d{4}))?)?/);
  const monthFirst=q.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/);
  if(iso){date=iso[0];datePart=iso[0];}
  else if(monthFirst||ordinal){
    const n=Number(monthFirst?monthFirst[2]:ordinal[1]);const monthName=monthFirst?monthFirst[1]:ordinal[2];const yearText=monthFirst?monthFirst[3]:ordinal[3];
    let year=Number(yearText||day.slice(0,4)),month=monthName?months.indexOf(monthName):Number(day.slice(5,7))-1;
    const makeDate=()=>`${year}-${String(month+1).padStart(2,'0')}-${String(n).padStart(2,'0')}`;
    date=makeDate();if(!yearText&&date<day){if(monthName)year++;else{month++;if(month===12){year++;month=0;}}date=makeDate();}
    datePart=(monthFirst||ordinal)[0];if(!monthName)assumption='Used the next occurrence of that day of the month.';
  } else {
    const relative=q.match(/\b(today|tonight|tomorrow)\b/);
    if(relative){date=relative[1]==='tomorrow'?shiftDay(day,1):day;datePart=relative[0];}
    else {const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];const wd=q.match(/\b(?:(next|this)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);if(wd){const current=new Date(day+'T12:00:00Z').getUTCDay();date=shiftDay(day,(weekdays.indexOf(wd[2])-current+7)%7||(wd[1]==='this'?0:7));datePart=wd[0];}}
  }
  const clock='(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)?';
  const range=q.match(new RegExp('\\b(?:between\\s+|from\\s+)?'+clock+'\\s*(?:to|until|till|and|[-\u2013])\\s*'+clock+'\\b'));
  const single=q.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/)||q.match(/\bat\s+(\d{1,2}):(\d{2})\b/);
  if(!date&&!range&&!single){if(named.length===1)return {event:named[0]};if(candidates.length===1&&/\b(it|this|that)\b/.test(q))return {event:candidates[0]};}
  const needs=()=>({needsDetails:true,date,choices:named.length?named:candidates});
  if(!date||(!range&&!single))return needs();
  function clockMinutes(h,m,period){h=Number(h);m=Number(m||0);if(m>59)return NaN;if(period){if(h<1||h>12)return NaN;h=h%12+(period==='pm'?12:0);}else if(h>23)return NaN;return h*60+m;}
  const duration=q.match(/\bfor\s+(\d+)\s*(minutes?|mins?|hours?|hrs?)\b/);
  let start,end;
  if(range){
    // A single trailing AM/PM applies to both ends, e.g. 4 to 5 pm.
    const p1=range[3]||range[6],p2=range[6]||range[3];
    if(!p1&&!p2&&(!range[2]||!range[5]))return needs();
    start=clockMinutes(range[1],range[2],p1);end=clockMinutes(range[4],range[5],p2);
    // Common noon crossing: 11 to 1 pm means 11 am to 1 pm.
    if(!range[3]&&range[6]==='pm'&&start>=end&&Number(range[1])<12)start-=720;
  }else{start=clockMinutes(single[1],single[2],single[3]);end=start+(duration?Number(duration[1])*(/^h/.test(duration[2])?60:1):60);}
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>=1440)return needs();
  let title=q.replace(datePart,' ').replace((range||single)[0],' ').replace(duration?.[0]||/$.^/,' ').replace(/^(?:please\s+)?(?:can you\s+|could you\s+)?(?:block|book|reserve|schedule|add|save)\s+(?:my\s+)?(?:calendar\s*)?/,'').replace(/\b(on|at|between|from|for|the|please)\b/g,' ').replace(/\s+/g,' ').replace(/^[ ,.-]+|[ ,.-]+$/g,'').trim()||'Personal time';
  title=title.replace(/\bclas\b/g,'class');
  const fmt=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const event={id:`personal-${globalThis.crypto.randomUUID()}`,title:title.slice(0,160),date,startTime:fmt(start),endTime:fmt(end),location:'',kind:'personal',sample:false,description:['Added from chat.',assumption,!range&&!duration?'One-hour duration.':''].filter(Boolean).join(' ')};
  return validEvent(event)?{event}:needs();
}
export function agendaAnswer(question, blocks, day=campusDay(), force=false) {
  const q=question.toLowerCase().replace(/[’']/g,'');
  const agenda=/\b(?:my (?:calendar|schedule|timetable|classes)|what classes|classes (?:today|tomorrow)|whats on (?:today|tomorrow|my plate)|what(?:s| does) my day|am i (?:free|busy|booked|tied up)|do i have (?:class|anything scheduled))\b/;
  if(!force && !agenda.test(q))return null;
  if(/\b(?:academic calendar|registrar|add.drop|book|block|remove|delete|teach|address|on campus|campus events)\b/.test(q) && !/\bmy (?:schedule|calendar|classes)\b/.test(q))return null;
  if(/\b(?:book|block|remove|delete)\b/.test(q))return null;
  let date=q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] || (/\btomorrow\b/.test(q)?shiftDay(day,1):day);
  const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  const weekday=weekdays.findIndex(name=>q.includes(name));
  if(weekday>=0)date=shiftDay(day,(weekday-new Date(day+'T12:00Z').getUTCDay()+7)%7);
  const parsed=new Date(date+'T12:00Z');
  if(!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10)!==date)return null;
  let from='00:00',to='24:00';
  if(/morning/.test(q))to='12:00';
  if(/after lunch|afternoon/.test(q)){from='12:00';to='17:00';}
  if(/tonight|evening/.test(q))from='17:00';
  const times=[...q.matchAll(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?\b/g)].map(m=>String(+m[1]%12+(m[3]==='p'?12:0)).padStart(2,'0')+':'+(m[2]||'00'));
  if(times.length===1){if(/\bbefore\b/.test(q))to=times[0];else{from=times[0];if(!/\bafter\b/.test(q)){const [h,m]=from.split(':').map(Number);to=String(h+(m===59?1:0)).padStart(2,'0')+':'+String((m+1)%60).padStart(2,'0');}}}
  if(times.length>=2){[from,to]=times;}
  const week=/\b(?:this week|next week|weekly)\b/.test(q) || /\btimetable\b/.test(q) && weekday<0 && !/\b(?:today|tomorrow|\d{4}-\d{2}-\d{2})\b/.test(q);
  const start=week?shiftDay(weekStart(date),q.includes('next week')?7:0):date,end=week?shiftDay(start,6):date;
  const classesOnly=/\b(?:my classes|what classes|do i have class)\b/.test(q);
  const entries=[...sampleClasses(start),...blocks].filter(e=>(!classesOnly || e.kind==='class') && e.date>=start && e.date<=end && e.startTime<to && e.endTime>from).sort((a,b)=>a.date.localeCompare(b.date)||a.startTime.localeCompare(b.startTime));
  const label=week?dayLabel(start)+' – '+dayLabel(end):dayLabel(date);
  const sections=[{body:entries.length?'Here’s what’s in your Persona calendar for '+label+'. Times are local to Grinnell.':'Your Persona calendar has no entries in that window for '+label+'.'}];
  if(entries.length)sections.push({table:{columns:['When','Time','Plan','Source'],rows:entries.slice(0,24).map(e=>[dayLabel(e.date),e.startTime+'–'+e.endTime,e.title,e.kind==='class'?'Class plan':'Your block'])}});
  return {localOnly:true,badge:'Your calendar',title:entries.length?'On your schedule':'An open window',sections,placeIds:[],links:[],agentActions:[{id:'view:calendar',type:'workspace',label:'View my calendar',data:{tab:'calendar',date:start}}]};
}

export function googleTemplate(event) {
  const stamp=t=>event.date.replaceAll('-','')+'T'+t.replace(':','')+'00';
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:event.title,dates:`${stamp(event.startTime)}/${stamp(event.endTime)}`,ctz:CAMPUS_ZONE,location:event.location||'',details:event.description||''});
}
