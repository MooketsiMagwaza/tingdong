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
    private var canFloat by mutableStateOf(false); private var canHear by mutableStateOf(false); private var canTell by mutableStateOf(false)
    /** After a second no Android stops asking, and only its own settings can change that. */
    private val ask = registerForActivityResult(RequestMultiplePermissions()) { r -> check(); if (r.any { (p, yes) -> !yes && !shouldShowRequestPermissionRationale(p) && p in askedBefore }) settings(); askedBefore += r.keys }
    private val askedBefore = mutableSetOf<String>()
    private val float = registerForActivityResult(StartActivityForResult()) { check() }
    private val share = registerForActivityResult(StartActivityForResult()) { r ->
        val d = r.data ?: return@registerForActivityResult
        startForegroundService(Intent(this, ListenService::class.java).putExtra("code", r.resultCode).putExtra("data", d))
    }
    /** The screen is always cream, also at night, so Android's own icons must always be dark. */
    private val paper = SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT)
    override fun onCreate(b: Bundle?) { super.onCreate(b); enableEdgeToEdge(paper, paper); Live.load(this); Model.look(this)
        if (Course.isIn(this)) { course = Course(this, { microphone.launch(RECORD_AUDIO) }, { pick.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) }) { onCourse = false }; onCourse = !wantsCaptions(intent); if (b == null) word(intent) }
        if (!wantsCaptions(intent) && !getSharedPreferences("app", MODE_PRIVATE).getBoolean("setup", false)) onSetup = true
        setContent {
            val c = course
            if (onSetup) { Setup(); Buttons(); BackHandler { leaveSetup() } }
            else if (c != null && onCourse) { Lessons(c); BackHandler { c.back { moveTaskToBack(true) } } } else { Home(); Buttons(); if (c != null) BackHandler { toCourse() } }
        }
    }
    private var course: Course? = null; private var onCourse by mutableStateOf(false); private var onSetup by mutableStateOf(false)
    private fun leaveSetup() { getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("setup", true).apply(); onSetup = false }
    private val microphone = registerForActivityResult(RequestPermission()) { yes -> check(); course?.microphone(yes) }
    private val pick = registerForActivityResult(OpenDocument()) { course?.copied(it) }
    private fun toCourse() { onCourse = true; course?.look() }
    /** The notification of the captions leads back to the captions. */
    private fun wantsCaptions(i: Intent?) = i?.getBooleanExtra("captions", false) == true
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (wantsCaptions(i)) { onCourse = false; onSetup = false }; word(i) }
    /** Tapping the word of the day opens that word in the course. */
    private fun word(i: Intent?) { val zh = i?.getStringExtra("word") ?: return; if (zh.length > 12) return; onCourse = true; onSetup = false; course?.open(zh) }
    override fun onDestroy() { course?.close(); super.onDestroy() }

    @Composable private fun Lessons(c: Course) {
        val d = LocalDensity.current; val top = WindowInsets.systemBars.getTop(d) / d.density; val edge = WindowInsets.systemBars.getBottom(d) / d.density
        // Navigation buttons get a dark strip of their own below the course. A gesture line is thin enough to draw behind.
        val strip = WindowInsets.tappableElement.getBottom(d) / d.density; val bottom = if (strip > 0) 0f else edge
        LaunchedEffect(top, bottom) { c.room(top.toInt(), bottom.toInt()) }
        SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = false }
        // With the keyboard open the page gets shorter. The keyboard covers the bar at the bottom, so its room is given back.
        val keys = (WindowInsets.ime.getBottom(d) / d.density - bottom).coerceAtLeast(strip)
        AndroidView({ (c.view.parent as? ViewGroup)?.removeView(c.view); c.view }, Modifier.fillMaxSize().background(Ink).padding(bottom = keys.dp))
    }
    /** Some phones draw white navigation buttons whatever an app asks for, so they get a dark strip. Gestures have no buttons and get none. */
    @Composable private fun Buttons() {
        val there = WindowInsets.tappableElement.getBottom(LocalDensity.current) > 0
        SideEffect { WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = !there }
        if (there) Box(Modifier.fillMaxSize(), Alignment.BottomCenter) { Box(Modifier.fillMaxWidth().windowInsetsBottomHeight(WindowInsets.tappableElement).background(Ink)) }
    }
    override fun onResume() { super.onResume(); check(); Model.look(this); course?.look() }
    private fun check() { canFloat = Settings.canDrawOverlays(this); canHear = checkSelfPermission(RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; canTell = Build.VERSION.SDK_INT < 33 || checkSelfPermission(POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED }
    private fun settings() = startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))

    private fun begin() {
        Live.problem = null
        if (!canHear || !canFloat || !Model.ready) { onSetup = true; return }
        val m = getSystemService(MediaProjectionManager::class.java)
        share.launch(if (Build.VERSION.SDK_INT >= 34) m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay()) else m.createScreenCaptureIntent())
    }
    private fun open(pkg: String) { packageManager.getLaunchIntentForPackage(pkg)?.let(::startActivity) }

    @Composable private fun Big(label: String, color: Color, text: Color, modifier: Modifier = Modifier, act: () -> Unit) =
        Box(modifier.fillMaxWidth().heightIn(min = 58.dp).clip(RoundedCornerShape(4.dp, 7.dp, 5.dp, 8.dp)).background(color).clickable(onClick = act).padding(12.dp), Alignment.Center) { Txt(label, 22.sp, text, font = Hand) }

    /** The speech model comes once, in the background. */
    @Composable private fun Fetch() = Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        val p = Model.progress; val mb = (Model.all / 1_000_000).toInt()
        if (p == null) Big(if (Model.problem != null) "Try the download again" else "Get the speech model", Ink, Paper) { Model.fetch(this@MainActivity) }
        else {
            Column(Modifier.fillMaxWidth().semantics(mergeDescendants = true) { progressBarRangeInfo = ProgressBarRangeInfo(p, 0f..1f) }, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Txt("Speech model: ${(p * mb).toInt()} of $mb MB", 20.sp, Ink, font = Hand)
                Box(Modifier.fillMaxWidth().height(14.dp).clip(RoundedCornerShape(4.dp, 7.dp, 5.dp, 8.dp)).background(Color(0xFFE2D8C6))) { Box(Modifier.fillMaxWidth(p).fillMaxHeight().background(Orange)) }
                Txt(if (Model.waiting) (if (Model.mobile) "Waiting for the internet. It goes on by itself." else "Waiting for Wi-Fi. It goes on by itself.") else Model.left ?: "On its way", 15.sp, Color(0xFF655E56))
            }
            Row(horizontalArrangement = Arrangement.spacedBy(22.dp)) {
                Link("pause") { Model.pause(this@MainActivity) }
                if (!Model.mobile) Link("use mobile data too") { Model.fetch(this@MainActivity, mobile = true) } else Link("Wi-Fi only") { Model.fetch(this@MainActivity, mobile = false) }
            }
        }
        Model.problem?.let { Txt(it, 15.sp, Color(0xFFA02711)) }
        Txt(if (p == null) "$mb MB, once, over Wi-Fi. With it the phone understands Chinese by itself, and what you watch never has to leave it." else "You can leave the app or lock the phone. If the connection breaks, it goes on where it stopped.", 14.sp, Color(0xFF655E56))
    }
    @Composable private fun Link(label: String, act: () -> Unit) = Box(Modifier.heightIn(min = 44.dp).clickable(onClick = act), Alignment.CenterStart) { Txt(label, 19.sp, Color(0xFFB53C08), font = Hand) }

    /** Everything the app needs from the phone, on one page: what for, and whether it is done. Opens by itself the first time. */
    @Composable private fun Setup() = LazyColumn(Modifier.fillMaxSize().background(Paper).systemBarsPadding().padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(vertical = 28.dp)) {
        val all = canHear && canFloat && canTell && Model.ready
        item { Txt(if (all) "All set." else "Set up your phone", 38.sp, Ink, font = Serif); Txt("The course only needs the microphone, to check your tones. The rest is for captions over videos. You can come back to this page later.", 16.sp, Color(0xFF655E56), Modifier.padding(top = 8.dp)) }
        item { Need("Microphone and sound", "To hear you speak, and to hear the videos you play. Nothing is sent anywhere.", canHear, "Allow") { ask.launch(arrayOf(RECORD_AUDIO)) } }
        item { Need("Show over other apps", "So the captions can float over a video. Find Tingdong in the list and switch it on. If the switch is grey, open Tingdong in the phone's settings, tap ⋮ and choose “Allow restricted settings”.", canFloat, "Open settings") { float.launch(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) } }
        item { Need("Notifications", "Shows that Tingdong is listening, with a button to stop it. Works without, but this is handy.", canTell, "Allow") { if (Build.VERSION.SDK_INT >= 33) ask.launch(arrayOf(POST_NOTIFICATIONS)) } }
        item { if (Model.ready) Column { Need("Speech model", "", true, "") {}; Link(if (Model.checking) "checking the files…" else if (Model.checked) "the files are fine" else "check or repair the download") { Model.repair(this@MainActivity) } } else Fetch() }
        item { Txt("One more thing comes each time you start the captions: Android asks to share the screen. That is its only way to pass on sound. The picture is never looked at.", 14.sp, Color(0xFF655E56)) }
        item { Big(if (all) "Start" else "Go on to the app", if (all) Orange else Ink, if (all) Ink else Paper, act = ::leaveSetup) }
    }
    @Composable private fun Need(name: String, why: String, done: Boolean, act: String, go: () -> Unit) =
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp, 18.dp, 13.dp, 17.dp)).background(if (done) Color(0xFFDCEBC4) else Color(0xFFFFFAF2)).padding(16.dp).semantics(mergeDescendants = done) { if (done) contentDescription = "$name, done" }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) { Txt(name, 22.sp, Ink, Modifier.weight(1f), font = Serif); if (done) Txt("✓", 24.sp, Color(0xFF2C8A55), bold = true) }
            if (!done) { Txt(why, 15.sp, Color(0xFF655E56)); Big(act, Amber, Ink, act = go) }
        }

    @Composable private fun Home() = LazyColumn(Modifier.fillMaxSize().background(Paper).systemBarsPadding().padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp), contentPadding = PaddingValues(vertical = 28.dp)) {
        if (course != null) item { Box(Modifier.heightIn(min = 44.dp).clickable(onClick = ::toCourse), Alignment.CenterStart) { Txt("← the course", 19.sp, Color(0xFFB53C08), font = Hand) } }
        item { Txt("听懂", 26.sp, Orange, bold = true); Txt("Watch anything.\nCatch every word.", 38.sp, Ink, font = Serif); Txt("Chinese, pinyin and English, floating over Douyin and RedNote while you scroll.", 16.sp, Color(0xFF655E56), Modifier.padding(top = 10.dp)) }
        if (!Model.ready && !Live.running) item { Fetch() }
        else item { if (Live.running) Big("Stop listening", Orange, Ink) { startService(Intent(this@MainActivity, ListenService::class.java).setAction(ListenService.STOP)) } else Big(if (!canHear || !canFloat) "Set up your phone" else "Start listening", Ink, Paper, act = ::begin) }
        Live.problem?.let { p -> item { Txt(p, 15.sp, Color(0xFFA02711)) } }
        if (!Live.running && Model.ready) item { Txt(if (canHear && canFloat) "Android asks to share your screen each time. Tingdong uses only the sound, and it never leaves your phone." else "A few permissions first. Each one says what it is for.", 14.sp, Color(0xFF655E56)) }
        if (!Live.running) item { Box(Modifier.heightIn(min = 44.dp).clickable { onSetup = true }, Alignment.CenterStart) { Txt("permissions and setup", 19.sp, Color(0xFFB53C08), font = Hand) } }
        if (Live.running) item {
            val apps = listOf("com.ss.android.ugc.aweme" to "Open Douyin", "com.ss.android.ugc.aweme.mobile" to "Open Douyin", "com.xingin.xhs" to "Open RedNote").filter { packageManager.getLaunchIntentForPackage(it.first) != null }
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) { apps.forEachIndexed { i, (p, n) -> Big(n, if (i == 0) Amber else Pink, Ink) { open(p) } }; if (apps.isEmpty()) Txt("Now open any app with Chinese sound.", 18.sp, Ink, font = Hand) }
        }
        item { Row(Modifier.padding(top = 16.dp), verticalAlignment = Alignment.CenterVertically) { Txt("Saved", 28.sp, Ink, Modifier.weight(1f), font = Serif)
            if (Live.saved.isNotEmpty()) Box(Modifier.heightIn(min = 44.dp).clickable { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, Live.saved.joinToString("\n") { "${it.zh}\t${it.pinyin}\t${it.en}" }), "Send saved lines")) }.padding(8.dp), Alignment.Center) { Txt("send", 19.sp, Color(0xFFB53C08), font = Hand) } } }
        if (Live.saved.isEmpty()) item { Txt("Tap a word in the floating box, or \"save line\", and it lands here.", 15.sp, Color(0xFF655E56)) }
        items(Live.saved, key = { it.zh }) { s -> Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(6.dp)).background(Color(0xFFFFFAF2)).padding(start = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).padding(vertical = 12.dp)) { Txt(s.zh, 20.sp, Ink, bold = true); Txt(s.pinyin, 14.sp, Color(0xFFB53C08)); Txt(s.en, 15.sp, Ink) }
            Box(Modifier.size(48.dp).clickable { Live.remove(this@MainActivity, s) }.semantics { contentDescription = "Remove ${s.zh}" }, Alignment.Center) { Txt("×", 22.sp, Color(0xFF655E56)) } } }
    }
}
