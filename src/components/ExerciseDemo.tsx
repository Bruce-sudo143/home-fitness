import { useRef, useState } from 'react'
import type { Exercise } from '../data/exercises'
import { EXERCISE_VIDEOS } from '../data/exerciseVideos'
import { BirdDogSvg, WallAngelSvg } from './SvgExercise'

type Size = 'sm' | 'md' | 'lg'
const base = import.meta.env.BASE_URL

function Poster({ exercise }: { exercise: Exercise }) {
  if (exercise.svg) {
    return (
      <svg viewBox="0 0 200 150" className="demo-svg" aria-hidden="true">
        {exercise.svg === 'birdDog' ? <BirdDogSvg playing={false} /> : <WallAngelSvg playing={false} />}
      </svg>
    )
  }
  return exercise.frames && (
    <img className="demo-frame" src={`${base}exercises/${exercise.frames[0]}`} alt="" loading="lazy" draggable={false} />
  )
}

export function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  return <div className="demo demo-sm"><Poster exercise={exercise} /></div>
}

function Player({ exercise }: { exercise: Exercise }) {
  const [failed, setFailed] = useState(false)
  const video = EXERCISE_VIDEOS[exercise.id]
  if (!video) return null
  return (
    <div className="demo-content">
      {video.file && !failed ? (
        <video
          className="demo-player" src={`${base}videos/${video.file}`}
          aria-label={`${exercise.name}示范`}
          autoPlay muted loop playsInline controls preload="metadata"
          onError={() => setFailed(true)}
        />
      ) : video.youtube ? (
        <iframe
          className="demo-player"
          src={`https://www.youtube-nocookie.com/embed/${video.youtube}?autoplay=1&playsinline=1`}
          title={`${exercise.name}示范`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : <p role="status">视频无法加载，可以打开来源查看。</p>}
      {video.note && <p className="demo-note">{video.note}</p>}
      <a className="demo-source" href={video.source} target="_blank" rel="noreferrer">{video.credit} ↗</a>
    </div>
  )
}

export default function ExerciseDemo({ exercise, size = 'md' }: { exercise: Exercise; size?: Size }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const video = EXERCISE_VIDEOS[exercise.id]
  const inDialog = size === 'sm'

  return (
    <div className={inDialog ? 'demo-compact' : 'demo-container'}>
      {open && !inDialog ? <Player exercise={exercise} /> : (
        <div className={`demo demo-${size}`}>
          <Poster exercise={exercise} />
          {video && <button
            type="button" className="demo-play"
            aria-label={`播放${exercise.name}示范`}
            onClick={() => { dialog.current?.showModal(); setOpen(true) }}
          ><span aria-hidden="true">▶</span>{!inDialog && '播放示范'}</button>}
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
