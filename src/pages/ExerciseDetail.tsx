import { Link, useParams } from 'react-router-dom'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import ExerciseDemo from '../components/ExerciseDemo'
import { MuscleChips, Sec, ChartTip } from '../components/bits'
import { EXERCISES } from '../data/exercises'
import { DEFAULT_PROGRAMS } from '../data/program'
import { useData } from '../lib/useData'
import type { PersonId } from '../lib/types'

export default function ExerciseDetail() {
  const { id } = useParams()
  const { workouts, programFor } = useData()
  const ex = EXERCISES.find(e => e.id === id)
  if (!ex) return <p className="empty">未找到动作。<Link to="/library">返回动作库</Link></p>

  const usedBy: { person: string; session: string; title: string }[] = []
  for (const pid of ['wife', 'me'] as PersonId[]) {
    const p = programFor(pid) ?? DEFAULT_PROGRAMS[pid]
    for (const s of p.sessions) {
      const inMain = s.main.some(r => r.exerciseId === ex.id)
      const inMob = s.warmup.some(m => m.exerciseId === ex.id) || s.cooldown.some(m => m.exerciseId === ex.id)
      if (inMain || inMob) usedBy.push({ person: pid === 'wife' ? '老婆' : '我', session: s.id, title: s.title })
    }
  }

  const history = (pid: PersonId) => workouts
    .filter(w => w.person_id === pid && !w.deleted && w.finished_at)
    .flatMap(w => {
      const e = w.entries.find(x => x.exerciseId === ex.id)
      if (!e) return []
      const done = e.sets.filter(s => s.done)
      if (!done.length) return []
      const topKg = Math.max(...done.map(s => s.kg ?? 0))
      const vol = done.reduce((v, s) => v + (s.kg ?? 0) * (s.reps ?? 0), 0)
      const bestRep = Math.max(...done.map(s => s.reps ?? 0))
      return [{ date: w.date.slice(5), topKg: topKg || null, vol, bestRep }]
    })
    .sort((a, b) => a.date.localeCompare(b.date))

  const isWeight = ex.kind === 'weight'

  return (
    <div className="page-narrow">
      <p className="back"><Link to="/library">← 动作库</Link></p>
      <header className="page-head">
        <p className="page-kicker">{ex.en}</p>
        <h1 className="page-title">{ex.name}</h1>
        <div className="detail-chips">
          <MuscleChips muscles={ex.primary} />
          {ex.secondary.length > 0 && <MuscleChips muscles={ex.secondary} soft />}
        </div>
      </header>

      <ExerciseDemo key={ex.id} exercise={ex} size="lg" />

      <Sec num="01" title="动作要领" />
      <ol className="cues-list">{ex.cues.map((c, i) => <li key={i}>{c}</li>)}</ol>

      <Sec num="02" title="常见错误" />
      <ul className="mistake-list">{ex.mistakes.map((m, i) => <li key={i}>{m}</li>)}</ul>

      {(ex.postureNote || ex.homeTip) && (
        <>
          <Sec num="03" title="体态与居家" />
          {ex.postureNote && <p className="posture-note">{ex.postureNote}</p>}
          {ex.homeTip && <p className="posture-note">居家提示：{ex.homeTip}</p>}
        </>
      )}

      {usedBy.length > 0 && (
        <>
          <Sec num="04" title="出现于" />
          <ul className="usedby">{usedBy.map((u, i) => <li key={i}>{u.person} · Session {u.session}「{u.title}」</li>)}</ul>
        </>
      )}

      <Sec num="05" title="历史表现" />
      {(['wife', 'me'] as PersonId[]).map(pid => {
        const data = history(pid)
        return (
          <div key={pid} className={`hist-block person-${pid}`}>
            <h4>{pid === 'wife' ? '老婆' : '我'}</h4>
            {data.length === 0 ? <p className="empty">暂无记录</p> : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="var(--hairline)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
                  <YAxis tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
                  <Tooltip content={<ChartTip />} cursor={{ fill: 'var(--ink)', fillOpacity: 0.06 }} />
                  <Line type="monotone" dataKey={isWeight ? 'topKg' : 'bestRep'}
                    name={isWeight ? '最高重量 kg' : '最佳次数/秒'}
                    stroke={pid === 'wife' ? 'var(--wife)' : 'var(--me)'}
                    strokeWidth={2} dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        )
      })}
    </div>
  )
}
