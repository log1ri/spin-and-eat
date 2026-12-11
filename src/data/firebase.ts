import { initializeApp, type FirebaseApp } from 'firebase/app'

const env = import.meta.env

/** Firebase web config is public by design (security comes from firestore.rules), so it's fine in the bundle */
export const firebaseEnabled = !!(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID)

/** `VITE_FIREBASE_EMULATOR=1` → talk to the local Emulator Suite (see firebase.json) */
const EMULATOR = env.VITE_FIREBASE_EMULATOR === '1'

let app: FirebaseApp | null = null
function getApp() {
  app ??= initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  })
  return app
}

// Both SDK parts load as their own chunks: Firestore Lite right after the first paint (reading menus),
// Auth only in admin mode — normal visitors never download it
let db: Promise<{ db: import('firebase/firestore/lite').Firestore; fs: typeof import('firebase/firestore/lite') }> | null = null
export function getDb() {
  db ??= import('firebase/firestore/lite').then((fs) => {
    const d = fs.getFirestore(getApp())
    if (EMULATOR) fs.connectFirestoreEmulator(d, '127.0.0.1', 8080)
    return { db: d, fs }
  })
  return db
}

export type AuthApi = { auth: import('firebase/auth').Auth; fa: typeof import('firebase/auth') }
let auth: Promise<AuthApi> | null = null
export function getAuthApi() {
  auth ??= import('firebase/auth').then((fa) => {
    const a = fa.getAuth(getApp())
    if (EMULATOR) fa.connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true })
    return { auth: a, fa }
  })
  return auth
}
