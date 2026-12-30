import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { words } from '../content'
import { set, useStore, type Clip } from '../store'
import { addCards } from '../store'
import { Button, Icon, Sub, tilt } from '../ui'
import { clock, parseYouTube, videos, type Video } from '../videos'
import { WordSheet } from './Words'

type Player = { getCurrentTime(): number; seekTo(t: number, a: boolean): void; playVideo(): void; destroy(): void; getVideoData?(): { title?: string } }
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => Player }; onYouTubeIframeAPIReady?: () => void } }
let api: Promise<void> | null = null
const loadApi = () => (api ??= new Promise<void>((ok, no) => {
  if (window.YT?.Player) return ok()
  window.onYouTubeIframeAPIReady = () => ok()
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; s.remove(); no(new Error('offline')) }; document.head.append(s)
}))

export function Watch({ onBack }: { onBack: () => void }) {
  const clips = useStore((s) => s.clips), notes = useStore((s) => s.notes)
  const [open, setOpen] = useState<string | null>(null), [url, setUrl] = useState(''), [bad, setBad] = useState(false)
  const add = (e: React.FormEvent) => {
    e.preventDefault(); const id = parseYouTube(url); setBad(!id); if (!id) return
    if (!videos.some((v) => v.id === id) && !clips.some((c) => c.id === id)) set({ clips: [{ id, title: 'My video' }, ...clips] })
    setUrl(''); setOpen(id)
  }
  if (open) return <Viewer id={open} key={open} video={videos.find((v) => v.id === open)} clip={clips.find((c) => c.id === open)} back={() => setOpen(null)} />
  const row = (id: string, title: string, sub: string, i: number) => <motion.button key={id} className="clip" whileTap={{ scale: 0.97 }} onClick={() => setOpen(id)}>
    <span className="thumb" style={tilt(i)}><img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" /><i><Icon n="play" fill size={20} /></i></span>
    <span><b>{title}</b><small>{sub}</small>{!!notes[id]?.length && <em className="scrawl">{notes[id].length} note{notes[id].length > 1 ? 's' : ''}</em>}</span></motion.button>
  return <Sub title="Lesson videos" art="today" note="Videos from YouTube, with your notes beside them." onBack={onBack}>
    <form className="add" onSubmit={add}><label htmlFor="yt">Add any YouTube video</label><div><input id="yt" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a link" inputMode="url" aria-invalid={bad} /><button aria-label="Add video"><Icon n="plus" /></button></div>{bad && <p className="err">That doesn't look like a YouTube link. Copy it from the video's Share button.</p>}</form>
    {clips.length > 0 && <><h2>Yours</h2><div className="clips">{clips.map((c, i) => row(c.id, c.title, 'Added by you', i))}</div></>}
    <h2>Picked for this course</h2><div className="clips">{videos.map((v, i) => row(v.id, v.title, `${v.by}, ${v.mins} min, ${v.level}`, i))}</div></Sub>
}

function Viewer({ id, video, clip, back }: { id: string; video?: Video; clip?: Clip; back: () => void }) {
  const box = useRef<HTMLDivElement>(null), player = useRef<Player | null>(null), [state, setState] = useState<'load' | 'ok' | 'offline' | 'blocked'>('load')
  const [t, setT] = useState(0), [text, setText] = useState(''), [stamp, setStamp] = useState<number | null>(null), [word, setWord] = useState<string | null>(null)
  const mine = useStore((s) => s.notes[id]) ?? [], cards = useStore((s) => s.cards)
  useEffect(() => {
    let live = true, p: Player | null = null
    const el = document.createElement('div'); box.current?.append(el)
    loadApi().then(() => {
      if (!live) return
      p = new window.YT!.Player(el, { videoId: id, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, cc_load_policy: 1, origin: location.origin },
        events: { onReady: () => { if (!live) return; player.current = p; setState('ok'); const title = p?.getVideoData?.().title; if (clip && title && title !== clip.title) set((s) => ({ clips: s.clips.map((c) => (c.id === id ? { ...c, title } : c)) })) }, onError: () => live && setState('blocked') } })
    }, () => live && setState('offline'))
    const tick = setInterval(() => player.current && setT(player.current.getCurrentTime() || 0), 500)
    return () => { live = false; clearInterval(tick); try { p?.destroy() } catch { /* frame already gone */ } player.current = null; box.current?.replaceChildren() }
  }, [id])
  const seek = (s: number) => { player.current?.seekTo(s, true); player.current?.playVideo(); box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const save = () => { if (!text.trim()) return; const n = { id: crypto.randomUUID?.() ?? String(Date.now()), at: Math.floor(stamp ?? t), text: text.trim() }; set((s) => ({ notes: { ...s.notes, [id]: [...(s.notes[id] ?? []), n].sort((a, b) => a.at - b.at) } })); setText(''); setStamp(null) }
  const chips = (video?.words ?? []).filter((h) => words[h]), fresh = chips.filter((h) => !cards[h])
  return <div className="page viewer">
    <button className="back" onClick={back}><Icon n="back" /> All videos</button>
    <div className="player" ref={box} />
    {state === 'offline' && <p className="err">Couldn't reach YouTube. Your notes still work, and the video will load once you're online.</p>}
    {state === 'blocked' && <p className="err">This video can't be played inside other apps. <a href={`https://youtu.be/${id}`} target="_blank" rel="noreferrer">Open it on YouTube</a></p>}
    <h1>{video?.title ?? clip?.title ?? 'My video'}</h1>{video && <p className="by">{video.by}, {video.level}</p>}
    <section className="jot"><h2>My notes</h2>
      <textarea value={text} onFocus={() => stamp === null && setStamp(t)} onChange={(e) => setText(e.target.value)} placeholder="Something worth keeping…" rows={2} aria-label="New note" />
      <Button disabled={!text.trim()} icon="plus" onClick={save}>{`Save at ${clock(stamp ?? t)}`}</Button>
      <ul>{mine.map((n) => <li key={n.id}><button className="time" onClick={() => seek(n.at)}>{clock(n.at)}</button><p>{n.text}</p><button className="bin" aria-label="Delete note" onClick={() => set((s) => ({ notes: { ...s.notes, [id]: s.notes[id].filter((x) => x.id !== n.id) } }))}><Icon n="trash" size={18} /></button></li>)}</ul></section>
    {video && <section className="study"><h2>Study notes</h2><p className="hint">{video.source === 'captions' ? 'Written from this video’s subtitles. Tap a time to jump there.' : 'Background on the topic, to read before you watch.'}</p>
      <ul>{video.notes.map((n) => <li key={n.zh}>{n.t !== undefined && <button className="time" onClick={() => seek(n.t!)}>{clock(n.t)}</button>}<div><b lang="zh-CN">{n.zh}</b><p>{n.en}</p></div></li>)}</ul></section>}
    {chips.length > 0 && <section><h2>Words to listen for</h2><div className="chips">{chips.map((h) => <button className="chip" key={h} onClick={() => setWord(h)}><b lang="zh-CN">{h}</b>{words[h].g.split(/[;,]/)[0]}</button>)}</div>
      {fresh.length > 0 && <button className="pill" onClick={() => addCards(fresh)}><Icon n="plus" size={18} /> Add {fresh.length} to my flashcards</button>}</section>}
    {clip && <button className="later" onClick={() => { set((s) => ({ clips: s.clips.filter((c) => c.id !== id) })); back() }}>Remove this video</button>}
    <WordSheet h={word} onClose={() => setWord(null)} />
  </div>
}
