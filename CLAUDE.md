# Spin & Eat — Notes for Claude

- The user is Thai — **always reply in Thai**. Docs and code comments are in English.
- Before changing the design, read `docs/DESIGN.md` (especially "Design decisions" — don't revert anything without asking)
- Open work / ideas / untested items live in `docs/PROGRESS.md` — update it after each finished task (and DESIGN.md if the design changed)
- Stack / code layout / randomizer mechanics are in `docs/HANDOFF.md`

## Working

- Main target is **iPhone Safari**; desktop (≥880px) is a fallback
- Run the dev server with `bun run dev --host` so phones can reach it (port 5173)
- Verify with `bun run build` (typecheck + build); for UI changes, screenshot with Playwright at least at 402×874 and 1280×800
- Never send the user's email anywhere · shared menus are protected only by `firestore.rules` (anyone reads, only `admins/{uid}` writes) — don't loosen the rules or put UIDs/emails in the repo without asking
- Album colors live in `src/data/albums.ts`; the first album's (`all`) is repeated in `index.html` (theme-color + page background) — change both
