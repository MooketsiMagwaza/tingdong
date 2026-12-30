package dev.tingdong

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import java.time.LocalDate
import java.time.ZoneId

/** The word of the day on the home screen. The course shows the same word on the same day, out of the same list. */
class Daily : AppWidgetProvider() {
    class Word(val zh: String, val pinyin: String, val en: String, val line: String)

    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val v = views(c); ids.forEach { m.updateAppWidget(it, v) }
        // The regular turn comes every six hours. This one makes the word change soon after midnight, without waking the phone.
        val midnight = LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 20_000
        c.getSystemService(AlarmManager::class.java).set(AlarmManager.RTC, midnight, PendingIntent.getBroadcast(c, 7, Intent(c, Daily::class.java).setAction(TURN), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }
    override fun onReceive(c: Context, i: Intent) {
        super.onReceive(c, i)
        if (i.action in listOf(TURN, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED)) { val m = AppWidgetManager.getInstance(c); val ids = m.getAppWidgetIds(ComponentName(c, Daily::class.java)); if (ids.isNotEmpty()) onUpdate(c, m, ids) }
    }

    companion object {
        private const val TURN = "dev.tingdong.NEXT_WORD"
        private val colours = intArrayOf(0xFFFBD48C.toInt(), 0xFFFFCFAE.toInt(), 0xFFF8CDD7.toInt(), 0xFFDCEBC4.toInt())
        private val animals = intArrayOf(R.drawable.cat, R.drawable.panda, R.drawable.goose)

        fun word(c: Context, day: Long = LocalDate.now().toEpochDay()): Word {
            val all = JSONArray(c.assets.open("course/daily.json").bufferedReader().use { it.readText() }); val w = all.getJSONArray((day % all.length()).toInt())
            return Word(w.getString(0), w.getString(1), w.getString(2), w.getString(3))
        }
        fun one(c: Context, layout: Int, day: Long): RemoteViews {
            val w = word(c, day)
            val open = PendingIntent.getActivity(c, 8, Intent(c, MainActivity::class.java).putExtra("word", w.zh).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            return RemoteViews(c.packageName, layout).apply {
                setTextViewText(R.id.word, w.zh); setTextViewText(R.id.pinyin, w.pinyin); setTextViewText(R.id.meaning, w.en)
                setColorStateList(android.R.id.background, "setBackgroundTintList", ColorStateList.valueOf(colours[(day % colours.size).toInt()]))
                setOnClickPendingIntent(android.R.id.background, open)
                setContentDescription(android.R.id.background, "Word of the day: ${w.zh}, ${w.pinyin}, ${w.en}. Tap to hear it.")
                if (layout == R.layout.word_wide) { setTextViewText(R.id.line, w.line); setViewVisibility(R.id.line, if (w.line.isEmpty()) View.GONE else View.VISIBLE); setImageViewResource(R.id.animal, animals[(day % animals.size).toInt()]) }
            }
        }
        fun views(c: Context, day: Long = LocalDate.now().toEpochDay()) = RemoteViews(mapOf(SizeF(100f, 90f) to one(c, R.layout.word_small, day), SizeF(230f, 100f) to one(c, R.layout.word_wide, day)))
        /** Asks the home screen to place it. False where the home screen can't be asked. */
        fun place(c: Context): Boolean { val m = AppWidgetManager.getInstance(c); return m.isRequestPinAppWidgetSupported && m.requestPinAppWidget(ComponentName(c, Daily::class.java), null, null) }
        fun placed(c: Context) = AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c, Daily::class.java)).isNotEmpty()
    }
}
