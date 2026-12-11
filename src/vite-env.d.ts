/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string
  readonly VITE_FIREBASE_PROJECT_ID?: string
  readonly VITE_FIREBASE_APP_ID?: string
  /** '1' = use the local Firebase Emulator Suite */
  readonly VITE_FIREBASE_EMULATOR?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** SHA-256 (hex) of ADMIN_PATH from .env, injected by vite.config.ts · '' = no admin entrance */
declare const __ADMIN_PATH_HASH__: string
