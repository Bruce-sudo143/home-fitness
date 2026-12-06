import { Fragment, useState } from 'react'
import { EXERCISES } from '../data/exercises'
import { PEOPLE, PRINCIPLES, type Prescription, type Session } from '../data/program'
import { useData } from '../lib/useData'
import { Sec } from '../components/bits'
import type { PersonId } from '../lib/types'

const exName = (id: string) => EXERCISES.find(e => e.id === id)?.name ?? id
const DAYS = ['一', '二', '三', '四', '五', '六', '日']

function RxEditor({ rx, onChange }: { rx: Prescription; onChange: (r: Prescription) => void }) {
  const ex = EXERCISES.find(e => e.id === rx.exerciseId)
  const num = (label: string, key: keyof Prescription, step = 1) => (
    <label className="rx-field">{label}
      <input className="input input-num" type="number" step={step} min={key === 'sets' ? 1 : 0} max={key === 'sets' ? 100 : undefined}
        value={(rx[key] as number | undefined) ?? ''}
        onChange={e => {
          const optional = key === 'startKg' || key === 'stepKg'
          const value = e.currentTarget.valueAsNumber
          if (optional && e.currentTarget.value === '') onChange({ ...rx, [key]: undefined })
          else if (Number.isFinite(value) && value >= 0 &&
            (key !== 'sets' || (Number.isInteger(value) && value >= 1 && value <= 100))) {
            onChange({ ...rx, [key]: value })
          }
        }} />
    </label>
  )
  return (
    <tr className="rx-edit-row">
      <td colSpan={6}>
        <div className="rx-edit">
          <label className="rx-field">替换动作
            <select className="select" value={rx.exerciseId}
              onChange={e => onChange({ ...rx, exerciseId: e.target.value })}>
              {EXERCISES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          {num('组数', 'sets')}
          {num('下限', 'min')}
          {num('上限', 'max')}
          {ex?.kind === 'weight' && num('起始 kg', 'startKg', 0.5)}
          {ex?.kind === 'weight' && num('步进 kg', 'stepKg', 0.5)}
          {num('休息 s', 'restSec', 5)}
          <label className="rx-field">备注
            <input className="input" value={rx.note ?? ''} onChange={e => onChange({ ...rx, note: e.target.value || undefined })} />
          </label>
        </div>
      </td>
    </tr>
  )
}

function SessionBlock({ session, personId, editId, setEditId, onRx }: {
  session: Session; personId: PersonId
  editId: string | null; setEditId: (s: string | null) => void
  onRx: (sessionId: string, idx: number, rx: Prescription) => void
}) {
  void personId
  return (
    <div className="plan-session">
      <table className="plan-table">
        <thead>
          <tr><th>动作</th><th>组 × 次</th><th>kg</th><th>步进</th><th>休息</th><th></th></tr>
        </thead>
        <tbody>
          {session.main.map((rx, i) => (
            <Fragment key={i}>
              <tr>
                <td className="pt-name">{exName(rx.exerciseId)}{rx.perSide && <i className="pt-tag">每侧</i>}{rx.tempo && <i className="pt-tag">{rx.tempo}</i>}</td>
                <td className="pt-num">{rx.sets} × {rx.min}–{rx.max}</td>
                <td className="pt-num">{rx.startKg != null ? rx.startKg : '—'}</td>
                <td className="pt-num">{rx.stepKg != null ? `+${rx.stepKg}` : '—'}</td>
                <td className="pt-num">{rx.restSec}s</td>
                <td><button className="btn-mini" onClick={() => setEditId(editId === `${session.id}-${i}` ? null : `${session.id}-${i}`)}>
                  {editId === `${session.id}-${i}` ? '收起' : '编辑'}</button></td>
              </tr>
              {editId === `${session.id}-${i}` && (
                <RxEditor key={`edit-${i}`} rx={rx} onChange={r => onRx(session.id, i, r)} />
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      <p className="plan-mob">
        热身：{session.warmup.map(m => `${exName(m.exerciseId)} ${m.dose}`).join(' · ')}<br />
        放松：{session.cooldown.map(m => `${exName(m.exerciseId)} ${m.dose}`).join(' · ')}
      </p>
    </div>
  )
}

export default function Plan() {
  const { programFor, scheduleFor, saveProgram, resetProgram } = useData()
  const [tab, setTab] = useState<PersonId>('wife')
  const [editId, setEditId] = useState<string | null>(null)
  const program = programFor(tab)
  const schedule = scheduleFor(tab)
  const person = PEOPLE.find(p => p.id === tab)!

  const setRx = (sessionId: string, idx: number, rx: Prescription) => {
    saveProgram(tab, {
      ...program,
      sessions: program.sessions.map(s => s.id === sessionId
        ? { ...s, main: s.main.map((r, i) => i === idx ? rx : r) } : s),
    }, schedule)
  }

  return (
    <div>
      <header className="page-head reveal">
        <p className="page-kicker">The Program</p>
        <h1 className="page-title">训练计划</h1>
      </header>
      <div className="filter-row">
        {PEOPLE.map(p => (
          <button key={p.id} className={`fbtn person-${p.id}${tab === p.id ? ' on' : ''}`} onClick={() => setTab(p.id)}>
            {p.name}
          </button>
        ))}
        <button className="btn btn-small btn-ghost" onClick={() => {
          if (confirm('恢复默认计划？你的修改会被清除。')) resetProgram(tab)
        }}>恢复默认</button>
      </div>
      <p className="plan-goal">{person.goal}</p>

      <div className="sched-edit">
        <span className="rx-field-label">排期：</span>
        <button className={`fbtn${schedule.mode === 'weekdays' ? ' on' : ''}`}
          onClick={() => saveProgram(tab, program, { mode: 'weekdays', days: schedule.mode === 'weekdays' ? schedule.days : [1, 3, 5] })}>
          固定星期</button>
        <button className={`fbtn${schedule.mode === 'rotation' ? ' on' : ''}`}
          onClick={() => saveProgram(tab, program, { mode: 'rotation' })}>A→B→C 轮换</button>
        {schedule.mode === 'weekdays' && (
          <span className="rpe-chips">
            {DAYS.map((d, i) => {
              const day = i + 1
              const on = schedule.mode === 'weekdays' && schedule.days.includes(day)
              return <button key={d} className={`rpe${on ? ' on' : ''}`}
                onClick={() => saveProgram(tab, program, {
                  mode: 'weekdays',
                  days: on ? schedule.days.filter(x => x !== day) : [...schedule.days, day].sort(),
                })}>{d}</button>
            })}
          </span>
        )}
      </div>

      {program.sessions.map((s, i) => (
        <div key={s.id} className="reveal" style={{ animationDelay: `${i * 60}ms` }}>
          <Sec num={`0${i + 1}`} title={`Session ${s.id} · ${s.title}`} right={s.focus} />
          <SessionBlock session={s} personId={tab} editId={editId} setEditId={setEditId} onRx={setRx} />
        </div>
      ))}

      <Sec num="04" title="训练原则" />
      <div className="principles">
        {PRINCIPLES.map((p, i) => (
          <article key={i} className="principle">
            <h4>{p.title}</h4>
            <p>{p.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
