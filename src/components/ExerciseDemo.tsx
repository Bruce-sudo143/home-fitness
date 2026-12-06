import { useEffect, useRef, useState } from 'react'
import type { Exercise } from '../data/exercises'
import { EXERCISE_VIDEOS, type DemoVideo } from '../data/exerciseVideos'
import { DEMO_LOAD_TIMEOUT, fetchDemoClip, nativeDemoUrl } from '../lib/demoMedia'

type Size = 'sm' | 'md' | 'lg'
const base = import.meta.env.BASE_URL

function Poster({ exercise }: { exercise: Exercise }) {
  if (!exercise.frames) return <span className="demo-placeholder">真人示范</span>
  return (
    <img className="demo-frame" src={`${base}exercises/${exercise.frames[0]}`} alt="" loading="lazy" draggable={false} />
  )
}

export function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  return <div className="demo demo-sm"><Poster exercise={exercise} /></div>
}

function SourceLink({ video }: { video: DemoVideo }) {
  return <a className="demo-source" href={video.source} target="_blank" rel="noreferrer">{video.credit} ↗</a>
}

function DemoGuide({ exercise }: { exercise: Exercise }) {
  return (
    <div className="demo-guide">
      <h4>动作要领</h4>
      <ol>{exercise.cues.map(cue => <li key={cue}>{cue}</li>)}</ol>
    </div>
  )
}

function NativePlayer({ exercise, video, url, onRetry }: {
  exercise: Exercise; video: DemoVideo; url: string; onRetry: () => void
}) {
  const [blobUrl, setBlobUrl] = useState<string>()
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const controller = useRef<AbortController | null>(null)

  useEffect(() => {
    const request = new AbortController()
    controller.current = request
    let objectUrl: string | undefined
    const [mediaUrl, fragment] = url.split('#')
    void fetchDemoClip(mediaUrl, request.signal)
      .then(blob => {
        if (request.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(fragment ? `${objectUrl}#${fragment}` : objectUrl)
      })
      .catch(() => { if (!request.signal.aborted) setStatus('failed') })
    return () => {
      request.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  useEffect(() => {
    if (status !== 'loading') return
    const timer = window.setTimeout(() => {
      controller.current?.abort()
      setStatus('failed')
    }, video.mp4 ? 10000 : DEMO_LOAD_TIMEOUT)
    return () => window.clearTimeout(timer)
  }, [status, video.mp4])

  return (
    <>
      {status !== 'failed' && (
        <div className="demo-stage">
          {blobUrl && <video
            className="demo-player" src={blobUrl}
            aria-label={`${exercise.name}示范`}
            autoPlay muted loop={!!video.file} playsInline controls preload="auto"
            onCanPlay={() => setStatus('ready')}
            onPlaying={() => setStatus('ready')}
            onWaiting={() => setStatus('loading')}
            onStalled={event => {
              if (event.currentTarget.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) setStatus('loading')
            }}
            onError={() => setStatus('failed')}
          />}
          {status === 'loading' && <p className="demo-loading" role="status">正在载入视频…</p>}
        </div>
      )}
      {status === 'failed' && (
        <>
          <p className="demo-message" role="status">视频暂时无法播放，可以重试或打开原片来源。</p>
          <button className="btn btn-small btn-ghost demo-retry" type="button" onClick={onRetry}>重试视频</button>
        </>
      )}
      {status !== 'ready' && <DemoGuide exercise={exercise} />}
    </>
  )
}

function Player({ exercise }: { exercise: Exercise }) {
  const [attempt, setAttempt] = useState(0)
  const video = EXERCISE_VIDEOS[exercise.id]
  if (!video) return null
  const url = nativeDemoUrl(video, base)
  return (
    <div className="demo-content">
      {url ? (
        <NativePlayer key={attempt} exercise={exercise} video={video} url={url} onRetry={() => setAttempt(n => n + 1)} />
      ) : (
        <>
          <p className="demo-message">这个动作的完整视频在 YouTube，需要能访问 YouTube 的网络。</p>
          <DemoGuide exercise={exercise} />
        </>
      )}
      {video.note && <p className="demo-note">{video.note}</p>}
      <SourceLink video={video} />
    </div>
  )
}

export default function ExerciseDemo({ exercise, size = 'md' }: { exercise: Exercise; size?: Size }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const video = EXERCISE_VIDEOS[exercise.id]
  const inDialog = size === 'sm'
  const playVerb = nativeDemoUrl(video, base) ? '播放' : '查看'

  useEffect(() => {
    if (!inDialog || !video?.mp4) return
    const request = new AbortController()
    const url = video.mp4.split('#')[0]
    const timer = window.setTimeout(() => {
      void fetch(url, { signal: request.signal, priority: 'low' }).catch(() => {})
    }, 750)
    return () => {
      window.clearTimeout(timer)
      request.abort()
    }
  }, [inDialog, video?.mp4])

  return (
    <div className={inDialog ? 'demo-compact' : 'demo-container'}>
      {open && !inDialog ? <Player exercise={exercise} /> : (
        <div className={`demo demo-${size}`}>
          <Poster exercise={exercise} />
          {video && <button
            type="button" className="demo-play"
            aria-label={`${playVerb}${exercise.name}示范`}
            onClick={() => { dialog.current?.showModal(); setOpen(true) }}
          ><span aria-hidden="true">▶</span>{!inDialog && `${playVerb}示范`}</button>}
        </div>
      )}
      {inDialog && (
        <dialog className="demo-dialog" ref={dialog} aria-label={`${exercise.name}示范`} onClose={() => setOpen(false)}>
          <div className="demo-dialog-head">
            <h3>{exercise.name}</h3>
            <button className="btn btn-small btn-ghost" type="button" onClick={() => dialog.current?.close()}>关闭</button>
          </div>
          {open && <Player exercise={exercise} />}
        </dialog>
      )}
    </div>
  )
}
