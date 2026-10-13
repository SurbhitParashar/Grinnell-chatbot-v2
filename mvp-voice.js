export function setupVoice($, toast) {
let recognition;
let listening = false;
let nativeVoiceSession = 0;
let nativeVoiceActive = false;
let voiceDraft = '';
let voiceHasResult = false;
let voiceHadError = false;
function postVoice(action) { window.ReactNativeWebView?.postMessage(JSON.stringify({ channel: 'persona-voice', action, sessionId: nativeVoiceSession })); }
function cancelVoiceInput() {
  recognition?.abort();
  if (window.PERSONA_NATIVE) postVoice('cancel');
  nativeVoiceSession++; nativeVoiceActive = false; listening = false;
  $('#message-input').readOnly = false;
  $('#voice-button').classList.remove('listening');
  $('#voice-button').setAttribute('aria-label', 'Start voice input');
  $('#voice-button').setAttribute('aria-pressed', 'false');
  $('#voice-button span:last-child').textContent = 'Voice';
  $('#voice-status').hidden = true;
}
window.addEventListener('persona-voice', event => {
  const detail = event.detail;
  if (!detail || detail.sessionId !== nativeVoiceSession) return;
  if (detail.type === 'result' && typeof detail.transcript === 'string') {
    voiceHasResult = true;
    $('#message-input').value = [voiceDraft, detail.transcript].filter(Boolean).join(' ').slice(0, 1000);
    $('#message-input').dispatchEvent(new Event('input'));
  }
  if (detail.type === 'error') {
    voiceHadError = true; $('#voice-status').hidden = false;
    $('#voice-status-text').textContent = detail.message || 'Voice stopped. Please try again.';
    $('#voice-settings').hidden = !detail.settings;
  }
  if (detail.type === 'state') {
    const active = detail.state !== 'idle';
    nativeVoiceActive = active; listening = active;
    $('#message-input').readOnly = active;
    $('#voice-button').classList.toggle('listening', active);
    $('#voice-button').setAttribute('aria-label', active ? 'Stop voice input' : 'Start voice input');
    $('#voice-button').setAttribute('aria-pressed', String(active));
    $('#voice-button span:last-child').textContent = active ? 'Stop' : 'Voice';
    $('#voice-status').hidden = false;
    if (active) {
      $('#voice-status-text').textContent = detail.state === 'requesting' ? 'Getting the microphone ready…' : detail.state === 'stopping' ? 'Finishing your question…' : 'Listening… Tap the mic to stop. Your phone’s speech service may use the internet.';
    } else if (!voiceHadError) {
      $('#voice-status-text').textContent = voiceHasResult ? 'Review your words, then tap Send.' : 'No words caught. Tap the mic to try again.';
    }
  }
});

$('#voice-button').addEventListener('click', () => {
  if (window.PERSONA_NATIVE) {
    if (!window.ReactNativeWebView) { toast('Open the installed Persona app to use native voice input.'); return; }
    if (nativeVoiceActive) { postVoice('stop'); return; }
    nativeVoiceSession++; nativeVoiceActive = true; voiceHasResult = false; voiceHadError = false;
    voiceDraft = $('#message-input').value.trim(); $('#voice-settings').hidden = true;
    $('#message-input').blur(); postVoice('start'); return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { toast('Voice input isn’t supported in this browser. Try Chrome, or type your question below.'); return; }
  if (listening) { recognition.stop(); return; }
  recognition = new SpeechRecognition(); recognition.lang = 'en-IN'; recognition.interimResults = true;
  recognition.onstart = () => { listening = true; $('#voice-button').classList.add('listening'); $('#voice-button').setAttribute('aria-label', 'Stop voice input'); $('#voice-button span:last-child').textContent = 'Listening'; };
  recognition.onresult = event => { $('#message-input').value = Array.from(event.results).map(r => r[0].transcript).join(' ').slice(0, 1000); };
  recognition.onerror = event => toast(event.error === 'not-allowed' ? 'Microphone access wasn’t allowed. Enable it in your browser settings, or type your question.' : 'Couldn’t catch that. Try voice again, or type your question.');
  recognition.onend = () => { listening = false; $('#voice-button').classList.remove('listening'); $('#voice-button').setAttribute('aria-label', 'Start voice input'); $('#voice-button span:last-child').textContent = 'Voice'; $('#message-input').focus(); };
  try { recognition.start(); } catch { toast('Voice input is unavailable right now. Please type your question.'); }
});
$('#voice-settings').addEventListener('click', () => postVoice('settings'));
document.addEventListener('visibilitychange', () => { if (document.hidden && listening) cancelVoiceInput(); });

return cancelVoiceInput;
}
