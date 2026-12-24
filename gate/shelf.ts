/** Полка с записями аккаунтов. tag меняется при каждой записи: по нему видно, что запись не успели изменить другие. */
export interface Shelf {
  get(id: string): Promise<{text: string; tag: string} | null>
  /** false: такая запись уже есть. */
  add(id: string, text: string): Promise<boolean>
  /** false: запись успели изменить. */
  swap(id: string, text: string, tag: string): Promise<boolean>
  drop(id: string, tag: string): Promise<boolean>
}
/** Полка в памяти: для проверок на своей машине. */
export function memoryShelf(): Shelf {
  const all = new Map<string, {text: string; tag: string}>()
  let n = 0
  return {
    async get(id) { return all.get(id) ?? null },
    async add(id, text) { if (all.has(id)) return false; all.set(id, {text, tag: String(++n)}); return true },
    async swap(id, text, tag) { if (all.get(id)?.tag !== tag) return false; all.set(id, {text, tag: String(++n)}); return true },
    async drop(id, tag) { return all.get(id)?.tag === tag && all.delete(id) },
  }
}
