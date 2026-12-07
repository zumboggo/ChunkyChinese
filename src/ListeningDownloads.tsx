import { useEffect, useRef, useState } from 'react'
import { courseThemes } from './listeningCourseThemes'
import { downloadTracks, makeLessonArchive } from './lessonMp3Archive'
import './listeningDownloads.css'

interface Props {
  lessons: Array<{ id: string; title: string; theme: string }>
  recordings: Array<{ id: string; file: string }>
  base: string
}

export default function ListeningDownloads({ lessons, recordings, base }: Props) {
  const [selected, setSelected] = useState<string[]>(courseThemes.map(item => item.id))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [archive, setArchive] = useState<string>()
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => () => { if (archive) URL.revokeObjectURL(archive) }, [archive])
  const tracks = downloadTracks(lessons, recordings, selected)

  async function download() {
    if (controller.current) return
    const request = new AbortController()
    controller.current = request
    setBusy(true); setError(''); setArchive(undefined)
    setMessage(`Preparing ${tracks.length} MP3s…`)
    try {
      const blob = await makeLessonArchive(tracks, base, request.signal, (done, total) => setMessage(`Preparing MP3 ${done} of ${total}…`))
      if (request.signal.aborted) return
      const url = URL.createObjectURL(blob)
      setArchive(url)
      const link = document.createElement('a')
      link.href = url; link.download = 'Chunky-Chinese-MP3s.zip'
      document.body.append(link); link.click(); link.remove()
      setMessage(`${tracks.length} MP3s ready. If the download did not start, tap Save ZIP below.`)
    } catch (reason) {
      if (!request.signal.aborted) {
        setMessage('')
        setError(reason instanceof Error ? reason.message : 'Download failed. Please try again.')
      }
    } finally {
      if (controller.current === request) controller.current = null
      setBusy(false)
    }
  }

  return <section className="listening-downloads" aria-labelledby="listening-downloads-title">
    <h2 id="listening-downloads-title">Take your lessons with you</h2>
    <p>Choose lesson types and download their MP3s in one ZIP file.</p>
    <fieldset disabled={busy}>
      <legend>Lesson types</legend>
      {courseThemes.map(item => {
        const count = downloadTracks(lessons, recordings, [item.id]).length
        return <label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} disabled={!count} onChange={event => {
          setSelected(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))
          setArchive(undefined); setMessage(''); setError('')
        }} /><span>{item.label} <small>({count} MP3s)</small></span></label>
      })}
    </fieldset>
    <div className="listening-course-actions">
      <button type="button" disabled={busy || !tracks.length} onClick={() => void download()}>{busy ? 'Preparing…' : `Download all (${tracks.length} MP3s)`}</button>
      {busy && <button type="button" onClick={() => { controller.current?.abort(); setMessage('Download cancelled.') }}>Cancel</button>}
      {archive && <a href={archive} download="Chunky-Chinese-MP3s.zip">Save ZIP</a>}
    </div>
    <p role="status" aria-live="polite">{message || (!tracks.length ? 'Select a lesson type with available recordings.' : '')}</p>
    {error && <p role="alert">{error}</p>}
    <p className="listening-downloads-help">On your phone, open the ZIP in Files or Downloads, extract it, then import the MP3s into your audio player. They work offline and with the screen locked. Keep this page open while preparing the download.</p>
  </section>
}
