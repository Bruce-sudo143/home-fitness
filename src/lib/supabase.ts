import { createClient, type SupabaseClient, type Session as AuthSession } from '@supabase/supabase-js'
import {
  getOutbox, removeFromOutbox, getWorkouts, getMetrics, getOverrides,
  putWorkoutsRemote, putMetricsRemote, putOverridesRemote,
  getPulledAt, setPulledAt, type TableName,
} from './store'
import type { Workout, BodyMetric, ProgramOverride } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(url && key)

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, key!)
  : null

export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline' | 'error' | 'loggedOut'

export async function getSession(): Promise<AuthSession | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function login(email: string, password: string) {
  if (!supabase) throw new Error('未配置 Supabase')
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function logout() {
  if (!supabase) return
  await supabase.auth.signOut()
}

const PAGE = 500

/** 增量分页拉取：updated_at > 游标，每页 500；无游标时全量 */
async function pullTable<T>(table: TableName): Promise<{ rows: T[]; error: boolean }> {
  if (!supabase) return { rows: [], error: true }
  const cursor = getPulledAt(table)
  const all: T[] = []
  let offset = 0
  for (;;) {
    let q = supabase.from(table).select('*').order('updated_at').range(offset, offset + PAGE - 1)
    if (cursor) q = q.gt('updated_at', cursor)
    const { data, error } = await q
    if (error) return { rows: all, error: true }
    const rows = (data ?? []) as T[]
    all.push(...rows)
    if (rows.length < PAGE) break
    offset += PAGE
  }
  if (all.length) {
    const last = (all[all.length - 1] as { updated_at: string }).updated_at
    setPulledAt(table, last)
  } else if (!cursor) {
    setPulledAt(table, new Date(0).toISOString()) // 全量空表：游标置于起点
  }
  return { rows: all, error: false }
}

/**
 * 同步：先拉 → LWW 合入本地 → 再推 outbox。
 * 合并中被远端覆盖的本地行不再推送（避免旧数据回写）。
 * 推送一律使用行自身的 updated_at，绝不改写时间戳。
 */
export async function syncNow(): Promise<boolean> {
  if (!supabase) return false
  const session = await getSession()
  if (!session || !navigator.onLine) return false

  // 1) pull + merge
  const [w, m, o] = await Promise.all([
    pullTable<Workout>('workouts'),
    pullTable<BodyMetric>('body_metrics'),
    pullTable<ProgramOverride>('program_overrides'),
  ])
  if (w.error || m.error || o.error) return false
  const wOver = putWorkoutsRemote(w.rows)
  const mOver = putMetricsRemote(m.rows)
  const oOver = putOverridesRemote(o.rows)

  // 2) push outbox（行仍是 outbox 指向的最新版本时才推）
  for (const item of getOutbox()) {
    if (item.table === 'workouts') {
      const row = getWorkouts().find(x => x.id === item.id)
      if (!row || wOver.has(item.id)) { removeFromOutbox('workouts', [item.id]); continue }
      const { error } = await supabase.from('workouts').upsert({
        id: row.id, person_id: row.person_id, session_id: row.session_id, date: row.date,
        started_at: row.started_at, finished_at: row.finished_at, notes: row.notes,
        entries: row.entries, mobility_done: row.mobility_done,
        updated_at: row.updated_at, deleted: row.deleted,
      })
      if (!error) removeFromOutbox('workouts', [item.id])
    } else if (item.table === 'body_metrics') {
      const row = getMetrics().find(x => x.id === item.id)
      if (!row || mOver.has(item.id)) { removeFromOutbox('body_metrics', [item.id]); continue }
      const { error } = await supabase.from('body_metrics').upsert({
        id: row.id, person_id: row.person_id, date: row.date,
        weight_kg: row.weight_kg, waist_cm: row.waist_cm, posture: row.posture, note: row.note,
        updated_at: row.updated_at, deleted: row.deleted,
      })
      if (!error) removeFromOutbox('body_metrics', [item.id])
    } else {
      const row = getOverrides()[item.id]
      if (!row || oOver.has(item.id)) { removeFromOutbox('program_overrides', [item.id]); continue }
      const { error } = await supabase.from('program_overrides').upsert({
        person_id: row.person_id, program: row.program, schedule: row.schedule,
        updated_at: row.updated_at, deleted: row.deleted,
      }, { onConflict: 'user_id,person_id' })
      if (!error) removeFromOutbox('program_overrides', [item.id])
    }
  }
  return true
}
