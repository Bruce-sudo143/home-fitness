import { useEffect, useReducer, useState } from 'react'
import type { Exercise } from '../data/exercises'

const CYCLE = 2500 // hold .9 → fade .35 → hold .9 → fade .35

function usePrefersReduced() {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const fn = () => setReduced(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return reduced
}

/** 两帧真人示范：交叉淡入淡出循环；svg 动作则播放内置线稿动画。点按暂停/播放。 */
export default function ExerciseDemo({ exercise, size = 'md' }: { exercise: Exercise; size?: 'sm' | 'md' | 'lg' }) {
  const reduced = usePrefersReduced()
  const [playing, setPlaying] = useState(!reduced)
  const [tick, bump] = useReducer(x => x + 1, 0)
  const phase = playing ? (Date.now() % (CYCLE * 2)) : 0
  void tick

  useEffect(() => {
    if (!playing) return
    const iv = setInterval(bump, 80)
    return () => clearInterval(iv)
  }, [playing])

  // frame0 显示区间 [0,1250) 与 [2250,2500)；frame1 在 [1250,2250)
  const t = phase % CYCLE
  const frame1Opacity = phase < CYCLE
    ? (phase < 900 ? 0 : Math.min(1, (phase - 900) / 350))
    : (t < 900 ? 1 : Math.max(0, 1 - (t - 900) / 350))
  const progress = (phase % (CYCLE * 2)) / (CYCLE * 2)

  return (
    <figure
      className={`demo demo-${size}`}
      onClick={() => setPlaying(p => !p)}
      role="button"
      aria-label={playing ? '暂停示范动画' : '播放示范动画'}
      title={playing ? '点击暂停' : '点击播放'}
    >
      {exercise.svg ? (
        <SvgDemo kind={exercise.svg} playing={playing} />
      ) : (
        <>
          <img
            className="demo-frame"
            src={`${import.meta.env.BASE_URL}exercises/${exercise.frames![0]}`}
            alt={`${exercise.name} 示范 1`}
            loading="lazy" draggable={false}
          />
          <img
            className="demo-frame demo-frame-top"
            style={{ opacity: frame1Opacity }}
            src={`${import.meta.env.BASE_URL}exercises/${exercise.frames![1]}`}
            alt={`${exercise.name} 示范 2`}
            loading="lazy" draggable={false}
          />
        </>
      )}
      {!exercise.svg && (
        <div className="demo-tick" aria-hidden>
          <i style={{ transform: `scaleX(${playing ? progress : 0})` }} />
        </div>
      )}
      <span className="demo-badge">{playing ? '❚❚' : '▶'}</span>
    </figure>
  )
}

/** 手绘线稿 SVG 动画，节奏与照片一致 */
import { BirdDogSvg, WallAngelSvg } from './SvgExercise'

function SvgDemo({ kind, playing }: { kind: 'birdDog' | 'wallAngel'; playing: boolean }) {
  return (
    <svg viewBox="0 0 200 150" className={`demo-svg ${playing ? 'is-playing' : 'is-paused'}`} aria-hidden>
      {kind === 'birdDog' ? <BirdDogSvg playing={playing} /> : <WallAngelSvg playing={playing} />}
    </svg>
  )
}
