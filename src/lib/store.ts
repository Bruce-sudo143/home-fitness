import type { Workout, BodyMetric, ProgramOverride, Draft } from './types'
import { nowIso } from './types'
import { mergeRows, mergeKeyedRows, isNewer } from './merge'
import { parseBackup } from './backup'

const NS = 'hf.'
const K = {
  workouts: `${NS}workouts`,
  metrics: `${NS}body_metrics`,
  overrides: `${NS}program_overrides`,
  outbox: `${NS}outbox`,
  draft: `${NS}draft`,
}

const DATA_KEY = `${NS}data.v1`
const dataKeys = new Set([K.workouts, K.metrics, K.overrides, K.outbox])
type StoredData = Record<string, unknown>

function readData(): StoredData {
  const raw = localStorage.getItem(DATA_KEY)
  if (raw) return JSON.parse(raw) as StoredData
  return Object.fromEntries([...dataKeys].map(key => [key, readLegacy(key, undefined)]))
}

function read<T>(key: string, fallback: T): T {
  if (!dataKeys.has(key)) return readLegacy(key, fallback)
  try {
    return (readData()[key] as T | undefined) ?? fallback
  } catch {
    return fallback
  }
}

function readLegacy<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, v: unknown) {
  if (dataKeys.has(key)) writeData({ ...readData(), [key]: v })
  else localStorage.setItem(key, JSON.stringify(v))
}

function writeData(data: StoredData) {
  const migrating = localStorage.getItem(DATA_KEY) === null
  localStorage.setItem(DATA_KEY, JSON.stringify(data))
  if (migrating) for (const key of dataKeys) localStorage.removeItem(key)
}

// ── outbox ──
export interface OutboxItem { table: 'workouts' | 'body_metrics' | 'program_overrides'; id: string }
export const getOutbox = (): OutboxItem[] => read(K.outbox, [])
function saveWithOutbox(key: string, value: unknown, item: OutboxItem) {
  const pending = getOutbox().filter(o => !(o.table === item.table && o.id === item.id))
  writeData({ ...readData(), [key]: value, [K.outbox]: [...pending, item] })
}
export function removeFromOutbox(table: OutboxItem['table'], ids: string[]) {
  if (!ids.length) return
  write(K.outbox, getOutbox().filter(o => !(o.table === table && ids.includes(o.id))))
}

export type TableName = OutboxItem['table']

// ── workouts ──
export const getWorkouts = (): Workout[] => read(K.workouts, [])
export function saveWorkout(w: Workout) {
  const all = getWorkouts().filter(x => x.id !== w.id)
  all.push({ ...w, updated_at: nowIso() })
  saveWithOutbox(K.workouts, all, { table: 'workouts', id: w.id })
}
/** 远端行合并进本地；返回「本地行被远端覆盖」的 id（这些不应再推送） */
export function putWorkoutsRemote(rows: Workout[]): Set<string> {
  const local = getWorkouts()
  const overridden = new Set<string>()
  const lmap = new Map(local.map(r => [r.id, r]))
  for (const r of rows) {
    const cur = lmap.get(r.id)
    if (cur && isNewer(r, cur)) overridden.add(r.id)
  }
  write(K.workouts, [...mergeRows(local, rows).values()])
  return overridden
}

// ── body metrics ──
export const getMetrics = (): BodyMetric[] => read(K.metrics, [])
export function saveMetric(m: BodyMetric) {
  const all = getMetrics().filter(x => x.id !== m.id)
  all.push({ ...m, updated_at: nowIso() })
  saveWithOutbox(K.metrics, all, { table: 'body_metrics', id: m.id })
}
export function putMetricsRemote(rows: BodyMetric[]): Set<string> {
  const local = getMetrics()
  const overridden = new Set<string>()
  const lmap = new Map(local.map(r => [r.id, r]))
  for (const r of rows) {
    const cur = lmap.get(r.id)
    if (cur && isNewer(r, cur)) overridden.add(r.id)
  }
  write(K.metrics, [...mergeRows(local, rows).values()])
  return overridden
}

// ── program overrides（person_id 为键，deleted 为墓碑）──
export const getOverrides = (): Record<string, ProgramOverride> => read(K.overrides, {})
export function saveOverride(o: ProgramOverride) {
  const all = { ...getOverrides(), [o.person_id]: { ...o, updated_at: nowIso() } }
  saveWithOutbox(K.overrides, all, { table: 'program_overrides', id: o.person_id })
}
export function putOverridesRemote(rows: ProgramOverride[]): Set<string> {
  const local = getOverrides()
  const overridden = new Set<string>()
  for (const r of rows) {
    const cur = local[r.person_id]
    if (cur && isNewer(r, cur)) overridden.add(r.person_id)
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
export function importAll(input: unknown) {
  const data = parseBackup(input)
  const workouts = getWorkouts()
  const metrics = getMetrics()
  const overrides = getOverrides()
  const mergedWorkouts = mergeRows(workouts, data.workouts)
  const mergedMetrics = mergeRows(metrics, data.body_metrics)
  const mergedOverrides = mergeKeyedRows(overrides, data.program_overrides)
  const pending = new Map(getOutbox().map(item => [`${item.table}:${item.id}`, item]))
  const queue = (table: TableName, id: string) => pending.set(`${table}:${id}`, { table, id })
  const existingWorkouts = new Map(workouts.map(row => [row.id, row]))
  const existingMetrics = new Map(metrics.map(row => [row.id, row]))
  for (const [id, row] of mergedWorkouts) if (row !== existingWorkouts.get(id)) queue('workouts', id)
  for (const [id, row] of mergedMetrics) if (row !== existingMetrics.get(id)) queue('body_metrics', id)
  for (const [id, row] of Object.entries(mergedOverrides)) if (row !== overrides[id]) queue('program_overrides', id)
  writeData({
    [K.workouts]: [...mergedWorkouts.values()],
    [K.metrics]: [...mergedMetrics.values()],
    [K.overrides]: mergedOverrides,
    [K.outbox]: [...pending.values()],
  })
}
