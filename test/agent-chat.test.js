import test from 'node:test';
import assert from 'node:assert/strict';
import {agentContext,createChatMemory,agentFallback} from '../agent-chat.js';
import {personaEndpoint,validPersonaInput,sanitizePersonaReply} from '../backend/persona-api.js';
test('short casual requests retrieve useful evidence within the existing request budget',()=>{
 for(const q of ['broke','lunch','wifi','internships','scholarship']){const c=agentContext(q);assert.ok(c.chosen.length,q);assert.ok(validPersonaInput(c.input),q);}
 const unknown=agentContext('Need a hand figuring things out');assert.ok(unknown.input.evidence.topicGuide.length);assert.ok(validPersonaInput(unknown.input));
});
test('conversation persists and compact retrieval covers paraphrases without full campus data',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const memory=createChatMemory(storage);memory.add('user','I am vegetarian and prefer quiet places');memory.add('assistant','Try a calm meal',{title:'Meal',sections:[]});memory.add('user','Where could I grab a bite?');
 const restored=createChatMemory(storage);assert.equal(restored.turns.length,3);
 const c=agentContext('Where could I grab a bite?',{...restored.context()});
 assert.ok(c.chosen.some(t=>t.id==='dining'));assert.ok(c.actions.some(a=>a.type==='map'));assert.ok(validPersonaInput(c.input));assert.ok(JSON.stringify(c.input).length<16000);
 assert.ok(c.input.history.some(h=>h.content.includes('vegetarian')));restored.clear();assert.equal(createChatMemory(storage).turns.length,0);
 const fallback=agentFallback('I need help with a very unusual project',agentContext('I need help with a very unusual project'));assert.notEqual(fallback.title,'What would you like to know?');assert.ok(fallback.sections[0].body.includes('unusual project'));
});
test('server constrains model actions and uses one small provider call',async()=>{
 const input=agentContext('I am bored tonight').input;let calls=0;
 const response=await personaEndpoint(new Request('https://persona.test/api/persona',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}),{GROQ_API_KEY:'test-only'},async(url,opts)=>{calls++;const body=JSON.parse(opts.body);assert.equal(body.model,'openai/gpt-oss-120b');assert.equal(body.max_completion_tokens,1100);return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({title:'Your evening',body:'A music plan could be fun.',actionIds:[input.actions[0].id,'delete:everything']})}}]}));});
 assert.equal(response.status,200);assert.equal(calls,1);assert.deepEqual((await response.json()).answer.actionIds,[input.actions[0].id]);
 assert.deepEqual(sanitizePersonaReply({body:'Hi',actionIds:['evil']},[]).actionIds,[]);
 const rejected=await personaEndpoint(new Request('https://persona.test/api/persona',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.test'},body:JSON.stringify(input)}),{GROQ_API_KEY:'test-only'});assert.equal(rejected.status,403);
});
