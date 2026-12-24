# Agent change log

One line per change, newest at the bottom. Every AI agent working on this repo adds its own line in the same push (CLAUDE.md rule 13).
Format: `YYYY-MM-DD · agent/tool · files · summary (commit)`.

- 2026-12-16 · Claude (Claude Code) · 28 files incl. vault.js, store.js, manual.js, all room pages · Reverted the vault loader (PR #1) from the live ship; loader kept on branch claude/vault-loader (b375a71)
- 2026-12-22 · other agent (author "Aspen Trail Creative Studio") · nexus.js · Built the Media Nexus map, shared public feeds, mobile detail panel and Markdown export (79825e7)
- 2026-12-22 · other agent · media.html · Replaced the YouTube placeholders on all 13 screens (887e618)
- 2026-12-22 · other agent · nexus.js · Redesigned live panels: tactical type, location plots, data bars, news strip (212085d)
- 2026-12-22 · other agent · media.html · Jet-black wraparound operations room with one working seat (43688ea)
- 2026-12-22 · other agent · media.html · Fixed screen depth flicker; no selections after turning gestures (9c6be72)
- 2026-12-22 · other agent · nexus.js · North polar ceiling disc and portrait entrance feeds (928ba55)
- 2026-12-22 · other agent · media.html · Cleared consoles, displays around the aft door, polar ceiling map (f7fe782)
- 2026-12-22 · other agent · media.html · Frosted green floor grid, perimeter rings, black seat pad (e322c65)
- 2026-12-22 · other agent · nexus-countries.js (new) · Bundled Natural Earth borders and dated country statistics (0d65fa2)
- 2026-12-22 · other agent · nexus.js · Linked globe, country feeds, UTC timeline and polar ceiling (0f26bd1)
- 2026-12-22 · other agent · media.html · Country selection enabled; dashboard assets refreshed (613a7f8)
- 2026-12-23 · Claude (Claude Code) · CLAUDE.md, docs/CHANGELOG-AGENTS.md (new) · Rule 13: agents fetch + read all-branch log before editing and log every change here (e0bbcc3)
- 2026-12-23 · Claude (Claude Code) · nexus.js, store.js, manual.js, all room pages (cache tags) · Media Nexus offline mode: saved feeds shown as CACHED/STALE, Feeds live/off switch, offline-aware polling; nexus-countries.js tag fixed (ff020a3)
- 2026-12-22 (US date) · Claude · menubar.js, starmap.js, nav/galaxy.json, all pages (cache tags), tests/lights-and-galaxy.test.mjs (new) · Black Hiveport/Library/Lounge on Macs fixed (shadow lights off in Full mode); Unknown 01-04 removed from the galaxy map
- 2026-12-22 (US date) · Claude · docs/PRODUCT-DIRECTION.md (new), CLAUDE.md (docs map) · Mac app direction, settled decisions and order of work, from the roadmap audit
- 2026-12-23 · Claude (Claude Code) · alien-tv.js, wayfarer-tv-v10/programs.js, lounge.html (cache tags) · Lounge TV: canvas matches the screen (1024x482, no 19% stretch), shows fill the full width, willReadFrequently CPU canvas for clean Safari uploads, cleared frame + transform reset each draw. Branch claude/lounge-tv-fix
- 2026-12-24 · Claude (Claude Code) · holograph.js (new), library.html, manual.js, all pages (manual cache tag) · Library: holographic open book replaces the star map lectern; tap = ceiling graph view (website: manual + star charts; Mac app: the vault). starmap.js kept, no longer loaded. Branch claude/library-holograph
- 2026-12-24 · Claude (Claude Code) · holograph.js, library.html (tag hg2), docs/CHANGELOG.md · Library book purple and slowly turning (his words). Branch claude/library-holograph
- 2026-12-24 · Claude (Claude Code) · life.js, manual.js, all pages (life + manual cache tags) · Deck map lies on its side in landscape windows (bow right, labels level, fitted to the window); portrait unchanged. Branch claude/deck-map-landscape
