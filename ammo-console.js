/* AMMO CONSOLES (Nov 30, user: "put multiple ammo vending machines around the ship"): free energy-cell dispensers beside the room doors
   (and along both atrium decks). Tap within 5 m: reloads every gun and fills the reserve to 500 cells. Loaded on every ship page. */
(function () {
  if (/planet|station|minigame|hangar\.html/.test(location.pathname)) return;
  var THREE = AFRAME.THREE, MAXC = 500;
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  var tapM = [];
  function face(w) { var c = document.createElement('canvas'); c.width = 256; c.height = 360; var x = c.getContext('2d');
    x.fillStyle = '#071018'; x.fillRect(0, 0, 256, 360); x.strokeStyle = '#8fd4ea'; x.lineWidth = 3; x.strokeRect(8, 8, 240, 344);
    x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(138, 50); x.lineTo(96, 132); x.lineTo(132, 132); x.lineTo(112, 204); x.lineTo(166, 112); x.lineTo(130, 112); x.closePath(); x.stroke();
    x.fillStyle = '#fff'; x.font = '600 34px -apple-system,Helvetica,Arial,sans-serif'; x.textAlign = 'center'; x.fillText('AMMO', 128, 262); x.fillStyle = '#8fd4ea'; x.font = '500 20px -apple-system,Helvetica,Arial,sans-serif'; x.fillText('ENERGY CELLS', 128, 296); x.fillText('TAP TO REFILL', 128, 330);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function make() {
    var g = new THREE.Group(); g.name = 'AmmoConsole'; var steel = new THREE.MeshStandardMaterial({ color: 0x20262c, metalness: 0.75, roughness: 0.4, emissive: 0x060d13, emissiveIntensity: 1 }); steel.userData.v8Skip = true;
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.7, 0.36), steel); body.position.y = 0.85; g.add(body);
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86), new THREE.MeshBasicMaterial({ map: face(), toneMapped: false, fog: false })); scr.position.set(0, 1.1, 0.19); g.add(scr);
    var slot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: 0x05080b })); slot.position.set(0, 0.5, 0.185); g.add(slot);
    var strip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: 0x9fd8ea })); strip.position.set(0, 1.58, 0.19); g.add(strip);
    var fr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.01), new THREE.MeshBasicMaterial({ color: 0x6fdcff })); fr.position.set(0, 1.1, 0.179); g.add(fr); var lt = new THREE.PointLight(0x9fd8ea, 0.8, 4); lt.position.set(0, 1.1, 0.7); g.add(lt);
    [body, scr, slot].forEach(function (m) { m.userData.ammo = g; tapM.push(m); }); g.userData.noCollide = false; g.userData.wfBody = true; return g;
  }
  function put(sc, x, y, z, rotDeg) { var g = make(); g.position.set(x, y, z); g.rotation.y = rotDeg * Math.PI / 180; sc.object3D.add(g); setTimeout(function () { try { if (window.WF_BATCH) WF_BATCH.local(g); } catch (e) {} }, 2500); return g; }   /* ten parts become two or three draw calls; the originals stay for taps */
  function place() {
    var sc = document.querySelector('a-scene'); if (!sc || !sc.object3D || !window.WAYFARER || !WAYFARER.door || !sc.hasLoaded) return setTimeout(place, 900);
    if (page === 'index') { [[-1.9, 0, -23.78, 0], [1.9, 0, -23.78, 0]].forEach(function (q) { put(sc, q[0], q[1], q[2], q[3]); }); }
    else if (page === 'core') { put(sc, -3.75, 0, 9.27, 158); }   /* the round wall: the door-frame offset buried it behind the panelling */
    else if (page === 'xeno') { put(sc, -5.05, 0, 13.8, -90); }   /* clear of the planters and fronds */
    else { var P = WAYFARER.door.PORTALS && WAYFARER.door.PORTALS[page]; if (!P || !P.room) return; var M = WAYFARER.door.frameMatrix(P.room), v = new THREE.Vector3(3.1, 0, 0.45).applyMatrix4(M), r = P.room.rot; put(sc, v.x, v.y, v.z, r); }
    if (WAYFARER.rescan) setTimeout(function () { WAYFARER.rescan(); }, 600);
  }
  addEventListener('pointerup', function (e) {
    if (!tapM.length || (e.target.closest && e.target.closest('#wf-btns,#wf-set,.wf-ctl,#wf-joy,#wf-stick,button'))) return; var sc = document.querySelector('a-scene'); if (!sc || !sc.camera) return;
    var r = sc.renderer.domElement.getBoundingClientRect(), lock = !!document.pointerLockElement, nd = new THREE.Vector2(lock ? 0 : (e.clientX - r.left) / r.width * 2 - 1, lock ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1);
    var rc = new THREE.Raycaster(); rc.setFromCamera(nd, sc.camera); var h = rc.intersectObjects(tapM, false); if (!h.length || h[0].distance > 5) return; var L = window.WF_LIFE; if (!L) return;
    if (window.WF_COMBAT && WF_COMBAT.refillAll) WF_COMBAT.refillAll(); else L.give('cell', Math.max(0, MAXC - L.count('cell')));   /* every gun loaded + reserve full (user, Dec 5) */
    L.event && L.event('ammo'); L.toast && L.toast('All weapons reloaded · ' + MAXC + ' cells'); if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster('reload', 0, 0.7);
  }, true);
  place();
})();
