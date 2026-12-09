import {test,expect} from '@playwright/test';
async function openDaily(page){await page.goto('/');await page.getByRole('button',{name:"Daily Do's",exact:true}).click();}
const data=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')));
async function swipe(page,delta){await page.locator('.daily-swipe-card').evaluate((el,dx)=>{const args={bubbles:true,pointerType:'touch',pointerId:1,clientX:180,clientY:200};el.dispatchEvent(new PointerEvent('pointerdown',args));el.dispatchEvent(new PointerEvent('pointermove',{...args,clientX:180+dx}));el.dispatchEvent(new PointerEvent('pointerup',{...args,clientX:180+dx}));},delta);}
test('edited reply is saved once and calendar booking persists',async({page})=>{
 await openDaily(page);await expect(page.locator('.daily-swipe-card')).toHaveCount(1);
 await page.getByLabel('Suggested reply',{exact:true}).fill('Confirmed. I will bring my questions.');
 await page.getByRole('button',{name:'Send suggested reply'}).click();
 await expect.poll(async()=>(await data(page)).items[0].status).toBe('done');
 expect((await data(page)).items[0].sentReply).toBe('Confirmed. I will bring my questions.');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')).filter(x=>x.id.startsWith('daily-')).length)).toBe(1);
 await page.reload();await page.getByRole('button',{name:"Daily Do's",exact:true}).click();
 await expect(page.locator('.daily-swipe-card')).toContainText('Your slides');
});
test('left skips unread; right marks a notice read without creating tasks',async({page})=>{
 await openDaily(page);await page.getByRole('button',{name:'Ignore for now'}).click();await page.getByRole('button',{name:'Ignore for now'}).click();
 await expect(page.locator('.daily-swipe-card')).toContainText('Return your library book');
 await page.getByRole('button',{name:'Mark as read'}).click();
 await expect.poll(async()=>(await data(page))?.items[2].read).toBe(true);
 expect((await data(page)).items[0].status).toBe('pending');expect((await data(page)).items).toHaveLength(8);
 const remaining=(await data(page)).items.slice(3);
 for(let i=0;i<remaining.length;i++)await page.getByRole('button',{name:'Ignore for now'}).click();
 await page.getByRole('button',{name:'Review skipped items'}).click();await expect(page.locator('.daily-swipe-card')).toContainText('Confirm our afternoon');
});
test('phone swipes skip and reply; editing does not trigger a swipe',async({page})=>{
 const posts=[];page.on('request',r=>{if(r.method()==='POST')posts.push(r.url());});
 await openDaily(page);await swipe(page,-100);await expect(page.locator('.daily-swipe-card')).toContainText('Your slides');
 await page.getByLabel('Suggested reply',{exact:true}).fill('I will prepare the slides.');await swipe(page,100);
 await expect.poll(async()=>(await data(page)).items[1].sentReply).toBe('I will prepare the slides.');expect(posts).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('generation adds mixed cards without automatic replies',async({page})=>{
 await openDaily(page);await page.getByRole('button',{name:'More options'}).click();await page.getByRole('button',{name:/Generate more/}).click();
 const items=(await data(page)).items.slice(0,5);expect(items.map(x=>x.kind)).toEqual(['email','notification','task','email','notification']);
 expect(items.every(x=>x.status==='pending')).toBe(true);await expect(page.locator('.daily-swipe-card')).toHaveCount(1);
});
test('conflicting calendar stays pending',async({page})=>{
 await page.goto('/');await page.evaluate(async()=>{const {campusDay}=await import('/calendar-model.js');localStorage.setItem('grinnell-calendar-v1',JSON.stringify([{id:'existing',title:'Existing meeting',date:campusDay(),startTime:'15:00',endTime:'16:00',kind:'personal'}]));});
 await page.reload();await page.getByRole('button',{name:"Daily Do's",exact:true}).click();await page.getByRole('button',{name:'Send suggested reply'}).click();await expect(page.locator('#toast')).toContainText('Calendar conflict');expect((await data(page)).items[0].status).toBe('pending');
});
test('agent plan shows a receipt with undo, and an optional event step books the invitation',async({page})=>{
 await openDaily(page);const calendar=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')||'[]').filter(x=>x.id.startsWith('daily-')));
 await expect(page.locator('.agent-plan')).toContainText('Block 3:30 pm–4:00 pm today');await expect(page.locator('.agent-go')).toContainText('Send reply & book');
 await page.getByRole('button',{name:'Send suggested reply'}).click();
 await expect(page.locator('.agent-receipt')).toContainText('Calendar blocked');expect(await calendar()).toHaveLength(1);
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await expect(page.locator('.daily-swipe-card')).toContainText('Confirm our afternoon');expect((await data(page)).items[0].status).toBe('pending');expect(await calendar()).toHaveLength(0);
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'Ignore for now'}).click();
 await expect(page.locator('.daily-swipe-card')).toContainText('Music club');
 await page.locator('.agent-step label').filter({hasText:'Evening music jam'}).click();await expect(page.locator('.agent-go')).toContainText('Send reply & add event');
 await page.getByRole('button',{name:'Send suggested reply'}).click();
 await expect.poll(async()=>(await calendar()).map(x=>x.title)).toEqual(['Evening music jam']);
});
test('list view groups items, opens one in focus, and the done-today ledger records handled work',async({page})=>{
 await openDaily(page);await expect(page.locator('.dd-ticket')).toContainText('Advising office');
 await page.getByRole('button',{name:'Send suggested reply'}).click();await expect(page.locator('.agent-receipt')).toBeVisible();
 await page.getByRole('button',{name:'List',exact:true}).click();
 await expect(page.locator('.dd-group').first()).toContainText('Invitations');await expect(page.locator('.dd-ledger')).toContainText('Academic adviser');
 await page.locator('.dd-row').filter({hasText:'Return your library book'}).click();
 await expect(page.locator('.daily-swipe-card')).toContainText('Return your library book');await expect(page.getByRole('button',{name:'Focus',exact:true})).toHaveAttribute('aria-pressed','true');
});
test('desktop arrows work and reply editing never handles a card',async({page})=>{
 await page.setViewportSize({width:1280,height:900});await openDaily(page);
 const reply=page.getByLabel('Suggested reply',{exact:true});await reply.fill('Keep this draft.');await reply.press('ArrowRight');
 await reply.evaluate(el=>{const a={bubbles:true,pointerType:'touch',pointerId:2,clientX:100,clientY:200};el.dispatchEvent(new PointerEvent('pointerdown',a));el.dispatchEvent(new PointerEvent('pointerup',{...a,clientX:230}));});
 expect((await data(page)).items[0].status).toBe('pending');await expect(page.locator('.daily-swipe-card')).toContainText('Confirm our afternoon');
 await page.locator('.daily-swipe-card').focus();await page.keyboard.press('ArrowLeft');await expect(page.locator('.daily-swipe-card')).toContainText('Your slides');
 await page.locator('.daily-swipe-card').focus();await page.keyboard.press('ArrowRight');await expect.poll(async()=>(await data(page)).items[1].status).toBe('done');
});
