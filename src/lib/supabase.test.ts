import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getOutbox, getWorkouts, saveWorkout } from './store'
import { syncNow } from './supabase'
import type { Workout } from './types'

const mock = vi.hoisted(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test')
  return { upsert: vi.fn(), pull: vi.fn() }
})
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'family' } } } }) },
    from: (table: string) => ({
      select: () => ({ order: () => ({ range: () => mock.pull(table) }) }),
      upsert: (...args: unknown[]) => ({ select: () => ({ maybeSingle: () => mock.upsert(...args) }) }),
    }),
  }),
}))

const row: Workout = {
  id: 'test', person_id: 'wife', session_id: 'A', date: '2026-12-05',
  started_at: '2026-12-05T03:00:00Z', finished_at: null,
  notes: '', entries: [], mobility_done: [], updated_at: '2026-12-05T03:00:00Z', deleted: false,
}

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
  vi.stubGlobal('navigator', { onLine: true })
  mock.pull.mockImplementation(() => ({ data: [], error: null }))
  mock.upsert.mockReset()
})
afterEach(() => vi.unstubAllGlobals())
afterAll(() => vi.unstubAllEnvs())

it('上传失败时保留待同步项并报告失败', async () => {
  saveWorkout(row)
  mock.upsert.mockResolvedValue({ error: new Error('temporary') })
  expect(await syncNow()).toBe(false)
  expect(getOutbox()).toHaveLength(1)
})

it('上传期间的修改仍待同步', async () => {
  saveWorkout(row)
  mock.upsert.mockImplementation(async () => {
    saveWorkout({ ...row, notes: 'updated while sending' })
    return { error: null, data: { updated_at: row.updated_at } }
  })
  expect(await syncNow()).toBe(false)
  expect(getWorkouts()[0].notes).toBe('updated while sending')
  expect(getOutbox()).toHaveLength(1)
})

it('部分表拉取失败后仍能在下一轮接收其他表的行', async () => {
  mock.pull.mockImplementation((table: string) => ({
    data: table === 'workouts' ? [row] : [],
    error: table === 'body_metrics' ? new Error('temporary') : null,
  }))
  expect(await syncNow()).toBe(false)
  mock.pull.mockImplementation((table: string) => ({
    data: table === 'workouts' ? [row] : [], error: null,
  }))
  expect(await syncNow()).toBe(true)
  expect(getWorkouts()).toEqual([row])
})

it('同步中再次发起同步时会补传新编辑', async () => {
  saveWorkout(row)
  let finishUpload!: () => void
  const firstUploadStarted = new Promise<void>(started => {
    mock.upsert.mockImplementationOnce(() => {
      started()
      return new Promise(resolve => { finishUpload = () => resolve({ error: null, data: { updated_at: row.updated_at } }) })
    })
  })
  mock.upsert.mockResolvedValue({ error: null, data: { updated_at: row.updated_at } })
  const first = syncNow()
  await firstUploadStarted
  saveWorkout({ ...row, notes: 'second edit' })
  const second = syncNow()
  finishUpload()
  await first
  expect(await second).toBe(true)
  expect(mock.upsert).toHaveBeenCalledTimes(2)
  expect(getOutbox()).toHaveLength(0)
})

it('服务器跳过较旧的写入时等待下一次拉取确认', async () => {
  saveWorkout(row)
  mock.upsert.mockResolvedValue({ error: null, data: null })
  expect(await syncNow()).toBe(false)
  expect(getOutbox()).toHaveLength(1)
})
