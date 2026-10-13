import test from 'node:test';
import assert from 'node:assert/strict';
import { campusDay, shiftDay, weekStart, sampleClasses, validEvent, parseCalendarRequest, overlap, googleTemplate } from '../calendar-model.js';
import { demoAnswer, demoEvents, mvpTopics } from '../mvp-data.js';
const day='2026-10-12';
test('connection requests preserve cohort and department and provide honest contact routes',()=>{
 const answer=demoAnswer('Can you connect me with someone from 2021 batch from CSE?');
 assert.equal(answer.connectionQuery.year,'2021');assert.equal(answer.connectionQuery.department,'Computer Science');
 assert.match(answer.title,/2021/);assert.ok(answer.links.some(l=>l.url==='https://alumni.grinnell.edu/alumni-community'));
 assert.match(JSON.stringify(answer.sections),/No introduction has been sent/);
 const followup=demoAnswer('2020 instead',answer);assert.equal(followup.connectionQuery.year,'2020');assert.equal(followup.connectionQuery.department,'Computer Science');
 assert.equal(demoAnswer('Find an economics mentor from class of 2019').connectionQuery.department,'Economics');
 assert.match(demoAnswer('Can you connect me with the dean of college?').title,/Dean of the College/);
 assert.match(JSON.stringify(demoAnswer('Email the dean of college').sections),/acaddean@grinnell.edu/);
 assert.match(demoAnswer('How do I reach the Dean of Students?').title,/Student Affairs/);
 assert.equal(demoAnswer('Where can I eat?',answer).topic,'dining');
});
test('natural date and time ranges save the requested title without a form',()=>{
  for(const text of ['block my calendar on 17th between 4pm to 5pm for music clas','block my calendar on seventeenth between four pm to five pm for music class','book music class on 17th from 4 to 5 pm','block my calendar on 17 between 4 p.m. to 5 p.m. for music class']){
    const {event}=parseCalendarRequest(text,[],day);
    assert.equal(event.date,'2026-10-17');assert.equal(event.startTime,'16:00');assert.equal(event.endTime,'17:00');assert.equal(event.title,'music class');
  }
  assert.equal(parseCalendarRequest('book study on 17th from 16:00 to 17:30',[],day).event.endTime,'17:30');
  assert.equal(parseCalendarRequest('book study on 17th from 11 to 1 pm',[],day).event.startTime,'11:00');
  assert.equal(parseCalendarRequest('book study on 17th from 4pm to 5pm',[],'2026-12-20').event.date,'2027-01-17');
  assert.equal(parseCalendarRequest('book study on 17th November from 4pm to 5pm',[],day).event.date,'2026-11-17');
  for(const q of ['book study on 31st February from 4pm to 5pm','book study on 17th from 5pm to 4pm','book study on 17th from 4 to 5','book study on 17th from 4:90pm to 5pm'])assert.equal(parseCalendarRequest(q,[],day).needsDetails,true,q);
});
test('campus dates use Chicago rather than the device timezone and weeks cross months',()=>{
  assert.equal(campusDay(new Date('2026-10-12T02:00:00Z')),'2026-10-11');
  assert.equal(weekStart('2026-11-01'),'2026-10-26');assert.equal(shiftDay('2026-12-31',1),'2027-01-01');
  assert.equal(sampleClasses(day).length,10);assert.ok(sampleClasses(day).every(validEvent));
});
test('chat booking preserves requested date/time/duration and clarifies incomplete instructions',()=>{
  const parsed=parseCalendarRequest('Block my calendar for study tomorrow at 6 pm for 45 minutes',[],day).event;
  assert.equal(parsed.date,'2026-10-13');assert.equal(parsed.startTime,'18:00');assert.equal(parsed.endTime,'18:45');assert.equal(parsed.title,'study');assert.ok(validEvent(parsed));
  assert.equal(parseCalendarRequest('Block my calendar for study',[],day).needsDetails,true);
  assert.equal(parseCalendarRequest('Do not book this event',demoEvents(day),day),null);
  assert.equal(parseCalendarRequest('How do I schedule a campus tour?',[],day),null);
  assert.equal(parseCalendarRequest('book it',[demoEvents(day)[0]],day).event.id,demoEvents(day)[0].id);
  assert.equal(parseCalendarRequest('block my calendar for this',demoEvents(day),day).needsDetails,true);
});
test('calendar rejects impossible dates, reversals and injected IDs',()=>{
  const event=demoEvents(day)[0];assert.ok(validEvent(event));
  for(const patch of [{date:'2026-02-31'},{startTime:'25:00'},{endTime:'16:00'},{id:'<script>'},{title:''}])assert.equal(validEvent({...event,...patch}),false);
  assert.equal(overlap(event,{...event,startTime:'17:30'}),true);
  assert.equal(overlap(event,{...event,startTime:'18:00',endTime:'19:00'}),false);
  assert.equal(new URL(googleTemplate(event)).searchParams.get('ctz'),'America/Chicago');
});
test('prepared question categories resolve to relevant answers, not unknown fallback',()=>{
  for(const topic of mvpTopics)for(const question of topic.questions){const answer=demoAnswer(question,null,day);assert.notEqual(answer.explore,true,question);assert.ok(answer.sections.length,question);assert.ok(answer.links.length,question);}
});
test('profiles distinguish people sharing a surname and never fabricate an unknown person',()=>{
  const sam=demoAnswer('Tell me about Samuel Rebelsky');assert.match(sam.title,/Samuel/);assert.equal(sam.sample,false);
  const william=demoAnswer('Who is William Rebelsky?');assert.match(william.title,/William/);assert.doesNotMatch(william.title,/Samuel/);
  assert.equal(demoAnswer('Tell me about Professor Completely Fictional').title,'People at Grinnell');
  assert.equal(demoAnswer('Who is Kumail Nanjiani?').title,'Kumail Nanjiani');
});
test('MVP marks fictional events and provides map, timetable and safe unknown answers',()=>{
  const events=demoAnswer('What events are happening tonight?',null,day);assert.equal(events.events.length,2);assert.ok(events.events.every(e=>e.sample&&e.date===day));
  assert.equal(demoAnswer('What classes do I have today?',null,day).calendar,true);
  assert.equal(demoAnswer('Where is Burling Library?',null,day).map,true);
  assert.equal(demoAnswer('What is my GPA?',null,day).title,'That information is private');
  assert.equal(demoAnswer('Who won a distant cricket game?',null,day).explore,true);
});
