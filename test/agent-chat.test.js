import test from 'node:test';
import assert from 'node:assert/strict';
import {agentContext,createChatMemory,agentFallback,askPersona,smallTalk} from '../agent-chat.js';
const reply=(answer,init={})=>new Response(JSON.stringify(answer?{answer}:{error:'busy'}),{status:200,headers:{'Content-Type':'application/json'},...init});
async function withFetch(handler,run){const original=globalThis.fetch;let calls=0;globalThis.fetch=async(...args)=>{calls++;return handler(calls,...args);};try{await run();}finally{globalThis.fetch=original;}return calls;}
const base={title:'',body:'',bullets:[],actionIds:[],followups:[],mode:'answer'};
test('greetings and thanks answer locally without an AI call or office-draft button',async()=>{
 for(const q of ['hi','Hey!','thanks so much','good morning','ok'])assert.ok(smallTalk(q),q);
 for(const q of ['hi where is noyce','thanks, when is spring break?','hello world project ideas'])assert.ok(!smallTalk(q),q);
 assert.ok(!agentContext('hi').actions.some(a=>a.type==='draft'));
 let answer;const calls=await withFetch(()=>reply({...base,title:'x',body:'y'}),async()=>{answer=await askPersona('hi',{});});
 assert.equal(calls,0);assert.equal(answer.agentActions.length,0);assert.ok(answer.followups.length);
});
test('model replies keep event cards, render bullets as a list and never show invented contacts',async()=>{
 let answer;await withFetch(()=>reply({...base,title:'Creative coding',body:'It is a suggested plan at 5 pm. Email codeclub@grinnell.edu or call 641-555-0199.',bullets:['Bring a laptop']}),async()=>{answer=await askPersona('show the creative coding workshop',{});});
 assert.ok(answer.events.some(e=>e.title==='Creative coding workshop'));
 const text=answer.sections.map(s=>s.body||'').join(' ');
 assert.ok(!text.includes('codeclub@grinnell.edu')&&!text.includes('641-555-0199'));
 assert.deepEqual(answer.sections.find(s=>s.list)?.list,['Bring a laptop']);
 let resolved;await withFetch(()=>reply({...base,title:'Arts',body:'See the arts topic.',topicId:'arts'}),async()=>{resolved=await askPersona('show the creative coding workshop',{});});
 assert.ok(resolved.events.length,'topic resolution keeps the suggested events');
});
test('unverified opening hours fall back to stored topic facts',async()=>{
 let answer;await withFetch(()=>reply({...base,title:'Late study',body:'Burling Library is open 24 hours and has extended hours during exams.'}),async()=>{answer=await askPersona('where can i study late at night',{});});
 assert.ok(!JSON.stringify(answer.sections).includes('24 hours'));
});
test('a short rate-limit wait gets one retry, otherwise a labelled saved-information reply',async()=>{
 let retried=0,answer;
 const calls=await withFetch(n=>n===1?new Response('{}',{status:429,headers:{'Retry-After':'1'}}):reply({...base,title:'Food',body:'Try the Marketplace in Rosenfield Center.'}),async()=>{answer=await askPersona('where can i eat?',{onRetry:()=>retried++});});
 assert.equal(calls,2);assert.equal(retried,1);assert.equal(answer.title,'Food');assert.ok(!answer.notice);
 const busy=await (async()=>{let a;await withFetch(()=>new Response('{}',{status:429,headers:{'Retry-After':'50'}}),async()=>{a=await askPersona('where can i eat?',{});});return a;})();
 assert.match(busy.notice,/busy/);assert.ok(busy.sections.length);
});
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
 const limited=await personaEndpoint(new Request('https://persona.test/api/persona',{method:'POST',headers:{'Content-Type':'application/json','cf-connecting-ip':'limited-test'},body:JSON.stringify(input)}),{GROQ_API_KEY:'test-only'},async()=>new Response('{}',{status:429,headers:{'retry-after':'5'}}));
 assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'5');
 const rejected=await personaEndpoint(new Request('https://persona.test/api/persona',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.test'},body:JSON.stringify(input)}),{GROQ_API_KEY:'test-only'});assert.equal(rejected.status,403);
});
