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
    return courses.map(([startTime,endTime,title,location], n) => ({ id:`class-${date}-${n}`,title,date,startTime,endTime,location,kind:'class',sample:true,description:'Sample class timetable for the MVP; not an enrolled course or actual class meeting.' }));
  });
}
export function parseCalendarRequest(question, candidates = [], day = campusDay()) {
  if (/\b(how (do|can|to)|where (do|can)|don['’]t|do not|never|cancel|remove|delete)\b/i.test(question)) return null;
  if (!/\b(block|book|reserve|schedule|add|save)\b/i.test(question)) return null;
  if (!/\b(calendar|schedule|time|event|it|this|that|workshop|session|tour|study|meeting)\b/i.test(question)) return null;
  const named = candidates.filter(e => question.toLowerCase().includes(e.title.toLowerCase()) || e.title.toLowerCase().split(/\W+/).filter(w => w.length > 4).some(w => question.toLowerCase().includes(w)));
  if (named.length === 1) return { event: named[0] };
  if (candidates.length === 1 && /\b(it|this|that)\b/i.test(question)) return { event: candidates[0] };
  const explicitDate = question.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  let date = explicitDate?.[1] || (/tomorrow/i.test(question) ? shiftDay(day, 1) : /today|tonight/i.test(question) ? day : '');
  if (!date) { const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday']; const target=weekdays.findIndex(d=>question.toLowerCase().includes(d)); if(target>=0){const current=new Date(`${day}T12:00:00Z`).getUTCDay();date=shiftDay(day,(target-current+7)%7||7);} }
  const time = question.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i) || question.match(/\bat\s+([01]?\d|2[0-3]):([0-5]\d)\b/i);
  if (!date || !time) return { needsDetails: true, date, choices: named.length ? named : candidates };
  let hour=Number(time[1]); if(time[3]){if(hour<1||hour>12)return {needsDetails:true,date};hour=hour%12+(time[3].toLowerCase()==='pm'?12:0);}
  const minutes=Number(time[2]||0), start=hour*60+minutes;
  const duration=question.match(/\bfor\s+(\d+)\s*(minutes?|mins?|hours?|hrs?)\b/i);
  const length=duration?Number(duration[1])*(/^h/i.test(duration[2])?60:1):60;
  if(length<1||start+length>=1440)return {needsDetails:true,date};
  const fmt=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const title=question.replace(/^(please\s+)?(block|book|reserve|schedule|add|save)\s+(my\s+)?(calendar\s+)?(for\s+)?/i,'').replace(/\b(today|tomorrow|tonight|on|at|next|this|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{4}-\d{2}-\d{2})\b.*$/i,'').trim()||'Personal time';
  return { event:{id:`personal-${globalThis.crypto.randomUUID()}`,title:title.slice(0,160),date,startTime:fmt(start),endTime:fmt(start+length),location:'',kind:'personal',sample:false,description:duration?'Added from chat.':'Added from chat. One-hour duration.'} };
}
export function googleTemplate(event) {
  const stamp=t=>event.date.replaceAll('-','')+'T'+t.replace(':','')+'00';
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:event.title,dates:`${stamp(event.startTime)}/${stamp(event.endTime)}`,ctz:CAMPUS_ZONE,location:event.location||'',details:event.description||''});
}
