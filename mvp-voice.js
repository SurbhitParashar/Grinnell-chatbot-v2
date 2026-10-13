export function setupVoice($, toast, submit) {
  let recognition, active=false, finishing=false, failed=false, sent=false;
  let silenceTimer, limitTimer, finishTimer, restartTimer;
  let session=0, draft='', committed='', segment='', heard=false;
  const post=action=>window.ReactNativeWebView?.postMessage(JSON.stringify({channel:'persona-voice',action,sessionId:session}));
  function clearTimers(){[silenceTimer,limitTimer,finishTimer,restartTimer].forEach(clearTimeout);}
  function paint(on){$('#message-input').readOnly=on;$('#voice-button').classList.toggle('listening',on);$('#voice-button').setAttribute('aria-label',on?'Finish voice input':'Start voice input');$('#voice-button').setAttribute('aria-pressed',String(on));$('#voice-button span:last-child').textContent=on?'Finish':'Voice';}
  function update(text){heard=!!text.trim();$('#message-input').value=[draft,text].filter(Boolean).join(' ').slice(0,1000);$('#message-input').dispatchEvent(new Event('input'));}
  function complete(){if(!active)return;const text=$('#message-input').value.trim();active=false;clearTimers();paint(false);$('#voice-status').hidden=!failed;if(heard&&!failed&&!sent){sent=true;submit(text);}else if(!failed)toast('No words caught. Tap the mic to try again.');}
  function cancel(){active=false;session++;clearTimers();recognition?.abort();if(window.PERSONA_NATIVE)post('cancel');paint(false);$('#voice-status').hidden=true;}
  function finish(){if(!active||finishing)return;finishing=true;clearTimeout(silenceTimer);$('#voice-status-text').textContent='Finishing your question...';if(window.PERSONA_NATIVE){post('stop');return;}try{recognition?.stop();}catch{complete();}finishTimer=setTimeout(()=>{if(active){recognition?.abort();complete();}},1800);}
  function pause(){clearTimeout(silenceTimer);silenceTimer=setTimeout(finish,4000);}
  function error(message){failed=true;toast(message);$('#voice-status-text').textContent=message;}
  window.addEventListener('persona-voice',event=>{const d=event.detail;if(!active||d?.sessionId!==session)return;
    if(d.type==='result'&&typeof d.transcript==='string')update(d.transcript);
    if(d.type==='error'){error(d.message||'Voice stopped. Your words remain as a draft.');$('#voice-settings').hidden=!d.settings;}
    if(d.type==='state'&&d.state==='idle')complete();
  });
  $('#voice-button').addEventListener('click',()=>{
    if(active){finish();return;}
    if($('#send-button').disabled){toast('Wait for this answer, then speak your next question.');return;}
    const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(window.PERSONA_NATIVE&&!window.ReactNativeWebView){toast('Open the installed Persona app to use voice.');return;}
    if(!window.PERSONA_NATIVE&&!SpeechRecognition){toast('Voice is not supported in this browser. Try Chrome.');return;}
    session++;const id=session;active=true;finishing=false;failed=false;sent=false;heard=false;committed='';segment='';draft=$('#message-input').value.trim();paint(true);
    $('#voice-status').hidden=false;$('#voice-settings').hidden=true;$('#voice-status-text').textContent='Listening. Speak naturally; sends after a 4-second pause. Tap the mic to finish now.';
    if(window.PERSONA_NATIVE){post('start');return;}
    function startSegment(){if(!active||finishing||id!==session)return;recognition=new SpeechRecognition();const current=recognition;current.lang='en-IN';current.continuous=true;current.interimResults=true;
      current.onresult=e=>{if(!active||id!==session||current!==recognition)return;segment=Array.from(e.results).map(r=>r[0].transcript).join(' ');update([committed,segment].filter(Boolean).join(' '));if(!finishing)pause();};
      current.onspeechstart=()=>{if(active&&!finishing)clearTimeout(silenceTimer);};
      current.onspeechend=()=>{if(active&&!finishing&&heard)pause();};
      current.onerror=e=>{if(!active||id!==session||current!==recognition)return;if(e.error==='no-speech'){if(heard)finish();else{error('No speech detected. Tap the mic to try again.');complete();}return;}if(e.error==='aborted'&&finishing)return;error(e.error==='not-allowed'?'Allow microphone access in your browser settings.':'Voice could not finish. Your words remain in the box; retry or send them manually.');complete();};
      current.onend=()=>{if(!active||id!==session||current!==recognition)return;if(finishing){complete();return;}committed=[committed,segment].filter(Boolean).join(' ');segment='';restartTimer=setTimeout(startSegment,150);};
      try{current.start();}catch{error('Voice could not start. Check microphone access and try again.');complete();}
    }
    limitTimer=setTimeout(finish,120000);silenceTimer=setTimeout(finish,15000);startSegment();
  });
  $('#voice-settings').addEventListener('click',()=>post('settings'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)cancel();});
  return cancel;
}
