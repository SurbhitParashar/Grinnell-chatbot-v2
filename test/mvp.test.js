import test from 'node:test';
import assert from 'node:assert/strict';
import { campusDay, shiftDay, weekStart, sampleClasses, validEvent, parseCalendarRequest, overlap, googleTemplate } from '../calendar-model.js';
import { demoAnswer, demoEvents, mvpTopics } from '../mvp-data.js';
const day='2026-10-12';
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
