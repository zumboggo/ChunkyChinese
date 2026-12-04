import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './activityTracker.css'

const activities = ['Flashcards', 'Audio', 'Episode'] as const
type Activity = typeof activities[number]
type Entry = { id: string; at: string; activity: Activity; difficulty: number; enjoyment: number; progress: number; notes: string }
const metrics = [
  { key: 'difficulty', label: 'Difficulty', low: 'Too easy', high: 'I want to give up', color: '#b66327' },
  { key: 'enjoyment', label: 'Enjoyment', low: 'Too boring', high: 'Completely compelling', color: '#297b70' },
  { key: 'progress', label: 'Sense of Progress', low: 'Did I learn anything?', high: 'I feel steady growth', color: '#7862b2' },
] as const
const storageKey = 'chunky-chinese-activity-checkins-v1'
function readEntries(): Entry[] {
  const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
  if (!Array.isArray(raw) || !raw.every(e => e && typeof e.id === 'string' && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at)) && activities.includes(e.activity) && typeof e.notes === 'string' && metrics.every(m => Number.isInteger(e[m.key]) && e[m.key] >= 1 && e[m.key] <= 10))) throw new Error('Saved check-ins could not be read.')
  return raw
}
function useEntries() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [now, setNow] = useState(() => Date.now())
  const [error, setError] = useState('')
  useEffect(() => {
    const refresh = () => { setNow(Date.now()); try { setEntries(readEntries()); setError('') } catch { setError('Saved check-ins could not be read. Your existing data has not been changed.') } }
    refresh()
    window.addEventListener('activity-checkins', refresh)
    window.addEventListener('storage', refresh)
    return () => { window.removeEventListener('activity-checkins', refresh); window.removeEventListener('storage', refresh) }
  }, [])
  return { entries, error, now }
}
export function ActivityTrackerButton({ defaultActivity = 'Flashcards' }: { defaultActivity?: Activity }) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  return <>
    <button type="button" onClick={() => { setSaved(false); setOpen(true) }} aria-label="Log activity" title="Log activity">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 20V10m8 10V4m8 16v-7"/></svg>
      <span className="nav-label">Check-in</span>
    </button>
    {saved && createPortal(<div className="activity-saved" role="status" onAnimationEnd={() => setSaved(false)}>Check-in saved</div>, document.body)}
    {open && createPortal(<CheckIn defaultActivity={defaultActivity} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); setSaved(true) }} />, document.body)}
  </>
}
function CheckIn({ defaultActivity, onClose, onSaved }: { defaultActivity: Activity; onClose: () => void; onSaved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [activity, setActivity] = useState<Activity>(defaultActivity)
  const [scores, setScores] = useState({ difficulty: 5, enjoyment: 5, progress: 5 })
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { const node = dialog.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={dialog} className="activity-dialog" aria-labelledby="checkin-title" onCancel={onClose} onKeyDown={e => e.stopPropagation()}>
    <form onSubmit={e => {
      e.preventDefault()
      try {
        const entry: Entry = { id: crypto.randomUUID(), at: new Date().toISOString(), activity, ...scores, notes: notes.trim() }
        localStorage.setItem(storageKey, JSON.stringify([...readEntries(), entry]))
        window.dispatchEvent(new Event('activity-checkins'))
        onSaved()
      } catch { setError('Could not save your check-in. Please keep this open and try again; existing entries have not been replaced.') }
    }}>
      <div className="activity-heading"><h2 id="checkin-title">How did studying feel?</h2><button type="button" onClick={onClose} aria-label="Close check-in">×</button></div>
      <label className="activity-field">Activity<select aria-label="Activity" value={activity} onChange={e => setActivity(e.target.value as Activity)}>{activities.map(a => <option key={a}>{a}</option>)}</select></label>
      {metrics.map(m => <label className="activity-field" key={m.key}>
        <span>{m.label} <span className="activity-score">{scores[m.key]} / 10</span></span>
        <input aria-label={m.label} type="range" min="1" max="10" step="1" value={scores[m.key]} onChange={e => setScores({ ...scores, [m.key]: Number(e.target.value) })} />
        <span className="activity-endpoints"><span>{m.low}</span><span>{m.high}</span></span>
      </label>)}
      <label className="activity-field">Notes <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="What helped? What would you change next time?" /></label>
      <small>Saved on this device. Export your check-ins from the dashboard.</small>
      {error && <p role="alert">{error}</p>}
      <div className="activity-actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit">Save check-in</button></div>
    </form>
  </dialog>
}
export function ActivityTrackerDashboard() {
  const { entries, error, now } = useEntries()
  const [days, setDays] = useState(30)
  const visible = entries.filter(e => days === 0 || Date.parse(e.at) >= now - days * 86400000)
  return <details className="activity-dashboard panel">
    <summary>Learning experiments <span>{entries.length} check-ins · charts & notes</span></summary>
    <p>Compare how each activity feels over time. Progress is your own sense of growth, rather than a test of retention.</p>
    <div className="activity-actions"><label>Show <select value={days} onChange={e => setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={0}>All time</option></select></label>
      <button type="button" disabled={!entries.length} onClick={() => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' }))
        const link = document.createElement('a'); link.href = url; link.download = 'learning-check-ins.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
      }}>Export check-ins</button></div>
    {error && <p role="alert">{error}</p>}
    <div className="activity-charts">{activities.map(activity => {
      const data = visible.filter(e => e.activity === activity).sort((a, b) => a.at.localeCompare(b.at)).map(e => ({ ...e, time: Date.parse(e.at) }))
      return <section key={activity} aria-label={`${activity} check-ins`}><h3>{activity} <small>({data.length})</small></h3>
        {!data.length ? <p>No check-ins in this period. Use Check-in in the navigation after studying.</p> : <>
          <div className="activity-chart" role="img" aria-label={`${activity}: difficulty, enjoyment and sense of progress from 1 to 10. Exact ratings and notes below.`}><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 12, right: 18, bottom: 5, left: -25 }}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="time" type="number" domain={['dataMin', 'dataMax']} tickFormatter={v => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} /><YAxis domain={[1, 10]} ticks={[1, 5, 10]} /><Tooltip labelFormatter={v => new Date(Number(v)).toLocaleString()} /><Legend />
            {metrics.map(m => <Line key={m.key} type="linear" dataKey={m.key} name={m.label} stroke={m.color} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />)}
          </LineChart></ResponsiveContainer></div>
          <details><summary>Ratings & notes</summary><ol className="activity-log">{[...data].reverse().map(e => <li key={e.id}><time dateTime={e.at}>{new Date(e.at).toLocaleString()}</time><p>{metrics.map(m => `${m.label}: ${e[m.key]}/10`).join(' · ')}</p>{e.notes && <p className="activity-note">{e.notes}</p>}</li>)}</ol></details>
        </>}
      </section>
    })}</div>
    <small>Check-ins are stored in this browser on this device.</small>
  </details>
}
