package dev.tingdong

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.view.View.MeasureSpec.EXACTLY
import android.view.View.MeasureSpec.makeMeasureSpec
import android.widget.FrameLayout
import android.widget.TextView
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], qualifiers = "en-rUS-w360dp-h780dp-normal-port-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class DailyTest {
    private val c = RuntimeEnvironment.getApplication()

    @Test fun anotherWordEveryDay() {
        org.junit.Assume.assumeTrue(Course.isIn(c))
        val year = (0L until 365).map { Daily.word(c, 20_000 + it).zh }
        assertEquals("no word comes twice in a year", 365, year.toSet().size)
        assertEquals(Daily.word(c, 20_000).zh, Daily.word(c, 20_000).zh)
    }
    /** Both sizes, drawn the way a home screen would. */
    @Test fun drawn() {
        org.junit.Assume.assumeTrue(Course.isIn(c))
        for ((layout, w, h) in listOf(Triple(R.layout.word_small, 150, 160), Triple(R.layout.word_wide, 330, 160))) for (day in 0L..2L) {
            val v = Daily.one(c, layout, 20_800 + day).apply(c, FrameLayout(c)); val d = c.resources.displayMetrics.density
            v.measure(makeMeasureSpec((w * d).toInt(), EXACTLY), makeMeasureSpec((h * d).toInt(), EXACTLY)); v.layout(0, 0, v.measuredWidth, v.measuredHeight)
            assertEquals(Daily.word(c, 20_800 + day).zh, v.findViewById<TextView>(R.id.word).text.toString())
            for (id in listOf(R.id.word, R.id.pinyin, R.id.meaning)) v.findViewById<View>(id).let { assertTrue("something is squeezed out", it.height > 20 && it.bottom <= v.height) }
            val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); v.draw(Canvas(b))
            File("build/screens").apply { mkdirs() }.resolve("daily-$w-$day.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
