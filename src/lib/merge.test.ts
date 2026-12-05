import { describe, it, expect } from 'vitest'
import { mergeRows } from './merge'

const row = (id: string, t: string, deleted = false) => ({ id, updated_at: t, deleted, x: 1 })

describe('mergeRows LWW', () => {
  it('远端更新 → 远端赢', () => {
    const m = mergeRows([row('a', '2025-01-01T00:00:00Z')], [row('a', '2025-01-02T00:00:00Z')])
    expect(m.get('a')!.updated_at).toBe('2025-01-02T00:00:00Z')
  })
  it('本地更新 → 本地保留（推送方据此继续推 outbox）', () => {
    const local = [row('a', '2025-01-03T00:00:00Z')]
    const m = mergeRows(local, [row('a', '2025-01-02T00:00:00Z')])
    expect(m.get('a')).toBe(local[0])
  })
  it('远端 tombstone 更新 → 删除赢', () => {
    const m = mergeRows([row('a', '2025-01-01T00:00:00Z')], [row('a', '2025-01-02T00:00:00Z', true)])
    expect(m.get('a')!.deleted).toBe(true)
  })
  it('远端 tombstone 更旧 → 本地行保留', () => {
    const m = mergeRows([row('a', '2025-01-03T00:00:00Z')], [row('a', '2025-01-02T00:00:00Z', true)])
    expect(m.get('a')!.deleted).toBe(false)
  })
})
