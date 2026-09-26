import test from 'node:test';
import assert from 'node:assert/strict';
import { answerFor, campuses } from '../data.js';

test('evening questions return three events with registration identifiers and details', () => {
  const answer = answerFor('What events are happening today evening?', campuses[0], 'Student');
  assert.equal(answer.type, 'events');
  assert.equal(answer.events.length, 3);
  for (const event of answer.events) for (const field of ['id', 'title', 'time', 'place', 'cityPlace', 'host', 'price']) assert.ok(event[field]);
});
test('orientation directions change with selected campus', () => {
  const main = answerFor('Where is orientation?', campuses[0], 'Student');
  const city = answerFor('Where is orientation?', campuses[1], 'Guest / Parent');
  assert.match(main.text, /Founders Auditorium/);
  assert.match(city.text, /City Hall/);
  assert.match(city.text, /Parents and guests/);
  assert.notEqual(main.direction, city.direction);
});
test('custom colleges get clearly identified sample events', () => {
  const answer = answerFor('Events tonight', 'My College', 'Student');
  assert.match(answer.text, /sample evening lineup for My College/);
});
test('specific interests filter events', () => {
  assert.deepEqual(answerFor('Any music tonight?', campuses[0], 'Student').events.map(e => e.id), ['acoustic']);
  assert.deepEqual(answerFor('Any movie tonight?', campuses[0], 'Student').events.map(e => e.id), ['cinema']);
});
test('unknown questions honestly identify demo limitations', () => {
  const answer = answerFor('What is my exam result?', campuses[0], 'Student');
  assert.equal(answer.type, 'text');
  assert.match(answer.text, /don’t have a verified answer/);
});
test('finding a place routes to directions rather than admissions', () => {
  const answer = answerFor('Help me find my way around campus', campuses[0], 'Student');
  assert.equal(answer.type, 'text');
  assert.match(answer.text, /Which place/);
});
