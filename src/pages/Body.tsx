import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Sec, Stepper, ChartTip } from '../components/bits'
import { useData } from '../lib/DataContext'
import { nowIso, todayStr, uid } from '../lib/types'
import type { BodyMetric, PersonId } from '../lib/types'

const POSTURE_LABEL = { roundShoulder: '圆肩', forwardHead: '头前伸', lowerBack: '腰背不适' } as const

function MetricForm({ person, edit, onClose }: { person: PersonId; edit?: BodyMetric; onClose: () => void }) {
  const { saveMetric } = useData()
  const [date, setDate] = useState(edit?.date ?? todayStr())
  const [weight, setWeight] = useState<number | null>(edit?.weight_kg ?? null)
  const [waist, setWaist] = useState<number | null>(edit?.waist_cm ?? null)
  const [posture, setPosture] = useState(edit?.posture ?? { roundShoulder: 3, forwardHead: 3, lowerBack: 3 })
  const [note, setNote] = useState(edit?.note ?? '')

  return (
    <div className="metric-form">
      <div className="form-row">
        <label>日期<input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} /></label>
      </div>
      <div className="form-row">
        <label>体重 <Stepper value={weight} onChange={setWeight} step={0.1} min={20} max={200} unit="kg" /></label>
        <label>腰围 <Stepper value={waist} onChange={setWaist} step={0.5} min={30} max={200} unit="cm" /></label>
      </div>
      <div className="form-row posture-row">
        {(Object.keys(POSTURE_LABEL) as (keyof typeof POSTURE_LABEL)[]).map(k => (
          <div key={k} className="posture-item">
            <span>{POSTURE_LABEL[k]}</span>
            <span className="rpe-chips">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} className={`rpe${posture[k] === n ? ' on' : ''}`}
                  onClick={() => setPosture({ ...posture, [k]: n })}>{n}</button>
              ))}
            </span>
            <small>1=很好 5=严重</small>
          </div>
        ))}
      </div>
      <div className="form-row">
        <label className="grow">备注<input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="可选" /></label>
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" onClick={() => {
          saveMetric({
            id: edit?.id ?? uid(), person_id: person, date,
            weight_kg: weight, waist_cm: waist, posture, note,
            updated_at: nowIso(), deleted: false,
          })
          onClose()
        }}>保存</button>
        <button className="btn btn-ghost" onClick={onClose}>取消</button>
      </div>
    </div>
  )
}

export default function Body() {
  const { metrics, deleteMetric } = useData()
  const [person, setPerson] = useState<PersonId>('wife')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<BodyMetric | null>(null)

  const list = useMemo(() => metrics
    .filter(m => m.person_id === person && !m.deleted)
    .sort((a, b) => b.date.localeCompare(a.date)), [metrics, person])

  const series = useMemo(() => list.slice().reverse().map(m => ({
    date: m.date.slice(5), weight: m.weight_kg, waist: m.waist_cm,
    ...(m.posture ?? {}),
  })), [list])

  return (
    <div>
      <header className="page-head reveal">
        <p className="page-kicker">Body Metrics</p>
        <h1 className="page-title">身体</h1>
        <p className="page-lede">体重、腰围与体态自评（1=很好，5=需要注意）。</p>
      </header>
      <div className="pickers">
        <div className="filter-row">
          {(['wife', 'me'] as PersonId[]).map(p => (
            <button key={p} className={`fbtn person-${p}${person === p ? ' on' : ''}`} onClick={() => setPerson(p)}>
              {p === 'wife' ? '老婆' : '我'}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-small" onClick={() => { setEditing(null); setAdding(a => !a) }}>
          {adding ? '收起' : '+ 记录'}
        </button>
      </div>
      {adding && <MetricForm person={person} onClose={() => setAdding(false)} />}

      <Sec num="01" title="趋势" />
      {series.length === 0 ? <p className="empty">暂无数据，先记一笔。</p> : (
        <>
          <div className={`chart-card person-${person}`}>
            <h4 className="chart-title">体重 kg / 腰围 cm</h4>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: -14 }}>
                <CartesianGrid stroke="var(--hairline)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
                <YAxis yAxisId="l" domain={['auto', 'auto']} tick={{ fontSize: 11 }} stroke="var(--ink-soft)" />
                <YAxis yAxisId="r" orientation="right" domain={['auto', 'auto']} tick={{ fontSize: 11 }} stroke="var(--ink-soft)" />
                <Tooltip content={<ChartTip />} cursor={{ fill: 'var(--ink)', fillOpacity: 0.06 }} />
                <Line yAxisId="l" dataKey="weight" name="体重 kg" stroke={person === 'wife' ? 'var(--wife)' : 'var(--me)'} strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                <Line yAxisId="r" dataKey="waist" name="腰围 cm" stroke="var(--ink-soft)" strokeDasharray="4 4" dot={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className={`chart-card person-${person}`}>
            <h4 className="chart-title">体态自评（越低越好）</h4>
            <ResponsiveContainer width="100%" height={190}>
              <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: -24 }}>
                <CartesianGrid stroke="var(--hairline)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="var(--ink-soft)" />
                <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} stroke="var(--ink-soft)" />
                <Tooltip content={<ChartTip />} cursor={{ fill: 'var(--ink)', fillOpacity: 0.06 }} />
                <Line dataKey="roundShoulder" name="圆肩" stroke="var(--wife)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line dataKey="forwardHead" name="头前伸" stroke="var(--me)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line dataKey="lowerBack" name="腰背不适" stroke="var(--sage)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <Sec num="02" title="历史记录" />
      <div className="metric-list">
        {list.map(m => (
          <div key={m.id}>
            {editing?.id === m.id ? (
              <MetricForm person={person} edit={m} onClose={() => setEditing(null)} />
            ) : (
              <div className="metric-row">
                <span className="m-date">{m.date}</span>
                <span>{m.weight_kg != null ? `${m.weight_kg} kg` : '—'}</span>
                <span>{m.waist_cm != null ? `${m.waist_cm} cm` : '—'}</span>
                {m.posture && <span className="m-posture">肩{m.posture.roundShoulder} 颈{m.posture.forwardHead} 腰{m.posture.lowerBack}</span>}
                {m.note && <span className="m-note">{m.note}</span>}
                <span className="m-actions">
                  <button className="btn-mini" onClick={() => setEditing(m)}>编辑</button>
                  <button className="btn-mini danger" onClick={() => confirm('删除？') && deleteMetric(m.id)}>删</button>
                </span>
              </div>
            )}
          </div>
        ))}
        {list.length === 0 && <p className="empty">还没有记录。</p>}
      </div>
    </div>
  )
}
