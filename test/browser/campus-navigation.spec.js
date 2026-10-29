import {test,expect} from '@playwright/test';
test('changing B preserves A and redraws a visible walking route',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'Noyce to Burling');
 await expect(page.locator('.campus-route-line')).toHaveCount(1);
 await page.getByLabel('Route destination',{exact:true}).selectOption({label:'Rosenfield Center'});
 await expect(page.locator('.campus-origin')).toContainText('Noyce');await expect(page.locator('.campus-destination')).toContainText('Rosenfield');
 await expect(page.locator('.campus-route-line')).toHaveAttribute('d',/L/);
 const before=await page.locator('.campus-scene').getAttribute('viewBox');await page.getByLabel('Zoom in',{exact:true}).click();await expect(page.locator('.campus-scene')).not.toHaveAttribute('viewBox',before);
});
async function ask(page,text){await page.getByLabel('Your question',{exact:true}).fill(text);await page.getByRole('button',{name:'Send message',exact:true}).click();}
test('unknown entrance opens map pinning, labels both endpoints, and reuses saved pin',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'map me from mian gate to libray');
 await expect(page.locator('#map-view')).toBeVisible();await expect(page.locator('.route-status')).toContainText('Tap the map');
 await expect(page.getByLabel('Route destination').locator('option:checked')).toHaveText('Burling Library');
 expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);
 const point=await page.locator('.campus-scene').evaluate(svg=>{const p=new DOMPoint((-92.7216+92.721)*83100,(41.750-41.7510)*111320).matrixTransform(svg.getScreenCTM());return {x:p.x,y:p.y};});
 await page.mouse.click(point.x,point.y);
 await expect(page.locator('.campus-origin')).toContainText('main gate');await expect(page.locator('.campus-destination')).toContainText('Burling Library');await expect(page.locator('.campus-route-line')).toHaveCount(1);
 await page.reload();await ask(page,'map me from main gate to Burling');
 await expect(page.locator('.route-origin-name')).toContainText('main gate');await expect(page.locator('.campus-route-line')).toHaveCount(1);
 expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);
 await page.getByRole('button',{name:'Move main gate pin'}).click();await expect(page.locator('.route-status')).toContainText('Tap the map');
 await page.getByRole('button',{name:'3D',exact:true}).click();
 await page.getByRole('button',{name:'Use map center as starting point',exact:true}).click();
 await expect(page.locator('.campus-origin')).toContainText('main gate');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('persona-campus-start-pins'))['main gate']);expect(saved.lat).toBeGreaterThan(41.741);expect(saved.lat).toBeLessThan(41.758);
 await page.screenshot({path:'artifacts/campus-saved-start-pin.png'});
});
test('short A to B request and typed destination choice preserve origin',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'Noyce to libary');
 await expect(page.locator('.answer-title').last()).toHaveText('Which place do you mean?');await ask(page,'Burling');
 await expect(page.locator('.route-origin-name')).toContainText('Noyce Science Center');expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);
});
async function mockLocation(page,result){await page.addInitScript(result=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(ok,fail){window.locationRequests=(window.locationRequests||0)+1;setTimeout(()=>result.error?fail({code:result.error}):ok({coords:{latitude:result.lat,longitude:result.lng,accuracy:result.accuracy||10}}),10);}}});},result);}
test('chat opens in-app directions from permitted current location, with no external trip',async({page})=>{
 await mockLocation(page,{lat:41.7487,lng:-92.7216});await page.goto('/');await ask(page,'where is Burling Library');await expect(page.locator('#map-view')).toBeVisible();await expect(page.locator('.explorer-route h3')).toHaveText('Burling Library');await expect(page.locator('.route-estimate')).toBeVisible();await expect(page.locator('.campus-route-line')).toHaveCount(1);await expect(page.locator('.campus-origin')).toHaveCount(1);expect(await page.evaluate(()=>window.locationRequests)).toBe(1);expect(page.url()).toContain('127.0.0.1');
});
test('denied location supports a campus starting point and produces route',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'take me to Noyce');await expect(page.locator('.route-status')).toContainText('not granted');await page.getByLabel('Starting campus place').selectOption({label:'Burling Library'});await expect(page.locator('.route-estimate')).toBeVisible();await expect(page.locator('.route-origin-name')).toContainText('Burling Library');await page.getByRole('button',{name:'3D',exact:true}).click();await expect(page.locator('.campus-route-line')).toHaveCount(1);
});
test('far-away location never draws a cross-country campus route',async({page})=>{
 await mockLocation(page,{lat:28.6,lng:77.2});await page.goto('/');await ask(page,'where is Renfrow Hall');await expect(page.locator('.route-status')).toContainText('outside this campus map');await expect(page.locator('.campus-route-line')).toHaveCount(0);await expect(page.getByLabel('Starting campus place')).toBeVisible();
});
test('ambiguous library asks for destination and explicit starting place avoids GPS',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'where is the library');await expect(page.locator('#chat-view')).toBeVisible();await expect(page.locator('.answer-title')).toContainText('Which place');await expect(page.locator('.campus-chat-links button')).toHaveCount(2);expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);
 await ask(page,'directions from Noyce to Burling');await expect(page.locator('#map-view')).toBeVisible();await expect(page.locator('.route-origin-name')).toContainText('Noyce Science Center');expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);
});
test('inaccurate location asks for a manual start; map Directions stays in app',async({page})=>{
 await mockLocation(page,{lat:41.7487,lng:-92.7216,accuracy:500});await page.goto('/');await page.getByRole('button',{name:'Map',exact:true}).click();await page.getByLabel('Search campus landmarks').fill('Burling');await page.locator('.explorer-place').filter({hasText:'Burling Library'}).first().click();await page.getByRole('button',{name:'Directions here',exact:true}).click();await expect(page.locator('.route-status')).toContainText('accuracy is too low');await expect(page.locator('.campus-route-line')).toHaveCount(0);
});
test('nearby parking from a named landmark opens a ranked in-app list without GPS',async({page})=>{
 await mockLocation(page,{error:1});await page.goto('/');await ask(page,'find parking near Burling Library');await expect(page.locator('.nearby-places button')).not.toHaveCount(0);await expect(page.locator('.route-status')).toContainText('Near Burling Library');expect(await page.evaluate(()=>window.locationRequests||0)).toBe(0);await page.locator('.nearby-places button').first().click();await expect(page.locator('.route-origin-name')).toContainText('Burling Library');
});
test('near me uses location; accessibility and 3D queries select map controls',async({page})=>{
 await mockLocation(page,{lat:41.7487,lng:-92.7216});await page.goto('/');await ask(page,'where is the nearest library');await expect(page.locator('.nearby-places button')).not.toHaveCount(0);expect(await page.evaluate(()=>window.locationRequests)).toBe(1);
 await page.getByRole('button',{name:'Chat',exact:true}).click();await ask(page,'show campus in 3D');await expect(page.getByRole('button',{name:'3D',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Chat',exact:true}).click();await ask(page,'show accessible entrances');await expect(page.getByRole('button',{name:'Accessibility',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByLabel('Search campus landmarks')).toHaveValue('entrance');
});
