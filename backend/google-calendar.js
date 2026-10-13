import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { validEvent, CAMPUS_ZONE } from '../calendar-model.js';
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export function createGoogleCalendar({clientId=process.env.GOOGLE_CLIENT_ID,clientSecret=process.env.GOOGLE_CLIENT_SECRET,redirectUri=process.env.GOOGLE_REDIRECT_URI||'http://127.0.0.1:3000/api/calendar/callback',fetchImpl=fetch,now=Date.now}={}) {
  const sessions=new Map(), origin=new URL(redirectUri).origin;
  const configured=!!(clientId&&clientSecret);
  const request=async(url,options)=>{const res=await fetchImpl(url,{...options,signal:AbortSignal.timeout(20000)});let data;try{data=await res.json();}catch{data={};}if(!res.ok)throw Object.assign(new Error('Google Calendar could not complete the request. Reconnect or try again.'),{status:res.status===401?401:502,googleStatus:res.status});return data;};
  return async function calendarRoute(req,res,path,readBody) {
    if(!path.startsWith('/api/calendar/'))return false;
    const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    for(const [key,value] of sessions)if(value.expires<now())sessions.delete(key);
    const cookie=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('persona_calendar='))?.slice(17);
    let id=cookie,session=sessions.get(id);
    if(!session){if(sessions.size>=1000){json(503,{error:'Calendar is busy. Please try later.'});return true;}id=randomBytes(32).toString('hex');session={csrf:randomBytes(24).toString('hex'),expires:now()+86400000};sessions.set(id,session);res.setHeader('Set-Cookie',`persona_calendar=${id}; HttpOnly; SameSite=Lax; Path=/api/calendar; Max-Age=86400${origin.startsWith('https:')?'; Secure':''}`);}
    if(req.method==='GET'&&path==='/api/calendar/status'){json(200,{configured,connected:!!session.tokens,csrf:session.csrf});return true;}
    if(req.method==='GET'&&path==='/api/calendar/callback'){
      const query=new URL(req.url,origin).searchParams;
      if(!session.state||session.stateExpires<now()||!equal(query.get('state'),session.state)){json(400,{error:'The connection expired. Return to Persona and connect again.'});return true;}
      delete session.state;
      try{if(query.has('error')||!query.get('code'))throw new Error('Consent not completed');
        session.tokens=await request('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,grant_type:'authorization_code',code:query.get('code'),code_verifier:session.verifier})});
        session.tokenExpires=now()+(session.tokens.expires_in||3600)*1000;delete session.verifier;
        res.writeHead(303,{Location:`${origin}/?calendar=connected`,'Cache-Control':'no-store'});res.end();
      }catch{res.writeHead(303,{Location:`${origin}/?calendar=denied`,'Cache-Control':'no-store'});res.end();}return true;
    }
    if(req.method!=='POST'||req.headers.origin!==origin||!equal(req.headers['x-calendar-csrf'],session.csrf)){json(403,{error:'Reload Persona before changing your calendar.'});return true;}
    if(path==='/api/calendar/disconnect'){delete session.tokens;delete session.state;json(200,{connected:false});return true;}
    if(!configured){json(503,{error:'Google Calendar connection is not configured yet. You can still save in this app or open an event in Google Calendar.'});return true;}
    if(path==='/api/calendar/connect'){
      session.state=randomBytes(32).toString('hex');session.stateExpires=now()+600000;session.verifier=randomBytes(48).toString('base64url');
      const url='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,response_type:'code',scope:'https://www.googleapis.com/auth/calendar.events',access_type:'offline',prompt:'consent',state:session.state,code_challenge:createHash('sha256').update(session.verifier).digest('base64url'),code_challenge_method:'S256'});
      json(200,{url});return true;
    }
    if(path!=='/api/calendar/events'){json(404,{error:'Not found.'});return true;}
    if(!session.tokens){json(401,{error:'Connect Google Calendar first. Your in-app event is still saved.'});return true;}
    try {
      const event=await readBody(req);
      if(!validEvent(event)){json(400,{error:'Provide a title, valid date, and start/end times on the same day.'});return true;}
      if(session.tokenExpires<now()+30000){if(!session.tokens.refresh_token){delete session.tokens;json(401,{error:'Reconnect Google Calendar to continue.'});return true;}const refreshed=await request('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'refresh_token',refresh_token:session.tokens.refresh_token})});session.tokens={...session.tokens,...refreshed};session.tokenExpires=now()+(refreshed.expires_in||3600)*1000;}
      const eventId=createHash('sha256').update(`${id}:${event.id}`).digest('hex');
      const endpoint='https://www.googleapis.com/calendar/v3/calendars/primary/events';
      const headers={Authorization:`Bearer ${session.tokens.access_token}`,'Content-Type':'application/json'};
      const payload={id:eventId,summary:event.title,description:`${event.sample?'MVP sample event, not an official Grinnell booking.\n':''}${String(event.description||'').slice(0,2000)}`,location:event.location||'',start:{dateTime:`${event.date}T${event.startTime}:00`,timeZone:CAMPUS_ZONE},end:{dateTime:`${event.date}T${event.endTime}:00`,timeZone:CAMPUS_ZONE},transparency:'opaque'};
      let created;try{created=await request(endpoint,{method:'POST',headers,body:JSON.stringify(payload)});}catch(e){if(e.googleStatus!==409)throw e;created=await request(`${endpoint}/${eventId}`,{headers});}
      if(!created.id)throw new Error('Missing calendar event');
      json(200,{id:created.id,url:created.htmlLink,calendar:'Google Calendar'});
    }catch(e){json(e.status===400?400:e.status===401?401:502,{error:e.status===401?'Reconnect Google Calendar. Your in-app event remains saved.':'Google Calendar could not save this event. Your in-app event remains saved; try syncing again.'});}
    return true;
  };
}
