import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyJourney,facultyBrief,journeyRecommendations,journeyGuess,journeySemester,journeyStartFall,journeyBarIndex,journeyCountdown} from '../student-journey.js';
test('faculty brief only includes chosen experiences, never card records or private notes',()=>{
 const s=emptyJourney();s.profile.name='Alex';s.entries=[{title:'Research project',share:true,date:'2026-10-22',kind:'Research',notes:'Built a study'}, {title:'Private reflection',share:false,notes:'Sensitive note'}];s.pcard={amount:75};
 const brief=facultyBrief(s);assert.match(brief,/Research project/);assert.doesNotMatch(brief,/Private reflection|Sensitive note|75/);assert.match(brief,/not an endorsement/);
});
test('support changes with both major and college year',()=>{
 const first=journeyRecommendations({year:'1',major:'Computer Science'}),last=journeyRecommendations({year:'4',major:'History'});
 assert.notEqual(first.focus,last.focus);assert.match(first.majorFocus,/code/);assert.match(last.majorFocus,/writing/);assert.equal(first.resources[0].id,'support');assert.equal(last.resources[0].id,'career');assert.equal(emptyJourney().profile.useInChat,false);
});
test('one-line capture reads type, date, count and skills without a model',()=>{
 const t='2026-12-09',a=journeyGuess('Presented my poster at the symposium yesterday',t),b=journeyGuess('solved 5 leetcode problems on Monday',t),c=journeyGuess('Volunteered 3 hours tutoring on Nov 20',t),d=journeyGuess('random thought',t);
 assert.equal(a.date,'2026-12-08');assert.equal(a.kind,'Research');assert.doesNotMatch(a.title,/yesterday/);
 assert.deepEqual([b.kind,b.date,b.count,b.unit],['LeetCode','2026-12-07',5,'problems']);
 assert.deepEqual([c.kind,c.date,c.count,c.unit],['Service learning','2026-11-20',3,'hours']);
 assert.equal(d.kind,'Note');assert.equal(journeyGuess('Built an app on Dec 20',t).date,'2025-12-20');
});
test('semesters, four-year bar and countdowns',()=>{
 assert.equal(journeySemester('2026-12-01').label,'Fall 2026');assert.equal(journeySemester('2027-03-01').label,'Spring 2027');assert.equal(journeySemester('2026-07-01').label,'Summer 2026');
 assert.equal(journeyStartFall('2','2026-12-09'),2025);assert.equal(journeyStartFall('','2026-12-09'),null);
 assert.equal(journeyBarIndex('2026-12-01',2025),2);assert.equal(journeyBarIndex('2026-07-01',2025),1);
 assert.equal(journeyCountdown('2026-12-15','2026-12-09'),'in 6 days');assert.equal(journeyCountdown('2026-12-07','2026-12-09'),'2 days late');
});
test('brief builder uses chosen ids and orders by purpose',()=>{
 const s=emptyJourney();s.entries=[{id:'a',title:'Hackathon app',kind:'Hackathon',date:'2026-11-01',share:true},{id:'b',title:'Lab study',kind:'Research',date:'2026-10-01',share:false},{id:'c',title:'Secret',kind:'Note',share:false}];
 const r=facultyBrief(s,{purpose:'research',ids:['a','b'],to:'Prof. Lee'});assert.ok(r.indexOf('Lab study')<r.indexOf('Hackathon app'));assert.match(r,/Prepared for: Prof\. Lee/);assert.match(r,/a research opportunity/);assert.doesNotMatch(r,/Secret/);
});