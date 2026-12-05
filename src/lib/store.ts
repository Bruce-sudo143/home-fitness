import type { Workout, BodyMetric, ProgramOverride, Draft } from './types'
import { nowIso } from './types'
import { mergeRows, mergeKeyedRows } from './merge'

const NS = 'hf.'
const K = {
  workouts: `${NS}workouts`,
  metrics: `${NS}body_metrics`,
  overrides: `${NS}program_overrides`,
  outbox: `${NS}outbox`,
  draft: `${NS}draft`,
  pulledAt: `${NS}last_pulled_at`,
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, v: unknown) {
  localStorage.setItem(key, JSON.stringify(v))
}

// ── outbox ──
export interface OutboxItem { table: 'workouts' | 'body_metrics' | 'program_overrides'; id: string }
export const getOutbox = (): OutboxItem[] => read(K.outbox, [])
function pushOutbox(item: OutboxItem) {
  const ob = getOutbox().filter(o => !(o.table === item.table && o.id === item.id))
  ob.push(item)
  write(K.outbox, ob)
}
export function removeFromOutbox(table: OutboxItem['table'], ids: string[]) {
  write(K.outbox, getOutbox().filter(o => !(o.table === table && ids.includes(o.id))))
}

// ── 拉取游标（每表一个） ──
export type TableName = OutboxItem['table']
export const getPulledAt = (t: TableName): string | null => read<string | null>(`${K.pulledAt}.${t}`, null)
export const setPulledAt = (t: TableName, v: string) => write(`${K.pulledAt}.${t}`, v)

// ── workouts ──
export const getWorkouts = (): Workout[] => read(K.workouts, [])
export function saveWorkout(w: Workout) {
  const all = getWorkouts().filter(x => x.id !== w.id)
  all.push({ ...w, updated_at: nowIso() })
  write(K.workouts, all)
  pushOutbox({ table: 'workouts', id: w.id })
}
/** 远端行合并进本地；返回「本地行被远端覆盖」的 id（这些不应再推送） */
export function putWorkoutsRemote(rows: Workout[]): Set<string> {
  const local = getWorkouts()
  const overridden = new Set<string>()
  const lmap = new Map(local.map(r => [r.id, r]))
  for (const r of rows) {
    const cur = lmap.get(r.id)
    if (cur && r.updated_at > cur.updated_at) overridden.add(r.id)
  }
  write(K.workouts, [...mergeRows(local, rows).values()])
  return overridden
}

// ── body metrics ──
export const getMetrics = (): BodyMetric[] => read(K.metrics, [])
export function saveMetric(m: BodyMetric) {
  const all = getMetrics().filter(x => x.id !== m.id)
  all.push({ ...m, updated_at: nowIso() })
  write(K.metrics, all)
  pushOutbox({ table: 'body_metrics', id: m.id })
}
export function putMetricsRemote(rows: BodyMetric[]): Set<string> {
  const local = getMetrics()
  const overridden = new Set<string>()
  const lmap = new Map(local.map(r => [r.id, r]))
  for (const r of rows) {
    const cur = lmap.get(r.id)
    if (cur && r.updated_at > cur.updated_at) overridden.add(r.id)
  }
  write(K.metrics, [...mergeRows(local, rows).values()])
  return overridden
}

// ── program overrides（person_id 为键，deleted 为墓碑）──
export const getOverrides = (): Record<string, ProgramOverride> => read(K.overrides, {})
export function saveOverride(o: ProgramOverride) {
  const all = { ...getOverrides(), [o.person_id]: { ...o, updated_at: nowIso() } }
  write(K.overrides, all)
  pushOutbox({ table: 'program_overrides', id: o.person_id })
}
export function putOverridesRemote(rows: ProgramOverride[]): Set<string> {
  const local = getOverrides()
  const overridden = new Set<string>()
  for (const r of rows) {
    const cur = local[r.person_id]
    if (cur && r.updated_at > cur.updated_at) overridden.add(r.person_id)
  }
  write(K.overrides, mergeKeyedRows(local, rows))
  return overridden
}

// ── draft ──
export const getDraft = (): Draft | null => read<Draft | null>(K.draft, null)
export const saveDraft = (d: Draft | null) =>
  d ? write(K.draft, d) : localStorage.removeItem(K.draft)

// ── 导出 / 导入 ──
export function exportAll() {
  return {
    version: 1,
    exported_at: nowIso(),
    workouts: getWorkouts(),
    body_metrics: getMetrics(),
    program_overrides: Object.values(getOverrides()),
  }
}
export function importAll(data: ReturnType<typeof exportAll>) {
  if (!data || !Array.isArray(data.workouts)) throw new Error('文件格式不正确')
  write(K.workouts, data.workouts)
  write(K.metrics, data.body_metrics ?? [])
  const ov: Record<string, ProgramOverride> = {}
  for (const o of data.program_overrides ?? []) ov[o.person_id] = o
  write(K.overrides, ov)
  write(K.outbox, [])
}
