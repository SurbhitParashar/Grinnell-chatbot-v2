import {test,expect} from '@playwright/test';
const source='https://www.grinnell.edu/campus-life/campus-living/dining/hours';
const result={title:'Dining at Grinnell',answerStatus:'answered',sections:[{heading:'Check today’s schedule',body:'Use the official dining schedule for meal hours. <script>window.hacked=true</script>',sourceUrls:[source]}],sources:[{id:1,url:source,title:'Dining hours',checkedAt:'2026-09-27T12:00:00Z',method:'page'}],followups:['How do meal plans work?'],freshness:'Check dates in the source.'};
async function selectGrinnell(page){await page.goto('/');await page.getByRole('button',{name:'I’m a student',exact:false}).click();await page.getByRole('button',{name:/Grinnell College/}).click();}
test('Grinnell uses streamed API answers, source links, and follow-up context',async({page})=>{
  const calls=[];
  await page.route('**/api/chat',async route=>{calls.push(route.request().postDataJSON());await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'status',message:'Reading official pages…'})+'\n'+JSON.stringify({type:'answer',answer:result})+'\n'});});
  await selectGrinnell(page);await page.getByRole('textbox',{name:'Your question'}).fill('Dining hours today?');await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByRole('heading',{name:result.title})).toBeVisible();await expect(page.locator('.inline-sources a').first()).toHaveAttribute('href',source);
  await expect(page.locator('.event-card')).toHaveCount(0);expect(await page.evaluate(()=>window.hacked)).toBeUndefined();
  await page.getByText('Sources & freshness').click();await expect(page.locator('.source-details')).toContainText('Page checked');
  await page.getByRole('button',{name:'How do meal plans work?'}).click();await expect(page.locator('.assistant-message')).toHaveCount(2);await expect(page.locator('.assistant-message').last()).toContainText(result.title);
  expect(calls[1].history).toHaveLength(2);expect(calls[1].history[0].content).toBe('Dining hours today?');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/grinnell-answer-mobile.png',fullPage:true});
});
test('billing failure gives relevant real pages and never falls back to demo answers',async({page})=>{
  await page.route('**/api/chat',route=>route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'error',message:'AI answers are paused: no available API credit.',sources:[{url:source,title:'Dining hours'}]})+'\n'}));
  await selectGrinnell(page);await page.getByRole('textbox',{name:'Your question'}).fill('What events are on tonight?');await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByRole('alert')).toContainText('no available API credit');await expect(page.locator('.event-card')).toHaveCount(0);await expect(page.getByRole('link',{name:'Dining hours'})).toHaveAttribute('href',source);await expect(page.getByRole('button',{name:'Send message'})).toBeEnabled();
});
test('Grinnell map and question browser never present fictional campus locations',async({page})=>{
  await selectGrinnell(page);await page.getByRole('button',{name:'Campus map',exact:true}).click();await expect(page.locator('.official-map')).toBeVisible();await expect(page.locator('.map-marker')).toHaveCount(0);
  await page.getByRole('button',{name:'Ask Persona',exact:true}).click();await page.getByRole('button',{name:'Explore questions'}).click();await expect(page.locator('.question-categories')).toContainText('New & international students');await expect(page.locator('.question-categories')).not.toContainText('Hostel & daily life');
});
test('new conversation aborts an in-flight Grinnell answer',async({page})=>{
  let unblock;
  await page.route('**/api/chat',async route=>{await new Promise(r=>unblock=r);await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'answer',answer:result})+'\n'}).catch(()=>{});});
  await selectGrinnell(page);await page.getByRole('textbox',{name:'Your question'}).fill('What is tuition?');await page.getByRole('button',{name:'Send message'}).click();await expect(page.locator('.thinking')).toBeVisible();
  await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('button',{name:'New conversation'}).click();unblock?.();await expect(page.locator('.assistant-message')).toHaveCount(0);await expect(page.getByRole('button',{name:'Send message'})).toBeEnabled();
});

test('calendar tables and place details render in chat and survive follow-up context',async({page})=>{
  const rich={...result,title:'Your campus details',sections:[
    {heading:'Fall 2026 calendar',body:'Key dates for the fall semester.',facts:[],table:{caption:'Fall 2026',columns:['Date','Event'],rows:[['Oct 17, 2026','Fall break begins'],['Dec 14, 2026','Exam week begins']]},sourceUrls:[source]},
    {heading:'Campus cafe',body:'Published visitor information.',facts:[{label:'Address',value:'123 Main St.'},{label:'Hours',value:'Not published <img src=x onerror="window.hacked=true">'}],table:null,sourceUrls:[source]},
  ]};
  const calls=[];
  await page.route('**/api/chat',route=>{calls.push(route.request().postDataJSON());return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'answer',answer:rich})+'\n'});});
  await selectGrinnell(page);await page.getByRole('textbox',{name:'Your question'}).fill('Show calendar and cafe details');await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByRole('table')).toContainText('Oct 17, 2026');
  await expect(page.getByRole('columnheader',{name:'Event',exact:true})).toBeVisible();
  await expect(page.locator('.live-facts')).toContainText('123 Main St.');
  expect(await page.evaluate(()=>window.hacked)).toBeUndefined();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'How do meal plans work?'}).click();
  await expect(page.locator('.assistant-message')).toHaveCount(2);
  expect(calls[1].history[1].content).toContain('Oct 17, 2026 | Fall break begins');
  expect(calls[1].history[1].content).toContain('Address: 123 Main St.');
});
