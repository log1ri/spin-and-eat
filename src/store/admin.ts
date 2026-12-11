import { create } from 'zustand'
import { firebaseEnabled, getAuthApi, getDb, type AuthApi } from '@/data/firebase'
import { firestoreShared } from '@/data/repo/shared-firestore'

/** off = not in admin mode (normal visitors — no admin UI, Auth never loads)
 *  Admin mode is entered through a secret path (`ADMIN_PATH` in .env, not in the repo; the bundle only holds its
 *  SHA-256, see vite.config.ts) and remembered on this device until sign-out.
 *  The path only hides the entrance — firestore.rules is the real lock */
export type AdminStatus = 'off' | 'loading' | 'signed-out' | 'checking' | 'admin' | 'error'

interface AdminState {
  status: AdminStatus
  email: string | null
  /** Time a non-admin account was turned away (0 = never) — the library shows a notice when it changes */
  rejectedAt: number
  signIn: () => void
  signOut: () => void
}

const MODE_KEY = 'spin-eat-admin-v1'

// the stored flag is the path hash, so a leftover/typed flag from another build doesn't open admin mode
function readMode() {
  try {
    return !!__ADMIN_PATH_HASH__ && localStorage.getItem(MODE_KEY) === __ADMIN_PATH_HASH__
  } catch {
    return false
  }
}
function writeMode(on: boolean) {
  try {
    if (on) localStorage.setItem(MODE_KEY, __ADMIN_PATH_HASH__)
    else localStorage.removeItem(MODE_KEY)
  } catch {
    /* ignore */
  }
}

// Kept resolved so signIn() can open the popup synchronously inside the tap —
// an await before signInWithPopup makes Safari block the popup
let api: AuthApi | null = null

export const useAdmin = create<AdminState>()((set) => ({
  status: 'off',
  email: null,
  rejectedAt: 0,
  signIn: () => {
    if (!api) return
    const { auth, fa } = api
    fa.signInWithPopup(auth, new fa.GoogleAuthProvider()).catch((err: unknown) => {
      const code = (err as { code?: string }).code ?? ''
      // closing the popup is not an error worth showing
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        console.warn('sign-in failed', err)
        set({ status: 'error' })
      }
    })
  },
  signOut: () => {
    writeMode(false)
    set({ status: 'off', email: null })
    void api?.fa.signOut(api.auth)
  },
}))

export const isAdminNow = () => useAdmin.getState().status === 'admin'

/** SHA-256 of the current path (without slashes) === hash of ADMIN_PATH baked in at build time
 *  · crypto.subtle only exists on https / localhost (not on http://192.168.x.x) → no admin entrance there */
async function onAdminPath() {
  const path = location.pathname.replace(/^\/+|\/+$/g, '')
  if (!__ADMIN_PATH_HASH__ || !path || !globalThis.crypto?.subtle) return false
  let decoded = path
  try {
    decoded = decodeURIComponent(path) // Thai paths arrive percent-encoded
  } catch {
    /* malformed URL → compare as is */
  }
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(decoded.normalize()))
  const hex = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  return hex === __ADMIN_PATH_HASH__
}

let inited = false
/** Call once at boot: opening the secret path turns admin mode on, then the address bar goes back to "/" */
export async function initAdmin() {
  if (!firebaseEnabled || inited) return
  inited = true
  if (await onAdminPath()) {
    writeMode(true)
    history.replaceState(history.state, '', '/' + location.search + location.hash)
  }
  if (!readMode()) return

  useAdmin.setState({ status: 'loading' })
  void getAuthApi().then((a) => {
    api = a
    a.fa.onAuthStateChanged(a.auth, (user) => {
      if (!readMode()) return
      if (!user) return useAdmin.setState({ status: 'signed-out', email: null })
      useAdmin.setState({ status: 'checking', email: user.email })
      void checkAdmin(user.uid)
    })
  })
}

/** Not an admin → sign out and leave admin mode, back to the normal app (no "not admin" screen to linger on) */
function reject() {
  writeMode(false)
  useAdmin.setState({ status: 'off', email: null, rejectedAt: Date.now() })
  void api?.fa.signOut(api.auth)
}

/** Admin = a document admins/{uid} exists (created by the owner in the Firebase console) */
async function checkAdmin(uid: string) {
  try {
    const { db, fs } = await getDb()
    const snap = await fs.getDoc(fs.doc(db, 'admins', uid))
    if (!snap.exists()) return reject()
    await firestoreShared.ensureSeeded()
    useAdmin.setState({ status: 'admin' })
  } catch (err) {
    // permission-denied = the rules don't let this account read admins/{uid} → not an admin
    if ((err as { code?: string }).code === 'permission-denied') return reject()
    console.warn('admin check failed', err)
    useAdmin.setState({ status: 'error' })
  }
}
