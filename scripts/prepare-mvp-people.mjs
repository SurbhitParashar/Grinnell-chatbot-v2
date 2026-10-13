import { load } from 'cheerio';
import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { boundedFetch, robotsAllowed } from '../backend/sources.js';
const records=new Map();
let lastPage=0;
for(let page=0;page<=Math.min(lastPage,60);page++) {
  const url=`https://www.grinnell.edu/people${page?`?page=${page}`:''}`;
  if(!await robotsAllowed(url))throw new Error('Directory opts out of crawling.');
  const result=await boundedFetch(url);if(result.status!==200)throw new Error(`Directory HTTP ${result.status}`);
  const $=load(result.bytes.toString());
  if(/noindex|none/i.test($('meta[name="robots"]').attr('content')||''))throw new Error('Directory opts out of indexing.');
  if(page===0)lastPage=Math.max(0,...$('a[href*="page="]').map((i,e)=>Number(new URL($(e).attr('href'),url).searchParams.get('page'))||0).get());
  $('.views-row').each((i,el)=>{const name=$(el).find('.user__name').text().replace(/\s+/g,' ').trim(),href=$(el).find('.user__name a').attr('href');if(!name||!href)return;const role=$(el).find('.user__position,.user__title,.user__chair').text().replace(/\s+/g,' ').trim();const profile=new URL(href,url).href;records.set(profile,{name,role,url:profile});});
  if(page%10===0)console.log(`Prepared ${records.size} public directory entries (${page+1}/${lastPage+1} pages).`);
  await wait(250);
}
await writeFile('mvp-people.js',`// Public directory snapshot, prepared 2026-10-12. Names/titles only; no private directory data.\nexport const directoryPeople = ${JSON.stringify([...records.values()],null,2)};\n`);
console.log(`Saved ${records.size} faculty/staff public profiles.`);
