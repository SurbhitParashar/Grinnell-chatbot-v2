import { SourceStore } from '../backend/store.js';
import { Crawler } from '../backend/crawler.js';
import { makeClient } from '../backend/agent.js';
import { embedPages } from '../backend/retrieval.js';

const args=process.argv.slice(2);
const limit=Math.max(1,Math.min(10000,Number(args.find(a=>a.startsWith('--limit='))?.split('=')[1])||100));
const store=new SourceStore();
try {
  if(args.includes('--status')) console.log(JSON.stringify(store.stats(),null,2));
  else if(args.includes('--embed')) {
    const client=makeClient(); if(!client) throw new Error('Configure the selected provider API key in .env.local first.');
    console.log(`Embedded ${await embedPages(store,client,{limit})} pages.`);
  } else {
    const crawler=new Crawler(store);
    await crawler.run({limit,discover:!args.includes('--no-discover'),onProgress:p=>console.log(`${p.checked} indexed; ${p.failed} skipped — ${p.url}`)});
    console.log(JSON.stringify(store.stats(),null,2));
  }
} catch(e) {console.error(e.status?`Provider request failed (HTTP ${e.status}); check credentials, quota, and model access.`:e.message);process.exitCode=1;}
finally {store.close();}
