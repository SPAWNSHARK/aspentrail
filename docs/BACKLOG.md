# SS Wayfarer — Backlog (single source of truth)

Status tags: `planned` · `in-progress` · `blocked` · `device` (needs the user's iPhone to confirm; headless cannot prove it). Priority order = P0 → P3. Move finished items to docs/CHANGELOG.md (do not leave `[x]` here).
Reconciled Dec 3 2026 from CLAUDE.md (archived in docs/HISTORY.md) + reference/full-backlog-dec1.md. Items the old notes still listed as open but that later entries completed were DROPPED (see "Closed since listed" at the bottom).

Perf targets (provisional, set by user Dec 3): 60 FPS, 16.7 ms frame, <150 draw calls per scene, <1 s room transitions once preloaded. Current known numbers: atrium 223 draw calls / 41k tris (Nov 27 headless), Core 111 / 165k, stairs 41–62 draw calls with the 6/10 light pool. No iPhone measurement exists.

## P0 — Stability & performance
- [ ] **Clipping audit** `planned` — walk every room/stairs/door for avatar, camera and prop clipping; known: railing clipping, door clipping, sign clipping, door-recess/frame glitches on some pages, floor seams in the Firefly hangar. Files: atrium.js, door.js, kitroom.js, mobile.js. Done when: a scripted walk of every room reports 0 camera-inside-mesh frames and the user's circled spots are clean.
- [ ] **Capsule collision** `planned` — mobile.js collision is a circle (r 0.28) vs XZ boxes at body height; atrium uses downward floor ray + horizontal body rays (bodyBlocked). Replace with one shared capsule (height-aware, step-up, slide) used by every page. Depends on: clipping audit. Don't run beside Character Engine V5's motor.
- [ ] **First measurements** `device` — overlay shipped (Dec 3). Headless counts already show the Lounge at ~436 draw calls / 64k tris / 15 lights (target <150): audit it first (instancing/merging, light count). Then collect iPhone numbers per room.
- [ ] **iPhone Safari + Home Screen benchmark** `device` — run the overlay (Settings → Display → Diagnostics, tap it to copy a JSON report) in both modes on the atrium, Bridge, Library, Core, Hiveport, planet, Flight Mode; record in KNOWN_ISSUES. Depends on: diagnostics overlay.
- [ ] **Optimisation pass** `planned` — instancing/merging, texture sizes + compression, LOD, shadow-free light pools (atrium has one; extend), geometry pooling. Depends on benchmark numbers. Performance Saver/Full toggle already exists ('wf-perf').
- [ ] **Device verification backlog** `device` — never confirmed on iPhone: door emblems (brain over Library, ship over Bridge), ammo dispensers by the Bridge door, settings slider drag + mono icons, Bridge-end glow match, menu bar in Home Screen app (dim/ghost bar hypothesis; backdrop-filter removed once Nov 27, re-added Nov 29 — Glass Lite is the fallback), standalone black band (`fitH()` v3), Firefly boarding/avatar feet, 3rd-person lag with the decimated armory player GLB, intro film autoplay/sound, whether a Home Screen relaunch reloads the page (intro repeat), weapon HUD v4 layout, map close restoring the bar.
- [ ] **Mobile viewport / Cardboard** `in-progress` — breakpoint audit done Dec 3 (phone/tablet/desktop, portrait/landscape; landscape map grid added). Still: Cardboard-specific work (stereo UI, reticle gaze input, `scene.enterVR()` exists in Settings but iOS Safari has no WebXR), Home-Screen vs Safari differences. Acceptance: every panel reachable in Cardboard split view.

## P1 — Architecture & ship completion
- [ ] **Shared "Wayfarer Core" module** `planned` — extract atrium.js `buildHallStyle` (hv9 plating, floor tiles, recessed lights, techno pillars, WallGlow, wall screens, guardrail) and WF_KIT merge/skin helpers into one shared module; atrium.js is ~huge and rooms duplicate palette code (interior-v8.js, dark-pass.js, roompack theme pass, kitroom). Do this BEFORE the theme rollout.
- [ ] **Atrium-theme rollout to every room** `in-progress` — done: atrium hall; interior-v8 plating on all interior pages; Medbay/Quarters (roompack theme pass); Xeno walls; Mess/Armory (dark-pass.js + ceiling panels); Firefly hangar (floor Lambert fix, cabin exposure); Core palette; stairwell. Remaining per room: ribs/pillars/WallGlow/recessed lights/animated wall screens (Bridge, Lounge, Media, Holodeck, Library, Core gallery, Quarters, Medbay, Xeno, Mess, Armory, hangar), ammo consoles' grey. Rule: no white/orange/copper in interiors. Hiveport keeps its own alien palette (see Hiveport item).
- [ ] **Library overlook platform + stairs** `planned` — raised viewing platform with stairs cutting into the guardrail at the Library end (user sketch IMG_7774). Touches: WALK mesh names, wallBlocked/bodyBlocked, HallRail cut-out, deck map (life.js walkGrid, deck-upper.jpg rebake), crew graph. Acceptance: walkable up and down at 15 fps step, rail has no gap hazard, map route works.
- [ ] **Core / stairwell / door audit** `planned` — Core front entrance polish, gallery polish, Core underside, green pilaster detail, stair-foot cylinder, black Library-stairs door preview, audit every door preview, recapture portal photos after any room change (`tools/capture-portals.js`, `WAIT=` for slow pages), more door entrance animations. Verify stair-shaft nacelles in a render.
- [ ] **Xenobiology** `planned` — more plants, hydroponics + pods, space windows, Martian-lab gear. xenolab.js is wired; flytrap bite exists (health.js).
- [ ] **Armory / Mess / Firefly hangar details** `in-progress` — Mess detail done Dec 3; remaining: Armory glass loadout icons + shell, Firefly hangar floor seams (black gaps, unfixed), `engine.html` is stale/unlinked (delete only with approval).
- [ ] **Rebuild deck maps** `planned` — rerun `tools/render-room-top.js` + `tools/assemble-deck.py` after theme/room changes (maps/deck-upper.jpg, deck-lower.jpg, maps/deck.json, deck-lower.json); medbay pack-local footprint approximate; garden bed footprint missing; Captain's Quarters has an XF now.
- [ ] **Room preloading** `planned` — preload the next room's GLBs/textures on approach so door transitions hit <1 s; today only atrium preloads its 5 GLBs; portal photos background-load at 9–18 s. Depends on diagnostics.
- [ ] **NPC navigation** `planned` — reservations (seats/consoles/beds), daily schedules, lower-deck crew beyond inspection rounds, more droid activity (droids still patrol upper walkways; inspections visit lower rooms), Medbay/Quarters crew jobs, aliens beyond the Hiveport. Files: crew.js, crew/crew-engine.mjs (vendored; patched by hand), crew/social-*.mjs.
- [ ] **Consolidated interactions** `planned` — one tap/proximity model for panels, jobs, consoles, dispensers (today each page has its own). Do NOT redesign the approved HUD/weapon controls (docs/DESIGN.md).
- [ ] **More props, interactive objects, live planet views through windows** `planned`.
- [ ] **Lighting** `planned` — floor glare (xeno/mess floors blow out), ambient shadows (none by design for phone cost), loading screens for any room lacking art, light-speed jumps still "too frequent" per user (grace 70–130 s exists).

## P2 — Gameplay & immersion
- [ ] **Hiveport redesign + crowd** `planned` — "feel like a damn club": much denser crowd, K'Vetar lore (no SPECLORE entry; caste variants on Vespera), richer zones. Own alien palette, no gunmetal pass.
- [ ] **Space** `planned` — traffic + ship types, shields designed properly, defeat → warp out and hide behind a planet, Bridge combat run from the chair (tactical sphere, LCARS panels; bridge-combat-concept.jpg), Orinth gas-giant skimming, raider boss waves, Wayfarer exterior jaw in Flight Mode.
- [ ] **Planets** `planned` — planet.html life.js PAGE entry, landing music/ambience, per-world collectibles beyond the shard, weather, day/night, taming pets (wildlife treat-taming exists), per-world stories. 11 worlds landable now.
- [ ] **Player** `planned` — first-person weapon viewmodel, two-hand IK, crouch/jump/interact animations (Run/Stair clips wired), real weapon damage model outside planets/Armory, Quarters wardrobe suits hanging physically, **Character Engine V5** (reference/character-engine-v5/: replaces player + NPC motors; requires a deliberate migration of mobile.js, atrium walking and crew movement — never run two motors).
- [ ] **Materials / grime / audio** `planned` — more dirt-realism decals, footsteps per surface, positional audio, persistent ship systems state.
- [ ] **Story missions** `planned` (batch 10 of Ship Life).

## P3 — Workspaces & integrations
- [ ] **Holodeck house builder** `planned` — 3D interactive house planner filling the Holodeck (Star Trek holodeck × Sims × Home Depot), saved placements ('Furniture placements are NOT saved'), existing 2D blueprint planner is the fallback. User is flipping a house — real purpose.
- [ ] **YouTube Media Nexus + Lounge TV** `blocked` — needs a YouTube Data API key from the user (restrict to the Pages domain). NEVER commit a key to the repo.
- [ ] **Real Obsidian notes in the Library / vault as walkable space** `blocked` — user must supply the markdown files; scrolls hold placeholder text.
- [ ] **Smart Halcyon** `parked` — do NOT build an LLM/proxy/key flow until the user reopens it ("massive architectural issues first"). ai.js stays offline rules. Options discussed, none chosen: serverless proxy, user-pasted key, bigger offline KB, proxy + offline fallback.

## Housekeeping
- [ ] Merge origin branch `claude/dreamy-volta-xd3c2j` if still relevant (no decision recorded).
- [ ] Keep Captain's Manual (manual.js) current with every feature.
- [ ] Remaining emoji: none known in UI (crew ✕, manual, wp-console, map ROOMS table all cleaned).

## Closed since listed (do not re-open without cause)
Lower-deck room pages (Step 3), Unified Core/Library on mezzanine (superseded by core.html + library.html), Step 4 jaw/Firefly launch (launch-cine.js), lower deck on the map + crew graph + droids/cats in lower rooms, repairs in new rooms, Library tank see-through (real Core view), Below Deck level, ship blueprint map, performance Saver toggle, Firefly cabin pale fix, stairwell ceiling, Core filament palette, alien cast + 11 landable worlds, pass-out → Medbay wake, on-foot combat basics, UI-inspo set (weapon dial, OS hub, ammo panel, legend, chair console), Mess Hall design.
