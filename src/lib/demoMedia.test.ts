import { describe, expect, it, vi } from 'vitest'
import { EXERCISE_VIDEOS } from '../data/exerciseVideos'
import { fetchDemoClip, nativeDemoUrl } from './demoMedia'

describe('动作示范', () => {
  it('所有示范都使用站内轻量视频，包括原本只在 YouTube 的动作', () => {
    expect(nativeDemoUrl(EXERCISE_VIDEOS['db-rdl']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/fast/dumbbell-romanian-deadlift.mp4')
    expect(nativeDemoUrl(EXERCISE_VIDEOS['wall-angel']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/fast/wall-angel.mp4')
    expect(nativeDemoUrl(EXERCISE_VIDEOS['db-sl-rdl']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/fast/yt-gPE_sXiQHrs.mp4')
  })

  it('每个示范视频文件都已放进 public/videos/fast', () => {
    const files = Object.keys(import.meta.glob('/public/videos/fast/*.mp4'))
    const missing = Object.values(EXERCISE_VIDEOS)
      .filter(video => video && !files.includes(`/public/videos/fast/${video.file}`))
    expect(missing).toEqual([])
  })

  it('站内片段通过一次完整请求读取并支持取消', async () => {
    const clip = new Blob(['video'], { type: 'video/mp4' })
    const request = vi.fn().mockResolvedValue(new Response(clip))
    const signal = new AbortController().signal
    await expect(fetchDemoClip('/video.mp4', signal, request)).resolves.toEqual(clip)
    expect(request).toHaveBeenCalledWith('/video.mp4', { signal })
  })

  it('不会把错误页交给视频播放器', async () => {
    const request = vi.fn().mockResolvedValue(new Response('<html>', { headers: { 'Content-Type': 'text/html' } }))
    await expect(fetchDemoClip('/video.mp4', new AbortController().signal, request)).rejects.toThrow()
  })
})
