import {test,expect} from '@playwright/test';
async function openDaily(page){await page.goto('/');await page.getByRole('button',{name:"Daily Do's",exact:true}).click();await page.locator('.daily-item').first().click();}
test('one-click inbox handling completes messages but keeps newly created work pending',async({page})=>{
 await openDaily(page);await page.getByRole('button',{name:'Handle inbox'}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1'))?.items.filter(i=>i.status==='done').length),{timeout:15000}).toBe(4);
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')));
 expect(data.items.filter(i=>i.kind==='task'&&i.status==='pending')).toHaveLength(3);
 expect(data.items.filter(i=>i.sentReply)).toHaveLength(3);
 await page.getByRole('button',{name:'Handle inbox'}).click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')).filter(i=>i.id.startsWith('daily-')).length)).toBe(1);
});
test('daily inbox handles edited replies, books once, and persists the outbox',async({page})=>{
 await openDaily(page);await expect(page.locator('.daily-info')).toContainText('nothing is sent externally');
 await page.getByLabel('Suggested reply').fill('Confirmed. I will bring my course questions.');
 await page.getByRole('button',{name:'Reply & handle'}).click();await expect(page.locator('.daily-progress')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items[0].status)).toBe('done');
 const blocks=await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')));expect(blocks.filter(b=>b.id.startsWith('daily-'))).toHaveLength(1);
 await page.getByRole('button',{name:'Handled',exact:true}).click();await page.locator('.daily-item').first().click();await expect(page.getByLabel('Reply in workspace')).toHaveValue('Confirmed. I will bring my course questions.');
 await page.reload();await page.getByRole('button',{name:"Daily Do's",exact:true}).click();await page.getByRole('button',{name:'Handled',exact:true}).click();await page.locator('.daily-item').first().click();await expect(page.getByLabel('Reply in workspace')).toHaveValue('Confirmed. I will bring my course questions.');
});
test('auto reply handles incoming messages locally without any mail request',async({page})=>{
 const requests=[];page.on('request',r=>{if(r.method()==='POST')requests.push(r.url());});
 await openDaily(page);await page.getByLabel('Auto-reply',{exact:true}).check();await page.getByRole('button',{name:'Add incoming message',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items.find(i=>i.sender==='Study group')?.status)).toBe('done');expect(requests).toEqual([]);
 await page.getByRole('button',{name:'Handled',exact:true}).click();await page.locator('.daily-item').first().click();await expect(page.locator('.daily-detail')).toContainText('not delivered to an email provider');
});
test('notifications create a task; tasks can be completed; snooze moves an item',async({page})=>{
 await openDaily(page);await page.getByRole('button',{name:'Alerts',exact:true}).click();await page.locator('.daily-item').first().click();await page.getByRole('button',{name:'Handle this',exact:true}).click();await expect(page.locator('.daily-progress')).toHaveCount(0);
 await page.getByRole('button',{name:'Tasks',exact:true}).click();await expect(page.locator('.daily-simple-list')).toContainText('Return or renew library book');
 await page.getByLabel('New task',{exact:true}).fill('Finish assignment');await page.getByRole('button',{name:'Add task',exact:true}).click();await page.locator('.daily-item').filter({hasText:'Finish assignment'}).click();await page.getByRole('button',{name:'Mark complete',exact:true}).click();await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items.find(i=>i.subject==='Finish assignment')?.status)).toBe('done');
 await page.getByRole('button',{name:'Email',exact:true}).click();await page.locator('.daily-item').first().click();await page.getByRole('button',{name:'Tomorrow',exact:true}).click();await page.getByRole('button',{name:'Later',exact:true}).click();await page.locator('.daily-item').first().click();await expect(page.locator('.daily-detail')).toContainText('Scheduled for');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('calendar conflicts do not send the reply or create duplicate time blocks',async({page})=>{
 await page.goto('/');await page.evaluate(async()=>{const {campusDay}=await import('/calendar-model.js');localStorage.setItem('grinnell-calendar-v1',JSON.stringify([{id:'existing',title:'Existing meeting',date:campusDay(),startTime:'15:00',endTime:'16:00',kind:'personal'}]));});
 await page.reload();await page.getByRole('button',{name:"Daily Do's",exact:true}).click();await page.locator('.daily-item').first().click();await page.getByRole('button',{name:'Reply & handle'}).click();await expect(page.locator('#toast')).toContainText('Calendar conflict');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')).length)).toBe(1);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items[0].status)).toBe('pending');
});
