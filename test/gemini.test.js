import test from 'node:test';
import assert from 'node:assert/strict';
import { GeminiClient } from '../backend/gemini.js';
import { answerQuestion, answerSchema, makeClient } from '../backend/agent.js';
import { SourceStore } from '../backend/store.js';
import { retrieve, embedPages } from '../backend/retrieval.js';

const url='https://www.grinnell.edu/admission';
const page={url,title:'Admission',text:'Find application requirements and deadlines at the admission office. '.repeat(5),checkedAt:'2026-09-27T12:00:00Z',links:[]};
const answer={title:'Admission',answerStatus:'answered',sections:[{heading:'Apply',body:'See the official admission requirements.',sourceUrls:[url]}],followups:[]};
const result=content=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content}]}));
const request={model:'gemini-3.8-flash',instructions:'Use evidence.',input:[{role:'user',content:'Admission'}],tools:[],tool_choice:'none',max_output_tokens:6000,text:{format:{schema:answerSchema}}};

test('Gemini preserves parallel tool results and thought signatures across research rounds',async()=>{
  const store=new SourceStore(':memory:');let round=0;
  const client=new GeminiClient({apiKey:'test-only-key',fetchImpl:async(endpoint,options)=>{
    assert.match(endpoint,/generativelanguage\.googleapis\.com/);
    assert.doesNotMatch(endpoint,/test-only-key/);
    assert.equal(options.headers['x-goog-api-key'],'test-only-key');
    const body=JSON.parse(options.body);
    if(round++===0) {
      assert.deepEqual(body.toolConfig.functionCallingConfig,{mode:'ANY',allowedFunctionNames:['search_campus']});
      return result({role:'model',parts:[
        {functionCall:{name:'search_campus',id:'search1',args:{query:'admission'}},thoughtSignature:'opaque-signature'},
        {functionCall:{name:'read_campus_page',id:'read1',args:{url}}},
      ]});
    }
    const model=body.contents.find(c=>c.role==='model');
    assert.equal(model.parts[0].thoughtSignature,'opaque-signature');
    const results=body.contents.at(-1).parts;
    assert.equal(results.length,2);assert.equal(results[0].functionResponse.id,'search1');
    assert.equal(results[1].functionResponse.name,'read_campus_page');
    assert.equal(results[1].functionResponse.response.url,url);
    if(body.tools) return result({role:'model',parts:[{text:'Ready to answer.'}]});
    assert.deepEqual(body.generationConfig.responseJsonSchema,answerSchema);
    return result({role:'model',parts:[{thought:true,text:'private reasoning'},{text:JSON.stringify(answer)}]});
  }});
  const actual=await answerQuestion({question:'What are current admission requirements?'},{store,crawler:{read:async()=>page},client,model:'gemini-3.8-flash'});
  assert.equal(actual.answerStatus,'answered');assert.equal(actual.sources[0].url,url);
  assert.equal(actual.webSearchUsed,false);assert.equal(round,3);store.close();
});

test('Gemini errors redact upstream content and classify quota without claiming OpenAI billing failed',async()=>{
  const client=new GeminiClient({apiKey:'private-key',fetchImpl:async()=>new Response('private-key private student question',{status:429})});
  await assert.rejects(client.responses.create(request),e=>{
    assert.equal(e.code,'GEMINI_QUOTA');assert.equal(e.status,429);
    assert.doesNotMatch(e.message,/private-key|student question|OpenAI/);return true;
  });
});

test('Gemini handles truncation and blocked output without returning a partial answer',async()=>{
  for(const body of [{candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'half an answer'}]}}]},{promptFeedback:{blockReason:'SAFETY'}}]) {
    const client=new GeminiClient({apiKey:'test',fetchImpl:async()=>new Response(JSON.stringify(body))});
    await assert.rejects(client.responses.create(request),e=>e.code==='AI_INCOMPLETE');
  }
});

test('Gemini cancellation reaches the HTTP transport',async()=>{
  const abort=new AbortController();abort.abort();
  const client=new GeminiClient({apiKey:'test',fetchImpl:async(_url,{signal})=>{signal.throwIfAborted();}});
  await assert.rejects(client.responses.create(request,{signal:abort.signal}),{name:'AbortError'});
});

test('Gemini retries a temporary service failure once but never retries quota failures',async()=>{
  let attempts=0;
  const client=new GeminiClient({apiKey:'test',retryDelayMs:0,fetchImpl:async()=>++attempts===1?new Response('',{status:503}):result({role:'model',parts:[{text:JSON.stringify(answer)}]})});
  assert.equal(JSON.parse((await client.responses.create(request)).output_text).title,'Admission');
  assert.equal(attempts,2);
  attempts=0;
  const limited=new GeminiClient({apiKey:'test',retryDelayMs:0,fetchImpl:async()=>{attempts++;return new Response('',{status:429});}});
  await assert.rejects(limited.responses.create(request));assert.equal(attempts,1);
});

test('Gemini keeps keyword retrieval without invoking OpenAI embeddings',async()=>{
  const store=new SourceStore(':memory:');store.save(page);
  store.saveVector(store.pendingEmbeddings()[0],[1,0],'text-embedding-3-small');
  const client=new GeminiClient({apiKey:'test',fetchImpl:async()=>{throw new Error('Unexpected AI request');}});
  assert.equal((await retrieve('admission',store,client))[0].url,url);
  await assert.rejects(embedPages(store,client),/only available with AI_PROVIDER=openai/);
  assert.equal(makeClient({provider:'gemini',apiKey:''}),null);
  assert.ok(makeClient({provider:'gemini',apiKey:'test'}) instanceof GeminiClient);
  store.close();
});

test('current-question search tools refresh indexed facts before admitting them as evidence',async()=>{
  const store=new SourceStore(':memory:');store.save(page);let round=0,reads=0;
  const client={hostedSearch:false,responses:{create:async()=>{
    if(!round++) return {output:[{type:'function_call',name:'search_campus',call_id:'s1',arguments:'{"query":"admission"}'}]};
    return {output:[],output_text:JSON.stringify(answer)};
  }}};
  const actual=await answerQuestion({question:'current admission requirements'},{store,crawler:{read:async()=>{reads++;throw new Error('Unavailable');}},client});
  assert.ok(reads>=2);assert.equal(actual.answerStatus,'not_found');assert.equal(actual.sources.length,0);store.close();
});
