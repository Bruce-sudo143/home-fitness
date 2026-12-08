import { describe, expect, it, vi } from 'vitest'
import { EXERCISE_VIDEOS } from '../data/exerciseVideos'
import { demoSources, fetchDemoClip, nativeDemoUrl } from './demoMedia'

const mp4 = (body = 'video') => new Response(new Blob([body]), { headers: { 'Content-Type': 'video/mp4' } })

describe('动作示范', () => {
  it('所有示范都使用站内轻量视频，包括原本只在 YouTube 的动作', () => {
    expect(nativeDemoUrl(EXERCISE_VIDEOS['db-rdl']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/demo/dumbbell-romanian-deadlift.mp4')
    expect(nativeDemoUrl(EXERCISE_VIDEOS['wall-angel']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/demo/wall-angel.mp4')
    expect(nativeDemoUrl(EXERCISE_VIDEOS['db-sl-rdl']!, '/home-fitness/'))
      .toBe('/home-fitness/videos/demo/yt-gPE_sXiQHrs.mp4')
  })

  it('每个示范视频文件都已放进 public/videos/demo', () => {
    const files = Object.keys(import.meta.glob('/public/videos/demo/*.mp4'))
    const missing = Object.values(EXERCISE_VIDEOS)
      .filter(video => video && !files.includes(`/public/videos/demo/${video.file}`))
    expect(missing).toEqual([])
  })

  it('站内地址之外还提供国内较快的镜像来源', () => {
    const sources = demoSources(EXERCISE_VIDEOS['plank']!, '/home-fitness/', ['https://mirror.example/'])
    expect(sources).toEqual(['/home-fitness/videos/demo/yt-3QZlgJ40LfU.mp4', 'https://mirror.example/yt-3QZlgJ40LfU.mp4'])
  })

  it('同时请求多个来源，用最先返回视频的那个，并取消其余请求', async () => {
    const signals: Record<string, AbortSignal> = {}
    const request = vi.fn((url: string, init?: RequestInit) => {
      signals[url] = init!.signal!
      return url === '/fast' ? Promise.resolve(mp4('fast')) : new Promise<Response>(() => {})
    }) as unknown as typeof fetch
    const blob = await fetchDemoClip(['/slow', '/fast'], undefined, request)
    expect(await blob.text()).toBe('fast')
    expect(signals['/slow'].aborted).toBe(true)
  })

  it('不会把错误页交给视频播放器', async () => {
    const request = vi.fn((url: string) => Promise.resolve(url === '/html'
      ? new Response('<html>', { headers: { 'Content-Type': 'text/html' } })
      : mp4('ok'))) as unknown as typeof fetch
    expect(await (await fetchDemoClip(['/html', '/ok'], undefined, request)).text()).toBe('ok')
    await expect(fetchDemoClip(['/html'], undefined, request)).rejects.toThrow()
  })

  it('下载过程中报告进度', async () => {
    const request = vi.fn(() => Promise.resolve(new Response('12345', {
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': '5' },
    }))) as unknown as typeof fetch
    const onProgress = vi.fn()
    await fetchDemoClip(['/a'], onProgress, request)
    expect(onProgress).toHaveBeenLastCalledWith(5, 5)
  })
})
