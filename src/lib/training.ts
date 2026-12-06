import type { LoggedSet, Prescription, WorkoutEntry } from './types'

export interface Rest {
  until: number
  total: number
}

export function startRest(seconds: number, now = Date.now()): Rest {
  return { until: now + seconds * 1000, total: seconds }
}

export function addRestTime(rest: Rest, seconds: number): Rest {
  return { until: rest.until + seconds * 1000, total: rest.total + seconds }
}

export function secondsLeft(rest: Rest, now = Date.now()) {
  return Math.max(0, Math.ceil((rest.until - now) / 1000))
}

export function toggleSet(set: LoggedSet, defaultKg: number | null): LoggedSet {
  return set.done ? { ...set, done: false } : { ...set, kg: set.kg ?? defaultKg, done: true }
}

export function sessionEntries(plan: readonly Prescription[], previous: WorkoutEntry[] = []) {
  const entries = new Map(previous.map(entry => [entry.exerciseId, entry]))
  const active = new Set(plan.map(rx => rx.exerciseId))
  return [
    ...plan.map(rx => {
      const existing = entries.get(rx.exerciseId)?.sets ?? []
      const lastCompleted = existing.reduce((last, set, index) =>
        set.done || set.kg != null || set.reps != null ? index : last, -1)
      const length = Math.max(rx.sets, lastCompleted + 1)
      return {
        exerciseId: rx.exerciseId,
        sets: Array.from({ length }, (_, i) => existing[i] ?? { kg: null, reps: null, rpe: null, done: false }),
      }
    }),
    ...previous.filter(entry => !active.has(entry.exerciseId) &&
      entry.sets.some(set => set.done || set.kg != null || set.reps != null)),
  ]
}
