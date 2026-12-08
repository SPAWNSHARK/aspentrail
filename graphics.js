/* graphics.js — central graphics manager (user Dec 8, lighting & materials upgrade, stage 1).
   Owns the cinematic grade for every A-Frame page: filmic (ACES) tone mapping, exposure relative to each page's authored exposure, and a
   cheap vignette. Presets: performance / balanced (default) / cinematic. Key 'wf-gfx' (device). Battery: no post-processing, no extra render
   passes; the vignette is one static CSS gradient. Pixel ratio / shadows stay with the existing Performance (Saver) switch in menubar.js.
   API: WF_GFX.preset() / set(name) / presets / apply(). Later stages add materials, environment reflections and baked light here. */
(function () {
  var KEY = 'wf-gfx', PRESETS = { performance: { exp: 1.0, vig: 0, env: 0, det: 0, glow: 0, hot: 0 }, balanced: { exp: 0.9, vig: 0.5, env: 1.0, det: 1, glow: 1, hot: 1 }, cinematic: { exp: 0.82, vig: 0.7, env: 1.3, det: 1.4, glow: 1.5, hot: 1.4 } }, base = null, vig = null, envTex = null, nTex = null, aoTex = null, glowG = null, glowTex = null, halo = null, haloSig = '';
  function name() { try { var v = WF_STORE.local.getItem(KEY); return PRESETS[v] ? v : 'balanced'; } catch (e) { return 'balanced'; } }
  function vigEl() {
    if (vig) return vig; vig = document.createElement('div'); vig.id = 'wf-vig'; vig.setAttribute('aria-hidden', 'true');
    vig.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse 85% 75% at 50% 46%,rgba(2,7,14,0) 42%,rgba(2,7,14,.95) 100%)'; document.body.appendChild(vig); return vig;
  }

  /* STAGE 2: one shared, prefiltered INTERIOR reflection map (painted once on a small canvas, PMREM'd once, no per-frame cost, no outdoor sky).
     Dark graphite room, pale ceiling light rows, cyan pillar strips, a few amber spots. Assigned as scene.environment; per-material strength below. */
  function makeEnv(T, r) {
    if (envTex) return envTex;
    var W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2c4764'); bg.addColorStop(0.3, '#1d3249'); bg.addColorStop(0.46, '#4d7ea3'); bg.addColorStop(0.54, '#355a78'); bg.addColorStop(0.7, '#12202f'); bg.addColorStop(1, '#070c13'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (var k = 0; k < 16; k++) { var kx = k * W / 16; var wg = g.createLinearGradient(kx, 0, kx + W / 16, 0); wg.addColorStop(0, 'rgba(8,16,26,.0)'); wg.addColorStop(0.5, 'rgba(8,16,26,.55)'); wg.addColorStop(1, 'rgba(8,16,26,0)'); g.fillStyle = wg; g.fillRect(kx, 60, W / 16, 120); }   // dark panel gaps between lit wall panels
    for (var i = 0; i < 8; i++) { var x = (i + 0.5) * W / 8; var lg = g.createLinearGradient(x - 40, 0, x + 40, 0); lg.addColorStop(0, 'rgba(190,225,255,0)'); lg.addColorStop(0.5, 'rgba(235,248,255,1)'); lg.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = lg; g.fillRect(x - 40, 14, 80, 22); }   // ceiling light rows (bigger so they survive the blur)
    for (var j = 0; j < 16; j++) { var px = (j + 0.5) * W / 16; var cg = g.createLinearGradient(0, 64, 0, 176); cg.addColorStop(0, 'rgba(63,217,255,0)'); cg.addColorStop(0.2, 'rgba(90,230,255,1)'); cg.addColorStop(0.8, 'rgba(90,230,255,1)'); cg.addColorStop(1, 'rgba(63,217,255,0)'); g.fillStyle = cg; g.fillRect(px - 4, 64, 8, 112); }   // cyan pillar strips
    [[40, 128], [170, 120], [300, 132], [430, 124]].forEach(function (a) { var ag = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], 22); ag.addColorStop(0, 'rgba(255,170,80,.95)'); ag.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = ag; g.fillRect(a[0] - 22, a[1] - 22, 44, 44); });
    var fl = g.createLinearGradient(0, 150, 0, 215); fl.addColorStop(0, 'rgba(63,200,240,.35)'); fl.addColorStop(1, 'rgba(63,200,240,0)'); g.fillStyle = fl; g.fillRect(0, 150, W, 65);
    var tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping; tex.colorSpace = T.SRGBColorSpace;
    var pm = new T.PMREMGenerator(r); envTex = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose(); return envTex;
  }
  function envK(m, k) {   // reflection strength by material type: metals mirror the room, painted/rough surfaces get a faint sheen, glass a light one
    if (m.transparent && m.opacity < 1) return 0.35 * k; var met = m.metalness || 0, rg = m.roughness === undefined ? 0.6 : m.roughness;
    if (met > 0.5) return (1.7 + 1.2 * (1 - rg)) * k; if (met > 0.15) return 0.9 * k; return (rg < 0.35 ? 0.7 : 0.3) * k;
  }
  function applyEnv(sc, T, r, P) {
    var EK = /holodeck/i.test(location.pathname) ? 0.3 : 1; P = { env: P.env * EK }; var on = P.env > 0, had = !!sc.object3D.environment; if (on) sc.object3D.environment = makeEnv(T, r); else sc.object3D.environment = null;
    var seen = new Set(); sc.object3D.traverse(function (o) { if (!o.material) return; [].concat(o.material).forEach(function (m) {
      if (!m || seen.has(m) || !m.isMeshStandardMaterial || m.envMap) return; seen.add(m); var k = on ? envK(m, P.env) : 0; if (m.userData.gx2r === undefined) m.userData.gx2r = m.roughness; if ((m.metalness || 0) >= 0.5 && !m.transparent) m.roughness = on ? Math.max(0.12, Math.min(m.userData.gx2r, 0.62 - 0.12 * P.env)) : m.userData.gx2r;
      if (m.envMapIntensity !== k || had !== on) { m.envMapIntensity = k; m.needsUpdate = true; } }); });
  }

  /* STAGE 3: surface depth. One shared fine brushed/scuffed NORMAL map for metal materials, and one shared edge-darkening AO map (fake contact
     shadow at panel edges) for materials used only by box meshes (uv 0..1 per face). Both are small canvases built once; no lights, no passes.
     Skipped: Hiveport (own look), skinned meshes, transparent/glass, UV-less geometry, materials that already have a normal/AO map. */
  function makeNormal(T) {
    if (nTex) return nTex; var N = 128, h = new Float32Array(N * N), i, x, y;
    for (i = 0; i < N * N; i++) h[i] = Math.random() * 0.15;
    for (y = 0; y < N; y++) { var row = Math.random() * 0.18; for (x = 0; x < N; x++) h[y * N + x] += row; }   // horizontal brushed streaks
    /* long scratches removed Dec 8 (too coarse when UVs stretch over big panels) */
    var c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), d = g.createImageData(N, N), k = 1.6;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k, l = Math.sqrt(dx * dx + dy * dy + 1), o = (y * N + x) * 4;
      d.data[o] = (-dx / l * 0.5 + 0.5) * 255; d.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; d.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); nTex = new T.CanvasTexture(c); nTex.wrapS = nTex.wrapT = T.RepeatWrapping; return nTex;
  }
  var nCl = {};
  function normalFor(T, dim, uvmax) {   /* texture repeat from the biggest mesh using the material, so grain keeps a roughly real-world size */
    var r = uvmax > 1.05 ? 1 : Math.max(1, Math.min(10, Math.round(dim / 0.7))); if (nCl[r]) return nCl[r];
    var t = makeNormal(T).clone(); t.repeat.set(r, r); t.needsUpdate = true; return nCl[r] = t;
  }
  function makeAO(T) {
    if (aoTex) return aoTex; var N = 64, c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), d = g.createImageData(N, N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var e = Math.min(x, y, N - 1 - x, N - 1 - y) / (N * 0.5), v = 0.38 + 0.62 * Math.min(1, Math.pow(e * 3.2, 0.8)), o = (y * N + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v * 255; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); aoTex = new T.CanvasTexture(c); return aoTex;
  }
  function applyDetail(sc, T, P) {
    if (/station/i.test(location.pathname)) return; var on = P.det > 0, info = new Map();
    sc.object3D.traverse(function (o) { if (!o.material || !o.geometry || o.isSkinnedMesh) return; var uv = o.geometry.attributes && o.geometry.attributes.uv, box = o.geometry.type === 'BoxGeometry';
      [].concat(o.material).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; var e = info.get(m) || { uv: true, box: true, dim: 0, uvmax: 0 }; if (!uv) e.uv = false; if (!box) e.box = false; if (uv) { var mx = 0; for (var q = 0; q < Math.min(uv.count, 64); q++) mx = Math.max(mx, uv.getX(q), uv.getY(q)); e.uvmax = Math.max(e.uvmax, mx); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); var sz = o.geometry.boundingBox.getSize(new T.Vector3()).multiply(o.getWorldScale(new T.Vector3())); e.dim = Math.max(e.dim, Math.max(sz.x, sz.y, sz.z)); } info.set(m, e); }); });
    info.forEach(function (e, m) {
      var st = m.userData.gx3 || (m.userData.gx3 = { n: false, a: false }), ch = false;
      var wantN = on && e.uv && !m.transparent && (m.metalness || 0) >= 0.3 && !m.normalMap || (st.n && on && m.normalMap && m.normalMap.image === makeNormal(T).image);
      var wantA = on && e.uv && e.box && !m.transparent && !m.aoMap || (st.a && on && m.aoMap === aoTex);
      if (wantN && !st.n) { m.normalMap = normalFor(T, e.dim, e.uvmax); st.n = true; ch = true; } else if (!wantN && st.n && m.normalMap && m.normalMap.image === makeNormal(T).image) { m.normalMap = null; st.n = false; ch = true; }
      if (wantN && st.n) m.normalScale.set(0.3 * P.det, 0.3 * P.det);
      if (wantA && !st.a) { m.aoMap = makeAO(T); st.a = true; ch = true; } else if (!wantA && st.a && m.aoMap === aoTex) { m.aoMap = null; st.a = false; ch = true; }
      if (wantA && st.a) m.aoMapIntensity = 0.9 * P.det;
      if (ch) m.needsUpdate = true;
    });
  }

  /* STAGE 4: simulated indirect light (no real lights). Atrium only: soft additive glow decals at every wall pillar light strip - cool cyan pools on both
     floors, cyan wall wash beside the strip, faint warm bounce under the ceiling. One shared radial texture, 3 InstancedMeshes (3 draw calls), no depth write. */
  function makeGlow(T) {
    if (glowTex) return glowTex; var N = 128, c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), rg = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,.45)'); rg.addColorStop(0.7, 'rgba(255,255,255,.1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, N, N);
    glowTex = new T.CanvasTexture(c); return glowTex;
  }
  function bakeGlow(sc, T) {
    if (glowG || !/(^|\/)(index\.html)?$/.test(location.pathname)) return; var LOWY = -5.95, HUp = 5.2, ZS = [], z, i;
    for (z = -16; z <= 17; z += 3.8) if (Math.abs(z + 14) >= 1.5 && Math.abs(z - 9) >= 1.5) ZS.push(z);
    glowG = new T.Group(); glowG.name = 'GfxGlow'; glowG.userData.v8Skip = true; glowG.userData.noCollide = true; glowG.userData.wfNoBatch = true; glowG.userData.mats = [];
    function mk(geo, col, op, place) { var m = new T.MeshBasicMaterial({ map: makeGlow(T), color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }); m.userData.v8Skip = true; m.userData.base = op; glowG.userData.mats.push(m);
      var im = new T.InstancedMesh(geo, m, ZS.length * 4), o = new T.Object3D(), k = 0; [0, LOWY].forEach(function (y0) { [-1, 1].forEach(function (sx) { ZS.forEach(function (zz) { place(o, sx, y0, zz); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }); }); });
      im.userData.v8Skip = true; im.userData.noCollide = true; im.userData.wfNoBatch = true; im.frustumCulled = false; im.renderOrder = 5; glowG.add(im); }
    var flat = new T.PlaneGeometry(2.6, 3.4), wall = new T.PlaneGeometry(3.2, 3.0), ceil = new T.PlaneGeometry(2.4, 3.2);
    mk(flat, 0x2fd0ff, 0.22, function (o, sx, y0, zz) { o.position.set(sx * 3.45, y0 + 0.025, zz); o.rotation.set(-Math.PI / 2, 0, 0); });
    mk(wall, 0x3fd9ff, 0.2, function (o, sx, y0, zz) { o.position.set(sx * 4.455, y0 + 1.6, zz); o.rotation.set(0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0); });
    mk(ceil, 0xffb878, 0.1, function (o, sx, y0, zz) { o.position.set(sx * 3.5, (y0 === 0 ? HUp - 0.07 : -0.26), zz); o.rotation.set(Math.PI / 2, 0, 0); });
    sc.object3D.add(glowG);
  }
  function applyGlow(sc, T, P) {
    try { bakeGlow(sc, T); } catch (e) { console.warn('gfx glow', e); } if (!glowG) return; glowG.visible = P.glow > 0;
    glowG.userData.mats.forEach(function (m) { m.opacity = m.userData.base * Math.min(P.glow, 1.5); });
  }

  /* STAGE 5: fake bloom, no post-processing. Every small bright light source (emissive or unlit-bright mesh under 3 m, plus the atrium's TechnoPillars / RecessedLights
     instances) gets a soft additive halo drawn as ONE THREE.Points cloud (camera-facing for free, one draw call). Hot sources are also pushed ~30 % past white
     (emissiveIntensity / colour x) so tone mapping reads them as light. Skipped: Hiveport, huge meshes (>3 m), anything invisible. Strength by preset (hot). */
  function bakeHalo(sc, T, P) {
    var skip = /station/i.test(location.pathname), pts = [], cols = [], sizes = [], hot = [], v = new T.Vector3(), bb = new T.Box3(), mtx = new T.Matrix4(), c0 = new T.Color();
    function vis(o) { for (var p = o; p; p = p.parent) if (!p.visible) return false; return true; }
    if (!skip) sc.object3D.traverse(function (o) {
      if (!o.isMesh || !o.material || o.isSkinnedMesh || o.userData.noHalo || (o.parent && o.parent.name === 'GfxGlow') || !vis(o)) return; var m = [].concat(o.material)[0], col = null;
      if (m.isMeshBasicMaterial && !m.map && !m.transparent) col = m.color; else if (m.isMeshStandardMaterial && m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() > 0 && !m.emissiveMap && !m.transparent) col = m.emissive;
      if (!col) return; var lum = (col.r + col.g + col.b) / 3; if (lum < 0.45) return; if (pts.length > 1200) return;
      if (o.isInstancedMesh) { if (!/Pillars|RecessedLights/.test(o.name)) return; o.updateWorldMatrix(true, false); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); var cn = o.geometry.boundingBox.getCenter(new T.Vector3());
        for (var i = 0; i < o.count; i++) { o.getMatrixAt(i, mtx); mtx.premultiply(o.matrixWorld); v.copy(cn).applyMatrix4(mtx); if (mtx.elements[0] === 0 && mtx.elements[5] === 0) continue; pts.push(v.x, v.y, v.z); cols.push(col.r, col.g, col.b); sizes.push(o.name === 'TechnoPillars' ? 1.3 : 1.0); }
      } else { bb.setFromObject(o); bb.getSize(v); var mx = Math.max(v.x, v.y, v.z); if (mx > 3 || mx < 0.02) return; bb.getCenter(v); pts.push(v.x, v.y, v.z); cols.push(col.r, col.g, col.b); sizes.push(Math.min(1.3, Math.max(0.35, mx * 1.6))); }
      if (!o.userData.gx5 && col) { o.userData.gx5 = 1; hot.push(m); } });
    hot.forEach(function (m) { if (m.userData.gx5b) return; m.userData.gx5b = m.isMeshBasicMaterial ? m.color.clone() : m.emissiveIntensity; });
    var sig = pts.length + ':' + hot.length; if (sig === haloSig && halo) return; haloSig = sig;
    if (halo) { sc.object3D.remove(halo); halo.geometry.dispose(); }
    if (!pts.length) { halo = null; return; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    var mat = halo && halo.material || new T.PointsMaterial({ map: makeGlow(T), vertexColors: true, size: 1, sizeAttenuation: true, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    mat.onBeforeCompile = function (sh) { sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float size2;').replace('gl_PointSize = size;', 'gl_PointSize = size * size2;'); }; mat.customProgramCacheKey = function () { return 'wfhalo'; };
    g.setAttribute('size2', new T.Float32BufferAttribute(sizes, 1));
    halo = new T.Points(g, mat); halo.name = 'GfxHalo'; halo.frustumCulled = false; halo.renderOrder = 6; halo.userData.v8Skip = true; halo.userData.noCollide = true; halo.userData.wfNoBatch = true; halo.userData.noHalo = true; sc.object3D.add(halo);
  }
  function applyHalo(sc, T, P) {
    try { bakeHalo(sc, T, P); } catch (e) { console.warn('gfx halo', e); }
    if (halo) { halo.visible = P.hot > 0; halo.material.opacity = 0.32 * Math.min(P.hot, 1.4); }
    sc.object3D.traverse(function (o) { if (!o.material) return; [].concat(o.material).forEach(function (m) { var b = m.userData && m.userData.gx5b; if (b === undefined) return; var k = 1 + 0.3 * P.hot;
      if (m.isMeshBasicMaterial) m.color.copy(b).multiplyScalar(k); else m.emissiveIntensity = b * k; }); });
  }
  function apply() {
    var sc = document.querySelector('a-scene'), r = sc && sc.renderer, T = window.AFRAME && AFRAME.THREE; if (!r || !T) return;
    if (base === null) base = r.toneMappingExposure || 1.1;
    var P = PRESETS[name()]; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = base * P.exp;
    try { applyEnv(sc, T, r, P); } catch (e) { console.warn('gfx env', e); }
    try { applyDetail(sc, T, P); } catch (e) { console.warn('gfx detail', e); }
    applyGlow(sc, T, P); applyHalo(sc, T, P);
    var v = vigEl(); v.style.opacity = P.vig ? String(P.vig) : '0';
  }
  window.WF_GFX = { presets: Object.keys(PRESETS), preset: name, apply: apply, set: function (n) { if (!PRESETS[n]) return false; try { WF_STORE.local.setItem(KEY, n); } catch (e) {} apply(); return true; } };
  document.addEventListener('DOMContentLoaded', function () { var sc = document.querySelector('a-scene'); if (!sc) return; if (sc.hasLoaded) apply(); else sc.addEventListener('loaded', apply); setTimeout(apply, 3500); setTimeout(apply, 9000); });
}());
