import test from 'node:test';
import assert from 'node:assert/strict';
import { dailySeed, dailyChatAnswer } from '../daily-dos.js';
import { inboxEventAnswer, invitationFrom } from '../inbox-events.js';
import { agendaAnswer, parseCalendarRequest } from '../calendar-model.js';
import { retrieveCampusTopics } from '../chat-retrieval.js';
import { agentContext, agentFallback, askPersona, createChatMemory } from '../agent-chat.js';
import { sanitizePersonaReply } from '../backend/persona-api.js';

const day='2026-11-22';
const items=dailySeed(day).items;
const input={day,items,calendar:[]};
const byInterest=interests=>({...input,journey:{profile:{interests}}});
const ask=(q,previous,extra={})=>inboxEventAnswer(q,{...input,previous,...extra});
const exact='check in my email is there any event which align with my interest';
const has=(answer,value)=>JSON.stringify(answer.sections).includes(value);

test('a specific location detail invented by the model is replaced with sourced guidance',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({answer:{title:'Quiet spaces',body:'The lower floors are quiet.',actionIds:[]}})));
 const answer=await askPersona('a quiet corner to cram?');
 assert.equal(answer.topic,'library');
 assert.ok(has(answer,'library desk'));assert.equal(has(answer,'lower floors'),false);
 assert.ok(answer.links.length);
});

test('inbox plus interests resolves across sources with an explanation and a traceable email',()=>{
 for(const q of [exact,'anything up my alley in my inbx?','any emial evnts for me?','Did anyone invite me to anything I’d enjoy?']){
   const r=inboxEventAnswer(q,byInterest('computer science'));
   assert.deepEqual(r.inboxSearch.ids,['invite-build-'+day],q);
   assert.ok(has(r,'Computing club')&&has(r,'Noyce Science Center')&&has(r,'your Journey profile'),q);
   assert.ok(r.localOnly && r.agentActions.some(a=>a.type==='inbox-save'));
 }
});
test('one clarification learns a preference, works with negation, and does not hold onto a new topic',()=>{
 const first=ask(exact);
 assert.ok(first.inboxSearch.awaitingInterest && first.followups.some(q=>q.includes('music')));
 const match=ask('Music, please',first);
 assert.deepEqual(match.inboxSearch.ids,['club-'+day]);
 const changed=ask('Actually coding instead, no music',match);
 assert.deepEqual(changed.inboxSearch.ids,['invite-build-'+day]);
 assert.ok(changed.inboxSearch.preferences.avoid.includes('music'));
 for(const q of ['Where can I eat?','Any scholarships?','Who is the dean?','Show my timetable','Show unread emails','How do I get to the library?'])assert.equal(ask(q,first),null,q);
 const chatFirst=inboxEventAnswer(exact,{...byInterest('coding'),turns:[{role:'user',content:'I love music'}]});
 assert.deepEqual(chatFirst.inboxSearch.ids,['club-'+day]);
});
test('book from a reference only when the event and time are known and clear',()=>{
 const r=ask('any guitar invites in my inbox?');
 const why=ask('why this one?',r);
 assert.ok(has(why,'Bucksbaum')&&has(why,'music'));
 assert.equal(ask('Can you book it?',why).requestedBooking,true);
 assert.equal(ask('Book my calendar for breakfast tomorrow at 8 am',why),null);
 assert.equal(ask('Show the first invitation',r).inboxSearch.ids[0],r.inboxSearch.ids[0]);
 const conflicting=[{id:'mine',title:'Rehearsal',date:'2026-11-23',startTime:'18:30',endTime:'19:30'}];
 const clash=ask('book it',why,{calendar:conflicting});
 assert.equal(clash.requestedBooking,false);assert.ok(has(clash,'Overlaps Rehearsal'));
 const free=ask('Only the ones I can attend',r,{calendar:conflicting});
 assert.equal(free.title,'No matching invitation');
 const all=ask('show my invites');
 assert.equal(ask('book it',all).title,'Which invitation?');
 assert.equal(ask('the second one please',all).inboxSearch.ids[0],all.inboxSearch.ids[1]);
});
test('filter on event date and read status, skip stale, canceled and non-invitation records',()=>{
 const selected=items.find(i=>i.sender==='Music club');
 const past={...selected,id:'past',invitation:{...selected.invitation,date:'2026-11-01'}};
 const futureMail={...selected,id:'future',date:'2026-12-01'};
 const cancel={...selected,id:'cancel',body:'The music jam is cancelled.'};
 const replyOnly={...selected,id:'reply',subject:'Project notes',body:'Slides are ready.',invitation:undefined,reply:'Join us for a music jam'};
 const alert={...selected,id:'alert',kind:'notification'};
 const all=[past,futureMail,cancel,replyOnly,alert,{...selected,read:true}];
 assert.equal(ask('unread music invites in my inbox tomorrow',null,{items:all}).title,'No matching invitation');
 assert.deepEqual(ask('music invitations in my email on 2026-11-23',null,{items:all}).inboxSearch.ids,[selected.id]);
 assert.equal(ask('music invites in my email on 2026-11-24',null,{items:all}).inboxSearch.ids.length,0);
});
test('new interests work on pasted text, and partial invitations are readable without false booking',()=>{
 const mail={id:'external',date:day,kind:'email',sender:'Sky observers',subject:'Telescope night',body:'Join us tomorrow from 18:00 to 19:30 at Burling Library. Bring your astronomy questions.'};
 const event=invitationFrom(mail).event;
 assert.deepEqual([event.date,event.startTime,event.endTime,event.location],['2026-11-23','18:00','19:30','Burling Library']);
 const r=ask('Any astronomy events in my inbox?',null,{items:[mail]});
 assert.deepEqual(r.inboxSearch.ids,['external']);
 const partial={...mail,body:'Join us for astronomy. Date to follow.'};
 assert.equal(invitationFrom({...mail,body:'Join us on Friday, Dec. 4, 2026 from 6 pm to 7 pm.'}).event.date,'2026-12-04');
 assert.equal(invitationFrom({...mail,body:'RSVP before Dec 2. Join us Dec 4 from 6 pm to 7 pm.'}).event.date,'');
 const p=ask('Any astronomy events in my inbox?',null,{items:[partial]});
 assert.ok(has(p,'Date to confirm'));assert.ok(!p.agentActions.some(a=>a.type==='inbox-save'));
 assert.equal(ask('book it',p,{items:[partial]}).requestedBooking,false);
});
test('no match offers a real source and a way to add new evidence; pagination reaches all results',()=>{
 const empty=ask('Any astronomy events in my inbox?');
 assert.equal(empty.title,'No matching invitation');assert.ok(empty.links.some(l=>l.url==='https://events.grinnell.edu/'));
 assert.ok(empty.agentActions.some(a=>a.type==='inbox-add'));
 const page=ask('show my invites'),next=ask('Show me more invitations',page);
 assert.ok(next.inboxSearch.ids.length);assert.ok(next.inboxSearch.ids.every(id=>!page.inboxSearch.ids.includes(id)));
 assert.deepEqual(ask('Did any worthwhile plans cross my desk? I feel like catching a gig.').inboxSearch.ids,['club-'+day]);
});
test('calendar, message content and informal campus topics resolve without an AI service',()=>{
 assert.equal(parseCalendarRequest('What’s on my schedule tomorrow?'),null);
 const blocks=[{id:'custom',title:'Meet study buddy',date:'2026-11-23',startTime:'18:00',endTime:'19:00'}];
 const agenda=agendaAnswer('Am I free tomorrow at 6 pm?',blocks,day);
 assert.ok(has(agenda,'Meet study buddy'));assert.ok(agenda.localOnly);
 assert.equal(agendaAnswer('Am I free tomorrow at 7 pm?',blocks,day).title,'An open window');
 for(const [q,expected] of [['my radiator is dead','housing'],['where can i grab a bite','dining'],['scholrship','aid'],['who can help me cover tuition','aid'],['a quiet corner to cram','library'],['can i watch a play','arts']])assert.equal(retrieveCampusTopics(q)[0]?.id,expected,q);
 const state=dailySeed();assert.equal(dailyChatAnswer(state,'Search my emails for slides').dailyContext.length,1);
 assert.equal(dailyChatAnswer(state,'Search my inbox for quasars').dailyContext.length,0);
 const q='How can I start a very unusual project?';assert.match(agentFallback(q,agentContext(q)).badge,/Suggested/);
});
test('semantic routing accepts only safe read filters and keeps private results out of later provider context',()=>{
 const routed=sanitizePersonaReply({lookup:'inbox_invitations',filters:{interests:['Music'],exclude:['coding'],period:'tomorrow',matchProfile:false}},[]);
 assert.deepEqual(inboxEventAnswer('Did anything land that I might turn up for? I like guitar.',{...input,filters:routed.filters},true).inboxSearch.ids,['club-'+day]);
 assert.equal(sanitizePersonaReply({body:'OK',lookup:'delete_mail'},[]).lookup,undefined);
 const memory=createChatMemory({getItem:()=>null,setItem(){}});
 memory.add('user','look for a private invite');memory.add('assistant','Private sender and time',ask(exact));
 memory.add('user','Is there a quiet place?');
 const payload=agentContext('Is there a quiet place?',{previous:ask(exact),...memory.context(),daily:items,calendar:[{title:'Private sender'}]}).input;
 assert.doesNotMatch(JSON.stringify(payload),/Private sender|private invite|Prairie volunteer walk|Creative coding studio/i);
});
