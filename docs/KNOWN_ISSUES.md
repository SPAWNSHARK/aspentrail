# SS Wayfarer — Known Issues, Pitfalls & Failed Approaches

Add new entries at the top of the relevant section. Mark each `open` / `device-unverified` / `fixed (keep as pitfall)`. Headless = Playwright + swiftshader, which is NOT representative of iPhone frame rate or Safari quirks.

## Open / unverified on device
- Deck map landscape view (Dec 24): checked headless only (1420x860, 844x390, both decks, engineering, rotate while open); pinch on a real touch screen not tried.
- Dec 24 Library vault graph (holograph.js): headless only. Watch on iPhone: frame rate while the graph settles (O(n²) layout, 220 nodes max on phones), label overlap, tap-to-pick accuracy, and that drags spin the graph without turning the view. The old star map (starmap.js) is no longer in the Library.
- **Lounge TV on iPhone** (Dec 23, device-unverified): the user saw a tiny garbled copy of the show with black areas. Headless Chromium draws it cleanly, so the fix (CPU canvas via willReadFrequently, screen-matched 1024x482 canvas, cleared frame) needs a check in iPhone Safari and the Mac app.
- **Dec 5 laser / kiosk / dispensers** (device-unverified): laser alignment, hold-fire on iOS, kiosk tap. In third person the beam is mostly hidden behind the Captain; the dot shows. Atrium deck map and portal photos not recaptured since the kiosk.
- **Captain's Manual stale route** (open): the Atrium section says you can walk past either side of the Library door; headless raycast at body height finds a wall there.
- **Atrium rail z-fighting** (open): a thin strip along the far guardrail edge speckles (coplanar surfaces) in the view across the opening; batching changes which surface wins.
- **Stray file in repo root** (open): a tracked file named like a script fragment (`f-log button')]...textContent)));#`); not deleted, needs user approval.
- **Home Screen app menu bar ghosted/dim** (open): looked right in Safari, dim in standalone over WebGL. backdrop-filter was removed Nov 27, then glass material re-added Nov 29. Fallback: Settings → Glass effects = Lite; consider making standalone default to Lite. Repro: add to Home Screen, open atrium.
- **Standalone black band** (open: user's Dec 5 iPhone screenshots still show it; earlier fix Dec 3, ?v=20261203sb1): causes found headless: A-Frame's `html.a-fullscreen .a-canvas{height:100%!important}` outranked the menubar.js canvas rule (844 px buffer squeezed into 800 px); Flight Mode and Ship View sized to innerHeight. `--wf-h` now lives in glass-ui.js (`WF_VH()`); full-screen three.js canvases must use it.
- **Intro/launch behaviour on relaunch** (open): whether iOS resumes vs reloads a backgrounded Home Screen app decides if the intro repeats; fresh = no 'wf-opened' or no same-origin referrer.
- **No iPhone frame-rate numbers exist** (open): Library renders <5 fps in swiftshader; atrium/Core/stairs were only counted by draw calls. See BACKLOG P0.
- **Firefly hangar floor seams** (open): black gaps between floor meshes; a subfloor plane was tried and REMOVED (it covered the kit floor).
- **Lower-deck floor near the stair foot reads near-black in some swiftshader renders** (cause unknown; light-neutralise + flrM fixes cured live renders).
- **Xeno/Mess floors blow out** pale mint/grey under hangar-style light levels (fixed per room with Lambert/low env; the trap recurs for any new floor).
- **Unverified features:** step 11 player moves (weapon view placement, carbine grip, crouch/jump buttons and eye height, interact clips; headless only), Bridge chair sit/stand alignment with the new player rig (`SEAT_ADJ [0.2, 0.5]` judged from a screenshot), V11 reach/crouch on the new rig, armory practice, stair nacelles (never seen in a render), Medbay recovery/pass-out flow on device, door emblems, Mess detail window.
- **Deck map** is static top-down renders plus baked footprints: rebake after any room change (order: bake-footprints.py, render-room-top.js with `WAIT=27`, assemble-deck.py; then bump the `?v=` on the map files in life.js).

- Capsule collision (Dec 3) is headless-only: walking feel, tight gaps and first-load collision need the phone.
- Clip audit leftovers: one eye-close cell beside the atrium bow ammo console; Core door leaves just beyond the doorway trigger. Hiveport raycast audit not completed (walkable area measured identical to before).

## Recurring pitfalls (fixed once, will recur)
- **Texture slots (Mac/iPhone = 16 per surface; headless Chromium here = 32):** headless renders CANNOT show this failure. Never set `castShadow = true` on room lights; count sampler uniforms per program instead of trusting a screenshot.
- **Safari/Home Screen caching:** forgetting to bump `?v=` tags on ALL pages ships stale builds (atrium.js was on 3 different tags). Users must fully close/reopen the Home Screen app.
- **Floors/walls look pale or pink:** warm hex lights tint reflective floors; point lights with `castShadow` overflow 32 texture units and walls render BLACK (pool lights must be forced `castShadow=false`); hangar-style light stacks overexpose any standard material even at near-black colour (use MeshLambert + low env, scale lights while aboard).
- **THREE HSL/lum are linear:** sRGB 0x79 ≈ 0.19, so "lit colour" thresholds (>0.3) never match; use ~0.08.
- **Z-fighting / thin-surface bugs:** kit landings +1.2 cm, skylight pane y 3.40, apron ceiling clipped with polygonOffset, camera near 0.12; big single-fan floors leave holes; stale doubled geometry (kit Roof_shoulder + new ceiling) shows grid bars.
- **Door black bars:** door.js recess/`shallow` slabs must stay inside the ±1.1 × 2.9 frame; wall lintels follow the frame's rounded corners; trim lines (sill/cove) must be segmented around door gaps. Recapture portal photos with `WAIT=` long enough or you record the pre-restyle room.
- **Stair work:** root cause of "stairs still wrong" Nov 27–28 was `railRadii()` running after the rails were deleted, so the tunnel never built; later the kit Aft_Transition GLBs carried full-width walkable slabs. Always read `WF_SPEC` and the log line 'stair tunnel …' / run the ray audit; don't re-add kit stair GLBs.
- **Storage collisions:** 'wf-glass' once held both the Lite/Full setting and the planet shard count (shards now 'wf-glass-count'). New keys must go in tests/storage-keys.test.mjs.
- **A-Frame lifecycle:** never name a component method `play`/`pause`; a stray `}` in menubar.js dress() silently broke every later pass (errors now log once as MBERR).
- **Tap handlers in loops:** closures over a shared `var` hit the last item (planet wildlife) — use an IIFE/`let`.
- **iOS audio:** silent switch mutes Web Audio until an `<audio>` plays; unlock on touchend/click, not pointerdown; autoplay video needs muted fallback.
- **Cache of selector rules:** `body:has(#wf-log.bp) #wf-btns{display:none!important}` — close() must remove the `bp` class or the menu bar stays hidden.
- **Look/pose:** per-frame set of `rotation` on the camera fights look-controls; move `#player` or drive yawObject/pitchObject. `scanBase` must be set when the floor is raised (Firefly cabin) or collision misses.
- **Interior passes:** interior-v8 and dark-pass skip `userData.v8Skip/wfPortal/keepLook`; flag new objects (crew, cats, avatar, emblems, signage) or they get recoloured. Do not run them on the Hiveport or on ship exteriors.
- **Headless harness:** spare-camera screenshots need `toDataURL` in the same evaluate; page screenshots may lag; Bash cwd resets between calls; long node runs need `nohup … &`.

## Failed / abandoned approaches (don't retry blindly)
- Baked AI textures on kit ship GLBs (scrambled) → shader plating (shipskin.js, launch-cine platingShader).
- Wall trimTex "bevelled drawer" plating (user disliked) · cream hall scheme · orange accents · stained-glass stair windows · thruster-panel windows (looked fake) → one space pane.
- backdrop-filter on the bar in standalone (ghosting) · position:fixed 100% alone for the black band.
- Orbital-kit station wheel · Ember Room club (kept unlinked) · kit Planet_Selector GLB · Twin_Curved_Stairs GLB.
- Adding a real PMREM env to wayfarer_mobile.glb on r128 (renders black).
- A hall-wide subfloor plane in the Firefly hangar.
- Per-room copies of the glass material (use selector lists in glass-ui.css).

## Known scope gaps (by design, not bugs)
Weapons have damage only on planets, in the Armory holo range and vs skirmish raiders; Run/Stair/Crouch/Jump/interact clips wired; Library scrolls hold placeholder text; Media Nexus channels are placeholders (no API key); Halcyon is offline rules (smart AI parked); engine.html and corridor-old.html are stale.

## Noted Dec 4 (step 9)
- wayfarer-core.js (moved from atrium.js): `vm` in the hall style detail pass is an accidental global; `glowM` in atrium.js is another.

## Noted Dec 4 (step 10)
- Spawn-view draw calls were already above 150 before the room dressing in Lounge (270), Media (196), Core (172) and one Xeno view (198); dressing adds about 5–20.

- Hiveport gambling den: the dice row wraps its last die to a second line at 390 px wide (seen headless, Dec 4).
- **Atrium/hall draw calls 459–525 on device** (open): seen in the Dec 7 iPhone recording, not reproducible headless (109–160 once batching settles). Need the device readings again after this build, noting the room and how long after load.
- Halcyon archive lane (Library): ~50 extra draw calls (robot/hatches/capsule/codex unmerged); not device-verified; the lower terminal and reader sit on the Core floor under the glass and have only been checked by headless state runs, not visually.
- Library archive lane (Dec 9): moved onto the solid deck ring, so the transport tube's lower terminal/reader (Library y -9.4) are hidden under the deck and never shown in core.html; only the upper terminal + capsule are visible.
- **Roaming archive robot (Dec 9):** The robot drives through free floor only; no collision with the player. Core wall screens are dimmed but still read blue-teal (screen textures), not pure black. Library still ~180 draw calls (target 150). Headless only.
- **Media Nexus offline mode (Dec 23):** every page loads A-Frame from aframe.io and the service worker only caches same-origin files, so with no connection at all a room only opens if the browser still holds A-Frame in its own cache. Vendoring A-Frame (or caching it in sw.js) is needed before the ship is fully offline (roadmap PR-07/PR-08). Country mode's flights and weather have no saved copy offline (only global feeds are saved). Headless only.
