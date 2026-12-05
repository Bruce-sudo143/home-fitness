import type { Exercise } from '../data/exercises'
import type { Prescription } from '../data/program'
import { MAX_DUMBBELL_KG, MIN_DUMBBELL_KG } from '../data/program'
import type { PersonId, Workout } from './types'

export interface Suggestion {
  kg: number | null
  label: string
  kind: 'start' | 'up' | 'top' | 'down' | 'hold' | 'bw'
}

const roundHalf = (n: number) => Math.round(n * 2) / 2
const clamp = (n: number) => Math.min(MAX_DUMBBELL_KG, Math.max(MIN_DUMBBELL_KG, roundHalf(n)))

/** 找到某人最近一次含该动作且已完成的训练（时间倒序） */
export function lastWorkoutsWith(
  workouts: Workout[], person: PersonId, exerciseId: string, n = 2,
): Workout[] {
  return workouts
    .filter(w => !w.deleted && w.finished_at && w.person_id === person &&
      w.entries.some(e => e.exerciseId === exerciseId && e.sets.some(s => s.done)))
    .sort((a, b) => b.started_at.localeCompare(a.started_at))
    .slice(0, n)
}

const doneSets = (w: Workout, exId: string) =>
  w.entries.find(e => e.exerciseId === exId)?.sets.filter(s => s.done) ?? []

const lastKgOf = (w: Workout, exId: string) =>
  Math.max(...doneSets(w, exId).map(s => s.kg ?? 0))

/**
 * 重量类动作的下一次建议（双重渐进）。
 * 返回 kg 为 null 表示非重量动作。
 */
export function suggestWeight(
  workouts: Workout[], person: PersonId, ex: Exercise, rx: Prescription,
): Suggestion {
  if (ex.kind !== 'weight') {
    const last = lastWorkoutsWith(workouts, person, ex.id, 1)[0]
    const unit = ex.kind === 'time' ? '秒' : ex.kind === 'distance' ? '米' : '次'
    const lastBest = last ? Math.max(...doneSets(last, ex.id).map(s => s.reps ?? 0)) : null
    return {
      kg: null, kind: 'bw',
      label: lastBest != null
        ? `上次 ${lastBest} ${unit} · 目标：比上次多 ${ex.kind === 'time' ? '5 秒' : '1 次'}`
        : `目标：每组 ${rx.min}–${rx.max} ${unit}`,
    }
  }

  const hist = lastWorkoutsWith(workouts, person, ex.id, 2)
  if (hist.length === 0) {
    return { kg: rx.startKg ?? MIN_DUMBBELL_KG, label: '起始重量', kind: 'start' }
  }

  const last = hist[0]
  const sets = doneSets(last, ex.id)
  const lastKg = clamp(lastKgOf(last, ex.id))
  const allDone = sets.length >= rx.sets
  const allMax = sets.every(s => (s.reps ?? 0) >= rx.max)

  if (allDone && allMax) {
    const step = rx.stepKg ?? 0.5
    if (lastKg + step <= MAX_DUMBBELL_KG) {
      return { kg: clamp(lastKg + step), label: '加重', kind: 'up' }
    }
    return { kg: lastKg, label: '已到顶：+1–2 次 / 放慢离心 / 底部停顿', kind: 'top' }
  }

  // 最近两次同重量且都有组低于 min → 减重巩固
  if (hist.length === 2) {
    const prev = hist[1]
    const prevKg = clamp(lastKgOf(prev, ex.id))
    const belowNow = sets.some(s => (s.reps ?? 0) < rx.min)
    const belowPrev = doneSets(prev, ex.id).some(s => (s.reps ?? 0) < rx.min)
    if (belowNow && belowPrev && Math.abs(prevKg - lastKg) < 0.01) {
      return { kg: clamp(lastKg - (rx.stepKg ?? 0.5)), label: '减重巩固', kind: 'down' }
    }
  }

  return { kg: lastKg, label: '继续累积次数', kind: 'hold' }
}

export type NextSession =
  | { type: 'rest'; today: string }
  | { type: 'train'; session: 'A' | 'B' | 'C'; today: string }

const ORDER: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C']

/** 下一次应练哪一场；wife 的 weekdays 模式今天不在训练日则返回 rest */
export function nextSession(
  person: { id: PersonId; schedule: { mode: 'weekdays'; days: number[] } | { mode: 'rotation' } },
  workouts: Workout[],
  today: Date = new Date(),
): NextSession {
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const finished = workouts
    .filter(w => !w.deleted && w.finished_at && w.person_id === person.id)
    .sort((a, b) => b.started_at.localeCompare(a.started_at))
  const next = finished.length === 0
    ? 'A'
    : ORDER[(ORDER.indexOf(finished[0].session_id) + 1) % 3]

  if (person.schedule.mode === 'weekdays') {
    // JS getDay: 0=周日 → 转为 1=周一…7=周日
    const wd = today.getDay() === 0 ? 7 : today.getDay()
    if (!person.schedule.days.includes(wd)) return { type: 'rest', today: dateStr }
  }
  return { type: 'train', session: next, today: dateStr }
}
