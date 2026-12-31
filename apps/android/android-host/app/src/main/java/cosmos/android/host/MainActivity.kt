package cosmos.android.host

import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import cosmos.android.host.databinding.ActivityMainBinding

class MainActivity : ComponentActivity() {
    private lateinit var binding: ActivityMainBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        applySafeAreaInsets()
        configureWebView(binding.webview)

        val start = allowedStartUri(BuildConfig.COSMOS_SERVER_URL)
        if (start != null) {
            binding.webview.loadUrl(start.toString())
        } else {
            binding.webview.loadData(
                "<html><body><h1>Invalid server URL</h1><p>Set COSMOS_SERVER_URL to an HTTPS or loopback HTTP origin.</p></body></html>",
                "text/html",
                "utf-8"
            )
        }
    }

    private fun applySafeAreaInsets() {
        val root = binding.root
        val initialLeft = root.paddingLeft
        val initialTop = root.paddingTop
        val initialRight = root.paddingRight
        val initialBottom = root.paddingBottom
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(
                initialLeft + bars.left,
                initialTop + bars.top,
                initialRight + bars.right,
                initialBottom + bars.bottom
            )
            insets
        }
    }

    private fun configureWebView(webView: WebView) {
        val settings = webView.settings
        // JS bridge is disabled by default (no addJavascriptInterface).
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.setSupportMultipleWindows(false)
        settings.mediaPlaybackRequiresUserGesture = true

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return !isAllowedOrigin(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
                return !isAllowedOrigin(Uri.parse(url))
            }
        }
    }

    private fun allowedStartUri(raw: String): Uri? {
        val uri = Uri.parse(raw.trim())
        return if (isAllowedOrigin(uri)) uri else null
    }

    private fun isAllowedOrigin(uri: Uri?): Boolean {
        if (uri == null) return false
        val scheme = (uri.scheme ?: "").lowercase()
        val host = (uri.host ?: "").lowercase()
        return when (scheme) {
            "https" -> host.isNotEmpty()
            "http" -> host == "localhost" || host == "127.0.0.1" || host == "::1"
            else -> false
        }
    }

    override fun onBackPressed() {
        if (this::binding.isInitialized && binding.webview.canGoBack()) {
            binding.webview.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
