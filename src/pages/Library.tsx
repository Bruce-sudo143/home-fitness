import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseThumbnail } from '../components/ExerciseDemo'
import { MuscleChips } from '../components/bits'
import { EXERCISES, MUSCLE_LABEL, type ExerciseKind, type Muscle } from '../data/exercises'

const KIND_LABEL: Record<ExerciseKind, string> = {
  weight: '力量', bodyweight: '力量', distance: '力量', time: '核心', mobility: '热身拉伸',
}
const KIND_GROUPS = ['全部', '力量', '核心', '热身拉伸'] as const

export default function Library() {
  const [muscle, setMuscle] = useState<Muscle | 'all'>('all')
  const [kind, setKind] = useState<(typeof KIND_GROUPS)[number]>('全部')
  const [q, setQ] = useState('')

  const muscles = useMemo(() => {
    const set = new Set<Muscle>()
    EXERCISES.forEach(e => e.primary.forEach(m => set.add(m)))
    return [...set]
  }, [])

  const list = EXERCISES.filter(e => {
    if (muscle !== 'all' && !e.primary.includes(muscle) && !e.secondary.includes(muscle)) return false
    if (kind !== '全部' && KIND_LABEL[e.kind] !== kind) return false
    if (q && !e.name.includes(q) && !e.en.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  return (
    <div>
      <header className="page-head reveal">
        <p className="page-kicker">{EXERCISES.length} 个动作</p>
        <h1 className="page-title">动作库</h1>
      </header>
      <div className="filters reveal">
        <input className="search" placeholder="搜索动作…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="filter-row">
          {KIND_GROUPS.map(k => (
            <button key={k} className={`fbtn${kind === k ? ' on' : ''}`} onClick={() => setKind(k)}>{k}</button>
          ))}
        </div>
        <div className="filter-row filter-scroll muscle-row">
          <button className={`fbtn${muscle === 'all' ? ' on' : ''}`} onClick={() => setMuscle('all')}>全部肌群</button>
          {muscles.map(m => (
            <button key={m} className={`fbtn${muscle === m ? ' on' : ''}`} onClick={() => setMuscle(m)}>{MUSCLE_LABEL[m]}</button>
          ))}
        </div>
      </div>
      <div className="lib-grid">
        {list.map((e, i) => (
          <Link to={`/library/${e.id}`} key={e.id} className="lib-card reveal" style={{ animationDelay: `${(i % 12) * 40}ms` }}>
            <ExerciseThumbnail exercise={e} />
            <div className="lib-info">
              <b className="lib-name">{e.name}</b>
              <span className="lib-en">{e.en}</span>
              <MuscleChips muscles={e.primary} soft />
            </div>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="empty">没有匹配的动作</p>}
    </div>
  )
}
