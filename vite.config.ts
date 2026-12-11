import { createHash } from 'node:crypto'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

/** Secret admin path: only its SHA-256 goes into the bundle, never the path itself.
 *  ADMIN_PATH has no VITE_ prefix on purpose → Vite never exposes it to client code */
function adminPathHash(mode: string) {
  const raw = (loadEnv(mode, process.cwd(), '').ADMIN_PATH ?? '').trim().replace(/^\/+|\/+$/g, '')
  return raw ? createHash('sha256').update(raw.normalize()).digest('hex') : ''
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  define: { __ADMIN_PATH_HASH__: JSON.stringify(adminPathHash(mode)) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // dev server: don't let browsers (mobile Safari) reuse cached pages → a refresh always gets the latest code
  server: { headers: { 'Cache-Control': 'no-store' } },
}))
