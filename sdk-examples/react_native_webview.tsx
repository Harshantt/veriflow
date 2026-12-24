// React Native WebView host for VeriFlow.
// This is a WebView wrapper, not a native React Native SDK.
//
// npm install react-native-webview
//
// Android: INTERNET and CAMERA permissions.
// iOS: NSCameraUsageDescription in Info.plist.

import React, { useRef } from 'react'
import { SafeAreaView, StyleSheet } from 'react-native'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'

const VERIFLOW_URL =
  'https://veriflow.apps.grok.bot/?embed=true&flow=kyc&theme=indigo&lang=en'

export function VeriflowWebView() {
  const webRef = useRef<WebView>(null)

  function onMessage(event: WebViewMessageEvent) {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as { source?: string; type?: string }
      if (payload.source === 'veriflow') {
        console.log('veriflow event', payload.type)
      }
    } catch {
      // Ignore messages that are not VeriFlow events.
    }
  }

  return (
    <SafeAreaView style={styles.shell}>
      <WebView
        ref={webRef}
        source={{ uri: VERIFLOW_URL }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        originWhitelist={['https://veriflow.apps.grok.bot']}
        injectedJavaScript={`
          window.addEventListener('message', function (event) {
            if (event.data && event.data.source === 'veriflow') {
              window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
            }
          });
          true;
        `}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: '#e8edf8' },
})
