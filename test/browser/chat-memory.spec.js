import {test,expect} from '@playwright/test';

async function submit(page,question){
 await page.getByLabel('Your question',{exact:true}).fill(question);
 await page.getByRole('button',{name:'Send message'}).click();
 await expect(page.getByRole('button',{name:'Send message'})).toBeEnabled();
 return page.locator('.assistant-message').last();
}

test('long chat restores in pages, uses early context in a new reply and forgets it on New chat',async({page})=>{
 const requests=[];
 await page.route('**/api/persona',route=>{
   const input=route.request().postDataJSON();requests.push(input);
   const body=input.memory.includes('Blue Lantern')?'You called it Blue Lantern.':'Tell me the project name.';
   return route.fulfill({json:{answer:{title:'Your project',body}}});
 });
 await page.goto('/');
 await page.evaluate(async()=>{
   const {createChatMemory}=await import('/agent-chat.js');
   const s=createChatMemory(),pair=(q,r)=>{s.add('user',q);s.add('assistant',r,{title:'Earlier answer',sections:[{body:r}]});};
   pair('Help me name the stargazing project.','My suggestion is Blue Lantern.');
   s.add('user','Private invitation code');s.add('assistant','',{localOnly:true,badge:'Persona inbox',title:'Closed session',sections:[{body:'Private invitation code'}]});
   for(let i=0;i<48;i++)pair('Intervening campus question '+i,'Campus response '+i);
 });
 await page.reload();
 const earlier=page.getByRole('button',{name:'Show earlier messages'});
 await expect(earlier).toBeVisible();await expect(page.locator('.message')).toHaveCount(40);
 await earlier.click();await earlier.click();
 await expect(page.locator('.user-message').first()).toHaveText('Help me name the stargazing project.');
 await expect(page.locator('.assistant-message').last()).toContainText('Campus response 47');
 const q='Do you remember the name of our stargazing project?';
 await expect(await submit(page,q)).toContainText('Blue Lantern');
 expect(requests).toHaveLength(1);expect(JSON.stringify(requests[0])).not.toContain('Private invitation code');
 await expect(await submit(page,'What was my first message?')).toContainText('Help me name');
 expect(requests).toHaveLength(1);
 await page.getByRole('button',{name:'Start a new chat'}).click();await page.reload();
 await expect(page.locator('#conversation')).toBeEmpty();
 await expect(await submit(page,q)).toContainText('Tell me the project name.');
 expect(requests.at(-1).history).toEqual([]);expect(requests.at(-1).memory).toBe('');
});
