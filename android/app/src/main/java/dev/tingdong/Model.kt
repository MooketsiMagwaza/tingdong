package dev.tingdong

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.os.Build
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
    val all = parts.sumOf { it.size }
    /** Null while nothing is being fetched. */
    var progress by mutableStateOf<Float?>(null)
    var problem by mutableStateOf<String?>(null)
    var ready by mutableStateOf(false)
    /** True while the phone has no connection the download may use. It goes on by itself. */
    var waiting by mutableStateOf(false)
    /** Whether it may use mobile data. Wi-Fi only, until somebody says so. */
    var mobile by mutableStateOf(false)
    /** "about 4 minutes left", once the pace is known. */
    var left by mutableStateOf<String?>(null)
    var checking by mutableStateOf(false); var checked by mutableStateOf(false)
    private val main by lazy { Handler(Looper.getMainLooper()) }

    fun folder(c: Context) = File(c.noBackupFilesDir, "asr")
    fun check(c: Context) { ready = parts.all { File(folder(c), it.name).length() == it.size } }

    /** How much is there already, of whole and of cut off parts. */
    private fun had(c: Context) = parts.sumOf { p -> File(folder(c), p.name).length().takeIf { it == p.size } ?: File(folder(c), p.name + ".part").length().coerceAtMost(p.size) }

    /** Hands the download to Android, which runs it in the background, waits for a connection and starts it again after a break or a restart. */
    fun fetch(c: Context, mobile: Boolean = this.mobile) {
        this.mobile = mobile; problem = null; checked = false; left = null; progress = had(c).toFloat() / all
        waiting = !connected(c, mobile)
        val job = JobInfo.Builder(JOB, ComponentName(c, ModelJob::class.java)).setRequiredNetworkType(if (mobile) JobInfo.NETWORK_TYPE_ANY else JobInfo.NETWORK_TYPE_UNMETERED)
            .setBackoffCriteria(10_000, JobInfo.BACKOFF_POLICY_LINEAR).setPersisted(true).setEstimatedNetworkBytes(all - had(c), 1000)
        if (Build.VERSION.SDK_INT >= 34) job.setUserInitiated(true)
        val s = c.getSystemService(JobScheduler::class.java)
        // A phone may refuse the long kind, for instance when too much is going on. The short kind only takes more turns.
        val taken = runCatching { s.schedule(job.build()) }.getOrDefault(JobScheduler.RESULT_FAILURE)
        if (taken != JobScheduler.RESULT_SUCCESS) { if (Build.VERSION.SDK_INT >= 34) job.setUserInitiated(false); s.schedule(job.build()) }
    }
    /** Stops it. What has arrived stays. */
    fun pause(c: Context) { c.getSystemService(JobScheduler::class.java).cancel(JOB); progress = null; waiting = false; left = null }
    /** After the app was closed: shows a download that is still going on or waiting. */
    fun look(c: Context) {
        check(c); val job = c.getSystemService(JobScheduler::class.java).getPendingJob(JOB)
        if (ready || job == null) { if (!ready && !busy) progress = null; return }
        @Suppress("DEPRECATION") run { mobile = job.networkType != JobInfo.NETWORK_TYPE_UNMETERED }
        if (!busy) { progress = had(c).toFloat() / all; waiting = !connected(c, mobile) }
    }
    private fun connected(c: Context, mobile: Boolean) = c.getSystemService(ConnectivityManager::class.java).let { it.activeNetwork != null && (mobile || !it.isActiveNetworkMetered) }

    /** Reads every part again. Only a damaged one is fetched once more, not all 170 MB. */
    fun repair(c: Context) {
        if (checking || progress != null) return
        checking = true; checked = false; val app = c.applicationContext
        thread(name = "model check") {
            val bad = parts.filter { p -> val f = File(folder(app), p.name); f.length() != p.size || sha256(f) != p.sha256 }
            bad.forEach { File(folder(app), it.name).delete() }
            main.post { checking = false; checked = bad.isEmpty(); check(app); if (bad.isNotEmpty()) fetch(app) }
        }
    }
    const val JOB = 1
    @Volatile var busy = false
    internal fun tell(what: () -> Unit) = main.post(what)
    internal fun again(c: Context, from: String, go: () -> Boolean, tell: (Float) -> Unit) = get(folder(c), parts, from, go, tell)

    class NoRoom(val need: Long) : Exception()

    /** Fetches what is missing. A part that was cut off goes on where it stopped, and only a part with the right checksum gets its name. */
    fun get(to: File, parts: List<Part>, from: String, go: () -> Boolean = { true }, tell: (Float) -> Unit) {
        to.mkdirs()
        val all = parts.sumOf { it.size }; var before = 0L; var told = -1
        for (p in parts) {
            val done = File(to, p.name); val part = File(to, p.name + ".part")
            if (done.length() != p.size) {
                if (part.length() > p.size) part.delete()
                if (to.usableSpace in 1 until p.size - part.length()) throw NoRoom(p.size - part.length() - to.usableSpace)
                tell((before + part.length()).toFloat() / all)
                if (part.length() < p.size) pull(URL(from + p.name), part, go) { n -> val now = ((before + n) * 200 / all).toInt(); if (now != told) { told = now; tell(now / 200f) } }
                // A connection that breaks off can look like the normal end of the file.
                check(part.length() >= p.size) { "${p.name} stopped at ${part.length()}" }
                if (sha256(part) != p.sha256) { part.delete(); error("${p.name} is not the file it should be") }
                check(part.renameTo(done)) { "could not keep ${p.name}" }
            }
            before += p.size; tell(before.toFloat() / all)
        }
    }
    private fun pull(url: URL, part: File, go: () -> Boolean, tell: (Long) -> Unit) {
        val c = url.openConnection() as HttpURLConnection
        c.connectTimeout = 15_000; c.readTimeout = 30_000
        if (part.length() > 0) c.setRequestProperty("Range", "bytes=${part.length()}-")
        try {
            val code = c.responseCode
            check(code == 200 || code == 206) { "the server said $code" }
            // A server that ignores the range sends the file from its start.
            FileOutputStream(part, code == 206).use { out ->
                var n = if (code == 206) part.length() else 0L; val buf = ByteArray(1 shl 16)
                c.inputStream.use { i -> while (go()) { val k = i.read(buf); if (k < 0) break; out.write(buf, 0, k); n += k; tell(n) } }
            }
        } finally { c.disconnect() }
    }
    private fun sha256(f: File): String {
        val d = MessageDigest.getInstance("SHA-256"); val buf = ByteArray(1 shl 16)
        f.inputStream().use { while (true) { val k = it.read(buf); if (k < 0) break; d.update(buf, 0, k) } }
        return d.digest().joinToString("") { "%02x".format(it) }
    }
}

/** The download itself. Android starts it when there is a connection, and again later when it had to stop. */
class ModelJob : JobService() {
    @Volatile private var go = true
    private lateinit var note: NotificationManager
    /** Android ends the app when a job shows a notification whose channel isn't there yet, so that comes first. */
    override fun onCreate() { super.onCreate(); note = getSystemService(NotificationManager::class.java); note.createNotificationChannel(NotificationChannel("model", "Downloads", NotificationManager.IMPORTANCE_LOW)) }
    private fun picture(text: String, p: Float?) = Notification.Builder(this, "model").setSmallIcon(R.drawable.note).setContentTitle("Getting the speech model").setContentText(text).setOngoing(p != null).setOnlyAlertOnce(true)
        .setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).putExtra("captions", true), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).apply { if (p != null) setProgress(100, (p * 100).toInt(), false) }.build()

    override fun onStartJob(job: JobParameters): Boolean {
        go = true; Model.busy = true
        val show = { text: String, p: Float -> if (Build.VERSION.SDK_INT >= 34 && job.isUserInitiatedJob) setNotification(job, 2, picture(text, p), JOB_END_NOTIFICATION_POLICY_REMOVE) else note.notify(2, picture(text, p)) }
        show("Starting", 0f)
        thread(name = "model") {
            val began = System.nanoTime(); var first = -1f; var failed: Throwable? = null; var tries = 0
            // A slow connection drops now and then. It is tried again here first, and every bit of progress earns new tries.
            while (go && tries < 6) {
                var moved = false
                failed = runCatching { Model.again(this@ModelJob, Model.FROM, { go }) { p ->
                    if (first < 0) first = p else if (p > first) moved = true
                    val secs = (System.nanoTime() - began) / 1e9; val left = if (secs > 8 && p > first + .01f) words((1 - p) * secs / (p - first)) else null
                    Model.tell { if (go) { Model.progress = p; Model.waiting = false; Model.left = left } }
                    if (go) show("${(p * Model.all / 1_000_000).toInt()} of ${Model.all / 1_000_000} MB" + (left?.let { ", $it" } ?: ""), p)
                } }.exceptionOrNull()
                if (failed == null || failed is Model.NoRoom) break
                Log.w("Tingdong", "model, try $tries", failed); tries = if (moved) 1 else tries + 1
                if (go) Thread.sleep(minOf(20_000L, 1500L shl tries))
            }
            val why = failed; val stopped = !go; Model.busy = false
            note.cancel(2)
            Model.tell {
                if (stopped) return@tell
                Model.left = null; Model.check(this)
                if (why == null) { Model.progress = null; Model.waiting = false } else if (why is Model.NoRoom) { Model.progress = null; Model.problem = "There isn't enough room on the phone. The speech model needs ${why.need / 1_000_000 + 1} MB more." } else Model.waiting = true
            }
            if (!stopped) jobFinished(job, why != null && why !is Model.NoRoom)
        }
        return true
    }
    /** The connection is gone, or Android wants it to stop for now. True has it started again when it can go on. */
    override fun onStopJob(job: JobParameters): Boolean {
        go = false; Model.busy = false; note.cancel(2)
        val byUser = job.stopReason == JobParameters.STOP_REASON_USER || job.stopReason == JobParameters.STOP_REASON_CANCELLED_BY_APP
        Model.tell { Model.left = null; if (byUser) { Model.progress = null; Model.waiting = false } else Model.waiting = true }
        return !byUser
    }
    private fun words(secs: Double) = when { secs < 60 -> "less than a minute left"; secs < 5400 -> (secs / 60).toInt().let { if (it <= 1) "about a minute left" else "about $it minutes left" }; else -> "about ${Math.round(secs / 3600)} hours left" }
}
