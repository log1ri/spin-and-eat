import { isCat } from '../albums'
import type { Menu } from './types'

interface ApiOk {
  ok: true
}
interface ApiErr {
  ok: false
  error: string
}
type Api<T> = (ApiOk & T) | ApiErr

const TIMEOUT_MS = 15000

/** Read the shared menu list from the Google Sheet (Apps Script Web App, see apps-script/Code.gs).
 *  The API is read-only on purpose: shared menus are edited in the sheet itself, behind Google login. */
export async function fetchSharedMenus(url: string): Promise<Menu[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url + '?action=menus', { signal: ctrl.signal, redirect: 'follow' })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = (await res.json()) as Api<{ menus: unknown[] }>
    if (!data.ok) throw new Error(data.error || 'request failed')
    return data.menus.map(toMenu).filter((m): m is Menu => m !== null)
  } finally {
    clearTimeout(timer)
  }
}

function toMenu(raw: unknown): Menu | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = String(r.name ?? '').trim()
  const cat = String(r.cat ?? '').trim()
  if (!r.id || !name || !isCat(cat)) return null
  return {
    id: String(r.id),
    name,
    cat,
    active: r.active === true || String(r.active).toUpperCase() === 'TRUE',
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : null,
  }
}
