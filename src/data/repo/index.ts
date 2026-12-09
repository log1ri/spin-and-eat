import { HybridMenuRepo } from './hybrid'
import { LocalMenuRepo } from './local'
import type { MenuRepo } from './types'

const url = import.meta.env.VITE_SHEETS_API_URL?.trim()

/** Sheet configured → shared menus (read-only) + this device's own menus · otherwise everything on the device */
export const repo: MenuRepo = url ? new HybridMenuRepo(url) : new LocalMenuRepo()

export type { Menu, MenuPatch, MenuRepo } from './types'
