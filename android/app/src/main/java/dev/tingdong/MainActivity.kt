package dev.tingdong

import android.Manifest.permission.POST_NOTIFICATIONS
import android.Manifest.permission.RECORD_AUDIO
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.activity.result.contract.ActivityResultContracts.OpenDocument
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat

class MainActivity : ComponentActivity() {
    private var canFloat by mutableStateOf(false); private var canHear by mutableStateOf(false)
    private val ask = registerForActivityResult(RequestMultiplePermissions()) { check(); if (canHear) begin() else Live.problem = "Tingdong needs the audio permission to hear videos. You can allow it in Settings." }
    private val float = registerForActivityResult(StartActivityForResult()) { check(); if (canFloat) begin() }
    private val share = registerForActivityResult(StartActivityForResult()) { r ->
        val d = r.data ?: return@registerForActivityResult
        startForegroundService(Intent(this, ListenService::class.java).putExtra("code", r.resultCode).putExtra("data", d))
    }
    /** The screen is always cream, also at night, so Android's own icons must always be dark. */
    private val paper = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
    override fun onCreate(b: Bundle?) { super.onCreate(b); enableEdgeToEdge(paper, paper); Live.load(this); Model.check(this)
        if (Course.isIn(this)) { course = Course(this, { microphone.launch(RECORD_AUDIO) }, { pick.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) }) { onCourse = false }; onCourse = !wantsCaptions(intent) }
        setContent {
            val c = course
            if (c != null && onCourse) { Lessons(c); BackHandler { c.back { moveTaskToBack(true) } } } else { Home(); Buttons(); if (c != null) BackHandler { toCourse() } }
        }
    }
    private var course: Course? = null; private var onCourse by mutableStateOf(false)
    private val microphone = registerForActivityResult(RequestPermission()) { yes -> check(); course?.microphone(yes) }
    private val pick = registerForActivityResult(OpenDocument()) { course?.copied(it) }
    private fun toCourse() { onCourse = true; course?.look() }
    /** The notification of the captions leads back to the captions. */
    private fun wantsCaptions(i: Intent?) = i?.getBooleanExtra("captions", false) == true
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (wantsCaptions(i)) onCourse = false }
    override fun onDestroy() { course?.close(); super.onDestroy() }

    @Composable private fun Lessons(c: Course) {
        val d = LocalDensity.current; val bars = WindowInsets.systemBars; val top = bars.getTop(d) / d.density; val bottom = bars.getBottom(d) / d.density
        LaunchedEffect(top, bottom) { c.room(top.toInt(), bottom.toInt()) }
        SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = false }
        // With the keyboard open the page gets shorter. The keyboard covers the bar at the bottom, so its room is given back.
        val keys = (WindowInsets.ime.getBottom(d) / d.density - bottom).coerceAtLeast(0f)
        AndroidView({ (c.view.parent as? ViewGroup)?.removeView(c.view); c.view }, Modifier.fillMaxSize().background(Paper).padding(bottom = keys.dp))
    }
    /** Some phones draw white navigation buttons whatever an app asks for, so they get a dark strip. Gestures have no buttons and get none. */
    @Composable private fun Buttons() {
        val there = WindowInsets.tappableElement.getBottom(LocalDensity.current) > 0
        SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = !there }
        if (there) Box(Modifier.fillMaxSize(), Alignment.BottomCenter) { Box(Modifier.fillMaxWidth().windowInsetsBottomHeight(WindowInsets.tappableElement).background(Ink)) }
    }
    override fun onResume() { super.onResume(); check(); course?.look() }
    private fun check() { canFloat = Settings.canDrawOverlays(this); canHear = checkSelfPermission(RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED }

    private fun begin() {
        Live.problem = null
        if (!canHear) return ask.launch(if (Build.VERSION.SDK_INT >= 33) arrayOf(RECORD_AUDIO, POST_NOTIFICATIONS) else arrayOf(RECORD_AUDIO))
        if (!canFloat) return float.launch(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        val m = getSystemService(MediaProjectionManager::class.java)
        share.launch(if (Build.VERSION.SDK_INT >= 34) m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay()) else m.createScreenCaptureIntent())
    }
    private fun open(pkg: String) { packageManager.getLaunchIntentForPackage(pkg)?.let(::startActivity) }

    @Composable private fun Big(label: String, color: Color, text: Color, modifier: Modifier = Modifier, act: () -> Unit) =
        Box(modifier.fillMaxWidth().heightIn(min = 58.dp).clip(RoundedCornerShape(4.dp, 7.dp, 5.dp, 8.dp)).background(color).clickable(onClick = act).padding(12.dp), Alignment.Center) { Txt(label, 22.sp, text, font = Hand) }

    /** The first thing on a new phone: the speech model, once. */
    @Composable private fun Fetch() = Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        val p = Model.progress
        if (p == null) Big(if (Model.problem != null) "Go on with the download" else "Get the speech model", Ink, Paper) { Model.fetch(this@MainActivity) }
        else Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) { progressBarRangeInfo = ProgressBarRangeInfo(p, 0f..1f) }, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Txt("Getting the speech model, ${(p * 100).toInt()}%", 20.sp, Ink, font = Hand)
            Box(Modifier.fillMaxWidth().height(14.dp).clip(RoundedCornerShape(4.dp, 7.dp, 5.dp, 8.dp)).background(Color(0xFFE2D8C6))) { Box(Modifier.fillMaxWidth(p).fillMaxHeight().background(Orange)) }
        }
        Model.problem?.let { Txt(it, 15.sp, Color(0xFFA02711)) }
        Txt("170 MB, once. With it the phone understands Chinese by itself, and what you watch never has to leave it. Wi-Fi is best.", 14.sp, Color(0xFF655E56))
    }

    @Composable private fun Home() = LazyColumn(Modifier.fillMaxSize().background(Paper).systemBarsPadding().padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp), contentPadding = PaddingValues(vertical = 28.dp)) {
        if (course != null) item { Box(Modifier.heightIn(min = 44.dp).clickable(onClick = ::toCourse), Alignment.CenterStart) { Txt("← the course", 19.sp, Color(0xFFB53C08), font = Hand) } }
        item { Txt("听懂", 26.sp, Orange, bold = true); Txt("Watch anything.\nCatch every word.", 38.sp, Ink, font = Serif); Txt("Chinese, pinyin and English, floating over Douyin and RedNote while you scroll.", 16.sp, Color(0xFF655E56), Modifier.padding(top = 10.dp)) }
        if (!Model.ready && !Live.running) item { Fetch() }
        else item { if (Live.running) Big("Stop listening", Orange, Ink) { startService(Intent(this@MainActivity, ListenService::class.java).setAction(ListenService.STOP)) } else Big(if (!canHear || !canFloat) "Set up and start" else "Start listening", Ink, Paper, act = ::begin) }
        Live.problem?.let { p -> item { Txt(p, 15.sp, Color(0xFFA02711)) } }
        if (!Live.running && Model.ready) item { Txt(if (canHear && canFloat) "Android asks to share your screen each time. Tingdong uses only the sound, and it never leaves your phone." else "Android will ask for three things: audio, permission to float over apps, and sharing your screen. Tingdong uses only the sound, and it never leaves your phone.", 14.sp, Color(0xFF655E56)) }
        if (Live.running) item {
            val apps = listOf("com.ss.android.ugc.aweme" to "Open Douyin", "com.ss.android.ugc.aweme.mobile" to "Open Douyin", "com.xingin.xhs" to "Open RedNote").filter { packageManager.getLaunchIntentForPackage(it.first) != null }
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) { apps.forEachIndexed { i, (p, n) -> Big(n, if (i == 0) Green else Pink, if (i == 0) Paper else Ink) { open(p) } }; if (apps.isEmpty()) Txt("Now open any app with Chinese sound.", 18.sp, Ink, font = Hand) }
        }
        item { Row(Modifier.padding(top = 16.dp), verticalAlignment = Alignment.CenterVertically) { Txt("Saved", 28.sp, Ink, Modifier.weight(1f), font = Serif)
            if (Live.saved.isNotEmpty()) Box(Modifier.heightIn(min = 44.dp).clickable { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, Live.saved.joinToString("\n") { "${it.zh}\t${it.pinyin}\t${it.en}" }), "Send saved lines")) }.padding(8.dp), Alignment.Center) { Txt("send", 19.sp, Color(0xFFB53C08), font = Hand) } } }
        if (Live.saved.isEmpty()) item { Txt("Tap a word in the floating box, or \"save line\", and it lands here.", 15.sp, Color(0xFF655E56)) }
        items(Live.saved, key = { it.zh }) { s -> Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(6.dp)).background(Color(0xFFFFFAF2)).padding(start = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).padding(vertical = 12.dp)) { Txt(s.zh, 20.sp, Ink, bold = true); Txt(s.pinyin, 14.sp, Color(0xFFB53C08)); Txt(s.en, 15.sp, Ink) }
            Box(Modifier.size(48.dp).clickable { Live.remove(this@MainActivity, s) }.semantics { contentDescription = "Remove ${s.zh}" }, Alignment.Center) { Txt("×", 22.sp, Color(0xFF655E56)) } } }
    }
}
