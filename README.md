# Spin & Eat 🎶🍜

A mobile web app for **picking what to eat with a vinyl-record theme**. Shared by a group of friends through a common menu library on Firebase (Firestore).

Bun · Vite · React 18 · TypeScript (strict) · Tailwind v4 · Zustand · TanStack Query · Radix (shadcn/ui) · Motion · sonner · Firebase

## Getting started

```bash
bun install
bun run dev        # http://localhost:5173
bun run build      # typecheck + build → dist/
bun run preview
```

Without env vars the app uses `LocalMenuRepo` (stores the menu library in that device's `localStorage`, seeded with 30 sample menus), so you can start developing right away.

## Firebase setup (shared menu library)

Free **Spark** plan is enough (no inactivity pause; Firestore free tier = 50k reads / 20k writes per day, and the whole menu list is one document → 1 read per app open).

1. [Firebase console](https://console.firebase.google.com) → **Add project** (Analytics not needed)
2. **Project settings → Your apps → Web (`</>`)** → register an app → copy the config into `.env.local`

   ```bash
   cp .env.example .env.local
   # VITE_FIREBASE_API_KEY / VITE_FIREBASE_AUTH_DOMAIN / VITE_FIREBASE_PROJECT_ID / VITE_FIREBASE_APP_ID
   ```

   These values are public by design — security comes from the rules in step 3.
   Also set **`ADMIN_PATH`** (no `VITE_` prefix) to a path only you know (no slashes, e.g. `backstage-x7k2`) — the admin entrance. Only its SHA-256 is built into the app
3. **Firestore Database → Create database** (location `asia-southeast1`, **production mode**) → **Rules** tab → paste [`firestore.rules`](firestore.rules) → **Publish**
4. **Authentication → Get started → Sign-in method → Google** → enable
   **Authentication → Settings → Authorized domains** → add your site's domain (e.g. `spin-and-eat.pages.dev`; `localhost` is there already)
5. Open the app at **`/<your ADMIN_PATH>`** in normal Safari/Chrome → menu library → **"เข้าสู่ระบบด้วย Google"**. You're not an admin yet, so it signs you out again with "บัญชีนี้ไม่มีสิทธิ์แอดมิน" — expected; your account now exists
6. **Authentication → Users** → copy your **User UID** → **Firestore → Start collection** `admins` → Document ID = that UID (add any field, e.g. `note: "owner"`)
7. Open `/<your ADMIN_PATH>` again and sign in → the strip says "แอดมิน · แก้เมนูกลางได้". The first admin sign-in creates `menus/shared` with the 30 sample menus

**Admin mode** is entered by opening `/<ADMIN_PATH>` (the address bar then goes back to `/`; remembered on that device until "ออกจากระบบ" or the × on the strip). The path is neither in the repo nor in the built JS (only its SHA-256 — `vite.config.ts`), and it needs https or `localhost` (not `http://192.168.x.x`). It only hides the entrance; `firestore.rules` is what stops non-admins. Without `ADMIN_PATH` there is no admin entrance; normal visitors never see it and never download Firebase Auth. Sign in from **normal Safari** — Google's popup doesn't return to an app opened from the home-screen icon. More admins = more documents in `admins`.

**What everyone else can do:** add their own menus and pause any menu, saved in that browser's `localStorage` only — it never reaches Firestore. Own menus show a "เพิ่มเอง" pill and can be deleted; shared menus can only be paused (on that device). An admin's add / pause / delete changes the shared list for everyone.

**Security**
- [`firestore.rules`](firestore.rules): anyone can read `menus/shared`; only users with a document in `admins/{uid}` can write it; `admins` can't be written from the app. No UID or email is stored in this repo
- If you change the rules file, paste it into the console again (or `bunx firebase-tools deploy --only firestore:rules`)
- iPhone Safari may clear `localStorage` if the site isn't opened for ~7 days (unless it's added to the home screen) → own menus and pauses can be lost; shared menus are unaffected

**Local testing without a real project** (needs Java): `bunx firebase-tools emulators:start --only firestore,auth --project demo-spin-and-eat`, then run the app with `VITE_FIREBASE_EMULATOR=1 VITE_FIREBASE_PROJECT_ID=demo-spin-and-eat VITE_FIREBASE_API_KEY=fake VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_APP_ID=fake bun run dev`. Make an emulator account an admin by creating `admins/<uid>` through the emulator REST API (`Authorization: Bearer owner`).

## Deploying to Cloudflare Pages

1. Push the repo to GitHub, then in the Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**
2. Build settings
   - Framework preset: **None** (or Vite)
   - Build command: `bun run build`
   - Build output directory: `dist`
3. **Environment variables** (Production and Preview): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `ADMIN_PATH` — then add the `*.pages.dev` domain to Firebase Authorized domains
4. Click Deploy (env values are baked in at build time — redeploy after changing them)

Using the CLI instead: `bun run build && bunx wrangler pages deploy dist --project-name spin-and-eat`

`public/_redirects` already provides the SPA fallback.

## Docs

| File | Contents |
|---|---|
| [`docs/DESIGN.md`](docs/DESIGN.md) | Look, colors, components, motion and design rationale (source of truth) |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | What's done, what's untested, pending ideas |
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | Stack, code layout, randomizer mechanics and data |

## Layout (short)

```
firestore.rules / firebase.json  Firestore security rules + emulator config
src/
  app/                         root: viewport, screen switch, background/Safari bar color + providers
  store/ui.ts                  zustand: screen, album, needle state (+persist last album/sound)
  data/                        albums (meta for 6 records), repo (Firestore + device / Local), firebase.ts (lazy SDK init), queries (TanStack Query)
  lib/                         audio, geometry, draw, layout, color
  hooks/                       useTurntable, watchSize, useViewport, …
  components/                  DiscFlight, HeaderActions, icons, ui/
  features/crate/              album picker (vertical cover stack + background follows the album)
  features/player/             player screen + Turntable + Tracklist
  features/library/            menu library (mobile: bottom sheet · desktop: right panel)
  styles/                      index.css + crate.css + turntable.css
```

## Behavior worth knowing

- **Randomizing happens entirely on the client**; the result is logged to the device's `localStorage` (last 50 picks)
- **Optimistic updates:** add/pause/delete show instantly (they're all local now); if one fails the change rolls back with a toast
- **Deleting a menu** (swipe left on mobile / trash icon on desktop) hides it for 5 seconds before actually deleting. "เลิกทำ" (Undo) puts it back in place with the same id. Closing the library while waiting deletes immediately
- The latest list is cached in `localStorage` so the app shows data instantly. Data refreshes when older than 30 seconds or when the tab regains focus
  - With no cache yet (first visit / private mode) the album picker shows "กำลังหยิบแผ่น…" (fetching records…), and a "ลองใหม่" (Retry) button if loading fails
- Sound starts after the first tap (iOS restriction). The speaker button top-right mutes. With the iPhone silent switch on there is no sound
- With `prefers-reduced-motion` the record doesn't fly or spin, the EQ is static, and the needle goes straight to the track within ~1.2s

## Testing on a phone (dev)

```bash
bun run dev --host   # then open http://<machine IP>:5173 on a phone on the same Wi-Fi
```

Without `--host` the server only accepts local connections, so phones can't reach it.

## License

[MIT](LICENSE)
