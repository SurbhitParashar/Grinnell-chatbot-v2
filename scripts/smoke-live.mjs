import {writeFile,mkdir} from 'node:fs/promises';
import {SourceStore} from '../backend/store.js';
import {Crawler} from '../backend/crawler.js';
import {answerQuestion,makeClient} from '../backend/agent.js';
const store=new SourceStore();const crawler=new Crawler(store);
const question=process.argv.slice(2).join(' ')||'Where can I find the current Grinnell academic calendar and registration deadlines?';
try {
  const start=Date.now();
  const result=await answerQuestion({question,signal:AbortSignal.timeout(145000),onProgress:message=>console.log(message)},{store,crawler,client:makeClient()});
  await mkdir('artifacts',{recursive:true});await writeFile('artifacts/live-answer.json',JSON.stringify({question,result},null,2));
  console.log(JSON.stringify({title:result.title,status:result.answerStatus,sources:result.sources.map(s=>s.url),webSearchUsed:result.webSearchUsed,seconds:Math.round((Date.now()-start)/1000)},null,2));
  if(!result.sources.length)process.exitCode=1;
}catch(e){console.error(JSON.stringify({status:e.status||null,code:e.code||e.name,message:e.status?'Provider request failed; check account and model access.':e.message}));process.exitCode=1;}
finally{store.close();}
