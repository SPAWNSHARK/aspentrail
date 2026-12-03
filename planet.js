/* VARKESH OUTPOST (Nov 28, user picked "planet landings → one walkable planet"): the rust desert world you start beside in Flight Mode.
   Arrive by LAND in Flight Mode: a short descent cutscene (the Firefly drops onto the pad, gear out, dust ring), then you walk the outpost:
   dune terrain, a trader market with three species, a fire pit, wind-blown dust, desert-glass shards to collect and sell, and the ship to take off again.
   All procedural (no new art); the traders are the hiveport species GLBs. Terrain height follows the player; WAYFARER.bounds is a circle. */
(function(){try{var o=localStorage.getItem('wf-glass');if(o!==null&&/^\d+$/.test(o)){if(localStorage.getItem('wf-glass-count')===null)localStorage.setItem('wf-glass-count',o);localStorage.removeItem('wf-glass');}}catch(e){}})();
(function () {
  'use strict';
  var THREE = window.THREE, PHONE = /iPhone|iPad|Android/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
  var $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var L = function () { return window.WF_LIFE; };
  function speak(t, v) { if (window.WF_SOUND && WF_SOUND.speak) WF_SOUND.speak(t, v || 'intercom'); }
  var R_OUT = 120, PAD = { x: 0, z: -22 };
  var WORLDS = {
    varkesh: { name: 'Varkesh Outpost', dest: 'VARKESH', glass: 'desert glass', Glass: 'Desert glass', shard: 0x7fe8e0, shardRgb: '120,240,230', fog: 0xd8995f, hemi: [0xffe0b8, 0x7a4a2a], sunC: 0xffd8a0, sea: null,
      terr: [0xd9a066, 0xb4572b, 0xf0c78e, 0x8a4a2a], sky: ['0.96,0.66,0.40', '0.82,0.42,0.30', '0.16,0.14,0.34'], sunDir: [-0.5, 0.42, -0.75] },
    kharon_fracture: { name: 'Kharon Fracture Rim', dest: 'KHARON FRACTURE', glass: 'rift-iron', Glass: 'Rift-iron', shard: 0xff8a3a, shardRgb: '255,130,50', fog: 0x4a2a24, hemi: [0xffb890, 0x2a1612], sunC: 0xffa070, sea: 0xff5a1a, seaEmit: 0xff3a08,
      terr: [0x3a3330, 0x6a2a1a, 0x8a6a58, 0x2a2420], sky: ['0.85,0.35,0.15', '0.42,0.16,0.12', '0.06,0.04,0.09'], sunDir: [-0.35, 0.3, -0.8] },
    thalassa: { name: 'Thalassa Raft Reef', dest: 'THALASSA', glass: 'pearl', Glass: 'Pearls', shard: 0xf4f0ff, shardRgb: '240,235,255', fog: 0x7fc4d8, hemi: [0xdaf4ff, 0x2a5a70], sunC: 0xfff6e0, sea: 0x1c7aa8, seaY: -0.2,
      terr: [0xcfd8c0, 0x3f8a7a, 0xeae6cc, 0x5a7f88], sky: ['0.70,0.90,0.95', '0.30,0.65,0.88', '0.08,0.20,0.55'], sunDir: [-0.4, 0.55, -0.75] },
    mycelion: { name: 'Mycelion Spore Grove', dest: 'MYCELION', glass: 'spore-gem', Glass: 'Spore-gems', shard: 0xa8ffb8, shardRgb: '150,255,170', fog: 0x2a3a3a, hemi: [0xb8f0d0, 0x1a2a30], sunC: 0xc8ffe0, sea: null,
      terr: [0x2f4a40, 0x5a3a6a, 0x7ab090, 0x3a2a4a], sky: ['0.45,0.70,0.55', '0.18,0.32,0.34', '0.04,0.07,0.16'], sunDir: [-0.4, 0.4, -0.8] },
    pyraxis: { name: 'Pyraxis Ashfield', dest: 'PYRAXIS', glass: 'ember-chitin', Glass: 'Ember-chitin', shard: 0xffb040, shardRgb: '255,170,60', fog: 0x5a2a1a, hemi: [0xffa070, 0x301410], sunC: 0xff9a50, sea: 0xff4a10, seaEmit: 0xff2a00, seaY: -4,
      terr: [0x2a2420, 0x7a2a12, 0xa0502a, 0x1c1614], sky: ['1.0,0.45,0.15', '0.55,0.18,0.10', '0.08,0.04,0.06'], sunDir: [-0.3, 0.28, -0.85] },
    ferrum_prime: { name: 'Ferrum Prime Foundry Deck', dest: 'FERRUM PRIME', glass: 'alloy ingots', Glass: 'Alloy ingots', shard: 0xc8d8ff, shardRgb: '190,210,255', fog: 0x6a7480, hemi: [0xdce6f4, 0x2a3038], sunC: 0xfff0e0, sea: null,
      terr: [0x6a7078, 0x3a4048, 0x9aa2ac, 0x4a5058], sky: ['0.75,0.80,0.88', '0.35,0.45,0.62', '0.06,0.09,0.20'], sunDir: [-0.45, 0.5, -0.7] },
    nyxara: { name: 'Nyxara Glowvine Canopy', plaza: 0x3a5a48, dest: 'NYXARA', glass: 'glow-fruit', Glass: 'Glow-fruit', shard: 0xc890ff, shardRgb: '200,150,255', fog: 0x2a1a48, hemi: [0xb890ff, 0x1a3a2a], sunC: 0xd8b8ff, sea: null,
      terr: [0x1c4a34, 0x3a2a6a, 0x2a7a5a, 0x14283a], sky: ['0.55,0.30,0.80', '0.22,0.12,0.45', '0.03,0.02,0.12'], sunDir: [-0.35, 0.3, -0.85] },
    selenite: { name: 'Selenite Dead Grid', plaza: 0x1a1a2e, dest: 'SELENITE', glass: 'data-shards', Glass: 'Data-shards', shard: 0x40f0ff, shardRgb: '64,240,255', fog: 0x14102a, hemi: [0x8a70ff, 0x10102a], sunC: 0xb8a0ff, sea: null,
      terr: [0x1a1a30, 0x0c0c1c, 0x2a2a4a, 0x141428], sky: ['0.30,0.18,0.50', '0.10,0.06,0.24', '0.01,0.01,0.06'], sunDir: [-0.4, 0.35, -0.8] },
    vespera: { name: 'Vespera Hive Spires', plaza: 0x6a6a30, dest: 'VESPERA', glass: 'hive-resin', Glass: 'Hive-resin', shard: 0xe8d040, shardRgb: '235,215,70', fog: 0x8a8a2a, hemi: [0xe8e070, 0x4a4a1a], sunC: 0xfff0a0, sea: null,
      terr: [0x6a6a22, 0x8a7a30, 0x9a9a3a, 0x3a3a18], sky: ['0.85,0.80,0.25', '0.50,0.46,0.12', '0.10,0.09,0.03'], sunDir: [0.3, 0.35, -0.85] },
    cryovale: { name: 'Cryovale Glacier Camp', dest: 'CRYOVALE', glass: 'ice-prism', Glass: 'Ice-prisms', shard: 0xb8f0ff, shardRgb: '170,235,255', fog: 0xbcd8ea, hemi: [0xe6f4ff, 0x4a6a88], sunC: 0xe8f4ff, sea: null,
      terr: [0xe8f2fa, 0x9cc4e0, 0xffffff, 0x6e94b8], sky: ['0.72,0.86,0.96', '0.40,0.62,0.88', '0.06,0.12,0.34'], sunDir: [-0.4, 0.22, -0.85] },
    auralis: { name: 'Auralis Shoreline', dest: 'AURALIS', glass: 'sea glass', Glass: 'Sea glass', shard: 0xffe9a8, shardRgb: '255,225,150', fog: 0x9fd6e8, hemi: [0xe6f6ff, 0x3a6a5a], sunC: 0xfff2d0, sea: 0x2f8fb8,
      terr: [0xe8dcae, 0x4f9a6a, 0xf6f0cf, 0x6d8a78], sky: ['0.74,0.90,0.96', '0.40,0.72,0.92', '0.10,0.24,0.58'], sunDir: [-0.45, 0.62, -0.7] }
  };
  var WK = (location.search.match(/world=([a-z0-9_-]+)/i) || [])[1]; WK = WK && WORLDS[WK.toLowerCase()] ? WK.toLowerCase() : 'varkesh'; var W = WORLDS[WK];
  function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

  // ───────── terrain ─────────
  function sstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function hAt(x, z) {
    var r = Math.hypot(x, z), f = sstep(30, 56, r), far = 0.45 + 0.55 * Math.min(1, r / 170);
    var h = Math.sin(x * 0.045) * Math.cos(z * 0.038) * 5.5 + Math.sin(x * 0.11 + z * 0.07) * 1.8 + Math.sin(z * 0.2 + x * 0.13) * 0.6 + Math.sin((x + z) * 0.02) * 8;
    return h * f * far;
  }
  function buildTerrain(root) {
    var S = 520, N = PHONE ? 110 : 150, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    var p = g.attributes.position, col = new Float32Array(p.count * 3), c1 = new THREE.Color(W.terr[0]), c2 = new THREE.Color(W.terr[1]), c3 = new THREE.Color(W.terr[2]), c = new THREE.Color();
    for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i), h = hAt(x, z); p.setY(i, h);
      var n = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27); c.copy(c1).lerp(c2, Math.min(1, Math.max(0, (h + 2) / 14) * 0.6 + n * 0.25)).lerp(c3, Math.max(0, 0.4 - Math.abs(h) * 0.05) * (1 - n) * 0.6);
      if (Math.hypot(x, z) < 34) c.lerp(new THREE.Color(W.plaza || 0xc99560), 0.4);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); m.name = 'Terrain'; m.userData.noCollide = true; m.userData.v8Skip = true; root.add(m);
    if (W.sea) { var sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: W.sea, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88, emissive: W.seaEmit || 0x000000, emissiveIntensity: 0.9 })); sea.rotation.x = -Math.PI / 2; sea.position.y = W.seaY != null ? W.seaY : -2.2; sea.name = 'Sea'; sea.userData.noCollide = true; sea.userData.v8Skip = true; root.add(sea); }
    // scattered rocks
    var rg = new THREE.DodecahedronGeometry(1, 0), rm = new THREE.MeshStandardMaterial({ color: W.terr[3], roughness: 1, flatShading: true }), K = PHONE ? 60 : 110, im = new THREE.InstancedMesh(rg, rm, K), d = new THREE.Object3D(), s = 12345;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var k = 0; k < K; k++) { var a = rnd() * 6.283, r = 40 + rnd() * 190, x = Math.cos(a) * r, z = Math.sin(a) * r, sc = 0.5 + rnd() * 2.4; d.position.set(x, hAt(x, z) + sc * 0.3, z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(sc, sc * (0.5 + rnd() * 0.6), sc * (0.8 + rnd() * 0.5)); d.updateMatrix(); im.setMatrixAt(k, d.matrix); }
    im.name = 'Rocks'; im.userData.noCollide = true; im.userData.v8Skip = true; root.add(im);
  }
  function buildSky(root, sunDir) {
    var m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sunDir.clone().normalize() } },
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 v; uniform vec3 sun; void main(){ float h = clamp(v.y, -0.2, 1.0); vec3 hor = vec3(' + W.sky[0] + '), mid = vec3(' + W.sky[1] + '), top = vec3(' + W.sky[2] + ');' +
        'vec3 c = mix(hor, mid, smoothstep(0.0,0.25,h)); c = mix(c, top, smoothstep(0.2,0.9,h)); float s = max(dot(normalize(v), sun), 0.0); c += vec3(1.0,0.82,0.55) * (pow(s, 24.0) * 0.55 + pow(s, 400.0) * 1.6);' +
        'if (v.y < 0.0) c = hor * 0.9; vec3 q = floor(v * 140.0); float st = fract(sin(dot(q, vec3(12.9,78.2,37.7))) * 43758.5); c += vec3(step(0.9985, st)) * smoothstep(0.35, 0.8, h) * 0.8; gl_FragColor = vec4(c,1.0); }' });
    var dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), m); dome.name = 'Sky'; dome.userData.noCollide = true; dome.userData.v8Skip = true; dome.renderOrder = -10; root.add(dome);
    // second, smaller sun + a pale moon, as additive glows
    function glow(rgb, size, dir, name) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.4, 'rgba(' + rgb + ',.5)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); sp.position.copy(dir).multiplyScalar(700); sp.scale.set(size, size, 1); sp.name = name; sp.userData.noCollide = true; root.add(sp); return sp; }
    glow('255,230,170', 190, sunDir.clone().normalize(), 'Sun'); glow('255,150,110', 55, new THREE.Vector3(0.55, 0.33, -0.6).normalize(), 'Sun2'); glow('210,225,255', 38, new THREE.Vector3(-0.7, 0.5, 0.4).normalize(), 'Moon');
  }

  // ───────── outpost ─────────
  function canvasTex(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function stripes(a, b) { return canvasTex(128, 32, function (x, w, h) { for (var i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 16, 0, 16, h); } }); }
  function flat(o, nc) { o.userData.v8Skip = true; if (nc) o.userData.noCollide = true; return o; }
  function buildOutpost(root, S) {
    var g = new THREE.Group(); g.name = 'Outpost'; root.add(g);
    var cloth = [0xb4472a, 0xd49a3a, 0x3b7f86, 0x8a3c5c], metal = new THREE.MeshStandardMaterial({ color: 0x54483e, roughness: 0.6, metalness: 0.6 }), wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
    var warm = new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false });
    function lantern(x, y, z, withLight) { var l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), warm); l.position.set(x, y, z); flat(l, true); g.add(l); if (withLight) { var pl = new THREE.PointLight(0xffa860, 1.6, 12, 1.7); pl.position.set(x, y, z); g.add(pl); S.flick.push(pl); } }
    // central fire pit
    var fy = hAt(0, 6); for (var i = 0; i < 10; i++) { var a = i / 10 * 6.283, st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 1, flatShading: true })); st.position.set(Math.cos(a) * 1.05, fy + 0.15, 6 + Math.sin(a) * 1.05); flat(st); g.add(st); }
    var fm = new THREE.SpriteMaterial({ map: S.glowTex('255,150,60'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), flame = new THREE.Sprite(fm); flame.position.set(0, fy + 0.8, 6); flame.scale.set(1.8, 2.4, 1); flame.userData.noCollide = true; g.add(flame); S.fire = flame;
    var fp = new THREE.PointLight(0xff8a40, 4, 22, 1.5); fp.position.set(0, fy + 1.2, 6); g.add(fp); S.flick.push(fp);
    // landing pad
    var pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.4, 0.25, 40), new THREE.MeshStandardMaterial({ map: stripes('#2a2420', '#3a322a'), color: 0x8a7a6a, roughness: 0.8, metalness: 0.4 })); pad.position.set(PAD.x, hAt(PAD.x, PAD.z) + 0.1, PAD.z); pad.name = 'Pad'; flat(pad, true); g.add(pad);
    var ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 7.75, 48), new THREE.MeshBasicMaterial({ color: 0xffb060, side: THREE.DoubleSide, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(PAD.x, pad.position.y + 0.14, PAD.z); ring.userData.noCollide = true; g.add(ring); S.padRing = ring;
    // market stalls on an arc, each with a trader spot in front of it
    var stalls = [{ x: -13, z: 12, ry: 0.55, c: 0 }, { x: 0, z: 19, ry: 0, c: 1 }, { x: 13, z: 12, ry: -0.55, c: 2 }, { x: -22, z: 0, ry: 1.1, c: 3 }];
    S.stalls = stalls;
    stalls.forEach(function (st) {
      var s = new THREE.Group(); s.position.set(st.x, hAt(st.x, st.z), st.z); s.rotation.y = st.ry + Math.PI; g.add(s);
      [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]].forEach(function (p, i) { var po = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, i < 2 ? 2.7 : 2.3, 8), wood); po.position.set(p[0], (i < 2 ? 2.7 : 2.3) / 2, p[1]); flat(po); s.add(po); });
      var cn = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 3.1), new THREE.MeshStandardMaterial({ map: stripes('#' + cloth[st.c].toString(16).padStart(6, '0'), '#e9d6b0'), roughness: 0.9, side: THREE.DoubleSide })); cn.position.set(0, 2.62, 0); cn.rotation.x = -0.14; flat(cn, true); s.add(cn);
      var tb = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.9), wood); tb.position.set(0, 0.45, 0.4); flat(tb); s.add(tb);
      for (var k = 0; k < 4; k++) { var cr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), metal); cr.position.set(-1.3 + k * 0.85, 1.1, 0.4); cr.rotation.y = k; flat(cr, true); s.add(cr); }
      lantern(st.x + Math.cos(st.ry) * -2, 2.4, st.z, st.c < 2);
    });
    // two domed tents behind the market + a water tower
    [[-30, 10, 4.5, 0x8d6a46], [30, 6, 5, 0x7a5a3c], [26, -14, 3.8, 0x9a7a52]].forEach(function (t) {
      var dm = new THREE.Mesh(new THREE.SphereGeometry(t[2], 20, 10, 0, 6.283, 0, 1.5708), new THREE.MeshStandardMaterial({ color: t[3], roughness: 0.95, side: THREE.DoubleSide })); dm.position.set(t[0], hAt(t[0], t[1]), t[1]); flat(dm); g.add(dm);
      var dr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.3), new THREE.MeshBasicMaterial({ color: 0x120a06 })); dr.position.set(t[0] - Math.sign(t[0]) * t[2] * 0.96, hAt(t[0], t[1]) + 1.05, t[1]); dr.rotation.y = Math.PI / 2; flat(dr, true); g.add(dr);
      lantern(t[0] - Math.sign(t[0]) * (t[2] + 0.2), 2.4, t[1] + 1.2, false); });
    var tw = new THREE.Group(); tw.position.set(-34, hAt(-34, -12), -12); g.add(tw);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 8), metal); lg.position.set(p[0] * 1.2, 3.5, p[1] * 1.2); lg.rotation.set(-p[1] * 0.05, 0, p[0] * 0.05); flat(lg); tw.add(lg); });
    var tk = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 3, 20), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.5, metalness: 0.7 })); tk.position.y = 8.5; flat(tk); tw.add(tk);
    var tc = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.1, 20), metal); tc.position.y = 10.5; flat(tc, true); tw.add(tc);
    // banners
    [[-8, 15, 0xd49a3a], [8, 15, 0xb4472a], [0, 26, 0x3b7f86]].forEach(function (b) {
      var po = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.5, 8), wood); po.position.set(b[0], hAt(b[0], b[1]) + 2.75, b[1]); flat(po); g.add(po);
      var fl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3, 6, 10), new THREE.MeshStandardMaterial({ color: b[2], side: THREE.DoubleSide, roughness: 0.9 })); fl.position.set(b[0] + 0.85, hAt(b[0], b[1]) + 3.7, b[1]); flat(fl, true); g.add(fl); S.flags.push(fl); fl.userData.base = fl.geometry.attributes.position.array.slice(); });
    return g;
  }


  // ───────── per-world scenery (Nov 30) ─────────
  function buildScenery(root) {
    if (WK === 'varkesh') return;
    var sd = 4242; function rnd() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    var g = new THREE.Group(); g.name = 'Scenery'; g.userData.noCollide = true; root.add(g);
    function mat(c, em, ei) { var m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }); if (em != null) { m.emissive = new THREE.Color(em); m.emissiveIntensity = ei || 1; } return m; }
    function put(m, x, z, y) { m.position.set(x, (y != null ? y : hAt(x, z)), z); m.userData.noCollide = true; m.userData.v8Skip = true; g.add(m); return m; }
    function spot(rmin, rmax) { for (var t = 0; t < 12; t++) { var a = rnd() * 6.283, r = rmin + rnd() * (rmax - rmin), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - PAD.x, z - PAD.z) > 14 && (WK !== 'auralis' && WK !== 'thalassa' || hAt(x, z) > -1.2)) return [x, z]; } return [60, 60]; }
    var K = PHONE ? 1 : 1.6, i, p, m;
    if (WK === 'auralis') {
      var tr = mat(0x7a5a3a), lf = mat(0x2f9a5a);
      for (i = 0; i < 26 * K; i++) { p = spot(38, 110); var h = 4 + rnd() * 3, t = new THREE.Group(), tk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, h, 6), tr); tk.position.y = h / 2; t.add(tk);
        for (var f = 0; f < 6; f++) { var fr = new THREE.Mesh(new THREE.ConeGeometry(0.35, 3, 4), lf); fr.position.set(Math.cos(f) * 1.2, h + 0.1, Math.sin(f) * 1.2); fr.rotation.set(Math.sin(f) * 1.1, 0, -Math.cos(f) * 1.1); t.add(fr); } t.rotation.y = rnd() * 6; put(t, p[0], p[1]); }
    } else if (WK === 'kharon_fracture') {
      var bs = mat(0x2a2422), gl = new THREE.MeshBasicMaterial({ color: 0xff7a30, fog: false });
      for (i = 0; i < 22 * K; i++) { p = spot(38, 115); var hh = 5 + rnd() * 12, sp = new THREE.Mesh(new THREE.ConeGeometry(1.2 + rnd() * 1.6, hh, 5), bs); sp.position.y = hh / 2 - 0.5; sp.rotation.z = (rnd() - 0.5) * 0.25; var gp = new THREE.Group(); gp.add(sp); put(gp, p[0], p[1]); }
      for (i = 0; i < 12 * K; i++) { p = spot(30, 105); var cr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 10 + rnd() * 14), gl); cr.rotation.x = -Math.PI / 2; cr.rotation.z = rnd() * 3; put(cr, p[0], p[1], hAt(p[0], p[1]) + 0.12); }
    } else if (WK === 'thalassa') {
      var wd = mat(0x8a6a44), sl = mat(0xe8e0c8);
      for (i = 0; i < 10 * K; i++) { p = spot(30, 100); var rf = new THREE.Group(), pl = new THREE.Mesh(new THREE.CylinderGeometry(4 + rnd() * 3, 4.3 + rnd() * 3, 0.35, 10), wd); pl.position.y = 0.15; rf.add(pl); var ms = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6, 6), wd); ms.position.y = 3; rf.add(ms); var sail = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, side: THREE.DoubleSide, roughness: 0.9 })); sail.position.set(1.3, 3.4, 0); rf.add(sail); put(rf, p[0], p[1], 0.05); }
    } else if (WK === 'mycelion') {
      var stm = mat(0xd8d0c0), caps = [mat(0x7a3a8a, 0x5a2a7a, 0.9), mat(0x2a9a7a, 0x1a7a5a, 0.9), mat(0xb04a6a, 0x802a4a, 0.9)];
      for (i = 0; i < 34 * K; i++) { p = spot(36, 112); var mh = 3 + rnd() * 9, mg = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(0.3 + mh * 0.03, 0.5 + mh * 0.04, mh, 7), stm); st.position.y = mh / 2; mg.add(st); var cp = new THREE.Mesh(new THREE.SphereGeometry(1.4 + mh * 0.22, 12, 6, 0, 6.283, 0, 1.5), caps[i % 3]); cp.position.y = mh; mg.add(cp); put(mg, p[0], p[1]); }
    } else if (WK === 'pyraxis') {
      var as = mat(0x1e1a18), em = new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false });
      for (i = 0; i < 20 * K; i++) { p = spot(38, 112); var ah = 6 + rnd() * 14, spr = new THREE.Mesh(new THREE.ConeGeometry(1.4 + rnd() * 1.5, ah, 6), as); spr.position.y = ah / 2 - 0.5; var tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 4), em); tip.position.y = ah - 0.6; var gq = new THREE.Group(); gq.add(spr); gq.add(tip); put(gq, p[0], p[1]); }
      var K2 = PHONE ? 120 : 260, ep = new Float32Array(K2 * 3), eg = new THREE.BufferGeometry(); for (i = 0; i < K2; i++) { ep[i * 3] = (Math.random() - 0.5) * 90; ep[i * 3 + 1] = Math.random() * 14; ep[i * 3 + 2] = (Math.random() - 0.5) * 90; } eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
      var emb = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.22, color: 0xffa040, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); emb.frustumCulled = false; emb.userData.noCollide = true; g.add(emb); S.embers = { pts: emb, pos: ep };
    } else if (WK === 'nyxara') {
      var bark = mat(0x2a1a3a), leaf = [mat(0x2a8a5a, 0x1a6a4a, 0.7), mat(0x7a3aca, 0x5a2a9a, 0.8), mat(0x2ac0b0, 0x1a9a90, 0.8)], vine = mat(0xa070ff, 0x8050e0, 1.2);
      for (i = 0; i < 26 * K; i++) { p = spot(30, 112); var th = 9 + rnd() * 14, tg = new THREE.Group(), tk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, th, 7), bark); tk.position.y = th / 2; tg.add(tk); for (var q = 0; q < 3; q++) { var cn = new THREE.Mesh(new THREE.SphereGeometry(3.2 + rnd() * 2.4, 8, 6), leaf[(i + q) % 3]); cn.scale.y = 0.55; cn.position.set((rnd() - 0.5) * 4, th - 1 + q * 1.1, (rnd() - 0.5) * 4); tg.add(cn); } for (var v = 0; v < 3; v++) { var vh = 3 + rnd() * 5, vn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, vh, 4), vine); vn.position.set((rnd() - 0.5) * 5, th - 1 - vh / 2, (rnd() - 0.5) * 5); tg.add(vn); } put(tg, p[0], p[1]); }
      for (i = 0; i < 40 * K; i++) { p = spot(22, 110); var fl = new THREE.Mesh(new THREE.SphereGeometry(0.25 + rnd() * 0.3, 6, 4), vine); put(fl, p[0], p[1], hAt(p[0], p[1]) + 0.3); }
    } else if (WK === 'vespera') {
      var resin = mat(0x7a5a18, 0xc89a20, 0.5), hive = mat(0x4a3a12), glowc = mat(0xe8d040, 0xe8d040, 1.1);
      for (i = 0; i < 22 * K; i++) { p = spot(30, 112); var sh3 = 8 + rnd() * 20, sg = new THREE.Group(), sp = new THREE.Mesh(new THREE.ConeGeometry(1.4 + rnd() * 1.6, sh3, 6), resin); sp.position.y = sh3 / 2; sg.add(sp); for (var q = 0; q < 4; q++) { var wn = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), glowc); wn.position.set(Math.cos(q * 1.57) * 1.0, sh3 * (0.25 + q * 0.17), Math.sin(q * 1.57) * 1.0); sg.add(wn); } put(sg, p[0], p[1]); }
      for (i = 0; i < 18 * K; i++) { p = spot(24, 108); var mh = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 3, 9, 6), hive); mh.scale.y = 0.55; put(mh, p[0], p[1], hAt(p[0], p[1])); }
    } else if (WK === 'cryovale') {
      var ice = new THREE.MeshStandardMaterial({ color: 0xcfeaff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x3a7aa8, emissiveIntensity: 0.35 }), snow = mat(0xf4f8fc);
      for (i = 0; i < 24 * K; i++) { p = spot(36, 112); var ih = 4 + rnd() * 12, cg = new THREE.Group(); for (var q = 0; q < 3; q++) { var sh2 = ih * (0.5 + rnd() * 0.5), cr2 = new THREE.Mesh(new THREE.ConeGeometry(0.7 + rnd() * 1.1, sh2, 5), ice); cr2.position.set((rnd() - 0.5) * 2.4, sh2 / 2, (rnd() - 0.5) * 2.4); cr2.rotation.z = (rnd() - 0.5) * 0.4; cg.add(cr2); } put(cg, p[0], p[1]); }
      for (i = 0; i < 16 * K; i++) { p = spot(30, 105); var dr = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 3, 10, 6, 0, 6.283, 0, 1.4), snow); dr.scale.y = 0.5; put(dr, p[0], p[1], hAt(p[0], p[1]) - 0.3); }
      var KS = PHONE ? 160 : 340, sp3 = new Float32Array(KS * 3), sg3 = new THREE.BufferGeometry(); for (i = 0; i < KS; i++) { sp3[i * 3] = (Math.random() - 0.5) * 90; sp3[i * 3 + 1] = Math.random() * 16; sp3[i * 3 + 2] = (Math.random() - 0.5) * 90; } sg3.setAttribute('position', new THREE.BufferAttribute(sp3, 3));
      var snw = new THREE.Points(sg3, new THREE.PointsMaterial({ size: 0.2, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })); snw.frustumCulled = false; snw.userData.noCollide = true; g.add(snw); S.snow = { pts: snw, pos: sp3 };
    } else if (WK === 'selenite') {
      var mono = mat(0x15151f), cy = new THREE.MeshBasicMaterial({ color: 0x40f0ff, fog: false }), mg = new THREE.MeshBasicMaterial({ color: 0xff40d0, fog: false });
      for (i = 0; i < 14 * K; i++) { p = spot(30, 110); var mh = 6 + rnd() * 16, mgp = new THREE.Group(), m1 = new THREE.Mesh(new THREE.BoxGeometry(2 + rnd() * 2, mh, 1.2 + rnd()), mono); m1.position.y = mh / 2; mgp.add(m1); for (var li = 0; li < 4; li++) { var ln = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5 + rnd() * 1.5, 0.05), rnd() < 0.5 ? cy : mg); ln.position.set(-0.6 + rnd() * 1.2, 1 + rnd() * (mh - 2), 0.75); mgp.add(ln); } mgp.rotation.y = rnd() * 6; mgp.rotation.z = (rnd() - 0.5) * 0.12; put(mgp, p[0], p[1]); }
      for (i = 0; i < 10 * K; i++) { p = spot(34, 105); var ah = 10 + rnd() * 14, ant = new THREE.Group(), mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, ah, 6), mono); mast.position.y = ah / 2; ant.add(mast); var tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), rnd() < 0.5 ? cy : mg); tip.position.y = ah; ant.add(tip); for (var ar = 0; ar < 2; ar++) { var arm = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 0.1), mono); arm.position.y = ah * (0.6 + ar * 0.2); ant.add(arm); } put(ant, p[0], p[1]); }
      for (i = 0; i < 18 * K; i++) { p = spot(26, 100); var tr = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 6 + rnd() * 14), rnd() < 0.5 ? cy : mg); tr.rotation.y = rnd() * 6; put(tr, p[0], p[1], 0.06); }
    } else if (WK === 'ferrum_prime') {
      var st2 = mat(0x59606a), dk = mat(0x2e3238), lt = new THREE.MeshBasicMaterial({ color: 0xffb060, fog: false });
      for (i = 0; i < 12 * K; i++) { p = spot(38, 110); var sh = 8 + rnd() * 14, sg = new THREE.Group(), stk = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, sh, 10), st2); stk.position.y = sh / 2; sg.add(stk); var rim = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 10), lt); rim.position.y = sh; sg.add(rim); put(sg, p[0], p[1]); }
      for (i = 0; i < 14 * K; i++) { p = spot(34, 108); var bx = new THREE.Mesh(new THREE.BoxGeometry(3 + rnd() * 5, 2 + rnd() * 4, 3 + rnd() * 5), dk); bx.position.y = 1.5; var bg = new THREE.Group(); bg.add(bx); bg.rotation.y = rnd() * 3; put(bg, p[0], p[1]); }
    }
  }

  // ───────── wildlife (Nov 30) ─────────
  var FAUNA = {
    varkesh: [{ name: 'Dune skitterer', note: 'Six-legged and shy. It scatters when you come near.', c: 0xc99560, e: 0xffd890, n: 9, mode: 'walk', sz: 0.5, v: 4.2 }],
    auralis: [{ name: 'Shore crab', note: 'It walks sideways and pretends it did not see you.', c: 0xd8583a, e: 0xffe0a0, n: 10, mode: 'walk', sz: 0.45, v: 2.4 }, { name: 'Sea kite', note: 'A glider that rides the shore wind all day.', c: 0xf4f0e4, e: 0x88ccee, n: 6, mode: 'fly', sz: 0.7, v: 0.35 }],
    kharon_fracture: [{ name: 'Ember lizard', note: 'Its back glows when the planet shifts.', c: 0x2a2220, e: 0xff7a30, n: 8, mode: 'walk', sz: 0.65, v: 3.2 }],
    thalassa: [{ name: 'Reef gull', note: 'Circles the rafts waiting for someone to drop a fish.', c: 0xf8f8ff, e: 0xffd060, n: 9, mode: 'fly', sz: 0.6, v: 0.5 }],
    mycelion: [{ name: 'Spore drifter', note: 'A glowing seed-ball. It follows the network.', c: 0x6af0a0, e: 0xa8ffc8, n: 14, mode: 'hover', sz: 0.4, v: 0.9 }],
    pyraxis: [{ name: 'Ash strider', note: 'Tall legs keep it off the hot crust.', c: 0x4a3830, e: 0xff9a30, n: 7, mode: 'walk', sz: 0.8, v: 2.8, tall: true }],
    nyxara: [{ name: 'Canopy chitterer', note: 'Long-armed, curious, and fond of stealing buttons. It looks you over like a very small customs officer.', c: 0x6a4a8a, e: 0xffe070, n: 9, mode: 'walk', sz: 0.5, v: 3.4 }, { name: 'Glow moth', note: 'Wings the size of a hand, lit from within, drifting between the vines.', c: 0xc890ff, e: 0xffffff, n: 8, mode: 'fly', sz: 0.5, v: 0.5 }],
    vespera: [{ name: 'Sulfur crawler', note: 'A hive-scavenger the size of a dog. It clicks at you, then at the ground, then at you again.', c: 0x8a7a20, e: 0xff7040, n: 9, mode: 'walk', sz: 0.5, v: 3.0 }, { name: 'Haze skimmer', note: 'Thin-winged and almost invisible in the yellow air, until it crosses a lamp.', c: 0xe8d870, e: 0xffffff, n: 7, mode: 'fly', sz: 0.6, v: 0.4 }],
    cryovale: [{ name: 'Snow hare', note: 'Pale as the drifts. You only see it when it moves.', c: 0xf2f6fa, e: 0x88c8f0, n: 10, mode: 'walk', sz: 0.45, v: 4.6 }, { name: 'Aurora ray', note: 'It glides above the ice in slow green ribbons.', c: 0x8affd0, e: 0xc8fff0, n: 5, mode: 'fly', sz: 0.8, v: 0.3 }],
    selenite: [{ name: 'Glitch sprite', note: 'A flicker of leftover code that learned to hover.', c: 0x40f0ff, e: 0x40f0ff, n: 8, mode: 'hover', sz: 0.4, v: 1.6 }, { name: 'Dead mule-bot', note: 'Still walking its last route. Nobody told it.', c: 0x3a3a4a, e: 0xff40d0, n: 5, mode: 'walk', sz: 0.7, v: 1.1 }],
    ferrum_prime: [{ name: 'Scrap drone', note: 'A foundry cleaner that never got switched off.', c: 0x7a828c, e: 0xffb060, n: 8, mode: 'hover', sz: 0.45, v: 1.4 }]
  };

  // ───────── GLACIER COLOSSI (Cryovale giants) ─────────
  var COLO = {
    cryovale: { title: 'Glacier Colossus', body: 0xcfe8f8, limb: 0x6e94b8, eye: 0x7fe8ff, calm: 'rumbles softly and lowers its head.', note: 'A walking glacier, thirty metres tall. It grazes on frozen vapour and ignores everything smaller than a ship.', list: [[-70, -60, 'Old Hoarfrost'], [85, 40, 'Rimeback']] },
    pyraxis: { title: 'Magma Titan', body: 0x2a1812, glowBody: 0xff4a10, limb: 0x120a08, eye: 0xffd040, calm: 'sinks its glow to an ember and kneels.', note: 'A thirty-metre titan of cooled basalt with a furnace for a heart. It wades the lava seas and ignores everything smaller than a ship.', list: [[-75, -55, 'Cindermaw'], [80, 45, 'Slagback']] }
  };
  function buildColossi(root) {
    var CO = COLO[WK]; if (!CO) return; S.colossi = []; S.tapTargets = S.tapTargets || [];
    var ice = new THREE.MeshStandardMaterial({ color: CO.body, emissive: CO.glowBody || 0, emissiveIntensity: CO.glowBody ? 0.55 : 0, roughness: 0.35, metalness: 0.1, flatShading: true, transparent: !CO.glowBody, opacity: 0.94 }), dark = new THREE.MeshStandardMaterial({ color: CO.limb, roughness: 0.6, flatShading: true }), eyeM = new THREE.MeshBasicMaterial({ color: CO.eye, fog: false });
    CO.list.forEach(function (d, i) {
      var g = new THREE.Group(), k = 1;
      var torso = new THREE.Mesh(new THREE.DodecahedronGeometry(7, 0), ice); torso.scale.set(1, 1.15, 1.4); torso.position.y = 13; g.add(torso);
      var head = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), ice); head.position.set(0, 18.5, -8); g.add(head);
      [-1, 1].forEach(function (sx) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 4), eyeM); eye.position.set(sx * 1.3, 18.9, -11); g.add(eye);
        var arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 13, 6), dark); arm.position.set(sx * 8.5, 11, -1); arm.rotation.z = sx * 0.25; g.add(arm);
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 9, 6), dark); leg.position.set(sx * 3.8, 4.5, 0); leg.name = 'leg'; leg.userData.sx = sx; g.add(leg);
        for (var j = 0; j < 5; j++) { var sp = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5 + j % 3 * 2, 5), ice); sp.position.set(sx * (2 + j * 1.3), 20 + (j % 2) * 1.5, 4 + j * 1.4); sp.rotation.x = 0.3; g.add(sp); }
      });
      var gl = new THREE.PointLight(CO.eye, 1.2, 40); gl.position.set(0, 18.5, -10); g.add(gl);
      var x = d[0], z = d[1]; g.position.set(x, hAt(x, z), z); g.userData.noCollide = true; g.userData.v8Skip = true; root.add(g);
      var c = { g: g, name: d[2], co: CO, tx: x, tz: z, wait: 3 + i * 4, ph: i * 2, tame: 0, stomp: 0, warned: 0 };
      S.colossi.push(c); S.tapTargets.push({ obj: g, fn: (function (cc) { return function () { colossusPanel(cc); }; })(c) });
    });
  }
  function colossusPanel(c) {
    L() && L().event('wildlife'); if (window.WF_SOUND && WF_SOUND.cat) WF_SOUND.cat('yowl', 0, 0.2);
    var disc = []; try { disc = JSON.parse(localStorage.getItem('wf-discoveries') || '[]'); } catch (e) {}
    var did = 'fauna:' + WK + ':' + c.name, logged = disc.some(function (d) { return d.id === did; });
    var CO = c.co, note = CO.note;
    var btns = [['Offer a cat treat (−1)', function () {
      if (!L() || !L().take('treat', 1)) { L() && L().toast('No treats in cargo.'); return; }
      c.tame = 60; c.wait = 0; L().event('feedwild'); L().toast(c.name + ' ' + c.co.calm);
    }]];
    if (!logged) btns.push(['Log it in the Science log (+150 cr)', function () {
      disc.push({ id: did, kind: 'fauna', name: CO.title + ' — ' + c.name, note: note, facts: [note, 'Observed on ' + W.dest], when: new Date().toLocaleDateString() });
      localStorage.setItem('wf-discoveries', JSON.stringify(disc)); L() && L().add(150, 'Colossus logged: ' + c.name); L() && L().event('scan');
    }]);
    openPanel(CO.title.toUpperCase() + ' · ' + c.name.toUpperCase(), note + (c.tame > 0 ? ' It is watching you calmly.' : ''), btns);
  }
  function tickColossi(s, time, cp) {
    if (!S.colossi) return;
    S.colossi.forEach(function (c) {
      var g = c.g, p = g.position, dp = Math.hypot(p.x - cp.x, p.z - cp.z);
      if (c.tame > 0) { c.tame -= s; c.tx = cp.x + (p.x - cp.x) / (dp || 1) * 20; c.tz = cp.z + (p.z - cp.z) / (dp || 1) * 20; c.wait = 0; }
      else if (c.wait > 0) c.wait -= s; else if (Math.hypot(c.tx - p.x, c.tz - p.z) < 3) { c.wait = 4 + Math.random() * 6; var a = Math.random() * 6.283, r = 60 + Math.random() * 70; c.tx = Math.cos(a) * r; c.tz = Math.sin(a) * r; }
      var dd = Math.hypot(c.tx - p.x, c.tz - p.z) || 1, walking = dd > 3 && c.wait <= 0;
      if (walking) { var v = 2.2 * s, nx = p.x + (c.tx - p.x) / dd * v, nz = p.z + (c.tz - p.z) / dd * v; if (Math.hypot(nx, nz) < R_OUT - 12 && Math.hypot(nx - PAD.x, nz - PAD.z) > 28) { p.x = nx; p.z = nz; } else c.wait = 2; g.rotation.y += (Math.atan2(-(c.tx - p.x), -(c.tz - p.z)) - g.rotation.y) * Math.min(1, s * 1.2); }
      p.y = hAt(p.x, p.z);
      var ph = time * 1.6 + c.ph; g.children.forEach(function (m) { if (m.name === 'leg') m.rotation.x = walking ? Math.sin(ph + (m.userData.sx > 0 ? 3.14 : 0)) * 0.35 : 0; });
      // stomp warning: close, untamed -> camera shake + toast
      if (dp < 26 && !(c.tame > 0)) { c.stomp += s; var f = Math.sin(time * 5) * 0.06 * (1 - dp / 26); if (S.cam && S.cam.object3D) { S.cam.object3D.position.y += f; } if (c.warned <= 0) { c.warned = 25; L() && L().toast(c.name + (WK === 'pyraxis' ? ' roars. The ground shakes and the lava surges.' : ' stomps. The ground trembles.')); if (window.WF_SOUND && WF_SOUND.cat) WF_SOUND.cat('yowl', 0, 0.25); } }
      if (c.warned > 0) c.warned -= s;
    });
  }
  function buildWildlife(root) {
    var specs = FAUNA[WK] || []; S.critters = []; var sd = 9191; function rnd() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    specs.forEach(function (sp) {
      for (var i = 0; i < Math.ceil(sp.n * (PHONE ? 0.6 : 1)); i++) {
        var g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: sp.c, roughness: 0.8, flatShading: true }), em = new THREE.MeshBasicMaterial({ color: sp.e, fog: false });
        var body = new THREE.Mesh(new THREE.SphereGeometry(sp.sz, 8, 6), bm); body.scale.set(1, 0.6, sp.mode === 'hover' ? 1 : 1.5); body.position.y = sp.tall ? sp.sz * 3 : sp.sz * 0.6; g.add(body);
        if (sp.mode !== 'hover') { var hd = new THREE.Mesh(new THREE.SphereGeometry(sp.sz * 0.5, 8, 6), bm); hd.position.set(0, body.position.y + sp.sz * 0.15, -sp.sz * 1.3); g.add(hd); }
        var eye = new THREE.Mesh(new THREE.SphereGeometry(sp.sz * (sp.mode === 'hover' ? 0.45 : 0.14), 6, 4), em); eye.position.set(0, body.position.y + (sp.mode === 'hover' ? 0 : sp.sz * 0.3), -sp.sz * (sp.mode === 'hover' ? 0.5 : 1.7)); g.add(eye);
        if (sp.tall) [-1, 1].forEach(function (sx) { var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, sp.sz * 3, 5), bm); lg.position.set(sx * sp.sz * 0.6, sp.sz * 1.5, 0); g.add(lg); });
        if (sp.mode === 'fly') { [-1, 1].forEach(function (sx) { var w = new THREE.Mesh(new THREE.PlaneGeometry(sp.sz * 3, sp.sz * 0.9), new THREE.MeshStandardMaterial({ color: sp.c, side: THREE.DoubleSide, roughness: 0.9 })); w.position.set(sx * sp.sz * 1.6, body.position.y, 0); w.name = 'wing'; w.userData.sx = sx; g.add(w); }); }
        var a = rnd() * 6.283, r = 22 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r;
        g.position.set(x, hAt(x, z), z); g.userData.noCollide = true; g.userData.v8Skip = true; root.add(g);
        var c = { g: g, sp: sp, tx: x, tz: z, wait: rnd() * 3, ph: rnd() * 6.283, ang: a, rad: 18 + rnd() * 40, hy: sp.mode === 'fly' ? 14 + rnd() * 9 : 1.4 + rnd() * 1.8 };
        S.critters.push(c); S.tapTargets = S.tapTargets || []; S.tapTargets.push({ obj: g, fn: (function (cc) { return function () { critterPanel(cc); }; })(c) });
      }
    });
  }
  function critterPanel(c) {
    var sp = c.sp; L() && L().event('wildlife'); if (window.WF_SOUND && WF_SOUND.cat) WF_SOUND.cat('chirp', 0, 0.3);
    var disc = []; try { disc = JSON.parse(localStorage.getItem('wf-discoveries') || '[]'); } catch (e) {}
    var did = 'fauna:' + WK + ':' + sp.name, logged = disc.some(function (d) { return d.id === did; });
    var btns = [['Offer a cat treat (−1)', function () {
      if (!L() || !L().take('treat', 1)) { L() && L().toast('No treats in cargo.'); return; }
      c.tame = 45; c.wait = 0; c.fed = (c.fed || 0) + 1; L().event('feedwild'); L().toast(sp.name + ' trusts you for a moment.'); if (window.WF_SOUND && WF_SOUND.cat) WF_SOUND.cat('trill', 0, 0.35);
    }]];
    if (!logged) btns.push(['Log it in the Science log (+60 cr)', function () {
      disc.push({ id: did, kind: 'fauna', name: sp.name, note: sp.note, facts: [sp.note, 'Observed on ' + WK.replace(/_/g, ' ').toUpperCase()], when: new Date().toLocaleDateString() });
      localStorage.setItem('wf-discoveries', JSON.stringify(disc)); L() && L().add(60, 'Fauna logged: ' + sp.name); L() && L().event('scan');
    }]);
    openPanel(sp.name.toUpperCase(), sp.note + (c.tame > 0 ? ' It is watching you calmly.' : ''), btns);
  }
  function tickWildlife(s, time, cp) {
    if (!S.critters) return;
    S.critters.forEach(function (c) {
      var g = c.g, sp = c.sp, p = g.position, dxp = p.x - cp.x, dzp = p.z - cp.z, dp = Math.hypot(dxp, dzp);
      if (c.tame > 0) { c.tame -= s; if (sp.mode === 'fly') { c.rad += (Math.max(5, dp) - c.rad) * 0.02; } else { c.tx = cp.x + dxp / (dp || 1) * 2.2; c.tz = cp.z + dzp / (dp || 1) * 2.2; c.wait = 0; } }
      if (sp.mode === 'fly') { c.ang += sp.v * s * 0.4; var nx = Math.cos(c.ang) * c.rad, nz = Math.sin(c.ang) * c.rad; g.rotation.y = Math.atan2(-(nx - p.x), -(nz - p.z)); p.set(nx, hAt(nx, nz) + c.hy + Math.sin(time + c.ph) * 0.8, nz); g.rotation.z = 0.2; g.children.forEach(function (w) { if (w.name === 'wing') w.rotation.z = w.userData.sx * Math.sin(time * 6 + c.ph) * 0.6; }); return; }
      if (sp.mode === 'hover') { if (c.wait <= 0 || Math.hypot(c.tx - p.x, c.tz - p.z) < 1) { c.wait = 2 + Math.random() * 4; var a = Math.random() * 6.283, r = 20 + Math.random() * 80; c.tx = Math.cos(a) * r; c.tz = Math.sin(a) * r; } c.wait -= s;
        var d = Math.hypot(c.tx - p.x, c.tz - p.z) || 1; p.x += (c.tx - p.x) / d * sp.v * s; p.z += (c.tz - p.z) / d * sp.v * s; p.y = hAt(p.x, p.z) + c.hy + Math.sin(time * 1.4 + c.ph) * 0.4; g.rotation.y = Math.atan2(-(c.tx - p.x), -(c.tz - p.z)); return; }
      // walkers: wander, flee from the player inside 9 m
      var fleeing = dp < 9 && !(c.tame > 0); if (fleeing) { c.tx = p.x + dxp / (dp || 1) * 20; c.tz = p.z + dzp / (dp || 1) * 20; c.wait = 1.5; }
      else if (c.wait > 0) c.wait -= s; else if (Math.hypot(c.tx - p.x, c.tz - p.z) < 1.2) { c.wait = 1 + Math.random() * 4; var a2 = Math.random() * 6.283, r2 = 16 + Math.random() * 80; c.tx = Math.cos(a2) * r2; c.tz = Math.sin(a2) * r2; }
      var dd = Math.hypot(c.tx - p.x, c.tz - p.z) || 1;
      if (dd > 1.2 && (fleeing || c.wait <= 0)) { var v = sp.v * (fleeing ? 1.8 : 1) * s, nx2 = p.x + (c.tx - p.x) / dd * v, nz2 = p.z + (c.tz - p.z) / dd * v; if (Math.hypot(nx2, nz2) < R_OUT - 6 && (!W.sea || hAt(nx2, nz2) > ((W.seaY != null ? W.seaY : -2.2) + 0.6)) && Math.hypot(nx2 - PAD.x, nz2 - PAD.z) > 11) { p.x = nx2; p.z = nz2; } else c.wait = 0.5; g.rotation.y += (Math.atan2(-(c.tx - p.x), -(c.tz - p.z)) - g.rotation.y) * Math.min(1, s * 8); g.children[0].position.y += Math.sin(time * 14 + c.ph) * 0.004; }
      p.y = hAt(p.x, p.z);
    });
  }

  // ───────── the component ─────────
  var S = { flick: [], flags: [], dust: null, npcs: [], glass: [], taps: [] };
  S.glowTex = function (rgb) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

  var panel = $('pl-panel'), chip = $('pl-chip');
  function openPanel(title, text, buttons) {
    panel.innerHTML = '<h3>' + title + '</h3><p>' + text + '</p>'; (buttons || []).forEach(function (b) { var e = document.createElement('button'); e.textContent = b[0]; e.onclick = function (ev) { ev.stopPropagation(); var keep = b[1](); if (keep !== false) closePanel(); }; panel.appendChild(e); });
    var x = document.createElement('button'); x.textContent = 'Close'; x.onclick = function (ev) { ev.stopPropagation(); closePanel(); }; panel.appendChild(x);
    panel.style.display = 'block'; S.panelOpen = true; window.WAYFARER.frozen = true; }
  function closePanel() { panel.style.display = 'none'; S.panelOpen = false; if (!S.cut) window.WAYFARER.frozen = false; }
  function glassCount() { return load('wf-glass-count', 0); }
  function glassHud() { var n = glassCount(), e = $('pl-glass'); e.style.display = n ? 'block' : 'none'; e.textContent = '◆ ' + W.Glass + ' × ' + n; }

  var TRADERS = [
    { id: 'khorath', stall: 0, name: 'KHORATH · DUNE MERCHANT', line: 'Fresh from the caravans. Water, salted fish for your cats, and a little something to make them bounce off the walls.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'velari', stall: 1, name: 'VELARI · STAR-READER', line: 'The dunes keep old maps. This one was inked by a hand that never saw this sky, and still got it right. I will part with it for the right price.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'morren', stall: 2, name: 'MORREN · GLASS BROKER', line: 'Desert glass sings when the wind hits it right. Bring me the shards you find out on the dunes. Forty a piece, no haggling.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, 'desert glass'); L().event('trade'); } glassHud(); }]] : [['(You have no desert glass yet)', function () { return false; }]]; } }
  ];
  var TRADERS_AU = [
    { id: 'velari', stall: 0, name: 'VELARI · KELP WEAVER', line: 'The shallows grow the softest kelp in the arm. Cats go quiet over it. Take some treats and a little catnip, Captain.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'velari', stall: 1, name: 'VELARI · TIDE-SINGER', line: 'We sing the moons up over the water. You came from the stars, so sing me one thing you saw. I will pay you in charts.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'thalassari', stall: 2, name: 'THALASSARI · PEARL BROKER', line: 'Sea glass, polished by Auralis tides. My cousins on Thalassa pay double. I pay forty a piece, because I am generous.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; } }
  ];
  var TRADERS_KH = [
    { id: 'khorath', stall: 0, name: 'KHORATH · RIFT FOREMAN', line: 'The rim holds. The rift below it does not. I keep the crews honest and the ore weighed. Take a chart of the deep shafts, Captain.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'serva-7', stall: 1, name: 'SERVA-7 · FOUNDRY COURIER', line: 'I carry ore to the Hiveport and treats back for the cats. Statistically the cats are more grateful than the ore.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'khorath', stall: 2, name: 'KHORATH · IRON WEIGHER', line: 'Rift-iron glows when the planet shifts. Pick the shards from the rim and bring them here. Forty a piece, weighed true.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; } }
  ];
  var TRADERS_TH = [
    { id: 'thalassari', stall: 0, name: 'THALASSARI · RAFT CHANDLER', line: 'Every raft on the reef is tied to every other. Kelp-silk treats for your cats, Captain, and I will not charge you for the salt.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'thalassari', stall: 1, name: 'THALASSARI · TIDE-CHARTER', line: 'The currents are a map if you know how to read them. This one is inked from memory. I never forget a current.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'thalassari', stall: 2, name: 'THALASSARI · PEARL DIVER', line: 'Pearls, fresh from the deep. Pick them off the reef rim and bring them here. Forty each. The sea is generous.',
      deal: function () { return (function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; })(); } }
  ];
  var TRADERS_MY = [
    { id: 'morren', stall: 0, name: 'MORREN · SPORE KEEPER', line: 'Dried spore-treats. The cats will love them. The network has already approved the purchase, Captain.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'morren', stall: 1, name: 'MORREN · ROOT ARCHIVIST', line: 'I keep the memory of three forests. This chart is one thread of it. It costs a little. Memory is never free.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'morren', stall: 2, name: 'MORREN · GEM BROKER', line: 'Spore-gems grow where the network is dense. Bring them to me. Forty each. They sing when held.',
      deal: function () { return (function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; })(); } }
  ];
  var TRADERS_PY = [
    { id: 'nethrak', stall: 0, name: 'NETHRAK · ASH HUNTER', line: 'Meat dried in ash, for your cats. They are small hunters. I respect them. Take it.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'nethrak', stall: 1, name: 'NETHRAK · SCAR-KEEPER', line: 'Every hunt is mapped in scars. This chart is cheaper than the scars. Do not scratch the chitin.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'nethrak', stall: 2, name: 'NETHRAK · CHITIN TRADER', line: 'Ember-chitin from the cooling crust. Bring it. Forty each. It is warm for days.',
      deal: function () { return (function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; })(); } }
  ];
  var TRADERS_FP = [
    { id: 'serva-7', stall: 0, name: 'SERVA-7 · DECK STEWARD', line: 'Courier rations for felines, a standard foundry line. They are very popular. The cats, not the rations.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'serva-7', stall: 1, name: 'SERVA-7 · ROUTE CLERK', line: 'Every route through the foundries, plotted and stamped. I am told it is a good chart. I am told many things.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'serva-7', stall: 2, name: 'SERVA-7 · INGOT TALLY', line: 'Alloy ingots, forty each. I weigh them twice. I enjoy it.',
      deal: function () { return (function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; })(); } }
  ];
  var TRADERS_NY = [
    { id: 'velari', stall: 0, name: 'NYXARI · FRUIT-TENDER', line: 'The little ones will love you for these. Treats, five for forty. Keep them out of the canopy folk\'s reach, they bargain by theft.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'morren', stall: 1, name: 'NYXARI · VINE-READER', line: 'The vines remember every star they have seen at night. I traced this chart from them. One fifty.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'velari', stall: 2, name: 'NYXARI · FRUIT BUYER', line: 'Glow-fruit fall at dusk and shine until dawn. Bring me what you gather. Forty each.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no glow-fruit yet)', function () { return false; }]]; } }
  ];
  var TRADERS_SE = [
    { id: 'serva-7', stall: 0, name: 'SERVA-7 · GRID SCAVENGER', line: 'Welcome to the Dead Grid. Fresh rations for your organics, five for forty. My circuits remember the old kitchens.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'serva-7', stall: 1, name: 'SERVA-7 · ROUTE GHOST', line: 'I am the backup of a navigator that died here. The chart is accurate. The navigator is not around to object. One fifty.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'serva-7', stall: 2, name: 'SERVA-7 · SHARD BROKER', line: 'Data-shards. Corrupted, beautiful, forty each. Do not read them. I did.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no data-shards yet)', function () { return false; }]]; } }
  ];
  var TRADERS_VE = [
    { id: 'kvetar', stall: 0, name: "K'VETAR · HIVE PROVISIONER", line: 'Welcome to the cradle of the Hive. Treats for your small hunters, five for forty. The brood does not bargain.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'kvetar', stall: 1, name: "K'VETAR · SPIRE CARTOGRAPHER", line: 'We built our spires to read the stars. This chart is traced from the oldest. One fifty.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'kvetar', stall: 2, name: "K'VETAR · RESIN BUYER", line: 'Hive-resin hardens gold in the haze. Bring it to me. Forty each.',
      deal: function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no hive-resin yet)', function () {}]]; } }
  ];
  var TRADERS_CR = [
    { id: 'khorath', stall: 0, name: 'KHORATH · CAMP COOK', line: 'Hot broth for the drillers, scraps for the cats. Warmth costs. Forty credits for five treats.',
      deal: function () { return [['Cat treats ×5 — 40 cr', function () { if (L() && L().spend(40, 'treats')) { L().give('treat', 5); L().event('trade'); } }], ['Energy cells ×20 — 50 cr', function () { if (L() && L().spend(50, 'cells')) { L().give('cell', 20); L().event('trade'); } }], ['Catnip ×3 — 90 cr', function () { if (L() && L().spend(90, 'catnip')) { L().give('catnip', 3); L().event('trade'); } }]]; } },
    { id: 'khorath', stall: 1, name: 'KHORATH · CORE SURVEYOR', line: 'We drill the ice for what lies under it. The ocean down there is warm. This chart shows where. One fifty.',
      deal: function () { return [['Hand-inked star chart — 150 cr', function () { if (L() && L().spend(150, 'star chart')) { L().give('chart', 1); L().event('trade'); } }]]; } },
    { id: 'khorath', stall: 2, name: 'KHORATH · PRISM BUYER', line: 'Ice-prisms split the light seven ways. Collectors pay. I pay forty each.',
      deal: function () { return (function () { var n = glassCount(); return n ? [['Sell all ' + W.glass + ' (' + n + ') — ' + (n * 40) + ' cr', function () { var c = glassCount(); save('wf-glass-count', 0); if (L()) { L().add(c * 40, W.glass); L().event('trade'); } glassHud(); }]] : [['(You have no ' + W.glass + ' yet)', function () { return false; }]]; })(); } }
  ];
  function talk(t) { openPanel(t.name, t.line, t.deal()); if (window.WF_SOUND) WF_SOUND.alien && WF_SOUND.alien('query'); speak(t.line.split('.')[0] + '.', 'kvetar'); }

  AFRAME.registerComponent('wf-planet', {
    init: function () { var self = this, sc = this.el.sceneEl; if (sc.hasLoaded) this.build(sc); else sc.addEventListener('loaded', function () { self.build(sc); }); },
    build: function (sc) {
      var self = this, scene = sc.object3D, root = new THREE.Group(); root.name = WK + 'Root'; scene.add(root); this.root = root; window.WF_PLANET = { S: S, hAt: hAt, PAD: PAD };
      var sunDir = new THREE.Vector3(W.sunDir[0], W.sunDir[1], W.sunDir[2]);
      scene.fog = new THREE.FogExp2(W.fog, PHONE ? 0.0052 : 0.0042); scene.background = new THREE.Color(W.fog);
      buildSky(root, sunDir); buildTerrain(root);
      var hemi = new THREE.HemisphereLight(W.hemi[0], W.hemi[1], 0.95); root.add(hemi); var sun = new THREE.DirectionalLight(W.sunC, 2.1); sun.position.copy(sunDir).multiplyScalar(100); root.add(sun);
      buildOutpost(root, S); buildScenery(root); buildWildlife(root); buildColossi(root);
      this.dustInit(root); this.placeGlass(root); this.loadShip(root, sc); this.loadTraders(root);
      // movement bounds + start state
      var b = []; for (var i = 0; i < 40; i++) { var a = i / 40 * 6.283; b.push([Math.cos(a) * R_OUT, Math.sin(a) * R_OUT]); } window.WAYFARER.bounds = b;
      var cam = $('cam'); S.cam = cam; S.rig = $('player');
      this.tapInit(sc); glassHud();
      L() && L().event('room:planet');
      // arrival: descent cutscene (skippable) unless asked otherwise
      S.cut = { t: 0, len: 9 }; window.WAYFARER.frozen = true; $('pl-skip').style.display = 'grid'; $('pl-skip').onclick = function () { S.cut.t = S.cut.len; };
      cam.object3D.position.set(15, 1.6, -8); S.rig.object3D.position.y = hAt(15, -8); this.aim(cam, new THREE.Vector3(PAD.x, 30, PAD.z));
      var f = $('wf-fade'); setTimeout(function () { f.style.opacity = 0; if (window.WF_LOADSCREEN) WF_LOADSCREEN.ready(); }, 400);
      if (window.WF_SOUND) { WF_SOUND.warp && WF_SOUND.warp(0.3); }
      speak('Atmospheric entry complete. Touching down at ' + W.name + '.');
    },
    aim: function (cam, target) {
      var lc = cam.components['look-controls']; if (!lc) return; var p = cam.object3D.position, rig = S.rig.object3D.position, dx = target.x - p.x, dz = target.z - p.z, dy = target.y - (p.y + rig.y);
      lc.yawObject.rotation.y = Math.atan2(-dx, -dz); lc.pitchObject.rotation.x = Math.atan2(dy, Math.hypot(dx, dz)); },
    dustInit: function (root) {
      var K = PHONE ? 220 : 420, pos = new Float32Array(K * 3), g = new THREE.BufferGeometry(); S.dustPos = pos; for (var i = 0; i < K; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 80; }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); var pt = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, color: 0xf2c690, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true })); pt.frustumCulled = false; pt.userData.noCollide = true; root.add(pt); S.dust = pt; },
    placeGlass: function (root) {
      var got = load('wf-glass-day', null), today = new Date().toDateString(); if (!got || got.d !== today) { got = { d: today, taken: [] }; save('wf-glass-day', got); }
      var s = 777, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, mat = new THREE.MeshBasicMaterial({ color: W.shard, fog: false }), gm = new THREE.OctahedronGeometry(0.28, 0);
      for (var i = 0; i < 8; i++) { var a = rnd() * 6.283, r = 45 + rnd() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r, m = new THREE.Mesh(gm, mat); m.scale.set(1, 1.8, 1); m.position.set(x, hAt(x, z) + 0.55, z); m.userData.noCollide = true; m.userData.v8Skip = true; m.userData.idx = i;
        var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex(W.shardRgb), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); gl.scale.set(2.4, 2.4, 1); m.add(gl); if (got.taken.indexOf(i) >= 0) m.visible = false; root.add(m); S.glass.push(m); }
    },
    loadShip: function (root, sc) {
      var loader = new THREE.GLTFLoader(); loader.load('models/atrium/Firefly_WF01_Mobile.glb?v=1', function (g) {
        var sh = g.scene; sh.name = 'FireflyLanded'; sh.updateMatrixWorld(true); var bb = new THREE.Box3().setFromObject(sh), c = bb.getCenter(new THREE.Vector3());
        var hold = new THREE.Group(); hold.name = 'ShipHold'; sh.position.set(-c.x, -bb.min.y, -c.z); hold.add(sh); hold.position.set(PAD.x, hAt(PAD.x, PAD.z) + 0.3, PAD.z); root.add(hold); S.ship = hold; S.shipRaw = sh; S.shipH = bb.max.y - bb.min.y; S.shipLen = bb.max.z - bb.min.z;
        // the rest of the ship stays in the hangar pose: nose −Z, hatch toward +Z (the market). Hide the interior to keep draw cost down; the gear is already out in this model.
        sh.traverse(function (o) { if (/Firefly_Single_Room_Interior/.test(o.name)) o.visible = false; });
        var mix = new THREE.AnimationMixer(sh); S.shipMix = mix; var clip = THREE.AnimationClip.findByName(g.animations, 'Landing_Gear_Deploy'); if (clip) { var a = mix.clipAction(clip); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; S.gearAct = a; }
        var plume = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex('150,210,255'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 })); plume.position.set(0, -0.2, 0); plume.scale.set(5, 6, 1); hold.add(plume); S.plume = plume;
        S.tapTargets = S.tapTargets || []; S.tapTargets.push({ obj: hold, fn: function () { shipPrompt(); } }); hold.userData.noCollide = false;
      }, null, function (e) { console.warn('planet: ship failed', e); });
    },
    loadTraders: function (root) {
      var loader = new THREE.GLTFLoader(), list = ({ auralis: TRADERS_AU, kharon_fracture: TRADERS_KH, thalassa: TRADERS_TH, mycelion: TRADERS_MY, pyraxis: TRADERS_PY, ferrum_prime: TRADERS_FP, cryovale: TRADERS_CR, nyxara: TRADERS_NY, vespera: TRADERS_VE, selenite: TRADERS_SE }[WK] || TRADERS).slice(0, 3);
      list.forEach(function (T) {
        loader.load(T.id === 'kvetar' ? 'hiveport/characters/Kvetar_male_rigged.glb?v=2' : 'hiveport/species/' + T.id + '_v2_01.glb', function (g) {
          var m = g.scene, st = S.stalls[T.stall], sx = st.x + Math.sin(st.ry) * -1.4, sz = st.z - Math.cos(st.ry) * 1.4;
          // stand behind the table (stall counter faces the centre), looking at the fire pit
          var ox = st.x + Math.sin(st.ry + Math.PI) * -1.5, oz = st.z + Math.cos(st.ry + Math.PI) * -1.5; ox = st.x - Math.sin(st.ry) * 1.6; oz = st.z + Math.cos(st.ry) * 1.6; ox = st.x; oz = st.z + 0.9 * (st.z > 0 ? 1 : 0);
          m.position.set(st.x, hAt(st.x, st.z), st.z + (st.z > 0 ? 1.4 : 0)); if (T.id === 'morren') m.position.set(st.x + 1.2, hAt(st.x + 1.2, st.z + 1.4), st.z + 1.4);
          m.rotation.y = Math.atan2(0 - m.position.x, 6 - m.position.z); root.add(m); m.userData.noCollide = false;
          var mix = new THREE.AnimationMixer(m), idle = THREE.AnimationClip.findByName(g.animations, 'Idle') || g.animations[0]; if (idle) mix.clipAction(idle).play(); S.npcs.push({ mix: mix, obj: m, T: T });
          var bb = new THREE.Box3().setFromObject(m), hh = bb.max.y - bb.min.y; if (hh > 0 && (hh < 1.2 || hh > 3)) { m.scale.multiplyScalar(1.9 / hh); }
          S.tapTargets = S.tapTargets || []; S.tapTargets.push({ obj: m, fn: function () { talk(T); } });
        }, null, function (e) { console.warn('planet: trader', T.id, e); });
      });
    },
    tapInit: function (sc) {
      var ray = new THREE.Raycaster(), v = new THREE.Vector2(), down = null, canvas = sc.canvas || sc.renderer.domElement;
      canvas.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY, Date.now()]; });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || S.cut || S.panelOpen || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12 || Date.now() - down[2] > 450) return; down = null;
        var r = canvas.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v, sc.camera); var cp = sc.camera.getWorldPosition(new THREE.Vector3());
        // glass shards first (generous radius), then NPCs / the ship
        var best = null, bd = 1e9; S.glass.forEach(function (m) { if (!m.visible) return; var d = m.getWorldPosition(new THREE.Vector3()).distanceTo(cp); if (d < 7 && ray.ray.distanceToPoint(m.position) < 1.4 && d < bd) { bd = d; best = m; } });
        if (best) { best.visible = false; var got = load('wf-glass-day', { d: '', taken: [] }); got.taken.push(best.userData.idx); save('wf-glass-day', got); save('wf-glass-count', glassCount() + 1); glassHud(); L() && L().toast('+1 ' + W.glass); L() && L().event('glass'); if (window.WF_SOUND) WF_SOUND.droid && WF_SOUND.droid('affirm', 0, 0.4); return; }
        var hits = []; (S.tapTargets || []).forEach(function (t) { var h = ray.intersectObject(t.obj, true); if (h.length) hits.push({ d: h[0].distance, t: t }); }); hits.sort(function (a, b) { return a.d - b.d; });
        if (hits.length) { var h0 = hits[0]; var tp = h0.t.obj.getWorldPosition(new THREE.Vector3()); if (tp.distanceTo(cp) > 16) { L() && L().toast('Too far away. Walk closer.'); return; } h0.t.fn(); }
      });
    },
    tick: function (t, dt) {
      if (!S.rig) return; var s = Math.min(dt, 50) / 1000, time = t / 1000, cam = S.cam;
      S.flick.forEach(function (l, i) { l.intensity = (i === 0 ? 4 : 1.6) * (0.85 + 0.15 * Math.sin(time * 9 + i * 2) * Math.sin(time * 5.3 + i)); });
      if (S.fire) { var fs = 1.6 + 0.35 * Math.sin(time * 11) + 0.15 * Math.sin(time * 23); S.fire.scale.set(fs, fs * 1.4, 1); }
      if (S.padRing) S.padRing.material.color.setHex(S.cut ? 0xff8a3a : 0xffb060);
      S.flags.forEach(function (f) { var p = f.geometry.attributes.position, b = f.userData.base; for (var i = 0; i < p.count; i++) { var x = b[i * 3] + 0.75; p.array[i * 3 + 2] = Math.sin(time * 3 + x * 2.2) * 0.12 * x; } p.needsUpdate = true; });
      S.glass.forEach(function (m, i) { if (m.visible) { m.rotation.y = time * 1.2 + i; m.position.y += Math.sin(time * 2 + i) * 0.0015; } });
      var cp = cam.object3D.position; var rig = S.rig.object3D.position;
      if (S.dust) { var d = S.dustPos; for (var i = 0; i < d.length; i += 3) { d[i] += (3.2 + Math.sin(i) * 0.6) * s; d[i + 1] += Math.sin(time + i) * 0.1 * s; if (d[i] > 40) d[i] -= 80; } S.dust.position.set(Math.round(cp.x), 0, Math.round(cp.z)); S.dust.geometry.attributes.position.needsUpdate = true; }
      if (S.snow) { var sp4 = S.snow.pos, cs = S.cam.object3D.position; for (var q2 = 0; q2 < sp4.length; q2 += 3) { sp4[q2 + 1] -= (0.9 + (q2 % 5) * 0.1) * s; sp4[q2] += Math.sin(q2 + sp4[q2 + 1]) * 0.01; if (sp4[q2 + 1] < 0) sp4[q2 + 1] = 16; } S.snow.pts.geometry.attributes.position.needsUpdate = true; S.snow.pts.position.set(Math.round(cs.x), 0, Math.round(cs.z)); }
      if (S.embers) { var ep = S.embers.pos, cq = S.cam.object3D.position; for (var q = 0; q < ep.length; q += 3) { ep[q + 1] += (1.4 + (q % 7) * 0.12) * s; if (ep[q + 1] > 14) ep[q + 1] = 0; } S.embers.pts.geometry.attributes.position.needsUpdate = true; S.embers.pts.position.set(Math.round(cq.x), 0, Math.round(cq.z)); }
      tickWildlife(s, time, S.cam.object3D.position); tickColossi(s, time, S.cam.object3D.position);
      S.npcs.forEach(function (n) { n.mix.update(s); });
      if (S.shipMix) S.shipMix.update(s);
      if (S.cut) { this.descent(s, time); return; }
      // walk: ride the terrain
      var gy = hAt(cp.x, cp.z); rig.y += (gy - rig.y) * Math.min(1, s * 10);
      // near the hatch → TAKE OFF chip; near a trader → no auto prompt (tap them)
      if (S.ship) { var hp = new THREE.Vector3(PAD.x, 0, PAD.z + 5.4), dd = Math.hypot(cp.x - hp.x, cp.z - hp.z); var show = dd < 4.5 && !S.panelOpen; chip.style.display = show ? 'block' : 'none'; if (show) chip.textContent = 'BOARD & TAKE OFF'; chip.onclick = function () { shipPrompt(); }; }
    },
    descent: function (s, time) {
      var C = S.cut; C.t += s; var u = Math.min(1, C.t / C.len), sh = S.ship; if (!sh) { return; }
      var gy = hAt(PAD.x, PAD.z) + 0.3, e = 1 - Math.pow(1 - u, 2.2);
      sh.position.y = gy + (1 - e) * 120; sh.rotation.z = Math.sin(time * 1.3) * 0.05 * (1 - u); sh.rotation.x = -0.12 * (1 - u) * (1 - u);
      if (S.plume) { S.plume.material.opacity = Math.min(1, (1 - u) * 3) * (0.7 + 0.3 * Math.sin(time * 40)); var pp = 4 + 3 * (1 - u); S.plume.scale.set(pp, pp * 1.4, 1); }
      if (!C.gear && C.t > C.len * 0.45) { C.gear = true; if (S.gearAct) S.gearAct.reset().play(); }
      var cam = S.cam; cam.object3D.position.set(15 - u * 2, 1.6, -8); S.rig.object3D.position.y = hAt(15, -8); this.aim(cam, new THREE.Vector3(PAD.x, sh.position.y + 2.5, PAD.z));
      if (C.t > C.len * 0.93 && !C.dust) { C.dust = true; this.puff(); if (window.WF_SOUND) WF_SOUND.droid && WF_SOUND.droid('servo', 0, 0.6); }
      if (C.t >= C.len) { S.cut = null; $('pl-skip').style.display = 'none'; sh.position.y = gy; sh.rotation.set(0, 0, 0); if (S.plume) S.plume.material.opacity = 0; if (S.gearAct) { S.gearAct.reset().play(); S.gearAct.time = S.gearAct.getClip().duration; }
        cam.object3D.position.set(0, 1.6, PAD.z + 12.5); S.rig.object3D.position.y = hAt(0, PAD.z + 12.5); var lc = cam.components['look-controls']; if (lc) { lc.yawObject.rotation.y = Math.PI * 0.0 + Math.PI; lc.pitchObject.rotation.x = 0; }
        window.WAYFARER.frozen = false; L() && L().toast(W.name + ' — tap the traders, collect the glowing ' + W.glass + ' out on the shore.'); L() && L().event('landing'); }
    },
    puff: function () {
      var root = this.root, items = [];
      for (var i = 0; i < 14; i++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex('230,190,140'), transparent: true, depthWrite: false, fog: true, opacity: 0.55 })); var a = i / 14 * 6.283; sp.position.set(PAD.x + Math.cos(a) * 3, hAt(PAD.x, PAD.z) + 0.8, PAD.z + Math.sin(a) * 3); sp.scale.set(3, 3, 1); sp.userData.noCollide = true; root.add(sp); items.push({ sp: sp, a: a, t: 0 }); }
      var t0 = performance.now(); (function step() { var u = (performance.now() - t0) / 2600; items.forEach(function (it) { var r = 3 + u * 16; it.sp.position.x = PAD.x + Math.cos(it.a) * r; it.sp.position.z = PAD.z + Math.sin(it.a) * r; it.sp.scale.setScalar(3 + u * 7); it.sp.material.opacity = 0.55 * (1 - u); });
        if (u < 1) requestAnimationFrame(step); else items.forEach(function (it) { root.remove(it.sp); }); })();
    }
  });

  function shipPrompt() {
    if (S.cut) return;
    openPanel('FIREFLY WF-01', 'Fuelled and ready on the pad. Lift off and return to orbit around ' + W.dest.charAt(0) + W.dest.slice(1).toLowerCase() + '?', [['Take off', function () { takeOff(); return false; }]]);
  }
  function takeOff() {
    closePanel(); window.WAYFARER.frozen = true; chip.style.display = 'none'; speak('Pad clear. Lifting off. Good hunting, Captain.'); L() && L().event('takeoff');
    var sh = S.ship, t0 = performance.now(), f = $('wf-fade'), root = S.cam && S.cam.sceneEl;
    if (S.gearAct) { S.gearAct.timeScale = -1; S.gearAct.paused = false; S.gearAct.play(); }
    (function lift() { var u = (performance.now() - t0) / 3200; if (S.plume) { S.plume.material.opacity = Math.min(1, u * 3); S.plume.scale.set(5, 7, 1); } if (u > 0.2) sh.position.y += (u - 0.2) * 1.2 + (u > 0.6 ? (u - 0.6) * 9 : 0);
      if (S.cam) window.WF_PLANET.S.cam && (function () { var cam = S.cam, lc = cam.components['look-controls'], p = cam.object3D.position, dx = PAD.x - p.x, dz = PAD.z - p.z, dy = sh.position.y + 1 - 1.6; if (lc) { lc.yawObject.rotation.y += (Math.atan2(-dx, -dz) - lc.yawObject.rotation.y) * 0.1; lc.pitchObject.rotation.x += (Math.atan2(dy, Math.hypot(dx, dz)) - lc.pitchObject.rotation.x) * 0.1; } })();
      if (u < 1) return requestAnimationFrame(lift);
      f.style.background = '#fff4e0'; f.style.transition = 'opacity .5s'; f.style.opacity = 1; try { sessionStorage.removeItem('wf-loadscreen'); } catch (e) {}
      setTimeout(function () { location.href = 'minigame.html?ship=firefly&dest=' + encodeURIComponent(W.dest); }, 550); })();
  }
})();
