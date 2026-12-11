import { isCat } from '../albums'
import { logPickLocally } from './local'
import { newId, type SharedSource } from './shared-firestore'
import type { Menu, MenuPatch, MenuRepo } from './types'

const MINE_KEY = 'spin-eat-mine-v1'
const PAUSED_KEY = 'spin-eat-paused-v1'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

function loadMine(): Menu[] {
  const list = read<unknown>(MINE_KEY, [])
  return Array.isArray(list)
    ? list.filter((m): m is Menu => !!m && typeof (m as Menu).id === 'string' && isCat((m as Menu).cat)).map((m) => ({ ...m, mine: true }))
    : []
}

function loadPaused(): Set<string> {
  const list = read<unknown>(PAUSED_KEY, [])
  return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [])
}

/** Shared menus come from the backend (Firestore); only admins can change them (enforced by firestore.rules).
 *  Everyone else's changes stay on their device:
 *  - menus they add (`mine: true`) → localStorage, can be paused / deleted
 *  - pausing a shared menu → only hides it from draws on this device; shared menus can't be deleted
 *  Admin: adds go to the shared list, pause = for everyone, delete allowed */
export class HybridMenuRepo implements MenuRepo {
  readonly kind = 'shared' as const

  constructor(
    private readonly shared: SharedSource,
    private readonly isAdmin: () => boolean,
  ) {}

  async list() {
    const shared = await this.shared.list()
    if (this.isAdmin()) return [...shared, ...loadMine()]
    const paused = loadPaused()
    // forget pauses for menus no longer in the shared list
    const ids = new Set(shared.map((m) => m.id))
    const kept = [...paused].filter((id) => ids.has(id))
    if (kept.length !== paused.size) write(PAUSED_KEY, kept)
    return [...shared.map((m) => (paused.has(m.id) ? { ...m, active: false } : m)), ...loadMine()]
  }

  async add(input: { name: string; cat: Menu['cat'] }) {
    const base = { name: input.name.trim(), cat: input.cat, active: true, createdAt: new Date().toISOString() }
    if (this.isAdmin()) {
      const menu: Menu = { id: newId(), ...base }
      await this.shared.add(menu)
      return menu
    }
    const menu: Menu = { id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...base, mine: true }
    write(MINE_KEY, [...loadMine(), menu])
    return menu
  }

  async update(id: string, patch: MenuPatch) {
    const mine = loadMine()
    if (mine.some((m) => m.id === id)) {
      write(MINE_KEY, mine.map((m) => (m.id === id ? { ...m, ...patch } : m)))
      return
    }
    if (this.isAdmin()) return this.shared.patch(id, patch)
    // visitor + shared menu: only pause / resume, on this device
    if (patch.active === undefined) throw new Error('shared menus can only be edited by an admin')
    const paused = loadPaused()
    if (patch.active) paused.delete(id)
    else paused.add(id)
    write(PAUSED_KEY, [...paused])
  }

  async remove(id: string) {
    const mine = loadMine()
    if (mine.some((m) => m.id === id)) return write(MINE_KEY, mine.filter((m) => m.id !== id))
    if (this.isAdmin()) return this.shared.remove(id)
    throw new Error('shared menus can only be deleted by an admin')
  }

  async recordPick(menu: Menu, by?: string) {
    logPickLocally(menu, by)
  }
}
