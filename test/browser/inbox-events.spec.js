import { test, expect } from '@playwright/test';

async function ask(page,question){
  await page.getByRole('button',{name:'Chat',exact:true}).click();
  await page.getByRole('textbox',{name:'Your question'}).fill(question);
  await page.getByRole('button',{name:'Send message'}).click();
  await expect(page.getByRole('button',{name:'Send message'})).toBeEnabled();
  return page.locator('.assistant-message').last();
}

test('find an invitation, explain it, open the source, book once and look up the time block',async({page})=>{
  const requests=[];
  await page.route('**/api/persona',route=>{requests.push(route.request().postDataJSON());return route.fulfill({status:503,body:'{}'});});
  await page.goto('/');
  let answer=await ask(page,'check in my email is there any event which align with my interest');
  await expect(answer).toContainText('Which interest');
  answer=await ask(page,'Music, please');
  await expect(answer).toContainText('Evening music jam');await expect(answer).toContainText('Why it fits');
  await answer.getByRole('button',{name:'Read email from Music club'}).click();
  await expect(page.getByRole('dialog')).toContainText('Bring an instrument');
  await page.getByRole('button',{name:'Close dialog'}).click();
  answer=await ask(page,'Does it fit my calendar?');await expect(answer).toContainText('No overlap');
  answer=await ask(page,'Can you book it?');await expect(answer).toContainText('Time blocked');
  answer=await ask(page,'book it');await expect(answer).toContainText('Already on your calendar');
  answer=await ask(page,"What's on my schedule tomorrow evening?");await expect(answer).toContainText('Evening music jam');
  await answer.getByRole('button',{name:'View my calendar'}).click();await expect(page.locator('#calendar-view')).toBeVisible();
  await expect(page.locator('.personal-event').filter({hasText:'Evening music jam'})).toHaveCount(1);
  expect(requests).toHaveLength(0);
});

test('no-match to pasted invitation, editable local reply, reload and dismissal',async({page})=>{
  await page.goto('/');
  let answer=await ask(page,'Any astronomy events in my inbox?');await expect(answer).toContainText('No matching invitation');
  await answer.getByRole('button',{name:'Add an email to Persona'}).click();
  const form=page.getByRole('dialog');await form.getByLabel('From',{exact:true}).fill('Sky observers');
  await form.getByLabel('Subject',{exact:true}).fill('Telescope night');
  await form.getByLabel('Message',{exact:true}).fill('Join us tomorrow from 6 pm to 7 pm at Burling Library. Bring your astronomy questions.');
  await form.getByRole('button',{name:'Save to Persona inbox'}).click();
  answer=page.locator('.assistant-message').last();await expect(answer).toContainText('Telescope night');
  await expect(answer).toContainText('Burling Library');await expect(answer).toContainText('6 pm – 7 pm');
  await page.reload();answer=await ask(page,'Draft a reply');await expect(answer).toContainText('Suggested reply');
  await answer.getByRole('button',{name:'Edit reply in Daily Do’s'}).click();
  await expect(page.locator('.daily-swipe-card')).toContainText('Telescope night');
  await expect(page.getByLabel('Suggested reply',{exact:true})).not.toHaveValue('');
  await page.getByLabel('Suggested reply',{exact:true}).fill('Can I bring a friend?');
  await page.getByRole('button',{name:'Ignore for now'}).click();
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items.find(i=>i.subject==='Telescope night'));
  expect(stored.status).toBe('pending');expect(stored.reply).toBe('Can I bring a friend?');
});

test('unfamiliar wording takes one semantic read and keeps mail out of the next public turn',async({page})=>{
  const requests=[];
  await page.route('**/api/persona',route=>{
    requests.push(route.request().postDataJSON());
    return route.fulfill({json:{answer:requests.length===1?{title:'Checking',body:'Checking.',lookup:'inbox_invitations',filters:{interests:['music']}}:{title:'Find a study spot',body:'Burling is a place to start.'}}});
  });
  await page.goto('/');
  let a=await ask(page,'Anything the folks writing to me thought I might enjoy doing? I’m into live music.');await expect(a).toContainText('Music club');
  await expect(a).not.toContainText('Poetry and zine night');
  expect(requests).toHaveLength(1);
  a=await ask(page,'a quiet corner to cram?');await expect(a).toContainText('Find a study spot');
  expect(requests).toHaveLength(2);
  expect(JSON.stringify(requests)).not.toMatch(/Interested in an evening jam|Music club|Bring an instrument/);
  expect(requests[1].history).toEqual([]);
});
