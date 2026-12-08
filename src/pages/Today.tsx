import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PEOPLE } from '../data/program'
import { EXERCISES } from '../data/exercises'
import { useData } from '../lib/useData'
import { nextSession } from '../lib/progression'
import { todayStr } from '../lib/types'
import type { PersonId } from '../lib/types'

const DAY_NAME = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] // index = JS getDay
const WD = ['一', '二', '三', '四', '五', '六', '日']

function fmt(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function lastDate(ws: { person_id: string; finished_at: string | null; deleted: boolean; started_at: string; date: string }[], p: string) {
  const f = ws.filter(w => w.person_id === p && w.finished_at && !w.deleted)
    .sort((a, b) => b.started_at.localeCompare(a.started_at))[0]
  return f?.date ?? null
}

function weekCount(ws: { person_id: string; date: string; deleted: boolean; finished_at: string | null }[], p: string, mondayStr: string) {
  return ws.filter(w => w.person_id === p && !w.deleted && w.finished_at && w.date >= mondayStr).length
}

function streak(ws: { person_id: string; date: string; deleted: boolean; finished_at: string | null }[], p: string) {
  const days = new Set(ws.filter(w => w.person_id === p && !w.deleted && w.finished_at).map(w => w.date))
  let n = 0
  const d = new Date()
  if (!days.has(todayStr())) d.setDate(d.getDate() - 1)
  for (;;) {
    if (days.has(fmt(d))) { n++; d.setDate(d.getDate() - 1) } else break
  }
  return n
}

/** wife 休息日时：下一个训练日是星期几 + 那天的 session */
function nextDayInfo(days: number[], nextId: 'A' | 'B' | 'C', title: string) {
  const today = new Date()
  const wdToday = today.getDay() === 0 ? 7 : today.getDay()
  for (let i = 1; i <= 7; i++) {
    const wd = ((wdToday + i - 1) % 7) + 1
    if (days.includes(wd)) {
      const d = new Date(today); d.setDate(today.getDate() + i)
      return `下一次 ${DAY_NAME[d.getDay()]} · ${nextId} ${title}`
    }
  }
  return ''
}

function PersonCard({ pid, index }: { pid: PersonId; index: number }) {
  const { workouts, programFor, scheduleFor } = useData()
  const person = PEOPLE.find(p => p.id === pid)!
  const schedule = scheduleFor(pid)
  const next = nextSession({ id: pid, schedule }, workouts)
  const program = programFor(pid)
  const monday = mondayOf(new Date())
  const last = lastDate(workouts, pid)
  const count = weekCount(workouts, pid, monday)
  const st = streak(workouts, pid)

  const resting = next.type === 'rest'
  // 休息日也按顺延推荐下一场
  const finished = workouts.filter(w => !w.deleted && w.finished_at && w.person_id === pid)
    .sort((a, b) => b.started_at.localeCompare(a.started_at))[0]
  const ORDER = ['A', 'B', 'C'] as const
  const recommended = next.type === 'train' ? next.session
    : finished ? ORDER[(ORDER.indexOf(finished.session_id) + 1) % 3] : 'A'
  const [choice, setPicked] = useState<'A' | 'B' | 'C' | null>(null)
  const picked = choice ?? recommended
  const session = program.sessions.find(s => s.id === picked)!
  const recTitle = program.sessions.find(s => s.id === recommended)!.title
  const dayText = resting && schedule.mode === 'weekdays' ? nextDayInfo(schedule.days, recommended, recTitle) : ''

  return (
    <section className={`person-card person-${pid} reveal`} style={{ animationDelay: `${index * 90}ms` }}>
      <div className="pc-num">0{index + 1}</div>
      <h2 className="pc-name">{person.name}</h2>
      <p className="pc-goal">{person.goal}</p>
      <div className="pc-next">
        {resting && <span className="pc-rest">今天休息{dayText && <small> · {dayText}</small>}</span>}
        <p className="pc-pick-label">选择今天的训练</p>
        <div className="pc-picker" role="radiogroup" aria-label={`${person.name}今天的训练`}>
          {program.sessions.map(s => (
            <button
              key={s.id} type="button" role="radio" aria-checked={s.id === picked}
              className={`pc-option${s.id === picked ? ' on' : ''}`}
              onClick={() => setPicked(s.id)}
            >
              <span className="pc-option-id">{s.id}{s.id === recommended && <em>推荐</em>}</span>
              <span className="pc-option-title">{s.title}</span>
            </button>
          ))}
        </div>
        <span className="pc-sub">{session.focus} · {session.main.length} 个正式动作</span>
      </div>
      <dl className="pc-stats">
        <div><dt>上次训练</dt><dd>{last ?? '—'}</dd></div>
        <div><dt>本周</dt><dd className="big-num">{count}<small> 次</small></dd></div>
        <div><dt>连续</dt><dd className="big-num">{st}<small> 天</small></dd></div>
      </dl>
      <Link to={`/train/${pid}/${session.id}`} className={`btn ${resting ? 'btn-ghost' : 'btn-primary'}`}>
        {resting ? '仍然训练' : '开始训练'} · {session.title} →
      </Link>
    </section>
  )
}

function mondayOf(d: Date) {
  const m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return fmt(m)
}

function WeekStrip() {
  const { workouts, scheduleFor } = useData()
  const monday = mondayOf(new Date())
  const cells = useMemo(() => {
    const out = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday + 'T00:00:00')
      d.setDate(d.getDate() + i)
      out.push(fmt(d))
    }
    return out
  }, [monday])
  const today = todayStr()
  const wifeDays = (() => {
    const s = scheduleFor('wife')
    return s.mode === 'weekdays' ? s.days : []
  })()

  return (
    <div className="week-strip reveal">
      <div className="ws-row ws-days">
        <span className="ws-name" />
        {cells.map((d, i) => (
          <span key={d} className={`ws-cell ws-dow${d === today ? ' today' : ''}`}>{WD[i]}</span>
        ))}
      </div>
      {(['wife', 'me'] as PersonId[]).map(pid => (
        <div key={pid} className="ws-row">
          <span className={`ws-name ws-${pid}`}>{pid === 'wife' ? '老婆' : '我'}</span>
          {cells.map((d, i) => {
            const did = workouts.some(w => w.person_id === pid && w.date === d && !w.deleted && w.finished_at)
            const planned = pid === 'wife' && wifeDays.includes(i + 1)
            return (
              <span key={d} className={`ws-cell${did ? ` did ws-${pid}` : ''}${d === today ? ' today' : ''}`}>
                {did ? '●' : planned ? '○' : ''}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function PostureTip() {
  const tips = useMemo(() => EXERCISES.map(e => e.postureNote).filter((x): x is string => Boolean(x)), [])
  const tip = tips[new Date().getDate() % tips.length]
  return <p className="posture-tip reveal"><span className="pt-label">体态笔记</span>{tip}</p>
}

export default function Today() {
  const { draft, saveDraft } = useData()
  const nav = useNavigate()
  return (
    <div className="today">
      <header className="page-head reveal">
        <p className="page-kicker">{todayStr()}</p>
        <h1 className="page-title">今日训练</h1>
        <p className="page-lede">一对哑铃，两个人。选定名字，开始今天的一课。</p>
      </header>
      {draft && (
        <div className="draft-banner reveal">
          <span>有未完成的训练（{draft.person_id === 'wife' ? '老婆' : '我'} · Session {draft.session_id}）</span>
          <span className="draft-actions">
            <button className="btn btn-small" onClick={() => nav(`/train/${draft.person_id}/${draft.session_id}`)}>继续</button>
            <button className="btn btn-small btn-ghost" onClick={() => saveDraft(null)}>丢弃</button>
          </span>
        </div>
      )}
      <div className="person-grid">
        <PersonCard pid="wife" index={0} />
        <PersonCard pid="me" index={1} />
      </div>
      <WeekStrip />
      <PostureTip />
    </div>
  )
}
