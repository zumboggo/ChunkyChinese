interface Lesson { id: string; title: string; theme: string }
interface Recording { id: string; file: string }
export interface DownloadTrack { file: string; name: string }

export function downloadTracks(lessons: Lesson[], recordings: Recording[], themes: string[]): DownloadTrack[] {
  return lessons.flatMap((lesson, index) => {
    const recording = recordings.find(item => item.id === lesson.id)
    if (!themes.includes(lesson.theme) || !recording) return []
    // Strip control characters as well as filename separators from lesson titles.
    // eslint-disable-next-line no-control-regex
    const title = lesson.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim().slice(0, 120) || lesson.id
    return [{ file: recording.file, name: `${String(index + 1).padStart(3, '0')} - ${title}.mp3` }]
  })
}

export async function makeLessonArchive(tracks: DownloadTrack[], base: string, signal: AbortSignal, onProgress: (done: number, total: number) => void): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  for (const [index, track] of tracks.entries()) {
    signal.throwIfAborted()
    const response = await fetch(`${base}${track.file}`, { signal })
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      throw new Error(`Could not download ${track.name}. Check your connection and try again.`)
    }
    const bytes = await response.arrayBuffer()
    if (!bytes.byteLength) throw new Error(`${track.name} is empty. Please try again later.`)
    zip.file(track.name, bytes)
    onProgress(index + 1, tracks.length)
  }
  signal.throwIfAborted()
  return zip.generateAsync({ type: 'blob', compression: 'STORE' }, () => signal.throwIfAborted())
}
