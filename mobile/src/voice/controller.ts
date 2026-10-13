import type { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

export type SpeechModule = Pick<typeof ExpoSpeechRecognitionModule, 'addListener' | 'start' | 'stop' | 'abort' | 'isRecognitionAvailable' | 'requestPermissionsAsync'>;
export type VoiceEvent = { sessionId: number; type: 'state' | 'result' | 'error'; state?: 'idle' | 'requesting' | 'listening' | 'stopping'; transcript?: string; message?: string; settings?: boolean };

export function createVoiceController(speech: SpeechModule | null, emit: (event: VoiceEvent) => void) {
  let phase: 'idle' | 'requesting' | 'listening' | 'stopping' = 'idle';
  let sessionId = 0;
  let request = 0;
  let disposed = false;
  let silence: ReturnType<typeof setTimeout> | undefined;
  let transcriptParts: string[] = [];
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const clear = () => { if (timeout) clearTimeout(timeout); if (silence) clearTimeout(silence); timeout = undefined; silence = undefined; };
  const state = (next: typeof phase) => { phase = next; if (!disposed) emit({ type: 'state', state: next, sessionId }); };
  const fail = (message: string, settings = false) => { clear(); if (!disposed) emit({ type: 'error', message, settings, sessionId }); state('idle'); };
  const listeners = speech ? [
    speech.addListener('start', () => {
      if (disposed || phase === 'idle') { speech.abort(); return; }
      clear(); state('listening'); timeout = setTimeout(() => stop(), 120000);
    }),
    speech.addListener('result', event => {
      if (phase !== 'listening' && phase !== 'stopping') return;
      const transcript = event.results[0]?.transcript;
      if (transcript && !disposed) {
        const full = [...transcriptParts, transcript].join(' ');
        if (event.isFinal) transcriptParts.push(transcript);
        emit({ type: 'result', transcript: full.slice(0, 1000), sessionId });
        if (silence) clearTimeout(silence);
        if (phase === 'listening') silence = setTimeout(() => stop(), 4000);
      }
    }),
    speech.addListener('nomatch', () => { if (phase !== 'idle') fail('No words caught. Tap the mic and try again.'); }),
    speech.addListener('end', () => { clear(); state('idle'); }),
    speech.addListener('error', event => {
      if (disposed || phase === 'idle') return;
      const messages: Record<string, string> = {
        'not-allowed': 'Microphone access is off. Enable it in app settings to use voice.',
        'service-not-allowed': 'Speech recognition is disabled on this phone. Check the default speech service in Android settings.',
        'no-speech': 'No speech detected. Tap the mic and try again.',
        'network': 'Speech recognition could not connect. Check your internet and try again.',
        'audio-capture': 'The microphone is busy or unavailable. Close other recording apps and try again.',
        'language-not-supported': 'English (India) is not supported by your speech service. Enable or download that language in Android settings.',
        'language-unavailable': 'The speech language is unavailable. Enable English (India) in your speech service.',
        'busy': 'The speech service is busy. Wait a moment and try again.',
      };
      if (event.error === 'aborted') { clear(); state('idle'); return; }
      fail(messages[event.error] || 'Voice input stopped. Try again, or type your question.', event.error === 'not-allowed');
    }),
  ] : [];

  async function start(id: number) {
    if (disposed || phase !== 'idle') return;
    transcriptParts = []; sessionId = id; const current = ++request; state('requesting');
    if (!speech) { fail('In-app voice needs the installed Persona APK. Expo Go does not include its speech module.'); return; }
    try {
      if (!speech.isRecognitionAvailable()) { fail('No speech service was found. Install or enable your phone’s speech-recognition service, then try again.'); return; }
      const permission = await speech.requestPermissionsAsync();
      if (disposed || current !== request) return;
      if (!permission.granted) { fail('Allow microphone access to speak your question. You can enable it in app settings.', !permission.canAskAgain); return; }
      timeout = setTimeout(() => { speech.abort(); fail('Voice took too long to start. Please try again.'); }, 10000);
      speech.start({ lang: 'en-IN', interimResults: true, continuous: true, maxAlternatives: 1, recordingOptions: { persist: false } });
    } catch { if (!disposed && current === request) fail('Couldn’t start voice input. Check microphone access and your phone’s speech service.'); }
  }
  function stop() {
    if (phase === 'requesting') { cancel(); return; }
    if (!speech || phase !== 'listening') return;
    clear(); state('stopping');
    timeout = setTimeout(() => { speech.abort(); state('idle'); }, 4000);
    try { speech.stop(); } catch { cancel(); }
  }
  function cancel() {
    ++request; clear(); const wasActive = phase !== 'idle'; state('idle');
    if (wasActive) { try { speech?.abort(); } catch { /* Already stopped. */ } }
  }
  return {
    start, stop, cancel,
    dispose() { cancel(); disposed = true; listeners.forEach(listener => listener.remove()); },
  };
}
