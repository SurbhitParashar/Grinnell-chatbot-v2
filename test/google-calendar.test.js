import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createGoogleCalendar } from '../backend/google-calendar.js';
const event={id:'personal-test-event',title:'Study block',date:'2026-11-10',startTime:'18:00',endTime:'19:00',location:'Burling Library',sample:false};
async function fixture(t,fetchImpl,configured=true){
  let handler;const server=http.createServer(async(req,res)=>{await handler(req,res,new URL(req.url,'http://localhost').pathname,async r=>{let text='';for await(const chunk of r)text+=chunk;return JSON.parse(text);});});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
  handler=createGoogleCalendar({clientId:configured?'test-client':'',clientSecret:configured?'test-secret':'',redirectUri:origin+'/api/calendar/callback',fetchImpl});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const status=await fetch(origin+'/api/calendar/status');const cookie=status.headers.get('set-cookie').split(';')[0];const state=await status.json();
  const request=(path,body,headers={})=>fetch(origin+'/api/calendar/'+path,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json','X-Calendar-CSRF':state.csrf,...headers},body:JSON.stringify(body||{}),redirect:'manual'});
  const connect=async()=>{const res=await request('connect');const url=new URL((await res.json()).url);const callback=await fetch(origin+'/api/calendar/callback?'+new URLSearchParams({state:url.searchParams.get('state'),code:'test-code'}),{headers:{Cookie:cookie},redirect:'manual'});return {url,callback};};
  return {origin,request,connect,cookie};
}
test('Google OAuth validates state and CSRF and keeps credentials server-side',async t=>{
  const calls=[];const f=await fixture(t,async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify({access_token:'secret-access',refresh_token:'secret-refresh',expires_in:3600}));});
  assert.equal((await f.request('connect',{}, {'X-Calendar-CSRF':'wrong'})).status,403);
  assert.equal((await f.request('connect',{}, {Origin:'https://evil.test'})).status,403);
  const bad=await fetch(f.origin+'/api/calendar/callback?state=wrong&code=test',{headers:{Cookie:f.cookie}});assert.equal(bad.status,400);assert.equal(calls.length,0);
  const {url,callback}=await f.connect();assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('scope'),'https://www.googleapis.com/auth/calendar.events');assert.equal(callback.status,303);
  const status=await(await fetch(f.origin+'/api/calendar/status',{headers:{Cookie:f.cookie}})).json();assert.equal(status.connected,true);assert.doesNotMatch(JSON.stringify(status),/secret-access|secret-refresh|test-secret/);
});
test('Google booking inserts busy events with campus timezone and deterministic retry IDs',async t=>{
  const payloads=[];let conflict=false;
  const f=await fixture(t,async(url,options)=>{
    if(url.includes('oauth2'))return new Response(JSON.stringify({access_token:'test',expires_in:3600}));
    if(options.method==='POST'){payloads.push(JSON.parse(options.body));if(conflict)return new Response('{}',{status:409});conflict=true;}
    return new Response(JSON.stringify({id:'google-event',htmlLink:'https://calendar.google.com/calendar/event?eid=test'}));
  });await f.connect();
  assert.equal((await f.request('events',event)).status,200);assert.equal((await f.request('events',event)).status,200);
  assert.equal(payloads[0].id,payloads[1].id);assert.equal(payloads[0].start.timeZone,'America/Chicago');assert.equal(payloads[0].start.dateTime,'2026-11-10T18:00:00');assert.equal(payloads[0].transparency,'opaque');
  assert.equal((await f.request('events',{...event,endTime:'17:00'})).status,400);
});
test('Google failure cannot report success; missing setup and disconnected sessions are explicit',async t=>{
  const noSetup=await fixture(t,async()=>{throw new Error('Unexpected network');},false);assert.equal((await noSetup.request('connect')).status,503);
  const f=await fixture(t,async url=>url.includes('oauth2')?new Response(JSON.stringify({access_token:'test',expires_in:3600})):new Response('secret upstream error',{status:403}));
  assert.equal((await f.request('events',event)).status,401);await f.connect();
  const failed=await f.request('events',event);assert.equal(failed.status,502);assert.doesNotMatch(await failed.text(),/secret upstream/);
  await f.request('disconnect');assert.equal((await f.request('events',event)).status,401);
});
