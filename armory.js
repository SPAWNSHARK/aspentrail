// SS Wayfarer — ARMORY & WORKSHOP V1 (Nov 29; pack in assets/armory/, notes in reference/armory-v1/). Loaded on maint.html only.
// The room page / id stay 'maint'; only display names changed. Places the pack's props inside the kit room (collision-checked against
// everything already there), the equipment terminal + a Loadout row in the settings sheet open the Loadout panel, and holographic PRACTICE
// (maint only) draws a weapon on the Mk II/Player avatar through avatar.js's visuals interface. No damage engine: pulse = visual target flash.
(function () {
  var THREE = AFRAME.THREE, A = window.WF_ARMORY = { ready: false, report: [], armory: null };
  var BASE = 'assets/armory/';
  var LAYOUT = [   // candidate spots (room-layout.json); [model, x, z, yawDeg, tag]
    ['weapon-rack', 11, 3, -90], ['sidearm-locker', 11, 5, -90], ['armor-cabinet', 11, 7, -90], ['mod-bench', 10, 15, 90],
    ['equipment-terminal', 11, 18, -90, 'terminal'], ['cell-charger', 12, 20, 180], ['holo-target', 10, 23, 180, 'target']
  ];
  var loader = new THREE.GLTFLoader(), root = new THREE.Group(); root.name = 'ArmoryProps';
  var scene, others = [], tapMeshes = [], target = null, flash = 0;
  function aabb(o) { return new THREE.Box3().setFromObject(o); }
  function solids() {   // existing furniture boxes at body height (walls/floor/ceiling-sized things skipped)
    var out = [], sz = new THREE.Vector3(); scene.object3D.traverse(function (o) {
      if (!o.isMesh || !o.visible || o.userData.noCollide) return; for (var p = o; p; p = p.parent) if (p === root || p.userData.noCollide || p.userData.wfPortal) return;
      var b = aabb(o); if (b.isEmpty()) return; b.getSize(sz); if (sz.x * sz.z > 12 || b.min.y > 1.4 || b.max.y < 0.45) return; out.push(b);
    }); return out;
  }
  function inPoly(x, z, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function fits(obj, S) {   // inside the room polygon (4 corners, 0.1 m pad) and 0.15 m clear of existing furniture
    var b = aabb(obj), poly = window.WAYFARER && WAYFARER.bounds, pad = 0.12;
    if (poly) for (var k = 0; k < 4; k++) { var x = k & 1 ? b.max.x + pad : b.min.x - pad, z = k & 2 ? b.max.z + pad : b.min.z - pad; if (!inPoly(x, z, poly)) return false; }
    var e = b.clone().expandByScalar(0.15); e.min.y = 0.5; e.max.y = 1.3; return !S.some(function (s) { return s.intersectsBox(e); });
  }
  function nudge(obj, S, x, z) {   // try the candidate, then a spiral of nearby spots
    var tries = [[0, 0]]; for (var r = 0.5; r <= 7; r += 0.5) for (var a = 0; a < 12; a++) tries.push([r * Math.cos(a / 12 * 6.283), r * Math.sin(a / 12 * 6.283)]);
    for (var i = 0; i < tries.length; i++) { obj.position.set(x + tries[i][0], 0, z + tries[i][1]); obj.updateMatrixWorld(true); if (fits(obj, S)) return tries[i]; }
    return null;
  }
  function load(name) { return new Promise(function (res, rej) { loader.load(BASE + 'models/' + name + '.glb', res, null, rej); }); }
  function place() {
    var J = window.WF_ROOMJOBS && WF_ROOMJOBS.jobs; if (!J || !J.sc || !window.WAYFARER || !WAYFARER.bounds) return setTimeout(place, 700);
    scene = J.sc; scene.object3D.add(root); var S = solids(), c = J.center || { x: 0, z: 0 };
    LAYOUT.reduce(function (p, L) { return p.then(function () { return load(L[0]).then(function (g) {
      var o = g.scene; o.name = 'Armory_' + L[0]; o.rotation.y = L[3] * Math.PI / 180; root.add(o);
      o.traverse(function (m) { if (m.isMesh && m.material && m.material.map) m.material.map.anisotropy = 4; });
      var d = nudge(o, S, L[1], L[2]);
      if (!d) { root.remove(o); A.report.push(L[0] + ': NO FREE SPOT'); return; }
      // front (+Z) faces the room centre when the layout yaw would turn it into a wall
      var f = new THREE.Vector3(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)), to = new THREE.Vector3(c.x - o.position.x, 0, c.z - o.position.z);
      if (f.dot(to) < 0) { o.rotation.y += Math.PI; o.updateMatrixWorld(true); if (!fits(o, S.filter(function (s) { return true; }))) o.rotation.y -= Math.PI; }
      o.updateMatrixWorld(true); S.push(aabb(o)); A.report.push(L[0] + ' @ ' + o.position.x.toFixed(1) + ',' + o.position.z.toFixed(1) + (d[0] || d[1] ? ' (moved ' + Math.hypot(d[0], d[1]).toFixed(1) + ' m)' : ''));
      if (L[4] === 'terminal') o.traverse(function (m) { if (m.isMesh) tapMeshes.push(m); });
      if (L[4] === 'target') target = o;
    }).catch(function (e) { A.report.push(L[0] + ': load error'); }); }); }, Promise.resolve()).then(function () {
      if (window.WAYFARER && WAYFARER.rescan) WAYFARER.rescan(); var pl = document.querySelector('[wayfarer-mobile]'); if (pl && pl.components['wayfarer-mobile']) pl.components['wayfarer-mobile'].scanSolids();
      A.ready = true; initRuntime(); });
  }
  // ───────── armed avatar + loadout (armory-runtime.mjs) ─────────
  function initRuntime() { A.report.push('weapon runtime = field-combat.js'); centerpiece(); windows(); targets(); }
  function onPractice() { flash = 1; if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); }
  var bar;
  function onChange() {}
  A.open = function () { if (window.WF_ARMORY_PANEL) WF_ARMORY_PANEL(); else { var L = window.WF_LIFE; L && L.toast && L.toast('Armory systems still starting…'); } };

  // ───────── ROOM CENTREPIECE + SPACE WINDOWS + HOLO RANGE (Nov 30, user: guns were hard to find, room ugly) ─────────
  function lit(c, o) { return new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, o || {})); }
  function centerpiece() {
    var J = WF_ROOMJOBS.jobs, c = J.center || { x: 8.3, z: 11 }, g = new THREE.Group(); g.name = 'ArmoryCentrepiece'; g.position.set(c.x, 0, c.z); root.add(g);
    var steel = new THREE.MeshStandardMaterial({ color: 0x2b333a, metalness: 0.8, roughness: 0.35 }); steel.userData.v8Skip = true;
    var base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.18, 40), steel); base.position.y = 0.09; g.add(base);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 8, 64), lit(0x8fd4ea, { opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(ring);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 2.4, 40, 1, true), lit(0x6fb8d8, { opacity: 0.07, side: THREE.DoubleSide })); beam.position.y = 1.4; g.add(beam);
    var disc = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), lit(0x6fb8d8, { opacity: 0.25 })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.2; g.add(disc);
    var lt = new THREE.PointLight(0x8fd4ea, 0.9, 7); lt.position.y = 1.6; g.add(lt);
    var carousel = new THREE.Group(); carousel.position.y = 1.5; g.add(carousel);
    var W = [['pulse-sidearm', 'sidearm', 0.75], ['plasma-carbine', 'rifle', 1.3], ['wrist-shield', 'shield', 0.7], [null, 'scatter', 1.0], [null, 'marksman', 1.35], [null, 'launcher', 0.95]], items = [];
    W.forEach(function (w, i) { (w[0] ? load(w[0]) : import('./assets/armory/armory-runtime.mjs?v=20261208hu1').then(function (M) { return { scene: M.buildGun(THREE, w[1]) }; })).then(function (gl) {
      var o = gl.scene, bb = new THREE.Box3().setFromObject(o), sz = new THREE.Vector3(); bb.getSize(sz); var k = w[2] / Math.max(sz.x, sz.y, sz.z, 0.01); o.scale.setScalar(k);
      bb.setFromObject(o); var ctr = new THREE.Vector3(); bb.getCenter(ctr); o.position.sub(ctr);
      var holder = new THREE.Group(), a = i / W.length * Math.PI * 2; holder.position.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9); holder.add(o); carousel.add(holder); items.push({ h: holder, ph: i });
      var hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.wid = w[1]; holder.add(hit); tapMeshes.push(hit);
      o.traverse(function (m) { if (m.isMesh) { m.userData.v8Skip = true; m.userData.wid = w[1]; tapMeshes.push(m); if (m.material && m.material.emissive) { m.material.emissive = new THREE.Color(0x1a4a5a); } } });
    }).catch(function () {}); });
    var t0 = performance.now(); (function spin() { requestAnimationFrame(spin); var t = (performance.now() - t0) / 1000; carousel.rotation.y = t * 0.5; ring.rotation.z = t * 0.3;
      items.forEach(function (it) { it.h.position.y = Math.sin(t * 1.6 + it.ph * 1.7) * 0.07; it.h.rotation.y = -carousel.rotation.y + t * 0.9; it.h.rotation.z = Math.sin(t + it.ph) * 0.12; }); beam.material.opacity = 0.06 + 0.02 * Math.sin(t * 2); })();
    A.centre = g;
  }
  function starTex() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 400; var x = c.getContext('2d'); var g = x.createLinearGradient(0, 0, 1024, 400); g.addColorStop(0, '#050816'); g.addColorStop(0.5, '#0b1030'); g.addColorStop(1, '#120a26'); x.fillStyle = g; x.fillRect(0, 0, 1024, 400);
    var n = x.createRadialGradient(700, 140, 10, 700, 140, 260); n.addColorStop(0, 'rgba(120,90,220,.45)'); n.addColorStop(1, 'rgba(120,90,220,0)'); x.fillStyle = n; x.fillRect(0, 0, 1024, 400);
    for (var i = 0; i < 380; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')'; var r = Math.random() < 0.06 ? 2 : 1; x.fillRect(Math.random() * 1024, Math.random() * 400, r, r); }
    var p = x.createRadialGradient(230, 250, 8, 240, 260, 120); p.addColorStop(0, '#f2c28a'); p.addColorStop(0.7, '#b0643a'); p.addColorStop(1, '#3a1a14'); x.fillStyle = p; x.beginPath(); x.arc(240, 270, 110, 0, 6.3); x.fill();
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function windows() {
    var g = new THREE.Group(); g.name = 'ArmoryWindows'; root.add(g); var tex = starTex();
    var frame = new THREE.MeshStandardMaterial({ color: 0x39434b, metalness: 0.8, roughness: 0.4 }); frame.userData.v8Skip = true; var strip = lit(0x8fd4ea, { opacity: 0.85 });
    [[4.2, 5.2], [11.0, 5.2], [17.6, 5.2]].forEach(function (w, i) {
      var x = 11.93, y0 = 1.15, h = 1.9, pane = new THREE.Mesh(new THREE.PlaneGeometry(w[1], h), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false })); pane.rotation.y = -Math.PI / 2; pane.position.set(x, y0 + h / 2, w[0]); g.add(pane);
      if (i === 0) pane.material.map = tex; 
      [[0, y0 - 0.06, w[1] + 0.3, 0.12], [0, y0 + h + 0.06, w[1] + 0.3, 0.12]].forEach(function (b) { var m = new THREE.Mesh(new THREE.BoxGeometry(0.1, b[3], b[2]), frame); m.position.set(x - 0.03, b[1], w[0]); g.add(m); });
      [-1, 0, 1].forEach(function (k) { var m = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.2, 0.12), frame); m.position.set(x - 0.03, y0 + h / 2, w[0] + k * (w[1] / 2 + 0.0)); g.add(m); });
      var s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, w[1]), strip); s.position.set(x - 0.08, y0 + h + 0.13, w[0]); g.add(s);
    });
  }
  function targets() {
    var tries = 0; (function wait() { var C = window.WF_COMBAT; if (!C || !C.targets) { if (++tries < 120) return setTimeout(wait, 500); return; }
      var J = WF_ROOMJOBS.jobs, c = J.center || { x: 8.3, z: 11 };
      for (var i = 0; i < 4; i++) (function (i) { var m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), lit(0xff7a5a, { wireframe: true, opacity: 0.95 })); var core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lit(0xffd0b0, { opacity: 0.9 })); m.add(core); m.userData.noCollide = true; root.add(m);
        var t = { pos: m.position, r: 0.4, hit: function () { m.scale.setScalar(1.8); setTimeout(function () { m.scale.setScalar(1); }, 140); relocate(); if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); } };
        function relocate() { m.position.set(c.x + (Math.random() - 0.5) * 4, 1.2 + Math.random() * 1.3, c.z + (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5)); }
        relocate(); C.targets.push(t); var t0 = Math.random() * 6; (function bob() { requestAnimationFrame(bob); m.rotation.y += 0.02; m.rotation.x += 0.013; t0 += 0.03; m.position.y += Math.sin(t0) * 0.002; })(); })(i);
    })();
  }
  // terminal tap + target flash
  addEventListener('pointerup', function (e) {
    if (!scene || !tapMeshes.length || (e.target.closest && e.target.closest('#wf-btns,#wf-set,.wf-ctl,#wf-joy,#wf-stick,#kr-panel,#wf-armory-panel'))) return;
    var cam = scene.camera, r = scene.renderer.domElement.getBoundingClientRect(), lock = !!document.pointerLockElement, nd = new THREE.Vector2(lock ? 0 : (e.clientX - r.left) / r.width * 2 - 1, lock ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1);
    var rc = new THREE.Raycaster(); rc.setFromCamera(nd, cam); var h = rc.intersectObjects(tapMeshes, false); if (h.length && h[0].distance < 7) { var wid = h[0].object.userData.wid; if (wid && window.WF_COMBAT && WF_COMBAT.equip) WF_COMBAT.equip(wid); else A.open(); }
  });
  (function loop() { requestAnimationFrame(loop); if (A.armory) { try { A.armory.update(); } catch (e) {} }
    if (target && flash > 0) { flash = Math.max(0, flash - 0.03); target.traverse(function (m) { if (m.isMesh && m.material && m.material.emissive) { if (!m.userData._e) m.userData._e = m.material.emissive.clone(); m.material.emissive.copy(m.userData._e).lerp(new THREE.Color(0xffffff), flash); } }); } })();
  place();
})();
