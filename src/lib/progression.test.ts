import { describe, it, expect } from 'vitest'
import { suggestWeight, nextSession } from './progression'
import { EXERCISES } from '../data/exercises'
import { PEOPLE } from '../data/program'
import type { Workout } from './types'

const ex = (id: string) => EXERCISES.find(e => e.id === id)!
const rx = { exerciseId: 'db-rdl', sets: 3, min: 10, max: 12, startKg: 6, stepKg: 1, restSec: 75 }

function w(person: 'me' | 'wife', sets: { kg: number | null; reps: number | null; done?: boolean }[], when = '2025-01-01T10:00:00Z'): Workout {
  return {
    id: Math.random().toString(36).slice(2), person_id: person, session_id: 'A',
    date: when.slice(0, 10), started_at: when, finished_at: when, notes: '',
    entries: [{ exerciseId: 'db-rdl', sets: sets.map(s => ({ rpe: null, done: s.done ?? true, ...s })) }],
    mobility_done: [], updated_at: when, deleted: false,
  }
}

describe('suggestWeight', () => {
  it('无历史 → 起始重量', () => {
    const s = suggestWeight([], 'wife', ex('db-rdl'), rx)
    expect(s.kg).toBe(6); expect(s.kind).toBe('start')
  })
  it('全部到 max → 加重一档', () => {
    const s = suggestWeight([w('wife', [{ kg: 6, reps: 12 }, { kg: 6, reps: 12 }, { kg: 6, reps: 13 }])], 'wife', ex('db-rdl'), rx)
    expect(s.kg).toBe(7); expect(s.kind).toBe('up')
  })
  it('到 12.5 顶 → 不再加重', () => {
    const s = suggestWeight([w('wife', [{ kg: 12.5, reps: 15 }, { kg: 12.5, reps: 13 }, { kg: 12.5, reps: 12 }])], 'wife', ex('db-rdl'), rx)
    expect(s.kg).toBe(12.5); expect(s.kind).toBe('top')
  })
  it('两组低于 min 且连续两次同 kg → 减重巩固', () => {
    const ws = [
      w('wife', [{ kg: 8, reps: 8 }, { kg: 8, reps: 11 }, { kg: 8, reps: 10 }], '2025-01-05T10:00:00Z'),
      w('wife', [{ kg: 8, reps: 9 }, { kg: 8, reps: 10 }, { kg: 8, reps: 10 }], '2025-01-01T10:00:00Z'),
    ]
    const s = suggestWeight(ws, 'wife', ex('db-rdl'), rx)
    expect(s.kg).toBe(7); expect(s.kind).toBe('down')
  })
  it('一次低于 min 不够 → 继续累积', () => {
    const ws = [
      w('wife', [{ kg: 8, reps: 8 }, { kg: 8, reps: 11 }, { kg: 8, reps: 10 }], '2025-01-05T10:00:00Z'),
      w('wife', [{ kg: 8, reps: 12 }, { kg: 8, reps: 10 }, { kg: 8, reps: 10 }], '2025-01-01T10:00:00Z'),
    ]
    expect(suggestWeight(ws, 'wife', ex('db-rdl'), rx).kind).toBe('hold')
  })
  it('自重动作 → 给出上次结果提示', () => {
    const ws = [w('wife', [{ kg: null, reps: 9 }])]
    ws[0].entries[0].exerciseId = 'dead-bug'
    const s = suggestWeight(ws, 'wife', ex('dead-bug'), { ...rx, exerciseId: 'dead-bug' })
    expect(s.kg).toBeNull(); expect(s.label).toContain('9')
  })
})

describe('nextSession', () => {
  const me = PEOPLE.find(p => p.id === 'me')!
  const wife = PEOPLE.find(p => p.id === 'wife')!
  it('无记录从 A 开始', () => {
    expect(nextSession(me, [], new Date('2025-01-06'))).toMatchObject({ type: 'train', session: 'A' })
  })
  it('轮换 A→B→C→A', () => {
    const ws = [w('me', [{ kg: 10, reps: 10 }])]
    expect(nextSession(me, ws)).toMatchObject({ session: 'B' })
    ws[0].session_id = 'C'
    expect(nextSession(me, ws)).toMatchObject({ session: 'A' })
  })
  it('老婆非训练日 → 休息', () => {
    // 2025-01-04 是周六
    expect(nextSession(wife, [], new Date('2025-01-04')).type).toBe('rest')
    // 2025-01-06 周一
    expect(nextSession(wife, [], new Date('2025-01-06')).type).toBe('train')
  })
})
