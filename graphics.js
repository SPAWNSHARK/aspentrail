/* graphics.js — central graphics manager (user Dec 8, lighting & materials upgrade, stage 1).
   Owns the cinematic grade for every A-Frame page: filmic (ACES) tone mapping, exposure relative to each page's authored exposure, and a
   cheap vignette. Presets: performance / balanced (default) / cinematic. Key 'wf-gfx' (device). Battery: no post-processing, no extra render
   passes; the vignette is one static CSS gradient. Pixel ratio / shadows stay with the existing Performance (Saver) switch in menubar.js.
   API: WF_GFX.preset() / set(name) / presets / apply(). Later stages add materials, environment reflections and baked light here. */
(function () {
  var KEY = 'wf-gfx', PRESETS = { performance: { exp: 1.0, vig: 0, env: 0, det: 0 }, balanced: { exp: 0.9, vig: 0.5, env: 1.0, det: 1 }, cinematic: { exp: 0.82, vig: 0.7, env: 1.3, det: 1.4 } }, base = null, vig = null, envTex = null, nTex = null, aoTex = null;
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
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#16263a'); bg.addColorStop(0.42, '#0d1a2a'); bg.addColorStop(0.5, '#1c3248'); bg.addColorStop(0.58, '#0a121c'); bg.addColorStop(1, '#05080d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 8; i++) { var x = (i + 0.5) * W / 8; var lg = g.createLinearGradient(x - 26, 0, x + 26, 0); lg.addColorStop(0, 'rgba(190,225,255,0)'); lg.addColorStop(0.5, 'rgba(215,240,255,1)'); lg.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = lg; g.fillRect(x - 26, 26, 52, 7); }   // ceiling light rows
    for (var j = 0; j < 16; j++) { var px = (j + 0.5) * W / 16; var cg = g.createLinearGradient(0, 70, 0, 170); cg.addColorStop(0, 'rgba(63,217,255,0)'); cg.addColorStop(0.2, 'rgba(63,217,255,.95)'); cg.addColorStop(0.8, 'rgba(63,217,255,.95)'); cg.addColorStop(1, 'rgba(63,217,255,0)'); g.fillStyle = cg; g.fillRect(px - 2, 70, 4, 100); }   // cyan pillar strips
    [[40, 128], [170, 120], [300, 132], [430, 124]].forEach(function (a) { var ag = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], 16); ag.addColorStop(0, 'rgba(255,165,70,.9)'); ag.addColorStop(1, 'rgba(255,165,70,0)'); g.fillStyle = ag; g.fillRect(a[0] - 16, a[1] - 16, 32, 32); });
    var fl = g.createLinearGradient(0, 150, 0, 215); fl.addColorStop(0, 'rgba(63,200,240,.22)'); fl.addColorStop(1, 'rgba(63,200,240,0)'); g.fillStyle = fl; g.fillRect(0, 150, W, 65);   // cyan light spilled on the floor
    var tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping; tex.colorSpace = T.SRGBColorSpace;
    var pm = new T.PMREMGenerator(r); envTex = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose(); return envTex;
  }
  function envK(m, k) {   // reflection strength by material type: metals mirror the room, painted/rough surfaces get a faint sheen, glass a light one
    if (m.transparent && m.opacity < 1) return 0.35 * k; var met = m.metalness || 0, rg = m.roughness === undefined ? 0.6 : m.roughness;
    if (met > 0.5) return (0.8 + 0.7 * (1 - rg)) * k; if (met > 0.15) return 0.5 * k; return (rg < 0.35 ? 0.55 : 0.22) * k;
  }
  function applyEnv(sc, T, r, P) {
    var on = P.env > 0, had = !!sc.object3D.environment; if (on) sc.object3D.environment = makeEnv(T, r); else sc.object3D.environment = null;
    var seen = new Set(); sc.object3D.traverse(function (o) { if (!o.material) return; [].concat(o.material).forEach(function (m) {
      if (!m || seen.has(m) || !m.isMeshStandardMaterial || m.envMap) return; seen.add(m); var k = on ? envK(m, P.env) : 0;
      if (m.envMapIntensity !== k || had !== on) { m.envMapIntensity = k; m.needsUpdate = true; } }); });
  }

  /* STAGE 3: surface depth. One shared fine brushed/scuffed NORMAL map for metal materials, and one shared edge-darkening AO map (fake contact
     shadow at panel edges) for materials used only by box meshes (uv 0..1 per face). Both are small canvases built once; no lights, no passes.
     Skipped: Hiveport (own look), skinned meshes, transparent/glass, UV-less geometry, materials that already have a normal/AO map. */
  function makeNormal(T) {
    if (nTex) return nTex; var N = 128, h = new Float32Array(N * N), i, x, y;
    for (i = 0; i < N * N; i++) h[i] = Math.random() * 0.15;
    for (y = 0; y < N; y++) { var row = Math.random() * 0.5; for (x = 0; x < N; x++) h[y * N + x] += row; }   // horizontal brushed streaks
    for (i = 0; i < 90; i++) { var sx = Math.random() * N, sy = Math.random() * N, len = 6 + Math.random() * 22, a = Math.random() * 6.283; for (var t = 0; t < len; t++) { var px = (sx + Math.cos(a) * t) | 0, py = (sy + Math.sin(a) * t) | 0; h[((py + N) % N) * N + ((px + N) % N)] += 0.6; } }   // fine scratches
    var c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), d = g.createImageData(N, N), k = 1.6;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k, l = Math.sqrt(dx * dx + dy * dy + 1), o = (y * N + x) * 4;
      d.data[o] = (-dx / l * 0.5 + 0.5) * 255; d.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; d.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); nTex = new T.CanvasTexture(c); nTex.wrapS = nTex.wrapT = T.RepeatWrapping; nTex.repeat.set(3, 3); return nTex;
  }
  function makeAO(T) {
    if (aoTex) return aoTex; var N = 64, c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), d = g.createImageData(N, N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var e = Math.min(x, y, N - 1 - x, N - 1 - y) / (N * 0.5), v = 0.38 + 0.62 * Math.min(1, Math.pow(e * 3.2, 0.8)), o = (y * N + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v * 255; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); aoTex = new T.CanvasTexture(c); return aoTex;
  }
  function applyDetail(sc, T, P) {
    if (/station/i.test(location.pathname)) return; var on = P.det > 0, info = new Map();
    sc.object3D.traverse(function (o) { if (!o.material || !o.geometry || o.isSkinnedMesh) return; var uv = o.geometry.attributes && o.geometry.attributes.uv, box = o.geometry.type === 'BoxGeometry';
      [].concat(o.material).forEach(function (m) { if (!m || !m.isMeshStandardMaterial) return; var e = info.get(m) || { uv: true, box: true }; if (!uv) e.uv = false; if (!box) e.box = false; info.set(m, e); }); });
    info.forEach(function (e, m) {
      var st = m.userData.gx3 || (m.userData.gx3 = { n: false, a: false }), ch = false;
      var wantN = on && e.uv && !m.transparent && (m.metalness || 0) >= 0.3 && !m.normalMap || (st.n && on && m.normalMap === nTex);
      var wantA = on && e.uv && e.box && !m.transparent && !m.aoMap || (st.a && on && m.aoMap === aoTex);
      if (wantN && !st.n) { m.normalMap = makeNormal(T); st.n = true; ch = true; } else if (!wantN && st.n && m.normalMap === nTex) { m.normalMap = null; st.n = false; ch = true; }
      if (wantN && st.n) m.normalScale.set(0.45 * P.det, 0.45 * P.det);
      if (wantA && !st.a) { m.aoMap = makeAO(T); st.a = true; ch = true; } else if (!wantA && st.a && m.aoMap === aoTex) { m.aoMap = null; st.a = false; ch = true; }
      if (wantA && st.a) m.aoMapIntensity = 0.9 * P.det;
      if (ch) m.needsUpdate = true;
    });
  }
  function apply() {
    var sc = document.querySelector('a-scene'), r = sc && sc.renderer, T = window.AFRAME && AFRAME.THREE; if (!r || !T) return;
    if (base === null) base = r.toneMappingExposure || 1.1;
    var P = PRESETS[name()]; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = base * P.exp;
    try { applyEnv(sc, T, r, P); } catch (e) { console.warn('gfx env', e); }
    try { applyDetail(sc, T, P); } catch (e) { console.warn('gfx detail', e); }
    var v = vigEl(); v.style.opacity = P.vig ? String(P.vig) : '0';
  }
  window.WF_GFX = { presets: Object.keys(PRESETS), preset: name, apply: apply, set: function (n) { if (!PRESETS[n]) return false; try { WF_STORE.local.setItem(KEY, n); } catch (e) {} apply(); return true; } };
  document.addEventListener('DOMContentLoaded', function () { var sc = document.querySelector('a-scene'); if (!sc) return; if (sc.hasLoaded) apply(); else sc.addEventListener('loaded', apply); setTimeout(apply, 3500); setTimeout(apply, 9000); });
}());
