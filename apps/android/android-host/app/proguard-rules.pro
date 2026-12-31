# Keep default WebView host behavior; no reflection-based bridges enabled.
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
