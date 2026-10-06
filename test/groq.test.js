import test from 'node:test';
import assert from 'node:assert/strict';
import { GroqClient } from '../backend/groq.js';
import { answerQuestion, answerSchema } from '../backend/agent.js';
import { compactResearchInput, excerpt } from '../backend/research-context.js';
import { SourceStore } from '../backend/store.js';

const url = 'https://www.grinnell.edu/visitor-guide/dining';
const page = { url, title: 'Dining', text: 'Campus Cafe. Address: 123 Main St. Phone: 641-555-0100.', checkedAt: new Date().toISOString(), links: [] };
const answer = { title: 'Dining', answerStatus: 'answered', sections: [{ heading: 'Campus Cafe', body: 'Here are the published details.', facts: [{ label: 'Address', value: '123 Main St.' }], table: null, sourceUrls: [url] }], followups: [] };
const response = (data, finish_reason = 'stop') => new Response(JSON.stringify({ choices: [{ finish_reason, message: { role: 'assistant', content: JSON.stringify(data) } }] }));
const request = { model: 'openai/gpt-oss-120b', instructions: 'Use official sources.', input: [], tools: [], tool_choice: 'none', max_output_tokens: 10000, text: { format: { schema: answerSchema } } };

test('Groq answers fresh indexed questions in one request with rich details and citations', async () => {
  const store = new SourceStore(':memory:'); store.save(page);
  let count = 0, fresh = false;
  const client = new GroqClient({ apiKey: 'test', fetchImpl: async (endpoint, options) => {
    count++;
    assert.equal(endpoint, 'https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(options.body);
    assert.equal(body.tools, undefined);
    assert.equal(body.response_format.json_schema.strict, true);
    assert.equal(body.reasoning_effort, 'medium');
    assert.match(JSON.stringify(body.messages), /123 Main St/);
    return response({ requests: [], answer });
  } });
  try {
    const result = await answerQuestion({ question: 'What are the current dining addresses?' }, { store, crawler: { read: async (_url, options) => { fresh = options.fresh; return page; } }, client, model: request.model });
    assert.equal(fresh, true); assert.equal(count, 1);
    assert.equal(result.sources[0].url, url);
    assert.equal(result.sections[0].facts[0].value, '123 Main St.');
  } finally { store.close(); }
});

test('Groq requests missing live pages and receives focused evidence without duplicate transcripts', async () => {
  const store = new SourceStore(':memory:'); let round = 0; const reads = [];
  const client = new GroqClient({ apiKey: 'test', fetchImpl: async (_endpoint, options) => {
    const body = JSON.parse(options.body);
    if (!round++) return response({ answer: null, requests: [
      { name: 'search_campus', arguments: { query: 'dining' } },
      { name: 'read_campus_page', arguments: { url, focus: 'address' } },
    ] });
    assert.match(JSON.stringify(body.messages), /123 Main St/);
    assert.match(JSON.stringify(body.messages), /Research already performed/);
    assert.equal(body.messages.filter(m => m.role === 'tool').length, 0);
    return response({ requests: [], answer });
  } });
  try {
    const result = await answerQuestion({ question: 'Where can I eat?' }, { store, crawler: { read: async u => { reads.push(u); return page; } }, client, model: request.model });
    assert.deepEqual(reads, [url]); assert.equal(round, 2);
    assert.equal(result.answerStatus, 'answered');
    assert.equal(result.sources[0].url, url);
  } finally { store.close(); }
});

test('compact evidence preserves short calendar tables and deep addresses within a bounded prompt', () => {
  const calendar = 'Calendar 2026-27\nEvent | 2026-27 | 2027-28\nSpring break | March 13 | March 11\nClasses resume | March 29 | March 27';
  const long = 'General campus information. '.repeat(1000) + '\nCampus Cafe address: 123 Main St. Phone: 641-555-0100.\n';
  assert.match(excerpt(long, 'Campus Cafe address', 2000), /123 Main St/);
  const input = compactResearchInput({ question: 'Calendar and cafe address', query: 'calendar cafe address', history: Array.from({ length: 12 }, () => ({ role: 'user', content: 'question '.repeat(1000) })), pages: [{ ...page, text: calendar }, { ...page, url: `${url}/cafe`, text: long }], notes: [] });
  assert.match(input.at(-1).content, /2026-27.*2027-28/);
  assert.match(input.at(-1).content, /March 13/);
  assert.match(input.at(-1).content, /123 Main St/);
  assert.ok(JSON.stringify(input).length < 12000);
});

test('short explicit rate limits retry once with progress; quotas and errors stay redacted', async () => {
  let calls = 0; const waits = [], progress = [];
  const client = new GroqClient({ apiKey: 'private-key', wait: async ms => waits.push(ms), fetchImpl: async () => ++calls === 1 ? new Response('private-key user question', { status: 429, headers: { 'retry-after': '2' } }) : response(answer) });
  assert.equal(JSON.parse((await client.responses.create(request, { onProgress: p => progress.push(p) })).output_text).title, 'Dining');
  assert.deepEqual(waits, [3000]); assert.equal(calls, 2); assert.equal(progress.length, 1);
  for (const [status, retry] of [[429, '86400'], [429, ''], [401, '1'], [402, '1'], [400, '1'], [413, '1'], [503, '1']]) {
    let count = 0;
    const failed = new GroqClient({ apiKey: 'private-key', fetchImpl: async () => { count++; return new Response('private-key user question', { status, headers: { 'retry-after': retry } }); } });
    await assert.rejects(failed.responses.create(request), e => e.status === status && !/private-key|user question/.test(e.message));
    assert.equal(count, 1);
  }
});

test('Groq stops after a second rate limit and honors cancellation during its wait', async () => {
  let calls = 0;
  const client = new GroqClient({ apiKey: 'test', wait: async () => {}, fetchImpl: async () => { calls++; return new Response('', { status: 429, headers: { 'retry-after': '1' } }); } });
  await assert.rejects(client.responses.create(request), { code: 'GROQ_QUOTA' }); assert.equal(calls, 2);
  const abort = new AbortController();
  const cancelled = new GroqClient({ apiKey: 'test', fetchImpl: async () => new Response('', { status: 429, headers: { 'retry-after': '1' } }), wait: async (_ms, _value, { signal }) => { abort.abort(); signal.throwIfAborted(); } });
  await assert.rejects(cancelled.responses.create(request, { signal: abort.signal }), { name: 'AbortError' });
});

test('Groq repairs one rejected JSON format without retrying unrelated invalid requests', async () => {
  let calls = 0;
  const client = new GroqClient({ apiKey: 'test', fetchImpl: async (_url, options) => {
    if (!calls++) return new Response(JSON.stringify({ error: { code: 'json_validate_failed', message: 'private content' } }), { status: 400 });
    assert.match(JSON.parse(options.body).messages[0].content, /failed schema validation/);
    return response(answer);
  } });
  assert.equal(JSON.parse((await client.responses.create(request)).output_text).title, answer.title);
  assert.equal(calls, 2);
});

test('Groq rejects truncated JSON, unknown research actions and incomplete answers', async () => {
  for (const getResponse of [() => response(answer, 'length'), () => new Response(JSON.stringify({ error: { message: 'private' } }))]) {
    const client = new GroqClient({ apiKey: 'test', fetchImpl: async () => getResponse() });
    await assert.rejects(client.responses.create(request));
  }
  const client = new GroqClient({ apiKey: 'test', fetchImpl: async () => response({ requests: [{ name: 'send_email', arguments: {} }], answer: null }) });
  await assert.rejects(client.responses.create({ ...request, tool_choice: 'auto', tools: [{ type: 'function', name: 'search_campus', parameters: { type: 'object' } }] }), /Invalid research request/);
});
