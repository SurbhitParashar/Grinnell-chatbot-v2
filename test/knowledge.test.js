import test from 'node:test';
import assert from 'node:assert/strict';
import { allTopics } from '../knowledge.js';
import { answerFor, campuses } from '../data.js';
const answer = (question, context = {}) => answerFor(question, campuses[0], 'Student', context);

test('every prepared question reaches its intended topic on both campuses', () => {
  for (const campus of campuses) for (const topic of allTopics) for (const question of topic.questions) {
    const result = answerFor(question, campus, 'Student');
    assert.ok(result.topicIds.includes(topic.id), `${question}: expected ${topic.id}, got ${result.topicIds}`);
    assert.ok(result.title && result.text);
    assert.ok(Array.isArray(result.followups));
  }
});

test('unlisted phrasings, typos, and mixed-language questions still work', () => {
  const cases = [
    ['meri attendance kam hai', 'attendance'], ['Wifi nahi chal raha hai bhai', 'wifi'],
    ['How much does the hostel cost?', 'hostel-fees'], ['What are the fees for accommodation?', 'hostel-fees'],
    ['Help, my attendence is low', 'attendance'], ['Where is the libary please?', 'library'],
    ['Need info on placemnts', 'placements'], ['Need an internsip', 'internships'],
    ['Can I enter the hostel late tonight?', 'hostel-rules'], ['My student card got lost', 'id-card'],
    ['I cannot upload my assignment', 'assignments'], ['What clubs are active this evening?', 'clubs'],
    ['Any sports activities?', 'sports'], ['Show my exam marks please', 'results'],
    ['Where do I pay the fees?', 'fees'], ['How can I obtain a bonafide?', 'documents'],
    ['Where can I get help with mental health?', 'counselling'], ['Need to report ragging', 'complaints'],
  ];
  for (const [question, topic] of cases) assert.ok(answer(question).topicIds.includes(topic), question);
});

test('short followups remember the previous subject and focus the answer', () => {
  const orientation = answer('Where is orientation?');
  const timing = answer('What time does it start?', orientation);
  assert.deepEqual(timing.topicIds, ['orientation']);
  assert.equal(timing.title, 'Here’s the timing.');
  const hostel = answer('How do I apply for a hostel room?');
  assert.deepEqual(answer('How much does it cost?', hostel).topicIds, ['hostel-fees']);
  const music = answer('Any music tonight?');
  assert.ok(answer('How do I register?', music).events);
  assert.match(answer('Is it free?', music).text, /free/);
  assert.deepEqual(answer('Can parents attend?', music).topicIds, ['music']);
});

test('multiple questions are structured and ambiguous followups ask which topic', () => {
  const result = answer('How do I connect to wifi and where can I print?');
  assert.deepEqual(result.topicIds, ['wifi', 'printing']);
  assert.equal(result.sections.length, 2);
  assert.equal(answer('Where is it?', result).title, 'Which one do you mean?');
  assert.deepEqual(answer('Where is lost and found?').topicIds, ['lost-found']);
  const shared = answer('Where is orientation and what time does it start?');
  assert.deepEqual(shared.topicIds, ['orientation']);
  assert.doesNotMatch(shared.text, /don’t have a sample answer/);
  assert.equal(answer('Where is it?', answer('Where is the library?')).mapPlace, 'library');
});

test('fresh conversations do not guess the subject of a followup', () => {
  assert.deepEqual(answer('Where is it?').topicIds, []);
});

test('unknown and unrelated questions do not match arbitrary substrings', () => {
  for (const question of ['What is a heat engine?', 'Write a poem about stars', 'Who won the football world cup?', 'What is quantum mechanics?']) {
    const result = answer(question);
    assert.deepEqual(result.topicIds, [], question);
  }
});

test('partially supported compound questions acknowledge the unanswered part', () => {
  const result = answer('How do I connect to wifi and explain quantum mechanics');
  assert.deepEqual(result.topicIds, ['wifi']);
  assert.match(result.text, /don’t have a sample answer for/);
});

test('unsupported dates and private records never produce invented personal data', () => {
  assert.equal(answer('Any events tomorrow?').events, undefined);
  assert.match(answer('Any events tomorrow?').text, /don’t have a verified schedule/);
  assert.match(answer('What is my CGPA?').text, /isn’t connected to student records/);
  assert.match(answer('What is the Wi-Fi password?').text, /credentials issued by your actual college/);
  assert.match(answer('Is it free?', answer('Where is the library?')).text, /don’t list a cost/);
});

test('urgent safety language takes priority over normal campus topics', () => {
  const result = answer('I am in my hostel and I cannot breathe');
  assert.equal(result.title, 'Your safety comes first.');
  assert.equal(result.sections, undefined);
  assert.deepEqual(result.followups, []);
});
