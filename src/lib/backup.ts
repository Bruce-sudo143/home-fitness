import { DEFAULT_PROGRAMS } from '../data/program'
import { EXERCISES } from '../data/exercises'
import type { BodyMetric, ProgramOverride, Workout } from './types'

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown): v is string => typeof v === 'string'
const timestamp = (v: unknown) => text(v) && Number.isFinite(Date.parse(v))
const date = (v: unknown) => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && timestamp(v)
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const nullableNumber = (v: unknown) => v === null || number(v)
const person = (v: unknown) => v === 'me' || v === 'wife'
const session = (v: unknown) => v === 'A' || v === 'B' || v === 'C'
const exercise = (v: unknown) => EXERCISES.some(ex => ex.id === v)
const arrayOf = (v: unknown, valid: (item: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.every(valid)
const versioned = (v: unknown): v is Record<string, unknown> =>
  object(v) && person(v.person_id) && timestamp(v.updated_at) && typeof v.deleted === 'boolean'
const record = (v: unknown): v is Record<string, unknown> =>
  versioned(v) && text(v.id) && v.id.length > 0 && date(v.date)

const workout = (v: unknown) => record(v) && session(v.session_id) && timestamp(v.started_at) &&
  (v.finished_at === null || timestamp(v.finished_at)) && text(v.notes) && arrayOf(v.mobility_done, text) &&
  arrayOf(v.entries, e => object(e) && exercise(e.exerciseId) && arrayOf(e.sets, s => object(s) &&
    nullableNumber(s.kg) && nullableNumber(s.reps) && nullableNumber(s.rpe) && typeof s.done === 'boolean'))

const metric = (v: unknown) => record(v) && nullableNumber(v.weight_kg) && nullableNumber(v.waist_cm) &&
  text(v.note) && (v.posture === null || (object(v.posture) &&
    ['roundShoulder', 'forwardHead', 'lowerBack'].every(key => number((v.posture as Record<string, unknown>)[key]))))

const movement = (v: unknown) => object(v) && exercise(v.exerciseId) && text(v.dose)
const prescription = (v: unknown) => object(v) && exercise(v.exerciseId) &&
  ['sets', 'min', 'max', 'restSec', 'startKg', 'stepKg'].every(key => v[key] === undefined || number(v[key])) &&
  ['note', 'tempo'].every(key => v[key] === undefined || text(v[key])) &&
  ['perSide', 'toFailure'].every(key => v[key] === undefined || typeof v[key] === 'boolean')

function normalizeOverride(row: ProgramOverride): ProgramOverride {
  const base = DEFAULT_PROGRAMS[row.person_id]
  return {
    ...row,
    program: {
      ...row.program,
      sessions: row.program.sessions.map(session => ({
        ...session,
        main: session.main.map((rx, index) => {
          const plan = base.sessions.find(s => s.id === session.id)?.main ?? []
          const fallback = plan.find(r => r.exerciseId === rx.exerciseId) ?? plan[index]
          const min = number(rx.min) && rx.min >= 0 ? rx.min : fallback?.min ?? 8
          const max = number(rx.max) && rx.max >= min ? rx.max : Math.max(min, fallback?.max ?? 12)
          return {
            ...rx,
            sets: Number.isInteger(rx.sets) && rx.sets > 0 && rx.sets <= 100 ? rx.sets : fallback?.sets ?? 3,
            min,
            max,
            restSec: number(rx.restSec) && rx.restSec >= 0 ? rx.restSec : fallback?.restSec ?? 60,
          }
        }),
      })),
    },
  }
}

function override(v: unknown) {
  if (!versioned(v) || !object(v.schedule) || !object(v.program)) return false
  const sessions = v.program.sessions
  return (v.schedule.mode === 'rotation' || (v.schedule.mode === 'weekdays' &&
    arrayOf(v.schedule.days, d => number(d) && Number.isInteger(d) && d >= 1 && d <= 7))) &&
    person(v.program.personId) && v.program.personId === v.person_id &&
    arrayOf(sessions, s => object(s) && session(s.id) && text(s.title) && text(s.focus) &&
      arrayOf(s.warmup, movement) && arrayOf(s.cooldown, movement) && arrayOf(s.main, prescription)) &&
    sessions.length === 3 && new Set(sessions.map(s => (s as { id: string }).id)).size === 3
}

export function parseBackup(input: unknown) {
  if (!object(input) || input.version !== 1 || !arrayOf(input.workouts, workout) ||
      !arrayOf(input.body_metrics ?? [], metric) || !arrayOf(input.program_overrides ?? [], override)) {
    throw new Error('备份格式不正确')
  }
  return {
    workouts: input.workouts as Workout[],
    body_metrics: (input.body_metrics ?? []) as BodyMetric[],
    program_overrides: ((input.program_overrides ?? []) as ProgramOverride[]).map(normalizeOverride),
  }
}
