import test from 'node:test';
import assert from 'node:assert/strict';
import { OpenRouterClient } from '../backend/openrouter.js';
import { makeClient, answerQuestion } from '../backend/agent.js';
import { SourceStore } from '../backend/store.js';

const request = { model:'openrouter/free', instructions:'Use sources', input:[{role:'user',content:'Admission'}], tools:[], tool_choice:'none', max_output_tokens:1000, text:{format:{schema:{type:'object'}}} };
const reply = (message, finish_reason='stop') => new Response(JSON.stringify({choices:[{message,finish_reason}]}));

const provider = 'openrouter';
test(`${provider} research preserves parallel calls, reasoning metadata and source citations`, async () => {
  const store=new SourceStore(':memory:');
  const url='https://www.grinnell.edu/admission';
  const page={url,title:'Admission',text:'Read the admission requirements before applying. '.repeat(8),checkedAt:new Date().toISOString(),links:[]};
  let round=0;
  const client=new OpenRouterClient({provider,apiKey:'secret',fetchImpl:async (endpoint, options) => {
    assert.equal(endpoint,'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer secret');
    const body=JSON.parse(options.body);
    assert.equal(body.model,'openrouter/free');
    assert.equal(body.provider.require_parameters,true);
    if (round++===0) {
      assert.equal(body.tool_choice.function.name,'search_campus');
      return reply({role:'assistant',content:null,reasoning_details:[{type:'reasoning.text',text:'preserve'}],tool_calls:[
        {id:'s1',type:'function',function:{name:'search_campus',arguments:'{"query":"admission"}'}},
        {id:'r1',type:'function',function:{name:'read_campus_page',arguments:JSON.stringify({url})}},
      ]},'tool_calls');
    }
    assert.equal(body.messages.find(m=>m.role==='assistant').reasoning_details[0].text,'preserve');
    assert.deepEqual(body.messages.filter(m=>m.role==='tool').map(m=>m.tool_call_id),['s1','r1']);
    if(body.tools) return reply({role:'assistant',content:'Ready.'});
    assert.equal(body.response_format.type,'json_schema');
    return reply({role:'assistant',content:JSON.stringify({title:'Admission',answerStatus:'answered',sections:[{heading:'Apply',body:'Read admission requirements.',facts:[],table:null,sourceUrls:[url]}],followups:[]})});
  }});
  try {
    const actual=await answerQuestion({question:'current admission requirements'}, {store,crawler:{read:async()=>page},client,model:'openrouter/free'});
    assert.equal(actual.answerStatus,'answered');
    assert.equal(actual.sources[0].url,url);
    assert.equal(actual.webSearchUsed,false);
    assert.equal(round,3);
    assert.equal(client.embeddings,undefined);
  } finally {store.close();}
});

test(`${provider} classifies errors without exposing upstream secrets or retrying quotas`, async()=>{
  for(const status of [401,402,429,503]) {
    let calls=0;
    const client=new OpenRouterClient({provider,apiKey:'private-key',fetchImpl:async()=>{calls++;return new Response('private-key student question',{status});}});
    await assert.rejects(client.responses.create(request),e=>e.status===status && e.code.startsWith(provider.toUpperCase()) && !/private-key|student question/.test(e.message));
    assert.equal(calls,1);
  }
});

test(`${provider} rejects incomplete and in-band error responses and propagates cancellation`,async()=>{
  for(const response of [()=>reply({role:'assistant',content:'partial'},'length'),()=>new Response(JSON.stringify({error:{code:429,message:'private'}}))]) {
    const client=new OpenRouterClient({provider,apiKey:'test',fetchImpl:async()=>response()});
    await assert.rejects(client.responses.create(request));
  }
  const abort=new AbortController();abort.abort();
  const client=new OpenRouterClient({provider,apiKey:'test',fetchImpl:async(_url,{signal})=>signal.throwIfAborted()});
  await assert.rejects(client.responses.create(request,{signal:abort.signal}),{name:'AbortError'});
  assert.equal(makeClient({provider,apiKey:''}),null);
  assert.ok(makeClient({provider,apiKey:'test'}) instanceof OpenRouterClient);
});
