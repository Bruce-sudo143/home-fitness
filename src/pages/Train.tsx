import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExerciseDemo from '../components/ExerciseDemo'
import { MuscleChips, Stepper } from '../components/bits'
import { EXERCISES, type Exercise } from '../data/exercises'
import { PEOPLE } from '../data/program'
import { useData } from '../lib/DataContext'
import { lastWorkoutsWith, suggestWeight } from '../lib/progression'
import { nowIso, todayStr, uid } from '../lib/types'
import type { Draft, LoggedSet, PersonId, Workout, WorkoutEntry } from '../lib/types'

const exOf = (id: string) => EXERCISES.find(e => e.id === id)!

function beep() {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g); g.connect(ctx.destination)
    o.frequency.value = 880; g.gain.value = 0.08
    o.start(); o.stop(ctx.currentTime + 0.18)
    setTimeout(() => {
      const o2 = ctx.createOscillator(); const g2 = ctx.createGain()
      o2.connect(g2); g2.connect(ctx.destination)
      o2.frequency.value = 1174; g2.gain.value = 0.08
      o2.start(); o2.stop(ctx.currentTime + 0.25)
    }, 200)
  } catch { /* ignore */ }
  try { navigator.vibrate?.(200) } catch { /* ignore */ }
}

function useElapsed(since: string) {
  const [, setTick] = useState(0)
  useEffect(() => { const iv = setInterval(() => setTick(t => t + 1), 1000); return () => clearInterval(iv) }, [])
  const s = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

interface Rest { until: number; total: number }
function RestBar({ rest, onSkip, onAdd }: { rest: Rest; onSkip: () => void; onAdd: () => void }) {
  const [, setTick] = useState(0)
  const fired = useRef(false)
  useEffect(() => {
    const iv = setInterval(() => {
      setTick(t => t + 1)
      if (Date.now() >= rest.until && !fired.current) { fired.current = true; beep() }
    }, 200)
    return () => clearInterval(iv)
  }, [rest])
  const left = Math.max(0, Math.ceil((rest.until - Date.now()) / 1000))
  const frac = 1 - left / rest.total
  if (left <= 0) return null
  return (
    <div className="rest-bar" role="status">
      <span className="rest-label">休息</span>
      <span className="rest-time">{left}s</span>
      <span className="rest-track"><i style={{ transform: `scaleX(${frac})` }} /></span>
      <button className="rest-btn" onClick={onAdd}>+15s</button>
      <button className="rest-btn" onClick={onSkip}>跳过</button>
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
          onClick={() => onChange({ ...set, done: !set.done })}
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

function ExerciseBlock({ entry, rx, person, workouts, onChange, onCheck }: {
  entry: WorkoutEntry
  rx: { min: number; max: number; perSide?: boolean; tempo?: string; note?: string; restSec: number; sets: number }
  person: PersonId
  workouts: Workout[]
  onChange: (e: WorkoutEntry, checked: boolean) => void
  onCheck: () => void
}) {
  const ex = exOf(entry.exerciseId)
  const sug = suggestWeight(workouts, person, ex, rx as never)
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
                  if (!wasDone && ns.done) onCheck()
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

export default function Train() {
  const { person, session: sid } = useParams()
    const { workouts, programFor, saveWorkout, draft, saveDraft } = useData()
  const pid = (person === 'wife' ? 'wife' : 'me') as PersonId
  const sessionId = (['A', 'B', 'C'].includes(sid ?? '') ? sid : 'A') as 'A' | 'B' | 'C'
  const program = programFor(pid)
  const sess = program.sessions.find(s => s.id === sessionId) ?? program.sessions[0]
  const personName = PEOPLE.find(p => p.id === pid)!.name

  const resume = draft && draft.person_id === pid && draft.session_id === sessionId ? draft : null
  const [startedAt] = useState(() => resume?.started_at ?? nowIso())
  const elapsed = useElapsed(startedAt)

  const [entries, setEntries] = useState<WorkoutEntry[]>(() =>
    resume?.entries ?? sess.main.map(rx => ({
      exerciseId: rx.exerciseId,
      sets: Array.from({ length: rx.sets }, () => ({ kg: null, reps: null, rpe: null, done: false })),
    })))
  const [mobility, setMobility] = useState<string[]>(() => resume?.mobility_done ?? [])
  const [rest, setRest] = useState<Rest | null>(null)
  const [summary, setSummary] = useState<Workout | null>(null)

  // 草稿自动保存
  useEffect(() => {
    if (summary) return
    const d: Draft = { person_id: pid, session_id: sessionId, started_at: startedAt, entries, mobility_done: mobility }
    const t = setTimeout(() => saveDraft(d), 400)
    return () => clearTimeout(t)
  }, [entries, mobility, pid, sessionId, startedAt, saveDraft, summary])

  const restSecFor = (exId: string) => sess.main.find(r => r.exerciseId === exId)?.restSec ?? 60
  const lastEx = useRef<string | null>(null)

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
        .flatMap(w => w.entries.filter(x => x.exerciseId === e.exerciseId).flatMap(x => x.sets))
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

  const lastRx = lastEx.current ? restSecFor(lastEx.current) : 60

  const Checklist = ({ title, items }: { title: string; items: { exerciseId: string; dose: string }[] }) => (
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
            <button className={`check${done ? ' on' : ''}`} onClick={() => toggleMob(it.exerciseId)}>
              {done ? '✓' : '○'}
            </button>
          </div>
        )
      })}
    </section>
  )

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

      <Checklist title="热身" items={sess.warmup} />

      <section className="ex-list">
        <h3 className="cl-title">正式训练</h3>
        {sess.main.map((rx) => {
          const entry = entries.find(e => e.exerciseId === rx.exerciseId)!
          return (
            <ExerciseBlock key={rx.exerciseId} entry={entry} rx={rx} person={pid}
              workouts={workouts}
              onCheck={() => { lastEx.current = rx.exerciseId; setRest({ until: Date.now() + rx.restSec * 1000, total: rx.restSec }) }}
              onChange={ne => setEntries(es => es.map(e => e.exerciseId === ne.exerciseId ? ne : e))} />
          )
        })}
      </section>

      <Checklist title="放松拉伸" items={sess.cooldown} />

      {rest && <RestBar rest={rest} onSkip={() => setRest(null)}
        onAdd={() => setRest(r => r && { ...r, until: r.until + 15000, total: r.total + 15 })} />}

      <div className="finish-bar">
        <span className="finish-stats">{setsDone} 组 · {Math.round(volume)} kg·次 · 建议休息 {lastRx}s</span>
        <button className="btn btn-primary btn-lg" onClick={finish}>完成训练</button>
      </div>
    </div>
  )
}
