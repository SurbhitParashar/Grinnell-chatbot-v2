import {test,expect} from '@playwright/test';
test('campus explorer searches real places, changes perspective, and displays source details',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await page.getByRole('button',{name:'Map',exact:true}).click();
 await expect(page.locator('.campus-scene')).toBeVisible();await expect(page.locator('.explorer-place')).not.toHaveCount(0);
 await page.getByLabel('Search campus landmarks').fill('Burling');await page.locator('.explorer-place').filter({hasText:'Burling Library'}).first().click();await expect(page.locator('.explorer-detail')).toContainText('1111 6th Ave.');await expect(page.locator('.explorer-detail a').first()).toHaveAttribute('href',/concept3d.com/);
 await page.getByRole('button',{name:'3D',exact:true}).click();await expect(page.locator('.explorer-hint')).toContainText('Illustrative heights');await page.getByRole('button',{name:'Zoom in',exact:true}).click();await page.getByRole('button',{name:'Show whole campus',exact:true}).click();
 await page.getByLabel('Search campus landmarks').fill('Renfrow');await page.locator('.explorer-place').filter({hasText:'Renfrow Hall'}).click();await expect(page.locator('.explorer-detail')).toContainText('civic engagement');expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('accessibility multipoints, off-campus records, and empty searches are handled',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Map',exact:true}).click();await page.getByRole('button',{name:'Accessibility',exact:true}).click();await page.getByRole('button',{name:'Places',exact:true}).click();await page.locator('.explorer-place').filter({hasText:'ADA Entrance'}).first().click();await expect(page.locator('.explorer-detail')).toContainText('does not certify');expect(await page.locator('.scene-pin.active').count()).toBeGreaterThan(40);
 await page.getByRole('button',{name:'Everything',exact:true}).click();await page.getByLabel('Search campus landmarks').fill('Graham Lab');await page.locator('.explorer-place').click();await expect(page.locator('.explorer-detail')).toContainText('Beyond the campus view');
 await page.getByLabel('Search campus landmarks').fill('<img src=x>');await expect(page.locator('.explorer-no-results')).toBeVisible();
});
test('map markers select with a pointer and viewport pans and zooms',async({page})=>{
 await page.setViewportSize({width:1440,height:950});await page.goto('/');await page.getByRole('button',{name:'Map',exact:true}).click();
 await page.getByLabel('Search campus landmarks').fill('Burling');await page.locator('.scene-pin').first().click();await expect(page.locator('.explorer-detail')).toContainText('Burling Library');
 const before=await page.locator('.campus-scene').getAttribute('viewBox');await page.getByRole('button',{name:'Zoom in'}).click();expect(await page.locator('.campus-scene').getAttribute('viewBox')).not.toBe(before);
 await page.locator('.campus-scene').focus();await page.keyboard.press('ArrowLeft');await page.keyboard.press('Home');await expect(page.locator('.scene-labels')).toContainText('Burling');
});
test('two-finger touch zoom changes the campus view without selecting a place',async({page,context})=>{
 await page.goto('/');await page.getByRole('button',{name:'Map',exact:true}).click();const box=await page.locator('.campus-scene').boundingBox();const before=(await page.locator('.campus-scene').getAttribute('viewBox')).split(' ').map(Number);
 const cdp=await context.newCDPSession(page);const x=box.x+box.width/2,y=box.y+box.height*.35;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-25,y,id:0},{x:x+25,y,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-65,y,id:0},{x:x+65,y,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const after=(await page.locator('.campus-scene').getAttribute('viewBox')).split(' ').map(Number);expect(after[2]).toBeLessThan(before[2]);await expect(page.locator('.explorer-detail')).toBeHidden();
});
