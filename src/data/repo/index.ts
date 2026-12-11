import { firebaseEnabled } from '../firebase'
import { isAdminNow } from '@/store/admin'
import { HybridMenuRepo } from './hybrid'
import { LocalMenuRepo } from './local'
import { firestoreShared } from './shared-firestore'
import type { MenuRepo } from './types'

/** Firebase configured → shared menus (admins edit them) + this device's own menus · otherwise everything on the device */
export const repo: MenuRepo = firebaseEnabled ? new HybridMenuRepo(firestoreShared, isAdminNow) : new LocalMenuRepo()

export type { Menu, MenuPatch, MenuRepo } from './types'
