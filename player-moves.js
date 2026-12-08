// SS Wayfarer — PLAYER MOVES (step 11, Dec 4). Layered on the one existing avatar (avatar.js) and movement motor (mobile.js):
// nothing here moves the player or changes collision. It adds
//   · crouch (C / button) and jump (Space / button): body clips plus an offset on the view lens only
//   · interact: reach / use / pick-up clips when you tap something close
//   · first-person weapon view: the equipped gun with the captain's arms, drawn over the room
//   · two-hand grip for the plasma carbine (first person and third person)
// Load after avatar.js. avatar.js calls pre() / blend() / post() from its tick.
(function () {
  'use strict';
  var THREE = AFRAME.THREE, W = window.WAYFARER = window.WAYFARER || {};
  var S = { crouch: false, c: 0, jt: -1, jy: 0, it: -1, kind: 'ConsoleUse', last: 0, dt: 0.016, av: null, ap: 0, ae: 0, dir: new THREE.Vector3(0, 0, -1) };
  var JUMP = 0.58, HOP = 0.34, DUR = { ConsoleUse: 1.2, DoorInteract: 0.8, PickUp: 1.2 };
  var GRIP = { sidearm: [0, -0.045, -0.04], rifle: [0, -0.035, -0.045], scatter: [0, -0.035, -0.02], marksman: [0, -0.035, -0.02], launcher: [0, -0.035, -0.02] }, FORE = [0, -0.045, 0.14], LONG = { rifle: 1, scatter: 1, marksman: 1, launcher: 1 };
  var btnC, btnJ, saved = [], vm = null;

  function blocked() {
    var B = document.body, sc = S.av && S.av.el;
    if (W.frozen || (S.av && S.av.scripted) || (sc && sc.is('vr-mode'))) return true;
    if (B.classList.contains('reading') || B.classList.contains('wf-cine') || B.classList.contains('wf-seated')) return true;
    return !!(window.WF_COMBAT && WF_COMBAT.blocked && WF_COMBAT.blocked());
  }
  function setCrouch(on) { if (on && blocked()) return; S.crouch = !!on; paintButtons(); }
  function jump() { if (S.jt >= 0 || blocked()) return; if (S.crouch) { setCrouch(false); return; } S.jt = 0; if (window.WF_SOUND && WF_SOUND.step) WF_SOUND.step(); }
  function interact(kind) { if (S.it >= 0 || blocked() || (W.interaction && W.interaction.active())) return false; S.kind = DUR[kind] ? kind : 'ConsoleUse'; S.it = 0; return true; }
  function env01(t, d, inT, outT) { if (t < 0) return 0; return Math.max(0, Math.min(1, t / inT, (d - t) / outT)); }
  function interactW() { return S.it < 0 ? 0 : env01(S.it, DUR[S.kind], 0.18, 0.25); }

  // ───────── per frame, before the avatar poses itself ─────────
  function pre(a) {
    S.av = a;
    for (var i = saved.length - 1; i >= 0; i--) { saved[i][0].quaternion.copy(saved[i][1]); if (saved[i][2]) saved[i][0].position.copy(saved[i][2]); }   // undo last frame's grip pose (the mixer does not rewrite unchanged bones)
    saved.length = 0; if (vm) vm.root.visible = false;
    var now = performance.now(), s = Math.min(0.05, S.last ? (now - S.last) / 1000 : 0.016); S.last = now; S.dt = s;
    var off = blocked(); if (off && (W.frozen || a.scripted)) { S.crouch = false; S.jt = -1; S.it = -1; }
    S.c += ((S.crouch ? 1 : 0) - S.c) * Math.min(1, s * 9); if (S.c < 0.002 && !S.crouch) S.c = 0;
    if (S.jt >= 0) { S.jt += s; var u = S.jt / JUMP; if (u >= 1) { S.jt = -1; S.jy = 0; if (window.WF_SOUND && WF_SOUND.step) WF_SOUND.step(); } else S.jy = 4 * HOP * u * (1 - u); } else S.jy = 0;
    if (S.it >= 0) { S.it += s; if (S.it >= DUR[S.kind] || (a.speed > 1.2 && S.it > 0.25)) S.it = -1; }
  }

  // ───────── body clips (third person): returns the share taken from idle / walk / run ─────────
  function action(a, name, legs) {
    var K = a.kit, key = name + (legs ? ':legs' : ''), M = K.moves || (K.moves = {});
    if (M[key] !== undefined) return M[key];
    var c = THREE.AnimationClip.findByName(K.clips, name); if (!c) return (M[key] = null);
    c = c.clone(); c.name = 'move_' + key; if (legs) c.tracks = c.tracks.filter(function (t) { return !/(arm|hand)_[LR]/.test(t.name); });
    var act = K.mx.clipAction(c); if (name !== 'CrouchWalk') { act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; }
    return (M[key] = act);
  }
  function drive(act, w, time, rate) { if (!act) return; if (!act.isScheduled()) act.reset().play(); act.enabled = true; act.setEffectiveWeight(w); if (time === null) act.setEffectiveTimeScale(rate); else { act.setEffectiveTimeScale(0); act.time = time; } }
  function blend(a) {
    var K = a.kit; if (!K || !K.clips) return 0;
    if (K.moves) for (var k in K.moves) if (K.moves[k]) K.moves[k].setEffectiveWeight(0);
    var armed = !!a.holdAct && (a.hw || 0) > 0.5;
    var jw = env01(S.jt, JUMP, 0.08, 0.14), cw = S.c * (1 - jw), iw = interactW() * (1 - S.c) * (1 - jw);
    if (jw > 0) { var j = action(a, 'Jump', armed); if (j) drive(j, jw, Math.min(j.getClip().duration - 1e-3, S.jt / JUMP * j.getClip().duration)); else jw = 0; }
    if (cw > 0) {
      var mk = Math.min(1, (a.speed || 0) / 0.9), st = action(a, 'Crouch', armed), mv = action(a, 'CrouchWalk', armed);
      if (!mv) mk = 0;
      if (st) drive(st, cw * (1 - mk), st.getClip().duration - 1e-3); if (mv) drive(mv, cw * mk, null, Math.max(0.6, Math.min(2, (a.speed || 0) / 1.1)));
      if (!st && !mv) cw = 0;
    }
    if (iw > 0) { var it = action(a, S.kind, false); if (it) { drive(it, iw, Math.min(it.getClip().duration - 1e-3, S.it / DUR[S.kind] * it.getClip().duration)); if (a.holdAct) a.holdAct.setEffectiveWeight((a.hw || 0) * (1 - iw)); } else iw = 0; }
    return Math.min(1, jw + cw + iw);
  }

  // ───────── two-hand grip on the third-person body ─────────
  function wp(o) { return o.getWorldPosition(new THREE.Vector3()); }
  function aim(j, end, target, w) {
    j.updateWorldMatrix(true, true); var p = wp(j), u = wp(end).sub(p), v = target.clone().sub(p); if (u.lengthSq() < 1e-8 || v.lengthSq() < 1e-8) return;
    var d = new THREE.Quaternion().setFromUnitVectors(u.normalize(), v.normalize()), par = j.parent.getWorldQuaternion(new THREE.Quaternion()), loc = par.clone().invert().multiply(d).multiply(par);
    j.quaternion.premultiply(new THREE.Quaternion().slerp(loc, w));
  }
  // Raised carbine: the right hand comes in front of the chest, the gun is levelled along the body's facing, the left hand takes the foregrip.
  function reachTo(upper, fore, hand, target, w) {
    var q0 = upper.quaternion.clone(), q1 = fore.quaternion.clone();
    for (var i = 0; i < 9; i++) { aim(fore, hand, target, 0.8); aim(upper, hand, target, 0.8); }
    var s0 = upper.quaternion.clone(), s1 = fore.quaternion.clone(); saved.push([upper, q0], [fore, q1]);
    upper.quaternion.copy(q0).slerp(s0, w); fore.quaternion.copy(q1).slerp(s1, w); upper.updateWorldMatrix(true, true);
  }
  // AIM RAISE (Dec 8, user: like the ME2 loadout): tapping the target button swings the weapon up from the low-ready carry
  // to the shoulder, pointing where the camera looks, with a small settle at the end. Long guns use both hands, the sidearm one.
  function aimEase(dt) {
    var C = window.WF_COMBAT, want = C && C.precise ? 1 : 0;   // the target button (precision aim); C.aiming() is true whenever a weapon is drawn
    S.ap = Math.max(0, Math.min(1, S.ap + (want ? dt / 0.42 : -dt / 0.3)));
    var t = S.ap, k = 1.35; S.ae = want ? 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2) : t * t * (3 - 2 * t);   // out-back on the raise, smooth on the lower
  }
  /* Holstered / lowered (3rd person): the gun is stowed instead of dangling from the hand: long guns slung across the back, the sidearm on the right hip.
     Blends with the hold weight, so it slides away as the arms come up and returns as they drop. */
  function stowGun(a, ar) {
    var id = ar && ar.active; if (!id || !GRIP[id] || !a.bones) return;
    var sw = 1 - Math.min(1, (a.hw || 0) * 2); if (sw < 0.02) return;
    var chest = a.bones.get('chest'), gun = ar.items.get(id); if (!chest || !gun || !gun.parent) return;
    var root = a.J.root; root.updateWorldMatrix(true, true);
    var rq = root.getWorldQuaternion(new THREE.Quaternion()), long_ = !!LONG[id], c = wp(chest);
    var off = long_ ? new THREE.Vector3(-0.03, -0.02, 0.2) : new THREE.Vector3(0.22, -0.42, 0.02);
    var eu = long_ ? new THREE.Euler(-Math.PI / 2 + 0.25, 0, 0.35, 'YXZ') : new THREE.Euler(Math.PI / 2 - 0.1, 0, 0, 'YXZ');
    var qW = rq.clone().multiply(new THREE.Quaternion().setFromEuler(eu)), pW = off.applyQuaternion(rq).add(c);
    var sc = gun.getWorldScale(new THREE.Vector3()), M = new THREE.Matrix4().compose(pW, qW, sc);
    gun.parent.updateWorldMatrix(true, false);
    var L = gun.parent.matrixWorld.clone().invert().multiply(M), p = new THREE.Vector3(), q = new THREE.Quaternion(), s2 = new THREE.Vector3(); L.decompose(p, q, s2);
    saved.push([gun, gun.quaternion.clone(), gun.position.clone()]);
    gun.quaternion.slerp(q, sw); gun.position.lerp(p, sw);
  }
  function gripBody(a, ar) {
    var id = ar && ar.active; if (!id || !GRIP[id] || !a.bones) return;
    if (window.WF_COMBAT && WF_COMBAT.reloadProgress() >= 0) return;   // reload: let the cell-swap clip move the arms
    var long_ = !!LONG[id], aw = S.ae; if (!long_ && aw < 0.02) return;
    var w = Math.min(1, a.hw || 0) * (1 - interactW()); if (!long_) w *= Math.min(1, aw); if (w < 0.03) return;
    var B = function (n) { return a.bones.get(n); }, uL = B('upper_arm_L'), fL = B('forearm_L'), hL = B('hand_L'), uR = B('upper_arm_R'), fR = B('forearm_R'), hR = B('hand_R'), chest = B('chest'), gun = ar.items.get(id);
    if (!uL || !fL || !hL || !uR || !fR || !hR || !chest || !gun) return;
    var root = a.J.root; root.updateWorldMatrix(true, true);
    var rq = root.getWorldQuaternion(new THREE.Quaternion()), c = wp(chest), ak = long_ ? aw : 1;
    var lowP = new THREE.Vector3(0.12, -0.06, -0.2), aimP = new THREE.Vector3(0.14, 0.09, -0.4);   // body forward is −Z
    var right = lowP.lerp(aimP, ak).applyQuaternion(rq).add(c);
    reachTo(uR, fR, hR, right, w);
    var gqLow = rq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + 0.2, 0, 'YXZ')));   // muzzle forward, angled slightly across the body
    var z = S.dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    var gqAim = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    var gq = gqLow.slerp(gqAim, Math.max(0, Math.min(1.08, ak)));
    var hq = hR.getWorldQuaternion(new THREE.Quaternion()), local = hq.invert().multiply(gq), hs = hR.getWorldScale(new THREE.Vector3()).x || 1;
    saved.push([gun, gun.quaternion.clone(), gun.position.clone()]);
    gun.quaternion.slerp(local, w);
    gun.position.lerp(new THREE.Vector3(-GRIP[id][0], -GRIP[id][1], -GRIP[id][2]).multiplyScalar(gun.scale.x / hs).applyQuaternion(gun.quaternion), w);
    gun.updateWorldMatrix(true, true);
    if (!long_) { root.updateWorldMatrix(true, true); return; }
    var target = gun.localToWorld(new THREE.Vector3(FORE[0] + 0.03, FORE[1], FORE[2]));
    reachTo(uL, fL, hL, target, w); root.updateWorldMatrix(true, true);
    S.gripError = wp(hL).distanceTo(gun.localToWorld(new THREE.Vector3(FORE[0] + 0.03, FORE[1], FORE[2])));
  }

  // ───────── first-person weapon view ─────────
  // Drawn last: the viewmodel sits in the transparent pass behind a depth clear, so walls never cut into it.
  function overlay(m) { var c = m.clone(); c.transparent = true; c.opacity = 1; c.depthWrite = true; c.depthTest = true; c.fog = false; if (c.metalness !== undefined) { c.metalness = Math.min(c.metalness, 0.45); if (c.emissive && c.emissive.getHex() === 0) { c.emissive.copy(c.color).multiplyScalar(0.22); } } return c; }
  function top(mesh) { mesh.renderOrder = 10001; mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.noCollide = true; mesh.userData.v8Skip = true; mesh.userData.wfNoBatch = true; mesh.raycast = function () {}; return mesh; }
  function weaponCopy(src) {   // one mesh per material (the carbine is 22 parts)
    var by = new Map(), inv, out = new THREE.Group();
    src.updateWorldMatrix(true, true); inv = src.matrixWorld.clone().invert();
    src.traverse(function (o) {
      if (!o.isMesh) return; var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (!g.attributes.normal) g.computeVertexNormals();
      g.computeBoundingBox(); if (g.boundingBox.max.z < -0.25) { g.dispose(); return; }   // the butt plate sits at your shoulder, out of view
      var m = [].concat(o.material)[0], e = by.get(m); if (!e) by.set(m, e = { p: [], n: [] }); e.p.push(g.attributes.position.array); e.n.push(g.attributes.normal.array); g.dispose();
    });
    function join(list) { var len = 0, k = 0; list.forEach(function (x) { len += x.length; }); var r = new Float32Array(len); list.forEach(function (x) { r.set(x, k); k += x.length; }); return r; }
    by.forEach(function (e, m) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(join(e.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(join(e.n), 3)); out.add(top(new THREE.Mesh(g, overlay(m)))); });
    out.userData.muzzle = muzzleOf(out);
    return out;
  }
  function muzzleOf(g) {   // centre of the barrel tip, in the gun model's own space (+Z = forward)
    var max = -1e9, v = new THREE.Vector3(), pts = []; g.children.forEach(function (m) { var p = m.geometry.attributes.position; for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); pts.push(v.x, v.y, v.z); if (v.z > max) max = v.z; } });
    var x = 0, y = 0, n = 0; for (var k = 0; k < pts.length; k += 3) if (pts[k + 2] > max - 0.015) { x += pts[k]; y += pts[k + 1]; n++; }
    return new THREE.Vector3(n ? x / n : 0, n ? y / n : 0, n ? max : 0.4);
  }
  // LASER SIGHT (Dec 5, user): a red beam from the barrel to whatever sits under the crosshair.
  var ray = new THREE.Raycaster(), solid = [], solidAt = 0, aimD = 30, aimAt = 0, lz = null, muzzles = {}, wl = null;
  function aimDist(a, cam3) {
    var now = performance.now(); if (now - aimAt < 170) return aimD; aimAt = now;
    var sc = a.el.sceneEl.object3D;
    if (now - solidAt > 2500) { solidAt = now; solid = []; sc.traverseVisible(function (o) { if (!o.isMesh || o.isSkinnedMesh || o.userData.wfLaser) return; for (var p = o; p; p = p.parent) if (p === a.J.root || p.name === 'ViewModel') return; var m = [].concat(o.material)[0]; if (!m || !m.visible || m.colorWrite === false || (m.transparent && m.opacity < 0.3)) return; solid.push(o); }); }
    var o = cam3.getWorldPosition(new THREE.Vector3()), d = cam3.getWorldDirection(new THREE.Vector3()), body = a.J.root.getWorldPosition(new THREE.Vector3()); body.y = o.y;
    ray.set(o, d); ray.near = Math.min(6, o.distanceTo(body) + 0.3); ray.far = 40; ray.camera = cam3;
    var h = []; try { h = ray.intersectObjects(solid, false); } catch (e) {}
    aimD = h.length ? Math.max(0.6, h[0].distance) : 40; return aimD;
  }
  function laserParts(world) {
    var mat = new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, fog: false });
    var beam = limb(0.0018, 0.0045, mat), dot = top(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat));
    if (world) { beam.renderOrder = dot.renderOrder = 999; dot.material = mat.clone(); dot.material.depthTest = false; }   /* the Captain's own head covers the aim point: keep the dot on top */
    beam.userData.wfLaser = dot.userData.wfLaser = true; return { beam: beam, dot: dot };
  }
  function laserSet(P, from, to, d) { span(P.beam, from, to); P.dot.position.copy(to); P.dot.scale.setScalar(0.0075 * Math.max(1, d)); P.beam.visible = P.dot.visible = true; }
  function laserOff(P) { if (P) P.beam.visible = P.dot.visible = false; }
  function worldLaser(a, cam3, third) {   // 3rd person: from the held gun in the Captain's hand
    var C = window.WF_COMBAT, ar = C && C.runtime && C.runtime(), id = ar && ar.active && GRIP[ar.active] ? ar.active : null, src = id && ar.items.get(id);
    if (!third || !src || !(C.aiming && C.aiming()) || blocked() || C.reloadProgress() >= 0) { laserOff(wl); if (third) lz = null; return; }
    var sc = a.el.sceneEl.object3D; if (!wl) { wl = laserParts(true); sc.add(wl.beam, wl.dot); }
    if (!muzzles[id]) muzzles[id] = weaponCopy(src).userData.muzzle;
    var d = aimDist(a, cam3), to = cam3.getWorldPosition(new THREE.Vector3()).addScaledVector(cam3.getWorldDirection(new THREE.Vector3()), d);
    src.updateWorldMatrix(true, false); var from = src.localToWorld(muzzles[id].clone());
    laserSet(wl, from, to, from.distanceTo(to)); lz = { from: from, dist: d };
  }
  function limb(r0, r1, mat) { var g = new THREE.CylinderGeometry(r1, r0, 1, 10, 1); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return top(new THREE.Mesh(g, mat)); }   // unit length along +Z
  // ARMS (Dec 5, user: "q-tip looking"): shaped sleeves, an armoured gauntlet and a gloved hand with jointed fingers. Merged per material.
  var UPL = 0.37, FOL = 0.37, HS = 1.22, ZV = new THREE.Vector3(0, 0, 1);
  function merged(list, mat) {
    var p = [], n = []; list.forEach(function (g) { var q = g.index ? g.toNonIndexed() : g; p.push.apply(p, q.attributes.position.array); n.push.apply(n, q.attributes.normal.array); });
    var out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return top(new THREE.Mesh(out, mat));
  }
  function lathe(prof) { return new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 14).rotateX(Math.PI / 2); }   // [radius, distance along +Z]
  function boxG(w, h, d, x, y, z, rz) { var g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); return g.translate(x, y, z); }
  function ringG(r, t, z) { return new THREE.TorusGeometry(r, t, 6, 18).translate(0, 0, z); }
  function jointed(pts, r) {   // a finger: tapered capsule segments through the points
    return pts.slice(1).map(function (q, i) { var a = new THREE.Vector3().fromArray(pts[i]), d = new THREE.Vector3().fromArray(q).sub(a), l = d.length(), k = r * (1 - i * 0.12); var g = new THREE.CapsuleGeometry(k, l, 3, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(a.x + d.x * l / 2, a.y + d.y * l / 2, a.z + d.z * l / 2); });
  }
  // Hand shapes in gun space (+Z muzzle, +Y up, −X = your right). Origin = the point being held.
  function handShape(kind) {
    var glove = [], plate = [], wrist;
    function f(pts, r) { glove.push.apply(glove, jointed(pts, r || 0.0138)); }
    if (kind === 'grip') {          // trigger hand: palm outside the grip, index along the trigger, three fingers round the front
      wrist = [-0.036, -0.022, -0.07];
      glove.push.apply(glove, jointed([wrist, [-0.032, -0.012, -0.022]], 0.024)); glove.push(boxG(0.024, 0.074, 0.05, -0.029, -0.014, -0.008));
      f([[-0.03, 0.021, 0.006], [-0.026, 0.026, 0.04], [-0.016, 0.026, 0.064]]);
      [-0.002, -0.025, -0.048].forEach(function (y) { f([[-0.03, y, 0.008], [-0.016, y - 0.003, 0.034], [0.012, y - 0.005, 0.034], [0.024, y - 0.006, 0.014]]); });
      f([[-0.022, 0.018, -0.026], [0.006, 0.027, -0.026], [0.025, 0.018, 0]], 0.0125);
      plate.push(boxG(0.01, 0.07, 0.05, -0.046, -0.012, -0.008), boxG(0.014, 0.012, 0.03, -0.034, 0.03, 0.02)); [0.021, -0.002, -0.025, -0.048].forEach(function (y) { plate.push(boxG(0.014, 0.02, 0.02, -0.04, y, 0.014)); });
    } else if (kind === 'fore') {   // support hand: palm under the fore-end, fingers up the far side, thumb up the near side
      wrist = [0.05, -0.058, -0.05];
      glove.push.apply(glove, jointed([wrist, [0.018, -0.038, -0.012]], 0.024)); glove.push(boxG(0.062, 0.024, 0.078, -0.002, -0.036, 0.004));
      [-0.028, -0.007, 0.014, 0.035].forEach(function (z) { f([[-0.022, -0.036, z], [-0.042, -0.018, z + 0.003], [-0.04, 0.008, z + 0.004], [-0.028, 0.022, z + 0.005]]); });
      f([[0.024, -0.032, -0.012], [0.044, -0.008, 0.008], [0.036, 0.012, 0.032]], 0.0125);
      plate.push(boxG(0.058, 0.01, 0.07, 0.002, -0.054, 0.004), boxG(0.012, 0.03, 0.05, -0.05, -0.01, 0.01));
    } else {                        // open hand for reaching (+Z = forward, back of the hand up)
      wrist = [0, 0, -0.062];
      glove.push.apply(glove, jointed([wrist, [0, 0, -0.026]], 0.024)); glove.push(boxG(0.064, 0.024, 0.062, 0, 0, 0));
      [-0.023, -0.0077, 0.0077, 0.023].forEach(function (x, i) { var l = i === 0 || i === 3 ? 0.86 : 1; f([[x, 0, 0.032], [x * 1.12, -0.003, 0.032 + 0.034 * l], [x * 1.2, -0.012, 0.032 + 0.062 * l]], 0.0125); });
      f([[0.028, -0.006, -0.016], [0.05, -0.014, 0.01], [0.056, -0.022, 0.036]], 0.0125);
      plate.push(boxG(0.052, 0.008, 0.046, 0, 0.016, -0.002)); [-0.023, -0.0077, 0.0077, 0.023].forEach(function (x) { plate.push(boxG(0.012, 0.009, 0.014, x, 0.014, 0.032)); });
    }
    return { glove: glove, plate: plate, wrist: new THREE.Vector3().fromArray(wrist) };
  }
  function makeArm(M, side) {
    var A = { side: side, up: new THREE.Group(), fore: new THREE.Group(), hand: new THREE.Group(), shapes: {}, kind: null };
    A.up.add(merged([lathe([[0, -0.02], [0.056, 0], [0.066, 0.08], [0.058, 0.2], [0.047, 0.32], [0.043, UPL], [0, UPL + 0.012]])], M.coat));
    A.fore.add(merged([lathe([[0, -0.02], [0.044, 0], [0.056, 0.07], [0.05, 0.15], [0.036, 0.26], [0.027, 0.345], [0, 0.36]]), ringG(0.047, 0.007, 0.012)], M.coat));
    A.fore.add(merged([lathe([[0.046, 0.15], [0.051, 0.162], [0.044, 0.24], [0.036, 0.322], [0.031, 0.33]]), boxG(0.046, 0.016, 0.15, 0, 0.045, 0.232), boxG(0.014, 0.034, 0.1, side * 0.045, 0.004, 0.222)], M.armor));
    A.fore.add(merged([ringG(0.049, 0.0045, 0.16), ringG(0.033, 0.0055, 0.326)], M.trim));
    A.fore.add(merged([boxG(0.01, 0.004, 0.062, side * 0.008, 0.054, 0.236), boxG(0.026, 0.004, 0.006, 0, 0.054, 0.188)], M.light));
    ['grip', 'fore', 'open'].forEach(function (k) { var h = handShape(k), g = new THREE.Group(); g.add(merged(h.glove, M.glove), merged(h.plate, M.armor)); g.visible = false; g.userData.wrist = h.wrist; A.shapes[k] = g; A.hand.add(g); });
    return A;
  }
  function span(mesh, a, b) { var d = b.clone().sub(a), l = d.length(); mesh.position.copy(a); mesh.scale.set(1, 1, Math.max(0.001, l)); if (l > 1e-4) mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.divideScalar(l)); }
  function aimLimb(o, from, to, L) {   // +Z down the limb, +Y kept up so the gauntlet plate faces you
    var z = to.clone().sub(from), l = Math.max(1e-4, z.length()); z.divideScalar(l); var x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    o.position.copy(from); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); o.scale.set(0.8, 0.8, l / L);
  }
  function poseArm(A, shoulder, held, quat, kind) {   // two-bone IK: elbow bends down and outward; the hand sits on the held point
    if (A.kind !== kind) { for (var k in A.shapes) A.shapes[k].visible = k === kind; A.kind = kind; }
    A.hand.position.copy(held); A.hand.quaternion.copy(quat); A.hand.scale.setScalar(HS);
    var target = A.shapes[kind].userData.wrist.clone().multiplyScalar(HS).applyQuaternion(quat).add(held);
    var L1 = UPL, L2 = FOL, d = target.clone().sub(shoulder), len = Math.max(0.05, Math.min(L1 + L2 - 0.001, d.length())); d.normalize();
    var along = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    var pole = new THREE.Vector3(A.side * 0.75, -1, 0.1); pole.addScaledVector(d, -pole.dot(d)).normalize();
    var elbow = shoulder.clone().addScaledVector(d, along).addScaledVector(pole, h);
    aimLimb(A.up, shoulder, elbow, L1); aimLimb(A.fore, elbow, target, L2);   // out of reach: the forearm stretches to the hand
  }
  function showArm(A, on) { A.up.visible = A.fore.visible = A.hand.visible = on; }
  function build(cam3) {
    var std = function (c, r, m) { return overlay(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })); };
    var M = { coat: std(0x1c2436, 0.72, 0.1), trim: std(0xd08a52, 0.3, 0.45), glove: std(0x3b4350, 0.5, 0.18), armor: std(0x59636f, 0.36, 0.45), light: overlay(new THREE.MeshBasicMaterial({ color: 0x8fe6ff, toneMapped: false })) };
    var root = new THREE.Group(); root.name = 'ViewModel'; root.userData.noCollide = true; root.userData.wfPortal = true;
    var wipe = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    top(wipe); wipe.renderOrder = 10000; wipe.position.z = -0.5; wipe.onBeforeRender = function (r) { r.clearDepth(); }; root.add(wipe);
    var gun = new THREE.Group(); root.add(gun);
    var R = makeArm(M, 1), Lf = makeArm(M, -1);
    [R, Lf].forEach(function (A) { root.add(A.up, A.fore, A.hand); });
    cam3.add(root);
    return { root: root, gun: gun, R: R, L: Lf, guns: {}, cur: null, pos: new THREE.Vector3(), rot: new THREE.Euler(), swap: 1, bob: 0, lift: 0, cam: cam3 };
  }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function viewmodel(a, cam3, third) {
    var C = window.WF_COMBAT, ar = C && C.runtime && C.runtime(), id = ar && ar.active && GRIP[ar.active] ? ar.active : null, iw = interactW();
    var on = !third && !a.hidden && !blocked() && !(W.interaction && W.interaction.active()) && (!!id || iw > 0);
    if (!on) { if (vm) { vm.cur = null; vm.root.visible = false; laserOff(vm.laser); } return; }
    if (!vm || vm.cam !== cam3) { if (vm) vm.root.removeFromParent(); vm = build(cam3); }
    var V = vm, s = S.dt; V.root.visible = true;
    if (V.cur !== id) { for (var k in V.guns) V.guns[k].visible = false; if (id) { if (!V.guns[id]) { var src = ar.items.get(id); if (src) { V.guns[id] = weaponCopy(src); V.gun.add(V.guns[id]); } } if (V.guns[id]) V.guns[id].visible = true; } V.cur = id; V.swap = 0; }
    V.swap = Math.min(1, V.swap + s * 4.5);
    var base = (C && C.baseFov && C.baseFov()) || cam3.fov, tb = Math.tan(base * Math.PI / 360), k2 = Math.tan(cam3.fov * Math.PI / 360) / tb; V.root.scale.set(k2, k2, 1);   // precision zoom keeps the on-screen size
    var d = 0.74, hh = d * tb, hw = hh * cam3.aspect, aiming = !!(C && C.aiming && C.aiming()), wide = cam3.aspect > 1;
    V.lift = lerp(V.lift, aiming ? 1 : 0, Math.min(1, s * 11));
    var nx = lerp(wide ? 0.28 : 0.56, wide ? 0.14 : 0.3, V.lift), ny = lerp(wide ? -0.62 : -0.4, wide ? -0.42 : -0.27, V.lift);
    V.bob += s * (2 + (a.speed || 0) * 3.2); var bk = Math.min(1, (a.speed || 0) / 2.2) * (1 - 0.7 * V.lift);
    var shot = C && C.shotAt ? (performance.now() - C.shotAt) / 1000 : 9, kick = shot < 0.16 ? 1 - shot / 0.16 : 0;
    var rl = C && C.reloadProgress ? C.reloadProgress() : -1, dip = rl >= 0 ? Math.sin(rl * Math.PI) : 0, low = 1 - V.swap;
    var sc = id === 'rifle' ? 0.66 : LONG[id] ? 0.72 : 0.86;
    V.gun.scale.setScalar(sc);
    V.pos.set(nx * hw + Math.sin(V.bob) * 0.008 * bk, ny * hh + Math.abs(Math.cos(V.bob)) * -0.011 * bk - dip * 0.09 - low * 0.22 + Math.sin(performance.now() / 620) * 0.002, -d + kick * 0.045);
    V.rot.set(lerp(-0.1, 0.02, V.lift) + kick * 0.11 - dip * 0.5 - low * 0.8, lerp(0.24, 0.16, V.lift), dip * 0.55, 'YXZ');
    // gun models point +Z and the camera looks −Z, so turn them round; positive rot.x = muzzle up
    var rx = -V.rot.x, ry = V.rot.y + Math.PI, mz = id && V.guns[id] && V.guns[id].userData.muzzle, D = mz && aiming ? aimDist(a, cam3) : 30;
    if (mz && V.lift > 0.001) {   // raised: swing the barrel so it points at the crosshair
      var tgt = new THREE.Vector3(0, 0, -Math.max(3, D)), p = rx, y = ry;
      for (var n = 0; n < 3; n++) { var dir = tgt.clone().sub(mz.clone().multiplyScalar(sc).applyEuler(new THREE.Euler(p, y, 0, 'YXZ')).add(V.pos)).normalize(); p = -Math.asin(dir.y); y = Math.atan2(dir.x, dir.z); if (y < 0) y += Math.PI * 2; }
      rx = lerp(rx, p - kick * 0.11 + dip * 0.5 + low * 0.8, V.lift); ry = lerp(ry, y, V.lift);
    }
    V.gun.position.copy(V.pos); V.gun.rotation.set(rx, ry, V.rot.z, 'YXZ'); V.gun.visible = !!id; V.gun.updateMatrix();
    if (mz && aiming && rl < 0 && V.swap > 0.9) {
      if (!V.laser) { V.laser = laserParts(false); V.root.add(V.laser.beam, V.laser.dot); }
      var m0 = mz.clone().applyMatrix4(V.gun.matrix); laserSet(V.laser, m0, new THREE.Vector3(0, 0, -D), D);
      V.root.updateWorldMatrix(true, false); lz = { from: V.root.localToWorld(m0.clone()), dist: D };
    } else { laserOff(V.laser); lz = null; }
    function at(p) { var v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(V.gun.matrix); return v; }
    var shR = new THREE.Vector3(Math.min(0.36, hw * 1.2), -hh * 0.86, -0.22), shL = new THREE.Vector3(-Math.min(0.36, hw * 1.2), -hh * 0.86, -0.22);
    showArm(V.R, !!id); if (id) poseArm(V.R, shR, at(GRIP[id]), V.gun.quaternion, 'grip');
    var two = !!LONG[id], reach = iw > 0 ? iw * iw * (3 - 2 * iw) : 0;
    showArm(V.L, two || reach > 0.01);
    if (two || reach > 0.01) {
      var from = two ? at(FORE) : new THREE.Vector3(-Math.min(0.36, hw * 0.9), -hh * 1.25, -0.45), low2 = S.kind === 'PickUp';
      if (two && rl >= 0) from.y -= dip * 0.12;
      var to = new THREE.Vector3(-Math.min(0.08, hw * 0.12) + (S.kind === 'ConsoleUse' ? Math.sin(S.it * 17) * 0.012 : 0), low2 ? -hh * 0.65 : -hh * 0.18, -0.74);
      var open = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, Math.PI - 0.15, 0, 'YXZ'));   // reaching: fingers forward
      var holding = two && reach < 0.35; poseArm(V.L, shL, from.lerp(to, reach), holding ? V.gun.quaternion : open, holding ? 'fore' : 'open');
    }
    S.hands = (id ? 1 : 0) + (two || reach > 0.01 ? 1 : 0);
  }

  // ───────── per frame, after the avatar has posed and placed the lens ─────────
  function post(a, t, dt, cam3, third) {
    var ar = window.WF_COMBAT && WF_COMBAT.runtime && WF_COMBAT.runtime();
    if (a.el.is('vr-mode') || a.scripted) return;
    var cel = a.cameraEl(), drop = S.c * (third ? 0.3 : 0.5), hop = S.jy * (third ? 0.6 : 1), off = hop - drop;
    if (cel && Math.abs(off) > 1e-4) { var q = cel.object3D.getWorldQuaternion(new THREE.Quaternion()).invert(); cam3.position.add(new THREE.Vector3(0, off, 0).applyQuaternion(q)); }
    if (a.J.root.visible) { a.J.root.position.y += S.jy; if (!a.kit) a.J.hips.position.y -= S.c * 0.3; else { aimEase(S.dt); cam3.getWorldDirection(S.dir); gripBody(a, ar); stowGun(a, ar); } }
    viewmodel(a, cam3, third); worldLaser(a, cam3, third);
  }

  // ───────── two small glass buttons above the move stick ─────────
  function icon(d) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  function mkButton(id, label, svg, tap) {
    var b = document.createElement('button'); b.id = id; b.className = 'wf-move'; b.setAttribute('aria-label', label); b.innerHTML = icon(svg);
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); tap(); if (navigator.vibrate) try { navigator.vibrate(7); } catch (x) {} });
    ['touchstart', 'touchend', 'click', 'contextmenu'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable && n !== 'click') e.preventDefault(); }, { passive: false }); });
    document.body.appendChild(b); return b;
  }
  function paintButtons() { if (btnC) { btnC.classList.toggle('on', S.crouch); btnC.setAttribute('aria-pressed', S.crouch ? 'true' : 'false'); } }
  function placeButtons() {
    if (!btnC) return; var joy = document.getElementById('wf-joy'), r = joy && joy.getBoundingClientRect(), show = !!(r && r.width > 20) && !blocked() && getComputedStyle(joy).opacity !== '0';
    [btnC, btnJ].forEach(function (b, i) { b.style.display = show ? 'grid' : 'none'; if (show) { b.style.left = Math.round(r.left + 8 + i * 54) + 'px'; b.style.top = Math.round(r.top - 84) + 'px'; } });
  }
  function boot() {
    var sc = document.querySelector('a-scene'); if (!sc || !document.body) return setTimeout(boot, 400);
    var st = document.createElement('style');
    st.textContent = '.wf-move{position:fixed;z-index:31;display:none;place-items:center;width:44px;height:44px;padding:0;border-radius:50%;line-height:0;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;' +
      'background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.2),rgba(255,255,255,.04) 55%),rgba(16,22,34,.55);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:1px solid rgba(255,255,255,.26)}' +
      '.wf-move.on{border-color:rgba(130,240,220,.95);box-shadow:0 0 12px rgba(110,235,215,.55)}.wf-move:active{transform:scale(.92)}.wf-move svg{display:block}' +
      'html.wf-glass-lite .wf-move{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(18,26,38,.82)}';
    document.head.appendChild(st);
    btnC = mkButton('wf-crouch', 'Crouch', '<path d="M7 4l5 5 5-5M7 10l5 5 5-5M6 20h12"/>', function () { setCrouch(!S.crouch); });
    btnJ = mkButton('wf-jump', 'Jump', '<path d="M7 9l5-5 5 5M7 15l5-5 5 5M6 20h12"/>', jump);
    setInterval(placeButtons, 250); placeButtons();
    addEventListener('keydown', function (e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (e.code === 'KeyC') setCrouch(!S.crouch); else if (e.code === 'Space') jump();
    });
    sc.addEventListener('click', function (e) {   // tapping something within arm's reach plays the matching reach clip
      var hit = e.detail && e.detail.intersection, el = e.target; if (!hit || !el || !el.object3D || sc.is('vr-mode') || hit.distance > 2.8) return;
      var door = false; for (var o = hit.object || el.object3D; o; o = o.parent) if (o.userData && o.userData.wfPortal) { door = true; break; }
      var p = hit.point, feet = S.av ? S.av.J.root.position.y : 0; interact(door ? 'DoorInteract' : p && p.y - feet < 0.8 ? 'PickUp' : 'ConsoleUse');
    });
  }
  function shotFrom() {   // 3rd person: where a bolt leaves. The barrel when the gun is up, otherwise just ahead of the chest (never the camera behind you or the gun slung on your back)
    var a = S.av, C = window.WF_COMBAT, ar = C && C.runtime && C.runtime(); if (!a || a.view !== 'third' || a.hidden || !ar || !ar.active || !a.bones) return null;
    if (lz && (a.hw || 0) > 0.9) return lz.from.clone();
    var ch = a.bones.get('chest'); if (!ch) return null; var d = new THREE.Vector3(); a.el.sceneEl.camera.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-4) d.set(0, 0, -1); d.normalize();
    return wp(ch).add(d.multiplyScalar(0.7));
  }
  window.WF_MOVES = { shotFrom: shotFrom, shoulder: function () { return S.ae; }, laser: function () { return lz; }, pre: pre, blend: blend, post: post, crouch: setCrouch, jump: jump, interact: interact, state: function () { return { crouch: S.crouch, c: S.c, jumping: S.jt >= 0, height: S.jy, interact: S.it >= 0 ? S.kind : null, hands: vm && vm.root.visible ? S.hands : 0, gun: vm && vm.root.visible ? vm.cur : null, gripError: S.gripError }; } };
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
}());
