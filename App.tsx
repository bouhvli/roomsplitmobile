import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  useColorScheme,
  BackHandler,
  Platform,
} from 'react-native';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const APP_URL = 'https://room-split.vercel.app/';

const LIGHT_BG = '#F5F5F7';
const DARK_BG = '#000000';
const PRIMARY = '#059669';

// Injected into the page to detect theme changes and relay them back to RN
const INJECT_JS = `
(function() {
  function sendTheme() {
    const isDark = document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'theme', isDark }));
  }
  const observer = new MutationObserver(sendTheme);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sendTheme);
  sendTheme();
  true;
})();
`;

export default function App() {
  const systemScheme = useColorScheme();
  const [isDark, setIsDark] = useState(systemScheme === 'dark');
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);

  const bg = isDark ? DARK_BG : LIGHT_BG;

  // Android hardware back button — navigate WebView back instead of exiting
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const onBack = () => {
      if (canGoBackRef.current) {
        webViewRef.current?.goBack();
        return true;
      }
      return false;
    };
    BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => BackHandler.removeEventListener('hardwareBackPress', onBack);
  }, []);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'theme') {
        setIsDark(data.isDark);
      }
    } catch {}
  }, []);

  const handleNavChange = useCallback((nav: WebViewNavigation) => {
    canGoBackRef.current = nav.canGoBack;
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar
        style={isDark ? 'light' : 'dark'}
        backgroundColor={bg}
        translucent={false}
      />
      <SafeAreaView style={[styles.container, { backgroundColor: bg }]} edges={['top']}>
        <WebView
          ref={webViewRef}
          source={{ uri: APP_URL }}
          style={[styles.webview, { backgroundColor: bg }]}
          injectedJavaScript={INJECT_JS}
          onMessage={handleMessage}
          onLoadEnd={() => setLoading(false)}
          onError={() => setLoading(false)}
          onHttpError={() => setLoading(false)}
          onNavigationStateChange={handleNavChange}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
        />
        {loading && (
          <View style={[styles.loader, { backgroundColor: bg }]}>
            <ActivityIndicator size="large" color={PRIMARY} />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
