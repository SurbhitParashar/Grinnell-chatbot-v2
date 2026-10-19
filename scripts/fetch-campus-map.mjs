// Public, visible college map records only. No sign-in, private layers, or access bypass.
// npm dependencies already include Playwright. Run: node scripts/fetch-campus-map.mjs
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const dir=resolve('artifacts/map-research');await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
let key;
try{const page=await browser.newPage();const request=page.waitForRequest(r=>r.url().startsWith('https://api.concept3d.com/config?')&&new URL(r.url()).searchParams.has('key'),{timeout:30000});await page.goto('https://map.concept3d.com/?id=1232');key=new URL((await request).url()).searchParams.get('key');}finally{await browser.close();}
async function get(path){const r=await fetch(`https://api.concept3d.com/${path}&key=${encodeURIComponent(key)}`,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`Public map request failed: ${r.status}`);return r.json();}
const root=await get('categories/0?map=1232&children');await writeFile(resolve(dir,'root.json'),JSON.stringify(root));
const visible=c=>!c.hidden&&!c.private&&!c.restricted;
let queue=root.children.categories.filter(visible).map(c=>c.catId);const seen=new Set(),cats=[];
while(queue.length){const batch=queue.splice(0,4).filter(id=>!seen.has(id));for(const id of batch)seen.add(id);const records=await Promise.all(batch.map(id=>get(`categories/${id}?map=1232&children`)));for(const c of records){cats.push(c);queue.push(...(c.children?.categories||[]).filter(visible).map(c=>c.catId));}}
await writeFile(resolve(dir,'all-categories.json'),JSON.stringify(cats));
const locations=[...new Map(cats.flatMap(c=>c.children?.locations||[]).map(p=>[p.mrkId,p])).values()];
for(let i=0;i<locations.length;i+=4)await Promise.all(locations.slice(i,i+4).map(async p=>{const d=await get(`locations/${p.id}?map=1232`);await writeFile(resolve(dir,`location-${p.mrkId}.json`),JSON.stringify(d));}));
const query='[out:json][timeout:60];(way[building](41.741,-92.729,41.758,-92.710);way[highway](41.744,-92.727,41.757,-92.712);way[leisure](41.744,-92.727,41.757,-92.712););out geom;';
let osm;for(const host of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){try{const r=await fetch(host+'?data='+encodeURIComponent(query),{signal:AbortSignal.timeout(90000),headers:{'User-Agent':'PersonaCampusMap/1.0'}});if(!r.ok)continue;osm=await r.json();break;}catch{}}
if(!osm)throw Error('Geometry refresh failed; the existing published snapshot has not been changed.');
await writeFile(resolve(dir,'osm.json'),JSON.stringify(osm));
await writeFile(resolve(dir,'retrieved.json'),JSON.stringify({date:new Date().toISOString().slice(0,10)}));
console.log(`Collected ${locations.length} locations from ${cats.length} public categories. Run python scripts/prepare-campus-map.py, review, then publish.`);
