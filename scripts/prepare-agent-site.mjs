// Port the existing static UI into a single dependency-free Worker artifact.
// Explicit asset allowlist: no environment files, databases or backend secrets.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),site=resolve(root,'sites/grinnell-persona');
const files=['index.html','icon.svg','mvp-app.js','mvp.css','mvp-data.js','mvp-people.js','mvp-map.js','mvp-voice.js','calendar-model.js','daily-dos.js','campus-explorer.js','campus-landmarks.js','campus-geometry.js','campus-navigation.js','chat-retrieval.js','chat-memory.js','inbox-events.js','agent-chat.js','student-journey.js'];
const assets={};
for(const file of files){let value=await readFile(resolve(root,file),'utf8');if(file==='index.html')value=value.replaceAll('/node_modules/leaflet/dist/','/vendor/');assets['/'+file]=value;}
for(const file of ['leaflet.js','leaflet.css'])assets['/vendor/'+file]=await readFile(resolve(root,'node_modules/leaflet/dist',file),'utf8');
const api=await readFile(resolve(root,'backend/persona-api.js'),'utf8');
await mkdir(resolve(site,'worker'),{recursive:true});
await writeFile(resolve(site,'worker/index.js'),api+`\nconst assets=${JSON.stringify(assets)};\nexport default {async fetch(request,env){const path=new URL(request.url).pathname;if(path==='/api/persona')return personaEndpoint(request,{GROQ_API_KEY:env.CUSTOMER_GROQ_API_KEY||env.GROQ_API_KEY});if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Not allowed',{status:405});const file=path==='/'?'/index.html':path;if(!Object.hasOwn(assets,file))return new Response('Not found',{status:404});const type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/html';return new Response(request.method==='HEAD'?null:assets[file],{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});}};\n`);
const manifest=JSON.parse(await readFile(resolve(site,'.openai/hosting.json'),'utf8'));delete manifest.static;
await writeFile(resolve(site,'.openai/hosting.json'),JSON.stringify(manifest,null,2)+'\n');
await mkdir(resolve(site,'scripts'),{recursive:true});
await writeFile(resolve(site,'scripts/build-agent.mjs'),`import {mkdir,copyFile} from 'node:fs/promises';\nawait mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await copyFile('worker/index.js','dist/server/index.js');await copyFile('.openai/hosting.json','dist/.openai/hosting.json');console.log('Built Persona Worker with bundled UI.');\n`);
console.log('Prepared Worker source with '+Object.keys(assets).length+' public assets. No secrets embedded.');
