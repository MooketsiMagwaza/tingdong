/** What the page lets you try. The lines are made up, and `say` names the clip in public/say. */
export type Word = [zh: string, pinyin: string, meaning: string, course?: 1]
export const lines: { say: string; words: Word[]; en: string }[] = [
  { say: 'line1', words: [['老板', 'lǎobǎn', 'boss, shop owner'], ['，', '', ''], ['牛肉面', 'niúròumiàn', 'beef noodles'], ['多少', 'duōshao', 'how much, how many', 1], ['钱', 'qián', 'money', 1], ['？', '', '']], en: 'Boss, how much are the beef noodles?' },
  { say: 'line2', words: [['十五', 'shíwǔ', 'fifteen', 1], ['块', 'kuài', 'yuan, as people say it', 1], ['，', '', ''], ['要', 'yào', 'to want', 1], ['辣椒', 'làjiāo', 'chilli'], ['吗', 'ma', 'turns it into a question', 1], ['？', '', '']], en: 'Fifteen. Do you want chilli?' },
  { say: 'line3', words: [['多', 'duō', 'much, more', 1], ['放', 'fàng', 'to put in'], ['一点儿', 'yìdiǎnr', 'a little', 1], ['，', '', ''], ['谢谢', 'xièxie', 'thank you', 1], ['！', '', '']], en: 'Put in a little more, thank you!' },
]
export type Question = { ask: string; say?: string; zh?: string; options: string[]; right: number; why: string }
export const questions: Question[] = [
  { ask: 'Listen. Which tone is it?', say: 'ma3', options: ['mā, high', 'má, rising', 'mǎ, low', 'mà, falling'], right: 2, why: 'mǎ dips low. With this tone it means horse.' },
  { ask: 'Listen. What does it mean?', say: 'xiexie', options: ['Hello', 'Thank you', 'Goodbye', 'Sorry'], right: 1, why: '谢谢, xièxie: thank you.' },
  { ask: 'Which one is water?', options: ['火', '木', '水', '人'], right: 2, why: '水, shuǐ. The middle stroke is the stream, with drops on both sides.' },
  { ask: 'How do you say “I drink tea”?', options: ['我喝茶', '我吃饭', '你喝茶', '我看书'], right: 0, why: '我 I, 喝 drink, 茶 tea. The same order as in English.' },
  { ask: 'Somebody asks you this. What do they want to know?', say: 'tea', zh: '你想喝茶还是喝咖啡？', options: ['Where you live', 'Tea or coffee', 'What time it is', 'How old you are'], right: 1, why: '还是, háishi, is the “or” of a question.' },
]
export const characters = [
  { c: '你', p: 'nǐ', g: 'you', hook: '亻 person and 尔, an old word for you.' },
  { c: '好', p: 'hǎo', g: 'good', hook: '女 woman and 子 child. What could be better?' },
  { c: '听', p: 'tīng', g: 'to listen', hook: '口 mouth and 斤 axe. Stop talking, then listen.' },
  { c: '懂', p: 'dǒng', g: 'to understand', hook: '忄 heart, and 董 for the sound. The heart gets it.' },
  { c: '吃', p: 'chī', g: 'to eat', hook: '口 mouth and 乞 beg: feed me!' },
  { c: '茶', p: 'chá', g: 'tea', hook: 'A 人 person between 艹 leaves and 木 tree, picking tea.' },
]
