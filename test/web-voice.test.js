import test from 'node:test';
import assert from 'node:assert/strict';
import {setupVoice} from '../mvp-voice.js';

function harness(t){
 t.mock.timers.enable({apis:['setTimeout']});
 const savedWindow=globalThis.window,savedDocument=globalThis.document;
 const elements=new Map(),sent=[],notices=[];
 const $=selector=>{if(!elements.has(selector)){const e=new EventTarget();Object.assign(e,{value:'',hidden:false,disabled:false,classList:{toggle(){}},setAttribute(){}});elements.set(selector,e);}return elements.get(selector);};
 const win=new EventTarget();win.SpeechRecognition=class{constructor(){win.rec=this;}start(){}stop(){this.onend?.();}abort(){this.onend?.();}};
 globalThis.window=win;globalThis.document=new EventTarget();
 const cancel=setupVoice($,message=>notices.push(message),text=>sent.push(text));
 const click=()=>$('#voice-button').dispatchEvent(new Event('click'));
 const say=text=>win.rec.onresult({results:[[{transcript:text}]]});
 t.after(()=>{cancel();globalThis.window=savedWindow;globalThis.document=savedDocument;});
 return {$,win,click,say,cancel,sent,notices};
}
test('web voice waits for the full phrase, then sends once after four seconds',t=>{
 const h=harness(t);h.click();assert.equal(h.win.rec.continuous,true);
 h.say('block my calendar on seventeenth');t.mock.timers.tick(3000);assert.equal(h.sent.length,0);
 h.say('block my calendar on seventeenth between four pm to five pm for music class');t.mock.timers.tick(3000);assert.equal(h.sent.length,0);
 t.mock.timers.tick(1000);assert.deepEqual(h.sent,['block my calendar on seventeenth between four pm to five pm for music class']);
 t.mock.timers.tick(5000);assert.equal(h.sent.length,1);
});
test('web voice preserves phrases across recognition restarts and can finish manually',t=>{
 const h=harness(t);h.click();h.say('block my calendar on 17th');h.win.rec.onend();t.mock.timers.tick(150);
 h.say('from 4pm to 5pm for music class');h.click();assert.deepEqual(h.sent,['block my calendar on 17th from 4pm to 5pm for music class']);
});
test('voice cancellation and network errors leave a draft without executing it',t=>{
 const h=harness(t);h.click();h.say('block my calendar');h.cancel();t.mock.timers.tick(6000);assert.equal(h.sent.length,0);
 h.$('#message-input').value='';h.click();h.say('book music class tomorrow');h.win.rec.onerror({error:'network'});t.mock.timers.tick(6000);assert.equal(h.sent.length,0);assert.equal(h.$('#message-input').value,'book music class tomorrow');
});
