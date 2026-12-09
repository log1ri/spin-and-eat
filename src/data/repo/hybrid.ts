import { isCat } from '../albums'
import { logPickLocally } from './local'
import { fetchSharedMenus } from './sheets'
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

/** Shared menus come read-only from the Google Sheet (edited only in the sheet, behind Google login).
 *  Everything a person does in the app stays on their device:
 *  - menus they add (`mine: true`) → localStorage, can be paused / deleted
 *  - pausing a shared menu → only hides it from draws on this device; shared menus can't be deleted here */
export class HybridMenuRepo implements MenuRepo {
  readonly kind = 'sheets' as const

  constructor(private readonly url: string) {}

  async list() {
    const shared = await fetchSharedMenus(this.url)
    const paused = loadPaused()
    // forget pauses for menus no longer in the sheet
    const ids = new Set(shared.map((m) => m.id))
    const kept = [...paused].filter((id) => ids.has(id))
    if (kept.length !== paused.size) write(PAUSED_KEY, kept)
    return [...shared.map((m) => (paused.has(m.id) ? { ...m, active: false } : m)), ...loadMine()]
  }

  async add(input: { name: string; cat: Menu['cat'] }) {
    const menu: Menu = {
      id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: input.name.trim(),
      cat: input.cat,
      active: true,
      createdAt: new Date().toISOString(),
      mine: true,
    }
    write(MINE_KEY, [...loadMine(), menu])
    return menu
  }

  async update(id: string, patch: MenuPatch) {
    const mine = loadMine()
    if (mine.some((m) => m.id === id)) {
      write(MINE_KEY, mine.map((m) => (m.id === id ? { ...m, ...patch } : m)))
      return
    }
    // shared menu: only pause / resume, on this device
    if (patch.active === undefined) throw new Error('shared menus are edited in the sheet')
    const paused = loadPaused()
    if (patch.active) paused.delete(id)
    else paused.add(id)
    write(PAUSED_KEY, [...paused])
  }

  async remove(id: string) {
    const mine = loadMine()
    if (!mine.some((m) => m.id === id)) throw new Error('shared menus are edited in the sheet')
    write(MINE_KEY, mine.filter((m) => m.id !== id))
  }

  async recordPick(menu: Menu, by?: string) {
    logPickLocally(menu, by)
  }
}
