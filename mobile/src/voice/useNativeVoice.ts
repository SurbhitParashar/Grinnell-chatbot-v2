import { useEffect, useRef, type RefObject } from 'react';
import { AppState, Linking } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { WebView, WebViewMessageEvent } from 'react-native-webview';
import { createVoiceController, type SpeechModule, type VoiceEvent } from './controller';

export function useNativeVoice(webview: RefObject<WebView | null>) {
  const controller = useRef<ReturnType<typeof createVoiceController> | null>(null);
  useEffect(() => {
    const speech = requireOptionalNativeModule<SpeechModule>('ExpoSpeechRecognition');
    const emit = (event: VoiceEvent) => {
      const payload = JSON.stringify(event).replace(/</g, '\\u003c');
      webview.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('persona-voice', {detail:${payload}})); true;`);
    };
    controller.current = createVoiceController(speech, emit);
    const appState = AppState.addEventListener('change', next => { if (next === 'background') controller.current?.cancel(); });
    return () => { appState.remove(); controller.current?.dispose(); controller.current = null; };
  }, [webview]);

  const onMessage = (event: WebViewMessageEvent) => {
    let message;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (message?.channel !== 'persona-voice') return;
    if (message.action === 'start' && Number.isSafeInteger(message.sessionId)) void controller.current?.start(message.sessionId);
    else if (message.action === 'stop') controller.current?.stop();
    else if (message.action === 'cancel') controller.current?.cancel();
    else if (message.action === 'settings') void Linking.openSettings();
  };
  return { onMessage, cancelVoice: () => controller.current?.cancel() };
}
