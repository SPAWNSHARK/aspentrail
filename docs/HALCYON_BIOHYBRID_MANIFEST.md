# Halcyon Biohybrid Intelligence Upgrade — Phase 1 audit + asset manifest

Status: Phase 1 (audit, read-only) done Dec 9. No game files changed. Brief: user's "Halcyon Biohybrid Intelligence Upgrade" master prompt (Library = external memory, Second Brain = adaptive cognition, Core Abyss = artificial physiology).

## Decisions already made by the user
- Palette (UPDATED Dec 9, supersedes the earlier 'blend'): FOLLOW THE CONCEPT ART — dark titanium + amber/bronze hardware and pipes, cyan brain/perfusate and restrained cyan light; green hydrogel look is retired for the Second Brain. This overrides the approved green Core look and CLAUDE.md rule 5 (no copper/orange) FOR THIS ROOM ONLY, by explicit user choice. Update DESIGN.md + CLAUDE.md rule 5 note when Phase 3 lands. Other interiors unchanged.
- Glass-floor view between rooms: try ONE merged page first; if it cannot load/run inside the phone budget, fake the adjacent room.
- core.html "can be scrapped" (user). NOT deleted yet; deletion needs one more confirmation after the reference list below. Git keeps the history.

Concept art (user-supplied, Dec 9; AI-generated direction, not final assets): reference/halcyon-biohybrid/concept-overview-sheet.png (overview sheet with asset packs A-E, 6-step exchange, telemetry UI) and concept-second-brain-view.png (Second Brain seen from the gallery: suspended vat with railed platform, Library visible through a glass ceiling, fog-filled Abyss below, amber/bronze pipes + cyan brain). User chose to follow this concept's palette.

## 1. Current state (measured headless, Chromium + swiftshader, 390x844; headless is not device)
| Page | Draw calls | Triangles | Meshes | Notes |
|---|---|---|---|---|
| library.html | ~220-300 | ~150-170k | ~500-760 | glass floor r 7.6 at y 0, wall r 11 h 5, dome with light speed, bookcases generated in script |
| core.html | ~170 | ~205k | ~290 | chamber r 5 (y 1.35-8.85), pit y -5.55, gallery ring r 5.55-10.45, wall r 10.2 h 9.4 |
Phone target is <150 draw calls: BOTH rooms already exceed it alone. Sum of both ~400-470 calls / ~380k tris, so a single merged page with both rooms fully built cannot meet the budget as built.

### Cross-room view already exists in both directions
- Library -> down: `gel-tank` component (brain.js, ~35 KB) rebuilds a simplified Core under the glass floor (monitor wall, 22 bays, 23 instanced pilasters, pit, glass cylinder, brain at y -3.85 scale .55).
- Core -> up: glass disc at wall top (core-room.js, `gl`, r CR+0.6 at y WH) looking up into the Library + brain.
- So "simplified proxy in each room" is the current design; the merge decision is about whether to replace the two proxies with one real scene.

### Reusable assets
- Procedural brain (`brain-mesh`, brain.js) incl. heartbeat/discharge/eels; hydrogel tint 0x5fa87a.
- core-room.js geometry: chamber, plasma column, pit, conduits (CatmullRom tubes), buttresses, eels, `CoreSteam` Points (1 draw call, shader-driven), polar deck plates.
- Library: glass floor, dome + hyperspace, scroll pedestals, bookcase generator, sconces.
- Shared systems: wayfarer-core.js materials/hv9 textures, room-dress.js, batch.js, graphics.js (env map, normal/AO detail, glow decals, halos), door.js portals, crew.js graph, repairs.js.
- GLBs on disk: `models/atrium/Library_Halcyon_Upper.glb` (191 KB), `Engine_Room_Halcyon_Lower.glb` (256 KB) (used by kitroom.js / deck views), `models/deck/Console_*.glb`, `models/props/specimen_vial_rack.glb` (696 KB), `microscope.glb`, `crystal_cluster.glb`.
- NOT available: any robot, cartridge, capsule, transport tube, rail, hatch, optical reader, perfusion pump or oxygenator model. All must be built procedurally or supplied by the user.

### core.html reference list (must be cleaned before it is removed or renamed)
door.js PORTALS `core` + `corenorth` (page core.html, with ?from=north); atrium.js door table + wall gap at z 45.4; launcher.js; ai.js (Halcyon `brain`, `engine`, `reactor` routes); life.js (PAGE map, deck-map circles/hole 5.85, Engine_Room entry, rooms list); crew.js (PAGE, nodes co_s/co_n/co_r0-11, edge fy_d); repairs.js PAGE; ammo-console.js; room-dress.js (baked "core"); tools/assemble-deck.py + tools/bake-room-dress.py; brain.js gel-tank (copies core-room layout: DY -9.4, WRc 10, 22 bays); kitroom.js; manual.js text; portal photos; loadscreen NAMES; sw.js manifest (learned automatically).
Open decision for Phase 2: keep the file name `core.html` for the new Second Brain room (smallest change) or rename to e.g. `brain.html` (cleaner, touches every item above).

## 2. Required new assets (all NEW; sizes are targets)
| Asset | Dimensions (m) | Animation / articulation names | Attach points | Est. cost |
|---|---|---|---|---|
| Archivist robot (x2-3) | 0.9 w x 1.4 h on a rail carriage | nodes: `Rail`, `Mast`, `Carriage`, `Arm`, `Gripper`; clips: `scan`, `reach`, `grab`, `retract`, `travel` | rail track on shelf ring, hand-off dock | ~1.5k tris each, 1 draw call each (shared material) |
| Cartridge (instanced, ~400) | 0.12 x 0.08 x 0.02 | none (instance matrices) | shelf slots, gripper, capsule | 1 InstancedMesh, 1 call |
| Storage shelf modules (instanced) | 2.4 x 4.0 x 0.5 per curved bay | emissive status strips | wall ring, rail | 1-2 InstancedMesh |
| Transfer terminal + hatch (Library) | 1.2 x 1.6 x 0.8 | `hatch_open`, `hatch_close`, `load` | tube top, robot dock | ~1k tris |
| Transparent capsule shaft + capsule | shaft r 0.35, ~9.5 m (y +0.5 to -9) ; capsule 0.28 x 0.7 | `capsule_travel` (code-driven y), glow pulse | Library terminal, Second Brain reader | ~2k tris, 2 calls |
| Optical reading station (Second Brain) | 1.4 x 1.3 x 0.9 | `unload`, `read_sweep`, `return` | tube bottom, return tube | ~1.5k tris |
| Return path (second shaft or same shaft, up trip) | as above | `capsule_up` | both terminals | shared |
| Life-support rig: pumps, oxygenator, nutrient reservoirs, filter bank, CSF loop, heat exchanger | 0.6-1.8 each, ring around vat | pulsing flow shader (UV scroll), `pump_beat` | vat base ports (8 ports at r 4.7), brain stem, electrodes | ~6-8k tris, <= 8 calls (merge by material) |
| Neural electrodes + optical fibres (instanced) | thin tubes r 0.01-0.02 | glow flicker via shader | brain surface landmarks | 1-2 calls |
| Digital coprocessor stacks | 0.8 x 2.2 x 0.6 (x4) | LED matrix texture scroll | gallery wall bays | 1 InstancedMesh |
| Core Abyss shaft set | rings r 3-9, trunk r 0.9, depth ~40 m visual | slow ring rotation (3-4 rings), heat shimmer, emissive pulses | pit opening in the Second Brain floor | ~5k tris, fog + 6-8 instanced ring sets, 1 trunk, no collision, no door |
| Telemetry display textures | 512x256 canvas each, 11 channels | redraw at 4-10 Hz only when visible | monitor wall bays | canvas atlas, 1 texture upload per redraw |

## 3. Shared simulation (Phase 5)
One module `WF_BRAINSIM` (tiny state object, ticked at 5 Hz, drives machinery AND displays): `perfusionFlow, o2, nutrient, wasteLoad, csfFlow, tempC, eegBand, interfaceLinks, coprocLoad, archiveActivity, emergencyReserve`. Fictional gameplay values, not clinical. Robot archive state machine (9 ambient steps from the brief) with randomized per-robot durations; visibility-aware (does nothing when the room is not on screen or the proxy is far).

## 4. Perf plan
Instance shelves/cartridges/rings; merge by material; no real shadows, no post-processing, no physics. Adjacent-deck proxy stays low-poly (baked textures). Budget gate per phase: record draw calls/tris for both pages; reject a phase that raises either room above its pre-phase number without a recorded reason. Merged single page is only accepted if combined calls <= ~200 on the measured harness; otherwise keep proxies.

## 5. Research (distinguish demonstrated from speculative)
Demonstrated:
- BrainEx (Yale, Nature 2019): pig brains, circulation + some cellular function restored hours after death with a pulsatile perfusion system and an acellular haemoglobin-based perfusate; NO organized global electrical activity or consciousness. https://news.yale.edu/2019/04/17/scientists-restore-some-functions-pigs-brain-hours-after-death ; https://pmc.ncbi.nlm.nih.gov/articles/6844189 . Note: "Bexorg" is the company name; the cited science is the Yale BrainEx study.
- FinalSpark Neuroplatform: remote-access platform for human brain organoids on multi-electrode arrays (4 MEAs x 4 organoids x 8 electrodes), 24/7 recording/stimulation, automated microfluidic medium flow; organoid lifetimes >100 days. https://www.frontiersin.org/articles/10.3389/frai.2024.1376042 ; https://arxiv.org/pdf/2508.20850
- Cortical Labs CL1 (Mar 2025): ~800,000 human neurons on a silicon chip, integrated life-support (nutrients, temperature, waste filtration, gas mixing, fluid balance), viable up to ~6 months. https://spectrum.ieee.org/biological-computer-for-sale ; https://www.techradar.com/pro/what-a-deal-you-can-now-rent-human-brain-cells-on-a-silicon-chip-for-7-days-for-less-than-a-nintendo-switch-2
- NC State bookBot (Hunt Library): robotic AS/RS, ~18,000 bins, up to 2 M items, ~1/9 the space of shelving, four cranes, random storage located by barcode. https://www.lib.ncsu.edu/node/46010 ; https://news.ncsu.edu/2013/03/behind-the-bookbot
Speculative (in-fiction only): a whole adult human-scale brain kept alive and conscious for years by perfusion; a brain controlling a ship; organoid/neuron coprocessors at ship scale; optical cartridges read by a living brain. Interface text must label these as Halcyon fiction.
Not yet researched in this audit (needs sources before use): pneumatic bank-teller tube mechanics, optical archival storage (e.g. 5D/glass/Blu-ray archival), extracorporeal perfusion circuit terminology (OrganEx/ECMO).

## 6. Implementation phases (from the brief; one per user "go")
2 architecture + interdeck visibility + Core Abyss; 3 biological containment + life support; 4 robotic archive + transfer tube; 5 ambient animation + shared telemetry; 6 materials/lighting/sound; 7 mobile perf, collision, navigation, consistency tests. Library and Second Brain are renovated, not rebuilt; two-deck layout, footprints and doors preserved; Abyss has no doors/stairs/lifts/collision walkway.

## 7. Risks
- Both rooms already exceed 150 draw calls: add-ons must be paid for by batching existing geometry first (Phase 2 includes a batching pass).
- Capsule shaft crosses the deck gap: current stairs shaft is at the Library end; the transparent tube must not intersect the stair flights or collision (ship-spec.js).
- gel-tank proxy duplicates core-room layout by hand: any Second Brain change must update the proxy or the two views diverge (the brief requires visual consistency).
- Headless numbers are swiftshader, not an iPhone; Phase 7 still needs the user's device recording.

## 8. Asset Kit 0.1 import (Dec 9)
Imported to `models/halcyon/{A_Biological,B_Robotic_Archive,C_Transport,D_Core_Abyss}` (2.72 MB, 20 GLBs, untextured procedural prototypes) + `models/halcyon/asset_manifest.json`; `Integration_Guide.pdf`, `telemetry_example.json`, `build_assets.py` in reference/halcyon-biohybrid/. Verified in the real engine loader (three GLTFLoader via A-Frame 1.5, headless): all 20 load, triangle counts match the manifest, all 12 clips present (pump_cycle, 8 robot clips, terminal_open/close, core_rotate). Not yet placed in any room.
Integration notes found on import:
- Scale: halcyon_brain_chamber is 2.31 x 3.17 m; the current chamber is r 5 x 7.5 m, so it must be scaled ~3-4x (or kept small with a new platform). Other machines are ~1 m: ring them around the walkway.
- Materials: 4-10 materials PER FILE (~120 total) with no sharing across files: merge identical looks by material name at load, or draw calls will blow the budget (rooms already over 150).
- Triangles: unique inventory 90.9k; thermal_regulator (14.7k) and brain_chamber (28.1k) are the heavy ones; use one copy of each, instance the rest.
- Robot is rigid-node (not skinned): shelf targeting is code (live_slot -> cartridge_socket), no IK.
- Capsule moves procedurally along a tube centreline (+Y = travel).

## 9. Scientific Dossier v0.4 (Dec 9) — design rules adopted
Source: reference/halcyon-biohybrid/Halcyon_Scientific_Dossier_v04.pdf (12 references: BrainEx Nature 2019, FinalSpark 2024, DishBrain 2022, Brainoware 2023, CL1, NC State bookBot/Robot Alley, Project Silica, TransLogic pneumatic tubes, organoid-intelligence ethics, NASA thermal control). Evidence tiers: Demonstrated / Emerging / Fictional (whole-brain ship intelligence = worldbuilding).
Rules for the build:
- Architecture: Library = glazed load-bearing observation floor with a SOLID walking collider; Second Brain = sealed vessel + perimeter walkway; Abyss = guarded, non-traversable (no door/lift/walkable floor/nav node); both decks visible through glass from either side.
- Pipe legend: separate supply/return fluid lines, power and data conduits; amber = machinery, cyan = data/cooling (never colour alone for chemistry); perfusate distinct from outer protective fluid; hot power hardware isolated from tissue; NO direct plasma exposure to the brain.
- Archive: cold storage = glass codices; online index/cache answers routine queries; physical retrieval is for cold retrieval/audit; reader verifies checksum before admitting a digital copy; archive cargo never connects to perfusion lines; enclosed guided/pressure capsule, no open vacuum.
- Telemetry: label "neural activity", not clinical EEG or a consciousness meter; waveform amplitude is not intelligence; archive integrity should become real fictional checksum states before claiming dynamic integrity; a fault affects only its dependent systems (library jam must not stop perfusion).
- Ship safety controller and emergency life support are independent of neural computation faults. Halcyon sentience is a narrative premise only.
- Abyss implies heat exchangers/pumps/trunks/power isolation (heat must be rejected; not a bottomless coolant source); model only visible depth with fog + receding rings.
Conflicts found in the CURRENT game vs these rules (fix in Phase 2/3/5): core-room.js builds a "plasma" column rising from the pit into the brain stem (rename/restyle as a perfusate/coolant trunk, no plasma); brain.js gel-tank monitor wall is labelled "CORTEX · EEG" (rename to "NEURAL ACTIVITY"); core.html Core is currently walkable around the pit (new Abyss must not be).
Optional later refinements from the dossier (not prerequisites): verification failure + retry, tube jam + recovery, coolant fault, reader offline, cache-hit accounting.

## 10. Phase 4 — archive lane calibration (Dec 9)
Measured with the adapter on the unplaced GLBs (robot at origin, +z forward): socket at grasp (-0.52,0.74,0.98), at reshelve (0,0.74,1.11), at to_terminal end (1.11,0.74,0). Capsule payload when docked = terminal dock (0,1.18,0) + (0,0.1,0). Lane frame = robot frame: robot on rail (0.28) + plinth, base y 0.54; shelf (-0.26,0.485,1.17) yaw π on a 0.485 plinth; upper terminal (1.11,0,0) yaw -π/2; lower terminal (1.11,-9.4,0); reader (0.36,-9.18,0) yaw π/2; tube = 5 straight segments scaled to the drop. Lane lives at Library (5.8,0,0), yaw π/2. Static parts merged per material name; robot/hatches/capsule/codex stay separate. The adapter's codex moves between the pick and reshelve sockets (0.5 m apart) by interpolation, so the slot is placed between them.
