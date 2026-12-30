package dev.tingdong

import android.Manifest.permission.RECORD_AUDIO
import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.unit.dp
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowSettings
import java.io.File
import java.time.Duration

/** Draws the real screens to build/screens, over a drawn video with made-up lines. The pictures in the README come from here. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "en-rUS-w360dp-h780dp-normal-port-xxhdpi")
abstract class Screens {
    /** Whether the speech model is on this made-up phone. */
    protected var model = true
    @Before fun fresh() = with(Live) {
        running = false; loading = false; paused = false; partial = ""; microphone = false; blocked = false; problem = null; showEnglish = true; showPinyin = true
        lines.clear(); saved.clear(); Model.progress = null; Model.problem = null; Model.waiting = false; Model.busy = false; Model.mobile = false; model = true
    }
    /** The same talk as it comes in: the words grow, then the sentence stands, then its English arrives. */
    protected fun film(): List<() -> Unit> {
        val a = line(1, "老板，来一碗牛肉面。", "…"); val b = line(2, "你要不要加一点辣椒？", "…")
        fun hear(s: String): () -> Unit = { Live.partial = s }
        return listOf({ Live.running = true }, hear("老板，"), hear("老板，来一碗"), hear("老板，来一碗牛肉面"),
            { Live.partial = ""; Live.lines += a }, { a.en = "Boss, a bowl of beef noodles, please." },
            hear("你要不要"), hear("你要不要加一点"), { Live.partial = ""; Live.lines += b }, { b.en = "Do you want to add some chilli?" }, hear("好的，"), hear("好的，多放一点"))
    }
    protected fun talk() {
        Live.running = true
        Live.lines += line(1, "老板，来一碗牛肉面。", "Boss, a bowl of beef noodles, please.")
        Live.lines += line(2, "你要不要加一点辣椒？", "Do you want to add some chilli?")
        Live.partial = "好的，多放一点"
    }
    protected fun line(id: Long, zh: String, en: String) = Line(id, zh, dict.split(zh)).also { it.en = en }
    protected fun keep() { for (w in listOf("牛肉", "辣椒", "老板")) dict[w]!!.let { Live.saved += Saved(it.word, it.pinyin, it.meaning, 0) } }

    protected fun home(name: String, allowed: Boolean = true, captions: Boolean = true) {
        val app = RuntimeEnvironment.getApplication()
        if (allowed) shadowOf(app as Application).grantPermissions(RECORD_AUDIO)
        ShadowSettings.setCanDrawOverlays(allowed)
        draw(name, emptyList(), captions = captions) {}
    }
    protected fun box(name: String, vararg taps: Pair<String, String>, film: List<() -> Unit> = emptyList()) = draw(name, taps.asList(), film) { a ->
        a.findViewById<ViewGroup>(android.R.id.content).removeAllViews()
        a.setContent { Box(Modifier.fillMaxSize()) { Image(painterResource(R.drawable.video), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop); Box(Modifier.offset(10.dp, 52.dp)) { Box({ _, _ -> }, {}) } } }
    }
    private fun draw(name: String, taps: List<Pair<String, String>>, film: List<() -> Unit> = emptyList(), captions: Boolean = true, prepare: (MainActivity) -> Unit) {
        // Empty files of the right size are enough to be counted as there.
        val asr = Model.folder(RuntimeEnvironment.getApplication()).apply { mkdirs() }
        if (model) for (p in Model.parts) java.io.RandomAccessFile(File(asr, p.name), "rw").use { it.setLength(p.size) }
        val driver = Robolectric.buildActivity(MainActivity::class.java, android.content.Intent().putExtra("captions", captions)).setup()
        try {
            prepare(driver.get())
            val view = driver.get().findViewById<View>(android.R.id.content)
            fun settle() {
                // Drawing is what moves animations on.
                repeat(40) { shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16)); view.draw(Canvas(Bitmap.createBitmap(8, 8, Bitmap.Config.ARGB_8888))) }
                view.measure(View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(2340, View.MeasureSpec.EXACTLY)); view.layout(0, 0, 1080, 2340)
            }
            fun picture() = Bitmap.createBitmap(1080, 2340, Bitmap.Config.ARGB_8888).also { view.draw(Canvas(it)) }
            fun keep(name: String) {
                val image = picture(); val dir = File("build/screens").apply { mkdirs() }
                File(dir, "$name.png").outputStream().use { assertTrue(image.compress(Bitmap.CompressFormat.PNG, 100, it)) }
                val pixels = IntArray(1080 * 2340); image.getPixels(pixels, 0, 1080, 0, 0, 1080, 2340)
                assertTrue("Empty screen", pixels.distinct().size > 60)
            }
            film.forEachIndexed { i, step -> step(); settle(); keep("film-%02d".format(i)) }
            settle(); keep(name)
            for ((tap, after) in taps) {
                val before = picture()
                // By name, as a screen reader would do it.
                fun all(n: SemanticsNode): List<SemanticsNode> = listOf(n) + n.children.flatMap(::all)
                val root = ((view as ViewGroup).getChildAt(0) as ViewGroup).getChildAt(0) as RootForTest
                val key = all(root.semanticsOwner.rootSemanticsNode).last { n -> SemanticsActions.OnClick in n.config && tap in n.config.getOrElse(SemanticsProperties.ContentDescription) { emptyList() } + n.config.getOrElse(SemanticsProperties.Text) { emptyList() }.map { it.text } }
                assertTrue(key.config[SemanticsActions.OnClick].action!!())
                settle(); assertFalse("Tapping $tap changed nothing", picture().sameAs(before)); keep(after)
            }
        } finally { driver.close() }
    }
    companion object { private val dict by lazy { Dict(File("src/main/assets/dict.tsv").readLines().asSequence()) } }
}

class ScreensTest : Screens() {
    /** The first start opens the setup, whatever comes after it. */
    @Test fun setup() { model = false; home("setup", allowed = false, captions = false) }
    @Test fun setupDone() = home("setup-done", captions = false)
    @Test fun first() = home("first", allowed = false)
    @Test fun modelFirst() { model = false; home("model", allowed = false) }
    @Test fun modelComing() { model = false; Model.progress = .43f; Model.busy = true; Model.left = "about 4 minutes left"; home("model-coming", allowed = false) }
    /** Android gets the job, so it goes on without the app, and only over Wi-Fi until somebody says otherwise. */
    @Test fun downloadIsAndroids() {
        val c = RuntimeEnvironment.getApplication(); val jobs = c.getSystemService(android.app.job.JobScheduler::class.java)
        Model.fetch(c); val job = jobs.getPendingJob(Model.JOB)!!
        @Suppress("DEPRECATION") assertEquals(android.app.job.JobInfo.NETWORK_TYPE_UNMETERED, job.networkType); assertTrue(job.isPersisted)
        Model.progress = null; Model.look(c); assertNotNull("still shown after a restart", Model.progress)
        Model.fetch(c, mobile = true); @Suppress("DEPRECATION") assertEquals(android.app.job.JobInfo.NETWORK_TYPE_ANY, jobs.getPendingJob(Model.JOB)!!.networkType)
        Model.pause(c); assertNull(jobs.getPendingJob(Model.JOB)); assertNull(Model.progress)
    }
    @Test fun home() { keep(); home("home") }
    @Test fun listening() { Live.running = true; keep(); home("listening") }
    @Test fun chineseOnly() { talk(); Live.showEnglish = false; Live.showPinyin = false; box("chinese-only") }
    /** The comma would be alone on the second row. */
    @Test fun wraps() { talk(); Live.partial = ""; Live.lines += line(3, "我昨天在那个商场买了衣服，还吃了火锅。", "I bought clothes at that mall yesterday and had hotpot too."); box("wraps") }
    @Test @Config(fontScale = 2f) fun largeText() { talk(); box("large-text") }
    @Test fun hiddenStaysHidden() { val c = RuntimeEnvironment.getApplication(); Live.choose(c, pinyin = false); Live.showPinyin = true; Live.load(c); assertFalse(Live.showPinyin); assertTrue(Live.showEnglish) }
    /** The course makes a card out of this file, with the line on it. */
    @Test fun savedWithItsLine() {
        val c = RuntimeEnvironment.getApplication(); val word = Saved("辣椒", "làjiāo", "hot pepper; chili", 5, "你要不要加一点辣椒？", "Do you want to add some chilli?"); val alone = Saved("牛肉", "niúròu", "beef", 6)
        Live.save(c, word); Live.save(c, alone); Live.saved.clear(); Live.load(c)
        assertEquals(listOf(alone, word), Live.saved.toList())
        val file = org.json.JSONArray(File(c.filesDir, "saved.json").readText()); assertFalse(file.getJSONObject(0).has("line")); assertEquals(word.line, file.getJSONObject(1).getString("line"))
    }
    @Test fun blocked() { Live.running = true; Live.blocked = true; box("blocked") }
}

/** One test in a class of its own: Compose answers taps only in the first test of a process, and each class gets a new one. */
class TapTest : Screens() {
    @Test fun wordThenShrink() = box("live", "辣椒, làjiāo" to "word", "Shrink" to "small", film = film())
}
class EarlierTest : Screens() {
    @Test fun looksBack() { talk(); Live.lines.add(0, line(0, "请问，这里有位子吗？", "Excuse me, is this seat free?")); box("last", "Earlier lines" to "earlier") }
}
