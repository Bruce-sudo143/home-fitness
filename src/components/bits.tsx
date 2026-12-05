import type { Muscle } from '../data/exercises'
import { MUSCLE_LABEL } from '../data/exercises'

export function MuscleChips({ muscles, soft }: { muscles: Muscle[]; soft?: boolean }) {
  return (
    <span className="chips">
      {muscles.map(m => <em key={m} className={`chip${soft ? ' chip-soft' : ''}`}>{MUSCLE_LABEL[m]}</em>)}
    </span>
  )
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, unit, placeholder }:
  { value: number | null; onChange: (v: number | null) => void; step?: number; min?: number; max?: number; unit?: string; placeholder?: string }) {
  const v = value ?? null
  const dec = (step % 1 !== 0) ? 1 : 0
  const bump = (d: number) => {
    const next = Math.min(max, Math.max(min, ((v ?? min) + d * step)))
    onChange(Number(next.toFixed(dec)))
  }
  return (
    <span className="stepper">
      <button type="button" className="step-btn" onClick={() => bump(-1)} aria-label="减少">−</button>
      <input
        className="step-input"
        inputMode="decimal"
        placeholder={placeholder}
        value={v ?? ''}
        onChange={e => {
          const t = e.target.value
          if (t === '') { onChange(null); return }
          const n = Number(t)
          if (!Number.isNaN(n)) onChange(n)
        }}
      />
      {unit && <i className="step-unit">{unit}</i>}
      <button type="button" className="step-btn" onClick={() => bump(1)} aria-label="增加">＋</button>
    </span>
  )
}

/** recharts 统一样式的 tooltip / 半透明 cursor */
export function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name?: string; value?: number | string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tip">
      <p className="chart-tip-label">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="chart-tip-row">
          <i style={{ background: p.color }} />{p.name}：<b>{p.value}</b>
        </p>
      ))}
    </div>
  )
}
export const CURSOR_STYLE = { fill: 'var(--ink)', fillOpacity: 0.06 }

export function Sec({ num, title, right }: { num: string; title: string; right?: React.ReactNode }) {
  return (
    <header className="sec-head">
      <span className="sec-num">{num}</span>
      <h2 className="sec-title">{title}</h2>
      <span className="sec-right">{right}</span>
    </header>
  )
}
