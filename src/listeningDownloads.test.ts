import { afterEach, expect, it, vi } from 'vitest'
import JSZip from 'jszip'
import { downloadTracks, makeLessonArchive } from './lessonMp3Archive'

afterEach(() => vi.unstubAllGlobals())

it('selects available recordings by theme with ordered, safe, unique filenames', () => {
  const lessons = [
    { id: 'a', title: 'Taxi / home', theme: 'taxi' },
    { id: 'b', title: 'School', theme: 'school' },
    { id: 'c', title: 'Taxi / home', theme: 'taxi' },
    { id: 'missing', title: 'Missing', theme: 'taxi' },
  ]
  expect(downloadTracks(lessons, [{ id: 'a', file: 'a.mp3' }, { id: 'b', file: 'b.mp3' }, { id: 'c', file: 'c.mp3' }], ['taxi'])).toEqual([
    { file: 'a.mp3', name: '001 - Taxi - home.mp3' },
    { file: 'c.mp3', name: '003 - Taxi - home.mp3' },
  ])
})

it('produces a ZIP containing the original MP3 bytes and reports progress', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new Uint8Array([73, 68, 51, 42]))))
  const progress = vi.fn()
  const blob = await makeLessonArchive([{ file: 'a.mp3', name: '001 - Lesson.mp3' }], '/listening/', new AbortController().signal, progress)
  const zip = await JSZip.loadAsync(await blob.arrayBuffer())
  expect(await zip.file('001 - Lesson.mp3')!.async('uint8array')).toEqual(new Uint8Array([73, 68, 51, 42]))
  expect(progress).toHaveBeenCalledWith(1, 1)
})

it('rejects missing recordings instead of producing an incomplete archive', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })))
  await expect(makeLessonArchive([{ file: 'a.mp3', name: 'Lesson.mp3' }], '/', new AbortController().signal, vi.fn())).rejects.toThrow('Could not download')
})

it('stops before fetching when cancelled', async () => {
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  const controller = new AbortController()
  controller.abort()
  await expect(makeLessonArchive([{ file: 'a.mp3', name: 'Lesson.mp3' }], '/', controller.signal, vi.fn())).rejects.toThrow()
  expect(fetcher).not.toHaveBeenCalled()
})
