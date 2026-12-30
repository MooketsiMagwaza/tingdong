package dev.tingdong

import android.Manifest.permission.RECORD_AUDIO
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.speech.tts.TextToSpeech
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.security.SecureRandom
import java.util.Locale

/**
 * The course: the web app from `course/`, served out of the app's own files. Nothing in it comes over the network
 * except what says so, like the news and the videos, and those open their own pages.
 */
@SuppressLint("SetJavaScriptEnabled")
class Course(private val activity: Activity, private val askMicrophone: () -> Unit, private val pickCopy: () -> Unit, private val captions: () -> Unit) {
    /** Frames from other sites can call the bridge too. Only the course's own page is told this word, and nothing answers without it. */
    private val word = ByteArray(16).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) }
    private var waiting: PermissionRequest? = null
    private var copy: ValueCallback<Array<Uri>>? = null
    private var voice: TextToSpeech? = null

    val view = WebView(activity).apply {
        // Without a height of its own a WebView is as tall as its page, and "the height of the screen" means nothing in it.
        layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        setBackgroundColor(Color.rgb(245, 238, 226))
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        // The course has sizes of its own that follow the phone's text size, up to where its pages still fit.
        settings.textZoom = (100 * activity.resources.configuration.fontScale).toInt().coerceIn(100, 160)
        addJavascriptInterface(Bridge(), "tingdongApp")
        webViewClient = object : WebViewClient() {
            override fun onPageFinished(v: WebView, url: String) { v.evaluateJavascript(edges, null); ready = true; wanted?.let { open(it) } }
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = if (r.url.host == HOST) serve(r.url) else null
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (r.url.host == HOST || !r.isForMainFrame) return false
                if (r.url.scheme == "https") runCatching { activity.startActivity(Intent(Intent.ACTION_VIEW, r.url)) }
                return true
            }
        }
        webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(r: PermissionRequest) {
                if (r.origin.host != HOST || PermissionRequest.RESOURCE_AUDIO_CAPTURE !in r.resources) return r.deny()
                waiting?.deny(); waiting = r
                if (activity.checkSelfPermission(RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) microphone(true) else askMicrophone()
            }
            override fun onShowFileChooser(v: WebView, done: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                copy?.onReceiveValue(null); copy = done
                // The page waits for an answer for good, so it gets one even when the phone has no file picker.
                runCatching(pickCopy).onFailure { copied(null) }
                return true
            }
        }
        loadUrl("https://$HOST/index.html")
    }

    /** The answer to a recording the course asked for. */
    fun microphone(yes: Boolean) { val r = waiting ?: return; waiting = null; if (yes) r.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else r.deny() }
    /** The saved copy of the progress that was chosen, or nothing. */
    fun copied(file: Uri?) { val c = copy ?: return; copy = null; c.onReceiveValue(if (file == null) null else arrayOf(file)) }
    /** True when the course had something open to close. */
    fun back(leave: () -> Unit) = view.evaluateJavascript("!!(window.goBack&&window.goBack())") { if (it != "true") leave() }
    /** The course draws under Android's bars and leaves the room itself. */
    fun room(top: Int, bottom: Int) { edges = "document.documentElement.style.setProperty('--top','${top}px');document.documentElement.style.setProperty('--safe','${bottom}px')"; view.evaluateJavascript(edges, null) }
    private var edges = ""
    private var ready = false; private var wanted: String? = null
    /** Shows a word and says it, for the word of the day. Before the page is there it waits. */
    fun open(zh: String) { if (!ready) { wanted = zh; return }; wanted = null; view.evaluateJavascript("window.openWord&&window.openWord(${JSONObject.quote(zh)})", null) }
    /** Has it look for words that were saved in the meantime. */
    fun look() = view.evaluateJavascript("window.dispatchEvent(new Event('focus'))", null)
    fun close() { waiting?.deny(); copied(null); voice?.shutdown(); view.destroy() }

    private fun serve(url: Uri): WebResourceResponse {
        val path = url.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
        val body = runCatching { activity.assets.open("$FOLDER/$path") }.getOrNull() ?: return WebResourceResponse("text/plain", "utf-8", 404, "Not here", emptyMap(), ByteArrayInputStream(ByteArray(0)))
        if (path != "index.html") return WebResourceResponse(TYPES[path.substringAfterLast('.')] ?: "application/octet-stream", null, body)
        val page = body.bufferedReader().use { it.readText() }.replaceFirst("<head>", "<head><script>window.tingdongWord='$word'</script>")
        return WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(page.toByteArray()))
    }

    /** Called from the page, on a thread of the WebView. */
    private inner class Bridge {
        @JavascriptInterface fun saved(w: String): String = if (w != word) "[]" else File(activity.filesDir, "saved.json").takeIf { it.exists() }?.readText() ?: "[]"
        @JavascriptInterface fun captions(w: String) { if (w == word) activity.runOnUiThread(captions) }
        /** Whether the word of the day is on the home screen, and asking for it to be put there. */
        @JavascriptInterface fun placed(w: String): Boolean = w != word || Daily.placed(activity)
        @JavascriptInterface fun place(w: String) { if (w == word) activity.runOnUiThread { Daily.place(activity) } }
        @JavascriptInterface fun say(w: String, text: String) { if (w == word) activity.runOnUiThread { speak(text.take(200)) } }
        @JavascriptInterface fun share(w: String, name: String, text: String) { if (w == word) activity.runOnUiThread { send(name, text) } }
    }
    private fun speak(text: String) {
        val v = voice
        if (v != null) { v.speak(text, TextToSpeech.QUEUE_FLUSH, null, "word"); return }
        voice = TextToSpeech(activity) { if (it == TextToSpeech.SUCCESS) voice?.run { language = Locale.CHINA; setSpeechRate(.9f); speak(text, TextToSpeech.QUEUE_FLUSH, null, "word") } }
    }
    private fun send(name: String, text: String) {
        val file = File(activity.cacheDir, "share").apply { mkdirs() }.resolve(name.filter { it.isLetterOrDigit() || it in "-." }.take(60)); file.writeText(text)
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.files", file)
        activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("application/json").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Keep a copy of your progress"))
    }

    companion object {
        /** Reserved by Google for pages inside an app, so it can never be a real site. */
        const val HOST = "appassets.androidplatform.net"
        const val FOLDER = "course"
        private val TYPES = mapOf("js" to "text/javascript", "css" to "text/css", "json" to "application/json", "svg" to "image/svg+xml", "webp" to "image/webp", "png" to "image/png", "jpg" to "image/jpeg", "mp3" to "audio/mpeg", "woff2" to "font/woff2", "html" to "text/html")
        /** A build without the course still has the captions. */
        fun isIn(c: android.content.Context) = runCatching { c.assets.open("$FOLDER/index.html").close() }.isSuccess
    }
}
