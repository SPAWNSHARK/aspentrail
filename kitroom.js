// SS Wayfarer — the ATRIUM KIT ROOMS (Nov 26 rebuild): Captain's Quarters (upper) and the lower deck — Medbay, Xenobiology, Mess Hall,
// Maintenance, Firefly Hangar, Engine Room. One loader for all of them: <body data-room="medbay"> + <a-entity wf-kitroom>.
// Each page loads that room's kit GLB (models/atrium/) in the kit's SHIP coordinates with its floor moved to y 0, re-skinned in the
// house style by material name (WF_KIT from atrium.js). Shell pieces (walls, trim, ribs, light strips, floor, ceiling) are merged per
// material; furniture stays as separate meshes so mobile.js's obstacle scan makes it solid. You're kept inside the room's kit outline
// (layout.json polygon → WAYFARER.bounds) or, in the round Engine Room, inside its circle and out of the reactor.
// Exit = the shared door.js room door at the kit's Door_Anchor (PORTALS[id].room) back to the atrium.
(function () {
  var THREE = AFRAME.THREE, ID = document.body.getAttribute('data-room');
  var ROOMS = {
    quarters: { glb: 'Captains_Quarters', key: 'Captains_Quarters', fy: 0.65, hello: "Captain's Quarters — your bunk, lockers and desk." },
    medbay:   { glb: 'Medbay', key: 'Medbay', fy: -5.3, hello: 'Medbay — recovery beds. You’ll wake up here if you ever pass out planetside.' },
    xeno:     { glb: 'Xenobiology', key: 'Xenobiology', fy: -5.3, hello: 'Xenobiology — specimen tanks for whatever you bring back from the surface.' },
    mess:     { glb: 'Mess_Hall', key: 'Mess_Hall', fy: -5.3, hello: 'Mess Hall & Galley.' },
    maint:    { glb: 'Maintenance_Storage', key: 'Maintenance_Storage', fy: -5.3, hello: 'Armory & Workshop.' },
    firefly:  { glb: 'Firefly_Hangar', key: 'Firefly_Hangar', fy: -5.3, extra: [['Triangular_Jaw_Dock', 0, 0, 0, 'jaw'], ['Firefly_WF01_Mobile_v11', 0, 0, 0, 'ship', 'Firefly_WF01_Mobile']], hello: 'Firefly Hangar — the Pathfinder cruiser WF-01. Tap her to board. Planet landings launch from here (coming soon).' },
    engine:   { glb: 'Engine_Room_Halcyon_Lower', circle: [0, 36, 9.0], core: 3.2, fy: -5.3, hello: 'Engine Room — the Halcyon power core, right under the Library.' }
  };
  var R = ROOMS[ID]; if (!R) return;
  var LIFT = 1.5;   // Nov 30: lower-deck rooms get 1.5 m more headroom (ceiling slab + lights lifted in merge(), wall extension built below)
  var SHELL = /^(Trim|Wall|Rib|Light_strip|Ceiling|Door_header|Circular_bulkhead|Circular_walkway|Core_rim|Power_conduit|Dock_guide)|_floor$/;
  function toast(t) { var e = document.getElementById('room-prompt'); if (!e) return; e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(function () { e.style.opacity = 0; }, 4200); }

  function reskin(root, M) { root.traverse(function (o) { if (o.isMesh) o.material = M[(o.material && o.material.name) || 'steel'] || M.steel; }); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function L() { return window.WF_LIFE; }

  // ───────── ROOM JOBS (user, Nov 26: "Finish"): tap a piece of furniture (≤ 3.5 m) — a glowing ring on the deck marks each one ─────────
  var css = document.createElement('style');
  css.textContent = '#kr-panel{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;display:none;width:min(94vw,460px);max-height:58vh;overflow:auto;padding:16px;border-radius:22px;box-sizing:border-box;' +
    'background:linear-gradient(150deg,rgba(255,255,255,.14),rgba(255,255,255,.03)),rgba(26,16,10,.72);-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border:1px solid rgba(255,200,140,.3);color:#fff;font:500 14px -apple-system,system-ui,sans-serif}' +
    '#kr-panel h3{margin:0 0 8px;font:800 12px -apple-system,system-ui,sans-serif;letter-spacing:3px;color:#ffc98a;text-align:center}#kr-panel p{margin:6px 0;color:#f0e0cc;line-height:1.45}' +
    '#kr-panel button{display:block;width:100%;margin:8px 0 0;padding:11px;border-radius:13px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.09);color:#fff;font:600 14px -apple-system,system-ui,sans-serif;text-align:left}' +
    '#kr-panel textarea{width:100%;min-height:140px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.3);color:#fff;font:15px Georgia,serif;padding:10px}' +
    '#kr-panel .row{display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.08)}#kr-panel .row b{font-size:22px}#kr-fadeb{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:59;transition:opacity 1.2s}';
  document.head.appendChild(css);
  var JOBS = { models: {}, meshes: [], spots: [], panel: null };
  function panel(title, html, buttons) {
    var el = JOBS.panel || (JOBS.panel = document.createElement('div')); el.id = 'kr-panel'; if (!el.parentNode) { document.body.appendChild(el); ['pointerdown', 'touchstart', 'mousedown', 'click', 'wheel', 'keydown'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); }); }
    el.innerHTML = '<h3>' + title + '</h3>' + (html || ''); (buttons || []).concat([['Close', function () {}]]).forEach(function (b) { var x = document.createElement('button'); x.innerHTML = b[0]; x.onclick = function () { if (b[1]() !== false) closeP(); }; el.appendChild(x); });
    el.style.display = 'block'; window.WAYFARER.frozen = true;
  }
  function closeP() { if (JOBS.panel) JOBS.panel.style.display = 'none'; window.WAYFARER.frozen = false; }
  function blackout(ms, mid) { var f = document.getElementById('kr-fadeb'); if (!f) { f = document.createElement('div'); f.id = 'kr-fadeb'; document.body.appendChild(f); } f.style.opacity = 1; setTimeout(function () { if (mid) mid(); f.style.opacity = 0; }, ms); }
  function speak(t, v) { if (window.WF_SOUND && WF_SOUND.speak) WF_SOUND.speak(t, v || 'intercom'); }
  function findMesh(re) { for (var i = 0; i < JOBS.meshes.length; i++) if (re.test(JOBS.meshes[i].name)) return JOBS.meshes[i]; return null; }

  var DISHES = [['🍜', 'Nebula noodles', 'Spicy, glowing faintly. Forge disapproves.'], ['🥟', 'Cryovale dumplings', 'Ice-cold filling, somehow perfect.'], ['🍰', 'Amber resin cake', 'A K’Vetar recipe. Sticky. Wonderful.'], ['☕', 'Bridge coffee', 'Strong enough to fly the ship yourself.']];
  var ACTIONS = {
    quarters: [
      [/^Bed_base/, '🛏 Bunk', function () { panel('YOUR BUNK', '<p>Get some sleep, Captain?</p>', [['😴 Sleep', function () { closeP(); blackout(2200, function () { L() && L().toast('Rested. Morning, Captain.'); speak('Good morning, Captain. All decks report nominal.', 'ai'); L() && L().event('sleep'); }); }]]); }],
      [/^Locker/, '🏆 Trophy locker', function () { var v = (L() && L().inv()) || {}, I = (L() && L().ITEMS) || {}, list = ['idol', 'chart', 'geode', 'tooth', 'model'].filter(function (k) { return v[k]; });
        panel('TROPHY LOCKER', list.length ? list.map(function (k) { return '<div class="row"><b>' + I[k].icon + '</b><span>' + I[k].name + (v[k] > 1 ? ' ×' + v[k] : '') + '</span></div>'; }).join('') : '<p>Empty. Curios from <b>Odds & Ends</b> at the Hiveport end up here.</p>'); }],
      [/^Console_body|^ControlScreen|^Table_top/, '📓 Captain’s log', function () { var t = load('wf-captains-log', '');
        panel("CAPTAIN'S LOG", '<p>Private notes — kept on this device.</p><textarea id="kr-log">' + String(t).replace(/</g, '&lt;') + '</textarea>', [['💾 Save entry', function () { save('wf-captains-log', document.getElementById('kr-log').value); L() && L().toast('Log saved'); L() && L().event('log'); }]]); }]
    ],
    medbay: [
      [/^Bed_base|^Mattress/, '🩺 Recovery bed', function () { panel('MEDBAY', '<p>Lie down for a check-up? (After planet landings, this is where you’ll wake up if you pass out.)</p>', [['🩺 Check-up', function () { closeP(); blackout(1800, function () { speak('Vesper to the Captain. Vitals nominal. Hydrate. Fewer bar fights.'); L() && L().event('medbay'); }); }]]); }],
      [/^Console_body|^ControlScreen/, '📋 Medical record', function () { var days = load('wf-days', []).length || 1;
        panel('MEDICAL RECORD', '<p>Patient: the Captain · Rank: ' + (window.WF_MISSIONS && WF_MISSIONS.rank ? WF_MISSIONS.rank() : 'on file') + '</p><p>Bar fights won: ' + load('wf-brawlwins', 0) + ' · Drinks at the Resin Spire: plenty.</p><p>Status: <b style="color:#7fffb0">fit for duty</b>.</p>'); }]
    ],
    xeno: [
      [/^Specimen|^Console_body|^ControlScreen/, '🧪 Specimens', function () { var D = load('wf-discoveries', []);
        panel('XENOBIOLOGY', D.length ? D.slice(-12).reverse().map(function (d) { return '<div class="row"><b>' + (d.kind === 'anomaly' ? '🌀' : '🪐') + '</b><span><b style="font-size:14px">' + (d.name || d.id || 'Sample') + '</b><br><small style="color:#d8c0a0">' + (d.note || (d.facts && d.facts[0]) || '') + '</small></span></div>'; }).join('') : '<p>No samples yet. In Flight Mode, fly close to a planet or anomaly and press <b>SCAN</b> — results are catalogued here.</p>'); L() && L().event('xeno'); }]
    ],
    mess: [
      [/^Replicator|^Galley_counter/, '🍽 Replicator', function () {
        panel('GALLEY REPLICATOR', '<p>What’ll it be?</p>', DISHES.map(function (d) { return [d[0] + ' ' + d[1], function () { L() && L().toast(d[0] + ' ' + d[1] + ' — ' + d[2]); L() && L().event('cook'); if (window.WF_SOUND) WF_SOUND.droid('affirm', 0, 0.4); }]; }).concat([['🐟 Cat treats ×3 (20 cr)', function () { if (L() && L().spend(20, 'Replicated cat treats')) { L().give('treat', 3); L().event('cook'); } }]])); }],
      [/^Table_top/, '🪑 Table', function () { L() && L().toast('You sit for a minute. The hum of the ship is oddly calming.'); }]
    ],
    maint: [
      [/^Console_body|^ControlScreen/, '🔧 Ship systems', function () { var F = load('wf-faults', []);
        panel('MAINTENANCE', F.length ? '<p>Open faults — tap the hatch where Forge marked it:</p>' + F.map(function (f) { return '<div class="row"><b>⚠</b><span>' + f.kind + ' in the ' + f.room + '</span></div>'; }).join('') : '<p>All systems green. Forge is reorganising the spanners. Again.</p>'); L() && L().event('maint'); }],
      [/^Locker/, '🧰 Spare parts', function () { L() && L().toast('Spare couplings, relays and one very old sandwich.'); }]
    ],
    engine: [
      [/^Console_body|^ControlScreen|^Reactor/, '⚛ Halcyon core', function () { var w = load('wf-warp', null), now = Date.now(), nxt = w ? Math.max(0, Math.round((w.next - now) / 1000)) : null;
        panel('HALCYON POWER CORE', '<p>Output <b>' + Math.max(60, 100 - 6 * load('wf-faults', []).length) + '%</b> · ' + (load('wf-faults', []).length ? load('wf-faults', []).length + ' open fault(s) draining output' : 'induction rings stable') + ' · next light-speed jump ' + (nxt == null ? 'unscheduled' : 'in ' + Math.floor(nxt / 60) + ' min ' + (nxt % 60) + ' s') + '.</p>',
          [['🚀 Spin up a light-speed jump now', function () { save('wf-warp', { until: 0, next: Date.now() + 25000 }); speak('Engineering to all decks. Spooling the drive. Light speed in twenty five seconds.'); L() && L().event('reactor'); }]]); }]
    ],
    firefly: [
      [/^Console_body|^ControlScreen|^Firefly|Hull|Cockpit|Wing|Engine/, '🚀 Firefly WF-01', function () {
        if (JOBS.aboard) return cabinMenu();
        panel('FIREFLY WF-01 · PATHFINDER', '<p>The ship’s mission cruiser: one cabin, two seats, lockers and a quarantine alcove.</p>', [['🚪 Board her', function () { closeP(); board(true); }], ['🚀 Launch now', function () { closeP(); board(true); setTimeout(function () { launch(); }, 600); }]]); }]
    ]
  };
  // BOARDING (Firefly v1.0 kit: the cabin is inside the model; hiding Exterior_Shell + gear shows it — kit integration.mjs showCabin)
  function wpos(o) { o.updateMatrixWorld(true); return o.getWorldPosition(new THREE.Vector3()); }
  function placeEye(at, yaw) { var cam = document.getElementById('cam'), rig = document.getElementById('player'); cam.object3D.position.set(at.x, 1.6, at.z); rig.object3D.position.y = at.y - 1.6;
    var lc = cam.components['look-controls']; if (lc && yaw != null) { lc.yawObject.rotation.y = yaw; lc.pitchObject.rotation.x = -0.05; } }
  function shell(show) { var S = JOBS.models.ship && JOBS.models.ship.scene; if (!S) return; S.traverse(function (o) { if (/^Exterior_Shell|^Gear_/.test(o.name) && o.parent && !/^Exterior_Shell|^Gear_/.test(o.parent.name)) o.visible = show; }); }
  function chip(on) { var c = document.getElementById('kr-chip');
    if (!on) { if (c) c.remove(); return; } if (c) return; c = document.createElement('button'); c.id = 'kr-chip'; c.textContent = 'CABIN MENU';
    c.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:58;padding:10px 16px;border-radius:999px;border:1px solid rgba(160,220,255,.5);background:rgba(8,14,28,.82);color:#cfeaff;font:700 11px -apple-system,system-ui,sans-serif;letter-spacing:2px';
    ['pointerdown', 'touchstart', 'mousedown'].forEach(function (n) { c.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    c.addEventListener('click', function (e) { e.stopPropagation(); cabinMenu(); }); document.body.appendChild(c); }
  // BOARDING WALK-IN (user, Nov 28): the camera stands outside the aft hatch, the hatch opens (Boarding_Hatch_Open), you walk up the ramp
  // and in (camera glide, step-up, bob), the hatch closes behind you, then you WALK the cabin aisle freely (bounds polygon); walking back
  // out through the hatch steps you out. The cabin menu is the CABIN MENU chip / tapping the ship.
  var CAB = [[-0.95, -39.3], [0.95, -39.3], [0.95, -32.45], [-0.95, -32.45]], FLOOR_IN = 1.22, EYE_IN = 1.2;
  // Cabin mode (user, Nov 28: no ceiling + can't walk): the exterior shell is hidden aboard, so a graphite ceiling plate with light panels closes the
  // cabin at the 1.3x interior height, and mobile.js collision is rescanned relative to the cabin floor (scanBase) with the shell hidden.
  function cabinMode(on) {
    var sc = document.querySelector('a-scene').object3D, g = sc.getObjectByName('CabinCeiling');
    if (g) { g.parent.remove(g); }
    window.WAYFARER.scanBase = on ? FLOOR_IN : 0;
    /* cabin exposure: hangar lights overexpose the dark cabin to pale grey — dim them while aboard */
    sc.traverse(function (o) { if (!o.isLight) return; if (on) { if (o.userData.cabBase === undefined) o.userData.cabBase = o.intensity; o.intensity = o.userData.cabBase * (o.isHemisphereLight ? 0.45 : 0.3); } else if (o.userData.cabBase !== undefined) { o.intensity = o.userData.cabBase; } });
  if (on) { var bx = new THREE.Box3(); sc.updateMatrixWorld(true); sc.traverse(function (o) { if (!o.isMesh || !o.geometry) return; for (var q = o, ok = false; q; q = q.parent) if (q.name === 'Firefly_Single_Room_Interior') ok = true; if (!ok) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (bx.max.x - bx.min.x > 1.8 || bx.max.z - bx.min.z > 2.5) o.userData.noCollide = true; }); }
    if (on) { g = new THREE.Group(); g.name = 'CabinCeiling'; var CY = 3.36, zc = (CAB[0][1] + CAB[2][1]) / 2, L = Math.abs(CAB[0][1] - CAB[2][1]) + 0.4;
      var pm = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.7, metalness: 0.4 }); pm.userData = { v8Skip: true };
      var pl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, L), pm); pl.position.set(0, CY + 0.04, zc); pl.userData.noCollide = true; g.add(pl);
      var lm = new THREE.MeshBasicMaterial({ color: 0xdff0ff, fog: false });
      for (var z = CAB[0][1] + 0.7; z < CAB[2][1]; z += 1.7) { var ls = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.5), lm); ls.position.set(0, CY - 0.005, z); ls.userData.noCollide = true; g.add(ls); }
      sc.add(g); }
    setTimeout(function () { var c = document.querySelector('[wayfarer-mobile]'); if (c && c.components['wayfarer-mobile']) c.components['wayfarer-mobile'].scanSolids(); }, 300);
  }
  function board(on) {
    var S = JOBS.models.ship && JOBS.models.ship.scene; if (!S) return;
    if (on && !JOBS.aboard && !JOBS.walkIn) {
      JOBS.walkIn = { t: -1, shell: false }; window.WAYFARER.frozen = true; JOBS.savedBounds = window.WAYFARER.bounds;
      placeEye(new THREE.Vector3(0, 1.6, -30.2), 0); if (JOBS.ramp) { JOBS.ramp.visible = true; JOBS.ramp.scale.z = 0.01; } speak('Boarding ramp extending.');
      return cabinRuntime(function (C) { var go = function () { JOBS.walkIn.t = 0; JOBS.cabinC = C; };
        if (!C) return go(); L() && L().toast('Boarding hatch opening…'); if (window.WF_SOUND) WF_SOUND.droid('servo', 0, 0.5);
        C.set('Boarding_Hatch', true).then(go).catch(go); }); }
    if (on) return;
    JOBS.aboard = false; JOBS.walkIn = null; window.WAYFARER.eyeH = 1.6; window.WAYFARER.frozen = false; if (JOBS.ramp) { JOBS.ramp.visible = false; JOBS.ramp.userData.light.intensity = 0; } cabinMode(false); window.WAYFARER.bounds = JOBS.savedBounds || window.WAYFARER.bounds; chip(false); shell(true);
    placeEye(new THREE.Vector3(0, 1.6, -31.0), Math.PI);
  }
  function boardTick(dt) {
    var w = JOBS.walkIn; if (!w || w.t < 0) return; w.t += Math.min(dt, 50) / 1000; var D = 3.4, u = Math.min(1, w.t / D), e = u * u * (3 - 2 * u),
      z = -30.2 + (-34.9 + 30.2) * e, step = Math.min(1, Math.max(0, (-z - 30.85) / 2.25)), y = FLOOR_IN * step + EYE_IN + Math.sin(w.t * 7.5) * 0.018 * (1 - u * 0.6);
    if (JOBS.ramp) { var ru = Math.min(1, w.t / 1.1); JOBS.ramp.scale.z = Math.max(0.01, ru * ru * (3 - 2 * ru)); JOBS.ramp.userData.light.intensity = 3 * Math.min(1, w.t / 0.8) * (w.shell ? Math.max(0, 1 - (w.t - D * 0.8) / 0.7) : 1); }
    var cam = document.getElementById('cam'), rig = document.getElementById('player'); cam.object3D.position.set(0, 1.6, z); rig.object3D.position.y = y - 1.6; window.WAYFARER.eyeH = EYE_IN;
    if (!w.shell && z < -33.5) { w.shell = true; shell(false); }
    if (u >= 1) { JOBS.walkIn = null; JOBS.aboard = true; rig.object3D.position.y = FLOOR_IN + EYE_IN - 1.6; window.WAYFARER.eyeH = EYE_IN; window.WAYFARER.bounds = CAB; window.WAYFARER.frozen = false; cabinMode(true);
      if (JOBS.cabinC) JOBS.cabinC.set('Boarding_Hatch', false).catch(function () {}); chip(true);
      L() && L().toast('Aboard the Firefly — walk the cabin. Pilot seats up front; walk back out the hatch to leave.'); if (window.WF_SOUND) WF_SOUND.droid('servo', 0, 0.4); }
  }
  // FIREFLY v1.1 CABIN (crew/firefly-cabin.mjs = the pack's cabin_runtime.mjs): six live displays fed from real game state, and the
  // animated lockers / quarantine door / work tray / mission display / boarding hatch. allowBoarding = docked in the hangar (pressurised).
  function cabinState() {
    var near = load('wf-near', null), up = load('wf-upgrades', {}), mis = load('wf-mission', null), disc = load('wf-discoveries', []), F = load('wf-faults', []), cr = load('wf-credits', 0);
    return { mode: 'docked', allowBoarding: true,
      NAV: { 'LAST WORLD': near || 'VARKESH', 'BERTH': 'WAYFARER BOW', 'GEAR': 'DOWN', 'JAW': 'CLOSED' },
      SYSTEMS: { 'ENGINE': 'MK ' + ((up.engine || 0) + 1), 'SHIELD': 'MK ' + ((up.shield || 0) + 1), 'GUNS': 'MK ' + ((up.gun || 0) + 1), 'HULL PAINT': (up.paint || 'copper').toUpperCase(), 'SHIP FAULTS': F.length ? F.length + ' OPEN' : 'NONE' },
      MISSION: mis ? { 'CONTRACT': String(mis.title || mis.type || 'ACTIVE').toUpperCase(), 'TARGET': String(mis.target || mis.planet || '-').toUpperCase(), 'PROGRESS': (mis.progress || 0) + ' / ' + (mis.need || mis.n || 1), 'REWARD': (mis.reward || '?') + ' CR' } : { 'CONTRACT': 'NONE', 'BOARD': 'HIVEPORT JOBS' },
      QUARANTINE: { 'SPECIMENS': disc.length, 'LATEST': disc.length ? String(disc[disc.length - 1].name).toUpperCase() : '-', 'SEAL': 'NOMINAL', 'BIOHAZARD': 'NONE' },
      HATCH: { 'PRESSURE': '1.00 ATM', 'STATUS': 'DOCKED · SAFE', 'BOARDING': 'PERMITTED' },
      COMMS: { 'WAYFARER': 'LINK OK', 'HIVEPORT': near && /hive/i.test(near) ? 'IN RANGE' : 'RELAY', 'CREDITS': cr + ' CR' } };
  }
  function cabinRuntime(cb) {
    if (JOBS.cabin) return cb && cb(JOBS.cabin); var S = JOBS.models.ship; if (!S || !S.scene.getObjectByName('Display_NAV')) return cb && cb(null);   /* v1.0 fallback has no cabin rig */
    import('./crew/firefly-cabin.mjs?v=1').then(function (Mo) { try { JOBS.cabin = Mo.bindFireflyCabin({ THREE: THREE, root: S.scene, clips: S.animations, getState: cabinState, onDisplay: function (n) { showDisplay(n); } }); } catch (e) { console.warn('firefly cabin', e); JOBS.cabin = null; } cb && cb(JOBS.cabin); }).catch(function (e) { console.warn(e); cb && cb(null); });
  }
  function showDisplay(n) { var st = cabinState()[n] || {}; panel('WF-01 · ' + n, Object.keys(st).map(function (k) { return '<div class="row"><b style="font-size:13px;color:#ffc98a;min-width:120px">' + k + '</b><span>' + st[k] + '</span></div>'; }).join('')); }
  var MECH = { Locker_1: '🧰 Locker 1', Locker_2: '🧰 Locker 2', Locker_3: '🧰 Locker 3', Quarantine: '🧪 Quarantine door', Work_Tray: '🛠 Work tray', Mission_Display: '🖥 Mission display' };
  function toggle(name) { var C = JOBS.cabin; if (!C) return; JOBS.mech = JOBS.mech || {}; var open = !JOBS.mech[name]; C.set(name, open).then(function () { JOBS.mech[name] = open; }).catch(function (e) { L() && L().toast(String(e.message || e)); }); if (window.WF_SOUND) WF_SOUND.droid('servo', 0, 0.5); }
  function cabinMenu() { cabinRuntime(function (C) {
    var b = [['🧑‍✈️ Take the pilot’s seat & launch', function () { closeP(); launch(); }]];
    if (C) { Object.keys(MECH).forEach(function (k) { b.push([MECH[k] + ' — ' + ((JOBS.mech || {})[k] ? 'close' : 'open'), function () { toggle(k); setTimeout(cabinMenu, 1400); return false; }]); });
      ['NAV', 'SYSTEMS', 'MISSION', 'QUARANTINE', 'HATCH', 'COMMS'].forEach(function (n) { b.push(['📟 ' + n + ' display', function () { showDisplay(n); return false; }]); }); }
    b.push(['🚪 Step out', function () { closeP(); board(false); }]);
    panel('FIREFLY CABIN', '<p>Two pilot seats up front, three lockers, the quarantine alcove, a folding work tray and six live displays.</p>', b); }); }

  // the hangar launch: the lower bow jaw swings open (kit Jaw_Open), the Firefly rides the dock down and away, then Flight Mode
  function launch() {
    clearTimeout(JOBS.menuT); chip(false); closeP(); var J = JOBS.models.jaw, S = JOBS.models.ship; if (!J || !S) { location.href = 'minigame.html?ship=firefly'; return; }
    window.WAYFARER.frozen = true; if (window.WF_SOUND) WF_SOUND.alarm && WF_SOUND.alarm(); speak('Hangar control. Bow doors opening. Good hunting, Captain.');
    if (window.WF_LAUNCHCINE && !JOBS.cineBusy) { JOBS.cineBusy = true; L() && L().event('launch'); var scn = document.querySelector('a-scene');   /* Dec 2: exterior launch cinematic replaces the first-person ride */
      WF_LAUNCHCINE.run(scn, { onEnd: function () { blackout(900, function () {}); setTimeout(function () { location.href = 'minigame.html?ship=firefly'; }, 800); } }).then(function () { JOBS.cine = true; }).catch(function (e) { console.warn('launch cine', e); JOBS.cineBusy = false; JOBS.cine = false; launchOld(); }); return; }
    launchOld(); }
  function launchOld() { var J = JOBS.models.jaw, S = JOBS.models.ship;
    var mix = new THREE.AnimationMixer(J.scene), clip = THREE.AnimationClip.findByName(J.animations, 'Jaw_Open'); if (clip) { var a = mix.clipAction(clip); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); }
    var gear = S.animations && THREE.AnimationClip.findByName(S.animations, 'Landing_Gear_Retract'), smix = new THREE.AnimationMixer(S.scene); if (gear) { var g = smix.clipAction(gear); g.setLoop(THREE.LoopOnce); g.clampWhenFinished = true; g.play(); }
    if (JOBS.bow) JOBS.bow.visible = false; JOBS.launchT = 0; JOBS.mix = mix; JOBS.smix = smix; L() && L().event('launch');
    var S = JOBS.models.ship.scene, pilot = S.getObjectByName('Pilot_Anchor') || S.getObjectByName('Pilot_Seat_Anchor');
    if (JOBS.aboard && pilot) { JOBS.ride = pilot; var lc0 = document.getElementById('cam').components['look-controls']; if (lc0) { lc0.yawObject.rotation.y = 0; lc0.pitchObject.rotation.x = -0.1; } }   /* ride out in the pilot's seat */
    else { var cam = document.getElementById('cam'); cam.object3D.position.set(9, 1.6, -27); var lc = cam.components['look-controls']; if (lc) { lc.yawObject.rotation.y = Math.atan2(9, 11); lc.pitchObject.rotation.x = -0.32; } }   /* watch from the hangar's starboard side */
  }
  // FURNITURE UPGRADE 01 (furniture.js): the kit's blockout furniture is hidden (still tappable for the room jobs) and the pack's piece is
  // placed at the same spot: long axis matched, front (+Z) facing the room centre — chairs face their nearest table.
  var SWAP = {
    mess:     [['dining_table', /^Table_top/, /^Table_(top|base)/, 1.0, 'x'], ['dining_chair', /^Seat(_\d+)?$/, /^Seat/, 0.7, null, 'table'], ['bar_counter', /^Galley_counter/, /^Galley_counter/, 0.5, 'x']],
    maint:    [['crew_locker', /^Locker(_\d+)?$/, /^Locker/, 0.5], ['holodeck_utility_table', /^Table_top/, /^Table_(top|base)/, 1.0, 'x']]
  };
  function swapFurniture() {
    var R0 = SWAP[ID]; if (!R0 || !window.WF_FURN) return; var C = JOBS.center || { x: 0, z: 0 }, tables = [], jobs = [];
    var bbox = function (o) { return new THREE.Box3().setFromObject(o); };
    R0.forEach(function (rule) {
      JOBS.meshes.filter(function (m) { return rule[1].test(m.name); }).forEach(function (a) {
        var b = bbox(a), c = b.getCenter(new THREE.Vector3());
        JOBS.meshes.forEach(function (m) { if (!rule[2].test(m.name)) return; var mc = bbox(m).getCenter(new THREE.Vector3()); if (Math.hypot(mc.x - c.x, mc.z - c.z) < rule[3]) { b.union(bbox(m)); m.visible = false; } });
        var cc = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), yaw;
        var toC = Math.atan2(C.x - cc.x, C.z - cc.z);
        if (rule[4]) { var alongX = sz.x >= sz.z; yaw = (rule[4] === 'z') === alongX ? Math.PI / 2 : 0;   /* long axis */
          var fx = Math.sin(yaw), fz = Math.cos(yaw); if (fx * Math.sin(toC) + fz * Math.cos(toC) < 0) yaw += Math.PI; }        /* front toward the room */
        else yaw = toC;
        if (/table|desk|counter/.test(rule[0])) tables.push(cc);
        jobs.push({ id: rule[0], at: cc, yaw: yaw, faceTable: rule[5] === 'table' });
      });
    });
    jobs.forEach(function (j) {
      if (j.faceTable && tables.length) { var t = tables.slice().sort(function (a, b) { return Math.hypot(a.x - j.at.x, a.z - j.at.z) - Math.hypot(b.x - j.at.x, b.z - j.at.z); })[0]; j.yaw = Math.atan2(t.x - j.at.x, t.z - j.at.z); }
      WF_FURN.place(j.id, { position: [j.at.x, 0, j.at.z], yaw: j.yaw }).catch(function (e) { console.warn('furniture', j.id, e); });
    });
    JOBS.swapped = jobs.map(function (j) { return j.id; });
  }
  JOBS.setup = function (sc) {
    swapFurniture();
    this.sc = sc;
    if (ID === 'firefly') {   // open space below/ahead of the bow jaw
      var n = 1500, pos = new Float32Array(n * 3); for (var i = 0; i < n; i++) { var u = Math.random() * 2 - 1, th = Math.random() * 6.283, q = Math.sqrt(1 - u * u); pos.set([q * Math.cos(th) * 400, Math.abs(u) * 400 - 20, -Math.abs(q * Math.sin(th)) * 400 - 40], i * 3);   /* Nov 28: stars only out beyond the open bow, not all round the bay */ }
      var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sc.object3D.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.4, sizeAttenuation: false, fog: false })));
    } var ringG = new THREE.RingGeometry(0.42, 0.5, 40), self = this;
    if (ID === 'firefly' && this.models.ship) { var anc = this.models.jaw && this.models.jaw.scene.getObjectByName('Firefly_Docking_Anchor'); if (anc) anc.add(this.models.ship.scene); this.models.ship.scene.scale.y = 1.3; /* Nov 28: taller cruiser = 1.3 m headroom for the avatar (user) */ this.models.ship.scene.traverse(function (o) { if (o.isMesh) self.meshes.push(o); }); }
    if (ID === 'firefly' && this.models.ship) { var sp0 = this.models.ship.scene, bb0 = new THREE.Box3().setFromObject(sp0), c0 = bb0.getCenter(new THREE.Vector3()), r0 = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 60), new THREE.MeshBasicMaterial({ color: 0x6fd0ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
      r0.rotation.x = -Math.PI / 2; sc.object3D.add(r0); r0.position.set(c0.x, 0.03, c0.z + 2); this.spots.push({ A: ACTIONS.firefly[0], m: sp0, c: c0, ring: r0 }); }
    (ACTIONS[ID] || []).forEach(function (A) {
      var m = findMesh(A[0]); if (!m) return; var bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3());
      var ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2;
      sc.object3D.add(ring); ring.position.set(c.x, 0.02, c.z); self.spots.push({ A: A, m: m, c: c, ring: ring });
    });
    var down = null;
    addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    addEventListener('pointerup', function (e) {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12 || (JOBS.panel && JOBS.panel.style.display === 'block') || (e.target.closest && e.target.closest('#wf-btns,#wf-set,.wf-ctl,#wf-joy,#wf-stick'))) return;
      var cam = sc.camera, r = sc.renderer.domElement.getBoundingClientRect(), lock = !!document.pointerLockElement, nd = new THREE.Vector2(lock ? 0 : (e.clientX - r.left) / r.width * 2 - 1, lock ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1);
      var rc = new THREE.Raycaster(); rc.setFromCamera(nd, cam); var hits = rc.intersectObjects(self.spots.map(function (s) { return s.m; }), true);
      if (!hits.length || hits[0].distance > 4.5) return;
      for (var i = 0; i < self.spots.length; i++) { var sp = self.spots[i], hit = false; hits[0].object.traverseAncestors(function (a) { if (a === sp.m) hit = true; }); if (hits[0].object === sp.m || hit) { sp.A[2](); return; } }
    });
  };
  JOBS.tick = function (t, dt) {
    if (this.cine && window.WF_LAUNCHCINE) { WF_LAUNCHCINE.tick(dt); return; }
    boardTick(dt); if (this.aboard && !this.walkIn && !window.WAYFARER.frozen && document.getElementById('cam').object3D.position.z > -33.0) board(false);
    if (this.cabin) this.cabin.update(Math.min(dt, 50) / 1000);
    this.hangTick(t, dt, this.launchT != null);
    var k = 0.5 + 0.5 * Math.sin(t / 400); this.spots.forEach(function (s) { s.ring.material.opacity = 0.3 + 0.35 * k; });
    if (this.launchT != null) { var s = Math.min(dt, 50) / 1000; this.launchT += s; this.mix.update(s); this.smix.update(s);
      var sh = this.models.ship.scene, T = this.launchT;
      if (!this.plume) { var bb = new THREE.Box3().setFromObject(sh), cc = bb.getCenter(new THREE.Vector3()); this.y0 = sh.position.y;
        var mat = new THREE.SpriteMaterial({ map: glowTex('120,200,255'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 }); this.plume = new THREE.Sprite(mat);
        this.plume.position.copy(sh.worldToLocal(new THREE.Vector3(cc.x, cc.y, bb.max.z + 0.2))); sh.add(this.plume); this.plumeScale = 1 / Math.max(0.01, sh.scale.x); this.plume.scale.set(0.01, 0.01, 1);
        this.fl = new THREE.PointLight(0x8fd0ff, 0, 14, 1.6); this.fl.position.copy(this.plume.position); sh.add(this.fl); }
      if (T > 1.6) { var h = Math.min(1, (T - 1.6) / 1.4); sh.position.y = this.y0 + 0.35 * (h * h * (3 - 2 * h)); }                               /* lifts off the cradle */
      var pw = Math.min(1, Math.max(0, (T - 1.8) / 1.5)); this.plume.material.opacity = pw * (0.75 + 0.25 * Math.sin(T * 40)); var ps = (1.2 + pw * 3.2 + (T > 3.2 ? (T - 3.2) * 2 : 0)) * this.plumeScale; this.plume.scale.set(ps, ps * 0.7, 1); this.fl.intensity = pw * 14;
      if (T > 3.2) { var u = T - 3.2; sh.position.z -= u * u * 1.8 * s * 10; if (T > 3.6) sh.position.y -= 0 ; }
      if (T > 2.2 && T < 6) { var sk = 0.004 * Math.min(1, (T - 2.2)); var cm = document.getElementById('cam'); if (!this.ride && cm) { cm.object3D.position.y = 1.6 + (Math.random() - 0.5) * sk * 2; } }
      if (!this.said1 && T > 0.6) { this.said1 = true; speak('Clamps released.'); } if (!this.said2 && T > 2.4) { this.said2 = true; speak('Thrusters hot. Launching.'); }
      if (T > 6.2 && !this.gone) { this.gone = true; blackout(900, function () {}); setTimeout(function () { location.href = 'minigame.html?ship=firefly'; }, 800); }
      if (!this.ride) { var cam = document.getElementById('cam'), lc = cam.components['look-controls'], sw = wpos(sh), dx = sw.x - cam.object3D.position.x, dz = sw.z - cam.object3D.position.z, dy = sw.y + 1.2 - 1.6;
        if (lc) { lc.yawObject.rotation.y += (Math.atan2(-dx, -dz) - lc.yawObject.rotation.y) * Math.min(1, s * 3); lc.pitchObject.rotation.x += (Math.atan2(dy, Math.hypot(dx, dz)) - lc.pitchObject.rotation.x) * Math.min(1, s * 3); } }
      if (this.ride) { var rp = wpos(this.ride); placeEye(new THREE.Vector3(rp.x, rp.y + 0.15, rp.z), null); } }
  };


  // ───────── HANGAR ENCLOSURE (Nov 28, user: "the firefly room is fucked up completely"; inspo = ribbed cargo-bay tunnel + panelled hangar with a window on space) ─────────
  // The kit hangar only had side walls to z −42 and NO ceiling (open to the stars). Build: wall extensions to the bow, a panelled ceiling with ribs and
  // glowing light panels, wall pilasters with vertical light strips, grated deck lanes, and a planet out past the open bow.
  function panelTex(base, seam, grate) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    if (grate) { x.fillStyle = '#05070a'; for (var i = 0; i < 16; i++) for (var j = 0; j < 16; j++) x.fillRect(i * 16 + 3, j * 16 + 3, 10, 10); x.fillStyle = '#c8902a'; for (var k = 0; k < 4; k++) x.fillRect(k * 64 + 29, 0, 6, 3); }
    else { x.strokeStyle = seam; x.lineWidth = 3; x.strokeRect(2, 2, 252, 252); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
      for (var n = 0; n < 900; n++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 1); } }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function buildHangar(root, sc) {
    var X = 13.2, Z0 = -22.8, Z1 = -46.5, H = 4.6, L = Z0 - Z1, g = new THREE.Group(); g.name = 'HangarEnclosure'; sc.object3D.add(g); JOBS.enclosure = g;   /* world coords: root is shifted by -fy */
    var tw = panelTex('#3b434c', '#1b2026'); tw.repeat.set(8, 1);
    var wallM = new THREE.MeshStandardMaterial({ map: tw, roughness: 0.75, metalness: 0.35, side: THREE.DoubleSide }); wallM.userData = { v8Skip: true };
    var tc = panelTex('#3d464f', '#171c21'); tc.repeat.set(10, 8);
    var ceilM = new THREE.MeshBasicMaterial({ map: tc, color: 0xb4bec8, side: THREE.DoubleSide, fog: false });
    var ribM = new THREE.MeshStandardMaterial({ color: 0x20262d, roughness: 0.6, metalness: 0.55 }), lightM = new THREE.MeshBasicMaterial({ color: 0xd6ecff, fog: false }), cyanM = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, fog: false });
    function box(w, h, d, m, x, y, z, name) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (name) b.name = name; b.userData.v8Skip = true; g.add(b); return b; }
    var bow = new THREE.Group(); bow.name = 'HangarBow'; bow.userData.wfNoBatch = true; g.add(bow); JOBS.bow = bow; var bz = Z1 + 0.15;
    function bbox(w, h, d, m, x, y, z, name) { var b = box(w, h, d, m, x, y, z, name); g.remove(b); bow.add(b); return b; }
    bbox(5.2, H, 0.3, wallM, -10.6, H / 2, bz, 'BowL'); bbox(5.2, H, 0.3, wallM, 10.6, H / 2, bz, 'BowR'); bbox(16, 0.7, 0.3, wallM, 0, 0.35, bz, 'BowSill'); bbox(16, 0.7, 0.3, wallM, 0, H - 0.35, bz, 'BowHead');
    bbox(16.2, 0.06, 0.34, cyanM, 0, 0.72, bz + 0.02, 'BowFrameLo'); bbox(16.2, 0.06, 0.34, cyanM, 0, H - 0.72, bz + 0.02, 'BowFrameHi'); bbox(0.06, H - 1.4, 0.34, cyanM, -8.05, H / 2, bz + 0.02, 'BowFrameL'); bbox(0.06, H - 1.4, 0.34, cyanM, 8.05, H / 2, bz + 0.02, 'BowFrameR');
    for (var mx = -6; mx <= 6; mx += 4) bbox(0.22, H - 1.4, 0.36, ribM, mx, H / 2, bz, 'BowMullion');
    bbox(16, H - 1.4, 0.02, new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.06, depthWrite: false, fog: false }), 0, H / 2, bz + 0.1, 'BowGlass');
    var zc = (Z0 + Z1) / 2;
    box(2 * X, 0.2, L, ceilM, 0, H, zc, 'HangarCeiling');
    var ext = 42.1 - 46.5 < 0 ? 4.4 : 0; box(0.3, H, 4.5, wallM, -X + 0.1, H / 2, -44.25, 'HangarWallL'); box(0.3, H, 4.5, wallM, X - 0.1, H / 2, -44.25, 'HangarWallR');
    for (var z = -26; z >= -46; z -= 3) {
      box(2 * X, 0.28, 0.4, ribM, 0, H - 0.14, z, 'HangarRib');
      [-1, 1].forEach(function (sd) { box(0.5, H, 0.45, ribM, sd * (X - 0.45), H / 2, z, 'HangarPilaster'); box(0.04, H - 0.7, 0.05, cyanM, sd * (X - 0.74), H / 2, z - 0.02, 'HangarStrip'); });
      for (var k = -2; k <= 2; k++) box(1.9, 0.05, 1.2, lightM, k * 4.4, H - 0.05, z - 1.5, 'HangarLight');
    }
    // grated deck lanes + a lit centre rail either side of the cradle
    var gt = panelTex('#2a3038', '#000', true); gt.repeat.set(2, 6); var gm = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.5, metalness: 0.6 });
    [-6.5, 6.5].forEach(function (x) { var p = new THREE.Mesh(new THREE.PlaneGeometry(4, L), gm); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, zc); p.name = 'HangarGrate'; p.userData.v8Skip = true; g.add(p); box(0.12, 0.02, L, cyanM, x > 0 ? 4.35 : -4.35, 0.02, zc, 'HangarRail'); });
    buildHangarDetail(g, X, Z0, Z1, H);
    // lights
    [-28, -35, -42].forEach(function (z) { var l = new THREE.PointLight(0xe8f2ff, 6, 18, 1.6); l.position.set(0, 2.9, z); g.add(l); });
    // the planet out past the open bow
    var tex = new THREE.TextureLoader().load('images/planets/auralis.jpg'); tex.colorSpace = THREE.SRGBColorSpace;
    var pl = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshBasicMaterial({ map: tex, fog: false })); pl.position.set(-30, 14, -190); pl.name = 'HangarPlanet'; sc.object3D.add(pl);
  }

  // HANGAR DETAIL + LIVE PARTS (Nov 28, user: "loading dock, cruiser and animation could still use work"): hazard-striped landing pad with a pulsing ring,
  // chevrons chasing toward the bow doors, hazard bands + pipe runs on the walls, crates, an overhead gantry with a roaming crane, rotating beacons.
  function stripeTex(a, b, w, h) { var c = document.createElement('canvas'); c.width = 128; c.height = 128; var x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 128, 128); x.fillStyle = a;
    for (var i = -128; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 128); x.lineTo(i + 16, 128); x.lineTo(i + 144, 0); x.lineTo(i + 128, 0); x.fill(); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function glowTex(rgb) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function buildHangarDetail(g, X, Z0, Z1, H) {
    buildRamp(g); var HG = JOBS.hang = { chase: [], beacons: [], ringMats: [], crane: null }, PZ = -36.2, zc = (Z0 + Z1) / 2, L = Z0 - Z1;
    function box(w, h, d, m, x, y, z, name) { var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.name = name; b.userData.v8Skip = true; g.add(b); return b; }
    var steel = new THREE.MeshStandardMaterial({ color: 0x3a424b, roughness: 0.55, metalness: 0.65 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c2127, roughness: 0.6, metalness: 0.5 });
    var haz = new THREE.MeshStandardMaterial({ map: stripeTex('#f0b020', '#14171b', 6, 1), roughness: 0.7, metalness: 0.2 });
    // landing pad: hazard border + pulsing double ring + cross marks (pad sits just above the deck; noCollide so the cradle area stays walkable)
    var padHaz = new THREE.MeshStandardMaterial({ map: stripeTex('#f0b020', '#14171b', 10, 1), roughness: 0.7, metalness: 0.2 });
    [[-1, 0], [1, 0]].forEach(function (sd) { var b = box(0.5, 0.012, 11, padHaz, sd[0] * 5.4, 0.018, PZ, 'PadHazard'); b.userData.noCollide = true; });
    [[-1], [1]].forEach(function (sd) { var b = box(11.3, 0.012, 0.5, padHaz, 0, 0.018, PZ + sd[0] * 5.25, 'PadHazardEnd'); b.userData.noCollide = true; });
    [3.6, 4.4].forEach(function (r, i) { var m = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, fog: false, depthWrite: false }); HG.ringMats.push(m);
      var rg = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.07, 64), m); rg.rotation.x = -Math.PI / 2; rg.position.set(0, 0.03, PZ); rg.name = 'PadRing'; rg.userData.noCollide = true; rg.userData.v8Skip = true; g.add(rg); });
    // chevrons chasing toward the bow doors down both guide lanes (Dec 3 perf: one mesh, each pair fades through its vertex alpha)
    var cp = [], cc = [];
    for (var i = 0; i < 10; i++) { var from = cp.length / 3; [-3.0, 3.0].forEach(function (x) {
      var sh = new THREE.Shape(); sh.moveTo(-0.28, 0); sh.lineTo(0, -0.34); sh.lineTo(0.28, 0); sh.lineTo(0.2, 0.05); sh.lineTo(0, -0.2); sh.lineTo(-0.2, 0.05);
      var sg = new THREE.ShapeGeometry(sh).toNonIndexed(); sg.rotateX(-Math.PI / 2); sg.translate(x, 0.03, -41 - i * 0.55); var sp = sg.attributes.position;
      for (var v = 0; v < sp.count; v++) { cp.push(sp.getX(v), sp.getY(v), sp.getZ(v)); cc.push(1, 1, 1, 0.2); } sg.dispose(); });
      HG.chase.push({ from: from, to: cp.length / 3, i: i }); }
    var chg = new THREE.BufferGeometry(); chg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); chg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4));
    var chm = new THREE.Mesh(chg, new THREE.MeshBasicMaterial({ color: 0x7fd8ff, vertexColors: true, transparent: true, fog: false, depthWrite: false })); chm.name = 'Chevrons'; chm.userData.noCollide = true; chm.userData.v8Skip = true; g.add(chm); HG.chevrons = chm;
    // wall hazard bands, pipe runs, tool lockers, crates
    [-1, 1].forEach(function (sd) {
      var hb = box(0.06, 0.28, L - 1.5, haz, sd * (X - 0.72), 0.42, zc, 'WallHazard'); hb.userData.noCollide = true;
      [3.15, 3.5].forEach(function (y, k) { var pm = new THREE.Mesh(new THREE.CylinderGeometry(0.09 - k * 0.02, 0.09 - k * 0.02, L - 1, 12), steel); pm.rotation.x = Math.PI / 2; pm.position.set(sd * (X - 0.95), y, zc); pm.name = 'HangarPipe'; pm.userData.v8Skip = true; pm.userData.noCollide = true; g.add(pm); });
      for (var z = -27.5; z > -46; z -= 3) { var br = box(0.18, 0.5, 0.12, dark, sd * (X - 0.95), 3.3, z, 'PipeBracket'); br.userData.noCollide = true; }
      [-30, -41].forEach(function (z, k) { box(0.8, 1.9, 1.5, steel, sd * (X - 1.35), 0.95, z, 'ToolLocker'); box(0.04, 1.5, 1.1, new THREE.MeshBasicMaterial({ color: k ? 0xffb060 : 0x7fd8ff, fog: false }), sd * (X - 1.74), 1.0, z, 'LockerLight').userData.noCollide = true; });
    });
    [[-11.0, -33.5, 1.2], [-11.2, -34.9, 0.9], [11.0, -36.5, 1.3], [10.9, -45, 1.0], [-10.9, -45.3, 0.9]].forEach(function (c, k) { var cm = new THREE.MeshStandardMaterial({ map: stripeTex(k % 2 ? '#c8cdd2' : '#e8a020', '#2a3038', 2, 2), roughness: 0.65, metalness: 0.35 }); cm.userData = { v8Skip: true }; var b = box(c[2], c[2], c[2], cm, c[0], c[2] / 2, c[1], 'Crate'); b.rotation.y = k * 0.3; });
    // overhead gantry: two rails along the hall, a cross-beam that travels, crane block on a cable
    [-5.5, 5.5].forEach(function (x) { box(0.3, 0.3, L - 1, dark, x, H - 0.55, zc, 'GantryRail').userData.noCollide = true; box(0.05, 0.05, L - 1, new THREE.MeshBasicMaterial({ color: 0xffb060, fog: false }), x, H - 0.72, zc, 'GantryLine').userData.noCollide = true; });
    var cr = new THREE.Group(); cr.name = 'GantryCrane'; cr.userData.wfNoBatch = true; var bm = box(11.4, 0.34, 0.5, steel, 0, 0, 0, 'GantryBeam'); g.remove(bm); cr.add(bm);
    var tr = box(0.9, 0.5, 0.9, dark, 0, -0.3, 0, 'GantryTrolley'); g.remove(tr); cr.add(tr); var cb = box(0.04, 1.3, 0.04, steel, 0, -1.2, 0, 'GantryCable'); g.remove(cb); cr.add(cb);
    var hk = box(0.4, 0.28, 0.4, new THREE.MeshStandardMaterial({ color: 0xd8a020, roughness: 0.5, metalness: 0.4 }), 0, -1.95, 0, 'GantryHook'); g.remove(hk); cr.add(hk); [bm, tr, cb, hk].forEach(function (o) { o.userData.noCollide = true; });
    cr.position.set(0, H - 0.4, -30); g.add(cr); HG.crane = cr;
    // rotating beacons on the four hangar corner pilasters (amber; red + faster while launching)
    [[-X + 0.9, -27], [X - 0.9, -27], [-X + 0.9, -45], [X - 0.9, -45]].forEach(function (b) {
      var gr = new THREE.Group(); gr.position.set(b[0], H - 0.9, b[1]); gr.userData.wfNoBatch = true; var base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 12), dark); base.userData.wfStatic = true; gr.add(base);
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa030, fog: false })); bulb.position.y = 0.12; gr.add(bulb);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 14, 1, true), new THREE.MeshBasicMaterial({ map: glowTex('255,160,50'), color: 0xffffff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      var beam = new THREE.Group(); beam.add(cone); cone.rotation.z = Math.PI / 2; cone.position.x = 1.6; gr.add(beam); gr.userData.noCollide = true; gr.traverse(function (o) { o.userData.noCollide = true; o.userData.v8Skip = true; });
      g.add(gr); HG.beacons.push({ g: gr, beam: beam, bulb: bulb, cone: cone, ph: b[0] + b[1] }); });
  }

  // Dec 3 perf: hangar static batching (batch.js). The enclosure and kit room merge once the material passes have settled; the bow wall,
  // the dock jaw and every rigid part of the Firefly merge only within themselves, so hiding and animating them works as before.
  function batchHangar(el, sc) {
    if (!window.WF_BATCH) return;
    var jaw = JOBS.models.jaw && JOBS.models.jaw.scene; if (jaw) jaw.userData.wfNoBatch = true;   /* holds the ship too */
    WF_BATCH.run(sc.object3D, function () { return [el.object3D, JOBS.enclosure]; }, function () {
      function rigid(root, moving, keep) {   /* one merge per node that moves or hides on its own */
        if (!root) return; var units = [root];
        root.traverse(function (o) { if (keep && keep.test(o.name)) o.userData.wfNoBatch = true; else if (o !== root && moving.test(o.name)) units.push(o); });
        units.forEach(function (u) { u.userData.wfNoBatch = true; });
        units.forEach(function (u) { u.userData.wfNoBatch = false; WF_BATCH.local(u); u.userData.wfNoBatch = true; });
      }
      JOBS.bow.userData.wfNoBatch = false; WF_BATCH.local(JOBS.bow);
      if (jaw) rigid(jaw.getObjectByName('Wayfarer_Lower_Jaw_Hinge'), /(?!)/, /^Firefly_Docking_Anchor$/);
      var ship = JOBS.models.ship && JOBS.models.ship.scene;
      if (ship) rigid(ship, /^(Exterior_Shell|Gear_(Nose|Port|Starboard)|Firefly_Single_Room_Interior|(Boarding_Hatch|Locker_\d|Mission_Display|Work_Tray)_Hinge|Quarantine_Door)$/, /^Display_(NAV|SYSTEMS|MISSION|QUARANTINE|HATCH|COMMS)$/);
    });
  }

  // FIREFLY EXTERIOR LIVE PARTS + BOARDING RAMP (Nov 28, user: "Firefly boarding + hull"): nav lights (red port / green starboard / white tail strobe),
  // pulsing engine-fan glow on the aft face, a warm hatch light, and a real boarding ramp that extends from the hatch sill to the deck while you board.
  function shipLive(sh) {
    var HG = JOBS.hang; if (!HG || HG.shipDone) return; HG.shipDone = true; HG.nav = [];
    function loc(x, y, z) { return sh.worldToLocal(new THREE.Vector3(x, y, z)); }
    function spr(rgb, x, y, z, size) { var m = new THREE.SpriteMaterial({ map: glowTex(rgb), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }); var q = new THREE.Sprite(m); q.position.copy(loc(x, y, z)); var k = 1 / Math.max(0.01, sh.scale.x); q.scale.set(size * k, size * k, 1); q.userData.noCollide = true; sh.add(q); return { s: q, m: m, k: k }; }
    var bb = new THREE.Box3().setFromObject(sh), cy = 1.9;
    HG.nav.push({ t: 'steady', o: spr('255,40,30', bb.min.x + 0.05, cy, -37.2, 0.55) }, { t: 'steady', o: spr('40,255,90', bb.max.x - 0.05, cy, -37.2, 0.55) });
    HG.nav.push({ t: 'strobe', o: spr('255,255,255', 0, bb.max.y - 0.05, -34.2, 0.9) });
    HG.nav.push({ t: 'fan', o: spr('120,210,255', -2.05, 1.75, -32.9, 2.1) }, { t: 'fan', o: spr('120,210,255', 2.05, 1.75, -32.9, 2.1) });
  }
  function buildRamp(g) {
    if (JOBS.ramp) return JOBS.ramp;
    var HZ = -33.1, HY = 1.28, W = 1.2, grp = new THREE.Group(); grp.name = 'BoardRamp'; grp.userData.wfNoBatch = true; grp.position.set(0, HY, HZ); var ang = Math.atan2(HY, 2.3), len = Math.hypot(HY, 2.3);
    var arm = new THREE.Group(); arm.rotation.x = ang; grp.add(arm);
    var plank = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, len), new THREE.MeshStandardMaterial({ map: stripeTex('#b9c2cc', '#2a3038', 1, 1.2), roughness: 0.6, metalness: 0.5 })); plank.position.z = len / 2; plank.userData.v8Skip = true; plank.userData.noCollide = true; arm.add(plank);
    [-1, 1].forEach(function (sd) { var e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, len), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, fog: false })); e.position.set(sd * (W / 2), 0.04, len / 2); e.userData.noCollide = true; e.userData.v8Skip = true; arm.add(e); });
    var l = new THREE.PointLight(0xffd29a, 0, 8, 1.6); l.position.set(0, 0.4, 0.2); grp.add(l); grp.userData.light = l; grp.userData.noCollide = true; grp.visible = false; grp.scale.z = 0.01; g.add(grp); JOBS.ramp = grp; return grp;
  }
  JOBS.hangTick = function (t, dt, alert) {
    var HG = this.hang; if (!HG) return; var s = t / 1000, k = 0.5 + 0.5 * Math.sin(s * 2.4);
    if (!HG.shipDone && this.models.ship && this.models.ship.scene) { try { shipLive(this.models.ship.scene); } catch (e) { console.warn('shipLive', e); } }
    if (HG.nav) HG.nav.forEach(function (n) { var m = n.o.m; if (n.t === 'strobe') m.opacity = (s % 1.4) < 0.12 ? 1 : 0.05; else if (n.t === 'fan') { var a = alert ? 1 : 0.45 + 0.25 * Math.sin(s * 3); m.opacity = a; var sc = (1 + 0.1 * Math.sin(s * 5)) * 2.1 * n.o.k; n.o.s.scale.set(sc, sc, 1); } else m.opacity = 0.65 + 0.35 * Math.sin(s * 2 + n.o.s.position.x); });
    HG.ringMats.forEach(function (m, i) { m.opacity = alert ? 0.5 + 0.5 * Math.abs(Math.sin(s * 6)) : 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(s * 2 - i * 1.3)); if (alert) m.color.setHex(0xffb040); });
    if (HG.chevrons) { var ca = HG.chevrons.geometry.attributes.color; HG.chase.forEach(function (c) { var ph = (s * (alert ? 5 : 2.2) - c.i * 0.45) % 3, o = ph < 0 ? 0.15 : Math.max(0.12, 1 - ph * 0.9); for (var v = c.from; v < c.to; v++) ca.array[v * 4 + 3] = o; }); ca.needsUpdate = true; if (alert) HG.chevrons.material.color.setHex(0xffb040); }
    HG.beacons.forEach(function (b) { b.beam.rotation.y = s * (alert ? 7 : 2.2) + b.ph; var c = alert ? 0xff3a2a : 0xffa030; b.bulb.material.color.setHex(c); });
    if (HG.crane && !this.launchT) { HG.crane.position.z = -35 + Math.sin(s * 0.18) * 8; HG.crane.children[1].position.x = Math.sin(s * 0.27) * 4; HG.crane.children[2].position.x = HG.crane.children[1].position.x; HG.crane.children[3].position.x = HG.crane.children[1].position.x; }
  };
  window.WF_ROOMJOBS = { jobs: JOBS, actions: ACTIONS, launch: launch, panel: panel, board: board };
  AFRAME.registerComponent('wf-kitroom', {
    init: function () { var self = this, sc = this.el.sceneEl; if (sc.hasLoaded) this.build(sc); else sc.addEventListener('loaded', function () { self.build(sc); }); },
    build: function (sc) {
      var K = window.WF_KIT; if (ID !== 'firefly' && ID !== 'engine') K.ceilLift = LIFT; var M = K.mats(K.envMap(sc.renderer)); M.floor.roughness = 0.42; M.floor.envMapIntensity = 0.7; if (ID === 'firefly') { M.floor.color.setHex(0x14181d); M.floor.roughness = 0.55; M.floor.metalness = 0.3; M.floor.envMapIntensity = 0.22; if (M.floor.map) M.floor.map = null; } var root = new THREE.Group(), self = this; root.position.y = -R.fy; this.el.object3D.add(root);
      var walk = [], loader = new THREE.GLTFLoader(), list = [[R.glb, 0, 0, 0]].concat(R.extra || []), left = list.length, failed = [];
      list.forEach(function (q) {
        loader.load('models/atrium/' + q[0] + '.glb?v=1', function (g) {
          if (q[4]) { JOBS.models[q[4]] = g; root.add(g.scene); if (q[4] !== 'ship') reskin(g.scene, M);   /* the Firefly keeps its own PBR copper */ if (--left === 0) self.ready(failed); return; }   // animated pieces stay whole
          var m = K.merge(g.scene, walk, function (o) { return !SHELL.test(o.name) && !SHELL.test((o.parent && o.parent.name) || ''); });
          m.position.set(q[1], q[2], q[3]); root.add(m); JOBS.meshes = JOBS.meshes.concat(m.children); if (--left === 0) self.ready(failed);
        }, null, function (e) {
          if (q[5]) { console.warn('kitroom: ' + q[0] + ' failed, falling back to ' + q[5]); var fb = q.slice(); fb[0] = q[5]; fb[5] = null; loader.load('models/atrium/' + fb[0] + '.glb?v=1', function (g) { JOBS.models[fb[4]] = g; root.add(g.scene); if (--left === 0) self.ready(failed); }, null, function () { failed.push(q[0]); if (--left === 0) self.ready(failed); }); return; }   /* Firefly v1.1 → v1.0 */
          console.error('kitroom', q[0], e); failed.push(q[0]); if (--left === 0) self.ready(failed); });
      });
      // lights: warm amber pools over the room
      var flat = new THREE.Group(); this.el.object3D.add(flat); flat.add(new THREE.HemisphereLight(0xffd8b0, 0x1a0e06, 0.5));
      fetch('reference/atrium-kit/layout.json').then(function (r) { return r.json(); }).then(function (LY) {
        var poly = R.circle ? null : (LY.rooms[R.key] && LY.rooms[R.key].polygon), cx = 0, cz = 0;
        if (poly) { poly.forEach(function (p) { cx += p[0]; cz += p[1]; }); cx /= poly.length; cz /= poly.length; JOBS.center = { x: cx, z: cz }; window.WAYFARER.bounds = poly.map(function (p) { return [p[0], p[1]]; }); }
        else { cx = R.circle[0]; cz = R.circle[1]; var c = []; for (var i = 0; i < 48; i++) { var a = i / 48 * Math.PI * 2; c.push([cx + Math.sin(a) * R.circle[2], cz + Math.cos(a) * R.circle[2]]); } window.WAYFARER.bounds = c; }
        if (poly && K.ceilLift) { var ex = new THREE.Group(); ex.name = 'WallExtension'; var em = new THREE.MeshStandardMaterial({ color: 0x2a3036, metalness: 0.4, roughness: 0.75, side: THREE.DoubleSide }); em.userData.v8Skip = true; var y0 = -1.98, pos = [], idx = [];
          for (var pi = 0; pi < poly.length; pi++) { var A1 = poly[pi], B1 = poly[(pi + 1) % poly.length], v0 = pos.length / 3; pos.push(A1[0], y0, A1[1], B1[0], y0, B1[1], B1[0], y0 + K.ceilLift + 0.02, B1[1], A1[0], y0 + K.ceilLift + 0.02, A1[1]); idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); }
          var eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); eg.setIndex(idx); eg.computeVertexNormals(); var emesh = new THREE.Mesh(eg, em); emesh.userData.noCollide = true; ex.add(emesh);
          root.add(ex); }
        [[0, 0], [3, 2], [-3, -2]].forEach(function (o, i) { var l = new THREE.PointLight(i ? 0xffb060 : 0xffc890, i ? 3 : 5, 14, 1.8); l.position.set(cx + o[0], 2.7, cz + o[1]); flat.add(l); });
        if (ID === 'engine') { var core = new THREE.PointLight(0x3fe0c8, 10, 16, 1.6); core.position.set(0, 1.6, 36); flat.add(core); }
      }).catch(function (e) { console.error(e); });
      if (ID === 'firefly') buildHangar(root, sc);
      window.WAYFARER.door.roomExit(ID);
      this.spawn();
    },
    ready: function (failed) { var f = document.getElementById('wf-fade'); if (f) f.style.opacity = '0'; if(failed && failed.length){toast('ROOM LOAD ERROR: '+failed.join(', '));console.error('Room missing required assets',failed);return;} toast(R.hello); JOBS.setup(this.el.sceneEl); if (ID === 'firefly') batchHangar(this.el, this.el.sceneEl); if (window.WF_LIFE) WF_LIFE.event('room:' + ID); },
    spawn: function () {
      if (ID === 'firefly' && /[?&]from=fly/.test(location.search)) { var cam0 = document.getElementById('cam'); cam0.object3D.position.set(5.5, 1.6, -33); var l0 = cam0.components['look-controls']; if (l0 && l0.yawObject) l0.yawObject.rotation.y = Math.atan2(5.5, 5); setTimeout(function () { toast('The Firefly is back in her cradle. Welcome home, Captain.'); }, 1200); return; }
      var P = window.WAYFARER.door.PORTALS[ID].room, a = P.rot * Math.PI / 180, cam = document.getElementById('cam'), p = cam.object3D.position;
      p.x = P.x + Math.sin(a) * 1.4; p.z = P.z + Math.cos(a) * 1.4;
      var lc = cam.components['look-controls']; if (lc && lc.yawObject) lc.yawObject.rotation.y = a + Math.PI;   // facing into the room
    },
    tick: function (t, dt) {   // Engine Room: keep clear of the reactor core
      JOBS.tick(t, dt); if (!R.core) return; var p = document.getElementById('cam').object3D.position, dx = p.x - R.circle[0], dz = p.z - R.circle[1], d = Math.hypot(dx, dz);
      if (d < R.core && d > 1e-3) { p.x = R.circle[0] + dx / d * R.core; p.z = R.circle[1] + dz / d * R.core; }
    }
  });
}());
