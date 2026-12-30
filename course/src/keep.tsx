import { answer, decide, useOffline } from './offline'
import { phone } from './phone'
import { Icon } from './ui'

/** In a browser: asks once whether the course may be kept on the device, then shows how far that is. The app has everything already. */
export function Keep() {
  const { have, all, state } = useOffline(), said = answer()
  if (phone || !import.meta.env.PROD || !('serviceWorker' in navigator) || said === 'no' || (said && (state !== 'saving' || have >= all))) return null
  if (said) return <section className="keep"><p>Saving the course on this device. You can go on studying.</p><div className="offline-bar" role="progressbar" aria-valuenow={Math.floor((have / Math.max(1, all)) * 100)} aria-label="Saved on this device"><i style={{ scale: `${have / Math.max(1, all)} 1` }} /></div></section>
  return <section className="keep"><h2>Keep it on this device?</h2><p>Saves the sounds and pictures in the background, about 38 MB. Then the course works without internet.</p>
    <div className="row"><button className="pill" onClick={() => decide(true)}><Icon n="plus" size={18} /> Save it</button><button className="pill" onClick={() => decide(false)}>Not now</button></div><small>Your progress is always kept in this browser. No account.</small></section>
}
