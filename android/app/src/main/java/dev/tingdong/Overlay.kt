package dev.tingdong

import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.setViewTreeLifecycleOwner
import androidx.savedstate.SavedStateRegistryController
import androidx.savedstate.SavedStateRegistryOwner
import androidx.savedstate.setViewTreeSavedStateRegistryOwner

val Ink = Color(0xFF1B1918); val Paper = Color(0xFFF5EEE2); val Orange = Color(0xFFF05A1A); val Green = Color(0xFF1F4436); val Pink = Color(0xFFF2A9BC); val Peach = Color(0xFFFFA36F); val Dim = Color(0xFFBDB3A6)
val Hand = FontFamily(Font(R.font.hand)); val Serif = FontFamily(Font(R.font.serif))

@Composable fun Txt(s: String, size: TextUnit, color: Color, modifier: Modifier = Modifier, font: FontFamily? = null, bold: Boolean = false, lines: Int = Int.MAX_VALUE) =
    BasicText(s, modifier, TextStyle(color = color, fontSize = size, lineHeight = size * 1.28f, fontFamily = font, fontWeight = if (bold) FontWeight.SemiBold else null), maxLines = lines, overflow = TextOverflow.Ellipsis)

/** A window above every app. Touches outside the box go straight through, so scrolling still works. */
class Overlay(private val context: Context) : LifecycleOwner, SavedStateRegistryOwner {
    private val registry = LifecycleRegistry(this); private val saved = SavedStateRegistryController.create(this)
    override val lifecycle: Lifecycle get() = registry
    override val savedStateRegistry get() = saved.savedStateRegistry
    private val windows = context.getSystemService(WindowManager::class.java); private var view: ComposeView? = null
    private val prefs = context.getSharedPreferences("box", Context.MODE_PRIVATE)
    private val place = WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT).apply {
        val d = context.resources.displayMetrics.density
        gravity = Gravity.TOP or Gravity.START; x = prefs.getInt("x", (10 * d).toInt()); y = prefs.getInt("y", (52 * d).toInt()); title = "Tingdong"
    }
    fun show() {
        saved.performRestore(null as Bundle?); registry.currentState = Lifecycle.State.RESUMED
        view = ComposeView(context).apply { setViewTreeLifecycleOwner(this@Overlay); setViewTreeSavedStateRegistryOwner(this@Overlay); setContent { Box(::move, ::settle) }; windows.addView(this, place) }
    }
    private fun move(dx: Float, dy: Float) {
        val m = context.resources.displayMetrics; val v = view ?: return
        place.x = (place.x + dx.toInt()).coerceIn(0, maxOf(0, m.widthPixels - v.width)); place.y = (place.y + dy.toInt()).coerceIn(0, maxOf(0, m.heightPixels - v.height)); windows.updateViewLayout(v, place)
    }
    private fun settle() = prefs.edit().putInt("x", place.x).putInt("y", place.y).apply()
    fun hide() { view?.let { windows.removeView(it) }; view = null; registry.currentState = Lifecycle.State.DESTROYED }
}

@Composable private fun Key(label: String, about: String, on: Boolean = false, act: () -> Unit) =
    Box(Modifier.heightIn(min = 44.dp).widthIn(min = 40.dp).clip(RoundedCornerShape(6.dp)).clickable(onClick = act).semantics { contentDescription = about }.padding(horizontal = 6.dp), Alignment.Center) { Txt(label, 17.sp, if (on) Peach else Dim, font = Hand) }

@Composable fun Box(move: (Float, Float) -> Unit, settle: () -> Unit) {
    val c = LocalContext.current; var small by remember { mutableStateOf(false) }; var word by remember { mutableStateOf<Entry?>(null) }; var back by remember { mutableStateOf(false) }
    val drag = Modifier.pointerInput(Unit) { detectDragGestures(onDragEnd = settle) { e, d -> e.consume(); move(d.x, d.y) } }
    if (small) { Box(drag.size(48.dp).clip(CircleShape).background(Orange).clickable { small = false }.semantics { contentDescription = "Open Tingdong" }, Alignment.Center) { Txt("听", 22.sp, Ink, bold = true) }; return }
    val now = Live.lines.lastOrNull(); val before = Live.lines.getOrNull(Live.lines.size - 2)
    LaunchedEffect(now?.id) { if (word != null) { kotlinx.coroutines.delay(6000); word = null } }
    // Large text gets a wider box, as far as the screen goes.
    val density = LocalDensity.current; val room = LocalConfiguration.current.screenWidthDp.dp - 20.dp
    Column(Modifier.width(minOf(284.dp * density.fontScale.coerceIn(1f, 1.6f), room)).clip(RoundedCornerShape(8.dp, 13.dp, 9.dp, 14.dp)).background(Ink.copy(alpha = .9f)).animateContentSize()) {
        Row(drag.fillMaxWidth().padding(start = 12.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).clip(CircleShape).background(if (Live.paused) Dim else Orange))
            Txt(if (Live.loading) "waking up" else if (Live.paused) "paused" else if (Live.microphone) "microphone" else "听懂", 16.sp, Paper, Modifier.padding(start = 8.dp).weight(1f), font = Hand)
            Key("pīn", "Show or hide pinyin", Live.showPinyin) { Live.choose(c, pinyin = !Live.showPinyin) }
            Key("EN", "Show or hide English", Live.showEnglish) { Live.choose(c, english = !Live.showEnglish) }
            Key(if (Live.paused) "play" else "pause", "Pause or resume", Live.paused) { Live.paused = !Live.paused }
            Key("–", "Shrink") { small = true }
        }
        Column(Modifier.padding(start = 12.dp, end = 12.dp, bottom = 11.dp), Arrangement.spacedBy(6.dp)) {
            Live.problem?.let { Txt(it, 14.sp, Pink) }
            if (Live.blocked && !Live.microphone) {
                Txt("This app won't share its sound. Tingdong can listen through the microphone if you play it out loud.", 14.sp, Paper)
                Box(Modifier.clip(RoundedCornerShape(5.dp)).background(Orange).clickable { Live.microphone = true; Live.blocked = false }.padding(horizontal = 14.dp, vertical = 10.dp)) { Txt("Use the microphone", 17.sp, Ink, font = Hand) }
            }
            if (back) Earlier()
            else if (before != null) Txt(if (Live.showEnglish && before.en != null) before.en!! else before.zh, 12.sp, Dim, lines = 1)
            if (now != null) {
                @OptIn(ExperimentalLayoutApi::class)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(5.dp), itemVerticalAlignment = Alignment.Bottom) {
                    now.pieces.withPunctuation().forEach { (p, tail) -> val e = p.entry
                        Column(Modifier.clip(RoundedCornerShape(4.dp)).then(if (e != null) Modifier.clickable(onClickLabel = "Look up") { word = if (word == e) null else e }.clearAndSetSemantics { contentDescription = "${e.word}, ${e.pinyin}"; role = Role.Button; onClick("Look up") { word = if (word == e) null else e; true } } else Modifier).background(if (e != null && e == word) Color(0xFF4A3429) else Color.Transparent).padding(vertical = 1.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                            if (Live.showPinyin) Txt(e?.pinyin.orEmpty(), 11.sp, Dim, lines = 1)
                            Txt(p.text + tail, 20.sp, if (e != null && e.level > 0) Peach else Paper)
                        }
                    }
                }
                if (Live.showEnglish) Txt(now.en ?: "…", 15.sp, Paper)
                word?.let { w -> val said = Live.lines.lastOrNull { l -> l.pieces.any { it.entry == w } }; Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(5.dp)).background(Color(0xFF38302B)).padding(start = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f).padding(vertical = 7.dp)) { Txt("${w.word}  ${w.pinyin}", 15.sp, Peach, bold = true); Txt(w.meaning, 13.sp, Paper, lines = 3) }
                    Key("save", "Save this word") { Live.save(c, Saved(w.word, w.pinyin, w.meaning, System.currentTimeMillis(), said?.zh, said?.en)); word = null } } }
            }
            if (Live.partial.isNotEmpty()) Txt(Live.partial.takeLast(34), 15.sp, Dim, Modifier.alpha(.85f), lines = 2)
            else if (now == null && !Live.blocked && Live.problem == null) Txt(if (Live.loading) "One moment…" else "Play a video. Chinese shows up here.", 14.sp, Dim)
            if (now != null) Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                val kept = Live.saved.any { it.zh == now.zh }
                Key(if (kept) "saved" else "save line", "Save this sentence", kept) { Live.save(c, now.asSaved()) }
                if (Live.lines.size > 1) Key(if (back) "close" else "earlier", if (back) "Close earlier lines" else "Earlier lines", back) { back = !back }
                Spacer(Modifier.weight(1f)); Key("stop", "Stop listening") { c.startService(Intent(c, ListenService::class.java).setAction(ListenService.STOP)) }
            }
        }
    }
}

fun Line.asSaved() = Saved(zh, pieces.joinToString(" ") { it.entry?.pinyin ?: it.text }, en.orEmpty(), System.currentTimeMillis())

/** The lines before the one on screen, newest at the bottom. They are the same thirty that were in memory anyway, and go when listening stops. */
@Composable private fun Earlier() {
    val c = LocalContext.current; val old = Live.lines.dropLast(1); val list = rememberLazyListState(maxOf(0, old.size - 1))
    LazyColumn(Modifier.fillMaxWidth().heightIn(max = 210.dp).clip(RoundedCornerShape(5.dp)).background(Color(0xFF2A2522)), list, contentPadding = PaddingValues(vertical = 4.dp)) {
        items(old, key = { it.id }) { l -> val kept = Live.saved.any { it.zh == l.zh }
            Row(Modifier.fillMaxWidth().padding(start = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f).padding(vertical = 5.dp)) { Txt(l.zh, 15.sp, Paper); if (Live.showEnglish) l.en?.let { Txt(it, 12.sp, Dim) } }
                Key(if (kept) "saved" else "save", "Save ${l.zh}", kept) { Live.save(c, l.asSaved()) }
            } }
    }
}
