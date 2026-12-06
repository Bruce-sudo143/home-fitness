import { createContext, useContext } from 'react'
import type { Session as AuthSession } from '@supabase/supabase-js'
import type { Workout, BodyMetric, Draft, PersonId } from './types'
import type { Program, Person } from '../data/program'
import type { exportAll } from './store'
import type { SyncStatus } from './supabase'

interface DataCtx {
  workouts: Workout[]
  metrics: BodyMetric[]
  programFor: (p: PersonId) => Program
  scheduleFor: (p: PersonId) => Person['schedule']
  saveWorkout: (w: Workout) => void
  deleteWorkout: (id: string) => void
  saveMetric: (m: BodyMetric) => void
  deleteMetric: (id: string) => void
  saveProgram: (p: PersonId, program: Program, schedule: Person['schedule']) => void
  resetProgram: (p: PersonId) => void
  draft: Draft | null
  saveDraft: (d: Draft | null) => void
  // sync / auth
  configured: boolean
  session: AuthSession | null
  syncStatus: SyncStatus
  pending: number
  login: (email: string, pw: string) => Promise<void>
  logout: () => Promise<void>
  sync: () => Promise<void>
  exportAll: () => ReturnType<typeof exportAll>
  importAll: (d: unknown) => void
}

export const Ctx = createContext<DataCtx | null>(null)
export const useData = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useData outside provider')
  return c
}
