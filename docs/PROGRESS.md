# Spin & Eat — Progress

> Last updated: 2026-11-19 · update this file every time a task is finished

## Goal

A mobile web app for a group of friends to **pick what to eat, playfully, with a vinyl-record theme**, using a shared menu library on Firebase (Firestore).
It must feel smooth, look good, and be instantly understandable on iPhone Safari without explanation.

## Done

**Foundation**
- Bun + Vite + React 18 + TS strict + Tailwind v4 + Zustand + TanStack Query + Radix + sonner
- `MenuRepo`: Firebase (Firestore shared list + device) + Local fallback · everything optimistic + rollback/toast
- Menus cached in `localStorage` → instant on the next visit

**Album picker**
- Bright full-screen color per album, huge album title, vertical cover stack (mobile: edges peek then fade), shuffle album, two-column layout on desktop
- Cover text color separated from the record label color
- Noodle cover: 5-color 70s retro ribbons looping into a "d" shape (from a 70s reference)
- Rice cover: layered rice-terrace hills filling the cover (from a vector rice-terrace reference)
- Soup cover: 4-layer arches peach→pink on plum + peach number badge (new field `badgeInk`) · Isan cover: diamond grid + 4 crosses per cell in a single chili-red palette · Sweet cover: mango sticky rice, white coconut cream dripping over ripe mango · All-hits cover: overlapping Bo Sang umbrellas on cream, umbrella colors from the 5 categories · all covers finished
- "กำลังหยิบแผ่น…" (fetching records…) state on first visit + "ต่อคลังเมนูไม่ได้ / ลองใหม่" (can't reach library / retry)
- Background color is correct from the first frame (script in `index.html`)
- Desktop: smaller arrow buttons (96→64px); top/bottom covers no longer overflow under the top-right buttons
- Huge album title aligned flush with the tagline/buttons (compensates the first glyph's side bearing)
- Layout refine (from a design review — refine, not redesign): desktop play buttons grouped with the title next to the cover; neighbor covers readable (blur 12→2px) as previews; first-run hint line; record slides out + spins on hover/press/play; shuffle icon wiggles; wordmark aligned with header buttons

**Screen transition**
- Record flies from the sleeve onto the platter continuously (shared-element flight)

**Player**
- Redesigned to match the album picker (same background, same button set)
- Off-white turntable body from the reference, skip buttons to change album left/right
- Tracklist has fake track durations like a record's back cover + total album length
- Short per-album songs (Web Audio synthesized) + song stops immediately when lifting the needle / changing albums
- Drag the tonearm onto the record → needle wobbles to a random track from where it landed · lifting it back to rest = stop
- Player refine (design review): bigger tracklist type + rows stretch to fill the height; clearer status text (button = main way, drag = bonus); tonearm nudges when idle; result name pops in at 40px with "วันนี้กิน"; tighter tracklist on mouse devices (tried mini-cover skip buttons — reverted to rings)
- Desktop player: two columns (info left, turntable ~1.7× on the right), editorial result (menu name one line up to 76px with a dimmed "+", EQ underneath, fixed rows → no layout shift during the spin; mobile result line box fixed too), keyboard shortcuts Space / ← → with a keycap hint
- Album picker: fixed-height title box → tagline/buttons no longer jump between albums
- Desktop tracklist: fixed 6-row height for every record (scrolls + bottom fade beyond 6) → buttons stay put
- Player motion (Motion lib): left column builds up on entry, tracklist rows ripple in on every draw, highlight slides after the needle, menu name rolls like a slot reel + lands with a bounce, springy press on all stage buttons (Motion whileTap)
- Back to the picker is animated: player fades out (record slides off), picker builds back up (title → arrows → buttons, center cover pops, neighbors fan out)

**Menu library**
- Paper-colored catalog, search, category chips, grouped by category, add menu
- Tap to pause, swipe left / trash to delete, 5s undo (menu returns to its place)
- Desktop: right-side panel, wrapping chips, lighter backdrop blur
- Removed the "picker name" field
- Library refine: quiet ticks + "พักอยู่" pill for paused menus, 40px rows on desktop, in-sheet notice bar for add/pause/resume/delete/undo (with เลิกทำ), rows collapse/grow, sliding chip pill, springy buttons

**Other**
- New favicon / apple-touch-icon (record + 6-color labels)
- Fixed covers coming back small/faded after returning to the app (StrictMode + observer)
- dev: no-store + reload from bfcache
- Meta tags in `index.html`: description, Open Graph/Twitter (link previews), full-screen when added to the iPhone home screen, `format-detection` so Safari doesn't turn numbers into phone links
- Cleanup: removed old dark-purple color tokens (`@theme` is fonts only), `.cta` `.btn-2` `.app-bg` `anim-glow` `DialogFullscreen` · toast now uses the library's paper colors
- Docs and code comments translated to English

**Backend → Firebase (branch `feat/firebase`, built on `feat/read-only-sheet`)**
- Google Sheet / Apps Script removed. Shared menus live in one Firestore document `menus/shared`; `firestore.rules`: anyone reads, only `admins/{uid}` can write
- Admin mode via a secret path (`ADMIN_PATH` in .env, not in the repo; the bundle holds only its SHA-256; unset = no entrance) · × on the strip leaves admin mode without signing in → admin strip in the library → Google sign-in (popup) → admin edits the shared list in the app (add / pause / delete for everyone, with the same undo) · first admin sign-in seeds the 30 sample menus
- Visitors: add own menus + pause any menu on their device only (`HybridMenuRepo`), "เพิ่มเอง" pill, can't delete shared menus · pick history on the device
- Firestore Lite and Auth load as separate chunks; Auth only in admin mode
- Tested on the Firebase Emulator Suite + Playwright (402×874, 1280×800): admin add/pause/delete reach a second visitor, non-admin account is signed out back to the normal app (notice "บัญชีนี้ไม่มีสิทธิ์แอดมิน"), anonymous REST write → 403, visitor adds never reach Firestore

**Notice bar + icons (2026-12-11)**
- Library notice redesigned from the user's references (Dribbble "Toast UI Components" + shadcn toast): dark card, icon ring, bold title + detail line, outlined "เลิกทำ", ×, time-left line along the bottom edge · near-monochrome (red only for errors)
- All icons → Lucide (`lucide-react`) · animated ones adapted from lucide-animated (MIT) play on press / hover, notice icons on appear, the library tick only on the tapped row · main bundle +~1.3KB gzip

## Not yet tested on a real device

- [x] Live site on iPhone (2026-12-23): picker, player and library load with the 30 menus, layout and bar color fine on picker/player
- [x] Desktop: a mouse click exactly on an animated icon (e.g. the library ×) did nothing — fixed with `pointer-events: none` on the icon (`animated-icons.tsx`)
- [x] Safari bar color while the library is open — matches the dimmed area, confirmed on iPhone (2026-12-23). The strip was too thin for WebKit to count (now 12px) and `html/body` was sampled mid-fade (now instant on open/close)
- [ ] Swipe-to-delete smoothness on iPhone
- [ ] Dragging the tonearm with a finger on iPhone (only tested with a mouse in Chromium)
- [ ] "กำลังหยิบแผ่น…" state with real Firestore (only tested with the emulator)
- [x] Real Firebase project connected (Firestore `asia-southeast3` Bangkok, rules published, Google sign-in, admin set up) — 30 sample menus seeded, anonymous write → 403 (2026-12-11)
- [x] Commit `feat/firebase` (local, not pushed)
- [x] Deployed to Cloudflare Workers (static assets, `wrangler.jsonc`) — `https://spin-and-eat.log1ri.workers.dev`, auto-deploy on push to `main` (2026-12-11)
  - Pages is now "legacy" in the dashboard, so Workers was used instead · `public/_redirects` removed (Workers rejects `/* /index.html 200`)
- [x] Add `spin-and-eat.log1ri.workers.dev` to Firebase Authorized domains (needed for admin sign-in on the live site)
- [ ] Remove the old Vercel project once the iPhone checks pass
- [x] Google sign-in popup on iPhone Safari (secret admin path), admin add seen on a second device, delete + undo (2026-12-24, live site)
- [ ] Icon animations on iPhone (press-triggered; only tested in Chromium)
- [ ] iPhone: own menus / pauses after Safari's ~7-day storage cleanup (home-screen app should keep them)
- [x] Search + share tags: title, canonical, `og:url` / `og:image` (`public/og.jpg`), JSON-LD, `robots.txt`, `sitemap.xml` (2026-12-24)
- [ ] Google Search Console (verification tag is in `index.html`): press Verify, submit `sitemap.xml`, request indexing
- [x] Every visit starts on รวมฮิต instead of the last album played (2026-12-24)
- [ ] Add to iPhone home screen: translucent status bar (`black-translucent`) doesn't cover content
- [ ] Motion on iPhone: tracklist ripple + sliding highlight smooth on a real phone (only tested in Chromium)
- [ ] Press feedback on iPhone: buttons now use Motion whileTap (should work); the center cover still uses CSS `:active` record slide — Safari needs a touch listener for `:active`; the stack has pointer handlers so it should fire

## Pending ideas (not requested yet)

| # | Idea | Notes |
|---|---|---|
| 8 | Shake the phone to randomize | iOS needs `DeviceMotionEvent.requestPermission()` from a tap |
| 9 | Scratch the record to re-randomize | The tonearm drag part is done |
| – | Avoid repeating what was just eaten (use `picks` history) | History is logged per device (`spin-eat-picks-v1`) |
| – | "What did we get lately" history page | Or a "recent picks" strip under the tracklist on the player (fills the gap when there are few tracks) |
| – | "Skip" button at the end of each tracklist row to drop menus you don't want before randomizing | |
| – | Curved tracklist, record speeding up/slowing down + label pattern, record flying back to the sleeve when returning to the picker | |
| – | PWA (add to home screen), share result, links to Grab/LINE MAN | |
| – | Real royalty-free song clips per album instead of the synthesized ones | Waiting for the user to pick clips (Pixabay Music / Freesound CC0); keep synth songs as fallback |

## Tech debt

- Album colors in `index.html` (boot script) duplicate `albums.ts` — color changes must be made in 2 places
- No automated tests yet (tested with throwaway Playwright scripts)
