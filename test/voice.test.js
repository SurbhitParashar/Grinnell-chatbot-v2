import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoiceController } from '../mobile/src/voice/controller.ts';

function harness(permission = { granted: true, canAskAgain: true }) {
  const handlers = new Map(); const events = []; const calls = [];
  const speech = {
    addListener(name, callback) { handlers.set(name, callback); return { remove() { handlers.delete(name); } }; },
    isRecognitionAvailable: () => true,
    requestPermissionsAsync: async () => permission,
    start(options) { calls.push(['start', options]); },
    stop() { calls.push(['stop']); },
    abort() { calls.push(['abort']); },
  };
  const controller = createVoiceController(speech, event => events.push(event));
  return { speech, controller, events, calls, fire: (type, value) => handlers.get(type)?.(value), handlers };
}

test('native voice requests permission, starts English India, and relays results', async () => {
  const h = harness();
  try {
    await h.controller.start(1);
    assert.equal(h.calls[0][1].lang, 'en-IN');
    assert.equal(h.calls[0][1].continuous, true);
    assert.equal(h.calls[0][1].recordingOptions.persist, false);
    h.fire('start'); h.fire('result', { results: [{ transcript: 'Where is orientation?' }] });
    assert.equal(h.events.at(-1).transcript, 'Where is orientation?');
    h.controller.stop(); assert.deepEqual(h.calls.at(-1), ['stop']);
    h.fire('end'); assert.equal(h.events.at(-1).state, 'idle');
  } finally { h.controller.dispose(); }
});

test('native continuous recognition retains finalized phrases and waits through short pauses', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const h=harness();
  try {
    await h.controller.start(8);h.fire('start');
    h.fire('result',{isFinal:true,results:[{transcript:'block my calendar on seventeenth'}]});
    t.mock.timers.tick(3000);assert.ok(!h.calls.some(([name])=>name==='stop'));
    h.fire('result',{isFinal:false,results:[{transcript:'between four pm and five pm for music class'}]});
    assert.equal(h.events.at(-1).transcript,'block my calendar on seventeenth between four pm and five pm for music class');
    t.mock.timers.tick(3000);assert.ok(!h.calls.some(([name])=>name==='stop'));
    t.mock.timers.tick(1000);assert.deepEqual(h.calls.at(-1),['stop']);
  } finally { h.controller.dispose(); }
});
test('permission denial does not start recording and offers settings when blocked', async () => {
  const h = harness({ granted: false, canAskAgain: false });
  await h.controller.start(4);
  assert.equal(h.calls.length, 0);
  assert.equal(h.events.find(e => e.type === 'error').settings, true);
  h.controller.dispose();
});
test('cancel while permission is pending cannot start a late recording', async () => {
  const h = harness(); let resolvePermission;
  h.speech.requestPermissionsAsync = () => new Promise(resolve => { resolvePermission = resolve; });
  const start = h.controller.start(5);
  h.controller.cancel(); resolvePermission({ granted: true }); await start;
  assert.ok(!h.calls.some(([name]) => name === 'start'));
  h.controller.dispose();
});
test('double taps do not start overlapping recognition sessions', async () => {
  const h = harness();
  try { await h.controller.start(1); await h.controller.start(2); assert.equal(h.calls.filter(([name]) => name === 'start').length, 1); }
  finally { h.controller.dispose(); }
});
test('missing speech service and Expo Go fail clearly without crashing', async () => {
  const h = harness(); h.speech.isRecognitionAvailable = () => false;
  await h.controller.start(1); assert.match(h.events.find(e => e.type === 'error').message, /No speech service/); h.controller.dispose();
  const events = []; const controller = createVoiceController(null, event => events.push(event));
  await controller.start(1); assert.match(events.find(e => e.type === 'error').message, /installed Persona APK/); controller.dispose();
});
test('background cancellation ignores late results and releases listeners', async () => {
  const h = harness(); await h.controller.start(1); h.fire('start'); h.controller.cancel();
  h.fire('result', { results: [{ transcript: 'Late words' }] });
  assert.ok(!h.events.some(e => e.type === 'result'));
  h.controller.dispose(); assert.equal(h.handlers.size, 0);
});
test('speech network failure returns an actionable message and resets state', async () => {
  const h = harness(); await h.controller.start(1); h.fire('start');
  h.fire('error', { error: 'network' });
  assert.match(h.events.find(e => e.type === 'error').message, /internet/);
  assert.equal(h.events.at(-1).state, 'idle'); h.controller.dispose();
});
