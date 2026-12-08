import type { DemoVideo } from '../data/exerciseVideos'

const CACHE_NAME = 'exercise-videos-v1'
const FIRST_BYTE_TIMEOUT = 12000
export const STALL_TIMEOUT = 12000

// GitHub Pages 在国内直连常常要 10 秒以上才开始返回数据，jsDelivr 镜像通常快得多，所以同时请求、谁先响应用谁
export const VIDEO_MIRRORS = [
  'https://gcore.jsdelivr.net/gh/Bruce-sudo143/home-fitness@main/public/videos/demo/',
  'https://testingcf.jsdelivr.net/gh/Bruce-sudo143/home-fitness@main/public/videos/demo/',
  'https://cdn.jsdelivr.net/gh/Bruce-sudo143/home-fitness@main/public/videos/demo/',
]

export type Progress = (loaded: number, total: number) => void
type Request = typeof fetch

export function nativeDemoUrl(video: DemoVideo, base: string) {
  return `${base}videos/demo/${video.file}`
}

export function demoSources(video: DemoVideo, base: string, mirrors = VIDEO_MIRRORS) {
  return [nativeDemoUrl(video, base), ...mirrors.map(mirror => mirror + video.file)]
}

function isVideo(response: Response) {
  const type = response.headers.get('Content-Type') ?? ''
  return response.ok && (type.startsWith('video/') || type.startsWith('application/octet-stream'))
}

function firstFulfilled<T>(promises: Promise<T>[]) {
  return new Promise<T>((resolve, reject) => {
    let failed = 0
    for (const promise of promises) {
      promise.then(resolve, () => { if (++failed === promises.length) reject(new Error('所有视频来源都无法连接')) })
    }
  })
}

async function raceSources(urls: string[], request: Request) {
  const attempts = urls.map(url => {
    const controller = new AbortController()
    const response = request(url, { signal: controller.signal }).then(res => {
      if (!isVideo(res)) throw new Error('不是视频文件')
      return res
    })
    return { url, controller, response }
  })
  const timer = setTimeout(() => attempts.forEach(a => a.controller.abort()), FIRST_BYTE_TIMEOUT)
  try {
    const winner = await firstFulfilled(attempts.map(a => a.response.then(response => ({ ...a, response }))))
    attempts.forEach(a => { if (a.url !== winner.url) a.controller.abort() })
    return winner
  } finally {
    clearTimeout(timer)
  }
}

async function readWithWatchdog(response: Response, controller: AbortController, onProgress?: Progress) {
  const total = Number(response.headers.get('Content-Length')) || 0
  if (!response.body) return new Blob([await response.arrayBuffer()], { type: 'video/mp4' })
  const reader = response.body.getReader()
  const chunks: BlobPart[] = []
  let loaded = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    for (;;) {
      clearTimeout(timer)
      timer = setTimeout(() => controller.abort(), STALL_TIMEOUT)
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.length
      onProgress?.(loaded, total)
    }
  } finally {
    clearTimeout(timer)
  }
  return new Blob(chunks, { type: 'video/mp4' })
}

/** 同时向所有来源请求，用最先响应的那个下载；中途卡住就换下一个来源 */
export async function fetchDemoClip(urls: string[], onProgress?: Progress, request: Request = fetch) {
  let candidates = urls
  let lastError: unknown = new Error('没有可用的视频来源')
  while (candidates.length) {
    const winner = await raceSources(candidates, request)
    try {
      return await readWithWatchdog(winner.response, winner.controller, onProgress)
    } catch (error) {
      lastError = error
      candidates = candidates.filter(url => url !== winner.url)
    }
  }
  throw lastError
}

async function openCache() {
  try {
    return typeof caches === 'undefined' ? undefined : await caches.open(CACHE_NAME)
  } catch {
    return undefined
  }
}

export async function isDemoCached(video: DemoVideo, base: string) {
  return Boolean(await (await openCache())?.match(nativeDemoUrl(video, base)))
}

const jobs = new Map<string, { promise: Promise<Blob>; listeners: Set<Progress> }>()

/** 先查本机缓存，没有再下载并存起来；同一个视频同时只下载一次 */
export function loadDemo(video: DemoVideo, base: string, onProgress?: Progress) {
  let job = jobs.get(video.file)
  if (!job) {
    const listeners = new Set<Progress>()
    const promise = (async () => {
      const cache = await openCache()
      const key = nativeDemoUrl(video, base)
      const hit = await cache?.match(key)
      if (hit) return hit.blob()
      const blob = await fetchDemoClip(demoSources(video, base), (loaded, total) => listeners.forEach(fn => fn(loaded, total)))
      await cache?.put(key, new Response(blob, { headers: { 'Content-Type': 'video/mp4' } })).catch(() => {})
      return blob
    })().finally(() => jobs.delete(video.file))
    job = { promise, listeners }
    jobs.set(video.file, job)
  }
  const { listeners } = job
  if (onProgress) listeners.add(onProgress)
  return { promise: job.promise, unsubscribe: () => { if (onProgress) listeners.delete(onProgress) } }
}

/** 依次在后台下载，返回成功缓存的数量 */
export async function prefetchDemos(videos: DemoVideo[], base: string, onDone?: (done: number) => void, cancelled = () => false) {
  let done = 0
  for (const video of videos) {
    if (cancelled()) break
    try {
      await loadDemo(video, base).promise
      onDone?.(++done)
    } catch {
      // 单个失败不影响后面的视频
    }
  }
  return done
}
