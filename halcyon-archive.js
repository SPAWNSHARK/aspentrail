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
      G.shelf.scene.updateMatrixWorld(true); var lsNode = null; G.shelf.scene.traverse(function (n) { if (n.name === 'live_slot') lsNode = n; }); var LS = new THREE.Vector3(); lsNode.getWorldPosition(LS);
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
      ['upper', 'lower', 'reader'].forEach(function (k) {
        G[k].scene.traverse(function (n) { if (!n.isMesh || hasAnim(n)) return; addStatic(n, inv.clone().multiply(n.matrixWorld)); n.visible = false; });
      });
      /* Dec 9: the robot no longer rides a rail; the lane shelf is only an anchor (its meshes hidden) that is moved onto whichever library bank the robot visits */
      G.shelf.scene.traverse(function (n) { if (n.isMesh) n.visible = false; }); G.rail.scene.visible = false;
      /* plinths (robot rail + shelf) from one box geometry each, black material */
      var blk = null; G.shelf.scene.traverse(function (n) { if (n.isMesh && n.material.name === 'black') blk = n.material; });
      function box(w, h, d, x, y, z) { var b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); (byMat.black = byMat.black || { mat: blk, geos: [] }).geos.push(b); }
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
        var th = window.WAYFARER.halcyon && window.WAYFARER.halcyon.theme; if (th) { e.mat = e.mat.clone(); th(k, e.mat); } var mesh = new THREE.Mesh(mg, e.mat); mesh.userData.v8Skip = true; mesh.name = 'archive_' + k; if (k === 'glass') { mesh.renderOrder = 2; } lane.add(mesh);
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

        /* ---- ROAMER (Dec 9, user request): the archive robot drives on wheels around the deck ring to the CENTRE slot of different library banks, takes the book (the live codex),
           carries it to the terminal, and later puts it back in the oldest EMPTY bank (a few rounds later). Bank books are ONE InstancedMesh (12 instances, 1 draw call).
           The HalcyonSystem is only paused (not changed) while the robot drives, so every pose/hatch/capsule still comes from the pack. */
        var roam = null;
        function initRoam(items, S) {
          var SC = S || 2.2, rg = new THREE.Group(); rg.name = 'HalcyonRoamer'; rg.userData.wfNoBatch = true; scene.add(rg);
          lane.updateMatrixWorld(true); G.shelf.scene.updateMatrixWorld(true);
          var lsW = new THREE.Vector3(), rW = new THREE.Vector3(); G.shelf.scene.traverse(function (n) { if (n.name === 'live_slot') n.getWorldPosition(lsW); }); G.robot.scene.getWorldPosition(rW);
          var dl = lsW.clone().sub(rW), lq = new THREE.Quaternion(); lane.getWorldQuaternion(lq); dl.applyQuaternion(lq.clone().invert());   /* slot offset in the robot's own frame (robot yaw = lane yaw) */
          var base = 0.54, mat = function (c, m, r) { return new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r }); };
          var chassis = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.74), mat(0x4a3320, 0.7, 0.45)); chassis.position.y = 0.24;
          var bump = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.78), mat(0xc87533, 0.85, 0.35)); bump.position.y = 0.17;
          var mastGeo = new THREE.BoxGeometry(0.1, 1, 0.1); mastGeo.translate(0, 0.5, 0); var mast = new THREE.Mesh(mastGeo, mat(0xb5651d, 0.9, 0.3)); mast.position.set(0, 0.27, 0);
          var wheelG = new THREE.CylinderGeometry(0.13, 0.13, 0.09, 14); wheelG.rotateZ(Math.PI / 2); var wheels = new THREE.InstancedMesh(wheelG, mat(0x16130f, 0.3, 0.8), 4);
          var WP = [[-0.33, 0.13, -0.24], [0.33, 0.13, -0.24], [-0.33, 0.13, 0.24], [0.33, 0.13, 0.24]], wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), wsc = new THREE.Vector3(1, 1, 1), wp = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), roll = 0;
          [chassis, bump, mast, wheels].forEach(function (m) { m.userData.v8Skip = true; m.userData.noCollide = true; m.frustumCulled = false; rg.add(m); });
          function setWheels() { wq.setFromAxisAngle(AX, roll); for (var i = 0; i < 4; i++) { wp.set(WP[i][0], WP[i][1], WP[i][2]); wm.compose(wp, wq, wsc); wheels.setMatrixAt(i, wm); } wheels.instanceMatrix.needsUpdate = true; } setWheels();
          rg.add(G.robot.scene); G.robot.scene.position.set(0, base, 0); G.robot.scene.rotation.set(0, 0, 0);
          /* banks: centre-slot pose + one book instance each (single merged vertex-coloured codex geometry) */
          var UPY = new THREE.Vector3(0, 1, 0), bk = items.map(function (it) {
            var c = Math.cos(it.rot), sn = Math.sin(it.rot), lx = LS.x * SC, lz = LS.z * SC;
            var sx = it.x + c * lx + sn * lz, sz = it.z - sn * lx + c * lz, sy = LS.y * SC, yaw = it.rot + Math.PI;
            var fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;   /* robot forward / right in world */
            var ox = rx * dl.x + fx * dl.z, oz = rz * dl.x + fz * dl.z;
            return { it: it, sx: sx, sy: sy, sz: sz, q: new THREE.Quaternion().setFromAxisAngle(UPY, it.rot), x: sx - ox, z: sz - oz, yaw: yaw, lift: Math.max(0, sy - base - dl.y), ang: Math.atan2(sz - oz, sx - ox) };
          });
          var geos = [], cols = { black: 0x1c1a18, bronze: 0xc87533, screen: 0x2a6e86, cyan: 0x7fe9ff, steel: 0xb8bcc2 }; G.codex.scene.updateMatrixWorld(true);
          G.codex.scene.traverse(function (n) { if (!n.isMesh) return; var g = n.geometry.clone(); g.applyMatrix4(n.matrixWorld); var col = new THREE.Color(cols[n.material.name] != null ? cols[n.material.name] : 0xb5651d), a = new Float32Array(g.attributes.position.count * 3); for (var i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); geos.push(g.index ? g.toNonIndexed() : g); });
          var nP = 0; geos.forEach(function (g) { nP += g.attributes.position.count; }); var pa = new Float32Array(nP * 3), na = new Float32Array(nP * 3), ca = new Float32Array(nP * 3), o2 = 0;
          geos.forEach(function (g) { pa.set(g.attributes.position.array, o2 * 3); na.set(g.attributes.normal.array, o2 * 3); ca.set(g.attributes.color.array, o2 * 3); o2 += g.attributes.position.count; });
          var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(na, 3)); bg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
          var books = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.45, emissive: 0x6a3a10, emissiveIntensity: 0.6 }), bk.length); books.userData.v8Skip = true; books.userData.noCollide = true; books.frustumCulled = false; books.name = 'LibraryCentreBooks'; scene.add(books);
          var N = bk.length, has = [], E = [], shelfBank = 0, i;
          for (i = 0; i < N; i++) has.push(true); [3, 6, 9].forEach(function (b) { if (b < N) { has[b] = false; E.push(b); } }); shelfBank = 0;
          var Z = new THREE.Matrix4().makeScale(0, 0, 0), bm = new THREE.Matrix4(), bsc = new THREE.Vector3(1, 1, 1), bp = new THREE.Vector3(), shown = '';
          function refresh() { var key = '', b; for (b = 0; b < N; b++) key += (has[b] && b !== shelfBank) ? '1' : '0'; if (key === shown) return; shown = key;
            for (b = 0; b < N; b++) { if (key[b] === '1') { bp.set(bk[b].sx, bk[b].sy, bk[b].sz); bm.compose(bp, bk[b].q, bsc); books.setMatrixAt(b, bm); } else books.setMatrixAt(b, Z); } books.instanceMatrix.needsUpdate = true; }
          function moveShelf(b) { var B = bk[b]; G.shelf.scene.parent && G.shelf.scene.parent.remove(G.shelf.scene); scene.add(G.shelf.scene); G.shelf.scene.position.set(B.it.x, 0, B.it.z); G.shelf.scene.rotation.set(0, B.it.rot, 0); G.shelf.scene.scale.setScalar(SC); G.shelf.scene.updateMatrixWorld(true); }
          var tl = new THREE.Vector3(); lane.getWorldPosition(tl);
          var TERM = { x: tl.x, z: tl.z, yaw: lane.rotation.y, lift: 0 }, pose = { x: TERM.x, z: TERM.z, yaw: TERM.yaw, lift: 0 }, loc = 'term', drive = null, plan = { pick: null, ret: null }, jf = { picked: false, ret: false };
          function stopOf(l) { return l === 'term' ? TERM : { x: bk[l].x, z: bk[l].z, yaw: bk[l].yaw, lift: bk[l].lift }; }
          function wrap(a) { while (a > Math.PI) a -= 6.2831853; while (a < -Math.PI) a += 6.2831853; return a; }
          function startDrive(to) {
            var a = pose, b = stopOf(to), th0 = Math.atan2(a.z, a.x), th1 = Math.atan2(b.z, b.x), dth = wrap(th1 - th0), sg = dth >= 0 ? 1 : -1, r0 = Math.hypot(a.x, a.z), r1 = Math.hypot(b.x, b.z), rm = (r0 + r1) / 2, arc = Math.abs(dth) * rm;
            var yawT0 = Math.atan2(-Math.sin(th0) * sg, Math.cos(th0) * sg), yawT1 = Math.atan2(-Math.sin(th1) * sg, Math.cos(th1) * sg);
            var dA = Math.max(Math.abs(wrap(yawT0 - a.yaw)) / 2.4, a.lift / 0.9, 0.05), dB = Math.max(arc / 2.1, 0.05), dC = Math.max(Math.abs(wrap(b.yaw - yawT1)) / 2.4, b.lift / 0.9, 0.05);
            drive = { t: 0, a: a ? { x: a.x, z: a.z, yaw: a.yaw, lift: a.lift } : null, b: b, th0: th0, dth: dth, r0: r0, r1: r1, yawT0: yawT0, yawT1: yawT1, dA: dA, dB: dB, dC: dC, arc: arc, to: to };
          }
          function sm(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
          function stepDrive(dt) { var d = drive, t, u, th, r, ds = 0, prev = { x: pose.x, z: pose.z, yaw: pose.yaw }; d.t += dt; t = d.t;
            if (t < d.dA) { u = sm(t / d.dA); pose.yaw = d.a.yaw + wrap(d.yawT0 - d.a.yaw) * u; pose.lift = d.a.lift * (1 - u); pose.x = d.a.x; pose.z = d.a.z; roll += wrap(d.yawT0 - d.a.yaw) * 0.02 * sm((t) / d.dA); }
            else if (t < d.dA + d.dB) { u = sm((t - d.dA) / d.dB); th = d.th0 + d.dth * u; r = d.r0 + (d.r1 - d.r0) * u; pose.x = r * Math.cos(th); pose.z = r * Math.sin(th); pose.lift = 0; var sg = d.dth >= 0 ? 1 : -1; pose.yaw = Math.atan2(-Math.sin(th) * sg, Math.cos(th) * sg); ds = Math.hypot(pose.x - prev.x, pose.z - prev.z); roll -= ds / 0.13; }
            else if (t < d.dA + d.dB + d.dC) { u = sm((t - d.dA - d.dB) / d.dC); pose.x = d.b.x; pose.z = d.b.z; pose.yaw = d.yawT1 + wrap(d.b.yaw - d.yawT1) * u; pose.lift = d.b.lift * u; }
            else { pose.x = d.b.x; pose.z = d.b.z; pose.yaw = d.b.yaw; pose.lift = d.b.lift; loc = d.to; drive = null; }
            apply(); }
          function apply() { rg.position.set(pose.x, 0, pose.z); rg.rotation.y = pose.yaw; G.robot.scene.position.y = base + pose.lift; mast.scale.y = Math.max(0.05, base + pose.lift - 0.27); setWheels(); }
          function pickBank() { var c = [], b; for (b = 0; b < N; b++) if (has[b] && b !== shelfBank) c.push(b); var cur = loc === 'term' ? -1 : loc, far = c.filter(function (x) { return x !== cur; }); far = far.length ? far : c; return far[Math.floor(Math.random() * far.length)]; }
          roam = { rg: rg, bk: bk, update: function (dt) {
            var cur = sys.advance(0).archive, k = cur.phaseIndex, pr = cur.phaseProgress, kn = (k >= 0 && pr > 0.97) ? k + 1 : k, need;
            if (k < 0) { jf.picked = false; jf.ret = false; if (plan.pick == null) { plan.pick = pickBank(); plan.ret = null; } }
            if (k >= 4 && plan.ret == null) plan.ret = E.shift();
            need = (kn < 0 || kn <= 3) ? plan.pick : (kn <= 19 ? 'term' : plan.ret); if (need == null) need = loc;
            if (k >= 0 && k < 20) shelfBank = plan.pick; else if (k >= 20 && plan.ret != null) shelfBank = plan.ret;
            if (k >= 3 && !jf.picked && plan.pick != null) { jf.picked = true; has[plan.pick] = false; E.push(plan.pick); }
            if (k >= 20 && !jf.ret && plan.ret != null) { jf.ret = true; has[plan.ret] = true; }
            if (k < 0 && jf.ret) { }   /* codex stays shown in its bank while idle */
            if (k === 24 && pr > 0.97) plan.pick = null;
            if (!drive && loc !== need) startDrive(need);
            if (drive) stepDrive(dt);
            moveShelf(shelfBank); refresh();
            var ok = !drive && loc === need; roam.deg = (loc === 'term' ? 270 : bk[loc].ang * 57.29578 + 360) % 360; roam.bankIdx = plan.pick; roam.retIdx = plan.ret;
            return (ok || (k < 0 && kn < 0)) ? dt : 0; } };
          apply(); moveShelf(shelfBank); refresh(); window.WAYFARER.halcyon.roam = roam;
        }
        var lastBank = 0;
        return { lane: lane, sys: sys, update: function (dt) { if (!roam) { var HI = window.WAYFARER.halcyon && window.WAYFARER.halcyon.bankItems; if (HI && HI.length) { try { initRoam(HI, window.WAYFARER.halcyon.bankScale); } catch (e) { console.warn('halcyon roam', e); roam = false; } } } var adv = dt; if (roam) adv = roam.update(dt); var st = sys.advance(adv); ad.update(st); for (var i = 0; i < panels.length; i++) panels[i].update(st); if (audio) { try { audio.update(st); } catch (e) {} } } };
      });
    });
  }
  AFRAME.registerComponent('wf-halcyon-lane', { schema: { x: { default: 5.8 }, z: { default: 0 }, yaw: { default: 1.5707963 }, dropY: { default: 9.4 } },
    init: function () { var s = this, MOB = /iPhone|iPad|Android/i.test(navigator.userAgent); s.h = null; archive(s.el.sceneEl.object3D, { MOB: MOB, x: s.data.x, z: s.data.z, yaw: s.data.yaw, dropY: s.data.dropY }).then(function (h) { s.h = h; }).catch(function (e) { console.warn('halcyon archive', e); }); },
    tick: function (t, dt) { if (this.h) { try { this.h.update(Math.min(dt, 250) / 1000); } catch (e) { this.h = null; console.warn('halcyon archive update', e); } } } });
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { archive: archive });
})();
