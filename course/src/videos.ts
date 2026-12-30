export type VideoNote = { t?: number; zh: string; en: string }
export type Video = { id: string; title: string; by: string; mins: number; level: string; unit: number; words: string[]; source: 'captions' | 'topic'; notes: VideoNote[] }

/** `captions`: written from the video's own subtitles, with times. `topic`: a primer on the subject, not a summary of the video. */
export const videos: Video[] = [
  { id: 'ZsA4rJ8Lmcc', title: 'All four tones, explained', by: 'ChineseFor.Us', mins: 10, level: 'Start here', unit: 1, source: 'topic', words: ['妈妈', '好', '是', '不', '人'], notes: [
    { zh: '妈 mā', en: 'First tone: high and level, like holding a note.' },
    { zh: '人 rén', en: 'Second tone: rises, like asking “huh?”' },
    { zh: '好 hǎo', en: 'Third tone: low. It only dips and rises when said alone.' },
    { zh: '是 shì', en: 'Fourth tone: falls fast, like a firm “no!”' },
    { zh: '你好 → ní hǎo', en: 'Two third tones in a row: the first one is said as a second tone.' } ] },
  { id: 'McZW0iDsZns', title: 'Introduce yourself', by: 'ChineseFor.Us', mins: 9, level: 'HSK 1', unit: 1, source: 'topic', words: ['我', '叫', '是', '什么', '名字', '高兴'], notes: [
    { zh: '我叫…', en: 'I’m called… Follow it with your full name or first name.' },
    { zh: '我是…人', en: 'I’m from… Put the country before 人: 中国人.' },
    { zh: '你叫什么名字？', en: 'The question word stays where the answer would go.' } ] },
  { id: 'RuPJrrFgtM0', title: 'How to greet people', by: 'Harbin Mandarin', mins: 6, level: 'HSK 1', unit: 1, source: 'topic', words: ['你', '您', '好', '再见', '谢谢', '老师'], notes: [
    { zh: '您好', en: 'The polite hello, for elders, customers and strangers.' },
    { zh: '老师好', en: 'Title plus 好 is a natural greeting. No 你 needed.' },
    { zh: '早上好 / 晚上好', en: 'Good morning, good evening.' } ] },
  { id: 'rbLlUXT72C4', title: '我的家 · My home', by: 'Mandarin Click', mins: 4, level: 'HSK 1', unit: 4, source: 'topic', words: ['家', '房间', '桌子', '椅子', '有', '在'], notes: [
    { zh: '我家有…', en: 'Place first, then 有, then what is there.' },
    { zh: '…在桌子上', en: 'Thing first, then 在, then where it is.' },
    { zh: '房间里有一个桌子。', en: 'Listen for 里 and 上 after the noun. They carry “in” and “on”.' } ] },
  { id: 'MYQrQvbR8Vk', title: '我的一天 · My daily routine', by: 'Chinese Daily Podcast', mins: 9, level: 'HSK 1–2', unit: 6, source: 'captions', words: ['起床', '早饭', '上班', '地铁', '中午', '晚饭', '睡觉', '有时'], notes: [
    { t: 70, zh: '你一般早上几点起床？', en: 'The first question: when do you usually get up? 一般 means usually.' },
    { t: 97, zh: '没有时间吃早饭', en: 'Wang Yu skips breakfast. 没有时间 + verb: no time to do something.' },
    { t: 116, zh: '六点半就起床了', en: 'Li Ming is up by 6:30. 就 hints that this is early.' },
    { t: 156, zh: '我的家离公司有一点远', en: 'A 离 B 远: distance between two places. He drives, she takes the metro.' },
    { t: 196, zh: '第一件事就是打开电脑', en: 'What happens first at work. 第一件事 is the first thing.' },
    { t: 224, zh: '中午怎么吃饭？', en: 'Lunch: she orders in, he goes to a small restaurant nearby.' },
    { t: 335, zh: '我很喜欢吃妈妈做的菜', en: '妈妈做的菜: the dishes Mum makes. 的 turns a whole phrase into a description.' },
    { t: 431, zh: '早点睡', en: 'She plans to sleep earlier, then loses track of time with the TV or her phone.' },
    { t: 511, zh: '你早上几点起床？', en: 'They turn the question to you. Answer out loud before you move on.' } ] },
  { id: 'l5eMUEGHv5Y', title: 'Slow, real-life Chinese', by: 'Chilling Chinese', mins: 4, level: 'HSK 1–2', unit: 13, source: 'topic', words: ['听', '说', '慢', '再', '懂'], notes: [
    { zh: '先听，不看', en: 'First time through, listen without reading.' },
    { zh: '再听一次', en: 'Second time, pause after each line and repeat it.' },
    { zh: '我听懂了', en: 'I understood. Write down the lines where you couldn’t say this.' } ] },
  { id: 'SiE6nz7FQt8', title: 'HSK 2 listening test', by: 'Mandarin Click', mins: 11, level: 'HSK 2', unit: 23, source: 'topic', words: ['考试', '题', '开始', '听', '对', '错'], notes: [
    { zh: '谁？哪儿？几点？', en: 'Read the choices first. They tell you what kind of detail to listen for.' },
    { zh: '不是…，是…', en: 'The first thing you hear is often the wrong answer. Wait for the correction.' },
    { zh: '但是', en: 'What follows 但是 usually holds the answer.' } ] },
]
export const parseYouTube = (s: string) => s.trim().match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?:[?&#/]|$)/)?.[1] ?? null
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
