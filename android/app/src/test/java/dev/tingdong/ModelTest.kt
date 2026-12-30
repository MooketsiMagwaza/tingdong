package dev.tingdong

import com.sun.net.httpserver.HttpServer
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import java.io.File
import java.net.InetSocketAddress
import java.nio.file.Files
import java.security.MessageDigest

/** Against a small server of its own that can break off, forget about ranges or send the wrong thing. */
class ModelTest {
    private val body = ByteArray(300_000) { (it * 31 % 251).toByte() }
    private val to = Files.createTempDirectory("model").toFile()
    private val asked = mutableListOf<String?>()
    private var cut = false; private var ranges = true; private var send = body
    private lateinit var server: HttpServer
    private val from get() = "http://127.0.0.1:${server.address.port}/"
    private val part = Model.Part("a.onnx", body.size.toLong(), MessageDigest.getInstance("SHA-256").digest(body).joinToString("") { "%02x".format(it) })

    @Before fun start() {
        server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/") { x ->
            val r = x.requestHeaders.getFirst("Range"); asked += r
            val at = if (ranges && r != null) r.removePrefix("bytes=").removeSuffix("-").toInt() else 0
            x.sendResponseHeaders(if (at > 0) 206 else 200, (send.size - at).toLong())
            runCatching { x.responseBody.write(send, at, if (cut) 100_000 else send.size - at); if (cut) x.responseBody.flush() }
            x.close()
        }
        server.start()
    }
    @After fun stop() { server.stop(0); to.deleteRecursively() }
    private fun get() = Model.get(to, listOf(part), from) {}
    private fun assertThere() = assertArrayEquals(body, File(to, "a.onnx").readBytes())

    @Test fun arrivesOnce() { get(); assertThere(); get(); assertEquals(1, asked.size); assertFalse(File(to, "a.onnx.part").exists()) }
    @Test fun goesOnAfterACut() {
        cut = true; val why = runCatching { get() }.exceptionOrNull(); assertNotNull(why)
        val had = File(to, "a.onnx.part").length(); assertTrue("kept $had, $why", had in 1 until body.size); assertFalse(File(to, "a.onnx").exists())
        cut = false; get(); assertThere(); assertEquals("bytes=$had-", asked.last())
    }
    @Test fun stopsWhenTold() {
        assertTrue(runCatching { Model.get(to, listOf(part), from, { File(to, "a.onnx.part").length() < 60_000 }) {} }.isFailure)
        val had = File(to, "a.onnx.part").length(); assertTrue("kept $had", had in 1 until body.size); get(); assertThere(); assertEquals("bytes=$had-", asked.last())
    }
    @Test fun startsAgainWithoutRanges() { File(to, "a.onnx.part").writeBytes(ByteArray(500)); ranges = false; get(); assertThere() }
    @Test fun wrongFileIsThrownAway() { send = body.copyOf().also { it[7] = 0 }; assertTrue(runCatching { get() }.isFailure); assertTrue(to.list()!!.isEmpty()); send = body; get(); assertThere() }
    @Test fun saysHowFar() { val seen = mutableListOf<Float>(); Model.get(to, listOf(part), from) { seen += it }; assertEquals(1f, seen.last()); assertEquals(seen.sorted(), seen) }
}
