import 'dart:async';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

/// The store this app opens. Change it with: flutter build apk --dart-define=STORE_URL=https://your-store.example
const String storeUrl = String.fromEnvironment('STORE_URL', defaultValue: 'https://dtek-ecommerce.onrender.com');
const Color gold = Color(0xFFD4A03A);
const Color ink = Color(0xFF0B0B0B);
const String agent = 'LuxuryStoreApp/1.0';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp, DeviceOrientation.portraitDown]);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: ink,
    statusBarIconBrightness: Brightness.light,
    systemNavigationBarColor: ink,
    systemNavigationBarIconBrightness: Brightness.light,
  ));
  runApp(const StoreApp());
}

class StoreApp extends StatelessWidget {
  const StoreApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LuxuryStore',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(useMaterial3: true, colorScheme: ColorScheme.fromSeed(seedColor: gold, brightness: Brightness.dark), scaffoldBackgroundColor: ink),
      home: const StoreShell(),
    );
  }
}

/// The store inside a native app: a splash while it opens, a thin gold progress bar, an offline screen with Retry,
/// the Android back button that goes back in the store, links to phone / mail / UPI / other sites opened outside, and photo upload for the admin.
class StoreShell extends StatefulWidget {
  const StoreShell({super.key});

  @override
  State<StoreShell> createState() => _StoreShellState();
}

class _StoreShellState extends State<StoreShell> {
  late final WebViewController _web;
  int _progress = 0;
  bool _failed = false;
  bool _splash = true;
  DateTime _opened = DateTime.now();
  DateTime? _lastBack;

  @override
  void initState() {
    super.initState();
    final host = Uri.parse(storeUrl).host;
    _web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(ink)
      ..setUserAgent('Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36 $agent')
      ..setNavigationDelegate(NavigationDelegate(
        onNavigationRequest: (request) {
          final uri = Uri.tryParse(request.url);
          if (uri == null) return NavigationDecision.prevent;
          final scheme = uri.scheme;
          if (scheme == 'about' || scheme == 'data' || scheme == 'blob') return NavigationDecision.navigate;
          if (scheme != 'http' && scheme != 'https') {                    // tel:, mailto:, upi:, whatsapp:, intent: ... are handled by other apps
            unawaited(_external(uri));
            return NavigationDecision.prevent;
          }
          final h = uri.host;
          final inside = h == host || h.endsWith('.$host') || h.endsWith('razorpay.com');
          if (inside || !request.isMainFrame) return NavigationDecision.navigate;
          unawaited(_external(uri));                                         // a courier tracking page, a social link ...
          return NavigationDecision.prevent;
        },
        onPageStarted: (_) => setState(() { _failed = false; }),
        onProgress: (p) => setState(() => _progress = p),
        onPageFinished: (_) async {
          final wait = const Duration(milliseconds: 1400) - DateTime.now().difference(_opened);
          if (wait > Duration.zero) await Future<void>.delayed(wait);        // let the splash be seen, not flash
          if (mounted) setState(() => _splash = false);
        },
        onWebResourceError: (e) {
          if (e.isForMainFrame ?? false) setState(() { _failed = true; _splash = false; });
        },
      ))
      ..loadRequest(Uri.parse(storeUrl));
    final platform = _web.platform;
    if (platform is AndroidWebViewController) {
      platform.setOnShowFileSelector(_pickFiles);                             // the admin can add product photos from the phone
    }
  }

  Future<List<String>> _pickFiles(FileSelectorParams params) async {
    final multiple = params.mode == FileSelectorMode.openMultiple;
    final images = params.acceptTypes.isEmpty || params.acceptTypes.every((t) => t.startsWith('image'));
    final result = await FilePicker.platform.pickFiles(type: images ? FileType.image : FileType.any, allowMultiple: multiple);
    if (result == null) return <String>[];
    return result.files.where((f) => f.path != null).map((f) => Uri.file(f.path!).toString()).toList();
  }

  Future<void> _external(Uri uri) async {
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No app found to open this link.')));
    }
  }

  void _retry() {
    setState(() { _failed = false; _splash = true; _progress = 0; _opened = DateTime.now(); });
    _web.loadRequest(Uri.parse(storeUrl));
  }

  Future<void> _back() async {
    if (await _web.canGoBack()) {
      await _web.goBack();
      return;
    }
    final now = DateTime.now();
    if (_lastBack == null || now.difference(_lastBack!) > const Duration(seconds: 2)) {
      _lastBack = now;
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(duration: Duration(seconds: 2), content: Text('Press back again to exit')));
      return;
    }
    await SystemNavigator.pop();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) { if (!didPop) _back(); },
      child: Scaffold(
        backgroundColor: ink,
        body: SafeArea(
          bottom: false,
          child: Stack(children: [
            Positioned.fill(child: WebViewWidget(controller: _web)),
            if (_progress < 100 && !_splash && !_failed) const Positioned(top: 0, left: 0, right: 0, child: SizedBox(height: 3, child: LinearProgressIndicator(color: gold, backgroundColor: Colors.transparent))),
            if (_failed) _Offline(onRetry: _retry),
            if (_splash && !_failed) const _Splash(),
          ]),
        ),
      ),
    );
  }
}

class _Splash extends StatelessWidget {
  const _Splash();

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: Container(
        color: ink,
        alignment: Alignment.center,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          ClipRRect(borderRadius: BorderRadius.circular(28), child: Image.asset('assets/icon.png', width: 104, height: 104)),
          const SizedBox(height: 22),
          const Text('LuxuryStore', style: TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700, letterSpacing: 0.5)),
          const SizedBox(height: 6),
          const Text('Premium products. Exceptional quality.', style: TextStyle(color: gold, fontSize: 13, letterSpacing: 0.4)),
          const SizedBox(height: 34),
          const SizedBox(width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 2.5, color: gold)),
        ]),
      ),
    );
  }
}

class _Offline extends StatelessWidget {
  const _Offline({required this.onRetry});
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: Container(
        color: ink,
        padding: const EdgeInsets.all(32),
        alignment: Alignment.center,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(width: 72, height: 72, decoration: BoxDecoration(color: Colors.white10, borderRadius: BorderRadius.circular(22)), child: const Icon(Icons.wifi_off_rounded, color: gold, size: 36)),
          const SizedBox(height: 20),
          const Text('You are offline', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          const Text('Check your internet connection and try again. Your cart is saved on this phone.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70, height: 1.4)),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: onRetry,
            style: FilledButton.styleFrom(backgroundColor: gold, foregroundColor: ink, minimumSize: const Size(160, 48), textStyle: const TextStyle(fontWeight: FontWeight.w700)),
            child: const Text('Try again'),
          ),
        ]),
      ),
    );
  }
}
