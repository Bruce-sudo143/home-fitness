/** 按 updated_at 的最后写入获胜合并；tombstone 只凭时间戳定胜负。 */
export interface Row { id: string; updated_at: string; deleted: boolean }

/**
 * 返回合并后的 map；本地行更新较旧被远端覆盖时，该行不应再推送
 * （调用方据此决定是否把 outbox 项丢掉）。
 */
export function mergeRows<T extends Row>(local: T[], remote: T[]): Map<string, T> {
  const map = new Map<string, T>()
  for (const r of local) map.set(r.id, r)
  for (const r of remote) {
    const cur = map.get(r.id)
    if (!cur || r.updated_at > cur.updated_at) map.set(r.id, r)
  }
  return map
}

/** person_id 主键的 override 合并（同构，key 不同） */
export function mergeKeyedRows<T extends { updated_at: string }>(
  local: Record<string, T>, remote: (T & { person_id: string })[],
): Record<string, T> {
  const out = { ...local }
  for (const r of remote) {
    const cur = out[r.person_id]
    if (!cur || r.updated_at > cur.updated_at) out[r.person_id] = r
  }
  return out
}
