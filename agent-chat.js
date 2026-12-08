import { mvpTopics, demoAnswer, demoEvents } from './mvp-data.js';
import { CAMPUS_PLACES } from './campus-landmarks.js';
import { findCampusPlaces } from './campus-navigation.js';
import { campusDay } from './calendar-model.js';
import { campusFollowup, retrieveCampusTopics, topicResponse } from './chat-retrieval.js';
import { openChatSession } from './chat-memory.js';

const agentNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const agentSynonyms={broke:'financial aid scholarship',fees:'financial aid tuition',funding:'scholarships financial aid',scholarship:'scholarships financial aid',prof:'faculty professor',lor:'recommendation career',intern:'internship career',internships:'internship career',lost:'map directions',eat:'food dining',lunch:'food dining',dinner:'food dining',wifi:'technology help',anxious:'wellness support',hungry:'food dining',starving:'food dining',bite:'food dining',caffeine:'coffee',chill:'outdoor recreation',bored:'events clubs music',lonely:'clubs student support',jam:'music events',gig:'music events',coding:'technology computer science workshop',broken:'repair housing',leaking:'repair housing',heater:'repair housing',cv:'resume career',stressed:'wellness support',quiet:'library study space',quieter:'library study space',study:'library',enroll:'registration courses',signup:'registration events'};
const topicPlaces={dining:['Rosenfield Center','Humanities and Social Studies Center'],library:['Burling Library','Kistle Science Library'],sports:['Bear Recreation and Athletic Center'],arts:['Bucksbaum Arts Center'],admission:['Admission and Student Financial Services'],health:['Forum'],career:['Center for Careers']};
export function agentExpanded(q){return agentNorm(q).split(' ').map(w=>`${w} ${agentSynonyms[w]||''}`).join(' ');}
export const createChatMemory=openChatSession;
const genericBaseline='What would you like to know?';
// Greetings, thanks and acknowledgements need a friendly reply, not an office-draft button.
export function smallTalk(q){return /^(?:hi+|hello|hey+|hiya|yo|sup|thanks?(?: you)?|thank u|thx|ty|ok(?:ay)?|cool|nice|great|awesome|got it|bye|good (?:morning|afternoon|evening|night)|how are you|what'?s up)(?: (?:there|persona|so much|a lot))?[\s!.?]*$/i.test(String(q||'').trim());}
export function answerMemory(answer){if(answer.localOnly)return '';return [answer.title,...(answer.sections||[]).flatMap(s=>[s.body,...(s.facts||[]).map(r=>r.join(': ')),...(s.list||[])]),...(answer.events||[]).map(e=>`${e.title} at ${e.location}, ${e.date} ${e.startTime}`)].filter(Boolean).join('\n').slice(0,3500);}
export function agentContext(question,{previous,history=[],memory='',journey=null}={}){
 const expanded=agentExpanded(question);
 const chosen=retrieveCampusTopics(question,previous,history);
 const contextual=/\b(it|there|that|those|one|second|first|sign me|register me|yes|do it|go ahead)\b/i.test(question);
 const planWanted=/\b(?:events?|tonight|bored|music|workshops?|orientation|sign up|signup|register)\b/.test(agentNorm(question)) && !/\b(?:email|inbox|message|received|deadline|academic|course|classes)\b/i.test(question);
 let events=planWanted?demoEvents():contextual&&!previous?.localOnly?(previous?.events||[]):[];
 if(/\b(music|gig|jam)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('music'));else if(/\b(coding|workshop)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('workshop'));else if(/\b(tour|orientation)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('orientation'));
 const previousPlaces=contextual && !previous?.localOnly?(previous?.placeIds||[]).map(id=>CAMPUS_PLACES.find(p=>p.id===id)).filter(Boolean):[];
 const places=[...findCampusPlaces(question),...previousPlaces,...chosen.flatMap(t=>(topicPlaces[t.id]||[]).flatMap(findCampusPlaces)),...events.flatMap(e=>findCampusPlaces(e.location))].filter((p,i,all)=>all.findIndex(x=>x.id===p.id)===i).slice(0,5);
 const actions=[];const add=(type,id,label,data)=>actions.push({id:`${type}:${id}`,type,label,data});
 places.forEach(p=>add('map',p.id,`Directions to ${p.name}`,{placeId:p.id}));
 events.slice(0,3).forEach(e=>{add('calendar',e.id,`Block time: ${e.title}`,{event:e});add('register',e.id,`Prepare registration: ${e.title}`,{event:e});});
 chosen.slice(0,3).forEach(t=>add('link',t.id,`Open ${t.title}`,{url:t.url}));
 if(/scholarship|resource|research|internship|support|fellowship/i.test(question)){chosen.slice(0,2).forEach(t=>add('journey','bookmark-'+t.id,'Bookmark '+t.title,{kind:'bookmark',title:t.title,url:t.url}));add('journey','reminder','Save an important date',{kind:'reminder'});}
 if(journey)add('journey','profile','Review my student profile',{kind:'profile'});
 const baseline=demoAnswer(question,campusFollowup(question)||previous?.connectionQuery?previous:null);
 // A prepared, source-backed answer is better evidence than the topic guide; keep its official links as actions.
 const prepared=!smallTalk(question)&&baseline.title!==genericBaseline&&!baseline.localOnly;
 if(prepared)(baseline.links||[]).slice(0,2).forEach((l,i)=>{if(!actions.some(a=>a.data?.url===l.url))add('link','prepared-'+i,`Open ${l.label}`,{url:l.url});});
 if(!actions.length&&!smallTalk(question))add('draft','campus','Draft a question for a campus office',{question:question.slice(0,500)});
 const bounded=actions.slice(0,18);
 const evidence={
   topicGuide:!chosen.length?mvpTopics.map(t=>({id:t.id,title:t.title})):undefined,
   studentJourney:journey,date:campusDay(),timezone:'America/Chicago',
   topics:chosen.map(t=>({id:t.id,title:t.title,body:t.body,details:t.details.filter(([label])=>label!=='Availability'),url:t.url})),
   places:places.map(p=>({name:p.name,address:p.address})),suggestedEvents:events.slice(0,3).map(e=>({title:e.title,date:e.date,startTime:e.startTime,endTime:e.endTime,location:e.location})),
   previousAnswer:previous&&!previous.localOnly&&contextual?answerMemory(previous).slice(0,400):undefined,
   publicProfile:baseline.badge?.includes('profile')?baseline.sections:undefined,
   preparedAnswer:prepared&&!chosen.length?answerMemory(baseline).slice(0,900):undefined
 };
 const input={question,history:[...history],memory,evidence,actions:bounded.map(a=>({id:a.id,label:a.label}))};
 while(JSON.stringify(input).length>11000&&input.history.length>2)input.history.splice(0,2);
 if(JSON.stringify(input).length>11000){input.evidence.topics=input.evidence.topics.slice(0,2);}
 return {input,actions:bounded,places,events,chosen,baseline};
}
export async function askPersona(question,options){
 const context=agentContext(question,options);let result;
 // Greetings and thanks are answered instantly and save the free AI quota for real questions.
 if(smallTalk(question))return agentFallback(question,context);
 if(context.baseline.connectionQuery || context.baseline.badge?.toLowerCase().includes('profile') || context.baseline.badge?.startsWith('Public directory'))return context.baseline;
 const busyNotice='Persona’s AI is busy right now, so this reply uses saved campus information. Ask again in a moment for a fuller answer.';
 const offlineNotice='Persona’s AI is not reachable right now, so this reply uses saved campus information.';
 const call=()=>fetch('/api/persona',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(context.input),signal:AbortSignal.timeout(16000)});
 try{
   let response=await call();
   // One short, visible wait when the free AI tier asks for it; long waits fall back immediately.
   if(response.status===429){const wait=Number(response.headers.get('retry-after'))||4;if(wait>0&&wait<=10){options?.onRetry?.(wait);await new Promise(r=>setTimeout(r,wait*1000+250));response=await call();}}
   if(!response.ok){const fallback=agentFallback(question,context);return {...fallback,notice:response.status===429?busyNotice:offlineNotice};}
   result=(await response.json()).answer;if(!result?.body&&!result?.lookup)throw new Error('Empty answer');
 }catch{return {...agentFallback(question,context),notice:offlineNotice};}
 if(result.lookup){
   const local=options?.lookup?.(result.lookup,result.filters);
   if(local)return local;
   if(!result.body)return agentFallback(question,context);
 }
 // Keep event cards and map buttons when the reply is replaced by stored topic facts.
 const keepContext=answer=>({...answer,events:answer.events?.length?answer.events:context.events,placeIds:answer.placeIds?.length?answer.placeIds:context.places.map(p=>p.id)});
 const resolved=context.input.evidence.topicGuide?.some(t=>t.id===result.topicId) && mvpTopics.find(t=>t.id===result.topicId);
 if(resolved)return keepContext(topicResponse([resolved],question));
 const answerText=[result.title,result.body,...(result.bullets||[])].join(' ');
 const specificDetails=answerText.match(/\b(?:(?:upper|lower|ground|top|basement|first|second|third|fourth|\d+(?:st|nd|rd|th))[- ]+floors?|room\s+[a-z]?\d{2,4}|\d{1,2}(?::\d{2})?\s*(?:am|pm))\b|\$\d+(?:\.\d{2})?|\b24[- ]?(?:h|hrs?|hours?)\b|\b24\/7\b|\bopen (?:late|until|till|overnight|all night)\b|\b(?:extended|later|late[- ]night|evening|weekend) hours\b|\balways open\b/gi) || [];
 const remembering=/\b(?:my (?:earlier |current |previous )?(?:budget|limit|plan)|i (?:said|told|mentioned)|you (?:suggested|recommended)|we (?:discussed|decided))\b/i.test(question);
 const chatEvidence=remembering?[context.input.memory,...context.input.history.map(t=>t.content)]:[];
 const evidence=context.input.evidence;
 // Event times are stored as 17:00; let the model say "5 pm" or "5:00 pm" without tripping the grounding check.
 const twelveHour=t=>{const [h,m]=String(t).split(':').map(Number);const hh=h%12||12,ap=h<12?'am':'pm';return [`${hh} ${ap}`,`${hh}${ap}`,`${hh}:${String(m).padStart(2,'0')} ${ap}`,`${hh}:${String(m).padStart(2,'0')}${ap}`];};
 const eventTimes=context.events.flatMap(e=>[...twelveHour(e.startTime),...twelveHour(e.endTime)]);
 const sourcesText=agentNorm(JSON.stringify([evidence.topics,evidence.places,evidence.suggestedEvents,evidence.preparedAnswer,evidence.publicProfile,question,eventTimes,...chatEvidence]));
 const unsupported=detail=>!sourcesText.includes(agentNorm(detail));
 if(context.chosen.length && specificDetails.some(unsupported)){
   const grounded=keepContext(topicResponse(context.chosen,question));
   if(grounded.topic==='library' && /quiet|cram|focus|study/i.test(question))grounded.sections.unshift({body:'Burling is a place to start. Ask at the library desk which study spaces are quiet and available when you arrive.'});
   grounded.agentActions=context.actions.filter(a=>a.type==='map').slice(0,1);
   return grounded;
 }
 // Never show an email address or phone number that is not in the evidence: models tend to guess them.
 const scrub=text=>String(text||'').replace(/\s*\((?:map|id|place)[:#]\s*[\w-]+\)|\s*\[(?:map|id|place)[:#]\s*[\w-]+\]/gi,'').replace(/\*\*|__|^#+\s*/gm,'').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,m=>unsupported(m)?'the office (see the campus directory)':m).replace(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,m=>unsupported(m)?'the office phone (see the campus directory)':m);
 const permitted=new Map(context.actions.map(a=>[a.id,a]));
 const selectedActions=(result.actionIds||[]).map(id=>permitted.get(id)).filter(Boolean);
 if(!selectedActions.length && result.mode!=='clarify' && !smallTalk(question)){const next=context.actions.find(a=>a.type!=='draft');if(next)selectedActions.push(next);}
 const sources=context.chosen.filter(t=>!selectedActions.some(a=>a.type==='link' && a.data.url===t.url)).map(t=>({label:t.title+' at Grinnell',url:t.url}));
 const preparedLinks=evidence.preparedAnswer?(context.baseline.links||[]):[];
 const links=[...sources,...preparedLinks].filter((l,i,all)=>all.findIndex(x=>x.url===l.url)===i&&!selectedActions.some(a=>a.type==='link'&&a.data.url===l.url)).slice(0,2);
 const bullets=(result.bullets||[]).map(scrub).filter(Boolean);
 return {sample:false,badge:result.mode==='suggestion'?'Suggested plan':'Persona',title:scrub(result.title)||'Here’s what I found',sections:[...(context.events.length?[{body:'Suggested plan: confirm event availability and registration with the college before attending.'}]:[]),{body:scrub(result.body)},...(bullets.length?[{list:bullets}]:[])],links,placeIds:context.places.map(p=>p.id),topic:context.chosen[0]?.id,events:context.events,agentActions:selectedActions,followups:(result.followups||[]).filter(f=>f&&f.length<=90)};
}
export function agentFallback(question,ctx){
 const {chosen,baseline,actions,places,events}=ctx;
 if(smallTalk(question)){
   const thanks=/thank|thx|ty\b/i.test(question),bye=/bye|good night/i.test(question);
   return {sample:false,badge:'Persona',title:thanks?'Happy to help':bye?'See you around':'Hi! What can I help with?',sections:[{body:thanks?'Anything else on your list? I can find places, plan your day or check your Daily Do’s.':bye?'Your calendar, Daily Do’s and this chat stay on this device for next time.':'Ask about places, food, events, deadlines or your day. I can also open directions, block calendar time or check your Daily Do’s.'}],placeIds:[],links:[],agentActions:[],followups:['What are my daily do’s?','Where can I eat?','What events are happening today?']};
 }
 if(chosen.length && (baseline.topic || baseline.title==='What would you like to know?'))return {...topicResponse(chosen,question),placeIds:[],agentActions:actions.filter(a=>a.type!=='link').slice(0,2)};
 if(baseline.title!=='What would you like to know?')return {...baseline,placeIds:places.map(p=>p.id),agentActions:actions.slice(0,2)};
 if(events.length)return {sample:false,badge:'Suggested plan',title:'An idea for your calendar',sections:[{body:'Here is a possible plan. Check the college listing for a scheduled event.'}],events,placeIds:[],links:[],agentActions:actions.slice(0,2)};
 const timing=/\b(?:deadline|when|time|hours|date|open)\b/i.test(question);
 const access=/\b(?:permission|allowed|eligible|apply|qualify|can i|may i)\b/i.test(question);
 const planning=/\b(?:idea|plan|brainstorm|start|organize|project|try)\b/i.test(question);
 const body=planning?'For “'+question+'”, a small first step is to write down who it is for, what you want to try, and what help you need. A campus office or student group can use those details to point you to a collaborator.':
   timing?'I couldn’t verify a date or time for “'+question+'”. Ask the organizer to confirm the next date, the cutoff in Grinnell time, and where updates will appear.':
   access?'I couldn’t verify the eligibility rules for “'+question+'”. Give the office your situation and ask which requirement applies and what you would need to submit.':
   'I couldn’t verify “'+question+'” in the campus information I have. I can turn it into a message asking the right office for a direct answer and its source.';
 return {sample:false,badge:planning?'Suggested starting point':'Campus guide',title:planning?'A way to get started':timing?'Get the timing confirmed':access?'Check what applies to you':'Ask the right office',placeIds:[],sections:[{body}],agentActions:[{id:'draft:campus',type:'draft',label:'Draft my question',data:{question}}],links:[{label:'Find a Grinnell office or person',url:'https://www.grinnell.edu/people'}]};
}
