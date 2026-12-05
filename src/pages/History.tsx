import { useMemo, useState } from 'react'
import { useData } from '../lib/DataContext'
import { EXERCISES } from '../data/exercises'
import { Sec } from '../components/bits'
import { nowIso } from '../lib/types'
import type { Workout } from '../lib/types'

const exName = (id: string) => EXERCISES.find(e => e.id === id)?.name ?? id

function Heatmap({ workouts }: { workouts: Workout[] }) {
  const { weeks, months } = useMemo(() => {
    const map = new Map<string, { wife: number; me: number }>()
    for (const w of workouts) {
      if (w.deleted || !w.finished_at) continue
      const c = map.get(w.date) ?? { wife: 0, me: 0 }
      c[w.person_id]++
      map.set(w.date, c)
    }
    const today = new Date()
    const cells: { date: string; wife: number; me: number; month: number }[] = []
    const start = new Date(today)
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 25 * 7)
    for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const c = map.get(s) ?? { wife: 0, me: 0 }
      cells.push({ date: s, ...c, month: d.getMonth() + 1 })
    }
    const weeks: typeof cells[] = []
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
    // 月份标签：每周第一天所在的月份，变化时标注
    const months: (string | null)[] = []
    let prev = 0
    for (const wk of weeks) {
      const m = wk[0].month
      months.push(m !== prev ? `${m}月` : null)
      prev = m
    }
    return { weeks, months }
  }, [workouts])

  const DOW = ['一', '', '三', '', '五', '', '日']
  return (
    <div className="heatmap-wrap">
      <div className="heatmap" role="img" aria-label="训练日历热力图">
        <div className="hm-dows">
          <span className="hm-dow-spacer" />
          {DOW.map((d, i) => <span key={i} className="hm-dow">{d}</span>)}
        </div>
        {weeks.map((wk, i) => (
          <div key={i} className="hm-col">
            <span className="hm-month">{months[i] ?? ''}</span>
            {wk.map(c => (
              <span key={c.date} className="hm-cell" title={`${c.date} 老婆×${c.wife} 我×${c.me}`}>
                <i className="hm-wife" style={{ opacity: c.wife ? 1 : 0 }} />
                <i className="hm-me" style={{ opacity: c.me ? 1 : 0 }} />
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="hm-legend">
        <span><i className="hm-wife" /> 老婆</span>
        <span><i className="hm-me" /> 我</span>
      </div>
    </div>
  )
}

export default function History() {
  const { workouts, deleteWorkout, saveWorkout } = useData()
  const [open, setOpen] = useState<string | null>(null)
  const list = useMemo(() => workouts
    .filter(w => !w.deleted && w.finished_at)
    .sort((a, b) => b.started_at.localeCompare(a.started_at)), [workouts])

  return (
    <div>
      <header className="page-head reveal">
        <p className="page-kicker">{list.length} 次训练</p>
        <h1 className="page-title">记录</h1>
      </header>
      <Sec num="01" title="近六个月" />
      <Heatmap workouts={workouts} />
      <Sec num="02" title="训练列表" />
      <div className="hist-list">
        {list.map(w => {
          const sets = w.entries.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0)
          const vol = Math.round(w.entries.reduce((v, e) =>
            v + e.sets.filter(s => s.done).reduce((x, s) => x + (s.kg ?? 0) * (s.reps ?? 0), 0), 0))
          const mins = w.finished_at
            ? Math.round((new Date(w.finished_at).getTime() - new Date(w.started_at).getTime()) / 60000) : 0
          const isOpen = open === w.id
          return (
            <article key={w.id} className={`hist-card person-${w.person_id}`}>
              <button className="hist-head" onClick={() => setOpen(isOpen ? null : w.id)}>
                <span className="hist-person">{w.person_id === 'wife' ? '老婆' : '我'}</span>
                <span className="hist-session">Session {w.session_id}</span>
                <span className="hist-date">{w.date}</span>
                <span className="hist-meta">{mins}′ · {sets} 组 · {vol} kg·次</span>
                <span className="hist-caret">{isOpen ? '▲' : '▼'}</span>
              </button>
              {isOpen && (
                <div className="hist-detail">
                  {w.entries.map((e, ei) => (
                    <div key={e.exerciseId} className="hist-ex">
                      <b>{exName(e.exerciseId)}</b>
                      <span className="hist-sets">
                        {e.sets.map((st, si) => (
                          <span key={si} className={`hist-set${st.done ? ' st-done' : ' st-skip'}`}>
                            <input className="hist-input" inputMode="decimal" placeholder="kg"
                              value={st.kg ?? ''} onChange={ev => {
                                const kg = ev.target.value === '' ? null : Number(ev.target.value)
                                if (ev.target.value !== '' && Number.isNaN(kg)) return
                                const entries = w.entries.map((x, j) => j === ei
                                  ? { ...x, sets: x.sets.map((y, k) => k === si ? { ...y, kg } : y) } : x)
                                saveWorkout({ ...w, entries, updated_at: nowIso() })
                              }} />
                            ×
                            <input className="hist-input" inputMode="numeric" placeholder="次"
                              value={st.reps ?? ''} onChange={ev => {
                                const reps = ev.target.value === '' ? null : Number(ev.target.value)
                                if (ev.target.value !== '' && Number.isNaN(reps)) return
                                const entries = w.entries.map((x, j) => j === ei
                                  ? { ...x, sets: x.sets.map((y, k) => k === si ? { ...y, reps } : y) } : x)
                                saveWorkout({ ...w, entries, updated_at: nowIso() })
                              }} />
                            <button className="hist-tick" onClick={() => {
                              const entries = w.entries.map((x, j) => j === ei
                                ? { ...x, sets: x.sets.map((y, k) => k === si ? { ...y, done: !y.done } : y) } : x)
                              saveWorkout({ ...w, entries, updated_at: nowIso() })
                            }}>{st.done ? '✓' : '○'}</button>
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                  {w.mobility_done.length > 0 && (
                    <p className="hist-mob">柔韧：{w.mobility_done.map(exName).join('、')}</p>
                  )}
                  <button className="btn btn-small btn-danger" onClick={() => {
                    if (confirm('删除这条记录？')) deleteWorkout(w.id)
                  }}>删除记录</button>
                </div>
              )}
            </article>
          )
        })}
        {list.length === 0 && <p className="empty">还没有训练记录 — 从「今日」开始第一课吧。</p>}
      </div>
    </div>
  )
}
