import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExerciseDemo from '../components/ExerciseDemo'
import { MuscleChips, Stepper } from '../components/bits'
import { EXERCISES, type Exercise } from '../data/exercises'
import { EXERCISE_VIDEOS, type DemoVideo } from '../data/exerciseVideos'
import { PEOPLE } from '../data/program'
import { useData } from '../lib/useData'
import { lastWorkoutsWith, suggestWeight } from '../lib/progression'
import { nowIso, todayStr, uid } from '../lib/types'
import type { Draft, LoggedSet, PersonId, Prescription, Workout, WorkoutEntry } from '../lib/types'
import { prefetchDemos } from '../lib/demoMedia'
import { addRestTime, secondsLeft, sessionEntries, startRest, toggleSet, type Rest } from '../lib/training'

const exOf = (id: string) => EXERCISES.find(e => e.id === id)!

function beep(ctx: AudioContext | null) {
  if (ctx?.state === 'running') {
    const gain = ctx.createGain()
    gain.gain.value = 0.08
    gain.connect(ctx.destination)
    for (const [frequency, delay] of [[880, 0], [1174, 0.2]]) {
      const tone = ctx.createOscillator()
      tone.frequency.value = frequency
      tone.connect(gain)
      tone.start(ctx.currentTime + delay)
      tone.stop(ctx.currentTime + delay + 0.16)
      tone.onended = () => tone.disconnect()
    }
    setTimeout(() => gain.disconnect(), 500)
  }
  navigator.vibrate?.(200)
}

function useElapsed(since: string) {
  const [, setTick] = useState(0)
  useEffect(() => { const iv = setInterval(() => setTick(t => t + 1), 1000); return () => clearInterval(iv) }, [])
  const s = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function RestBar({ rest, onSkip, onAdd, audio }: {
  rest: Rest; onSkip: () => void; onAdd: () => void; audio: { current: AudioContext | null }
}) {
  const [left, setLeft] = useState(() => secondsLeft(rest))
  const fired = useRef<number | null>(null)
  useEffect(() => {
    function update() {
      const next = secondsLeft(rest)
      setLeft(next)
      if (!next && fired.current !== rest.until) {
        fired.current = rest.until
        beep(audio.current)
      }
    }
    update()
    const interval = setInterval(update, 200)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [audio, rest])
  return (
    <div className="rest-bar">
      <span className="rest-label" role="status">{left ? '休息' : '休息结束'}</span>
      {left > 0 && <>
        <span className="rest-time" role="timer" aria-label="剩余休息时间">{left} 秒</span>
        <span className="rest-track" aria-hidden="true"><i style={{ transform: `scaleX(${1 - left / rest.total})` }} /></span>
        <button type="button" className="rest-btn" onClick={onAdd}>+15 秒</button>
      </>}
      <button type="button" className="rest-btn" onClick={onSkip}>{left ? '跳过' : '关闭'}</button>
    </div>
  )
}

function SetRow({ idx, set, onChange, kind, suggestedKg, target }: {
  idx: number; set: LoggedSet; kind: Exercise['kind']; suggestedKg: number | null
  target: string
  onChange: (s: LoggedSet) => void
}) {
  const needKg = kind === 'weight' || kind === 'distance'
  const repUnit = kind === 'time' ? '秒' : kind === 'distance' ? '米' : '次'
  return (
    <div className={`set-row${set.done ? ' done' : ''}`}>
      <div className="set-line">
        <span className="set-idx">{idx + 1}</span>
        {needKg && (
          <Stepper value={set.kg ?? suggestedKg} step={0.5} min={0} max={99}
            unit="kg" placeholder="kg"
            onChange={v => onChange({ ...set, kg: v })} />
        )}
        <Stepper value={set.reps} step={1} min={0} max={999}
          unit={repUnit} placeholder={target}
          onChange={v => onChange({ ...set, reps: v })} />
        <button type="button" className={`check${set.done ? ' on' : ''}`}
          onClick={() => onChange(toggleSet(set, needKg ? suggestedKg : null))}
          aria-label={set.done ? '取消完成' : '完成本组'}>
          {set.done ? '✓' : '○'}
        </button>
      </div>
      {set.done && (
        <div className="set-rpe">
          <span className="rpe-label">RPE</span>
          <span className="rpe-chips">
            {[6, 7, 8, 9, 10].map(r => (
              <button key={r} type="button"
                className={`rpe${set.rpe === r ? ' on' : ''}`}
                onClick={() => onChange({ ...set, rpe: set.rpe === r ? null : r })}>{r}</button>
            ))}
          </span>
        </div>
      )}
    </div>
  )
}

function ExerciseBlock({ entry, rx, person, workouts, onChange }: {
  entry: WorkoutEntry
  rx: Prescription
  person: PersonId
  workouts: Workout[]
  onChange: (e: WorkoutEntry, checked: boolean) => void
}) {
  const ex = exOf(entry.exerciseId)
  const sug = suggestWeight(workouts, person, ex, rx)
  const last = lastWorkoutsWith(workouts, person, ex.id, 1)[0]
  const lastSets = last?.entries.find(e => e.exerciseId === ex.id)?.sets.filter(s => s.done) ?? []
  const [open, setOpen] = useState(false)

  const repUnit = ex.kind === 'time' ? 's' : ex.kind === 'distance' ? 'm' : ''
  const doneCount = entry.sets.filter(s => s.done).length

  return (
    <article className="ex-card">
      <header className="ex-head">
        <div className="ex-titles">
          <h3 className="ex-name">{ex.name}</h3>
          <span className="ex-en">{ex.en}</span>
          <MuscleChips muscles={ex.primary} />
        </div>
        <div className="ex-rx">
          <span className="rx-big">{rx.sets} × {rx.min}–{rx.max}{repUnit}</span>
          {rx.perSide && <span className="rx-tag">每侧</span>}
          {rx.tempo && <span className="rx-tag">节奏 {rx.tempo}</span>}
        </div>
      </header>
      <div className="ex-body">
        <div className="ex-demo-col"><ExerciseDemo exercise={ex} size="md" /></div>
        <div className="ex-log">
          {last && (
            <p className="ex-last">
              上次：{lastSets.map(s => `${s.kg != null ? `${s.kg}kg×` : ''}${s.reps ?? '—'}`).join(' / ') || '—'}
            </p>
          )}
          <p className={`ex-sug sug-${sug.kind}`}>
            {sug.kg != null && <b className="sug-kg">{sug.kg} kg</b>} {sug.label}
          </p>
          {rx.note && <p className="ex-note">{rx.note}</p>}
          <div className="sets">
            {entry.sets.map((s, i) => (
              <SetRow key={i} idx={i} set={s} kind={ex.kind} suggestedKg={sug.kg}
                target={`${rx.min}–${rx.max}${ex.kind === 'time' ? '秒' : ex.kind === 'distance' ? '米' : ''}`}
                onChange={ns => {
                  const sets = entry.sets.slice(); sets[i] = ns
                  const wasDone = entry.sets[i].done
                  onChange({ ...entry, sets }, !wasDone && ns.done)
                }} />
            ))}
          </div>
          <p className="ex-progress">{doneCount}/{entry.sets.length} 组 · 休息 {rx.restSec}s</p>
          <button className="btn btn-small btn-ghost" onClick={() => setOpen(o => !o)}>
            {open ? '收起 ▲' : '动作要领 / 常见错误 ▼'}
          </button>
          {open && (
            <div className="ex-cues">
              <h4>动作要领</h4>
              <ol>{ex.cues.map((c, i) => <li key={i}>{c}</li>)}</ol>
              <h4>常见错误</h4>
              <ul>{ex.mistakes.map((m, i) => <li key={i}>{m}</li>)}</ul>
              {ex.postureNote && <p className="posture-note">{ex.postureNote}</p>}
              {ex.homeTip && <p className="posture-note">居家提示：{ex.homeTip}</p>}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

function Checklist({ title, items, mobility, onToggle }: {
  title: string; items: { exerciseId: string; dose: string }[]
  mobility: string[]; onToggle: (id: string) => void
}) {
  return (
    <section className="checklist">
      <h3 className="cl-title">{title}</h3>
      {items.map(it => {
        const ex = exOf(it.exerciseId)
        const done = mobility.includes(it.exerciseId)
        return (
          <div key={it.exerciseId} className={`cl-item${done ? ' done' : ''}`}>
            <ExerciseDemo exercise={ex} size="sm" />
            <div className="cl-info">
              <b>{ex.name}</b>
              <span className="cl-dose">{it.dose}</span>
            </div>
            <button className={`check${done ? ' on' : ''}`} onClick={() => onToggle(it.exerciseId)}>
              {done ? '✓' : '○'}
            </button>
          </div>
        )
      })}
    </section>
  )
}

export default function Train() {
  const { person, session: sid } = useParams()
  const pid: PersonId = person === 'wife' ? 'wife' : 'me'
  const sessionId = sid === 'B' || sid === 'C' ? sid : 'A'
  return <TrainingSession key={`${pid}/${sessionId}`} pid={pid} sessionId={sessionId} />
}

function TrainingSession({ pid, sessionId }: { pid: PersonId; sessionId: 'A' | 'B' | 'C' }) {
  const { workouts, programFor, saveWorkout, draft, saveDraft } = useData()
  const program = programFor(pid)
  const [sess] = useState(() => program.sessions.find(s => s.id === sessionId) ?? program.sessions[0])
  const personName = PEOPLE.find(p => p.id === pid)!.name
  const resume = draft && draft.person_id === pid && draft.session_id === sessionId ? draft : null
  const [startedAt] = useState(() => resume?.started_at ?? nowIso())
  const elapsed = useElapsed(startedAt)

  const [entries, setEntries] = useState(() => sessionEntries(sess.main, resume?.entries))
  const [mobility, setMobility] = useState<string[]>(() => resume?.mobility_done ?? [])
  const [rest, setRest] = useState<Rest | null>(() =>
    resume?.rest && secondsLeft(resume.rest) > 0 ? resume.rest : null)
  const [summary, setSummary] = useState<Workout | null>(null)
  const audio = useRef<AudioContext | null>(null)

  useEffect(() => () => { void audio.current?.close(); audio.current = null }, [])

  // 进入训练后在后台依次下载本场的示范视频，点开时就能直接播放
  useEffect(() => {
    let cancelled = false
    const ids = [...sess.main, ...sess.warmup, ...sess.cooldown].map(item => item.exerciseId)
    const videos = [...new Set(ids)].map(id => EXERCISE_VIDEOS[id]).filter((v): v is DemoVideo => Boolean(v))
    const timer = setTimeout(() => void prefetchDemos(videos, import.meta.env.BASE_URL, undefined, () => cancelled), 1500)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [sess])

  useEffect(() => {
    if (summary) return
    const d: Draft = { person_id: pid, session_id: sessionId, started_at: startedAt, entries, mobility_done: mobility, rest }
    saveDraft(d)
  }, [entries, mobility, pid, sessionId, startedAt, saveDraft, summary, rest])

  const beginRest = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return
    try {
      audio.current ??= new AudioContext()
      if (audio.current.state === 'suspended') void audio.current.resume().catch(() => {})
    } catch { /* 倒计时仍可使用 */ }
    setRest(startRest(seconds))
  }

  const toggleMob = (id: string) =>
    setMobility(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])

  const volume = useMemo(() => entries.reduce((sum, e) =>
    sum + e.sets.filter(s => s.done).reduce((v, s) => v + (s.kg ?? 0) * (s.reps ?? 0), 0), 0), [entries])
  const setsDone = entries.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0)

  // PR 检测：每个动作的历史最大重量
  const prs = useMemo(() => {
    if (!summary) return []
    const out: string[] = []
    for (const e of summary.entries) {
      const ex = exOf(e.exerciseId)
      if (ex.kind !== 'weight') continue
      const cur = Math.max(0, ...e.sets.filter(s => s.done).map(s => s.kg ?? 0))
      const hist = workouts.filter(w => w.person_id === pid && w.id !== summary.id && !w.deleted && w.finished_at)
        .flatMap(w => w.entries.filter(x => x.exerciseId === e.exerciseId).flatMap(x => x.sets.filter(set => set.done)))
        .map(s => s.kg ?? 0)
      // 首次练这个动作不算 PR
      if (hist.length === 0) continue
      const prev = Math.max(0, ...hist)
      if (cur > 0 && cur > prev) out.push(`${ex.name} ${cur}kg`)
    }
    return out
  }, [summary, workouts, pid])

  const finish = () => {
    const w: Workout = {
      id: uid(), person_id: pid, session_id: sessionId,
      date: todayStr(), started_at: startedAt, finished_at: nowIso(), notes: '',
      entries, mobility_done: mobility, updated_at: nowIso(), deleted: false,
    }
    saveWorkout(w)
    saveDraft(null)
    setSummary(w)
  }

  if (summary) {
    const secs = Math.max(0, Math.round((new Date(summary.finished_at!).getTime() - new Date(summary.started_at).getTime()) / 1000))
    const duration = secs < 60 ? '<1 分钟' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} 分钟`
    return (
      <div className="page-narrow">
        <header className="page-head">
          <p className="page-kicker">{personName} · Session {sessionId}</p>
          <h1 className="page-title">训练完成</h1>
        </header>
        <div className="summary-card">
          <div className="sum-row"><span>时长</span><b className="big-num" style={{ fontSize: 24 }}>{duration}</b></div>
          <div className="sum-row"><span>总容量</span><b className="big-num">{Math.round(volume)}<small> kg·次</small></b></div>
          <div className="sum-row"><span>完成组数</span><b className="big-num">{setsDone}<small> 组</small></b></div>
          {prs.length > 0 && (
            <div className="sum-prs">
              <h4>新纪录</h4>
              <ul>{prs.map(p => <li key={p}>{p}</li>)}</ul>
            </div>
          )}
          <div className="sum-actions">
            <Link to="/" className="btn btn-primary">回到今日</Link>
            <Link to="/history" className="btn btn-ghost">查看记录</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`train person-${pid}`}>
      <header className="train-head">
        <div>
          <span className="train-kicker">{personName} · Session {sessionId}</span>
          <h1 className="train-title">{sess.title}</h1>
          <span className="train-focus">{sess.focus}</span>
        </div>
        <div className="train-timer">{elapsed}</div>
      </header>

      <Checklist title="热身" items={sess.warmup} mobility={mobility} onToggle={toggleMob} />

      <section className="ex-list">
        <h3 className="cl-title">正式训练</h3>
        {sess.main.map((rx) => {
          const entry = entries.find(e => e.exerciseId === rx.exerciseId)!
          return (
            <ExerciseBlock key={rx.exerciseId} entry={entry} rx={rx} person={pid}
              workouts={workouts}
              onChange={(next, checked) => {
                setEntries(es => es.map(e => e.exerciseId === next.exerciseId ? next : e))
                if (checked) beginRest(rx.restSec)
              }} />
          )
        })}
      </section>

      <Checklist title="放松拉伸" items={sess.cooldown} mobility={mobility} onToggle={toggleMob} />

      <div className="finish-bar">
        {rest && <RestBar rest={rest} audio={audio} onSkip={() => setRest(null)}
          onAdd={() => setRest(r => r && addRestTime(r, 15))} />}
        <div className="finish-actions">
          <span className="finish-stats">{setsDone} 组 · {Math.round(volume)} kg·次</span>
          <button className="btn btn-primary btn-lg" onClick={finish}>完成训练</button>
        </div>
      </div>
    </div>
  )
}
