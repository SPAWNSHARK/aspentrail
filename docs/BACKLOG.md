# SS Wayfarer — Backlog (single source of truth)

Status tags: `planned` · `in-progress` · `blocked` · `device` (needs the user's iPhone to confirm; headless cannot prove it). Priority order = P0 → P3. Move finished items to docs/CHANGELOG.md (do not leave `[x]` here).
Reconciled Dec 3 2026 from CLAUDE.md (archived in docs/HISTORY.md) + reference/full-backlog-dec1.md. Items the old notes still listed as open but that later entries completed were DROPPED (see "Closed since listed" at the bottom).

Perf targets (provisional, set by user Dec 3): 60 FPS, 16.7 ms frame, <150 draw calls per scene, <1 s room transitions once preloaded. Current known numbers: atrium 223 draw calls / 41k tris (Nov 27 headless), Core 111 / 165k, stairs 41–62 draw calls with the 6/10 light pool. No iPhone measurement exists.

## P0 — Stability & performance
- [ ] **Clipping audit** `in-progress` — Dec 3 (step 7): scripted walk `tools/clip-audit.py` added; Bridge door frame, atrium walls/rails/pillars, Armory windows, Xeno fronds, Engine ring, Firefly hull and Core pillars fixed (headless). Remaining: raycast audit of the Hiveport (too slow headless), Firefly hangar floor seams, the user's circled spots on device, leftovers in KNOWN_ISSUES. Done when: those are clean.
- [x] **Capsule collision** `done` — Dec 3 (step 7): `WF_CAPSULE` (mobile.js) used by wayfarer-mobile and atrium.js; height-aware band 0.45–1.75 m, slides, steps over low things. Device feel unverified.
- [ ] **Measurements** `in-progress` — device (Dec 3, Saver): Quarters 21 calls/4.8k tris, atrium 93/32k (one 0.1 FPS hitch at load), Lounge 436/58.8k → fixed to ~164 (stars). Still needed on device: Library, Core, Hiveport, Bridge, Holodeck, Media, planets. Headless draw-call counts match device, so use headless for optimisation and device for FPS. Headless scan (see changelog): Hiveport fixed Dec 3 (phone sweep max 87 calls / 485k tris) and atrium down the hall fixed Dec 3 (145 calls); both need device readings. Library fixed Dec 3 (spawn 120, sweep max 147 headless; needs a device reading). Firefly fixed Dec 3 (spawn 192→78, sweep max 117 headless; needs a device reading). Bridge fixed Dec 3 (spawn 185→58–90 depending on crew, sweep max 82 headless; triangles up from 96k to ~157k; needs a device reading). Next: Core 206k tris. Counts are view-dependent.
  - Dec 7 device recording (iPhone, Saver · glass lite, 428×879 @1): atrium + hall walk 77–525 draw calls, 52k–204k tris, FPS ~58–60 (frame 16–17 ms, p95 26–28, spikes 23–32 ms); the 459–525 calls are over the <150 target. Holodeck 102–223 calls, 98–118k tris, ~16–18 ms frames, one 538 ms frame at entry. Room labels not recorded; Library, Core, Bridge, Media, Hiveport and planets still unmeasured.
- [ ] **iPhone Safari + Home Screen benchmark** `device` — run the overlay (Settings → Display → Diagnostics, tap it to copy a JSON report) in both modes on the atrium, Bridge, Library, Core, Hiveport, planet, Flight Mode; record in KNOWN_ISSUES. Depends on: diagnostics overlay.
- [ ] **Optimisation pass** `planned` — instancing/merging, texture sizes + compression, LOD, shadow-free light pools (atrium has one; extend), geometry pooling. Depends on benchmark numbers. Performance Saver/Full toggle already exists ('wf-perf').
- [ ] **Device verification backlog** `device` — never confirmed on iPhone: door emblems (brain over Library, ship over Bridge), ammo dispensers by the Bridge door, settings slider drag + mono icons, Bridge-end glow match, menu bar in Home Screen app (dim/ghost bar hypothesis; backdrop-filter removed once Nov 27, re-added Nov 29 — Glass Lite is the fallback), standalone black band (fixed headless Dec 3, `?v=20261203sb1`), Firefly boarding/avatar feet, 3rd-person lag with the decimated armory player GLB, intro film autoplay/sound, whether a Home Screen relaunch reloads the page (intro repeat), weapon HUD v4 layout, map close restoring the bar.
- [ ] **Mobile viewport / Cardboard** `in-progress` — breakpoint audit done Dec 3 (phone/tablet/desktop, portrait/landscape; landscape map grid added). Still: Cardboard-specific work (stereo UI, reticle gaze input, `scene.enterVR()` exists in Settings but iOS Safari has no WebXR), Home-Screen vs Safari differences. Acceptance: every panel reachable in Cardboard split view.

## P1 — Architecture & ship completion
- [x] **Shared "Wayfarer Core" module** `done` Dec 4 — new wayfarer-core.js (`WF_CORE`, `WF_KIT`): materials, env map, kit merge, hv9 textures, hall style (plating, floor, recessed lights, techno pillars, WallGlow, emblems, guardrail) and wall screens moved verbatim out of atrium.js. Room palette code (interior-v8.js, dark-pass.js, roompack, kitroom) is unchanged; it belongs to the theme rollout. store.js stays separate. Headless before/after only; not confirmed on iPhone.
- [x] **Atrium-theme rollout to every room** `done` Dec 4 — earlier: atrium hall, interior-v8 plating, Medbay/Quarters, Xeno, Mess/Armory, hangar, Core palette, stairwell. Dec 4: room-dress.js adds pillars, wall glow, recessed lights and live screens where a room has a clean wall, and the ammo consoles are graphite. Left out where walls or ceiling are already occupied: screens in Bridge, Core and Library; pillars in Library (Core has one); recessed lights in Core and Firefly hangar. Rule stays: no white/orange/copper in interiors; Hiveport keeps its alien palette. Headless only; not confirmed on iPhone.
- [ ] **Library overlook platform + stairs** `planned` — raised viewing platform with stairs cutting into the guardrail at the Library end (user sketch IMG_7774). Touches: WALK mesh names, wallBlocked/bodyBlocked, HallRail cut-out, deck map (life.js walkGrid, deck-upper.jpg rebake), crew graph. Acceptance: walkable up and down at 15 fps step, rail has no gap hazard, map route works.
- [ ] **Core / stairwell / door audit** `planned` — Core front entrance polish, gallery polish, Core underside, green pilaster detail, stair-foot cylinder, black Library-stairs door preview, audit every door preview, recapture portal photos after any room change (`tools/capture-portals.js`, `WAIT=` for slow pages), more door entrance animations. Verify stair-shaft nacelles in a render.
- [ ] **Xenobiology** `planned` — more plants, hydroponics + pods, space windows, Martian-lab gear. xenolab.js is wired; flytrap bite exists (health.js).
- [ ] **Armory / Mess / Firefly hangar details** `in-progress` — Mess detail done Dec 3; remaining: Armory glass loadout icons + shell, Firefly hangar floor seams (black gaps, unfixed), `engine.html` is stale/unlinked (delete only with approval).
- [x] **Rebuild deck maps** `done` — Dec 3 (step 8): both deck images and footprints rebaked (`tools/bake-footprints.py`, `tools/render-room-top.js`, `tools/assemble-deck.py`), garden bed and Quarters footprints added. Rebake again after layout changes.
- [ ] **Room preloading** `planned` — preload the next room's GLBs/textures on approach so door transitions hit <1 s; today only atrium preloads its 5 GLBs; portal photos background-load at 9–18 s. Depends on diagnostics.
- [ ] **NPC navigation** `planned` — reservations (seats/consoles/beds), daily schedules, lower-deck crew beyond inspection rounds, more droid activity (droids still patrol upper walkways; inspections visit lower rooms), Medbay/Quarters crew jobs, aliens beyond the Hiveport. Files: crew.js, crew/crew-engine.mjs (vendored; patched by hand), crew/social-*.mjs.
- [ ] **Consolidated interactions** `planned` — one tap/proximity model for panels, jobs, consoles, dispensers (today each page has its own). Do NOT redesign the approved HUD/weapon controls (docs/DESIGN.md).
- [ ] **More props, interactive objects, live planet views through windows** `planned`.
- [ ] **Lighting** `planned` — floor glare (xeno/mess floors blow out), ambient shadows (none by design for phone cost), loading screens for any room lacking art, light-speed jumps still "too frequent" per user (grace 70–130 s exists).

## P2 — Gameplay & immersion
- [x] **Agenda button** `done Dec 5` — log, time and cash taps merged into one bottom-centre menu; gun-name pop-up moved above it. Needs the user's iPhone check.
- [x] **Weapon switching + more guns** `done Dec 5` — swipe across FIRE, dial retired, five guns. Needs the user's iPhone check (swipe feel, new gun looks and sounds). Weapon damage balance still open.
- [x] **Dispensers, laser sights, hold-fire, Settings order, manual sign** `done Dec 5` — HOW TO PLAY sign beside the Library door replaces the hallway Engineering console; dispensers refill every gun, screen text uncovered, Bridge-end/Core/Xeno ones moved out of walls and plants; red laser to the crosshair; hold FIRE; 500-cell reserve refilled on each launch; Settings in four divided sections; later same day fire rate more than doubled and reload cut to 0.6 s; magazines enlarged and walk speed raised to 3.8 m/s; first-person arms rebuilt. Needs the user's iPhone check.
- [x] **Hiveport interior UI** `done Dec 4` — user narrowed the Hiveport request to UI: station panel skin, doorway signs, airlock directory, zone banner, new shop / bounty / contract signs. Needs the user's iPhone check.
- [ ] **Hiveport redesign + crowd** `planned` — "feel like a damn club": much denser crowd, K'Vetar lore (no SPECLORE entry; caste variants on Vespera), richer zones. Own alien palette, no gunmetal pass.
- [ ] **Space** `planned` — traffic + ship types, shields designed properly, defeat → warp out and hide behind a planet, Bridge combat run from the chair (tactical sphere, LCARS panels; bridge-combat-concept.jpg), Orinth gas-giant skimming, raider boss waves, Wayfarer exterior jaw in Flight Mode.
- [ ] **Planets** `planned` — planet.html life.js PAGE entry, landing music/ambience, per-world collectibles beyond the shard, weather, day/night, taming pets (wildlife treat-taming exists), per-world stories. 11 worlds landable now.
- [x] **Player moves** `done Dec 4 (step 11)` — first-person weapon view, two-hand carbine grip, crouch and jump (buttons, C / Space), interact clips (player-moves.js). Needs the user's iPhone check.
- [ ] **Player (remaining)** `planned` — real weapon damage model outside planets/Armory, Quarters wardrobe suits hanging physically, **Character Engine V5** (reference/character-engine-v5/: replaces player + NPC motors; requires a deliberate migration of mobile.js, atrium walking and crew movement — never run two motors).
- [ ] **Materials / grime / audio** `planned` — more dirt-realism decals, footsteps per surface, positional audio, persistent ship systems state.
- [ ] **Story missions** `planned` (batch 10 of Ship Life).

- [ ] **Halcyon Biohybrid Upgrade (Library + Second Brain + Core Abyss)** `in-progress` — Phase 1 audit/manifest done Dec 9: see docs/HALCYON_BIOHYBRID_MANIFEST.md. Next: Phase 2 (architecture, interdeck visibility, Core Abyss, batching pass). Decisions: palette = blend (green tissue + bronze/amber hardware); merge rooms if budget allows else fake; core.html may be retired (needs one more confirmation + reference cleanup). Acceptance: per-phase draw-call/tri gate; no new doors/decks.

## P3 — Workspaces & integrations
- [ ] **Holodeck house builder** `in-progress` — Dec 7: 2D planner now saves, rotates, deletes on touch; still to do: real room dimensions for the user's house, 3D view, walls and doors. — 3D interactive house planner filling the Holodeck (Star Trek holodeck × Sims × Home Depot), saved placements ('Furniture placements are NOT saved'), existing 2D blueprint planner is the fallback. User is flipping a house — real purpose.
- [ ] **YouTube Media Nexus + Lounge TV** `blocked` — needs a YouTube Data API key from the user (restrict to the Pages domain). NEVER commit a key to the repo.
- [ ] **Real Obsidian notes in the Library / vault as walkable space** `blocked` — user must supply the markdown files; scrolls hold placeholder text.
- [ ] **Smart Halcyon** `parked` — do NOT build an LLM/proxy/key flow until the user reopens it ("massive architectural issues first"). ai.js stays offline rules. Options discussed, none chosen: serverless proxy, user-pasted key, bigger offline KB, proxy + offline fallback.

## Housekeeping
- [ ] Merge origin branch `claude/dreamy-volta-xd3c2j` if still relevant (no decision recorded).
- [ ] Keep Captain's Manual (manual.js) current with every feature.
- [ ] Remaining emoji: none known in UI (crew ✕, manual, wp-console, map ROOMS table all cleaned).

## Closed since listed (do not re-open without cause)
Lower-deck room pages (Step 3), Unified Core/Library on mezzanine (superseded by core.html + library.html), Step 4 jaw/Firefly launch (launch-cine.js), lower deck on the map + crew graph + droids/cats in lower rooms, repairs in new rooms, Library tank see-through (real Core view), Below Deck level, ship blueprint map, performance Saver toggle, Firefly cabin pale fix, stairwell ceiling, Core filament palette, alien cast + 11 landable worlds, pass-out → Medbay wake, on-foot combat basics, UI-inspo set (weapon dial, OS hub, ammo panel, legend, chair console), Mess Hall design.

---

# Security & Authentication Roadmap (ARCHITECTURE REVIEW — NOT APPROVED, DO NOT IMPLEMENT)

> **BUDGET CONSTRAINT (user, Dec 3): $0 until further notice.** Anything that costs money is `blocked: funds` and waits for the user's next income. Plan = free tiers only, no custom domain, no paid plans, no paid AI API. Free-only path below is the default; the paid items are listed so nothing is lost.

Status: `planned — awaiting user approval of this architecture`. Nothing below may be built until the user approves it. Added Dec 3 2026.
Hard constraints: GitHub Pages stays the host; public gameplay never requires sign-in; approved UI/gameplay unchanged (a sign-in affordance goes in Settings only); no duplicate systems (one storage module, one auth module, one backend); no mobile perf regression; **no credentials or confidential research in this public repo** (repo spawnshark/aspentrail is PUBLIC — everything committed, including these docs, is world-readable).

## 0. Audit results (Dec 3, headless review)
- Working tree: no API keys, tokens, private keys, bearer/JWT strings or credential files (regex scan for Google/OpenAI/GitHub/Slack/AWS key shapes, `client_secret`, `refresh_token`, PEM headers).
- History: all 136 commits reachable from the local clone scanned (added lines, text files only; binary assets excluded) — no matches; no `.env`/`.pem`/`.key`/credential file names ever committed. NOT covered: the remote branch `claude/dreamy-volta-xd3c2j` (not in the local clone), binary assets (EXIF/metadata), and secrets in forks/Pages build artefacts. Action: fetch that branch and scan it before the "merge" backlog item; run `gitleaks detect` (or trufflehog) in CI once, and add a pre-commit scan.
- Third-party endpoints in code: wp-console.js reads the PUBLIC WordPress.com REST API for sonsofnaphtali.wordpress.com (no auth). The only browser-held "secret-like" data today is gameplay state in localStorage (23 'wf-*' keys across 24 files) — none confidential.
- Rule going forward: client code may only ever contain public identifiers (Google OAuth client ID, Worker URL, RP ID). Never client secrets, refresh tokens, API keys, vault content.

Update Dec 3: pre-commit scan + `.gitignore` entries done; full history of both remote branches scanned (text only), clean. CI scan not set up.

## 1. Consolidate persistence into Wayfarer Core (`WF_STORE`) — prerequisite for sync
- [x] `done` Dec 3 (store.js; standalone, to be folded into Wayfarer Core in its own step; sessionStorage keys are registered but still read directly; not yet confirmed on iPhone). One registry of every key: `{key, scope, schema version, merge rule, syncs?}`; scopes `device` (wf-glass, wf-perf, wf-perfhud, wf-stick2, wf-vol, wf-view, wf-mute — never synced), `progress` (credits, inv, goals, done, upgrades, discoveries, visited, near, crew, social, faults, armory/loadout, outfit, captain's log), `session` (sessionStorage: wf-goto, wf-loadscreen, wf-opened, wf-passout…), `private` (never persisted locally by default: vault/YouTube data).
- API: `WF_STORE.get/set/update/subscribe/export/import`, try/catch around every access (Safari private mode + Home Screen quirks), versioned migrations, quota guard, debounce. Replace the ~24 direct `localStorage` users file by file (no big-bang); tests/storage-keys.test.mjs becomes "every key is in the registry" and fails on raw `localStorage` calls outside the module.
- Acceptance: zero raw localStorage outside WF_STORE; registry test green; existing saves migrate silently; offline play unchanged; no measurable frame cost (writes debounced, off the render loop).

## 2. Backend options (evaluation; user to choose)
Both fit "lightweight, secure". Costs are indicative and MUST be re-verified on the vendors' pricing pages before commitment.
| | Cloudflare Workers (+ D1/KV/R2, Cron Triggers) | Supabase (Postgres + Auth + Storage + Edge Functions) |
|---|---|---|
| Fit | Thin API + cron; secrets in Worker secrets; no DB admin | Full relational backend + built-in Auth (incl. passkeys/WebAuthn beta and Google OAuth), row-level security, Vault for secrets |
| Passkeys | Build with SimpleWebAuthn in a Worker (~1 module; you own the code) | Use platform feature if stable; less custom code, more vendor coupling |
| Google OAuth / token custody | Worker does code+PKCE exchange; refresh token AES-GCM encrypted in D1/KV with a Worker-secret key | Supabase Auth can hold provider tokens, but long-lived refresh-token custody for YouTube still needs an Edge Function + Vault |
| Cron (noon/midnight YouTube refresh) | Native Cron Triggers | pg_cron / scheduled Edge Function |
| Cost (single user) | Free tier expected sufficient (daily request cap in the 100k range); paid ≈ $5/mo | Free tier expected sufficient but free projects pause after inactivity (bad for a daily-use app); Pro ≈ $25/mo |
| Cold start / mobile | Edge, very low latency | Regional; fine |
| Lock-in / complexity | Low code footprint, more DIY security review | Less auth code, bigger surface, more to learn |
Decision needed from the user: **A** Cloudflare Workers + D1 (DIY passkeys) · **B** Supabase · **C** Workers for the edge/OAuth/AI proxy + Supabase for auth/DB. (No recommendation recorded here.) Shared dependency either way: **a custom domain** (`blocked: funds`) (≈ $10–15/yr) so the site and API share a registrable domain; GitHub Pages supports custom domains. Without it the API lives on a different site (workers.dev / supabase.co) and Safari's third-party-cookie/ITP rules force bearer tokens in JS memory instead of HttpOnly cookies.

## 3. Authentication: personal passkey sign-in (Face ID)
- [ ] `planned` Depends on: backend choice, custom domain decision, WF_STORE.
- WebAuthn passkeys (platform authenticator = Face ID/Touch ID via iCloud Keychain, synced across the user's Apple devices). Single-owner model: one account, ≥2 enrolled passkeys + a printed recovery code (or second device) so loss of a phone doesn't lock out the workspace.
- RP ID is permanent: passkeys are bound to the domain (`spawnshark.github.io` today; a later custom domain would orphan them) → decide the final domain BEFORE enrolling. `userVerification: "required"`, attestation none, challenge single-use, origin + RP ID pinned server-side.
- Session: server-verified assertion → short-lived access token (≈10–15 min) + rotating refresh credential; HttpOnly+Secure+SameSite cookie when same-site (custom domain), otherwise in-memory token with re-auth via passkey (no tokens in localStorage). Re-auth for sensitive actions (connect Google, vault access).
- Public gameplay stays anonymous and fully functional; the sign-in lives as one Settings row ("Sign in with Face ID"). Private rooms/panels (Library vault reader, Media Nexus subscriptions, Holodeck saved projects, synced saves) show a locked glass state when signed out — no new UI language.
- Acceptance: enrol + sign in on iPhone Safari AND the Home Screen app (device-verify: standalone WebAuthn behaviour); signed-out play identical to today; replayed/modified assertion rejected (server tests); rate-limited; lockout recovery path documented and tested; no secret in repo.

## 4. Cross-device sync (local-first, offline-safe)
- [ ] `planned` Depends on: WF_STORE, auth, backend.
- Local is the source of truth; the server is a replica. Only `progress`-scope keys sync, only when signed in. Per-key `{value, updatedAt, deviceId, schemaVersion}`; offline outbox queue flushed on reconnect/visibility change; merge rules per key (credits = ledger of signed deltas, never last-writer-wins; goals/discoveries/visited = union; settings/device = never synced; crew state = last-writer-wins with 4 s snapshot throttle).
- Never blocks gameplay: no network call on the render path or door transitions; background sync ≤ once per 30–60 s and on pagehide; payload size budget (<50 KB typical).
- Anti-abuse is not a goal (single-player, personal) but input is validated server-side for size/shape.
- Acceptance: airplane-mode session then reconnect converges on two devices without losing credits; corrupt/oversized payload rejected; sync can be disabled per device; Frame time unchanged (perf overlay).

## 5. Google OAuth → private YouTube subscriptions (Media Nexus + Lounge TV)
- [ ] `blocked` on backend + auth + a Google Cloud project (user creates it). Replaces the "API key in a public site" idea — a browser-visible key is unacceptable for private data.
- Server-side authorization-code flow with PKCE; scope `youtube.readonly` only; client secret and refresh token live ONLY on the server (encrypted at rest; encryption key = Worker/Edge secret). Browser receives only derived, non-secret data (channel names, latest video id/title/thumbnail).
- Gotchas to plan for: apps in OAuth "Testing" status get refresh tokens that expire after 7 days — use "In production" (unverified-app warning acceptable for a single personal user; sensitive-scope verification only needed beyond ~100 users); YouTube Data API quota ≈ 10,000 units/day (subscriptions.list/playlistItems are cheap, `search` is expensive — avoid it).
- Server cron at noon + midnight (matches the original request) caches latest video per subscribed channel; client reads the cache; first 15 s autoplay stays a client concern (iOS autoplay policy, muted).
- Acceptance: revoke-access works and wipes the stored token; token never appears in any client response/log; quota stays <20 % of daily; Media Nexus shows real channels; signed-out users see the existing placeholders.

## 6. Secure Obsidian vault integration
- [ ] `blocked` on the user choosing a transport and supplying files; depends on auth + backend. Per-book vault isolation is a user rule (never mix book vaults): one vault = one namespace, explicit selection each session.
- Options (user to choose): **(a)** a small sync script/plugin pushes an ALLOWLISTED subset of markdown to private encrypted object storage (R2/Supabase Storage); **(b)** a private GitHub repo of exported notes read via a Worker with a fine-grained, read-only token held server-side; **(c)** manual upload of exported folders (lowest trust surface, least convenient). Obsidian Local REST API is LAN-only → not reachable from a phone Home Screen app.
- Rules: read-only first; folder allowlist; frontmatter `private: true` notes never leave the vault; markdown sanitised (no raw HTML/scripts, links rel=noopener); content cached only in memory for the session (no localStorage); encryption at rest; never commit notes, exports or search indexes to this repo; "confidential research" stays out of git entirely.
- Acceptance: signed-out requests get 401; allowlist enforced server-side; a note containing `<script>` renders inert; Library scrolls show real notes only when signed in; nothing from the vault is present in the public repo, Pages build or browser storage after sign-out.

## 7. Backend interface for future AI ship computers (Halcyon) — interface only
- [ ] `parked` (Smart Halcyon stays parked until the user reopens it). Reserve the contract now so nothing needs rework: `POST /v1/ship-ai` `{intent, mode: 'ask'|'command', context: <ship-state slice built by ai.js, no secrets>, vaultScope?: <book id>}` → streamed `{text, actions:[{type:'goto'|'open'|'order', args}]}`.
- Provider API keys live only in the Worker/Edge secrets; per-user rate limit + daily token budget; actions are an allowlist executed CLIENT-side by existing systems (door/map/order), never arbitrary code; vault retrieval only with an explicit, signed-in consent per book; offline fallback = today's ai.js rules (so gameplay never depends on the network).
- Acceptance (when reopened): works signed-out in degraded offline mode; prompt-injection test set (vault notes containing instructions) cannot trigger actions; cost cap enforced; same contract usable for multiple "ship computers" (Halcyon, Core, Forge) by `persona`.

## 8. Cross-cutting
- Security boundaries: public client (anonymous gameplay) | authenticated API (owner only) | secrets store (OAuth client secret, refresh tokens, provider/AI keys, encryption key). CORS pinned to the site origin; CSP on pages (no inline-eval ideas, nonce/hash plan for the many inline scripts — needs its own audit because pages use heavy inline JS); SRI for CDN A-Frame/three; HTTPS only; security headers via Cloudflare if a custom domain is used (GitHub Pages cannot set headers).
- Secrets hygiene: pre-commit + CI secret scan, `.gitignore` for `.env*`/`*.pem`/exports, rotate-on-exposure runbook, secrets only via `wrangler secret put` / Supabase Vault.
- Privacy: collect nothing beyond the owner's own data; no analytics; account deletion = wipe server data.
- Order of work once approved: (1) secret scan of the remaining branch + CI hook → (2) WF_STORE → (3) backend skeleton + health endpoint → (4) passkeys → (5) sync → (6) Google/YouTube → (7) vault → (8) AI interface. Each step ships behind the Settings sign-in row and can be switched off without affecting public play.
- Costs summary (indicative, re-verify): $0–5/mo infrastructure on free/low tiers (Supabase Pro $25 only if chosen and needed), ≈$10–15/yr domain, $0 Google Cloud for personal quota, AI provider usage pay-per-use only when Halcyon is reopened.

## 9. $0 plan vs funds-gated items (Dec 3)
Free now (can proceed after approval): secret-scan hook + `.gitignore` (step 1) · WF_STORE (step 2, pure code) · Cloudflare Workers + D1/KV free tier (no card required for the free plan, to be verified) · passkeys on RP ID `spawnshark.github.io` · bearer/in-memory session tokens (no cookies, because there is no shared domain) · sync · Google OAuth in "In production/unverified" mode (free) · YouTube Data API free quota · Obsidian option (c) manual export or (b) private GitHub repo (free private repos).
`blocked: funds` (wait for income): custom domain (cookie sessions, security headers, stable RP ID independent of GitHub); Supabase Pro / any paid backend tier (Supabase FREE projects pause after inactivity, so option B is a poor free fit — Workers + D1 is the free default); paid AI provider usage for Halcyon (parked anyway); optional paid Cloudflare plan.
Consequences to accept on the free path: (1) passkeys are tied to `spawnshark.github.io`; buying a domain later means re-enrolling them (single user → enrol on the new domain, keep recovery code); (2) no HttpOnly cookies → tokens live in memory and the user re-authenticates with Face ID per launch (fast; acceptable); (3) no response-header hardening (CSP via `<meta>` only) until a domain exists.
Recommended work order under $0: 1 secret scan → 2 WF_STORE → (stop and wait for approval of the Workers architecture) → 3–8 as listed. Steps 1–2 are useful regardless of backend and cost nothing.
