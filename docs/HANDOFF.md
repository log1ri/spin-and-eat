# Spin & Eat — Technical spec

A mobile web app for **picking what to eat with a vinyl-record theme**, shared by a group (common menu library on Firebase Firestore).

| To read about | File |
|---|---|
| Look, colors, type, components, motion and design rationale | [`DESIGN.md`](DESIGN.md) |
| What's done, what's open, next ideas | [`PROGRESS.md`](PROGRESS.md) |
| Overview and running locally | [`../README.md`](../README.md) |
| Firebase setup, admin mode, security, testing | [`SETUP.md`](SETUP.md) |
| Cloudflare Workers deploy | [`DEPLOY.md`](DEPLOY.md) |
| This file | stack, code layout, randomizer mechanics, data |

> History: the project started from the prototype `spin-and-eat-handoff/design/prototype.dc.html` (outside the repo, not committed), which had a dark-purple theme + horizontal coverflow.
> The current design has moved far from it — **don't use the prototype as a visual reference anymore**; it's only useful for where the randomizer mechanics came from.

---

## 1. Stack

- **Bun** + **Vite 8** + **React 18** (StrictMode) + **TypeScript strict**
- **Tailwind CSS v4** (`@theme`, arbitrary values, `cqw`) — general layout
  - The turntable (`styles/turntable.css`) and the cover stack / buttons on colored stages (`styles/crate.css`) use separate CSS because of fine positioning
- **Zustand** (+`persist`: sound on/off, has played once) — UI state
- **TanStack Query** — menu data (cache, retry, optimistic updates)
- **Radix** (shadcn/ui style): Dialog (menu library), Select · **sonner** — toasts
- **Motion** (`motion/react`) — player entrance stagger (`components/Rise.tsx`) + tracklist ripple / sliding highlight · use `m.*` components (not `motion.*`): `<LazyMotion strict>` in `providers.tsx` loads `lib/motionFeatures.ts` (domMax) as a separate ~27KB gz chunk after first paint
- Sound is synthesized with **Web Audio** (no library)
- Deploy: **Cloudflare Workers** static assets (`wrangler.jsonc`, SPA fallback; auto-deploy on push to `main`) · build env: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `ADMIN_PATH` (+ `VITE_FIREBASE_EMULATOR=1` for local tests)

> Firebase web config is public by design; only `firestore.rules` protects data — anyone reads `menus/shared`, only admins (`admins/{uid}` exists) write it. Visitors' changes stay on their device

---

## 2. Code layout

```
firestore.rules · firebase.json  Firestore rules + emulator ports (firestore 8080, auth 9099)
wrangler.jsonc                   Cloudflare Workers: serve dist/, unknown paths → index.html
index.html                       search/share tags (canonical, og, JSON-LD) + first album's background before the app loads
public/                          icons, og.jpg (link preview image), robots.txt, sitemap.xml
src/
  main.tsx                       mount + (dev) reload when restored from bfcache
  app/App.tsx                    measure viewport → layout, pick crate/player screen, background + Safari bar color
  app/providers.tsx              QueryClient + Toaster
  store/ui.ts                    zustand: screen, crateIdx, chosen/flipping, cat, phase, arm, album, rec, flight, manageOpen, soundOn
  data/albums.ts                 meta for 6 records (colors, cover art, stage)
  data/seed.ts                   30 sample menus
  data/firebase.ts               lazy Firebase init: Firestore Lite chunk (reads) · Auth chunk (admin mode only) · emulator switch
  data/repo/{types,shared-firestore,hybrid,local,index}.ts   MenuRepo: Hybrid (Firestore shared list + device) or Local (chosen by env)
  store/admin.ts                 admin mode (secret path `ADMIN_PATH` — only its SHA-256 is in the bundle (vite.config.ts `define`)), Google sign-in popup, admin check (admins/{uid})
  data/queries.ts                useMenus / useAddMenu / useUpdateMenu / useRemoveMenu / recordPick + localStorage cache
  lib/audio.ts                   all sound
  lib/geometry.ts                track ring radii + tonearm angles
  lib/draw.ts                    draws 8 tracks
  lib/layout.ts                  viewport scaling
  lib/color.ts                   mix() colors for the Safari bar
  hooks/watchSize.ts             re-measure on resize/pageshow/focus/visibilitychange/visualViewport
  hooks/useViewport.ts, useElementSize.ts, useReducedMotion.ts
  hooks/useTurntable.ts          player sequence: drop / switchAlbum / backToCrate / arm drag
  components/DiscFlight.tsx      record flying from sleeve to platter
  components/HeaderActions.tsx   sound + menu library buttons
  components/icons.tsx           SVG icons
  components/ui/{dialog,select}.tsx
  features/crate/                CrateView, CrateStack (vertical cover stack), useCrate (scroll/shuffle/select)
  features/player/               PlayerView, Turntable, Tracklist
  features/library/              LibraryDialog (menu library + swipe-to-delete TrackRow)
  styles/                        index.css (theme, sheet), crate.css, turntable.css
```

---

## 3. Randomizer mechanics

**Picking 8 tracks (`lib/draw.ts`):** pool = active menus in the category (or all) → drop the previous result (`lastId`, if pool > 8) → shuffle → take 8 (fewer is fine)

**Album picker (`useCrate`):**
- Shuffle album: flips 12–17 times with increasing delay, a `flick` sound each, then auto-selects
- Select album: sleeve slides out (~480ms) → measure the record's position in the sleeve → `screen: 'player'` + `flight` → `DiscFlight` flies to `.deck-vinyl` in 620ms

**Player (`useTurntable`) — phase: `idle → out → in → cue → search → playing`** (+ `hold` while dragging the arm)
1. `drop`: old record exits left 380ms → draw 8 new tracks (`albumNo` +1) → new record enters from the right 420ms
2. **cue:** arm moves to the outer edge .45s → `needleDrop`
3. **search 3.6s** (reduced motion 1.2s): `rad = mid + amp·sin(2π·3p)`, `mid = r0 + (target-r0)·ease(p)` (`r0 = OUT-1`, or where the arm was dropped), `amp = 34·(1-p)^1.6` → crossing a track ring plays `tick`, the tracklist highlights along
4. **playing:** `song(cat)` + menu name appears → `recordPick(menu)` → device `localStorage` (`spin-eat-picks-v1`, last 50)
- `switchAlbum(±1)`: switch to the neighboring album inside the player (exit ∓360px, enter from ±360px) without dropping the needle
- Arm drag: `grabArm` → `dragArm(deg)` → `releaseArm(deg)` — released over the grooves runs `runSearch(from)`, otherwise the arm returns to rest

**Geometry (`lib/geometry.ts`):** `OUT=126, IN=54`, `BW=(OUT-IN)/n`, track k at radius `OUT - BW·(k+.5)`
Arm angle: `px=147, py=112, L=190` → `theta(d) = asin((px²+py²+L²-d²)/(2L·√(px²+py²))) - atan2(py,px)` (degrees), rest `ARM_REST = 5°` · deck `342×292`
Inverse for dragging: `angleTo(x, y)` (pointer → arm angle), `needleDist(deg)` (arm angle → needle distance from the spindle)

---

## 4. Responsive (`lib/layout.ts`)

- root `h-dvh`, mobile content column `max-w-[480px]`, edges use `env(safe-area-inset-*)`
- `cw = min(W,480)`, `compact = H<740`, `tiny = H<640`, `narrow = cw<380`
- `deckS = clamp(min((cw-40)/342, H·(compact?.36:.4)/292), .6, 1.3)`
- The cover stack measures its own box: `s = clamp(min((w-48)/(270+44), fitH), .5, 1.6)` — desktop `fitH = h·.8/270`; mobile `fitH = (h - 2·peek)/270` with `peek = clamp(h·.14, 24, 46)` so neighbor covers always show their name strip (short screens shrink the cover instead)
- Short screens (`compact`): arrow buttons 46px instead of 52; `tiny` (H<640) uses the 50px album title
- **≥ 880px** = desktop mode (`isWideCrate`, used by both screens): two-column album picker, two-column player (info left, turntable right with its own larger `deckS`), menu library as a 440px right panel
- Tested sizes: 320×568, 360×640, 360×740, 375×667 (SE), 393×659 (iPhone 15 Safari with toolbars), 402×874, 1280×800, 1440×900, 1920×1000

---

## 5. Data (Firebase)

**Firestore `menus/shared`** (one document → one read per app open): `{ items: { [id]: { name, cat, active, createdAt } } }` (cat ∈ rice, noodle, soup, isan, sweet) · ids `s…` · sorted by `createdAt` (sample menus get increasing timestamps)
**Firestore `admins/{uid}`**: exists = that Google account is an admin · created by hand in the console
Admin writes use field paths (`items.<id>`, `items.<id>.active`, `deleteField()`) → no read-modify-write races · first admin sign-in seeds the 30 sample menus if the document doesn't exist

```ts
interface MenuRepo {
  list(): Promise<Menu[]>
  add(input: { name: string; cat: Cat }): Promise<Menu>
  update(id: string, patch: Partial<Pick<Menu, 'name' | 'cat' | 'active'>>): Promise<void>
  remove(id: string): Promise<void>
  recordPick(menu: Menu, by?: string): Promise<void>  // → device localStorage
}
```

- `HybridMenuRepo(firestoreShared, isAdminNow)` when the Firebase env is set, otherwise `LocalMenuRepo` (localStorage + sample menus)
  - visitor: `list()` = shared menus with this device's pauses applied (`spin-eat-paused-v1`, ids) + own menus (`spin-eat-mine-v1`, `mine: true`) · `add` → own · `update` → own menu, or pause/resume a shared one locally · `remove` → own only (throws for shared; the UI hides delete)
  - admin (`useAdmin` status `admin`): `list()` = shared as stored + own · `add` / `update` / `remove` on shared go to Firestore (for everyone) · own local menus still work
  - becoming / leaving admin → `invalidateQueries(menusKey)` (providers.tsx)
- TanStack Query: `staleTime` 30s, refetch on focus, retry 2 · every mutation is optimistic + rollback + toast
- Menus are cached in localStorage (`spin-eat-cache-v1`) as `initialData` → the app shows data instantly, then syncs
  - No cache (first visit / private mode) → the album picker shows the waiting / failed state (see DESIGN 5.1)
- Deleting in the library waits 5 seconds before calling `remove` (undo works without re-adding)

---

## 6. Definition of done (current status)

- [x] `bun install && bun run dev` works out of the box without env
- [x] Works at every size in section 4 with nothing overflowing/overlapping; bottom buttons stay on screen
- [x] Add/pause/delete/undo work (optimistic)
- [x] Real Firebase project connected (steps in SETUP.md → Firebase setup)
- [x] Sound works after first tap, mute button, respects `prefers-reduced-motion`
- [x] Real buttons, aria-labels on icon buttons, keyboard usable
- [x] `bun run build` passes, SETUP.md / DEPLOY.md cover Firebase setup + deploy
- [ ] Fully tested on a real iPhone (see PROGRESS)

**Later:** realtime so everyone sees the record spin together (Supabase), budget/prices, avoid repeats across days

- Icons: `lucide-react` + adapted lucide-animated icons (`src/components/animated-icons.tsx`) — see DESIGN.md "Icons"

---

## 7. Behavior worth knowing

- **Randomizing happens entirely on the client**; the result is logged to the device's `localStorage` (last 50 picks; nothing in the app shows this history yet)
- **Optimistic updates:** add/pause/delete show instantly, before Firestore or `localStorage` has confirmed; if one fails the change rolls back with a toast
- **Deleting a menu** (swipe left on mobile / trash icon on desktop) hides it for 5 seconds before actually deleting. "เลิกทำ" (Undo) puts it back in place with the same id. Closing the library while waiting deletes immediately
- The latest list is cached in `localStorage` so the app shows data instantly. Data refreshes when older than 30 seconds or when the tab regains focus
  - With no cache yet (first visit / private mode) the album picker shows "กำลังหยิบแผ่น…" (fetching records…), and a "ลองใหม่" (Retry) button if loading fails
- Sound starts after the first tap (iOS restriction). The speaker button top-right mutes. With the iPhone silent switch on there is no sound
- With `prefers-reduced-motion` the record doesn't fly or spin, the EQ is static, and the needle goes straight to the track within ~1.2s
