package dev.tingdong

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import kotlin.concurrent.thread

/**
 * The speech model, 170 MB, comes once and after the app. It is too big to be downloaded again with every update.
 * It lives where Android's backup does not look, because a backup of that size is refused as a whole, saved words included.
 */
object Model {
    class Part(val name: String, val size: Long, val sha256: String)
    val parts = listOf(
        Part("tokens.txt", 58806, "b818a60878b9aae978cbb8ad594acbd403d76d1af2e31ef4197c84e2dbdba27c"),
        Part("joiner.int8.onnx", 2581422, "aedb7fa697b2ab43f20499826fff7c997eea7d67db77be97769aeeeb726e63b3"),
        Part("decoder.onnx", 11309084, "a1cbc9eac2d5e3fb6617a218c67ad6daaa7f4e0fd225f08b2c22ab0413c8c257"),
        Part("encoder.int8.onnx", 155278641, "908596dcc137a73b95be908ca55e88caa1b3dbbe8027c171615f4b0609c5eb1e"),
    )
    const val FROM = "https://github.com/MooketsiMagwaza/tingdong/releases/download/speech-model-1/"
    /** Null while nothing is being fetched. */
    var progress by mutableStateOf<Float?>(null)
    var problem by mutableStateOf<String?>(null)
    var ready by mutableStateOf(false)
    private val main by lazy { Handler(Looper.getMainLooper()) }

    fun folder(c: Context) = File(c.noBackupFilesDir, "asr")
    fun check(c: Context) { ready = parts.all { File(folder(c), it.name).length() == it.size } }

    fun fetch(c: Context, from: String = FROM) {
        if (progress != null) return
        progress = 0f; problem = null
        val app = c.applicationContext
        thread(name = "model") {
            val failed = runCatching { get(folder(app), parts, from) { p -> main.post { progress = p } } }.exceptionOrNull()
            if (failed != null) Log.w("Tingdong", "model", failed)
            main.post {
                progress = null; check(app)
                if (failed != null) problem = if (failed is NoRoom) "There isn't enough room on the phone. The speech model needs ${failed.need / 1_000_000} MB more." else "The download stopped. What has arrived is kept, so it goes on from there."
            }
        }
    }
    class NoRoom(val need: Long) : Exception()

    /** Fetches what is missing. A part that was cut off goes on where it stopped, and only a part with the right checksum gets its name. */
    fun get(to: File, parts: List<Part>, from: String, tell: (Float) -> Unit) {
        to.mkdirs()
        val all = parts.sumOf { it.size }; var before = 0L; var told = -1
        for (p in parts) {
            val done = File(to, p.name); val part = File(to, p.name + ".part")
            if (done.length() != p.size) {
                if (part.length() > p.size) part.delete()
                if (to.usableSpace in 1 until p.size - part.length()) throw NoRoom(p.size - part.length() - to.usableSpace)
                tell((before + part.length()).toFloat() / all)
                if (part.length() < p.size) pull(URL(from + p.name), part) { n -> val now = ((before + n) * 200 / all).toInt(); if (now != told) { told = now; tell(now / 200f) } }
                // A connection that breaks off can look like the normal end of the file.
                check(part.length() >= p.size) { "${p.name} stopped at ${part.length()}" }
                if (sha256(part) != p.sha256) { part.delete(); error("${p.name} is not the file it should be") }
                check(part.renameTo(done)) { "could not keep ${p.name}" }
            }
            before += p.size; tell(before.toFloat() / all)
        }
    }
    private fun pull(url: URL, part: File, tell: (Long) -> Unit) {
        val c = url.openConnection() as HttpURLConnection
        c.connectTimeout = 15_000; c.readTimeout = 30_000
        if (part.length() > 0) c.setRequestProperty("Range", "bytes=${part.length()}-")
        try {
            val code = c.responseCode
            check(code == 200 || code == 206) { "the server said $code" }
            // A server that ignores the range sends the file from its start.
            FileOutputStream(part, code == 206).use { out ->
                var n = if (code == 206) part.length() else 0L; val buf = ByteArray(1 shl 16)
                c.inputStream.use { i -> while (true) { val k = i.read(buf); if (k < 0) break; out.write(buf, 0, k); n += k; tell(n) } }
            }
        } finally { c.disconnect() }
    }
    private fun sha256(f: File): String {
        val d = MessageDigest.getInstance("SHA-256"); val buf = ByteArray(1 shl 16)
        f.inputStream().use { while (true) { val k = it.read(buf); if (k < 0) break; d.update(buf, 0, k) } }
        return d.digest().joinToString("") { "%02x".format(it) }
    }
}
