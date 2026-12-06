import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { exportAll, getOutbox, importAll, saveWorkout } from './store'

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

const workout = {
  id: 'f887acf3-2d55-45d2-a8fe-4a3b19413128', person_id: 'wife', session_id: 'A',
  date: '2026-12-05', started_at: '2026-12-05T03:00:00Z', finished_at: null,
  notes: '', entries: [], mobility_done: [], updated_at: '2026-12-05T03:00:00Z', deleted: false,
} as const
const row = { ...workout, entries: [], mobility_done: [] }

it('保留数据和待同步项，直到整个备份通过校验', () => {
  saveWorkout(row)
  const before = exportAll().workouts
  const pending = getOutbox()
  expect(() => importAll({ version: 1, workouts: [{ id: 'bad' }], program_overrides: {} })).toThrow()
  expect(exportAll().workouts).toEqual(before)
  expect(getOutbox()).toEqual(pending)
})

it('合并合法备份并将新行加入待同步项', () => {
  saveWorkout(row)
  const restored = { ...row, id: '8983250b-06f7-4951-84b6-134e0eacea13' }
  importAll({ ...exportAll(), workouts: [restored] })
  expect(exportAll().workouts).toContainEqual(restored)
  expect(exportAll().workouts).toHaveLength(2)
  expect(getOutbox().map(item => item.id)).toEqual([row.id, restored.id])
})

it('接收旧版计划中被清空的训练数字', async () => {
  const { DEFAULT_PROGRAMS } = await import('../data/program')
  const backup = exportAll()
  const oldProgram = structuredClone(DEFAULT_PROGRAMS.wife)
  const previous = oldProgram.sessions[0].main[0]
  const legacy = { ...previous, sets: undefined, restSec: undefined }
  importAll({
    ...backup,
    program_overrides: [{
      person_id: 'wife',
      program: { ...oldProgram, sessions: [{ ...oldProgram.sessions[0], main: [legacy] }, ...oldProgram.sessions.slice(1)] },
      schedule: { mode: 'rotation' }, updated_at: workout.updated_at, deleted: false,
    }],
  })
  expect(exportAll().program_overrides[0].program.sessions[0].main[0]).toEqual(previous)
})

it('第一次写入迁移旧版记录与待同步项', () => {
  localStorage.setItem('hf.workouts', JSON.stringify([row]))
  localStorage.setItem('hf.outbox', JSON.stringify([{ table: 'workouts', id: row.id }]))
  const restored = { ...row, id: '8983250b-06f7-4951-84b6-134e0eacea13' }
  saveWorkout(restored)
  expect(exportAll().workouts.map(v => v.id)).toEqual([row.id, restored.id])
  expect(getOutbox()).toHaveLength(2)
  expect(localStorage.getItem('hf.workouts')).toBeNull()
})
