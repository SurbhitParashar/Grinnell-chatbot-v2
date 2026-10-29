import { mvpTopics, demoAnswer, demoEvents } from './mvp-data.js';
import { CAMPUS_PLACES } from './campus-landmarks.js';
import { findCampusPlaces } from './campus-navigation.js';
import { campusDay } from './calendar-model.js';

const agentNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const agentSynonyms={broke:'financial aid scholarship',fees:'financial aid tuition',funding:'scholarships financial aid',scholarship:'scholarships financial aid',prof:'faculty professor',lor:'recommendation career',intern:'internship career',internships:'internship career',lost:'map directions',eat:'food dining',lunch:'food dining',dinner:'food dining',wifi:'technology help',anxious:'wellness support',hungry:'food dining',starving:'food dining',bite:'food dining',caffeine:'coffee',chill:'outdoor recreation',bored:'events clubs music',lonely:'clubs student support',jam:'music events',gig:'music events',coding:'technology computer science workshop',broken:'repair housing',leaking:'repair housing',heater:'repair housing',cv:'resume career',stressed:'wellness support',quiet:'library study space',quieter:'library study space',study:'library',enroll:'registration courses',signup:'registration events'};
const topicPlaces={dining:['Rosenfield Center','Humanities and Social Studies Center'],library:['Burling Library','Kistle Science Library'],sports:['Bear Recreation and Athletic Center'],arts:['Bucksbaum Arts Center'],admission:['Admission and Student Financial Services'],health:['Forum'],career:['Center for Careers']};
export function agentExpanded(q){return agentNorm(q).split(' ').map(w=>`${w} ${agentSynonyms[w]||''}`).join(' ');}
export function createChatMemory(storage){
 try{storage??=globalThis.sessionStorage;}catch{}
 let turns=[];try{const value=JSON.parse(storage?.getItem('persona-chat-session')||'[]');if(Array.isArray(value))turns=value.filter(t=>t&&['user','assistant'].includes(t.role)&&typeof t.content==='string').slice(-60);}catch{}
 const persist=()=>{try{storage?.setItem('persona-chat-session',JSON.stringify(turns));}catch{}};
 return {get turns(){return turns;},add(role,content,answer){if(answer?.localOnly&&turns.at(-1)?.role==='user')turns.at(-1).localOnly=true;turns.push({role,content:String(content).slice(0,5000),...(answer?{answer}:{} )});turns=turns.slice(-60);persist();},clear(){turns=[];persist();},context(){const eligible=turns.filter(t=>!t.localOnly&&!t.answer?.localOnly);const history=eligible.slice(0,-1).slice(-8).map(t=>({role:t.role,content:t.content.slice(0,850)}));const memory=eligible.slice(0,-9).filter(t=>t.role==='user').map(t=>t.content).join(' | ').slice(-1700);return {history,memory};}};
}
export function answerMemory(answer){if(answer.localOnly)return 'Student journey reviewed locally.';return [answer.title,...(answer.sections||[]).flatMap(s=>[s.body,...(s.facts||[]).map(r=>r.join(': '))]),...(answer.events||[]).map(e=>`${e.title} at ${e.location}, ${e.date} ${e.startTime}`)].filter(Boolean).join('\n').slice(0,3500);}
export function agentContext(question,{previous,history=[],memory='',daily=[],calendar=[],journey=null}={}){
 const recent=history.slice(-4).map(t=>t.content).join(' '),expanded=agentExpanded(question),terms=new Set(expanded.split(' ').filter(w=>w.length>2));
 const rank=mvpTopics.map(t=>({t,score:t.patterns.reduce((n,p)=>n+(expanded.includes(p)?3:0),0)+t.questions.reduce((n,q)=>n+agentNorm(q).split(' ').filter(w=>terms.has(w)).length*.1,0)})).sort((a,b)=>b.score-a.score);
 const chosen=rank.filter(r=>r.score>=2).slice(0,3).map(r=>r.t);
 if(!chosen.length&&/^(?:and |what about |how about |more|yes|that|it|same|cheaper|closer|anything else)/i.test(question)){const prior=agentExpanded(recent);const topic=mvpTopics.find(t=>t.patterns.some(p=>prior.includes(p)));if(topic)chosen.push(topic);}
 if(!chosen.length&&previous?.topic){const topic=mvpTopics.find(t=>t.id===previous.topic);if(topic)chosen.push(topic);}
 const contextual=/\b(it|there|that|those|one|second|first|sign me|register me|yes|do it|go ahead)\b/i.test(question);
 const planWanted=/\b(event|events|tonight|bored|music|workshop|orientation|sign up|register|registration)\b/.test(expanded);
 let events=planWanted?demoEvents():contextual?(previous?.events||[]):[];
 if(/\b(music|gig|jam)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('music'));else if(/\b(coding|workshop)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('workshop'));else if(/\b(tour|orientation)\b/.test(expanded))events=events.filter(e=>e.id.startsWith('orientation'));
 const places=[...findCampusPlaces(question),...(contextual?(previous?.placeIds||[]).map(id=>CAMPUS_PLACES.find(p=>p.id===id)).filter(Boolean):[]),...chosen.flatMap(t=>(topicPlaces[t.id]||[]).flatMap(findCampusPlaces)),...events.flatMap(e=>findCampusPlaces(e.location))].filter((p,i,all)=>all.findIndex(x=>x.id===p.id)===i).slice(0,5);
 const inboxWanted=/\b(mail|email|inbox|message|task|todo|daily|adviser|notice|alert|reply|pending|urgent|plate|owe|reminder)\b/.test(expanded)||contextual&&previous?.dailyContext?.length;
 const inbox=inboxWanted?daily.map(i=>({i,score:agentNorm(i.sender+' '+i.subject+' '+i.body).split(' ').filter(w=>terms.has(w)).length})).sort((a,b)=>b.score-a.score).slice(0,5).map(x=>x.i):[];
 const actions=[];const add=(type,id,label,data)=>actions.push({id:`${type}:${id}`,type,label,data});
 places.forEach(p=>add('map',p.id,`Directions to ${p.name}`,{placeId:p.id}));
 events.slice(0,3).forEach(e=>{add('calendar',e.id,`Block time: ${e.title}`,{event:e});add('register',e.id,`Prepare registration: ${e.title}`,{event:e});});
 inbox.slice(0,3).forEach(i=>add('daily',i.id,`Review: ${i.subject}`,{itemId:i.id}));
 chosen.slice(0,3).forEach(t=>add('link',t.id,`Open ${t.title}`,{url:t.url}));
 if(/scholarship|resource|research|internship|support|fellowship/i.test(question)){chosen.slice(0,2).forEach(t=>add('journey','bookmark-'+t.id,'Bookmark '+t.title,{kind:'bookmark',title:t.title,url:t.url}));add('journey','reminder','Save an important date',{kind:'reminder'});}
 if(journey)add('journey','profile','Review my student profile',{kind:'profile'});
 if(!actions.length){add('question','clarify','Plan something for tonight',{question:'Suggest a plan for tonight'});add('question','daily','Review my Daily Do\'s',{question:"What are my daily do's?"});}
 const bounded=actions.slice(0,18),baseline=demoAnswer(question,previous);
 const evidence={topicGuide:!chosen.length?mvpTopics.map(t=>({title:t.title,summary:t.body.slice(0,160),url:t.url})):undefined,studentJourney:journey,date:campusDay(),timezone:'America/Chicago',topics:chosen.map(t=>({id:t.id,title:t.title,body:t.body,details:t.details,url:t.url})),places:places.map(p=>({id:p.id,name:p.name,address:p.address})),suggestedEvents:events.slice(0,3),localInbox:inbox.map(i=>({id:i.id,sender:i.sender,subject:i.subject,body:i.body.slice(0,500),reply:i.reply?.slice(0,350),status:i.status,date:i.date})),calendar:calendar.slice(0,6).map(e=>({title:e.title,date:e.date,time:e.startTime+'-'+e.endTime})),previousAnswer:previous?answerMemory(previous).slice(0,650):'',publicProfile:baseline.badge?.includes('profile')?baseline.sections:undefined};
 const input={question,history:[...history],memory,evidence,actions:bounded.map(a=>({id:a.id,label:a.label}))};
 while(JSON.stringify(input).length>11000&&input.history.length>2)input.history.splice(0,2);
 if(JSON.stringify(input).length>11000){input.evidence.localInbox=input.evidence.localInbox.slice(0,2);input.memory=input.memory.slice(-800);input.evidence.topics=input.evidence.topics.slice(0,2);}
 return {input,actions:bounded,places,events,chosen,baseline};
}
export async function askPersona(question,options){
 const context=agentContext(question,options);let result;
 try{const response=await fetch('/api/persona',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(context.input),signal:AbortSignal.timeout(16000)});if(!response.ok)throw new Error('AI unavailable');result=(await response.json()).answer;if(!result?.body)throw new Error('Empty answer');}catch{return agentFallback(question,context);}
 const permitted=new Map(context.actions.map(a=>[a.id,a]));const selectedActions=(result.actionIds||[]).map(id=>permitted.get(id)).filter(Boolean);if(!selectedActions.length){const next=context.actions.find(a=>['map','link','daily'].includes(a.type));if(next)selectedActions.push(next);}
 return {sample:false,badge:'Persona',title:result.title,sections:[...(context.events.length?[{body:'Suggested plan: confirm event availability and registration with the college before attending.'}]:[]),{body:result.body},...(result.bullets?.length?[{facts:result.bullets.map((b,i)=>[String(i+1),b])}]:[])],links:[],placeIds:context.places.map(p=>p.id),topic:context.chosen[0]?.id,events:context.events,agentActions:selectedActions,followups:result.followups||[],dailyContext:context.input.evidence.localInbox.map(i=>i.id)};
}
export function agentFallback(question,ctx){
 const {chosen,baseline,actions,places,events}=ctx;
 if(baseline.title!=='What would you like to know?')return {...baseline,badge:'Campus guide',placeIds:places.map(p=>p.id),agentActions:actions.slice(0,4),sections:[{body:'Live AI is taking a break. Here is what I can help you do using the campus information already available.'},...baseline.sections]};
 const focus=chosen[0];
 return {sample:false,badge:'Campus guide',title:focus?`Let’s sort out ${focus.title.toLowerCase()}`:'Let’s turn that into a next step',topic:focus?.id,placeIds:places.map(p=>p.id),events,links:[],sections:[{body:focus?`For “${question}”, ${focus.body}`:`I’m missing enough detail to confidently answer “${question}”, and live AI is unavailable right now. Tell me the place, event, or outcome you mean, and I can help prepare a plan, find directions, or organize your next step.`}],agentActions:actions.slice(0,4),followups:focus?.questions.slice(0,2)||['I need help finding somewhere to study','Help me plan my evening']};
}
