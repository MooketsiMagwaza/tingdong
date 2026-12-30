package dev.tingdong

import kotlin.math.ln

/** One dictionary entry. `level` is 1 or 2 when the word is taught in Manman, otherwise 0. */
data class Entry(val word: String, val pinyin: String, val meaning: String, val count: Int, val level: Int)

/** A piece of a sentence. `entry` is null for punctuation, Latin text and unknown characters. */
data class Piece(val text: String, val entry: Entry?)

/** Punctuation that belongs to the word before it, so that no row of a caption begins with a comma. */
fun closes(c: Char) = !c.isLetterOrDigit() && c !in "“‘《〈（(【「『"
fun List<Piece>.withPunctuation(): List<Pair<Piece, String>> {
    val out = ArrayList<Pair<Piece, String>>()
    for (p in this) {
        val tail = if (p.entry == null && out.isNotEmpty()) p.text.takeWhile { closes(it) && !isHanzi(it) } else ""
        if (tail.isNotEmpty()) out[out.lastIndex] = out.last().let { it.first to it.second + tail.trimEnd() }
        p.text.drop(tail.length).takeIf { it.isNotEmpty() }?.let { out += (if (tail.isEmpty()) p else Piece(it, null)) to "" }
    }
    return out
}

fun isHanzi(c: Char) = c in '\u4e00'..'\u9fff'

class Dict(rows: Sequence<String>) {
    private val words = HashMap<String, Entry>(150_000)
    private val total: Double
    init {
        var sum = 0.0
        for (r in rows) {
            val f = r.split('\t')
            if (f.size < 5) continue
            val e = Entry(f[0], f[1], f[2], f[3].toInt(), f[4].toInt())
            words[e.word] = e; sum += e.count + 1
        }
        total = sum
    }
    val size get() = words.size
    operator fun get(word: String) = words[word]

    /** Splits Chinese into the most likely words, judged by how common each one is in speech. */
    fun split(text: String): List<Piece> {
        val out = ArrayList<Piece>(); var i = 0
        while (i < text.length) {
            val from = i
            if (isHanzi(text[i])) { while (i < text.length && isHanzi(text[i])) i++; out += best(text.substring(from, i)) }
            else { while (i < text.length && !isHanzi(text[i])) i++; text.substring(from, i).trim().takeIf { it.isNotEmpty() }?.let { out += Piece(it, null) } }
        }
        return out
    }
    private fun best(s: String): List<Piece> {
        val score = DoubleArray(s.length + 1) { Double.NEGATIVE_INFINITY }; val back = IntArray(s.length + 1); score[0] = 0.0
        for (i in s.indices) for (n in 1..minOf(6, s.length - i)) {
            val e = words[s.substring(i, i + n)]
            if (e == null && n > 1) continue
            val v = score[i] + ln(((e?.count ?: 0) + 1) / total)
            if (v > score[i + n]) { score[i + n] = v; back[i + n] = i }
        }
        val out = ArrayDeque<Piece>(); var j = s.length
        while (j > 0) { val w = s.substring(back[j], j); out.addFirst(Piece(w, words[w])); j = back[j] }
        return out
    }
}

/** Cuts the recogniser's growing text into sentences without waiting for the speaker to pause. */
class Sentences {
    private var taken = 0
    var rest = ""; private set

    fun feed(all: String, ended: Boolean): List<String> {
        if (taken > all.length) taken = all.length
        val out = ArrayList<String>()
        while (true) {
            val open = all.substring(taken)
            val stop = open.indexOfFirst { it in "。？！?!." }
            val comma = if (open.length > 26) open.take(open.length - 4).indexOfLast { it in "，,、；" } else -1
            val cut = if (stop in 0 until open.length - 1) stop else if (stop < 0 && comma > 8) comma else break
            out += open.substring(0, cut + 1); taken += cut + 1
        }
        rest = all.substring(taken).trim()
        if (ended) { if (rest.isNotEmpty()) out += rest; rest = ""; taken = 0 }
        return out.map { it.trim() }.filter { s -> s.count(::isHanzi) >= 2 }
    }
}
