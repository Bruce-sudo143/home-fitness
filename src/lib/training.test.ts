import { expect, it } from 'vitest'
import * as training from './training'
import type { Prescription } from '../data/program'

const rx: Prescription = { exerciseId: 'db-curl', sets: 2, min: 8, max: 12, restSec: 70 }
const completed = { kg: 6, reps: 12, rpe: null, done: true }

it('保留旧动作记录并为改动后的动作生成新组', () => {
  const draft = [{ exerciseId: 'db-rdl', sets: [completed] }]
  const active = training.sessionEntries([rx], draft)
  expect(active[0].sets).toHaveLength(2)
  expect(active[0].sets[0].done).toBe(false)
  expect(active[1]).toEqual(draft[0])
})

it('勾选时保存实际显示的默认重量', () => {
  const initial = { ...completed, kg: null, done: false }
  expect(training.toggleSet(initial, 6)).toEqual(completed)
  expect(training.toggleSet({ ...initial, kg: 0 }, 6).kg).toBe(0)
})

it('倒计时按截止时间计算并支持加时', () => {
  const rest = training.startRest(70, 1000)
  expect(training.secondsLeft(rest, 2400)).toBe(69)
  expect(training.secondsLeft(training.addRestTime(rest, 15), 3000)).toBe(83)
  expect(training.secondsLeft(rest, 90000)).toBe(0)
})
