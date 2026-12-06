import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session as AuthSession } from '@supabase/supabase-js'
import type { Workout, BodyMetric, ProgramOverride, Draft, PersonId } from './types'
import { DEFAULT_PROGRAMS, PEOPLE, type Program, type Person } from '../data/program'
import * as store from './store'
import { supabase, supabaseConfigured, syncNow, login as sbLogin, logout as sbLogout, type SyncStatus } from './supabase'
import { nowIso } from './types'
import { Ctx } from './useData'

export function DataProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>(() => store.getWorkouts())
  const [metrics, setMetrics] = useState<BodyMetric[]>(() => store.getMetrics())
  const [overrides, setOverrides] = useState<Record<string, ProgramOverride>>(() => store.getOverrides())
  const [draft, setDraft] = useState<Draft | null>(() => store.getDraft())
  const [session, setSession] = useState<AuthSession | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(supabaseConfigured ? 'loggedOut' : 'local')
  const [pending, setPending] = useState(() => store.getOutbox().length)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const refresh = useCallback(() => {
    setWorkouts(store.getWorkouts())
    setMetrics(store.getMetrics())
    setOverrides(store.getOverrides())
    setPending(store.getOutbox().length)
  }, [])

  const sync = useCallback(async () => {
    if (!supabaseConfigured || !supabase) return
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) { setSyncStatus('loggedOut'); return }
      setSyncStatus('syncing')
      const ok = await syncNow()
      setSyncStatus(ok ? 'synced' : (navigator.onLine ? 'error' : 'offline'))
      refresh()
    } catch {
      setSyncStatus(navigator.onLine ? 'error' : 'offline')
      refresh()
    }
  }, [refresh])

  const scheduleSync = useCallback(() => {
    if (!supabaseConfigured) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void sync()
    }, 1500)
  }, [sync])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) void sync()
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setSyncStatus(s ? 'syncing' : 'loggedOut')
      if (s) scheduleSync()
    })
    const onOnline = () => void sync()
    window.addEventListener('online', onOnline)
    return () => {
      sub.subscription.unsubscribe()
      window.removeEventListener('online', onOnline)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [sync, scheduleSync])

  const programFor = useCallback((p: PersonId) => {
    const o = overrides[p]
    return (o && !o.deleted) ? o.program : DEFAULT_PROGRAMS[p]
  }, [overrides])
  const scheduleFor = useCallback((p: PersonId) => {
    const o = overrides[p]
    return (o && !o.deleted) ? o.schedule : PEOPLE.find(x => x.id === p)!.schedule
  }, [overrides])

  const saveWorkout = useCallback((w: Workout) => { store.saveWorkout(w); refresh(); scheduleSync() }, [refresh, scheduleSync])
  const deleteWorkout = useCallback((id: string) => {
    const w = store.getWorkouts().find(x => x.id === id)
    if (w) { store.saveWorkout({ ...w, deleted: true, updated_at: nowIso() }); refresh(); scheduleSync() }
  }, [refresh, scheduleSync])
  const saveMetric = useCallback((m: BodyMetric) => { store.saveMetric(m); refresh(); scheduleSync() }, [refresh, scheduleSync])
  const deleteMetric = useCallback((id: string) => {
    const m = store.getMetrics().find(x => x.id === id)
    if (m) { store.saveMetric({ ...m, deleted: true, updated_at: nowIso() }); refresh(); scheduleSync() }
  }, [refresh, scheduleSync])
  const saveProgram = useCallback((p: PersonId, program: Program, schedule: Person['schedule']) => {
    store.saveOverride({ person_id: p, program, schedule, updated_at: nowIso(), deleted: false })
    refresh(); scheduleSync()
  }, [refresh, scheduleSync])
  const resetProgram = useCallback((p: PersonId) => {
    const person = PEOPLE.find(x => x.id === p)!
    store.saveOverride({
      person_id: p, program: DEFAULT_PROGRAMS[p], schedule: person.schedule,
      updated_at: nowIso(), deleted: true,
    })
    refresh(); scheduleSync()
  }, [refresh, scheduleSync])
  const saveDraft = useCallback((d: Draft | null) => { store.saveDraft(d); setDraft(d) }, [])

  const login = useCallback(async (email: string, pw: string) => { await sbLogin(email, pw) }, [])
  const logout = useCallback(async () => { await sbLogout(); setSession(null); setSyncStatus('loggedOut') }, [])

  const importAll = useCallback((d: unknown) => {
    store.importAll(d); refresh(); scheduleSync()
  }, [refresh, scheduleSync])

  return (
    <Ctx.Provider value={{
      workouts, metrics, programFor, scheduleFor,
      saveWorkout, deleteWorkout, saveMetric, deleteMetric, saveProgram, resetProgram,
      draft, saveDraft,
      configured: supabaseConfigured, session, syncStatus, pending,
      login, logout, sync,
      exportAll: store.exportAll, importAll,
    }}>
      {children}
    </Ctx.Provider>
  )
}
