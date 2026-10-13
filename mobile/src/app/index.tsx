import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, Pressable, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import campusHtml from '../../generated/campus-html';
import { useNativeVoice } from '../voice/useNativeVoice';

export default function CampusScreen() {
  const webview = useRef<WebView>(null);
  const [failed, setFailed] = useState(false);
  const { onMessage, cancelVoice } = useNativeVoice(webview);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {failed ? (
        <View style={styles.feedback}>
          <Text style={styles.title}>Let’s try that again.</Text>
          <Text style={styles.description}>The campus preview couldn’t load.</Text>
          <Pressable style={styles.retry} onPress={() => setFailed(false)} accessibilityRole="button">
            <Text style={styles.retryText}>Reload Persona</Text>
          </Pressable>
        </View>
      ) : (
        <WebView
          ref={webview}
          style={styles.container}
          originWhitelist={['*']}
          source={{ html: campusHtml }}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          bounces={false}
          keyboardDisplayRequiresUserAction={false}
          automaticallyAdjustContentInsets={false}
          startInLoadingState
          onMessage={event => {
            try {
              const message = JSON.parse(event.nativeEvent.data);
              if (message.channel === 'persona-link') {
                const url = new URL(message.url);
                if (url.protocol === 'https:' && (url.hostname === 'grinnell.edu' || url.hostname.endsWith('.grinnell.edu') || ['map.concept3d.com', 'calendar.google.com'].includes(url.hostname))) void Linking.openURL(url.href).catch(() => {});
                return;
              }
            } catch { /* Voice bridge validates its own messages. */ }
            onMessage(event);
          }}
          onLoadStart={cancelVoice}
          onError={() => { cancelVoice(); setFailed(true); }}
          onContentProcessDidTerminate={() => webview.current?.reload()}
          onShouldStartLoadWithRequest={({ url, isTopFrame }) => {
            if (url === 'about:blank' || url.startsWith('about:blank#') || url.startsWith('data:text/html')) return true;
            // The official interactive map loads inside an iframe; keep the
            // top-level application in the bundled page.
            if (isTopFrame === false && url.startsWith('https://')) return true;
            return false;
          }}
          renderLoading={() => <View style={styles.loading}><ActivityIndicator color="#edb299" /><Text style={styles.description}>Finding your campus space…</Text></View>}
        />
      )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#141414' },
  feedback: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 18 },
  loading: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#141414', justifyContent: 'center', alignItems: 'center', gap: 16 },
  title: { color: '#eeede9', fontSize: 24 },
  description: { color: '#a4ac99', fontSize: 14, textAlign: 'center' },
  retry: { backgroundColor: '#edb299', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 10 },
  retryText: { color: '#30251f', fontWeight: '600' },
});
