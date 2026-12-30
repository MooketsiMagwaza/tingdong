package dev.tingdong

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class Line(val id: Long, val zh: String, val pieces: List<Piece>) { var en by mutableStateOf<String?>(null) }
data class Saved(val zh: String, val pinyin: String, val en: String, val at: Long, val line: String? = null, val lineEn: String? = null)

/** What the floating box and the main screen both show. Only touched on the main thread. */
object Live {
    var running by mutableStateOf(false)
    var loading by mutableStateOf(false)
    var paused by mutableStateOf(false)
    var partial by mutableStateOf("")
    var microphone by mutableStateOf(false)
    /** The playing app gives us silence, so only the microphone can hear it. */
    var blocked by mutableStateOf(false)
    var problem by mutableStateOf<String?>(null)
    var showEnglish by mutableStateOf(true)
    var showPinyin by mutableStateOf(true)
    val lines = mutableStateListOf<Line>()
    val saved = mutableStateListOf<Saved>()

    private fun choices(c: Context) = c.getSharedPreferences("box", Context.MODE_PRIVATE)
    /** What was hidden stays hidden after Android has closed the app. */
    fun choose(c: Context, pinyin: Boolean = showPinyin, english: Boolean = showEnglish) { showPinyin = pinyin; showEnglish = english; choices(c).edit().putBoolean("pinyin", pinyin).putBoolean("english", english).apply() }

    private fun file(c: Context) = File(c.filesDir, "saved.json")
    fun load(c: Context) {
        showPinyin = choices(c).getBoolean("pinyin", true); showEnglish = choices(c).getBoolean("english", true)
        if (saved.isNotEmpty() || !file(c).exists()) return
        runCatching { JSONArray(file(c).readText()) }.getOrNull()?.let { a ->
            for (i in 0 until a.length()) a.getJSONObject(i).let { saved += Saved(it.getString("zh"), it.getString("pinyin"), it.getString("en"), it.getLong("at"), it.optString("line").ifEmpty { null }, it.optString("lineEn").ifEmpty { null }) }
        }
    }
    fun save(c: Context, s: Saved) { if (saved.none { it.zh == s.zh }) { saved.add(0, s); write(c) } }
    fun remove(c: Context, s: Saved) { saved.remove(s); write(c) }
    private fun write(c: Context) {
        // org.json leaves out what is null.
        val a = JSONArray(); saved.forEach { a.put(JSONObject().put("zh", it.zh).put("pinyin", it.pinyin).put("en", it.en).put("at", it.at).put("line", it.line).put("lineEn", it.lineEn)) }
        val tmp = File(c.filesDir, "saved.tmp"); tmp.writeText(a.toString()); tmp.renameTo(file(c))
    }
}
