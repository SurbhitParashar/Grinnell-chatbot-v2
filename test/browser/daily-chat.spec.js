import {test,expect} from '@playwright/test';
async function ask(page,q){await page.getByRole('button',{name:'Chat',exact:true}).click();await page.getByLabel('Your question',{exact:true}).fill(q);await page.getByRole('button',{name:'Send message',exact:true}).click();await expect(page.locator('.thinking')).toHaveCount(0);}
test('chat reads Daily Dos, opens a card, and reflects edited draft and handled status',async({page})=>{
 await page.goto('/');await ask(page,"What are my daily do's?");await expect(page.locator('.assistant-message').last()).toContainText('5 matching items');await expect(page.locator('#chat-view')).toBeVisible();
 await ask(page,'What did music club say?');await expect(page.locator('.assistant-message').last()).toContainText('We are gathering at 6 pm');
 await page.getByRole('button',{name:'Open: Interested in an evening jam?',exact:true}).last().click();await expect(page.locator('.daily-swipe-card')).toContainText('Music club');
 await page.getByLabel('Suggested reply',{exact:true}).fill('Please share the room number.');
 await ask(page,'Suggested reply to music club');await expect(page.locator('.assistant-message').last()).toContainText('Please share the room number.');
 await page.getByRole('button',{name:'Open: Interested in an evening jam?',exact:true}).last().click();await page.getByRole('button',{name:'Send suggested reply',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('persona-daily-dos-v1')).items.find(i=>i.sender==='Music club').status)).toBe('done');
 await ask(page,'Show unread emails');await expect(page.locator('.assistant-message').last()).toContainText('2 matching items');await expect(page.locator('.assistant-message').last()).not.toContainText('Music club');
 await ask(page,'What have I completed?');await expect(page.locator('.assistant-message').last()).toContainText('Recorded reply');await expect(page.locator('.assistant-message').last()).toContainText('Please share the room number.');
});
