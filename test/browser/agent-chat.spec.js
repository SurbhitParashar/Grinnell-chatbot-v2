import {test,expect} from '@playwright/test';
async function ask(page,q){await page.getByRole('button',{name:'Chat',exact:true}).click();await page.getByLabel('Your question',{exact:true}).fill(q);await page.getByRole('button',{name:'Send message',exact:true}).click();await expect(page.locator('.thinking')).toHaveCount(0);}
test('dynamic answer receives previous context, offers map, restores chat and clears only chat',async({page})=>{
 const requests=[];
 await page.route('**/api/persona',async route=>{const body=route.request().postDataJSON();requests.push(body);await route.fulfill({json:{answer:{title:'Your kind of break',body:requests.length===1?'Got it: vegetarian and quiet.':'Keeping your vegetarian preference in mind, start with campus dining.',actionIds:body.actions.filter(a=>a.id.startsWith('map:')).slice(0,1).map(a=>a.id),followups:[]}}});});
 await page.goto('/');await ask(page,'I am vegetarian and prefer quiet places');await ask(page,'Where could I grab a bite?');
 expect(requests[1].history.some(t=>t.content.includes('vegetarian'))).toBe(true);await expect(page.locator('.assistant-message').last()).toContainText('vegetarian preference');
 await expect(page.locator('.assistant-message').last().locator('[data-agent-action]')).toHaveCount(1);
 await page.reload();await expect(page.locator('.user-message')).toHaveCount(2);await expect(page.locator('.assistant-message').last()).toContainText('vegetarian preference');
 await page.getByRole('button',{name:'Start a new chat'}).click();await expect(page.locator('.message')).toHaveCount(0);
});
test('registration preparation records interest and blocks time without claiming college enrollment',async({page})=>{
 await page.route('**/api/persona',async route=>{const b=route.request().postDataJSON();await route.fulfill({json:{answer:{title:'A music plan',body:'I can help prepare your interest and block time.',actionIds:[b.actions.find(a=>a.id.startsWith('register:music')).id]}}});});
 await page.goto('/');await ask(page,'I fancy a music evening, can you handle the signup?');
 await page.locator('[data-agent-action^="register:"]').click();await expect(page.locator('#modal')).toContainText('not a confirmed college event');
 await page.getByRole('button',{name:'Save interest & block time'}).click();await expect(page.getByRole('button',{name:'Prepared - time saved'})).toBeVisible();
 const result=await page.evaluate(()=>({plans:JSON.parse(localStorage.getItem('persona-registration-plans')),calendar:JSON.parse(localStorage.getItem('grinnell-calendar-v1'))}));expect(Object.values(result.plans)[0].status).toBe('prepared');expect(result.calendar.some(e=>e.title==='Student music night')).toBe(true);
});
test('AI outage returns a relevant next step and usable local actions',async({page})=>{
 await page.route('**/api/persona',r=>r.fulfill({status:503,json:{error:'Unavailable'}}));await page.goto('/');await ask(page,'I am starving, help me grab a bite');
 await expect(page.locator('.assistant-message').last()).toContainText('Food around Grinnell');await expect(page.locator('.assistant-message').last()).not.toContainText('What would you like to know?');await expect(page.locator('[data-agent-action^="map:"]').first()).toBeVisible();
});
