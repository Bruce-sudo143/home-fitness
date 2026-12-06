import type { DemoVideo } from '../data/exerciseVideos'

export const DEMO_LOAD_TIMEOUT = 6500

export function nativeDemoUrl(video: DemoVideo | undefined, base: string) {
  return video?.file ? `${base}videos/fast/${video.file}` : video?.mp4
}

export async function fetchDemoClip(url: string, signal: AbortSignal, request = fetch) {
  const response = await request(url, { signal })
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('video/mp4')) {
    throw new Error('无法载入示范视频')
  }
  return response.blob()
}
