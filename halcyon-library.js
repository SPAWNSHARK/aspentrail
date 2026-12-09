/* HALCYON LIBRARY (Dec 9, user: "the entire preexisting library needs to be changed out for the new techno books"; "swap the pillars for the new pillars").
   banks(scene, items): the Asset Kit archive shelf module (codex slots) replaces the painted bookcases; all bays merged per material NAME (6 draw calls for the whole ring).
   tubes(scene, slots, o): the Core's glass book-transport tubes as the Library pillars (instanced glass + bronze collars + one capsule with an amber book per tube).
   Static only apart from the capsules; nothing here uses real lights or shadows. */
(function () {
  var THREE = AFRAME.THREE; window.WAYFARER = window.WAYFARER || {};
  function mergeInto(group, byMat, prefix) {
    Object.keys(byMat).forEach(function (k) {
      var e = byMat[k], pos = [], nor = [], uv = [], idx = [], off = 0;
      e.geos.forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, u = gm.attributes.uv, j;
        for (j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); nor.push(nn.getX(j), nn.getY(j), nn.getZ(j)); uv.push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); }
        if (gm.index) for (j = 0; j < gm.index.count; j++) idx.push(gm.index.getX(j) + off); else for (j = 0; j < p.count; j++) idx.push(j + off); off += p.count; });
      var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mg.setIndex(idx); mg.computeBoundingSphere();
      var th = window.WAYFARER.halcyon.theme; if (th) { e.mat = e.mat.clone(); th(k, e.mat); } var m = new THREE.Mesh(mg, e.mat); m.userData.v8Skip = true; m.name = prefix + k; group.add(m); });
  }
  /* items: [{ x, z, rot (radians about Y, +z faces the room centre) }]  o: { scale: 2.2 } */
  function banks(scene, items, o) {
    o = o || {}; var S = o.scale || 2.2, group = new THREE.Group(); group.name = 'HalcyonLibraryBanks'; group.userData.wfNoBatch = true; scene.add(group);
    return new Promise(function (ok, no) { new THREE.GLTFLoader().load('models/halcyon/B_Robotic_Archive/archive_shelf_module.glb?v=1', ok, undefined, no); }).then(function (g) {
      var byMat = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(S, S, S), UP = new THREE.Vector3(0, 1, 0);
      g.scene.updateMatrixWorld(true);
      items.forEach(function (it) { Q.setFromAxisAngle(UP, it.rot); P.set(it.x, 0, it.z); M.compose(P, Q, SC);
        g.scene.traverse(function (n) { if (!n.isMesh) return; var gm = n.geometry.clone(); gm.applyMatrix4(M.clone().multiply(n.matrixWorld)); var key = n.material.name || 'm'; (byMat[key] = byMat[key] || { mat: n.material, geos: [] }).geos.push(gm); }); });
      mergeInto(group, byMat, 'bank_'); window.WAYFARER.halcyon.bankItems = items; window.WAYFARER.halcyon.bankScale = S; return group; });
  }
  /* slots: [{ x, z }]  o: { H: tube height, collars: [y...], r } -> { update(T) } */
  function tubes(scene, slots, o) {
    o = o || {}; var H = o.H || 4.9, R = o.r || 0.18, CY = o.collars || [0.2, 1.6, 3.3, 4.7], NT = slots.length, M = new THREE.Matrix4(), group = new THREE.Group(); group.name = 'HalcyonLibraryTubes'; group.userData.wfNoBatch = true; scene.add(group);
    var glass = new THREE.MeshStandardMaterial({ color: 0x8fc4d4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
        bronze = new THREE.MeshStandardMaterial({ color: 0x6a3c18, roughness: 0.32, metalness: 0.9 }), steel = new THREE.MeshStandardMaterial({ color: 0x5e3410, roughness: 0.3, metalness: 0.9 }),
        bookM = new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.5, metalness: 0.3, emissive: 0xffa23a, emissiveIntensity: 0.9 });
    var tu = new THREE.InstancedMesh(new THREE.CylinderGeometry(R, R, H, 14, 1, true), glass, NT), co = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.13, 14), bronze, NT * CY.length), ci = 0,
        capB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 12), steel, NT), capK = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.2, 0.05), bookM, NT);
    slots.forEach(function (s, n) { M.makeTranslation(s.x, H / 2, s.z); tu.setMatrixAt(n, M); CY.forEach(function (cy) { M.makeTranslation(s.x, cy, s.z); co.setMatrixAt(ci++, M); }); });
    [tu, co, capB, capK].forEach(function (m) { m.userData.v8Skip = true; m.frustumCulled = false; group.add(m); }); tu.userData.wfBody = true; tu.renderOrder = 2;
    var Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
    return { group: group, update: function (T) { for (var n = 0; n < NT; n++) {
      var u = 0.5 - 0.5 * Math.cos(T * (0.09 + (n % 5) * 0.025) * 6.283 + n * 1.7); u = u * u * (3 - 2 * u); var y = 0.5 + (H - 1.0) * u;
      P.set(slots[n].x, y, slots[n].z); Q.set(0, 0, 0, 1); M.compose(P, Q, SC); capB.setMatrixAt(n, M); Q.setFromAxisAngle(UP, Math.atan2(slots[n].x, slots[n].z)); M.compose(P, Q, SC); capK.setMatrixAt(n, M); }
      capB.instanceMatrix.needsUpdate = true; capK.instanceMatrix.needsUpdate = true; } };
  }

  /* ---- BOOKBOT (step 2): a massive ceiling gantry on a rail ring under the dome; a 2-link arm hangs from it, fetches a book from a bank, carries it to the floor terminal (and back).
     Full ring, one bot. All parts are noCollide (they move); everything sits above head height except the arm when it works a bank/terminal. ~13 draw calls. */
  function geoBox(w, h, d, x, y, z) { var g = new THREE.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return g.toNonIndexed(); }
  function geoCyl(r, len, x, y, z, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 14); g.rotateX(Math.PI / 2); g.translate(x || 0, y || 0, z || 0); return g.toNonIndexed(); }  /* axis along z */
  function geoMerge(list) { var n = 0, i; list.forEach(function (g) { n += g.attributes.position.count; });
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), o = 0; list.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    var m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.computeBoundingSphere(); return m; }
  function bookbot(scene, o) {
    o = o || {}; var RR = o.railR || 8.4, RY = o.railY || 4.92, K = o.scale || 1.3, L1 = 2.4, L2 = 2.4, SH = -0.6, BY = RY - 0.65, banks = o.bankDegs || [10, 50, 130, 170, 240, 280, 320], term = o.terminal || { x: 5.8, z: -1.11, y: 1.7 };
    var root = new THREE.Group(); root.name = 'HalcyonBookbot'; root.userData.wfNoBatch = true; scene.add(root);
    var steel = new THREE.MeshStandardMaterial({ color: 0x7a4410, roughness: 0.42, metalness: 0.55 }), bronze = new THREE.MeshStandardMaterial({ color: 0x5e3410, roughness: 0.32, metalness: 0.9 }),
        amber = new THREE.MeshBasicMaterial({ color: 0xffb060, toneMapped: false }), bookM = new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.5, metalness: 0.3, emissive: 0xffa23a, emissiveIntensity: 0.9 }),
        railM = new THREE.MeshStandardMaterial({ color: 0x4a2810, roughness: 0.35, metalness: 0.85 });
    function mk(geo, mat, parent) { var m = new THREE.Mesh(geo, mat); m.userData.v8Skip = true; m.userData.noCollide = true; m.frustumCulled = false; parent.add(m); return m; }
    /* rails: two parallel tubes + hangers, instanced */
    var tor = new THREE.TorusGeometry(RR, 0.1, 8, 128); tor.rotateX(Math.PI / 2); var rails = new THREE.InstancedMesh(tor, railM, 2), M = new THREE.Matrix4();
    [[RR - 0.3, 0], [RR + 0.3, 1]].forEach(function (q) { var s = q[0] / RR; M.makeScale(s, 1, s); M.setPosition(0, RY, 0); rails.setMatrixAt(q[1], M); });
    rails.userData.v8Skip = rails.userData.noCollide = true; rails.frustumCulled = false; root.add(rails);
    var NH = 24, hang = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.14, 0.16), railM, NH), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
    for (var i = 0; i < NH; i++) { var t = i / NH * 6.2832; P.set(RR * Math.cos(t), RY + 0.02, RR * Math.sin(t)); Q.setFromAxisAngle(UP, -t); M.compose(P, Q, S1); hang.setMatrixAt(i, M); }
    hang.userData.v8Skip = hang.userData.noCollide = true; hang.frustumCulled = false; root.add(hang);
    /* carriage (local x = radial outward, z = tangential): 3 merged meshes */
    var bot = new THREE.Group(); root.add(bot); bot.position.y = BY; bot.scale.setScalar(K);
    var cs = [geoBox(1.5, 0.5, 2.6, 0, 0, 0), geoBox(1.1, 0.3, 1.7, 0, -0.3, 0), geoCyl(0.55, 0.25, 0, -0.5, 0, 20)]; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { cs.push(geoBox(0.5, 0.18, 0.5, a * 0.55, 0.22, b * 1.0)); }); });
    mk(geoMerge(cs), steel, bot);
    mk(geoMerge([geoBox(0.1, 0.38, 2.7, 0.78, 0, 0), geoBox(0.1, 0.38, 2.7, -0.78, 0, 0), geoBox(1.3, 0.1, 0.12, 0, -0.26, 1.35), geoBox(1.3, 0.1, 0.12, 0, -0.26, -1.35), geoCyl(0.62, 0.1, 0, -0.5, 0, 20)]), bronze, bot);
    mk(geoMerge([geoBox(0.05, 0.07, 2.2, 0.83, -0.12, 0), geoBox(0.05, 0.07, 2.2, -0.83, -0.12, 0), geoBox(0.4, 0.1, 0.06, 0, -0.5, 0.86), geoBox(0.4, 0.1, 0.06, 0, -0.5, -0.86)]), amber, bot);
    /* arm: shoulder pivot under the turret; upper arm and forearm sit in different z planes so the folded arm passes side by side */
    var sh = new THREE.Group(); sh.position.y = SH; bot.add(sh);
    mk(geoMerge([geoCyl(0.34, 0.95, 0, 0, 0, 16), geoBox(L1, 0.4, 0.34, L1 / 2, 0, -0.22)]), steel, sh);
    mk(geoMerge([geoBox(L1 * 0.8, 0.07, 0.07, L1 * 0.5, 0.3, -0.22), geoBox(0.5, 0.52, 0.4, 0.3, 0, -0.22)]), bronze, sh);
    var el = new THREE.Group(); el.position.x = L1; sh.add(el);
    mk(geoMerge([geoCyl(0.28, 0.95, 0, 0, 0, 16), geoBox(L2, 0.34, 0.3, L2 / 2, 0, 0.22)]), steel, el);
    mk(geoMerge([geoBox(L2 * 0.75, 0.06, 0.06, L2 * 0.5, 0.26, 0.22), geoCyl(0.14, 1.05, 0, 0, 0, 12)]), bronze, el);
    var clawG = geoBox(0.55, 0.1, 0.07, 0.28, 0, 0), cl1 = mk(clawG, steel, el), cl2 = mk(clawG, steel, el); cl1.position.x = cl2.position.x = L2; var bk = mk(new THREE.BoxGeometry(0.34, 0.46, 0.08), bookM, el); bk.visible = false;
    /* motion */
    var seed = o.seed || 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var st_sync, STOW = { p1: -3.28, p2: 3.45 }, TANG = Math.atan2(term.z, term.x), TR = Math.hypot(term.x, term.z);
    function sm(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
    function ik(tx, ty) { tx /= K; ty /= K; var d = Math.max(0.6, Math.min(L1 + L2 - 0.03, Math.hypot(tx, ty))), a = Math.atan2(ty, tx), B = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), best = null;
      [-B, B].forEach(function (db) { var p1 = a + db, ex = L1 * Math.cos(p1), ey = L1 * Math.sin(p1), ok = RR + K * ex < 10.2 && RR + K * ex > 4; var sc = (ok ? 0 : 100) + ey; if (!best || sc < best.sc) best = { sc: sc, p1: p1, ex: ex, ey: ey }; });
      return { p1: best.p1, p2: Math.atan2(ty - best.ey, tx - best.ex) - best.p1 }; }
    var st = { ang: TANG + 0.32, p1: STOW.p1, p2: STOW.p2, grip: 0, carry: false, q: [], k: 0, step: null, u: 0, fromA: 0, toA: 0, fromP: STOW, toP: STOW, fromG: 0, toG: 0, dir: 0 };
    var ORDER = ['scan', 'reach_shelf', 'grasp', 'withdraw', 'to_terminal', 'open_upper', 'release_upper', 'load_upper', 'close_upper', 'descend', 'open_lower', 'unload_reader', 'verify', 'reload_lower', 'close_lower', 'ascend', 'reopen_upper', 'receive_upper', 'regrasp', 'seal_upper', 'return_shelf', 'reach_return', 'release_shelf', 'reshelve', 'rest'];
    st_sync = { on: false, seq: 0, ph: 'rest', replan: false };
    window.addEventListener('wf-halcyon-phase', function (e) { var ph = e.detail && e.detail.phase; if (!ph) return; if (ph === 'scan') st_sync.seq++; st_sync.ph = ph; if (!st_sync.on) { st_sync.on = true; st_sync.replan = true; } });
    function gateOk(g) { return st_sync.seq > g.seq || (st_sync.seq === g.seq && ORDER.indexOf(st_sync.ph) >= ORDER.indexOf(g.name)); }
    function rb(idx, f) { var r = window.WAYFARER.halcyon.roam, i = r && r[idx]; if (!r || i == null || !r.bk[i]) return null; return r.bk[i][f]; }
    function planSync() { var near = banks.filter(function (d) { return Math.abs(angDiff(TANG, d * Math.PI / 180)) < 1.7; }); if (!near.length) near = banks; var seq = st_sync.seq + 1, bd = near[Math.floor(rnd() * near.length)] + (rnd() - 0.5) * 12, bAng = bd * Math.PI / 180, by1 = 0.9 + rnd() * 2.8, by2 = 0.9 + rnd() * 2.8,
        bp1 = ik(9.65 - RR, by1 - (BY + K * SH)), bp2 = ik(9.65 - RR, by2 - (BY + K * SH)), tp = ik(TR - RR, term.y - (BY + K * SH)), G = function (n) { return { t: 'gate', g: { name: n, seq: seq } }; };
      st.q = [{ t: 'move', ang: bAng, angFn: function () { return rb('bankIdx', 'ang'); } }, { t: 'reach', pose: bp1, poseFn: function () { return ik(9.65 - RR, rb('bankIdx', 'sy') - (BY + K * SH)); } }, { t: 'hold', d: 0.4 }, { t: 'grip', g: 1, carry: true }, { t: 'hold', d: 0.3 }, { t: 'stow' }, { t: 'move', ang: TANG }, { t: 'reach', pose: tp }, G('load_upper'),
        { t: 'grip', g: 0, carry: false }, { t: 'hold', d: 0.4 }, { t: 'stow' }, G('ascend'), { t: 'reach', pose: tp }, G('regrasp'), { t: 'grip', g: 1, carry: true }, { t: 'hold', d: 0.3 }, { t: 'stow' },
        { t: 'move', ang: bAng, angFn: function () { return rb('retIdx', 'ang'); } }, { t: 'reach', pose: bp2, poseFn: function () { return ik(9.65 - RR, rb('retIdx', 'sy') - (BY + K * SH)); } }, { t: 'hold', d: 0.4 }, { t: 'grip', g: 0, carry: false }, { t: 'hold', d: 0.3 }, { t: 'stow' }]; st.k = 0; st.step = null; }
    function plan() { if (st_sync.on) return planSync(); var bankFirst = st.dir++ % 2 === 0, bd = banks[Math.floor(rnd() * banks.length)] + (rnd() - 0.5) * 12, bAng = bd * Math.PI / 180, by = 0.9 + rnd() * 2.8;
      var bankPose = ik(9.65 - RR, by - (BY + K * SH)), termPose = ik(TR - 0.05 - RR + 0.0, term.y - (BY + K * SH)); termPose = ik((TR - RR) * 1.0, term.y - (BY + K * SH));
      var A = bankFirst ? { ang: bAng, pose: bankPose } : { ang: TANG, pose: termPose }, B = bankFirst ? { ang: TANG, pose: termPose } : { ang: bAng, pose: bankPose };
      st.q = [{ t: 'move', ang: A.ang }, { t: 'reach', pose: A.pose }, { t: 'hold', d: 0.5 }, { t: 'grip', g: 1, carry: true }, { t: 'hold', d: 0.4 }, { t: 'stow' }, { t: 'move', ang: B.ang }, { t: 'reach', pose: B.pose }, { t: 'hold', d: 0.5 }, { t: 'grip', g: 0, carry: false }, { t: 'hold', d: 0.4 }, { t: 'stow' }]; st.k = 0; st.step = null; }
    function angDiff(a, b) { var d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; }
    function begin(s) { if (s.angFn) { var a = s.angFn(); if (a != null) s.ang = a; } if (s.poseFn) { try { var pz = s.poseFn(); if (pz && isFinite(pz.p1)) s.pose = pz; } catch (e) {} } st.u = 0; st.fromA = st.ang; st.fromP = { p1: st.p1, p2: st.p2 }; st.fromG = st.grip; s.dur = 1;
      if (s.t === 'move') { s.dA = angDiff(st.ang, s.ang); s.dur = Math.max(2.2, Math.abs(s.dA) / (st_sync.on ? 0.32 : 0.2)); } else if (s.t === 'reach' || s.t === 'stow') s.dur = 2.6; else if (s.t === 'grip') { s.dur = 0.8; if (s.carry) bk.visible = true; } else s.dur = s.d; }
    var tmpM = new THREE.Matrix4();
    function apply() { bot.position.set(RR * Math.cos(st.ang), BY, RR * Math.sin(st.ang)); bot.rotation.y = -st.ang; sh.rotation.z = st.p1; el.rotation.z = st.p2; var gap = 0.3 - 0.2 * st.grip; cl1.position.z = 0.22 + gap; cl2.position.z = 0.22 - gap; bk.position.set(L2 + 0.38, 0, 0.22); }
    plan(); apply();
    return { group: root, state: st, update: function (T, dt) { dt = Math.min(dt || 0.016, 0.1); if (!st.step) { if (st.k >= st.q.length || st_sync.replan) { st_sync.replan = false; plan(); } st.step = st.q[st.k++]; begin(st.step); }
      if (st.step.t === 'gate') { if (gateOk(st.step.g)) st.step = null; apply(); return; }
      var s = st.step; st.u += dt / s.dur; var e = sm(st.u);
      if (s.t === 'move') st.ang = st.fromA + s.dA * e; else if (s.t === 'reach') { st.p1 = st.fromP.p1 + (s.pose.p1 - st.fromP.p1) * e; st.p2 = st.fromP.p2 + (s.pose.p2 - st.fromP.p2) * e; }
      else if (s.t === 'stow') { st.p1 = st.fromP.p1 + (STOW.p1 - st.fromP.p1) * e; st.p2 = st.fromP.p2 + (STOW.p2 - st.fromP.p2) * e; } else if (s.t === 'grip') st.grip = st.fromG + (s.g - st.fromG) * e;
      if (st.u >= 1) { if (s.t === 'grip' && !s.carry) bk.visible = false; st.step = null; }
      apply(); } };
  }
  AFRAME.registerComponent('wf-halcyon-libtick', { tick: function (t, dt) { if (window.__libTubes) window.__libTubes.update(t / 1000); if (window.__libBot) window.__libBot.update(t / 1000, dt / 1000); if (window.__libSky) window.__libSky.uniforms.clock.value = t / 1000; } });
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { banks: banks, tubes: tubes, bookbot: bookbot });
})();
