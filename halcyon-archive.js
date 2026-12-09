/* HALCYON ROBOTIC ARCHIVE LANE (Dec 9, Halcyon Phase 4; Library). ONE lane: shelf module with a live codex slot, rail-mounted archive robot, upper transfer terminal on
   the glass floor, a transport tube down through the glass to the lower terminal + optical reader on the Core floor (Library y -9.4). Driven by the Functional
   Pack's HalcyonSystem (25 phases) through createArchiveAdapter; the adapter poses clips and moves the codex/capsule between GLB anchors.
   Anchors were calibrated headlessly (see docs/HALCYON_BIOHYBRID_MANIFEST.md §10): in the ROBOT frame (+z forward) the shelf live_slot sits at (-0.26,0.74,1.05), the upper
   capsule payload at (1.11,0.74,0). The terminals/shelf therefore stand on plinths so the robot (rail + plinth, base y .54) lines up. Lane frame = robot frame.
   Static meshes are merged per material NAME (anchor nodes stay in the graph, their meshes are hidden); the moving parts (robot, hatches, capsule, codex) stay separate.
   API: WAYFARER.halcyon.archive(scene, { MOB, x, z, yaw, dropY }) -> Promise; sets WAYFARER.halcyon.sys (the HalcyonSystem). */
(function () {
  var THREE = AFRAME.THREE, ROOT = 'models/halcyon/', TAG = '?v=20261209ar1';
  window.WAYFARER = window.WAYFARER || {};
  var FILES = { robot: 'B_Robotic_Archive/archive_robot', shelf: 'B_Robotic_Archive/archive_shelf_module', codex: 'B_Robotic_Archive/digital_codex', reader: 'B_Robotic_Archive/optical_reader', rail: 'B_Robotic_Archive/archive_rail_segment',
                capsule: 'C_Transport/transfer_capsule', upper: 'C_Transport/transfer_terminal', lower: 'C_Transport/transfer_terminal', tube: 'C_Transport/transport_tube_straight' };
  function load(k) { return new Promise(function (ok, no) { new THREE.GLTFLoader().load(ROOT + FILES[k] + '.glb' + TAG, ok, undefined, no); }); }

  function archive(scene, o) {
    o = o || {}; var MOB = !!o.MOB, DROP = o.dropY == null ? 9.4 : o.dropY, keys = Object.keys(FILES);
    var lane = new THREE.Group(); lane.name = 'HalcyonArchiveLane'; lane.position.set(o.x == null ? 5.8 : o.x, 0, o.z == null ? 0 : o.z); lane.rotation.y = o.yaw == null ? Math.PI / 2 : o.yaw; lane.userData.wfNoBatch = true; scene.add(lane);
    return Promise.all(keys.map(load)).then(function (arr) {
      var G = {}; keys.forEach(function (k, i) { G[k] = arr[i]; });
      var M = import('./halcyon/index.mjs?v=20261209ar1');
      /* placement in the lane (robot) frame */
      G.robot.scene.position.set(0, 0.54, 0);
      G.rail.scene.position.set(0, 0.28, 0);
      G.shelf.scene.position.set(-0.26, 0.485, 1.17); G.shelf.scene.rotation.y = Math.PI;
      G.upper.scene.position.set(1.11, 0, 0); G.upper.scene.rotation.y = -Math.PI / 2;
      G.lower.scene.position.set(1.11, -DROP, 0); G.lower.scene.rotation.y = -Math.PI / 2;
      G.reader.scene.position.set(0.36, -DROP + 0.22, 0); G.reader.scene.rotation.y = Math.PI / 2;
      ['robot', 'rail', 'shelf', 'upper', 'lower', 'reader', 'capsule', 'codex'].forEach(function (k) { lane.add(G[k].scene); });
      lane.updateMatrixWorld(true);
      var inv = new THREE.Matrix4().copy(lane.matrixWorld).invert(), byMat = {};
      function addStatic(mesh, toLane) {
        var gm = mesh.geometry.clone(); gm.applyMatrix4(toLane); var key = mesh.material.name || 'm'; (byMat[key] = byMat[key] || { mat: mesh.material, geos: [] }).geos.push(gm);
      }
      function hasAnim(n) { while (n) { if (/hatch|pump_rotor/.test(n.name)) return true; n = n.parent; } return false; }
      ['rail', 'shelf', 'upper', 'lower', 'reader'].forEach(function (k) {
        G[k].scene.traverse(function (n) { if (!n.isMesh || hasAnim(n)) return; addStatic(n, inv.clone().multiply(n.matrixWorld)); n.visible = false; });
      });
      /* plinths (robot rail + shelf) from one box geometry each, black material */
      var blk = null; G.shelf.scene.traverse(function (n) { if (n.isMesh && n.material.name === 'black') blk = n.material; });
      function box(w, h, d, x, y, z) { var b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); (byMat.black = byMat.black || { mat: blk, geos: [] }).geos.push(b); }
      box(1.7, 0.28, 0.5, 0, 0.14, 0.05); box(1.3, 0.485, 0.5, -0.26, 0.2425, 1.17);
      /* tube: 5 straight segments (1.5 m, scaled to span the drop) under the upper terminal */
      var span = DROP - 1.7, n = Math.max(2, Math.round(span / 1.5)), sy = span / (n * 1.5), tm = new THREE.Matrix4(), tp = new THREE.Vector3(), ts = new THREE.Vector3(1, sy, 1), tq = new THREE.Quaternion(), i;
      G.tube.scene.updateMatrixWorld(true);
      for (i = 0; i < n; i++) { tp.set(1.11, -(i + 1) * 1.5 * sy, 0); tm.compose(tp, tq, ts); G.tube.scene.traverse(function (m) { if (m.isMesh) addStatic(m, tm.clone().multiply(m.matrixWorld)); }); }
      Object.keys(byMat).forEach(function (k) {
        var e = byMat[k], pos = [], nor = [], uv = [], idx = [], off = 0;
        e.geos.forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, u = gm.attributes.uv, j;
          for (j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); nor.push(nn.getX(j), nn.getY(j), nn.getZ(j)); uv.push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); }
          if (gm.index) for (j = 0; j < gm.index.count; j++) idx.push(gm.index.getX(j) + off); else for (j = 0; j < p.count; j++) idx.push(j + off); off += p.count; });
        var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mg.setIndex(idx); mg.computeBoundingSphere();
        var mesh = new THREE.Mesh(mg, e.mat); mesh.userData.v8Skip = true; mesh.name = 'archive_' + k; if (k === 'glass') { mesh.renderOrder = 2; } lane.add(mesh);
      });
      G.robot.scene.traverse(function (m) { if (m.isMesh) m.userData.v8Skip = true; });
      return M.then(function (H) {
        var sys = new H.HalcyonSystem({ seed: 1240, idleRange: [5, 12] }), ad = H.createArchiveAdapter(THREE, { robot: G.robot, shelf: G.shelf, codex: G.codex, capsule: G.capsule, upper: G.upper, lower: G.lower, reader: G.reader,
          onPhase: function (ph, st) { try { window.dispatchEvent(new CustomEvent('wf-halcyon-phase', { detail: { phase: ph, state: st } })); } catch (e) {} } });
        window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { sys: sys, archiveAdapter: ad, lane: lane, H: H });
        var snap = sys.advance(0); ad.update(snap);
        /* telemetry panels (Functional Pack panels.mjs): archive status over the upper terminal, biological status beside it; refreshed ~5 Hz from the same state */
        /* Dec 9 (user: option 4): the panels are built-in screens on the room-facing face of the upper terminal (lane -z side), in a bronze bezel */
        var bz = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.04), new THREE.MeshStandardMaterial({ color: 0x9a6a38, metalness: 0.85, roughness: 0.4 })); bz.position.set(1.11, 0.65, -0.4); bz.userData.v8Skip = true; lane.add(bz);
        var panels = [['archive', 1.11, 0.85, 0.62, 0.349], ['bio', 1.11, 0.45, 0.62, 0.349]].map(function (d) {
          var pt = H.createPanelTexture(THREE, d[0], { width: MOB ? 512 : 768, height: MOB ? 288 : 432 }), m = new THREE.Mesh(new THREE.PlaneGeometry(d[3], d[4]), new THREE.MeshBasicMaterial({ map: pt.texture, toneMapped: false, fog: false }));
          m.position.set(d[1], d[2], -0.425); m.rotation.y = Math.PI; m.userData.v8Skip = true; m.userData.noCollide = true; lane.add(m); pt.update(snap, true); return pt; });
        /* audio: the pack's controller on the game's own AudioContext/bus (sound.js); starts only after a real gesture; Library zone mix */
        var audio = null;
        import('./halcyon/audio-controller.mjs?v=20261209ar1').then(function (A) {
          var S = window.WF_SOUND; if (!S || !S.ctx || !S.bus) return;
          var tryStart = function () { var c = S.ctx(), b = S.bus(); if (!c || !b || audio) return; audio = A.createAudioController({ context: c, destination: b, baseURL: new URL('halcyon/audio/', location.href), volume: 0.55 });
            audio.setRoom(o.room || 'library'); audio.enable().catch(function (e) { audio = null; console.warn('halcyon audio', e); }); };
          ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) { addEventListener(n, function () { setTimeout(tryStart, 60); }, { passive: true, once: false }); });
          document.addEventListener('visibilitychange', function () { if (audio) audio.setPaused(document.hidden); });
        }).catch(function () {});
        return { lane: lane, sys: sys, update: function (dt) { var st = sys.advance(dt); ad.update(st); for (var i = 0; i < panels.length; i++) panels[i].update(st); if (audio) { try { audio.update(st); } catch (e) {} } } };
      });
    });
  }
  AFRAME.registerComponent('wf-halcyon-lane', { schema: { x: { default: 5.8 }, z: { default: 0 }, yaw: { default: 1.5707963 }, dropY: { default: 9.4 } },
    init: function () { var s = this, MOB = /iPhone|iPad|Android/i.test(navigator.userAgent); s.h = null; archive(s.el.sceneEl.object3D, { MOB: MOB, x: s.data.x, z: s.data.z, yaw: s.data.yaw, dropY: s.data.dropY }).then(function (h) { s.h = h; }).catch(function (e) { console.warn('halcyon archive', e); }); },
    tick: function (t, dt) { if (this.h) { try { this.h.update(Math.min(dt, 250) / 1000); } catch (e) { this.h = null; console.warn('halcyon archive update', e); } } } });
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { archive: archive });
})();
