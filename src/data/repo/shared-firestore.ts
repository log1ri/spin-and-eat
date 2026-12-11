import { isCat } from '../albums'
import { getDb } from '../firebase'
import { seedMenus } from '../seed'
import type { Menu, MenuPatch } from './types'

/** All shared menus live in ONE document → one read per app open (Spark free tier: 50k reads/day)
 *  menus/shared = { items: { [id]: { name, cat, active, createdAt } } }
 *  Only admins can write it (firestore.rules); edits use field paths, so no read-modify-write races */
async function ref() {
  const { db, fs } = await getDb()
  return { fs, ref: fs.doc(db, 'menus', 'shared') }
}

type Item = { name: string; cat: string; active: boolean; createdAt: string | null }

function toMenu(id: string, raw: unknown): Menu | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = String(r.name ?? '').trim()
  const cat = String(r.cat ?? '')
  if (!name || !isCat(cat)) return null
  return { id, name, cat, active: r.active !== false, createdAt: typeof r.createdAt === 'string' ? r.createdAt : null }
}

const item = (m: Menu): Item => ({ name: m.name, cat: m.cat, active: m.active, createdAt: m.createdAt })

/** null = the document doesn't exist yet (admin hasn't signed in once) */
async function read(): Promise<Menu[] | null> {
  const { fs, ref: r } = await ref()
  const snap = await fs.getDoc(r)
  if (!snap.exists()) return null
  const items = (snap.data().items ?? {}) as Record<string, unknown>
  return Object.entries(items)
    .map(([id, v]) => toMenu(id, v))
    .filter((m): m is Menu => m !== null)
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name, 'th'))
}

export const firestoreShared = {
  async list() {
    return (await read()) ?? []
  },
  async add(menu: Menu) {
    const { fs, ref: r } = await ref()
    await fs.updateDoc(r, new fs.FieldPath('items', menu.id), item(menu))
  },
  async patch(id: string, patch: MenuPatch) {
    const { fs, ref: r } = await ref()
    const [first, ...rest] = Object.entries(patch).filter(([, v]) => v !== undefined)
    if (!first) return
    await fs.updateDoc(
      r,
      new fs.FieldPath('items', id, first[0]),
      first[1],
      ...rest.flatMap(([k, v]) => [new fs.FieldPath('items', id, k), v]),
    )
  },
  async remove(id: string) {
    const { fs, ref: r } = await ref()
    await fs.updateDoc(r, new fs.FieldPath('items', id), fs.deleteField())
  },
  /** First admin sign-in: create the document with the sample menus (only if it doesn't exist) */
  async ensureSeeded() {
    if ((await read()) !== null) return false
    const { fs, ref: r } = await ref()
    const base = Date.now()
    const items: Record<string, Item> = {}
    seedMenus().forEach((m, i) => {
      // increasing createdAt keeps the sample order (a map has no order of its own)
      items[newId()] = { name: m.name, cat: m.cat, active: true, createdAt: new Date(base + i).toISOString() }
    })
    await fs.setDoc(r, { items })
    return true
  },
}

export type SharedSource = Omit<typeof firestoreShared, 'ensureSeeded'>

export const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
