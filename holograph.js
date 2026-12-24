// SS Wayfarer — THE LIBRARY'S HOLOGRAPHIC BOOK + CEILING GRAPH (Dec 24). User, Dec 23: "the library room I would like that to
// actually be all files and this can function more so like the graph node viewer function in obsidian. You could replace the
// starmap orb in the center of the room with a floating holographic open book that once clicked causes you to look up and the
// ceiling window then begins to display the graph node view of everything".
// A copper emitter stands at the centre of the glass floor with an open book of light floating over it (a page turns now and
// then). Tap it: a beam climbs to the dome, your view tilts up, and the graph grows under the glass: one dot per file, one line
// per link, coloured by group, settling like Obsidian's graph view. Drag to spin, pinch / wheel to zoom, tap a dot to see what
// it is (its links light up), tap the empty sky to clear, ✕ to close.
// Where the graph comes from: window.WF_LIBRARY_GRAPH.load() -> Promise<graph | null>. The Mac app sets it (the open vault, read
// only, on this Mac). The public site has no vault, so it shows its own content instead: the Captain's Manual and the charted
// systems. Nothing here goes to the network beyond the page's own files.
//   graph = { title, note, cap?, groups: [{ id, label, color }], nodes: [{ label, group, action?: { label, run() } }], edges: [[i, j]] }
// Phone budget: nodes are ONE Points draw call, links ONE LineSegments draw call, labels only for the best-linked few; the node
// count is capped (phone 220, desktop 400) keeping the best-linked; the layout runs a few steps per frame, then stops.
// Replaces starmap.js in the Library (that file is kept, no page loads it now).
(function () {
  if (!window.AFRAME || !/library\.html/.test(location.pathname)) return;
  var THREE = AFRAME.THREE, sc = null, root = null, gfx = null, beam = null, book = null, hit = null, btn = null, card = null, chip = null;
  var CFG = window.WF_HOLO_CFG || { x: 0, z: 0, Y: 6.1, R: 6.4, pitch: 1.3 }, Y = CFG.Y, PT0 = CFG.pitch, PT = PT0, R = CFG.R;
  var MOB = /iPhone|iPad|Android/.test(navigator.userAgent) || !!(window.WAYFARER && window.WAYFARER.mobile);
  var CAP = MOB ? 220 : 400, ECAP = MOB ? 900 : 2400, LBL = MOB ? 14 : 26, STEPS = 280, PER = MOB ? 3 : 6;
  var state = 'off', t0 = 0, prev = null, spin = 0, tilt = 0, zoom = 1, drag = null, pinch = 0, loading = null;
  var G = null, P = null, V = null, A = null, deg = null, fit = 1, steps = 0, sel = -1, labels = [], selLabel = null;
  var PAL = ['#5ee7ff', '#ffb35c', '#b48cff', '#7dffa8', '#ff7fae', '#ffe36b', '#7fa8ff', '#ff8a5c', '#6fffe0', '#d9a3ff', '#c8ff6b', '#ff6b6b', '#9ad0ff', '#ffc9a3', '#a3ffd6'];

  function dot() { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function label(text, col) {
    text = String(text).slice(0, 48);
    var c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 34px -apple-system, Helvetica, sans-serif'; var w = Math.ceil(x.measureText(text).width) + 36; c.width = w; c.height = 56;
    x.font = '700 34px -apple-system, Helvetica, sans-serif'; x.fillStyle = 'rgba(6,10,24,.6)'; x.beginPath(); x.roundRect ? x.roundRect(0, 4, w, 48, 24) : x.rect(0, 4, w, 48); x.fill();
    x.fillStyle = col || '#e8f6ff'; x.textBaseline = 'middle'; x.fillText(text, 18, 29);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); s.scale.set(w / 56 * 0.2, 0.2, 1); s.center.set(0.5, 1.35); s.renderOrder = 6; return s;
  }

  // ---------- the open book of light ----------
  function pageTex(right) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 352; var x = c.getContext('2d');
    x.strokeStyle = 'rgba(160,250,255,.9)'; x.lineWidth = 4; x.strokeRect(6, 6, 244, 340);
    x.fillStyle = 'rgba(160,250,255,.75)';
    var sd = right ? 11 : 5; function r() { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }
    if (right) {   // a little graph drawn on the right page
      var p = []; for (var i = 0; i < 9; i++) p.push([40 + r() * 176, 150 + r() * 160]);
      x.lineWidth = 2; x.strokeStyle = 'rgba(160,250,255,.6)'; x.beginPath(); for (i = 1; i < p.length; i++) { var j = Math.floor(r() * i); x.moveTo(p[i][0], p[i][1]); x.lineTo(p[j][0], p[j][1]); } x.stroke();
      p.forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 5 + r() * 6, 0, 6.3); x.fill(); });
      for (i = 0; i < 6; i++) x.fillRect(28, 34 + i * 17, 60 + r() * 140, 6);
    } else for (var k = 0; k < 15; k++) x.fillRect(28, 30 + k * 20, (k % 5 === 4 ? 80 : 150) + r() * 50, 6);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // a page lies along +X from the spine (the Z axis), lifted into a shallow V with a soft curl
  var PW = 0.56, PH = 0.76;
  function bend(x) { return 0.22 * x + 0.05 * Math.sin(Math.min(1, x / PW) * Math.PI); }
  function pageMesh(mat, side) {
    var g = new THREE.PlaneGeometry(PW, PH, 12, 1), a = g.attributes.position;
    for (var i = 0; i < a.count; i++) { var u = a.getX(i) + PW / 2, v = a.getY(i); a.setXYZ(i, side * u, bend(u), v); }
    g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
  function outline(side, col) {
    var pts = [], n = 12, i; for (i = 0; i <= n; i++) pts.push(i / n * PW); var v = [];
    function P(u, z) { v.push(side * u, bend(u) + 0.002, z); }
    for (i = 0; i < n; i++) { P(pts[i], -PH / 2); P(pts[i + 1], -PH / 2); P(pts[i], PH / 2); P(pts[i + 1], PH / 2); }
    P(PW, -PH / 2); P(PW, PH / 2);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  }
  function buildBook() {
    var g = new THREE.Group(); g.position.set(CFG.x, 0, CFG.z); g.userData.noCollide = true; g.userData.v8Skip = true;
    var cu = new THREE.MeshStandardMaterial({ color: 0xc8743a, roughness: 0.32, metalness: 0.9 });
    var prof = [[0, 0], [0.4, 0], [0.42, 0.05], [0.22, 0.14], [0.11, 0.48], [0.13, 0.8], [0.3, 0.88], [0.32, 0.93], [0, 0.93]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), cu));
    var lens = new THREE.Mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.9, toneMapped: false })); lens.rotation.x = -Math.PI / 2; lens.position.y = 0.935; g.add(lens);
    var cone = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.22, 0.56, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = 1.22; g.add(cone);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: 0x5ee7ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.y = 1.45; halo.scale.set(1.9, 1.9, 1); g.add(halo);
    var bk = new THREE.Group(); bk.position.y = 1.5; g.add(bk);
    var tilt = new THREE.Group(); tilt.rotation.x = 0.95; bk.add(tilt);   // the open pages lean toward whoever looks (the book turns to face you)
    function mat(t) { return new THREE.MeshBasicMaterial({ map: t, color: 0x9ff8ff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); }
    var L = mat(pageTex(false)), Rt = mat(pageTex(true));
    tilt.add(pageMesh(L, -1)); tilt.add(pageMesh(Rt, 1)); tilt.add(outline(-1, 0x9ff8ff)); tilt.add(outline(1, 0x9ff8ff));
    var spine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, PH, 6), new THREE.MeshBasicMaterial({ color: 0xffd39a, toneMapped: false })); spine.rotation.x = Math.PI / 2; tilt.add(spine);
    // the page that turns now and then (flat, pivots on the spine)
    var fg = new THREE.PlaneGeometry(PW, PH); fg.translate(PW / 2, 0, 0); fg.rotateX(-Math.PI / 2);
    var flipM = new THREE.MeshBasicMaterial({ color: 0xbffcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    var flip = new THREE.Mesh(fg, flipM); flip.position.y = 0.01; tilt.add(flip);
    // motes rising from the emitter into the pages
    var N = 36, mp = new Float32Array(N * 3), seed = 3; function r() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < N; i++) mp.set([(r() - 0.5) * 0.5, r(), (r() - 0.5) * 0.5], i * 3);
    var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    var motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: dot(), color: 0x9ff8ff, size: 0.035, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.add(motes);
    var c = document.createElement('canvas'); c.width = 512; c.height = 96; var x = c.getContext('2d'); x.fillStyle = '#d8fbff'; x.font = '700 44px -apple-system, Helvetica, sans-serif'; x.textAlign = 'center'; x.fillText('✦ VAULT GRAPH ✦', 256, 62);
    var tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace; var sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false })); sign.position.y = 2.25; sign.scale.set(1.3, 0.24, 1); g.add(sign);
    sc.object3D.add(g);
    hit = document.createElement('a-entity'); hit.setAttribute('class', 'interactive clickable'); hit.setObject3D('mesh', new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.1, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    hit.object3D.position.set(CFG.x, 1.1, CFG.z); hit.object3D.userData.noCollide = true; hit.addEventListener('click', toggle); sc.appendChild(hit);
    book = { g: g, bk: bk, halo: halo, cone: cone, flip: flip, flipM: flipM, motes: motes, L: L, Rt: Rt };
  }
  function animBook(t) {
    if (!book) return; var s = t / 1000;
    book.bk.position.y = 1.5 + Math.sin(s * 1.3) * 0.035;
    if (sc.camera) { var cp = new THREE.Vector3(); sc.camera.getWorldPosition(cp); var want = Math.atan2(cp.x - CFG.x, cp.z - CFG.z) + Math.sin(s * 0.5) * 0.25, d = want - book.bk.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); book.bk.rotation.y += d * 0.04; }
    var sh = 0.55 + 0.07 * Math.sin(s * 7.1) + 0.04 * Math.sin(s * 23); book.L.opacity = sh; book.Rt.opacity = sh;   // hologram shimmer
    book.halo.material.opacity = 0.35 + 0.2 * Math.sin(s * 2.4); book.cone.material.opacity = 0.09 + 0.04 * Math.sin(s * 3.1);
    var k = (s % 7) / 2.4; if (k < 1) { book.flip.rotation.z = 0.22 + (Math.PI - 0.44) * (k * k * (3 - 2 * k)); book.flipM.opacity = 0.5 * Math.sin(k * Math.PI); } else book.flipM.opacity = 0;
    var a = book.motes.geometry.attributes.position; for (var i = 0; i < a.count; i++) { var y = a.getY(i) + 0.006; if (y > 1) y = 0; a.setY(i, y); } a.needsUpdate = true;
    book.motes.position.y = 0.95; book.motes.scale.y = 0.55;
  }

  // ---------- the public site's own graph (no vault here) ----------
  function demo() {
    var M = window.WF_MANUAL, secs = (M && M.sections) || [], grp = (M && M.groups) || [];
    var groups = [{ id: 'ship', label: 'The ship', color: '#ffb35c' }, { id: 'topic', label: 'Manual chapters', color: '#5ee7ff' }, { id: 'page', label: 'Manual pages', color: '#b48cff' }, { id: 'system', label: 'Star systems', color: '#7dffa8' }, { id: 'world', label: 'Worlds', color: '#ff7fae' }];
    var nodes = [], edges = [], at = {};
    function add(label, group) { if (at[label] !== undefined) return at[label]; at[label] = nodes.length; nodes.push({ label: label, group: group }); return at[label]; }
    var hub = add('SS Wayfarer', 'ship'), man = add("Captain's Manual", 'ship'); edges.push([hub, man]);
    var txt = {};
    secs.forEach(function (s) { var i = add(s[0], 'page'); txt[i] = (s[1] || []).join(' '); });
    grp.forEach(function (g) { var i = add(g[0], 'topic'); edges.push([man, i]); (g[2] || []).forEach(function (t) { if (at[t] !== undefined) edges.push([i, at[t]]); }); });
    // pages that talk about each other link up, like [[links]] in a vault
    var keys = { Library: 'The Library & The Core', Holodeck: 'Holodeck', Hiveport: 'The Hiveport', Halcyon: 'Halcyon, the ship’s mind', Lounge: 'Crew Lounge', 'Media Nexus': 'Media Nexus', Bridge: 'The helm (Command Bridge)', 'Flight Mode': 'Flight Mode (the captain’s chair)', Firefly: 'Firefly cabin', cats: 'The cats', droid: 'Droid crew (V2)', Atrium: 'The Atrium', credits: 'Credits, rank & daily goals', repair: 'Repairs' };
    Object.keys(txt).forEach(function (i) { Object.keys(keys).forEach(function (k) { var j = at[keys[k]]; if (j !== undefined && j !== +i && txt[i].indexOf(k) >= 0) edges.push([+i, j]); }); });
    return fetch('nav/galaxy.json?v=3').then(function (r) { return r.json(); }).catch(function () { return { systems: [] }; }).then(function (N) {
      var helm = at['The helm (Command Bridge)'] !== undefined ? at['The helm (Command Bridge)'] : hub, sm = add('Star charts', 'ship'); edges.push([hub, sm], [sm, helm]);
      (N.systems || []).forEach(function (s) { var i = add(s.name, 'system'); edges.push([sm, i]); (s.destinations || []).forEach(function (d) { var j = add(d.replace(/_/g, ' '), 'world'); edges.push([i, j]); }); });
      var hv = at.Hiveport, hp = at['The Hiveport']; if (hv !== undefined && hp !== undefined) edges.push([hv, hp]);
      return { title: 'The ship’s own pages', note: 'No vault on the website: this is the Captain’s Manual and the star charts. In the Mac app it shows your vault.', groups: groups, nodes: nodes, edges: edges };
    });
  }
  function source() {
    var p = window.WF_LIBRARY_GRAPH && window.WF_LIBRARY_GRAPH.load;
    return (p ? Promise.resolve().then(function () { return window.WF_LIBRARY_GRAPH.load(); }) : Promise.resolve(null)).catch(function () { return null; }).then(function (g) { return g && g.nodes && g.nodes.length ? g : demo(); });
  }

  // ---------- the graph under the dome ----------
  var VS = 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale;' +
    'void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * uScale / -mv.z, 2.0, 96.0); gl_Position = projectionMatrix * mv; }';
  var FS = 'varying vec3 vC; varying float vA; uniform float uOp;' +
    'void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float core = smoothstep(0.62, 0.38, d); float glow = (1.0 - d) * 0.55;' +
    ' gl_FragColor = vec4(vC * (glow + core) + vec3(core * 0.35), (core + glow) * uOp * vA); }';
  function hex(c) { var o = new THREE.Color(c); return [o.r, o.g, o.b]; }
  function make(src) {
    var n0 = src.nodes.length, cap = Math.min(CAP, src.cap || CAP), d0 = new Array(n0).fill(0);
    src.edges.forEach(function (e) { if (e[0] !== e[1] && src.nodes[e[0]] && src.nodes[e[1]]) { d0[e[0]]++; d0[e[1]]++; } });
    var keep = src.nodes.map(function (_, i) { return i; }).sort(function (a, b) { return d0[b] - d0[a] || a - b; }).slice(0, cap).sort(function (a, b) { return a - b; });
    var map = {}; keep.forEach(function (o, i) { map[o] = i; });
    var nodes = keep.map(function (o) { return src.nodes[o]; }), seen = {}, edges = [];
    src.edges.forEach(function (e) { var a = map[e[0]], b = map[e[1]]; if (a === undefined || b === undefined || a === b) return; var k = a < b ? a + ',' + b : b + ',' + a; if (seen[k]) return; seen[k] = 1; edges.push([a, b]); });
    if (edges.length > ECAP) edges = edges.slice(0, ECAP);
    var gi = {}, groups = (src.groups || []).slice(); groups.forEach(function (g, i) { gi[g.id] = i; });
    nodes.forEach(function (nd) { if (gi[nd.group] === undefined) { gi[nd.group] = groups.length; groups.push({ id: nd.group, label: String(nd.group || 'Other'), color: null }); } });
    groups.forEach(function (g, i) { if (!g.color) g.color = PAL[i % PAL.length]; });
    var n = nodes.length; deg = new Float32Array(n); edges.forEach(function (e) { deg[e[0]]++; deg[e[1]]++; });
    G = { title: src.title || 'Graph', note: src.note || '', total: n0, nodes: nodes, edges: edges, groups: groups, gi: gi, adj: nodes.map(function () { return []; }) };
    edges.forEach(function (e) { G.adj[e[0]].push(e[1]); G.adj[e[1]].push(e[0]); });
    // start on a sunflower spiral; each group has a home on a ring so loose files cluster by colour, as in a grouped graph
    P = new Float32Array(n * 2); V = new Float32Array(n * 2); A = groups.map(function (_, i) { var a = i / groups.length * Math.PI * 2; return [Math.cos(a) * 3.2, Math.sin(a) * 3.2]; });
    for (var i = 0; i < n; i++) { var a = i * 2.39996, r = Math.sqrt(i + 0.5) * 0.45, h = A[gi[nodes[i].group]]; P[i * 2] = Math.cos(a) * r + h[0] * 0.4; P[i * 2 + 1] = Math.sin(a) * r + h[1] * 0.4; }
    steps = 0; fit = 1;
    // draw: one Points, one LineSegments
    gfx = new THREE.Group(); gfx.userData.noCollide = true; gfx.userData.v8Skip = true; root.add(gfx);
    var pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), al = new Float32Array(n).fill(1);
    for (i = 0; i < n; i++) { col.set(hex(groups[gi[nodes[i].group]].color), i * 3); size[i] = Math.min(0.55, 0.16 + 0.055 * Math.sqrt(deg[i])); pos[i * 3 + 1] = ((i * 7919) % 5 - 2) * 0.05; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.setAttribute('size', new THREE.BufferAttribute(size, 1)); pg.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
    var pm = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uScale: { value: 600 }, uOp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 4; gfx.add(pts);
    var lp = new Float32Array(edges.length * 6), lc = new Float32Array(edges.length * 6);
    edges.forEach(function (e, k) { var ca = hex(groups[gi[nodes[e[0]].group]].color), cb = hex(groups[gi[nodes[e[1]].group]].color); lc.set([ca[0] * 0.55, ca[1] * 0.55, ca[2] * 0.55, cb[0] * 0.55, cb[1] * 0.55, cb[2] * 0.55], k * 6); });
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    var lm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; lines.renderOrder = 3; gfx.add(lines);
    gfx.userData = { pts: pts, lines: lines, baseC: lc.slice(), noCollide: true, v8Skip: true };
    labels = keep.map(function (_, i) { return i; }).sort(function (a, b) { return deg[b] - deg[a]; }).slice(0, Math.min(LBL, n)).map(function (i) { var s = label(nodes[i].label, '#eaf8ff'); gfx.add(s); return { i: i, s: s }; });
    gfx.scale.setScalar(0.001); gfx.visible = false;
  }
  function relax() {
    var n = G.nodes.length, i, j, dx, dz, d2, f, gi = G.gi, nd = G.nodes, cool = 1 - steps / STEPS * 0.7;
    var FX = new Float32Array(n * 2);
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      dx = P[i * 2] - P[j * 2]; dz = P[i * 2 + 1] - P[j * 2 + 1]; d2 = dx * dx + dz * dz + 0.02; if (d2 > 64) continue;
      f = 0.32 / d2; FX[i * 2] += dx * f; FX[i * 2 + 1] += dz * f; FX[j * 2] -= dx * f; FX[j * 2 + 1] -= dz * f;
    }
    G.edges.forEach(function (e) { var a = e[0], b = e[1], x = P[b * 2] - P[a * 2], z = P[b * 2 + 1] - P[a * 2 + 1], d = Math.sqrt(x * x + z * z) + 1e-6, k = (d - 0.9) * 0.06 / d; FX[a * 2] += x * k; FX[a * 2 + 1] += z * k; FX[b * 2] -= x * k; FX[b * 2 + 1] -= z * k; });
    for (i = 0; i < n; i++) {
      var h = A[gi[nd[i].group]], loose = deg[i] ? 0.004 : 0.012;
      FX[i * 2] += -P[i * 2] * 0.012 + (h[0] - P[i * 2]) * loose; FX[i * 2 + 1] += -P[i * 2 + 1] * 0.012 + (h[1] - P[i * 2 + 1]) * loose;
      V[i * 2] = (V[i * 2] + FX[i * 2]) * 0.82; V[i * 2 + 1] = (V[i * 2 + 1] + FX[i * 2 + 1]) * 0.82;
      var sp = Math.hypot(V[i * 2], V[i * 2 + 1]), mx = 0.35 * cool; if (sp > mx) { V[i * 2] *= mx / sp; V[i * 2 + 1] *= mx / sp; }
      P[i * 2] += V[i * 2]; P[i * 2 + 1] += V[i * 2 + 1];
    }
    steps++;
  }
  function draw() {
    var n = G.nodes.length, m = 0.01, i; for (i = 0; i < n; i++) m = Math.max(m, Math.hypot(P[i * 2], P[i * 2 + 1]));
    fit += (R / m - fit) * (steps < 3 ? 1 : 0.15);
    var pos = gfx.userData.pts.geometry.attributes.position, lp = gfx.userData.lines.geometry.attributes.position;
    for (i = 0; i < n; i++) { pos.setX(i, P[i * 2] * fit); pos.setZ(i, P[i * 2 + 1] * fit); }
    pos.needsUpdate = true;
    G.edges.forEach(function (e, k) { lp.setXYZ(k * 2, pos.getX(e[0]), pos.getY(e[0]), pos.getZ(e[0])); lp.setXYZ(k * 2 + 1, pos.getX(e[1]), pos.getY(e[1]), pos.getZ(e[1])); });
    lp.needsUpdate = true;
    labels.forEach(function (l) { l.s.position.set(pos.getX(l.i), pos.getY(l.i), pos.getZ(l.i)); });
    if (selLabel && sel >= 0) selLabel.position.set(pos.getX(sel), pos.getY(sel), pos.getZ(sel));
  }

  // ---------- picking a dot ----------
  function pick(cx, cy) {
    if (!G || !gfx || !sc.camera) return;
    var pos = gfx.userData.pts.geometry.attributes.position, v = new THREE.Vector3(), rect = sc.canvas.getBoundingClientRect(), best = -1, bd = MOB ? 34 : 24;
    gfx.updateMatrixWorld(true);
    for (var i = 0; i < G.nodes.length; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(gfx.matrixWorld).project(sc.camera); if (v.z > 1) continue;
      var x = (v.x + 1) / 2 * rect.width + rect.left, y = (1 - v.y) / 2 * rect.height + rect.top, d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = i; }
    }
    select(best);
  }
  function select(i) {
    sel = i; var al = gfx.userData.pts.geometry.attributes.alpha, lc = gfx.userData.lines.geometry.attributes.color, base = gfx.userData.baseC, near = {};
    if (i >= 0) { near[i] = 1; G.adj[i].forEach(function (j) { near[j] = 1; }); }
    for (var k = 0; k < al.count; k++) al.setX(k, i < 0 || near[k] ? 1 : 0.18); al.needsUpdate = true;
    labels.forEach(function (l) { l.dim = i >= 0 && !near[l.i]; l.s.material.opacity = l.dim ? 0.15 : 0.9; });
    G.edges.forEach(function (e, k) { var on = i < 0 ? 1 : e[0] === i || e[1] === i ? 1.8 : 0.15; for (var q = 0; q < 6; q++) lc.array[k * 6 + q] = Math.min(1, base[k * 6 + q] * on); }); lc.needsUpdate = true;
    if (selLabel) { gfx.remove(selLabel); selLabel.material.map.dispose(); selLabel.material.dispose(); selLabel = null; }
    if (i >= 0) { selLabel = label(G.nodes[i].label, '#ffffff'); selLabel.material.opacity = 1; selLabel.renderOrder = 7; gfx.add(selLabel); draw(); }
    showCard(i);
  }

  // ---------- page UI (glass, plain text only) ----------
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  var GLASS = 'border:1px solid rgba(120,230,255,.45);background:rgba(8,20,34,.6);color:#e4f9ff;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font:600 13px -apple-system,system-ui,sans-serif;';
  function guard(e) { ['pointerdown', 'touchstart', 'mousedown', 'pointerup', 'click', 'wheel', 'touchmove'].forEach(function (n) { e.addEventListener(n, function (ev) { ev.stopPropagation(); }, { passive: true }); }); }
  function ui() {
    if (btn) return;
    btn = el('button', 'position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;padding:11px 20px;border-radius:18px;' + GLASS + 'font-weight:800;font-size:12px;letter-spacing:2px;white-space:nowrap;display:none', '✕ CLOSE VAULT GRAPH');
    guard(btn); btn.onclick = function (e) { e.stopPropagation(); close(); }; document.body.appendChild(btn);
    chip = el('div', 'position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:60;max-width:min(82vw,520px);padding:' + (MOB ? '7px 11px' : '9px 14px') + ';border-radius:16px;' + GLASS + (MOB ? 'font-size:11px;' : '') + 'text-align:center;display:none;pointer-events:none');
    document.body.appendChild(chip);
    card = el('div', 'position:fixed;left:50%;bottom:calc(200px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:61;width:min(88vw,360px);padding:12px 14px;border-radius:18px;' + GLASS + 'display:none');
    guard(card); document.body.appendChild(card);
  }
  function showChip() {
    chip.textContent = ''; var g = G; chip.appendChild(el('div', 'font-weight:800;letter-spacing:1px', g.title));
    var line = g.nodes.length + ' dots · ' + g.edges.length + ' links' + (g.total > g.nodes.length ? ' · the ' + g.nodes.length + ' best-linked of ' + g.total : '');
    chip.appendChild(el('div', 'opacity:.8;font-size:12px;margin-top:2px', line));
    if (g.note && !MOB) chip.appendChild(el('div', 'opacity:.7;font-size:11px;margin-top:3px', g.note));
    var key = el('div', 'margin-top:5px;font-size:' + (MOB ? 10 : 11) + 'px;line-height:1.5'); var used = {}; g.nodes.forEach(function (nd) { used[nd.group] = (used[nd.group] || 0) + 1; });
    g.groups.filter(function (x) { return used[x.id]; }).slice(0, 12).forEach(function (x) { var s = el('span', 'white-space:nowrap;margin:0 6px'); var d = el('span', 'display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;background:' + x.color); s.appendChild(d); s.appendChild(document.createTextNode(x.label + ' ' + used[x.id])); key.appendChild(s); });
    chip.appendChild(key); chip.style.display = 'block';
  }
  function showCard(i) {
    if (!card) return; card.textContent = '';
    if (i < 0) { card.style.display = 'none'; return; }
    var nd = G.nodes[i], g = G.groups[G.gi[nd.group]];
    card.appendChild(el('div', 'font-weight:800;font-size:15px;word-break:break-word', nd.label));
    var sub = el('div', 'opacity:.8;font-size:12px;margin-top:3px'); var d = el('span', 'display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;background:' + g.color); sub.appendChild(d);
    sub.appendChild(document.createTextNode(g.label + ' · ' + G.adj[i].length + (G.adj[i].length === 1 ? ' link' : ' links'))); card.appendChild(sub);
    if (nd.detail) card.appendChild(el('div', 'opacity:.7;font-size:11px;margin-top:3px;word-break:break-word', nd.detail));
    var row = el('div', 'margin-top:9px;display:flex;gap:8px;flex-wrap:wrap');
    if (nd.action && typeof nd.action.run === 'function') { var a = el('button', 'padding:7px 14px;border-radius:12px;' + GLASS + 'font-weight:800', nd.action.label || 'Open'); a.onclick = function (e) { e.stopPropagation(); var run = nd.action.run; close(true); setTimeout(run, 50); }; row.appendChild(a); }
    var x = el('button', 'padding:7px 14px;border-radius:12px;' + GLASS, 'Clear'); x.onclick = function (e) { e.stopPropagation(); select(-1); }; row.appendChild(x);
    card.appendChild(row); card.style.display = 'block';
  }

  // ---------- open / close ----------
  function look() { var c = sc.camera && sc.camera.el; return c && c.components['look-controls']; }
  function toggle() { if (state === 'off') open(); else if (state === 'on') close(); }
  function open() {
    if (state !== 'off' || loading) return;
    loading = source().then(function (src) {
      loading = null; if (gfx) { root.remove(gfx); gfx.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); gfx = null; }
      sel = -1; selLabel = null; make(src); begin();
    }).catch(function () { loading = null; });
  }
  function begin() {
    state = 'opening'; t0 = performance.now(); gfx.visible = true; window.WAYFARER.frozen = true; spin = 0; tilt = 0; zoom = 1;
    if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock();
    var lc = look(); if (lc) { prev = { yaw: lc.yawObject.rotation.y, pitch: lc.pitchObject.rotation.x }; var cp = new THREE.Vector3(); sc.camera.getWorldPosition(cp); lc.yawObject.rotation.y = Math.atan2(-(CFG.x - cp.x), -(CFG.z - cp.z)); prev.lockYaw = lc.yawObject.rotation.y; PT = Math.max(0.45, Math.min(PT0, Math.atan2(Y - cp.y, Math.hypot(CFG.x - cp.x, CFG.z - cp.z)))); }   // aim at the graph's centre from wherever you stand
    if (window.WF_SOUND) { WF_SOUND.warpRise && WF_SOUND.warpRise(); WF_SOUND.droid && WF_SOUND.droid('scan', 0, 0.6); }
    ui(); btn.style.display = 'block'; showChip(); if (window.WF_LIFE) WF_LIFE.event('starmap');
    if (window.WF_SOUND && WF_SOUND.speak) WF_SOUND.speak('Vault graph projected.', 'ai');
  }
  function close(quiet) { if (state !== 'on' && state !== 'opening') return; state = 'closing'; t0 = performance.now(); if (btn) btn.style.display = 'none'; if (chip) chip.style.display = 'none'; showCard(-1); }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  // While the graph is up, drags spin it (look-controls is kept out of them), pinch / wheel zoom, a quick tap picks a dot.
  function upNow() { return state === 'on' || state === 'opening'; }
  function onCanvas(e) { return sc && (e.target === sc.canvas); }
  ['mousedown', 'mousemove', 'touchstart'].forEach(function (n) { addEventListener(n, function (e) { if (upNow() && (onCanvas(e) || n === 'mousemove')) e.stopPropagation(); }, true); });
  addEventListener('pointerdown', function (e) { if (upNow() && onCanvas(e)) drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; }, true);
  addEventListener('pointermove', function (e) { if (!drag || !upNow()) return; spin += (e.clientX - drag.x) * 0.006; tilt = Math.max(-0.45, Math.min(0.45, tilt + (e.clientY - drag.y) * 0.003)); drag.x = e.clientX; drag.y = e.clientY; }, true);
  addEventListener('pointerup', function (e) { if (drag && state === 'on' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 9 && performance.now() - drag.t < 450 && !pinch) pick(e.clientX, e.clientY); drag = null; }, true);
  addEventListener('wheel', function (e) { if (upNow()) zoom = Math.max(0.6, Math.min(2.2, zoom * Math.pow(0.999, e.deltaY))); }, { passive: true });
  addEventListener('touchmove', function (e) { if (!upNow()) return; e.stopPropagation(); if (e.touches.length !== 2) return; drag = null; var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinch) zoom = Math.max(0.6, Math.min(2.2, zoom * d / pinch)); pinch = d; }, { capture: true, passive: true });
  addEventListener('touchend', function (e) { if (!e.touches || !e.touches.length) setTimeout(function () { pinch = 0; }, 0); }, { passive: true });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && state === 'on') close(); });

  AFRAME.registerComponent('wf-holograph', {
    init: function () {
      sc = this.el; root = new THREE.Group(); root.position.set(CFG.x, Y, CFG.z); root.userData.noCollide = true; root.userData.v8Skip = true; sc.object3D.add(root);
      beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      beam.position.set(CFG.x, 1.5, CFG.z); beam.userData.noCollide = true; beam.userData.v8Skip = true; beam.visible = false; sc.object3D.add(beam);
      buildBook();
    },
    tick: function (t) {
      animBook(t);
      if (!gfx || state === 'off') return;
      var lc = look(), k, pm = gfx.userData.pts.material, lm = gfx.userData.lines.material;
      if (sc.renderer && sc.camera) { var h = sc.renderer.getDrawingBufferSize(new THREE.Vector2()).y; pm.uniforms.uScale.value = h / (2 * Math.tan((sc.camera.fov || 80) * Math.PI / 360)); }
      if (steps < STEPS) { for (var s = 0; s < PER && steps < STEPS; s++) relax(); draw(); }
      if (state === 'opening') {
        k = (performance.now() - t0) / 3000; beam.visible = true;
        beam.material.opacity = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.55; beam.scale.y = Math.max(0.001, Math.min(1, k * 2.2) * (Y - 1.5)); beam.position.y = 1.5 + beam.scale.y / 2;
        var u = ease((k - 0.25) / 0.75); gfx.scale.setScalar(0.001 + u * zoom); pm.uniforms.uOp.value = u; lm.opacity = 0.5 * u; labels.forEach(function (l) { l.s.material.opacity = u * 0.9; });
        if (lc && prev) lc.pitchObject.rotation.x = prev.pitch + (PT - prev.pitch) * ease(k * 1.3);
        if (k >= 1) { state = 'on'; beam.visible = false; }
      } else if (state === 'on') {
        spin += drag ? 0 : 0.0006; gfx.scale.setScalar(gfx.scale.x + (zoom - gfx.scale.x) * 0.1);
        if (lc && prev) { lc.pitchObject.rotation.x = PT; lc.yawObject.rotation.y = prev.lockYaw; }   // the view stays on the dome
      } else if (state === 'closing') {
        k = (performance.now() - t0) / 1500; var v = 1 - ease(k); gfx.scale.setScalar(0.001 + v * zoom); pm.uniforms.uOp.value = v; lm.opacity = 0.5 * v; labels.forEach(function (l) { l.s.material.opacity = v * 0.9; }); if (selLabel) selLabel.material.opacity = v;
        if (lc && prev) lc.pitchObject.rotation.x = PT + (prev.pitch - PT) * ease(k);
        if (k >= 1) { state = 'off'; gfx.visible = false; beam.visible = false; window.WAYFARER.frozen = false; }
      }
      gfx.rotation.set(tilt, spin, 0);
    }
  });
  function attach() { var s = document.querySelector('a-scene'); if (s && !s.hasAttribute('wf-holograph')) { if (s.hasLoaded) s.setAttribute('wf-holograph', ''); else s.addEventListener('loaded', function () { s.setAttribute('wf-holograph', ''); }); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach); else attach();
  window.WF_HOLOGRAPH = { open: open, close: close, state: function () { return state; }, graph: function () { return G ? { nodes: G.nodes.length, edges: G.edges.length, total: G.total, title: G.title, steps: steps } : null; }, select: function (i) { if (state === 'on') select(i); } };
}());
