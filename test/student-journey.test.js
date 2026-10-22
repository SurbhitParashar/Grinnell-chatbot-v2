import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyJourney,facultyBrief,journeyRecommendations} from '../student-journey.js';
test('faculty brief only includes chosen experiences, never card records or private notes',()=>{
 const s=emptyJourney();s.profile.name='Alex';s.entries=[{title:'Research project',share:true,date:'2026-10-22',kind:'Research',notes:'Built a study'}, {title:'Private reflection',share:false,notes:'Sensitive note'}];s.pcard={amount:75};
 const brief=facultyBrief(s);assert.match(brief,/Research project/);assert.doesNotMatch(brief,/Private reflection|Sensitive note|75/);assert.match(brief,/not an endorsement/);
});
test('support changes with both major and college year',()=>{
 const first=journeyRecommendations({year:'1',major:'Computer Science'}),last=journeyRecommendations({year:'4',major:'History'});
 assert.notEqual(first.focus,last.focus);assert.match(first.majorFocus,/code/);assert.match(last.majorFocus,/writing/);assert.equal(first.resources[0].id,'support');assert.equal(last.resources[0].id,'career');assert.equal(emptyJourney().profile.useInChat,false);
});
