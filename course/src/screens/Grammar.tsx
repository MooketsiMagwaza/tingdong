import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { build, hear, shuffle, type Exercise } from '../lesson'
import { grammar, type Grammar } from '../more'
import { reached, useStore } from '../store'
import { nodes, words } from '../content'
import { Button, Icon, Ruby, Say, Seg, Sub } from '../ui'
import type { Go } from '../App'

const drill = (list: Grammar[]): Exercise[] => shuffle(list.flatMap((g) => g.eg.map((s, i) => (i % 3 === 2 ? hear(s, Math.random) : build(s, Math.max(3, g.u), Math.random)))))
/** The sentence with the English of every word right under it, so the order can be seen. */
function Built({ s, own = {} }: { s: Grammar['eg'][number]; own?: Record<string, string> }) {
  return <div className="built">{s.t.map((t, i) => /[，。？！、]/.test(t) ? null : <span key={i}><small>{s.p[i]}</small><b lang="zh-CN">{t}</b><i>{own[t] ?? GLOSS[t] ?? ((words[t]?.g ?? '').split(/[;,(]/)[0].replace(/^to (?=[a-z])/, '').trim() || '–')}</i></span>)}</div>
}
/** What these small words do. Their dictionary entries are too long to stand under a sentence. */
const GLOSS: Record<string, string> = { 的: '’s', 了: 'done', 吗: '?', 呢: 'and?', 吧: 'shall we', 个: '(unit)', 本: '(unit)', 件: '(unit)', 杯: 'cup', 得: 'how:', 地: '-ly', 着: '(stays)', 过: 'ever', 很: 'is (very)', 不: 'not', 没: 'didn’t', 在: 'at', 是: 'is', 比: 'than', 给: 'for', 跟: 'with', 离: 'away from', 从: 'from', 到: 'to', 都: 'all', 也: 'also', 最: 'most', 别: 'don’t', 会: 'can', 可以: 'may', 要: 'want', 想: 'would like', 一下: 'a moment', 这: 'this', 那: 'that', 就: 'then', 吃饭: 'eat', 看书: 'read', 慢慢: 'slowly', 小波: 'Xiaobo', 打: 'make' }
/** The same small word does another job in these patterns. */
const HERE: Record<string, Record<string, string>> = { '…了 (new)': { 了: 'now' }, '太…了': { 了: '!' }, '在 + verb': { 在: '-ing' }, '要…了': { 要: 'about to', 了: '!', 快: 'soon' }, '是…的': { 是: '(it was)', 的: '(that)' }, '别 + verb': { 了: 'any more' }, 'Verb + 来 / 去': { 了: 'done' }, 'How + verb': { 的: '(that)', 坐: 'by' }, '…吧': { 是: 'are', 吧: 'right?' } }
export const Point = ({ g }: { g: Grammar }) => <>{g === grammar[0] && <Basics />}<p className="form" lang="zh-CN">{g.form}</p><p>{g.tip}</p>{g.eg.map((s) => <div className="example eg" key={s.a}><Built s={s} own={HERE[g.title]} /><p>{s.en}</p><Say small a={s.a} label="Example" /></div>)}<p>{g.why}</p>
  <div className="slipped"><p><Icon n="close" size={18} /><s lang="zh-CN">{g.slip.wrong}</s></p><p><Icon n="check" size={18} /><b lang="zh-CN">{g.slip.right}</b></p><small>{g.slip.note}</small></div></>
/** Five things that hold for every sentence. Shown before the first pattern, and always on top of the grammar page. */
export const Basics = () => <section className="basics"><h3>How a Chinese sentence works</h3><div className="built big">{[['我', 'I', 'who'], ['明天', 'tomorrow', 'when'], ['在家', 'at home', 'where'], ['看', 'read', 'does'], ['书', 'book', 'what']].map(([h, en, r]) => <span key={h}><small>{r}</small><b lang="zh-CN">{h}</b><i>{en}</i></span>)}</div>
  <ol><li><b>Order is everything.</b> Who, when, where, does, what. Time and place come before the action.</li><li><b>Words never change.</b> 看 is read, reads, reading and read. Small words such as 了 and 在 say the rest.</li><li><b>No “a” or “the”</b>, and no -s for more than one. 书 is a book, the book or books.</li><li><b>Asking changes nothing.</b> Add 吗 at the end, or put the question word where the answer will be.</li><li><b>“Is” is only for things.</b> 我是学生, but 我很忙.</li></ol></section>
export function GrammarPage({ go, onBack }: { go: Go; onBack: () => void }) {
  const at = useStore((s) => nodes[reached(s)].unit), [lv, setLv] = useState<1 | 2>(at > 15 ? 2 : 1), [open, setOpen] = useState(''), list = grammar.filter((g) => (g.u <= 15 ? 1 : 2) === lv), met = grammar.filter((g) => g.u <= at)
  return <Sub title="Grammar" art="blocks" note="Chinese words never change their endings. Order does all the work." onBack={onBack}>
    <Button icon="check" onClick={() => go({ t: 'quizrun', plan: { name: 'Grammar', pool: [], skills: [], count: 10, fixed: drill(met.slice(-14)).slice(0, 10), step: 'quiz' } })}>Build ten sentences</Button>
    <details className="basics-fold" open={at === 1}><summary>How a Chinese sentence works</summary><Basics /></details>
    <Seg label="Level" value={lv} options={[[1, 'HSK 1'], [2, 'HSK 2']]} onPick={setLv} />
    <ul className="fold">{list.map((g) => { const id = g.u + g.title, on = open === id; return <motion.li layout="position" key={id} className={on ? 'on' : ''}><button aria-expanded={on} onClick={() => setOpen(on ? '' : id)}><b>{g.title}</b><small>{g.name}</small><motion.i animate={{ rotate: on ? 90 : 0 }}><Icon n="arrow" size={20} /></motion.i></button>
      <AnimatePresence initial={false}>{on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}><div className="fold-in"><Point g={g} /><button className="pill" onClick={() => go({ t: 'quizrun', plan: { name: g.name, pool: [], skills: [], count: 9, fixed: drill([g]) } })}>Build these</button></div></motion.div>}</AnimatePresence></motion.li> })}</ul></Sub>
}
