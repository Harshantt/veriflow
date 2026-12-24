// Flutter WebView host for VeriFlow.
// This is a WebView wrapper, not a native Flutter SDK.
//
// pubspec.yaml:
//   webview_flutter: ^4.10.0
//
// Android: INTERNET permission, and camera permission if the page should open the camera.
// iOS: NSCameraUsageDescription in Info.plist.

import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

const veriflowUrl =
    'https://veriflow.apps.grok.bot/?embed=true&flow=kyc&theme=indigo&lang=en';

class VeriflowWebViewPage extends StatefulWidget {
  const VeriflowWebViewPage({super.key});

  @override
  State<VeriflowWebViewPage> createState() => _VeriflowWebViewPageState();
}

class _VeriflowWebViewPageState extends State<VeriflowWebViewPage> {
  late final WebViewController controller;

  @override
  void initState() {
    super.initState();
    controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..addJavaScriptChannel(
        'veriflow',
        onMessageReceived: (message) {
          debugPrint('veriflow event: ${message.message}');
        },
      )
      ..loadRequest(Uri.parse(veriflowUrl));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('VeriFlow')),
      body: WebViewWidget(controller: controller),
    );
  }
}
