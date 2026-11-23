import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import { config, ROOT } from './backend/config.js';
import { SourceStore } from './backend/store.js';
import { Crawler } from './backend/crawler.js';
import { answerQuestion, makeClient } from './backend/agent.js';
import { personaEndpoint } from './backend/persona-api.js';


const files=new Set(['index.html','styles.css','map.css','app.js','api-client.js','grinnell-questions.js','data.js','knowledge.js','campus-map.js','map-data.js','icon.svg','mvp-app.js','mvp.css','mvp-data.js','calendar-model.js','mvp-voice.js','mvp-people.js','mvp-map.js','daily-dos.js','campus-explorer.js','campus-navigation.js','campus-landmarks.js','campus-geometry.js','node_modules/leaflet/dist/leaflet.js','node_modules/leaflet/dist/leaflet.css']);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
export function validConversation(body) {
  if(!body || typeof body.question!=='string' || !body.question.trim() || body.question.length>1000) return false;
  if(body.history!==undefined && (!Array.isArray(body.history)||body.history.length>12||body.history.some(m=>!m||!['user','assistant'].includes(m.role)||typeof m.content!=='string'||m.content.length>8000))) return false;
  return !body.role || ['Student','Guest / Parent'].includes(body.role);
}
function equalSecret(a,b) {const x=Buffer.from(a||'');const y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y);}
async function bodyFor(req) {
  let length=0;const parts=[];
  for await(const part of req) {length+=part.length;if(length>32000) throw Object.assign(new Error('Request too large.'),{status:413});parts.push(part);}
  try{return JSON.parse(Buffer.concat(parts).toString());}catch{throw Object.assign(new Error('Invalid JSON.'),{status:400});}
}
export function createApp({store=new SourceStore(),crawler=new Crawler(store),client=makeClient(),answer=answerQuestion,apiToken=config.apiToken}={}) {
  for(const asset of ['agent-chat.js','student-journey.js','chat-retrieval.js','chat-memory.js','inbox-events.js'])files.add(asset);
  const rates=new Map();let active=0;

  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end();return;}
    const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    if(pathname.startsWith('/api/calendar/')){json(410,{error:'External calendar integration is paused. Use the in-app calendar.'});return;}
    if(pathname.startsWith('/api/')) {
      const origin=req.headers.origin;
      const sameOrigin=origin && [`http://${req.headers.host}`,`https://${req.headers.host}`].includes(origin);
      if(origin&&!sameOrigin&&origin!==config.publicOrigin&&!(origin==='null'&&apiToken)) {json(403,{error:'Origin is not permitted.'});return;}
      if(origin) {res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
      if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS'});res.end();return;}
      if(pathname==='/api/health'&&req.method==='GET') {json(200,{college:'Grinnell College',configured:!!client,authenticationRequired:!!apiToken,provider:config.provider,model:config.model,index:store.stats(),refresh:{enabled:config.autoRefresh,minutes:config.refreshMinutes,running:crawler.running}});return;}
      const addr=req.socket.remoteAddress||'unknown',now=Date.now();
      if(rates.size>10000) for(const [k,v]of rates) if(now-v.start>60000)rates.delete(k);
      let rate=rates.get(addr);if(!rate||now-rate.start>60000){rate={start:now,count:0};rates.set(addr,rate);}
      if(++rate.count>20){res.setHeader('Retry-After','60');json(429,{error:'Too many questions. Please wait a minute.'});return;}
      if(apiToken&&!equalSecret(req.headers.authorization?.replace(/^Bearer /,''),apiToken)){json(401,{error:'Enter the assistant access code in Connection settings.'});return;}
      if(pathname==='/api/persona'&&req.method==='POST'){
        let input;try{input=await bodyFor(req);}catch(e){json(e.status||400,{error:e.message});return;}
        const response=await personaEndpoint(new Request(`http://${req.headers.host}/api/persona`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}),{GROQ_API_KEY:process.env.GROQ_API_KEY});
        res.writeHead(response.status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(await response.text());return;
      }
      if(pathname!=='/api/chat'||req.method!=='POST'){json(404,{error:'Not found.'});return;}
      if(!String(req.headers['content-type']).includes('application/json')){json(415,{error:'Use JSON requests.'});return;}
      if(active>=3){json(429,{error:'Persona is busy. Please retry in a moment.'});return;}
      let body;try{body=await bodyFor(req);}catch(e){json(e.status||400,{error:e.message});return;}
      if(!validConversation(body)){json(400,{error:'Enter a question under 1,000 characters and a valid conversation.'});return;}
      if(active>=3){json(429,{error:'Persona is busy. Please retry in a moment.'});return;}
      active++;const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),150000);
      res.on('close',()=>{if(!res.writableEnded)abort.abort();});
      res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'});
      const emit=data=>{if(!res.destroyed)res.write(JSON.stringify(data)+'\n');};
      try {
        const result=await answer({question:body.question.trim(),history:body.history||[],role:body.role||'Student',signal:abort.signal,onProgress:message=>emit({type:'status',message})},{store,crawler,client});
        emit({type:'answer',answer:result});
      }catch(e){
        const message=abort.signal.aborted?'The request took too long. Try a more specific question.':['credit_balance_exhausted','insufficient_quota'].includes(e.code)?'AI answers are paused because the server’s OpenAI account has no available API credit. The app owner needs to check the provider billing settings.':e.code==='GEMINI_QUOTA'?'The Gemini request or token quota has been reached. Wait before retrying and check the project limits in Google AI Studio.':e.code==='GROQ_QUOTA'?'Groq request or token limits have been reached. Check your Groq usage limits before retrying.':e.code==='OPENROUTER_CREDITS'?'OpenRouter credits or the API key spending limit are exhausted. Check OpenRouter billing and key limits.':e.code==='OPENROUTER_QUOTA'?'OpenRouter request limits have been reached. Check your OpenRouter usage limits before retrying.':e.status===401?'The server API key was rejected. Ask the app owner to replace it.':e.status===403?'The provider denied access. Ask the app owner to check the API key and project permissions.':e.status===429?'The AI provider has reached a rate or spending limit. Ask the app owner to check usage limits.':e.status===503?'The AI provider is temporarily busy. Please try again shortly.':e.status===404?'The configured AI model is unavailable for this project. Ask the app owner to check the selected provider model setting.':e.code==='NOT_CONFIGURED'?e.message:'The sources or AI service could not be reached. Please retry; no demo answer was substituted.';
        emit({type:'error',message,sources:store.search(body.question,5).map(s=>({url:s.url,title:s.title,checkedAt:s.checkedAt}))});
        console.error(JSON.stringify({event:'answer_failed',status:e.status||null,code:e.code||e.name||'Error'}));
      }finally{clearTimeout(timeout);active--;res.end();}
      return;
    }
    const name=pathname==='/'?'index.html':pathname.slice(1);
    if(req.method!=='GET'||!files.has(name)){res.writeHead(404);res.end('Not found');return;}
    try{const content=await readFile(resolve(ROOT,name));res.writeHead(200,{'Content-Type':`${types[extname(name)]||'text/plain'}; charset=utf-8`,'Cache-Control':'no-cache'});res.end(content);}
    catch{res.writeHead(404);res.end('Not found');}
  });
  server.requestTimeout=30000;server.headersTimeout=10000;
  return {server,store,crawler};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const host=process.env.HOST||'127.0.0.1';
  if(!['127.0.0.1','localhost','::1'].includes(host)&&!config.apiToken) throw new Error('Set PERSONA_API_TOKEN before exposing the assistant outside localhost.');
  const {server,crawler}=createApp();
  server.listen(Number(process.env.PORT)||3000,host,()=>console.log(`Persona running at http://${host}:${Number(process.env.PORT)||3000}`));
  if(config.autoRefresh) {
    const refresh=()=>crawler.run({limit:config.refreshBatch}).catch(()=>console.error('Source refresh failed; previous index retained.'));
    setTimeout(refresh,5000).unref();setInterval(refresh,config.refreshMinutes*60000).unref();
  }
}
