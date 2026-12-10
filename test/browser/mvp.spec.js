import {test,expect} from '@playwright/test';
async function ask(page,text){await page.getByRole('textbox',{name:'Your question'}).fill(text);await page.getByRole('button',{name:'Send message'}).click();await expect(page.getByRole('button',{name:'Send message'})).toBeEnabled();}
test.beforeEach(async({page})=>{await page.route('https://map.concept3d.com/**',route=>route.fulfill({body:'<html><body>Official map fixture</body></html>'}));});
test('blank Grinnell home has its workspace tabs and a composer, with no onboarding',async({page})=>{
  await page.goto('/');await expect(page.locator('.college')).toContainText('Grinnell College');await expect(page.locator('.tabs button')).toHaveText(['Chat','Map','Calendar',"Daily Do's",'Journey']);
  await expect(page.locator('#conversation')).toBeEmpty();await expect(page.getByRole('textbox',{name:'Your question'})).toBeVisible();await expect(page.getByRole('button',{name:'Start voice input'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/mvp-home.png'});
});
test('local dining guidance shows the address and interactive campus map',async({page})=>{
  await page.route('**/api/persona',route=>route.fulfill({status:503,json:{error:'Unavailable'}}));await page.goto('/');await ask(page,'Where can I eat?');
  await expect(page.locator('.facts')).toContainText('1226 Park Street');await expect(page.locator('.inline-map .leaflet-container')).toBeVisible();await expect(page.locator('.answer-badge')).toContainText('Campus guide');
  await page.getByRole('button',{name:'Map',exact:true}).first().click();await expect(page.locator('#full-map .campus-scene')).toBeVisible();
});
test('chat books an event, persists it across reload, with no Google Calendar requests',async({page})=>{
  await page.goto('/');await ask(page,'Block my calendar for study tomorrow at 6 pm for 45 minutes');await expect(page.locator('.assistant-message')).toContainText('Time blocked');await expect(page.locator('.facts')).toContainText('18:00–18:45');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')));expect(stored).toHaveLength(1);
  await page.reload();await page.getByRole('button',{name:'Calendar',exact:true}).click();
  const date=page.locator(`[data-day="${stored[0].date}"]`);
  if(!await date.count())await page.getByRole('button',{name:'Next period'}).click();
  await date.click();await expect(page.locator('.personal-event')).toContainText('study');await expect(page.getByText('Connect Google Calendar')).toHaveCount(0);
});
test('known event booking does not duplicate and sample registration is explicit',async({page})=>{
  await page.goto('/');await ask(page,'Show the creative coding workshop');await expect(page.locator('.event-card')).toContainText('Suggested plan');await page.getByRole('button',{name:'College registration',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('does not register you');await expect(page.getByRole('dialog').getByRole('link')).toHaveAttribute('href','https://events.grinnell.edu/');await page.getByRole('button',{name:'Close dialog'}).click();
  await ask(page,'Block my calendar for it');await expect(page.locator('.assistant-message').last()).toContainText('Time blocked');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')).length)).toBe(1);
});
test('calendar form rejects reversed times and saves valid entries',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Calendar',exact:true}).click();await page.getByRole('button',{name:'Add event'}).click();await page.getByLabel('Event name').fill('Meet adviser');await page.getByLabel('Start',{exact:true}).fill('18:00');await page.getByLabel('End',{exact:true}).fill('17:00');await page.getByRole('button',{name:'Save event',exact:true}).click();await expect(page.getByRole('alert')).toContainText('End time must be after');await page.getByLabel('End',{exact:true}).fill('19:00');await page.getByRole('button',{name:'Save event',exact:true}).click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('.personal-event').last()).toContainText('Meet adviser');
});
test('time grid creates, edits and deletes blocks without external calendar calls',async({page})=>{
 let calls=0;page.on('request',r=>{if(r.url().includes('/api/calendar/'))calls++;});await page.goto('/');await page.getByRole('button',{name:'Calendar',exact:true}).click();
 await page.getByRole('button',{name:'Day',exact:true}).click();await page.locator('[data-time="13:00"]').click();await page.getByLabel('Event name').fill('Lunch with friends');await expect(page.getByLabel('Start',{exact:true})).toHaveValue('13:00');await page.getByRole('button',{name:'Save event'}).click();
 await page.locator('.personal-event').click();await page.getByRole('button',{name:'Edit block'}).click();await page.getByLabel('Event name').fill('Lunch at JRC');await page.getByRole('button',{name:'Save event'}).click();await expect(page.locator('.personal-event')).toContainText('Lunch at JRC');
 await page.locator('.personal-event').click();await page.getByRole('button',{name:'Delete block'}).click();await expect(page.locator('.personal-event')).toHaveCount(0);expect(calls).toBe(0);
});
test('calendar week becomes a day list on phones, marks sample classes and switches days from the strip',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Calendar',exact:true}).click();
 await expect(page.locator('.cal-agenda .cal-aday')).toHaveCount(7);await expect(page.locator('.cal-aday.is-today')).toContainText('Today');
 await expect(page.locator('.cal-legend')).toContainText('Sample class plan, not your enrolled courses');await expect(page.locator('.cal-note')).not.toBeEmpty();
 await page.getByRole('button',{name:'Day',exact:true}).click();await expect(page.locator('.cal-agenda')).toHaveCount(0);await expect(page.locator('.cal-strip .date-heading')).toHaveCount(7);
 const target=page.locator('.cal-strip .date-heading').nth(6);await target.click();await expect(page.locator('.cal-strip .date-heading').nth(6)).toHaveClass(/is-selected/);
 await expect(page.locator('.day-column')).toHaveCount(1);
});
test('public directory distinguishes faculty names and treats input as plain text',async({page})=>{
  await page.goto('/');await ask(page,'Who is William Rebelsky?');await expect(page.locator('.answer-title')).toContainText('William Rebelsky');await ask(page,'<img src=x onerror="window.hacked=true">');expect(await page.evaluate(()=>window.hacked)).toBeUndefined();await expect(page.locator('.user-message').last()).toContainText('<img');
});
async function mockVoice(page){
 await page.clock.install();
 await page.addInitScript(()=>{window.SpeechRecognition=class{constructor(){window.voice=this;}start(){this.onstart?.();}stop(){this.onend?.();}abort(){this.onend?.();}};});
 await page.goto('/');await page.getByRole('button',{name:'Start voice input'}).click();
}
async function say(page,text){await page.evaluate(text=>window.voice.onresult({results:[[{transcript:text}]]}),text);}
test('typed ordinal date and explicit range book automatically without opening a form',async({page})=>{
 await page.goto('/');await ask(page,'block my calendar on 17th between 4pm to 5pm for music clas');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('.assistant-message')).toContainText('Time blocked');const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')));expect(events[0]).toMatchObject({title:'music class',startTime:'16:00',endTime:'17:00'});expect(events[0].date.endsWith('-17')).toBe(true);
});
test('voice waits through pauses, then automatically books the full request once',async({page})=>{
 await mockVoice(page);expect(await page.evaluate(()=>window.voice.continuous)).toBe(true);
 await say(page,'block my calendar on seventeenth');await page.clock.runFor(3000);await expect(page.locator('#conversation')).toBeEmpty();
 await say(page,'block my calendar on seventeenth between four pm to five pm for music class');await page.clock.runFor(3000);await expect(page.locator('#conversation')).toBeEmpty();await page.clock.runFor(1600);
 await expect(page.locator('.assistant-message')).toContainText('Time blocked');await expect(page.locator('.user-message')).toHaveCount(1);const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('grinnell-calendar-v1')));expect(events).toHaveLength(1);expect(events[0]).toMatchObject({title:'music class',startTime:'16:00',endTime:'17:00'});
});
test('voice retains words across an early speech-service end and supports tap to finish',async({page})=>{
 await mockVoice(page);await say(page,'block my calendar on 17th');await page.evaluate(()=>window.voice.onend());await page.clock.runFor(200);await say(page,'between 4pm and 5pm for music class');await page.getByRole('button',{name:'Finish voice input'}).click();await page.clock.runFor(600);await expect(page.locator('.assistant-message')).toContainText('Time blocked');await expect(page.locator('.user-message')).toContainText('on 17th between 4pm');
});
test('cancelled or failed voice never auto-submits partial bookings',async({page})=>{
 await mockVoice(page);await say(page,'block my calendar on 17th from 4pm to 5pm for music');await page.getByRole('button',{name:'Map',exact:true}).click();await page.clock.runFor(6000);await expect(page.locator('#conversation')).toBeEmpty();
 await page.getByRole('button',{name:'Chat',exact:true}).click();await page.getByRole('textbox',{name:'Your question'}).fill('');await page.getByRole('button',{name:'Start voice input'}).click();await say(page,'block my calendar on 17th from 4pm to 5pm');await page.evaluate(()=>window.voice.onerror({error:'network'}));await page.clock.runFor(6000);await expect(page.locator('#conversation')).toBeEmpty();await expect(page.getByRole('textbox',{name:'Your question'})).not.toBeEmpty();
});
