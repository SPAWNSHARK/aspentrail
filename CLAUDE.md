# SS Wayfarer — Project Memory (lean index)

READ THIS FIRST, then docs/BACKLOG.md, then ONLY the docs your task needs. The full original notes (every past decision, ~230 KB) are archived verbatim in `docs/HISTORY.md` — search it (`grep -n`), never load it whole. Do not append history here.

## What this is
A personal dashboard built as a 3D walkable spaceship (SS Wayfarer). Walk the atrium, enter rooms; each room is a functional workspace. A-Frame 1.5 (WebXR) + three.js, plain HTML/JS, no build step. Runs in a browser, as an iPhone Home Screen app, and in Google Cardboard. Live site: spawnshark.github.io/aspentrail, deployed from branch `claude/hello-mssbj4`.

## User (essential)
- Graphic designer, neurodivergent, very visual; mobile-first (iPhone Home Screen app + Cardboard). Every change must hold up on a phone.
- Has an Obsidian second brain; writing two genetics books (Sons of Naphtali; Jewish haplogroups). Flipping a house → Holodeck house builder is the real purpose of that room.
- Wants YouTube subscriptions surfaced (blocked: needs an API key) and his vault navigable as a space (blocked: needs his files).
- Reply format: start with 🟠, then `✴ **CLAUDE:**`, `---`, bullets (max 7, no blank lines between, bold key words), close with `---`. Short sentences, ≤50 words unless the task needs more; answer the first part and stop on complex questions. Direct execution over clarifying questions.
- Do NOT add "verified on iPhone / headless only" caveats to normal reports; build it, he flags problems. (Exception: this repo's changelog/known-issues docs record verification honestly.)
- Menus: offer multiple-choice options, never recommend one. He changes his mind on UI often — ask before redesigning anything already approved.
- Never delete files without approval. Push only when told (he has given blanket "push" after each step — still only push finished, tested work).

## Non-negotiable dev rules
1. **Do not modify approved designs** (docs/DESIGN.md: palette, glass UI, menu bar, combat HUD, door look) unless the user asks.
2. **Cache tags:** bump `?v=<tag>` for every changed local script in EVERY HTML page (`sed -i`), keep tags in sync; tell the user to fully close and reopen the Home Screen app.
3. **One system, reuse it:** one door system (door.js), one glass material (glass-ui.css selectors), one crew engine, one avatar, one collision model per page type. No per-room copies; no second player/NPC motor (Character Engine V5 is a deliberate future migration).
4. **Phone budget:** no post-processing, no big single-fan floors/walls, no real shadows, light pool in the atrium, instance repeated geometry, check draw calls/tris after big changes. Avoid new fixed lights.
5. **Interiors:** graphite/gunmetal + pale-blue light, no copper/orange/white walls; exteriors/droids/captain stay copper; Hiveport keeps its own alien look. EXCEPTION (Dec 9, user decision): the Second Brain / Core room follows the Halcyon concept art — dark titanium + amber/bronze hardware, cyan light; the brain WAS a locked hero asset — the user lifted the lock Dec 10 (blue synthetic 'protomolecule' brain, larger, optogenetic-blue vat); the eels were removed Dec 9 at the user's request. EXCEPTION 2 (Dec 9, user): the Library is Caterpillar orange/copper and the Core is black + flashing neon buttons.
6. **No secrets in the repo** (API keys, tokens). Credential-dependent items are `blocked` in the backlog.
7. **Test what you touch:** `node --test tests/*.test.mjs` (32 pass) plus a headless render of affected pages (see docs/ARCHITECTURE.md → Tests). Never claim device verification from headless tests.
8. **New pages** need the standard head (manifest, apple-mobile-web-app-capable, `defaultLightsEnabled:false`, device-orientation UI off) and entries in crew.js PAGE/OFF, life.js PAGE, loadscreen NAMES, door PORTALS as relevant.
9. **Interior passes** (interior-v8, dark-pass) skip `userData.v8Skip/wfPortal`; flag new objects, don't run them on the Hiveport or ship exteriors.
10. After changing a room or door: recapture portal photos (`tools/capture-portals.js`, `WAIT=` long enough) and rebake deck maps if layout changed.
11. Keep the Captain's Manual (manual.js) current when a feature the player touches changes.
12. Git: separate commits for docs vs gameplay; end commit messages with
    `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015swmRVpJVpNi9d6qbqqzTD`.
    Push: `git push -q origin HEAD:claude/hello-mssbj4`.
13. **More than one AI agent edits this repo.** Before editing: `git fetch` and read `git log --all -15` (every branch) so you build on the other agent's work. After each change: append one line to `docs/CHANGELOG-AGENTS.md` (date · agent/tool · files · one-line summary) in the same push.

## Current architecture (1-minute version; detail in docs/ARCHITECTURE.md)
- Split-level ship: upper deck (Bridge bow · Holodeck/Quarters port · Lounge/Media starboard · atrium hall · Library aft) and lower deck (Firefly hangar · Medbay · Xeno · Mess · Armory · Core) joined by two stair flights in the Library-end shaft. Bow = −Z; upper floor y 0, lower y −5.95.
- Pages: `index.html` (atrium.js) is home; rooms are separate pages joined by door.js portals + loading screens; also Flight Mode (minigame.html, three r128), Ship View (hangar.html), Hiveport (station.html), planets (planet.html?world=).
- Shared systems: wayfarer-core.js (ship style: materials, hv9 textures, hall style, wall screens) + room-dress.js (generated room dressing; re-bake with tools/bake-room-dress.py), door.js, mobile.js (controls/collision), avatar.js + player-moves.js, crew.js (+crew/ engine), repairs.js, life.js (economy/goals/ship log/deck map), menubar.js + glass-ui, batch.js (static batching), field-combat.js + health.js, interior-v8.js, loadscreen.js, sound.js, ship-spec.js (stair/door geometry constants).
- Persistence is localStorage through store.js (`WF_STORE`, first script on every page; never call localStorage directly; register new keys there).

## Visual direction (detail in docs/DESIGN.md)
Dark gunmetal interiors with pale-blue/white light; copper exteriors, droids, captain; green hydrogel/biotech Core + brain; blue Holodeck grid; alien Hiveport; one glass UI material (menu bar v3, Control-Center settings, WayfarerOS hub); approved combat HUD (FIRE = selected weapon, arc dial, precision aim, reload, HP ring). Retired looks (amber/walnut, cream/orange, wooden Bridge, emoji UI) are listed there.

## Security & auth decisions (proposed Dec 3 — NOT approved; do not implement; detail in docs/BACKLOG.md → Security & Authentication Roadmap)
- Repo + Pages are PUBLIC: no credentials, tokens, vault notes or confidential research ever in git. Client code may hold only public IDs. Repo/history secret audit (Dec 3): clean.
- Public gameplay stays anonymous; personal workspaces sit behind one Settings sign-in (passkey/Face ID, server-side sessions). Secrets and OAuth refresh tokens live server-side only (Cloudflare Workers vs Supabase = open user decision; custom domain needed for cookies + stable passkey RP ID).
- **Budget: $0 until the user says otherwise.** Never propose or start anything that costs money (domain, paid tiers, paid APIs); mark it `blocked: funds`. Free-tier-only plan is in the backlog (§9).
- All persistence goes through one registry module (`WF_STORE`, part of Wayfarer Core): scopes device / progress / session / private; local-first, offline-safe sync of progress keys only.

## Docs map
- `docs/PRODUCT-DIRECTION.md` — where the project is going (offline Mac app over the user's vault), settled decisions, order of work
- `docs/BACKLOG.md` — authoritative open work, P0–P3, status/dependencies/acceptance
- `docs/ARCHITECTURE.md` — layout, scripts, collision, NPCs, storage, deployment, tests
- `docs/DESIGN.md` — style authority, glass UI, HUD, references, rejected directions
- `docs/KNOWN_ISSUES.md` — open bugs, device-unverified items, pitfalls, failed approaches
- `docs/CHANGELOG.md` — condensed chronological history with verification tags
- `docs/CHANGELOG-AGENTS.md` — one line per change, per agent (rule 13)
- `docs/DESKTOP-APP.md` — Tauri desktop app (macOS .dmg): baseline commit, build steps, CI, opening the unsigned app
- `docs/HISTORY.md` — verbatim archive of the former CLAUDE.md (do not edit)
- `reference/` — art direction images and vendored packs' READMEs; `tools/` — portal/map/icon scripts

## Current priorities (details/acceptance in the backlog)
P0 stability & performance: clipping audit, capsule collision, FPS/draw-call diagnostics overlay, iPhone benchmark, optimisation, device verification backlog, viewport/Cardboard. P1 ship completion: shared "Wayfarer Core" module, atrium-theme rollout to all rooms, Library overlook + stairs, Core/stairwell/door audit, Xeno plants/hydroponics, Armory/Mess/hangar detail, deck-map rebuild, room preloading, NPC navigation/schedules, consolidated interactions. P2 gameplay: Hiveport redesign + crowd, space traffic/shields/defeat, Bridge combat, planet weather/day-night/stories, viewmodels + IK + Character Engine V5, audio/grime. P3 workspaces: Holodeck house builder, YouTube Media Nexus (blocked: API key), Obsidian notes (blocked: user files), Smart Halcyon (PARKED until the user reopens it). Perf targets (provisional): 60 FPS, 16.7 ms, <150 draw calls, <1 s preloaded transitions.

## Session procedures
**Start:** run `git config core.hooksPath .githooks` (secret-scan pre-commit, once per clone) → read this file → docs/BACKLOG.md → only the relevant docs (DESIGN for visuals, ARCHITECTURE for systems, KNOWN_ISSUES before touching lighting/doors/stairs/viewport) → inspect the source files you will change → `git status` / `git log -5`. State the plan in a sentence.
**During:** one coherent task at a time; reuse existing systems; preserve approved designs; test affected pages; headless ≠ device — never claim device verification; ask only for genuine forks (offer options, no recommendation).
**End:** update the backlog item (move finished work to the changelog); append a dated entry at the bottom of the newest date section in docs/CHANGELOG.md (what changed, files + cache tags, headless vs device verification); update ARCHITECTURE/DESIGN only if specs changed; record new bugs/limits in KNOWN_ISSUES; report modified files + test results; commit (docs separately from code) and push only when authorised. Keep THIS file under 150 lines and free of history.
