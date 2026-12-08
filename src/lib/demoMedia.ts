import type { DemoVideo } from '../data/exerciseVideos'

export const DEMO_LOAD_TIMEOUT = 15000

export function nativeDemoUrl(video: DemoVideo, base: string) {
  return `${base}videos/fast/${video.file}`
}

export async function fetchDemoClip(url: string, signal: AbortSignal, request = fetch) {
  const response = await request(url, { signal })
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('video/mp4')) {
    throw new Error('无法载入示范视频')
  }
  return response.blob()
}
