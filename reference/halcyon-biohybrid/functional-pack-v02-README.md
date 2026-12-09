# Halcyon functional integration pack v0.2
Companion to Halcyon_GLB_Asset_Kit.zip (v0.1). No additional art or replacement room models. All biological values are fictional game simulations.

## Claude handoff
Read the PDF guide before editing. Use the game's existing Three.js version if it uses Three.js; otherwise port the adapter to its engine. Do not install a second renderer. This pack is not a patch against the live repository. Keep the two playable decks, glass interdeck window, inaccessible Core Abyss, doors and existing navigation. Create a branch and integrate one archive lane first.

## Files
- `src/system.mjs`: deterministic shared state, 25-phase job cycle, optional job queue and fault simulation.
- `src/three-adapter.mjs`: GLTF clip sampling, named anchor handoffs, reversible capsule motion, pump and core animation.
- `src/panels.mjs`: canvas telemetry textures (bio, archive, core), redraw capped at 5 Hz.
- `src/index.mjs`: public exports.
- `tests/system.test.mjs`: Node built-in tests. Run `node --test tests/*.test.mjs`.
- `asset_manifest_v01.json`: original asset manifest for reference. Root node labels in that manifest are generic; use loaded scene roots rather than looking up `root`.

## Example (ES modules; adapt existing imports/scene setup)
```js
import {HalcyonSystem, createArchiveAdapter, createMachineryAdapter, createPanelTexture} from './halcyon/src/index.mjs';
const sim = new HalcyonSystem({seed: 1240, idleRange: [3,9]});
// Each variable below is a separately loaded GLTF result, NOT just its scene.
// Place them in world space before constructing adapters. Duplicate terminal and pump assets as needed.
const archive = createArchiveAdapter(THREE, {robot,shelf,codex,capsule,upper,lower,reader,
  path: tubeCenterline, // optional THREE.Curve in world space, upper dock to lower dock
  onPhase: (phase, state) => { /* hook existing spatial sound manager here */ }
});
const machinery = createMachineryAdapter(THREE,{primaryPump,backupPump,coreRing});
const bio = createPanelTexture(THREE,'bio');
const memory = createPanelTexture(THREE,'archive');
const core = createPanelTexture(THREE,'core');
// Assign textures to existing monitor meshes (MeshBasicMaterial or emissiveMap). Use upright UVs.
// Do not overwrite a shared material unless every instance should show the same panel.
bio.update(sim.snapshot(),true);
function updateHalcyon(deltaSeconds, visible) {
  const state = sim.advance(deltaSeconds); // call ONCE per game frame, not per room
  if (visible.archive) archive.update(state);
  if (visible.machinery) machinery.update(state);
  if (visible.bio) bio.update(state);
  if (visible.archivePanel) memory.update(state);
  if (visible.corePanel) core.update(state);
}
// Optional gameplay hooks, not clinical control logic:
sim.request('GEN-0042');
sim.setFault('primaryPump',true); // backup engages
sim.setFault('primaryPump',false);
// Dispose textures when removing monitors: bio.dispose(); memory.dispose(); core.dispose();
```

## Integration constraints
- All adapter GLTF scenes must share a coordinate space. The adapter uses world transforms, so different room groups are fine if physically aligned. For separately loaded scenes, build a lightweight proxy for the adjacent deck, with matching anchors; keep a single shared simulation. Do not run two independent archive jobs for the same visible transport lane.
- The capsule path defaults to a straight line between `capsule_dock` anchors. For bends, supply a THREE.Curve matching the installed tube centerline, and ensure its endpoints match dock origins. Orientation interpolates between terminal orientations; for sharp curves, add tangent-based orientation during travel.
- Fit the robot's reach to `live_slot` and the terminal. The supplied clip poses are fixed, not inverse kinematics. Tune the scene placement/clip poses and `codexOffset`. The codex moves along simple interpolated handoffs; lower unloading assumes a built-in terminal mechanism, not a second visible robot. For more robotic lanes, instantiate independent state and models, or extend the scheduler.
- Phase names are stable; durations match the GLB clips (approximately) and can be changed in PHASES. There is no animation mixer competing for the same transform nodes. Do not also play those clips through the game's existing mixer.
- Attach model roots to the scene; do not attach the codex or capsule underneath moving socket nodes, since the adapter places them in world space. Avoid nonuniform scale on parents.
- The one live shelf slot is empty in the original model. Keep the other static books; do not duplicate the animated codex in the same slot.
- Clamp long frame gaps: simulation deliberately advances at most 0.25 s per call. It is not a wall-clock offline simulation. Keep state alive across room changes. Avoid advancing when the game is paused.
- The archive panel reports overall Halcyon health, simulated integrity (fixed 100%), current job, and stage progress. It is not a real knowledge database. No medical or scientific control logic is implemented.
- The panels are canvas textures, not separate HTML artifacts. They are intentionally readable and restrained. Test their UV orientation, monitor aspect and legibility on phone screens.
- No sound files, scientific research dossier or game-specific integration are included in this version. The onPhase hook supports a future audio pack.

## Acceptance tests
1. Verify existing door navigation and two-deck layout are unchanged. Abyss has no walkable floor or entry.
2. Observe 3 full cycles: one codex only, shelf -> robot -> payload -> reader -> payload -> robot -> shelf; no collisions, clipping, floating or unexplained disappearances. Align shelf reach and transfer anchors before polishing.
3. Capsule travels along tube, hatches operate only while docked, both room views show consistent phase. Reenter mid-job and confirm correct reconstruction.
4. Test normal, primary fault, dual fault and recovery. Both pump animation and diagnostic readouts should agree with simulation.
5. Measure frame rate and draw calls on target iPhone before/after; use visible panels at 5 Hz, shared textures and simplified neighboring deck. No performance guarantee until measured.
6. Test disposal, pause/resume and multiple room visits; confirm no leaked texture or duplicate update loop.
