package dev.tingdong

import android.app.Activity
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Bundle
import android.widget.ImageView

/** Debug builds only: stands in for a video app by playing test.wav, optionally refusing capture. */
class TestVideoActivity : Activity() {
    private var player: MediaPlayer? = null
    override fun onCreate(b: Bundle?) {
        super.onCreate(b); setContentView(ImageView(this).apply { setImageResource(R.drawable.video); scaleType = ImageView.ScaleType.CENTER_CROP })
        val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
        if (intent.getBooleanExtra("block", false)) attrs.setAllowedCapturePolicy(AudioAttributes.ALLOW_CAPTURE_BY_NONE)
        player = MediaPlayer().apply { setAudioAttributes(attrs.build()); assets.openFd("test.wav").use { setDataSource(it.fileDescriptor, it.startOffset, it.length) }; isLooping = true; prepare(); start() }
    }
    override fun onDestroy() { player?.release(); super.onDestroy() }
}
