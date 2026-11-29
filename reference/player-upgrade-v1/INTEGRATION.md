# Wayfarer player character — integration contract

Install this package in a new directory, e.g. `player-upgrade/`. Do not replace navigation, movement, collisions, stairs, current input bindings, scene geometry, camera controller, or existing save state. Inspect actual repository paths before editing. This is a standalone visual upgrade, not a tested patch against the live site.

## Load once per player scene
Reuse existing Three.js version and existing GLTFLoader. Parent must be the existing player transform located at floor level; if its origin is capsule center, create a child offset downward by the capsule half height. Model is Y-up, +Z forward, 1.81 m tall. Apply a Y rotation of PI only if game uses -Z as forward. Keep player collider independent.

```js
import {WayfarerPlayerVisuals, loadOutfitPreference, saveOutfitPreference} from './player-upgrade/player-visuals.mjs';
const visuals = await WayfarerPlayerVisuals.load({THREE, loader, parent: playerVisualAnchor, outfit: loadOutfitPreference()});
// Hide old avatar only after successful load. Keep original collision/input objects.
// In game frame, after updating actual movement:
visuals.update(deltaSeconds, {speed: horizontalSpeedMetersPerSecond, sprinting, backward, strafe, stair: stairDirection, crouching, seated});
// Inputs are examples: map to actual controller state; do not invent variables.
visuals.setFirstPerson(isFirstPerson);
visuals.setLook(relativeHeadYawRadians, relativeHeadPitchRadians);
// Trigger once per confirmed action, NOT every frame:
visuals.interact('DoorInteract');
// Captain's Quarters outfit selector callbacks:
visuals.setOutfit('explorer', {helmet: true});
saveOutfitPreference('explorer');
```

## Behavior
- One shared skin/rig and animation mixer. Outfit changes toggle meshes; no avatar reloading. Do not load the GLB as a plain mesh without applying visibility: it contains alternative skins using the same joints, initially all visible in a generic viewer.
- Uniform: exposed head; Explorer: optional helmet; EVA: helmet always on. Outfit settings can be used when boarding Firefly or in Captain's Quarters. Store chosen outfit; the supplied persistence helpers store outfit only (helmet persistence can be added separately).
- First person hides full avatar to avoid camera clipping. Retain existing first-person hands, or implement a separate first-person arms viewmodel; not supplied. Third person shows the avatar; use existing camera and collision avoidance.
- Movement clips are in-place, not root motion. Existing controller remains authoritative for velocity, gravity, jump arc, navmesh and stairs. Stair clips do not provide foot IK or collision traversal. Seat/door/pet interactions need position and orientation anchors, reach matching and collision checks.
- Sit/StandUp/Seated are coordinated by the adapter; call StandUp on exit and keep actual game seated state in sync. Use Crouch and CrouchWalk; pass explicit crouching state and clearCrouch() on exit if needed.
- The generated animation poses are procedural, not motion capture; refine contact poses, elbows, feet, and fingers using the actual game environment. No lip sync or facial expressions. The preview is a software rendering of this actual asset, not a photorealistic concept image.
- Dispose model on scene teardown if the player is recreated; avoid rebuilding every frame. Keep old avatar as fallback if GLB load fails. Do not force a minimum loading delay.

## Acceptance checks before removing fallback
1. Each outfit shows exactly one body and the appropriate helmet/head; switching mid-walk retains animation mixer and world position.
2. Movement, stairs, camera, input and collisions behave as before on desktop and iOS.
3. Check foot grounding, head/body clearance, stairs, seat alignment, doors and interaction reach at actual scale.
4. Test frame timing with NPCs; if needed reduce geometry or render shadows only nearby. The entire asset has about 100k triangles across alternatives; only one outfit + head/helmet should render.
5. Save and reload outfit, return from Firefly, switch camera mode, enter/exit room, and confirm no duplicate avatar or leaked mixer.

Structural GLB validation and JS syntax checks passed locally. Browser rendering/animation behavior and integration with the live game are not verified.
