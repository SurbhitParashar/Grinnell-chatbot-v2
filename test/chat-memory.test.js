import test from 'node:test';
import assert from 'node:assert/strict';
import {createChatMemory,agentContext,askPersona} from '../agent-chat.js';
import {validPersonaInput} from '../backend/persona-api.js';
import {dailySeed} from '../daily-dos.js';
import {inboxEventAnswer} from '../inbox-events.js';

function tab(quota=Infinity){
 const values=new Map();
 return {getItem:k=>values.get(k),setItem(k,v){if(v.length>quota)throw Error('Quota exceeded');values.set(k,v);},removeItem:k=>values.delete(k)};
}
function exchange(session,q,body,extra={}){
 session.add('user',q);session.add('assistant',body,{title:'Persona answer',sections:[{body}],...extra});
}
function detour(session,n){
 for(let i=0;i<n;i++)exchange(session,'Campus question number '+i,'Discussion '+i);
}
test('old user and assistant details survive topic changes and reload within the provider budget',()=>{
 const storage=tab(),s=createChatMemory(storage);
 exchange(s,'My preferred budget is $12.','Understood.');
 exchange(s,'Help me pick a name for the stargazing project','You could call it Blue Lantern.');
 detour(s,105);
 exchange(s,'Actually my budget is $18 now.','Got it.');
 detour(s,9);
 const restored=createChatMemory(storage),q='For the stargazing project, what did you call it, and what is my budget now?';
 restored.add('user',q);
 const c=restored.context(q);
 assert.match(c.memory,/Blue Lantern/);assert.match(c.memory,/\$18/);
 assert.ok(c.memory.indexOf('$12')<c.memory.indexOf('$18'));
 assert.ok(c.history.length<=10 && c.memory.length<=3000);assert.ok(validPersonaInput(agentContext(q,c).input));
 assert.equal(restored.recall('What was my first message?').sections[0].heading,'My preferred budget is $12.');
 assert.ok(JSON.stringify(restored.recall('What did you suggest about stargazing?')).includes('Blue Lantern'));
 restored.clear();assert.equal(createChatMemory(storage).turns.length,0);
});
test('legacy private cards, private recall and disabled profile history stay local',()=>{
 const storage=tab();storage.setItem('persona-chat-session',JSON.stringify([
 {role:'user',content:'secret old sender'},{role:'assistant',content:'secret local note',answer:{badge:"Daily Do\'s",title:'Private message',sections:[]}}
 ]));
 const s=createChatMemory(storage);
 exchange(s,'Can you tailor your guidance?','private profile detail',{profileContext:true});
 detour(s,40);s.add('user','What do you remember about the secret sender and private profile detail?');
 assert.doesNotMatch(JSON.stringify(s.context()),/secret|private profile detail/);
 assert.match(s.context(undefined,true).memory,/private profile detail/);
 s.add('assistant','secret local note',s.recall('What was my first message?'));
 s.add('user','What else?');assert.doesNotMatch(JSON.stringify(s.context()),/secret|private profile detail/);
});
test('a meal question retrieves an early dietary preference after newer unrelated preferences',()=>{
 const s=createChatMemory(tab());
 exchange(s,'Hello','Welcome');
 exchange(s,'I am vegetarian.','Thanks for sharing.');
 for(let i=0;i<12;i++)exchange(s,'My new project is number '+i,'Project noted.');
 detour(s,45);s.add('user','Where can I grab a bite?');
 assert.match(s.context().memory,/I am vegetarian/);
});
test('trimming preserves the opening exchange and storage pressure falls back to searchable excerpts',()=>{
 const s=createChatMemory(tab());exchange(s,'opening message','first reply');detour(s,320);
 assert.ok(s.turns.length<=600);assert.equal(s.turns[0].content,'opening message');
 assert.equal(s.turns.at(-1).content,'Discussion 319');
 const small=tab(18000),pressured=createChatMemory(small);
 for(let i=0;i<100;i++)exchange(pressured,'Entry '+i,'Returned answer '+i,{unneededData:'x'.repeat(500)});
 const restored=createChatMemory(small);
 assert.equal(restored.turns[0].content,'Entry 0');assert.equal(restored.turns.at(-1).content,'Returned answer 99');
 restored.clear();assert.equal(small.getItem('persona-chat-session'),undefined);
});
test('campus guidance can refer to the budget the student set earlier',async t=>{
 const q='For financial aid, what was my earlier budget?';
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({answer:{title:'Your budget',body:'You set $47.'}})));
 assert.ok(agentContext(q).chosen.length);
 const r=await askPersona(q,{memory:'Student: My budget is $47.'});
 assert.equal(r.sections[0].body,'You set $47.');
});
test('an explicitly recalled invitation uses current inbox data after unrelated turns',()=>{
 const items=dailySeed('2026-11-22').items,input={day:'2026-11-22',items};
 const invite=inboxEventAnswer('Any music invites in my email?',input),s=createChatMemory(tab());
 exchange(s,'Any music invites in my email?','',invite);detour(s,40);
 const fresh=items.map(i=>i.sender==='Music club'?{...i,invitation:{...i.invitation,location:'Updated rehearsal room'}}:i);
 const q='Back to the music invitation from earlier';
 const answer=inboxEventAnswer(q,{...input,items:fresh,turns:s.turns});
 assert.match(JSON.stringify(answer.sections),/Updated rehearsal room/);assert.equal(answer.requestedBooking,false);
 const book=question=>inboxEventAnswer(question,{...input,items:fresh,turns:s.turns});
 assert.equal(book('Book the music invitation from earlier').requestedBooking,true);
 assert.equal(book('Book the music invitation from earlier only if someone else comes').requestedBooking,false);
 assert.doesNotMatch(JSON.stringify(s.context(q)),/Music club|Evening music jam/i);
});
