import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { play } from './audio'
import { palNames, pals, type PalName } from './scenes'
import { dayKey, useStore, today } from './store'
import { Art } from './ui'

const LOOKS: Record<PalName, string[]> = { cat: ['cat_hello', 'cat_noodles', 'cat_sing', 'cat_brush', 'cat_umbrella'], panda: ['panda_hello', 'panda_cheer', 'panda_shy'], goose: ['goose_hello', 'goose_horn', 'goose_shades'] }
/** One of the three keeps you company. Tap it and it says something, in Chinese. */
export function Pal({ who }: { who?: PalName }) {
  const day = useStore((s) => today(s)), all = Object.keys(LOOKS) as PalName[], turn = [...dayKey()].reduce((a, c) => a + c.charCodeAt(0), 0)
  const [n, setN] = useState(0), [on, setOn] = useState(false), gone = useRef<ReturnType<typeof setTimeout>>(undefined), name = who ?? all[(turn + Math.floor(n / 4)) % 3]
  const look = LOOKS[name][(n + (day.xp ? 1 : 0)) % LOOKS[name].length], line = pals[name][Math.max(0, n - 1) % pals[name].length]
  useEffect(() => () => clearTimeout(gone.current), [])
  const poke = () => { const k = n + 1, who2 = who ?? all[(turn + Math.floor(k / 4)) % 3]; setN(k); setOn(true); void play(pals[who2][(k - 1) % pals[who2].length].a); clearTimeout(gone.current); gone.current = setTimeout(() => setOn(false), 5000) }
  return <div className="pal"><button aria-label={`${palNames[name]}. Tap to hear something`} onClick={poke}><motion.span key={n} initial={n ? { y: 0 } : false} animate={{ y: n ? [0, -9, 0] : 0 }} transition={{ duration: 0.32, ease: 'easeOut' }}><Art name={look} /></motion.span></button>
    <AnimatePresence>{on && <motion.p className="pal-says" role="status" key={n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: 0.18 }}><b lang="zh-CN">{line.t.join('')}</b><i>{line.p.join(' ').replace(/ ([，。？！])/g, '$1').replace('，', ', ').replace('。', '.').replace(/！/g, '!').replace('？', '?')}</i><small>{line.en}</small></motion.p>}</AnimatePresence>
    {!on && <p className="pal-name">{palNames[name]} says hi</p>}</div>
}
