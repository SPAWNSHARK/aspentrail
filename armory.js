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
  function initRuntime() {
    var tries = 0; (function wait() { var V = window.WAYFARER && WAYFARER.avatar && WAYFARER.avatar.visuals && WAYFARER.avatar.visuals(); if (!V) { if (++tries < 80) return setTimeout(wait, 500); A.report.push('avatar visuals unavailable'); return; }
      import('./' + BASE + 'armory-runtime.mjs').then(function (M) { A.M = M; var ar = new M.Armory({ THREE: THREE, loader: loader, visuals: V, onChange: onChange, onPractice: onPractice }); A.armory = ar; return ar.init().then(function () { ar.setRoom('maint'); A.report.push('armory runtime ready'); onChange(ar.snapshot()); }); })
        .catch(function (e) { A.report.push('runtime: ' + (e && e.message || e)); }); })();
  }
  function onPractice() { flash = 1; if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); }
  var bar;
  function onChange(s) {
    if (!bar) { bar = document.createElement('div'); bar.id = 'wf-arm-bar'; bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:50;display:none;gap:10px';
      [['draw', 'DRAW'], ['pulse', 'FIRE'], ['inspect', 'INSPECT'], ['holster', 'HOLSTER']].forEach(function (b) { var e = document.createElement('button'); e.textContent = b[1]; e.dataset.k = b[0]; e.className = 'wf-arm-btn';
        e.style.cssText = 'padding:12px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(18,26,36,.55);color:#fff;font:600 12px system-ui;letter-spacing:.08em;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)';
        ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click'].forEach(function (n) { e.addEventListener(n, function (ev) { ev.stopPropagation(); }, { passive: true }); });
        e.addEventListener('click', function () { var ar = A.armory; if (!ar) return; if (b[0] === 'draw') ar.draw(); else if (b[0] === 'pulse') ar.pulse(); else if (b[0] === 'inspect') ar.inspect(); else ar.holster(); });
        bar.appendChild(e); }); document.body.appendChild(bar); }
    bar.style.display = s && s.practice ? 'flex' : 'none';
  }
  A.open = function () { if (!A.armory || !A.M) { var L = window.WF_LIFE; L && L.toast && L.toast('Armory systems still starting…'); return; } A.M.openLoadout(A.armory); var p = document.getElementById('wf-armory-panel'); if (p) { p.style.zIndex = 9000; p.style.bottom = 'calc(20px + env(safe-area-inset-bottom,0px))'; p.style.top = 'auto'; } };
  // terminal tap + target flash
  addEventListener('pointerup', function (e) {
    if (!scene || !tapMeshes.length || (e.target.closest && e.target.closest('#wf-btns,#wf-set,.wf-ctl,#wf-joy,#wf-stick,#kr-panel,#wf-armory-panel,#wf-arm-bar'))) return;
    var cam = scene.camera, r = scene.renderer.domElement.getBoundingClientRect(), lock = !!document.pointerLockElement, nd = new THREE.Vector2(lock ? 0 : (e.clientX - r.left) / r.width * 2 - 1, lock ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1);
    var rc = new THREE.Raycaster(); rc.setFromCamera(nd, cam); var h = rc.intersectObjects(tapMeshes, false); if (h.length && h[0].distance < 4.5) A.open();
  });
  (function loop() { requestAnimationFrame(loop); if (A.armory) { try { A.armory.update(); } catch (e) {} }
    if (target && flash > 0) { flash = Math.max(0, flash - 0.03); target.traverse(function (m) { if (m.isMesh && m.material && m.material.emissive) { if (!m.userData._e) m.userData._e = m.material.emissive.clone(); m.material.emissive.copy(m.userData._e).lerp(new THREE.Color(0xffffff), flash); } }); } })();
  place();
})();
