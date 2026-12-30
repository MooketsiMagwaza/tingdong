package dev.tingdong

import org.junit.Assert.*
import org.junit.Test
import java.io.File

class TextTest {
    private val dict = Dict(File("src/main/assets/dict.tsv").readLines().asSequence())
    private fun cut(s: String) = dict.split(s).joinToString(" ") { it.text }

    @Test fun splitsEverydaySpeech() {
        assertEquals("我们 一起 去 吃饭 吧", cut("我们一起去吃饭吧"))
        assertEquals("你 知道 他 在 哪里 吗", cut("你知道他在哪里吗"))
        assertEquals("今天 天气 真 好 ，", cut("今天天气真好， "))
        assertTrue(dict.split("这个网红绝绝子").any { it.text == "网红" && it.entry != null })
    }
    @Test fun usualReadings() {
        for ((w, p) in listOf("行" to "xíng", "长" to "cháng", "都" to "dōu", "吃饭" to "chīfàn", "女" to "nǚ")) assertEquals(p, dict[w]?.pinyin)
    }
    @Test fun pinyinAsInATextbook() {
        for ((w, p) in listOf("礼拜二" to "lǐbài'èr", "星期三" to "xīngqīsān", "女儿" to "nǚ'ér", "一月" to "yīyuè", "可爱" to "kě'ài", "北京" to "Běijīng", "天安门" to "Tiān'ānmén")) assertEquals(p, dict[w]?.pinyin)
    }
    @Test fun aWordThatPointsToAnotherHasItsMeaning() {
        assertEquals("Xī'ān", dict["西安"]?.pinyin); assertTrue(dict["西安"]!!.meaning.contains("Shaanxi"))
    }
    @Test fun punctuationStaysWithTheWordBeforeIt() {
        fun shown(s: String) = dict.split(s).withPunctuation().joinToString(" ") { it.first.text + it.second }
        assertEquals("今天 天气 真 好， 我们 走 吧！", shown("今天天气真好， 我们走吧！"))
        assertEquals("他 说： “ 好”。", shown("他说：“好”。")); assertEquals("我 用， OK 吗？", shown("我用，OK吗？"))
    }
    @Test fun cutsBeforeThePause() {
        val s = Sentences()
        assertEquals(emptyList<String>(), s.feed("你好。", false))
        assertEquals(listOf("你好。"), s.feed("你好。今天", false)); assertEquals("今天", s.rest)
        assertEquals(listOf("今天很冷"), s.feed("你好。今天很冷", true)); assertEquals("", s.rest)
        assertEquals(listOf("我们走吧"), s.feed("我们走吧", true))
    }
    @Test fun longSpeechBreaksAtACommaAndLatinIsIgnored() {
        assertEquals(1, Sentences().feed("我昨天跟朋友一起去那个新开的商场，买了很多衣服和鞋子还吃了火锅", false).size)
        assertEquals(emptyList<String>(), Sentences().feed("oh yeah baby", true))
    }
}
