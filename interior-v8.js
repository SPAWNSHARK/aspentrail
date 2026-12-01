// SS Wayfarer — INTERIOR RESTYLE: Architecture V8 (user, Nov 26: "the interior of both ships has to change"; exteriors, droids and the
// Captain stay copper). One shared pass on every interior page (Wayfarer rooms + the Firefly cabin), re-run while models stream in:
//   • warm copper/bronze/walnut/leather materials → V8 graphite / gunmetal / charcoal; thin trims stay copper (V8's accent line)
//   • amber/orange emissive glows → V8 white; warm lights → neutral white (preserve intensity); V9 neutral fill, warm fog → neutral
//   • big floors / walls / ceilings (≥ 10 m²) get V8's tiled base + normal + roughness maps (arch-v8/textures; deck kind per room)
// Never touched: anything under userData.wfPortal (crew, cats, the avatar, door portals), userData.keepLook (screens, art, shelves, the
// brain), the Firefly's Exterior_Shell / Gear_*, ShaderMaterials, transparent/additive glass and effects, basic-material signage.
(function () {
  if (!window.AFRAME) return;
  var THREE = AFRAME.THREE, FILE = (location.pathname.split('/').pop() || 'index.html');
  var DECK = { 'bridge.html': 'bridge', 'lounge.html': 'lounge', 'engine.html': 'engineering', 'maint.html': 'engineering', 'firefly.html': 'engineering' }[FILE] || 'corridor';
  var BASE = 'arch-v8/textures/', TL = new THREE.TextureLoader(), cache = {};
  function tex(name, color) { if (cache[name]) return cache[name]; var t = TL.load(BASE + name + '.png'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; return (cache[name] = t); }
  function surf(kind) { return { map: tex(kind + '_base', true), normalMap: tex(kind + '_normal'), roughnessMap: tex(kind + '_rough') }; }
  var PAL = { graphite: new THREE.Color(0x14181e), gunmetal: new THREE.Color(0x232a33), charcoal: new THREE.Color(0x090c10), copper: new THREE.Color(0x3d4854), white: new THREE.Color(0x9aa6b2), blue: new THREE.Color(0x6fdcff), neutral: new THREE.Color(0xc4ccd4) };
  var hsl = {}, done = new WeakMap(), swapped = new WeakMap();
  function warm(c) { c.getHSL(hsl); return hsl.s > 0.18 && (hsl.h < 0.15 || hsl.h > 0.96); }
  function skip(o) { for (var q = o; q; q = q.parent) { var u = q.userData || {}; if (u.wfPortal || u.keepLook || u.v8Skip) return true; if (/^Exterior_Shell|^Gear_/.test(q.name || '')) return true; if (q.el && q.el.id === 'brain') return true; } return false; }
  function planarUV(geo, tile) {
    var p = geo.attributes.position, n = geo.attributes.normal; if (!p || !n) return;
    var uv = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) { var ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay > 0.7) { uv[i * 2] = x / tile; uv[i * 2 + 1] = z / tile; } else if (ax > az) { uv[i * 2] = z / tile; uv[i * 2 + 1] = y / tile; } else { uv[i * 2] = x / tile; uv[i * 2 + 1] = y / tile; } }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  var bb = new THREE.Box3(), sz = new THREE.Vector3(), wn = new THREE.Vector3();
  // Nov 30 (user: floors + ceilings look flat grey; lighting on them): procedural plates. FLOOR = dark graphite plates, bevel + a faint pale-blue seam inlay (emissive);
  // CEILING = dark panels with a recessed pale-blue light panel in every tile (emissive), so rooms get real overhead light fittings.
  var TT = {};
  function trimTex(kind) {
    if (TT[kind]) return TT[kind]; var S = 512, c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = S; var x = c.getContext('2d'), y = e.getContext('2d');
    y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
    if (kind === 'floor') {
      var g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#222a31'); g.addColorStop(1, '#171d23'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      for (var i = 0; i < 900; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.025) + ')'; x.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 6, 1); }
      x.strokeStyle = '#0a0d10'; x.lineWidth = 6; x.strokeRect(0, 0, S, S); x.strokeStyle = 'rgba(120,140,155,.35)'; x.lineWidth = 2; x.strokeRect(8, 8, S - 16, S - 16);
      x.strokeStyle = 'rgba(120,140,155,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(S / 2, 8); x.lineTo(S / 2, S - 8); x.moveTo(8, S / 2); x.lineTo(S - 8, S / 2); x.stroke();
      y.strokeStyle = '#6fb8d8'; y.lineWidth = 3; y.strokeRect(12, 12, S - 24, S - 24);                                   // seam inlay glows faintly
    } else if (kind === 'wall') {   // Dec 1: atrium-style gunmetal plating — two bevelled recessed panels, rivets, kick plate with a cyan hairline, brushed grain
      var gg = x.createLinearGradient(0, 0, 0, S); gg.addColorStop(0, '#46525f'); gg.addColorStop(0.5, '#38424e'); gg.addColorStop(1, '#2a323c'); x.fillStyle = gg; x.fillRect(0, 0, S, S);
      for (var q = 0; q < 700; q++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255,' : '0,0,0,') + (0.07 * Math.random()) + ')'; x.fillRect(Math.random() * S, Math.random() * S, 30 + Math.random() * 280, 1); }
      x.fillStyle = '#0a0d11'; x.fillRect(0, S * 0.9, S, S * 0.1); x.fillStyle = '#6fdcff'; x.fillRect(0, S * 0.9, S, 2); y.fillStyle = '#6fdcff'; y.fillRect(0, S * 0.9, S, 3);
      [[0.16, 0.34], [0.54, 0.32]].forEach(function (p) { var a = S * 0.06, b = S * p[0], w = S * 0.88, h = S * p[1]; x.fillStyle = '#2d3743'; x.fillRect(a, b, w, h); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 4; x.strokeRect(a, b, w / 2, h / 2); x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeRect(a + w / 2, b + h / 2, w / 2, h / 2); });
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, 3, S); x.fillRect(S - 3, 0, 3, S);
      [[0.09, 0.19], [0.91, 0.19], [0.09, 0.47], [0.91, 0.47], [0.09, 0.57], [0.91, 0.57], [0.09, 0.83], [0.91, 0.83]].forEach(function (p) { x.fillStyle = '#7a8694'; x.beginPath(); x.arc(S * p[0], S * p[1], 4.5, 0, 6.3); x.fill(); });
    } else {
      x.fillStyle = '#20272e'; x.fillRect(0, 0, S, S); x.strokeStyle = '#0b0e11'; x.lineWidth = 6; x.strokeRect(0, 0, S, S); x.strokeStyle = 'rgba(130,150,165,.3)'; x.lineWidth = 2; x.strokeRect(8, 8, S - 16, S - 16);
      x.fillStyle = '#11161b'; x.fillRect(S * 0.2, S * 0.4, S * 0.6, S * 0.2); x.fillStyle = '#eaf7ff'; x.fillRect(S * 0.23, S * 0.43, S * 0.54, S * 0.14);   // recessed light panel
      y.fillStyle = '#eaf7ff'; y.fillRect(S * 0.23, S * 0.43, S * 0.54, S * 0.14);
    }
    var m = new THREE.CanvasTexture(c), em = new THREE.CanvasTexture(e); [m, em].forEach(function (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }); m.colorSpace = THREE.SRGBColorSpace; return (TT[kind] = { map: m, em: em });
  }
  var avgC = document.createElement('canvas'); avgC.width = avgC.height = 4;
  function mapWarm(t) { if (!t || !t.image || t._wfw !== undefined) return t && t._wfw; try { var x = avgC.getContext('2d'); x.drawImage(t.image, 0, 0, 4, 4); var d = x.getImageData(0, 0, 4, 4).data, r = 0, g = 0, b = 0; for (var i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } var c = new THREE.Color(r / 16 / 255, g / 16 / 255, b / 16 / 255); t._wfw = warm(c); } catch (e) { t._wfw = false; } return t._wfw; }
  var NOBASIC = /^(firefly)$/.test((document.body && document.body.dataset.room) || '');
  function restyle(m, mesh) {
    if (m && m.isMeshBasicMaterial && !m.map && !NOBASIC && m.color && warm(m.color) && !(m.userData && m.userData.v8Skip)) {   // amber light rings/strips (Nov 30) -> the pale-blue light of the new door/UI design
      var kb = swapped.get(m); if (kb) return kb; var nb = m.clone(); nb.userData = Object.assign({}, m.userData, { v8: true }); m.color.getHSL(hsl); var l = Math.max(0.55, hsl.l); nb.color = new THREE.Color().setHSL(0.55, 0.55, l); swapped.set(m, nb); return nb; }
    if (!m || !(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) || m.transparent && m.opacity < 0.95 || m.blending === THREE.AdditiveBlending) return m;
    if (m.userData && (m.userData.v8Paint || m.userData.v8Tint)) { var k0 = swapped.get(m); if (k0) return k0; var p0 = m.clone(); p0.userData = { v8: true };
      if (m.userData.v8Paint) { p0.map = null; p0.color = PAL.gunmetal.clone(); p0.metalness = 0.6; p0.roughness = 0.55; } else { p0.color = new THREE.Color(0x6f8fc4); }   /* door frames gunmetal; leaves keep their tinted glass, metal desaturated */
      p0.needsUpdate = true; swapped.set(m, p0); return p0; }
    var canvasMap = m.map && m.map.isCanvasTexture;
    bb.setFromObject(mesh); bb.getSize(sz); var dims = [sz.x, sz.y, sz.z].sort(function (a, b) { return b - a; }), area = dims[0] * dims[1], thin = dims[1] < 0.16;
    var big = area >= 10 && !mesh.isInstancedMesh && !mesh.isSkinnedMesh;
    var emissiveWarm = m.emissive && m.emissiveIntensity > 0.05 && m.emissive.getHSL(hsl) && hsl.l > 0.08 && warm(m.emissive);
    var colourWarm = (m.color && warm(m.color)) || (canvasMap && (m.metalness || 0) > 0.3 && mapWarm(m.map));   // procedural bronze/copper canvases (Bridge ribs etc.)
    if (!big && !emissiveWarm && !colourWarm) return m;
    if (canvasMap && !big && !((m.metalness || 0) > 0.3 && mapWarm(m.map))) return m;                           // small canvas = a screen / painting / label: leave it
    var k = swapped.get(m); if (k && !big) return k;
    var n = m.clone(); n.userData = Object.assign({}, m.userData, { v8: true });
    if (big) {
      var g = mesh.geometry; if (!g.userData.v8uv) { g = mesh.geometry = g.clone(); planarUV(g, 1.6); g.userData.v8uv = true; }
      mesh.updateMatrixWorld(true); var nz = g.attributes.normal; wn.set(0, 0, 0); if (nz) { for (var i = 0; i < Math.min(nz.count, 60); i++) wn.add(new THREE.Vector3(nz.getX(i), nz.getY(i), nz.getZ(i))); wn.transformDirection(mesh.matrixWorld); }
      var kind = wn.y > 0.6 ? DECK : wn.y < -0.6 ? 'ceiling' : 'wall', S = surf(kind);
      n.map = S.map; n.normalMap = S.normalMap; n.roughnessMap = S.roughnessMap; n.normalScale = new THREE.Vector2(0.4, 0.4); n.color = new THREE.Color(0xffffff); n.metalness = 0.38; n.roughness = 0.9; if (n.envMap) n.envMapIntensity = 0.22;   /* the atrium's bright PMREM washed V8 panels out to white */
      if (n.emissiveMap) { n.emissiveMap = null; n.emissive = new THREE.Color(0x000000); }
      if (kind === 'wall') { var WT = trimTex('wall'); n.map = WT.map; n.normalMap = null; n.roughnessMap = null; n.emissiveMap = WT.em; n.emissive = new THREE.Color(0xffffff); n.emissiveIntensity = 0.5; n.roughness = 0.7; n.metalness = 0.35; if (n.envMap) n.envMapIntensity = 0.15; n.color = new THREE.Color(0xffffff); }
      if (wn.y > 0.6 || wn.y < -0.6) { var fl = wn.y > 0.6, TX = trimTex(fl ? 'floor' : 'ceil'); n.map = TX.map; n.emissiveMap = TX.em; n.emissive = new THREE.Color(0xffffff); n.emissiveIntensity = fl ? 0.28 : 0.95; n.roughness = fl ? 0.55 : 0.8; n.metalness = fl ? 0.4 : 0.3; if (n.envMap) n.envMapIntensity = fl ? 0.1 : 0.15; n.color = new THREE.Color(fl ? 0x8d949c : 0xffffff); }
    } else if (colourWarm) {
      m.color.getHSL(hsl); var metal = (m.metalness || 0) > 0.45;
      n.color = (thin && metal ? PAL.copper : hsl.l < 0.16 ? PAL.charcoal : metal ? PAL.gunmetal : PAL.graphite).clone(); if (n.envMap && n.envMapIntensity > 0.6) n.envMapIntensity = 0.6;
      if (canvasMap) n.map = null;
    }
    if (emissiveWarm) { n.emissive = (m.emissive.getHSL(hsl), hsl.s > 0.5 && hsl.h > 0.5 ? PAL.blue : PAL.white).clone(); }
    n.needsUpdate = true; if (!big) swapped.set(m, n); return n;
  }
  function pass() {
    var sc = document.querySelector('a-scene'); if (!sc || !sc.object3D) return;
    // WF_V9_BRIGHT_INTERIORS: neutral, non-shadow-casting fill for readable interiors.
    // One light per scene, including re-runs as models stream in.
    if (!sc.object3D.getObjectByName('WF_V9_InteriorFill')) {
      var fill = new THREE.HemisphereLight(0xfff4e6, 0x929ba8, 0.65);
      fill.name = 'WF_V9_InteriorFill';
      fill.userData.v8Skip = true;
      sc.object3D.add(fill);
    }
    sc.object3D.traverse(function (o) {
      if (o.isLight) {
        if (done.has(o) || skip(o)) return;
        done.set(o, 1);
        if (o.color && warm(o.color)) o.color.copy(PAL.neutral);
        // Preserve authored light intensity. Do not dim existing fixtures.
        if (o.isHemisphereLight && o.groundColor) o.groundColor.set(0x858b93);
        return;
      }
      if (!o.isMesh || done.get(o) === o.material || skip(o)) return;   /* re-check whenever A-Frame swaps a material in */
      o.material = Array.isArray(o.material) ? o.material.map(function (m) { return restyle(m, o); }) : restyle(o.material, o); done.set(o, o.material);
    });
    if (sc.object3D.fog && warm(sc.object3D.fog.color)) sc.object3D.fog.color.set(0x0c0e11);
  }
  var n = 0; (function loop() { pass(); if (++n < 24) setTimeout(loop, n < 6 ? 500 : 1500); }());
  window.WF_V8 = { pass: pass };
}());
