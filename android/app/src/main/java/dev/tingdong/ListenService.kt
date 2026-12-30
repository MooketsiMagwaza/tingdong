package dev.tingdong

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.Translator
import com.google.mlkit.nl.translate.TranslatorOptions
import com.k2fsa.sherpa.onnx.EndpointConfig
import com.k2fsa.sherpa.onnx.EndpointRule
import com.k2fsa.sherpa.onnx.OnlineModelConfig
import com.k2fsa.sherpa.onnx.OnlineRecognizer
import com.k2fsa.sherpa.onnx.OnlineRecognizerConfig
import com.k2fsa.sherpa.onnx.OnlineTransducerModelConfig
import kotlin.concurrent.thread
import kotlin.math.abs

/** Hears what the phone is playing, writes it down as Chinese and translates it, all on the phone. */
class ListenService : Service() {
    private val main = Handler(Looper.getMainLooper())
    private var projection: MediaProjection? = null
    private var worker: Thread? = null
    private var translator: Translator? = null
    private var overlay: Overlay? = null
    @Volatile private var alive = false

    override fun onBind(i: Intent?) = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == STOP || i == null) { stopSelf(); return START_NOT_STICKY }
        if (alive) return START_NOT_STICKY
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("live", "Listening", NotificationManager.IMPORTANCE_LOW))
        val stop = PendingIntent.getService(this, 1, Intent(this, ListenService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)
        val open = PendingIntent.getActivity(this, 2, Intent(this, MainActivity::class.java).putExtra("captions", true), PendingIntent.FLAG_IMMUTABLE)
        val note = Notification.Builder(this, "live").setSmallIcon(R.drawable.note).setContentTitle("Tingdong is listening").setContentText("Nothing you watch leaves your phone.")
            .setContentIntent(open).addAction(Notification.Action.Builder(null, "Stop", stop).build()).setOngoing(true).build()
        try {
            startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
            @Suppress("DEPRECATION") val data = i.getParcelableExtra<Intent>("data") ?: error("no permission result")
            projection = getSystemService(MediaProjectionManager::class.java).getMediaProjection(i.getIntExtra("code", Activity.RESULT_CANCELED), data).also {
                it!!.registerCallback(object : MediaProjection.Callback() { override fun onStop() { stopSelf() } }, main)
            }
        } catch (e: Exception) { Log.e(TAG, "start", e); Live.problem = "Android didn't allow listening. Tap Start and choose to share the entire screen."; stopSelf(); return START_NOT_STICKY }
        alive = true
        Live.lines.clear(); Live.partial = ""; Live.blocked = false; Live.microphone = false; Live.paused = false; Live.problem = null; Live.running = true; Live.loading = true
        Live.load(this); overlay = Overlay(this).also { it.show() }
        prepareTranslator()
        worker = thread(name = "listen") { runCatching { listen() }.onFailure { e -> Log.e(TAG, "listen", e); main.post { Live.problem = "Listening stopped: ${e.message}"; stopSelf() } } }
        return START_NOT_STICKY
    }

    private var ready = false
    private fun prepareTranslator() {
        val t = Translation.getClient(TranslatorOptions.Builder().setSourceLanguage(TranslateLanguage.CHINESE).setTargetLanguage(TranslateLanguage.ENGLISH).build()); translator = t
        t.downloadModelIfNeeded(DownloadConditions.Builder().build())
            .addOnSuccessListener { ready = true; Live.lines.filter { it.en == null }.forEach(::translate) }
            .addOnFailureListener { Log.e(TAG, "translator", it); Live.problem = "English needs one download first. Connect to the internet, then restart." }
    }
    private fun translate(l: Line) { if (ready) translator?.translate(l.zh)?.addOnSuccessListener { l.en = it }?.addOnFailureListener { l.en = "—" } }

    @SuppressLint("MissingPermission")
    private fun recorder(mic: Boolean): AudioRecord {
        val format = AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_FLOAT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_IN_MONO).build()
        val b = AudioRecord.Builder().setAudioFormat(format).setBufferSizeInBytes(RATE * 4 * 3)
        if (mic) b.setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION)
        else b.setAudioPlaybackCaptureConfig(AudioPlaybackCaptureConfiguration.Builder(projection!!).addMatchingUsage(AudioAttributes.USAGE_MEDIA).addMatchingUsage(AudioAttributes.USAGE_GAME).addMatchingUsage(AudioAttributes.USAGE_UNKNOWN).build())
        return b.build().also { it.startRecording() }
    }

    private fun listen() {
        val dict = assets.open("dict.tsv").bufferedReader().useLines { Dict(it) }
        val dir = Model.folder(this)
        val model = OnlineModelConfig().apply { transducer = OnlineTransducerModelConfig().apply { encoder = "$dir/encoder.int8.onnx"; decoder = "$dir/decoder.onnx"; joiner = "$dir/joiner.int8.onnx" }; tokens = "$dir/tokens.txt"; numThreads = 2 }
        val asr = OnlineRecognizer(null, OnlineRecognizerConfig().apply {
            modelConfig = model; enableEndpoint = true; decodingMethod = "greedy_search"
            endpointConfig = EndpointConfig(EndpointRule(false, 2.0f, 0f), EndpointRule(true, 0.6f, 0f), EndpointRule(false, 0f, 20f))
        })
        val stream = asr.createStream(""); val sentences = Sentences(); val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        main.post { Live.loading = false }
        Log.i(TAG, "ready, ${dict.size} words")
        var mic = false; var rec = recorder(false); val buf = FloatArray(RATE / 10); var quiet = 0; var id = 0L; var shown = ""; var heard = 0; var busy = 0L
        try {
            while (alive) {
                if (Live.microphone != mic) { mic = Live.microphone; rec.stop(); rec.release(); rec = recorder(mic); quiet = 0 }
                val n = rec.read(buf, 0, buf.size, AudioRecord.READ_BLOCKING)
                if (n < 0) error("sound input $n")
                if (Live.paused) { quiet = 0; continue }
                var top = 0f; for (k in 0 until n) top = maxOf(top, abs(buf[k]))
                quiet = if (top < 0.0004f) quiet + 1 else 0
                // Five silent seconds while something is playing means the app refuses to be heard.
                if (!mic && quiet == 50 && audio.isMusicActive) main.post { Live.blocked = true }
                if (quiet == 0 && !mic && Live.blocked) main.post { Live.blocked = false }
                if (quiet > 30) continue
                val t = SystemClock.elapsedRealtime()
                stream.acceptWaveform(buf.copyOf(n), RATE)
                while (asr.isReady(stream)) asr.decode(stream)
                busy += SystemClock.elapsedRealtime() - t
                if (++heard % 100 == 0) { Log.i(TAG, "10 s of sound took $busy ms"); busy = 0 }
                val end = asr.isEndpoint(stream)
                for (s in sentences.feed(asr.getResult(stream).text, end)) {
                    val line = Line(++id, s, dict.split(s)); if (BuildConfig.DEBUG) Log.i(TAG, "line $s") // Never in a release: the log is not private.
                    main.post { Live.lines += line; while (Live.lines.size > 30) Live.lines.removeAt(0); translate(line) }
                }
                if (end) asr.reset(stream)
                val rest = sentences.rest.takeIf { it.any(::isHanzi) }.orEmpty()
                if (rest != shown) { shown = rest; main.post { Live.partial = rest } }
            }
        } finally { rec.stop(); rec.release(); stream.release(); asr.release() }
    }

    override fun onDestroy() {
        alive = false; Live.running = false; Live.loading = false; Live.partial = ""
        overlay?.hide(); worker?.join(1500); projection?.stop(); translator?.close(); main.removeCallbacksAndMessages(null)
        super.onDestroy()
    }
    companion object { const val STOP = "stop"; const val RATE = 16000; const val TAG = "Tingdong" }
}
