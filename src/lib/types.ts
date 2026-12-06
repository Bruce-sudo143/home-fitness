import type { Rest } from './training'
import type { PersonId, Program, Person, Prescription } from '../data/program'

export interface LoggedSet {
  kg: number | null
  /** 次数；time 类为秒，distance 类为米 */
  reps: number | null
  rpe: number | null
  done: boolean
}

export interface WorkoutEntry {
  exerciseId: string
  sets: LoggedSet[]
}

export interface Workout {
  id: string
  person_id: PersonId
  session_id: 'A' | 'B' | 'C'
  date: string // YYYY-MM-DD
  started_at: string
  finished_at: string | null
  notes: string
  entries: WorkoutEntry[]
  mobility_done: string[]
  updated_at: string
  deleted: boolean
}

export interface PostureScore {
  roundShoulder: number
  forwardHead: number
  lowerBack: number
}

export interface BodyMetric {
  id: string
  person_id: PersonId
  date: string
  weight_kg: number | null
  waist_cm: number | null
  posture: PostureScore | null
  note: string
  updated_at: string
  deleted: boolean
}

export interface ProgramOverride {
  person_id: PersonId
  program: Program
  schedule: Person['schedule']
  updated_at: string
  /** 墓碑：true 表示已恢复默认 */
  deleted: boolean
}

export interface Draft {
  person_id: PersonId
  session_id: 'A' | 'B' | 'C'
  started_at: string
  entries: WorkoutEntry[]
  mobility_done: string[]
  rest?: Rest | null
}

export const uid = (): string =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

export const nowIso = (): string => new Date().toISOString()

export const todayStr = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export type { PersonId, Program, Person, Prescription }
