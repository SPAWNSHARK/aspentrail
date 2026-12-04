# SS Wayfarer — Design Authority

Most recent explicit user decision wins. Order of authority: (1) the user's latest message/screenshot, (2) this file, (3) reference images, (4) older notes in docs/HISTORY.md (history only).

## Palette (current)
- **Interiors of every room, both ships** = Architecture V8 + atrium theme: dark graphite / gunmetal / charcoal plating, pale-blue and white light (thin hairlines, recessed ceiling lights, glowing pale-blue seams), neutral white lighting. **No copper, orange, amber or cream/white wall schemes inside.** (Dec 1: the cream "interior-vibe-target" and orange accents were tried and rejected — "gross", "disgusting", "a mess"; the user wants the doors' look: dark metallic spacecraft.)
- **Exteriors stay copper:** Wayfarer hull, Firefly hull (plus the Wayfarer GLB shipskin), the droids, the captain avatar. Nacelles on the deck map are steel.
- **Green biotech:** the Core and Library hydrogel chamber, brain, eels, tissue pilasters (colour family 0x5fa87a; nerve filaments pale mint 0x6fe8c4). Brain emblem over the Library door is green. Core gallery = graphite with pale-blue monitor screens.
- **Holodeck** = black walls/floor/ceiling with a bright blue grid (amber was swapped to blue Dec 1; an earlier amber-grid version is history).
- **Hiveport** = its own alien look (K'Vetar resin/bio-industrial, species-coloured NPCs). Do NOT run interior-v8/dark-pass over it.
  - **Hiveport UI (Dec 4, user request):** its own panel skin (hiveport-ui.css: obsidian resin, amber light bar, violet edge, uneven rounded corners) and resin-plate signs, zone banner and directory (hiveport-ui.js). Station page only; the menu bar and combat HUD stay the ship's.
- **Planets** = per-world palettes (WORLDS table). **Space**: stars, nebulae, last-visited planet in the skylight.
- Holograms: blue-violet only (Holodeck galaxy, navigator). Teal = Library electrogel/dome. Warp pre-jump alert = BLUE tint; real red alert = red.
- Atrium hall style (hv9): dark bevelled/recessed gunmetal panels, rivets, brushed grain, one pale-blue hairline, chamfered dark floor tiles, recessed ceiling lights, techno pillars with glowing pale-blue cores at rib stations, soft blue WallGlow bands, big animated wall screens (steel-blue palette, cyan chrome), custom guardrail (dark curb, posts every ~3.2 m, balusters to the handrail, LED strips). Curved ribbed glass vault skylight.

## Lighting & materials rules
- Neutral white/pale-blue light; warm hex lights tinted floors pink (fixed). Atrium uses a light POOL (6 phone / 10 desktop real lights, all `castShadow=false` — shadow maps overflowed texture units).
- Fake glow with emissive strips, additive gradient planes and one-off PMREM bakes; **no post-processing bloom** (phone cost). Reflective floors blow out: keep roughness ≥0.5, low env intensity.
- Never use big single-fan discs or tall single-quad walls near the player (clipped triangles leave holes): use ring/segment geometry. Avoid raw boxes where a bevel/extrusion is expected ("Minecraft").
- r128 (Flight Mode): hex colours are linear — `fixColors()`.
- Outfit/avatars: captain uniform/explorer/EVA; no emoji in UI.

## Glass UI system (approved)
- One material, `glass-ui.css` (`.liquid-glass` + selector lists): smoked translucent glass, white hairline, blur, press compression, white glyphs, env tint by page (cyan/copper Wayfarer, emerald Hiveport, world colours on planets, cool blue / amber combat in Flight Mode, red on red alert). Glass Full/Lite (`wf-glass`) strips every backdrop-filter; Performance Saver/Full separate. Panels sit BELOW the menu bar (top safe-area + ~72 px) and are bottom sheets on phones.
- **Menu bar (v3, current):** left pill = time | credits; right pill = Halcyon brain | map | ship-log checkmark | settings (three-lines icon); dividers between; HP bar under left pill on desktop only. Settings = iOS Control-Center style: 2-column rounded tiles with round icon + label + state pill, grouped AUDIO (volume slider) · DISPLAY (thumbstick size/opacity sliders, Glass, Performance) · GAMING MODE (VR/gyro, Cardboard, 1st/3rd, level, loadout). Slider tiles fill edge to edge with their own pointer drag. All icons white mono, SF-Symbols-like (stroke 1.9, round caps).
- **WayfarerOS hub:** tap the clock time (key O) → bottom-sheet app grid. Ship Log: GOALS · CARGO · SCIENCE · ORDERS · OUTFIT. Deck map: blueprint/cyanotype sheet (the one non-glass surface), bottom bar ✕ + UPPER/LOWER, NAVIGATION/ENGINEERING row on top, legend chips, bow always DOWN.
- Skip buttons: ONE style everywhere — 60 px round glass, double-triangle, bottom-centre. Door signs: glass SVG signs (copper rim, smoked glass, line glyph, name) from the sign pack; door look = graphite leaves, pale-blue glass, steel frame/hub, auto-opening.
- Loading: room concept art (images/loading/*.webp) for travel; the user's GIF for app open ("LOADING THE SS WAYFARER…"), Hiveport poster, planets, Flight Mode; real progress bar. Intro film plays on every fresh app launch with a bottom-centre skip.

## Combat HUD (approved Dec 2 — do not redesign without the user)
v4 spec + later merges: glass **FIRE circle** diagonally up-right of the right stick = the currently selected weapon (icon + mag, ∞ for baton); hold = auto-fire (own pointer, multitouch-safe, never moves the camera); double-tap = lower/raise gun. **Weapon arc dial** round the upper-left of the right stick holds the two UNselected weapons; tapping one swaps it into FIRE. **Precision aim** (crosshair) above FIRE (look-stick scale 0.35 + FOV zoom); **Reload** (circular arrow, perimeter = real reload progress). Amber glass ring round the right stick = magazine fraction; **left stick HP ring** (green→amber→red, 'HP n%'). Weapons: sidearm (12-round clip, one-arm), carbine (30, two-hand), baton (melee), shield removed from the HUD. Hidden when seated, frozen, reading a panel, in cutscenes. Reserve = cargo 'cell'; free ammo dispensers by every door. Lean HUD = glass pills, no frames.

## Reference hierarchy
reference/architecture-v8/ (interior look) · reference/interior-vibe-target.jpg (**superseded**, cream; keep only for panel-shape ideas) · reference/exterior-views.jpg + exterior-hero.jpg (hull) · ship-topdown-interior.jpg (Bridge guitar-pick plan) · cutaway-layout.jpg (layout; its near engine is wrong) · app-icon-source-v3.png / share-image-source-v2.png · atrium-concept-v031.png (Core) · the ChatGPT packs listed in docs/HISTORY.md. The user's screenshots (IMG_xxxx) beat any reference.

## Explicitly rejected / retired
Grey pre-V8 rooms · amber/walnut/oxblood interiors · "wooden trailer" Bridge · wall plating textured like bevelled drawers (trimTex "wall" — do not reuse) · cream/white wall schemes and orange pillars/stripes · fat orange cylinder pillars · neon icon tiles and emoji on the menu bar · opaque navy menu bar · the labelled bottom bar / hint text / thumbstick labels · auto-fire toggle · alien cats in the Lounge · Borg/Vong/Collectors styling for the Core (friendly biotech monitoring room) · panelled Core walls · the Core ledge ring · Argo naming for the station (it is the K'Vetar HIVEPORT) · ship-wide emoji · round FIRE/holster stub buttons (hidden) · CUTAWAY/heading-up map modes · stained-glass shaft windows (now one space pane with nacelles) · the old oxblood nameplates.
