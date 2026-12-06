import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EXERCISES } from '../data/exercises'
import { Sec, ChartTip } from '../components/bits'
import { useData } from '../lib/useData'
import type { PersonId } from '../lib/types'

const CURSOR_STYLE = { fill: 'var(--ink)', fillOpacity: 0.06 }

export default function Progress() {
  const { workouts } = useData()
  const [person, setPerson] = useState<PersonId>('wife')
  const trained = useMemo(() => {
    const ids = new Set<string>()
    workouts.filter(w => w.person_id === person && !w.deleted)
      .forEach(w => w.entries.forEach(e => { if (e.sets.some(s => s.done)) ids.add(e.exerciseId) }))
    return EXERCISES.filter(e => ids.has(e.id))
  }, [workouts, person])
  const [exId, setExId] = useState<string>('')
  const ex = trained.find(e => e.id === exId) ?? trained[0]

  const series = useMemo(() => workouts
    .filter(w => w.person_id === person && !w.deleted && w.finished_at)
    .sort((a, b) => a.started_at.localeCompare(b.started_at))
    .flatMap(w => {
      const e = w.entries.find(x => x.exerciseId === ex?.id)
      if (!e) return []
      const done = e.sets.filter(s => s.done)
      if (!done.length) return []
      return [{
        date: w.date.slice(5),
        top: Math.max(...done.map(s => s.kg ?? 0)) || null,
        vol: Math.round(done.reduce((v, s) => v + (s.kg ?? 0) * (s.reps ?? 0), 0)),
        best: Math.max(...done.map(s => s.reps ?? 0)),
      }]
    }), [workouts, person, ex])

  const weekly = useMemo(() => {
    const map = new Map<string, { wife: number; me: number }>()
    for (const w of workouts) {
      if (w.deleted || !w.finished_at) continue
      const d = new Date(w.date)
      const dow = (d.getDay() + 6) % 7
      const m = new Date(d); m.setDate(d.getDate() - dow)
      const key = `${m.getMonth() + 1}/${m.getDate()}`
      const c = map.get(key) ?? { wife: 0, me: 0 }
      c[w.person_id]++
      map.set(key, c)
    }
    return [...map.entries()].slice(-12).map(([week, v]) => ({ week, ...v }))
  }, [workouts])

  const isWeight = ex?.kind === 'weight'

  return (
    <div>
      <header className="page-head reveal">
        <p className="page-kicker">Progress</p>
        <h1 className="page-title">进度</h1>
      </header>
      <Sec num="01" title="动作曲线" />
      <div className="pickers">
        <div className="filter-row">
          {(['wife', 'me'] as PersonId[]).map(p => (
            <button key={p} className={`fbtn person-${p}${person === p ? ' on' : ''}`}
              onClick={() => { setPerson(p); setExId('') }}>
              {p === 'wife' ? '老婆' : '我'}
            </button>
          ))}
        </div>
        <select className="select" value={ex?.id ?? ''} onChange={e => setExId(e.target.value)}>
          {trained.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>
      {series.length === 0 ? <p className="empty">该动作暂无记录</p> : series.length === 1 ? (
        <>
          <div className={`chart-card person-${person}`}>
            <p className="single-point">
              <b>{series[0].date}</b> · {isWeight ? `${series[0].top} kg` : `最佳 ${series[0].best}`} · 容量 {series[0].vol}
            </p>
            <p className="empty">多练几次就能看到曲线。</p>
          </div>
        </>
      ) : (
        <div className={`chart-card person-${person}`}>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: -14 }}>
              <CartesianGrid stroke="var(--hairline)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
              <YAxis yAxisId="l" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
              <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
              <Tooltip content={<ChartTip />} cursor={CURSOR_STYLE} />
              <Line yAxisId="l" type="monotone" dataKey={isWeight ? 'top' : 'best'}
                name={isWeight ? '最高重量 kg' : '最佳 (次/秒/米)'}
                stroke={person === 'wife' ? 'var(--wife)' : 'var(--me)'} strokeWidth={2.5} dot={{ r: 3.5 }} connectNulls />
              <Line yAxisId="r" type="monotone" dataKey="vol" name="容量 kg·次"
                stroke="var(--ink-soft)" strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <Sec num="02" title="每周训练次数" />
      <div className="chart-card">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={weekly} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
            <CartesianGrid stroke="var(--hairline)" vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
            <Tooltip content={<ChartTip />} cursor={CURSOR_STYLE} />
            <Bar dataKey="wife" name="老婆" fill="var(--wife)" radius={[3, 3, 0, 0]} />
            <Bar dataKey="me" name="我" fill="var(--me)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
