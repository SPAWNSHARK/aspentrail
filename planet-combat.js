/* ON-FOOT COMBAT (planet.html only). Uses the Armory V1 runtime (room 'field') for the weapon models/animations on the avatar,
   adds: DRAW/HOLSTER + FIRE controls, energy-cell ammo (cargo item 'cell'), hostile scrap-sentries beyond the outpost safe zone,
   player health with red screen edges, and a pass-out that wakes you in the Medbay (never death). */
(function () {
  var THREE = AFRAME.THREE, C = window.WF_COMBAT = { hp: 100, max: 100, kills: 0 }, BASE = 'assets/armory/';
  var L = function () { return window.WF_LIFE; }, ar = null, hostiles = [], bolts = [], fx = [], root = null, bar, hud, fireB, drawB, edge, lastHit = -99, lastFire = 0, nextSpawn = 8, passed = false, T0 = performance.now();
  var SAFE = 36, PHONE = /iPhone|iPad|Android/.test(navigator.userAgent);
  // weapon stats: dmg per hit, cooldown (s), range (m), cell cost
  var W = { sidearm: { n: 'Pulse sidearm', d: 1, cd: 0.38, r: 45, c: 1, col: 0x66ffe0 }, rifle: { n: 'Plasma carbine', d: 2, cd: 0.22, r: 80, c: 1, col: 0x9a7bff },
    baton: { n: 'Shock baton', d: 3, cd: 0.55, r: 2.8, c: 0, col: 0xfff08a }, shield: { n: 'Wrist shield', d: 0, cd: 0.4, r: 0, c: 0, col: 0x7fd0ff } };
  var shieldUp = 0;

  function cells() { return L() ? L().count('cell') : 0; }
  function toast(t) { L() && L().toast && L().toast(t); }
  function cam() { return window.WF_PLANET && WF_PLANET.S.cam; }
  function pos(o) { var v = new THREE.Vector3(); o.object3D.getWorldPosition(v); return v; }
  function scene() { return document.querySelector('a-scene'); }

  // ───────── HUD ─────────
  function css(el, s) { el.style.cssText = s; return el; }
  var GLASS = 'background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.2),rgba(255,255,255,.04) 55%),rgba(16,22,34,.55);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 6px 20px rgba(0,0,0,.35);color:#fff;-webkit-tap-highlight-color:transparent;';
  var ICON_FIRE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>';
  function stop(e) { e.stopPropagation(); }
  function mkHud() {
    edge = css(document.createElement('div'), 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 48%,rgba(210,10,10,.72) 100%)');
    hud = css(document.createElement('div'), 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(28px + env(safe-area-inset-bottom,0px));z-index:31;display:none;flex-direction:column;gap:6px;align-items:center;width:min(34vw,150px);padding:10px 12px;border-radius:22px;font:600 11px -apple-system,system-ui,sans-serif;letter-spacing:.1em;text-align:center;' + GLASS);
    hud.innerHTML = '<span id="wfc-wp" style="opacity:.8"></span><span id="wfc-am" style="font-size:26px;font-weight:700;letter-spacing:.02em;line-height:1"></span><span id="wfc-al" style="opacity:.6;font-size:10px"></span><span id="wfc-hp" style="display:block;width:100%;height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden"><i style="display:block;height:100%;width:100%;background:#7fe39a"></i></span>';
    fireB = css(document.createElement('button'), 'position:fixed;right:calc(24px + env(safe-area-inset-right,0px));bottom:calc(190px + env(safe-area-inset-bottom,0px));z-index:31;width:64px;height:64px;border-radius:50%;display:none;place-items:center;padding:0;' + GLASS);
    fireB.innerHTML = ICON_FIRE; fireB.setAttribute('aria-label', 'Fire');
    drawB = css(document.createElement('button'), 'position:fixed;left:calc(24px + env(safe-area-inset-left,0px));bottom:calc(190px + env(safe-area-inset-bottom,0px));z-index:31;height:44px;padding:0 16px;border-radius:22px;font:600 12px -apple-system,system-ui,sans-serif;letter-spacing:.1em;' + GLASS);
    drawB.setAttribute('aria-label', 'Draw or holster');
    [fireB, drawB].forEach(function (b) { ['pointerdown', 'touchstart', 'pointerup', 'touchend'].forEach(function (n) { b.addEventListener(n, stop, { passive: true }); }); });
    fireB.addEventListener('click', function (e) { e.stopPropagation(); fire(); });
    drawB.addEventListener('click', function (e) { e.stopPropagation(); toggleDraw(); });
    document.body.appendChild(edge); document.body.appendChild(hud); document.body.appendChild(fireB); document.body.appendChild(drawB);
  }
  function refresh() {
    if (!hud) return; var s = ar ? ar.snapshot() : { active: null, selected: 'sidearm' }, a = s.active;
    drawB.textContent = a ? 'HOLSTER' : 'DRAW'; fireB.style.display = a && s.selected !== 'shield' ? 'grid' : (a ? 'grid' : 'none');
    hud.style.display = 'flex'; var w = W[s.selected];
    hud.querySelector('#wfc-wp').textContent = w.n.toUpperCase(); hud.querySelector('#wfc-am').textContent = w.c ? cells() : '∞'; hud.querySelector('#wfc-al').textContent = w.c ? 'ENERGY CELLS' : (s.selected==='shield'?'BLOCK':'MELEE');
    var f = hud.querySelector('#wfc-hp i'); f.style.width = Math.max(0, C.hp) + '%'; f.style.background = C.hp > 50 ? '#7fe39a' : C.hp > 25 ? '#ffc86b' : '#ff6b6b';
  }
  function toggleDraw() { if (!ar || passed) return; if (ar.snapshot().active) ar.holster(); else if (!ar.draw()) toast('Weapon systems starting…'); refresh(); }

  // ───────── hostiles ─────────
  function mkSentry(p) {
    var g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.7, roughness: 0.4 }));
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); eye.position.z = 0.34; eye.name = 'eye';
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: 0x66332a, emissive: 0xff2a1a, emissiveIntensity: 0.9 })); ring.rotation.x = Math.PI / 2;
    [-1, 1].forEach(function (sx) { var f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a2a26, metalness: 0.6, roughness: 0.5 })); f.position.set(sx * 0.5, 0, -0.1); g.add(f); });
    g.add(body, eye, ring); g.position.copy(p); g.userData.noCollide = true; g.userData.v8Skip = true; root.add(g);
    return { g: g, hp: 3, t: Math.random() * 6, shoot: 1.5 + Math.random() * 2, strafe: Math.random() < 0.5 ? 1 : -1, flash: 0 };
  }
  function groundY(x, z) { return WF_PLANET.hAt(x, z); }
  function spawn(pp) {
    var a = Math.random() * 6.283, d = 38 + Math.random() * 22, x = pp.x + Math.cos(a) * d, z = pp.z + Math.sin(a) * d, P = WF_PLANET.PAD || { x: 0, z: -22 };
    if (Math.hypot(x - P.x, z - P.z) < SAFE + 6 || Math.hypot(x, z) > 112) return;
    hostiles.push(mkSentry(new THREE.Vector3(x, groundY(x, z) + 2.4, z)));
  }
  function burst(p, col, n) { for (var i = 0; i < (n || 8); i++) { var s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: col, transparent: true })); s.position.copy(p); root.add(s); fx.push({ m: s, v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), t: 0.5 }); } }
  function beam(a, b, col) { var g = new THREE.BufferGeometry().setFromPoints([a, b]), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true })); root.add(l); fx.push({ m: l, v: null, t: 0.14 }); }
  function hurt(n) {
    if (passed) return; if (shieldUp > 0) n *= 0.2; C.hp -= n; lastHit = performance.now() / 1000; edge.style.opacity = Math.min(1, 0.55 + (100 - C.hp) / 120);
    setTimeout(function () { edge.style.opacity = C.hp < 35 ? 0.35 : 0; }, 260); if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); refresh(); if (C.hp <= 0) passOut();
  }
  function passOut() {
    passed = true; if (ar) ar.holster(); window.WAYFARER.frozen = true; var d = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2147483000;background:#000;opacity:0;transition:opacity 1.6s;display:grid;place-items:center;color:#ddd;font:600 14px -apple-system,system-ui,sans-serif;letter-spacing:.2em');
    d.textContent = 'SYSTEMS FAILING…'; document.body.appendChild(d); requestAnimationFrame(function () { d.style.opacity = 1; });
    try { sessionStorage.setItem('wf-passout', '1'); } catch (e) {} L() && L().event('passout');
    setTimeout(function () { if (window.WF_LOADSCREEN && WF_LOADSCREEN.leave) WF_LOADSCREEN.leave('medbay.html', true); location.href = 'medbay.html'; }, 2300);
  }

  // ───────── firing ─────────
  function eyeRay() { var c = cam(); var o = new THREE.Vector3(), d = new THREE.Vector3(); c.object3D.getWorldPosition(o); c.object3D.getWorldDirection(d); d.negate(); return { o: o, d: d }; }
  function fire() {
    if (!ar || passed || window.WAYFARER.frozen) return; var s = ar.snapshot(); if (!s.active) return; var w = W[s.active], now = performance.now() / 1000;
    if (s.active === 'shield') { shieldUp = 3.5; ar.pulse(); toast('Shield up'); return; }
    if (now - lastFire < w.cd) return; if (w.c && cells() < w.c) { toast('Out of energy cells — buy more from a trader or the Armory'); return; }
    lastFire = now; if (w.c) L().take('cell', w.c); ar.pulse(); if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap();
    var r = eyeRay(), best = null, bd = 1e9;   // aim assist: nearest hostile inside a ~7° cone and the weapon's range
    hostiles.forEach(function (h) { var to = h.g.position.clone().sub(r.o), dist = to.length(); if (dist > w.r) return; var ang = Math.acos(Math.max(-1, Math.min(1, to.normalize().dot(r.d)))); if (ang < (s.active === 'baton' ? 0.6 : 0.12) && dist < bd) { bd = dist; best = h; } });
    var end = best ? best.g.position.clone() : r.o.clone().add(r.d.clone().multiplyScalar(Math.min(w.r, 40)));
    if (s.active !== 'baton') { var from = r.o.clone().add(r.d.clone().multiplyScalar(0.6)).add(new THREE.Vector3(0, -0.25, 0)); beam(from, end, w.col); }
    if (best) { best.hp -= w.d; best.flash = 1; burst(end, w.col, 6); if (best.hp <= 0) kill(best); }
    refresh();
  }
  function kill(h) {
    root.remove(h.g); hostiles.splice(hostiles.indexOf(h), 1); burst(h.g.position, 0xff8a40, 14); C.kills++;
    if (L()) { L().add(25, 'sentry bounty'); L().event('groundkill'); if (Math.random() < 0.3) { L().give('cell', 3); toast('Sentry destroyed · +25 cr · +3 cells'); } else toast('Sentry destroyed · +25 cr'); }
    refresh();
  }

  // ───────── per-frame ─────────
  function tick(dt, t) {
    var c = cam(); if (!c || !root) return; var pp = pos(c), P = WF_PLANET.PAD || { x: 0, z: -22 }, now = t / 1000;
    if (shieldUp > 0) shieldUp -= dt;
    if (!passed && C.hp < C.max && now - lastHit > 6) { C.hp = Math.min(C.max, C.hp + 3 * dt); if (Math.random() < 0.05) refresh(); }
    if (ar) ar.update();
    var frozen = window.WAYFARER.frozen || WF_PLANET.S.cut;
    if (!frozen && !passed) { nextSpawn -= dt; if (nextSpawn <= 0) { nextSpawn = 14 + Math.random() * 16; if (hostiles.length < (PHONE ? 2 : 3) && Math.hypot(pp.x - P.x, pp.z - P.z) > SAFE - 6) spawn(pp); } }
    hostiles.forEach(function (h) {
      h.t += dt; var g = h.g, to = pp.clone().sub(g.position); to.y = 0; var d = to.length(); to.normalize(); var inSafe = Math.hypot(g.position.x - P.x, g.position.z - P.z) < SAFE;
      if (!frozen && !passed) {
        var want = d > 16 ? 1 : d < 9 ? -0.7 : 0, side = new THREE.Vector3(-to.z, 0, to.x).multiplyScalar(h.strafe * 0.8), sp = 3.4;
        var mv = to.clone().multiplyScalar(want).add(side).multiplyScalar(sp * dt); var nx = g.position.x + mv.x, nz = g.position.z + mv.z;
        if (Math.hypot(nx - P.x, nz - P.z) >= SAFE && Math.hypot(nx, nz) < 118) { g.position.x = nx; g.position.z = nz; } else if (inSafe) { var out = new THREE.Vector3(g.position.x - P.x, 0, g.position.z - P.z).normalize().multiplyScalar(5 * dt); g.position.x += out.x; g.position.z += out.z; } else h.strafe *= -1;
        h.shoot -= dt; if (h.shoot <= 0 && d < 34 && !inSafe) { h.shoot = 2 + Math.random() * 1.6; var from = g.position.clone(), dir = pp.clone().add(new THREE.Vector3(0, -0.3, 0)).sub(from).normalize();
          var b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); b.position.copy(from); root.add(b); bolts.push({ m: b, v: dir.multiplyScalar(17), t: 3.2 }); }
      }
      g.position.y += (groundY(g.position.x, g.position.z) + 2.4 + Math.sin(h.t * 2) * 0.25 - g.position.y) * Math.min(1, dt * 4);
      g.lookAt(pp.x, pp.y - 0.4, pp.z); g.children[0].material.emissive = g.children[0].material.emissive || new THREE.Color(0); g.children[0].material.emissive.setRGB(h.flash * 0.9, h.flash * 0.9, h.flash * 0.9); h.flash = Math.max(0, h.flash - dt * 4);
      g.children.forEach(function (m) { if (m.name === 'eye') m.scale.setScalar(1 + 0.25 * Math.sin(h.t * 8)); });
    });
    for (var i = bolts.length - 1; i >= 0; i--) { var b = bolts[i]; b.m.position.addScaledVector(b.v, dt); b.t -= dt;
      var dd = b.m.position.distanceTo(pp.clone().add(new THREE.Vector3(0, -0.35, 0)));
      if (dd < 0.7 && !passed) { hurt(12); root.remove(b.m); bolts.splice(i, 1); continue; }
      if (b.t <= 0 || b.m.position.y < groundY(b.m.position.x, b.m.position.z)) { root.remove(b.m); bolts.splice(i, 1); } }
    for (var j = fx.length - 1; j >= 0; j--) { var f = fx[j]; f.t -= dt; if (f.v) { f.m.position.addScaledVector(f.v, dt); f.v.y -= 6 * dt; } if (f.m.material) f.m.material.opacity = Math.max(0, f.t * 4); if (f.t <= 0) { root.remove(f.m); fx.splice(j, 1); } }
  }

  // ───────── boot ─────────
  function boot() {
    var V = window.WAYFARER && WAYFARER.avatar && WAYFARER.avatar.visuals && WAYFARER.avatar.visuals(), sc = scene();
    if (!window.WF_PLANET || !WF_PLANET.S.cam || !V || !sc || !sc.object3D) return setTimeout(boot, 600);
    root = new THREE.Group(); root.name = 'FieldCombat'; sc.object3D.add(root); mkHud();
    try { if (!localStorage.getItem('wf-cells0')) { L() && L().give('cell', 30); localStorage.setItem('wf-cells0', '1'); } } catch (e) {}
    import('./' + BASE + 'armory-runtime.mjs?v=field1').then(function (M) {
      C.M = M; ar = new M.Armory({ THREE: THREE, loader: new THREE.GLTFLoader(), visuals: V, onChange: refresh, onPractice: function () {} });
      return ar.init().then(function () { ar.setRoom('field'); refresh(); });
    }).catch(function (e) { console.warn('field combat: ' + (e && e.message || e)); });
    var last = performance.now(); (function loop() { requestAnimationFrame(loop); var n = performance.now(); try { tick(Math.min(0.1, (n - last) / 1000), n); } catch (e) {} last = n; })();
    addEventListener('keydown', function (e) { if (e.code === 'KeyF') fire(); if (e.code === 'KeyR') toggleDraw(); });
    setInterval(refresh, 1500);
  }
  window.WF_ARMORY = window.WF_ARMORY || { open: function () { if (ar && C.M) { C.M.openLoadout(ar); var p = document.getElementById('wf-armory-panel'); if (p) { p.style.zIndex = 9000; p.style.bottom = 'calc(20px + env(safe-area-inset-bottom,0px))'; } } else toast('Armory systems still starting…'); } };
  boot();
})();
