/** What the app says after an answer. It names what actually happened, and never praises for nothing. */
const RIGHT = ['Spot on.', 'Exactly right.', 'You knew that one.', 'Yes!', 'That’s it.', '对了！ Right.', '很好！ Very good.', 'Clean answer.', 'Got it.', '没错！ No mistake.']
const HARD = ['That was a hard one, and you had it.', 'No choices, no hints, still right.', 'From memory. That one counts.']
const MISS = ['Not this time.', 'Close. Have another look.', 'This one isn’t yours yet.', 'Good one to miss now.']
const RUNS: Record<number, string> = { 3: 'Three in a row.', 5: 'Five in a row!', 8: 'Eight straight. You’re warm.', 10: 'Ten in a row! 太好了！', 15: 'Fifteen. 真厉害！', 20: 'Twenty in a row. Wow.' }
export function praise(ok: boolean, o: { run: number; n: number; hard?: boolean; fixed?: string; apart?: [string, string]; back?: boolean }) {
  if (!ok) return MISS[o.n % MISS.length]
  if (o.fixed) return `${o.fixed} is off your mistakes list.`
  if (o.apart) return `You told ${o.apart[0]} and ${o.apart[1]} apart.`
  if (o.back) return 'You missed it before. Not now.'
  if (RUNS[o.run]) return RUNS[o.run]
  return o.hard ? HARD[o.n % HARD.length] : RIGHT[o.n % RIGHT.length]
}
export const verdictOn = (pct: number) => (pct === 100 ? 'Every single one.' : pct >= 85 ? 'You own most of these.' : pct >= 70 ? 'Solid. A few to tidy up.' : pct >= 50 ? 'Over halfway. The rest will come.' : 'Now you know what to work on.')
