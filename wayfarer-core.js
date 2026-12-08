// SS Wayfarer — WAYFARER CORE (Dec 4, step 9): the shared ship style, moved verbatim out of atrium.js so rooms can reuse it.
//   window.WF_CORE = { M, mats, envMap, merge, GD, gardenHW, rr, hv9 (texture makers), hallStyle(root), wallScreens(root), dressRoom(root, data) }
//   window.WF_KIT  = the material / merge helpers under the name kitroom.js and avatar.js already use.
// Load after A-Frame and ship-spec.js, before atrium.js / room-dress.js. Saved data stays in store.js.
(function () {
  var THREE = AFRAME.THREE, LOW = window.WF_SPEC.decks.lower;
  var MOB = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));

  // ── house-style materials, by the kit's material names ──
  var M = {};
  function mats(env) {
    function std(o) { var m = new THREE.MeshStandardMaterial(o); if (env && o.metalness > 0.2) { m.envMap = env; m.envMapIntensity = o.env || 0.8; } return m; }
    M.copper = std({ color: 0x383d43, metalness: 0.85, roughness: 0.36 });   // Nov 30: trim matches the new door design (steel/graphite + pale-blue light)
    M.orange = new THREE.MeshStandardMaterial({ color: 0xe8641a, emissive: 0x4a1a04, roughness: 0.5, metalness: 0.2 }); M.orange.userData.v8Skip = true;
    M.bronze = std({ color: 0x434950, metalness: 0.9, roughness: 0.3, env: 0.5 });
    M.gun = std({ color: 0x383d43, metalness: 0.85, roughness: 0.35, env: 0.5 });   // Nov 27: graphite-metal trim (user: no copper tone on stairs/rails)
    M.edge = new THREE.MeshStandardMaterial({ color: 0x131517, emissive: 0x9fd8ea, emissiveIntensity: 1.3 });
    M.steel = std({ color: 0x191b1e, metalness: 0.55, roughness: 0.5 });
    M.floor = std({ color: 0x0e0f10, metalness: 0.4, roughness: 0.2, env: 1.2 });
    M.wood = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.6 });
    M.leather = new THREE.MeshStandardMaterial({ color: 0x1d2023, roughness: 0.55 });
    M.cream = new THREE.MeshStandardMaterial({ color: 0x2a3138, emissive: 0x10161c, emissiveIntensity: 0.2, roughness: 0.6 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x5fd0c8, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
    M.amber = new THREE.MeshStandardMaterial({ color: 0x1a2a34, emissive: 0x4fb4d8, emissiveIntensity: 1.1 });   // 'amber' name kept: it is the pale-blue light strip now
    M.teal = new THREE.MeshStandardMaterial({ color: 0x0a2a28, emissive: 0x3fe0c8, emissiveIntensity: 1.6 });
    M.blue = new THREE.MeshStandardMaterial({ color: 0x131416, emissive: 0x6a7cff, emissiveIntensity: 1.4 });
  }
  function envMap(renderer) {           // a warm gradient room for the metals to reflect (no PMREM of the whole scene: phone cost)
    var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#1a1410'); g.addColorStop(0.42, '#9cc6da'); g.addColorStop(0.5, '#0b1a4c'); g.addColorStop(1, '#0a0806'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    for (var i = 0; i < 9; i++) { x.fillStyle = 'rgba(200,232,245,.8)'; x.fillRect(i * 29, 50, 8, 6); }
    var t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    var pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(t); pm.dispose(); return rt.texture;
  }

  // ── merge a loaded kit model into one mesh per material (the kit is hundreds of tiny nodes: ~1 draw call each on a phone) ──
  var WALK = /Floor|floor|Landing|Crossover|Stair_tread/;
  function merge(root, walkOut, keep) {
    root.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = {};
    root.traverse(function (o) {
      if (!o.isMesh) return; if (/Skylight_cross_rib|^Skylight_glass$|^Ceiling_Atrium$|^Roof_shoulder$|^Rail_post|^Handrail|^Atrium_rail_post|^Guardrail_post/.test(o.name)) return;   /* Nov 29 (user: remove the horizontal ceiling bars again) */
      var name = (o.material && o.material.name) || 'steel', walk = WALK.test(o.name) || WALK.test(o.parent && o.parent.name || '');
      if (keep && keep(o)) { (buckets.__keep = buckets.__keep || []).push(o); return; }
      if (/^Ceiling_/.test(o.name)) name = 'steel'; if (/^Atrium_guardrail/.test(o.name) || (o.parent && /^Atrium_guardrail/.test(o.parent.name))) { var rp = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (rp.y > 1.2) (root.userData.railPts = root.userData.railPts || []).push(rp); return; }   /* all kit guardrail pieces dropped (own HallRail) */
      var key = (walk ? 'walk:' : '') + name, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (window.WF_KIT && WF_KIT.ceilLift && /^Ceiling/.test(o.name)) g.translate(0, WF_KIT.ceilLift, 0);   /* Nov 30: taller lower rooms (kitroom.js sets ceilLift) */
      if (/^(Upper|Lower)_Landing/.test(o.name)) g.translate(0, 0.012, 0);   /* Nov 27: the kit landings are coplanar with the apron floor slabs (both top faces at the deck height) = the pixel-smear flicker at the top of the stairs */
      (buckets[key] = buckets[key] || []).push(g);
    });
    var out = new THREE.Group(), kept = buckets.__keep || []; delete buckets.__keep;
    Object.keys(buckets).forEach(function (k) {
      var list = buckets[k], n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
      var P = new Float32Array(n * 3), N = new Float32Array(n * 3), o = 0;
      list.forEach(function (g) { P.set(g.attributes.position.array, o * 3); if (g.attributes.normal) N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); });
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      var mn = k.replace('walk:', ''), mesh = new THREE.Mesh(geo, M[mn] || M.steel); out.add(mesh);
      if (k.indexOf('walk:') === 0) { mesh.material = mesh.material.clone(); mesh.material.side = THREE.DoubleSide; walkOut.push(mesh); }   /* some kit floor tops face down: rays must hit both sides */
    });
    kept.forEach(function (o) { var mt = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), m = new THREE.Mesh(o.geometry, M[(o.material && o.material.name) || 'steel'] || M.steel); m.name = o.name; m.applyMatrix4(mt); out.add(m); });
    return out;
  }

  /* Nov 30 (user: wall displays should be actively changing, GIF-like, integrated with the orange direction): 12 live canvas screen kinds, orange/white/cyan palette,
     dark bezels with an orange lip, placed between the rib stripes / windows / doors; one mesh per screen kind */
  // the 12 live console screens: draw(canvas, kind, ms); also used by dressRoom
  function screenPainter() {
    var TW = 384, TH = 316, i, NAMES = ['NAV', 'ENGINE', 'LIFE', 'CARGO', 'COMMS', 'SHIELD', 'SENSOR', 'HYDRO', 'WARP', 'ORBIT', 'POWER', 'TRAFFIC'];
    var OR = '#8fb8c8', OR2 = '#c3dbe6', WH = '#9fc4d4', CY = '#7fe3ff', GR = '#6fe3a0';
    function hash(n) { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }
    function draw(c, kind, t) {
      var g = c.getContext('2d'), w = TW, h = TH, ph = t * 0.001, bl = ((ph * 1.4) | 0) % 2;
      var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#061a3a'); bg.addColorStop(1, '#030a1c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(80,170,230,.10)'; g.lineWidth = 1; for (i = 0; i < w; i += 24) { g.beginPath(); g.moveTo(i, 28); g.lineTo(i, h - 12); g.stroke(); } for (i = 28; i < h - 12; i += 24) { g.beginPath(); g.moveTo(8, i); g.lineTo(w - 8, i); g.stroke(); }
      g.fillStyle = 'rgba(95,190,255,.22)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w - 22, 0); g.lineTo(w, 22); g.lineTo(w, 26); g.lineTo(0, 26); g.closePath(); g.fill();
      g.fillStyle = '#bfe9ff'; g.font = '800 15px monospace'; g.fillText(NAMES[kind] + ' // ' + (100 + ((kind * 37) % 800)), 10, 19);
      g.fillStyle = 'rgba(160,220,255,.8)'; g.font = '600 10px monospace'; g.fillText('SYS ' + (((ph * 7 + kind * 13) | 0) % 90 + 10) + '.' + (((ph * 97) | 0) % 10) + '  ' + ((((ph * 3) | 0) + kind * 4096) & 0xffff).toString(16).toUpperCase(), w - 150, 18);
      for (i = 0; i < 6; i++) { g.fillStyle = (((ph * 2) | 0) + i + kind) % 6 < 3 ? '#7fe3ff' : 'rgba(127,227,255,.2)'; g.fillRect(150 + i * 9, 9, 6, 9); }
      g.fillStyle = bl ? '#0a3a5a' : '#8ff0ff'; g.beginPath(); g.arc(w - 14, 13, 4, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(95,190,255,.45)'; g.fillRect(0, 26, 6, h - 26); g.fillRect(8, h - 5, w - 16, 2);
      var X0 = 14, Y0 = 30, W = w - 24, H = h - 40;
      if (kind === 0) {                                                      /* nav plot: heading trace + moving waypoint grid */
        g.strokeStyle = 'rgba(127,227,255,.18)'; g.lineWidth = 1; for (i = 0; i < 8; i++) { g.beginPath(); g.moveTo(X0 + ((i * 30 + ph * 14) % W), Y0); g.lineTo(X0 + ((i * 30 + ph * 14) % W), Y0 + H); g.stroke(); }
        g.strokeStyle = CY; g.lineWidth = 2; g.beginPath(); for (i = 0; i < 44; i++) { var x = X0 + i * 5.2, y = Y0 + H / 2 + Math.sin(i * .5 + ph * 2) * 20 + Math.sin(i * 1.3 + ph) * 7; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        g.fillStyle = OR2; g.fillText('HDG ' + (270 + ((ph * 4) | 0) % 90) + '   VEL 0.42c', X0, h - 10);
      } else if (kind === 1) {                                               /* engine bars */
        for (i = 0; i < 10; i++) { var v = .3 + .6 * Math.abs(Math.sin(ph * 1.1 + i * .7)); g.fillStyle = v > .8 ? OR : GR; g.fillRect(X0 + i * 23, Y0 + H - v * H * .85, 16, v * H * .85); }
      } else if (kind === 2) {                                               /* life signs */
        g.strokeStyle = '#ff7a8a'; g.lineWidth = 2; g.beginPath(); for (i = 0; i < 60; i++) { var ph2 = (i * 4 + ph * 90) % 60, yy = Y0 + H / 2 - (ph2 > 24 && ph2 < 30 ? 26 : 0) + (ph2 > 30 && ph2 < 34 ? 12 : 0); i ? g.lineTo(X0 + i * 3.9, yy) : g.moveTo(X0, yy); } g.stroke(); g.fillStyle = WH; g.fillText('62 BPM   O2 98%', X0, h - 10);
      } else if (kind === 3) {                                               /* cargo bars */
        for (i = 0; i < 6; i++) { g.fillStyle = 'rgba(127,227,255,.18)'; g.fillRect(X0, Y0 + i * 16, W, 10); g.fillStyle = i % 3 === 1 ? OR : CY; g.fillRect(X0, Y0 + i * 16, 30 + ((i * 53 + ph * 14) % (W - 30)), 10); }
      } else if (kind === 4) {                                               /* comms waterfall */
        for (i = 0; i < 20; i++) { var a = .25 + .7 * Math.abs(Math.sin(ph * 1.7 + i * 1.3)); g.fillStyle = 'rgba(111,227,160,' + a + ')'; var bh = 6 + hash(i + Math.floor(ph * 3)) * 50; g.fillRect(X0 + i * 11, Y0 + H - bh, 8, bh); }
        g.fillStyle = OR2; g.fillText('CH ' + (3 + ((ph * .5) | 0) % 9) + '  SIGNAL OK', X0, h - 10);
      } else if (kind === 5) {                                               /* shield rings */
        for (i = 1; i < 5; i++) { g.strokeStyle = i === 4 ? OR : '#7fb4ff'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, Y0 + H / 2, i * 15 + Math.sin(ph * 2 + i) * 2.5, 0, 6.3); g.stroke(); } g.fillStyle = WH; g.fillText('SHIELDS 100%', w / 2 - 44, h - 10);
      } else if (kind === 6) {                                               /* radar sweep with fading trail */
        var cx = w / 2, cy = Y0 + H / 2, R = H / 2 - 2; g.strokeStyle = 'rgba(120,255,160,.4)'; g.lineWidth = 1; for (i = 1; i < 4; i++) { g.beginPath(); g.arc(cx, cy, R * i / 3, 0, 6.3); g.stroke(); }
        for (i = 0; i < 14; i++) { var aa = ph * 2 - i * .07; g.strokeStyle = 'rgba(120,255,160,' + (.5 - i * .035) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R); g.stroke(); }
        g.fillStyle = OR; for (i = 0; i < 4; i++) g.fillRect(cx + Math.cos(i * 1.9 + .5) * R * (.3 + .1 * i), cy + Math.sin(i * 1.9 + .5) * R * (.3 + .1 * i), 4, 4);
      } else if (kind === 7) {                                               /* hydroponics columns */
        for (i = 0; i < 9; i++) { var gh = 20 + 34 * Math.abs(Math.sin(ph * .6 + i)); g.fillStyle = '#245a38'; g.fillRect(X0 + i * 25, Y0 + 12, 18, H - 12); g.fillStyle = GR; g.fillRect(X0 + i * 25, Y0 + H - gh, 18, gh); }
      } else if (kind === 8) {                                               /* warp tunnel: streaks rushing from the vanishing point */
        var cx2 = w / 2, cy2 = Y0 + H / 2; for (i = 0; i < 46; i++) { var ang = hash(i) * 6.28, sp = ((ph * .9 + hash(i + 9)) % 1), r0 = sp * sp * 90, r1 = r0 + 4 + sp * 26; g.strokeStyle = 'rgba(' + (i % 5 ? '160,210,255' : '255,170,90') + ',' + (.25 + sp * .7) + ')'; g.lineWidth = .8 + sp * 1.6; g.beginPath(); g.moveTo(cx2 + Math.cos(ang) * r0, cy2 + Math.sin(ang) * r0 * .6); g.lineTo(cx2 + Math.cos(ang) * r1, cy2 + Math.sin(ang) * r1 * .6); g.stroke(); }
      } else if (kind === 9) {                                               /* rotating planet with terminator + ring */
        var px = w / 2, py = Y0 + H / 2, pr = H / 2 - 4; g.save(); g.beginPath(); g.arc(px, py, pr, 0, 6.3); g.clip(); var pg = g.createLinearGradient(px - pr, 0, px + pr, 0); pg.addColorStop(0, '#d98a52'); pg.addColorStop(.6, '#8a4a2a'); pg.addColorStop(1, '#1a0c08'); g.fillStyle = pg; g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
        g.fillStyle = 'rgba(70,30,15,.45)'; for (i = 0; i < 7; i++) { var bx = ((i * 41 + ph * 18) % (pr * 2.6)) - pr * 1.3; g.fillRect(px + bx, py - pr + i * (pr * 2 / 7), pr * .9, 5); } g.restore();
        g.strokeStyle = 'rgba(255,200,150,.6)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(px, py, pr * 1.5, pr * .28, -.3, 0, 6.3); g.stroke();
      } else if (kind === 10) {                                              /* power grid */
        for (i = 0; i < 5; i++) { var lv = .3 + .65 * Math.abs(Math.sin(ph * .5 + i * 1.7)); g.fillStyle = 'rgba(143,184,200,.2)'; g.fillRect(X0, Y0 + i * 19, W, 13); g.fillStyle = lv > .85 ? '#ff5a3a' : OR; g.fillRect(X0, Y0 + i * 19, W * lv, 13); g.fillStyle = WH; g.fillText(((lv * 100) | 0) + '%', X0 + W - 34, Y0 + 11 + i * 19); }
      } else {                                                               /* traffic: moving blips on lanes */
        g.strokeStyle = 'rgba(127,227,255,.25)'; g.lineWidth = 1; for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X0, Y0 + 12 + i * 26); g.lineTo(X0 + W, Y0 + 12 + i * 26); g.stroke(); }
        for (i = 0; i < 9; i++) { var lane = i % 4, bx2 = X0 + ((ph * (14 + i * 5) + i * 47) % W); g.fillStyle = i % 3 === 0 ? OR : CY; g.fillRect(bx2, Y0 + 8 + lane * 26, 8, 8); }
      }
      /* bridge-style chrome: cut-corner brackets, edge tick scales, scrolling hex column, bottom ticker with segment bar */
      g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, 40); g.lineTo(2, h - 18); g.lineTo(14, h - 6); g.lineTo(60, h - 6); g.moveTo(w - 2, 40); g.lineTo(w - 2, h - 18); g.lineTo(w - 14, h - 6); g.lineTo(w - 60, h - 6); g.stroke();
      g.strokeStyle = 'rgba(127,227,255,.5)'; g.lineWidth = 1; for (i = 0; i < 14; i++) { var ty = 40 + i * ((h - 60) / 13); g.beginPath(); g.moveTo(w - 2, ty); g.lineTo(w - (i % 4 === 0 ? 11 : 6), ty); g.stroke(); }
      g.fillStyle = 'rgba(160,225,255,.55)'; g.font = '600 8px monospace'; for (i = 0; i < 6; i++) g.fillText(((hash(Math.floor(ph * 2 + i) + kind * 3) * 65535) | 0).toString(16).toUpperCase().padStart(4, '0'), 10, 46 + i * 10 + ((ph * 12) % 10) * 0);
      g.fillStyle = 'rgba(95,190,255,.25)'; g.fillRect(14, h - 16, w - 28, 8); var seg = 12; for (i = 0; i < seg; i++) { g.fillStyle = hash(i * 7 + Math.floor(ph * 1.5) + kind) > .35 ? '#7fe3ff' : 'rgba(127,227,255,.18)'; g.fillRect(16 + i * ((w - 36) / seg), h - 14, (w - 36) / seg - 3, 4); }
      g.fillStyle = 'rgba(0,0,0,.18)'; for (i = 0; i < h; i += 3) g.fillRect(0, i, w, 1);            /* scanlines */
      if (hash(Math.floor(ph * 6) + kind) > .93) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, (hash(ph) * h) | 0, w, 6); }  /* glitch bar */
      c._t.needsUpdate = true;
    }
    return { W: TW, H: TH, draw: draw };
  }

  function wallScreens(root) {
    var P = screenPainter(), TW = P.W, TH = P.H, draw = P.draw, kinds = 12, cvs = [], mats = [], k, i;
    for (k = 0; k < kinds; k++) { var c = document.createElement('canvas'); c.width = TW; c.height = TH; var tx = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace; c._t = tx; cvs.push(c); mats.push(new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, fog: false })); draw(c, k, k * 1000); }
    var buckets = []; for (k = 0; k < kinds; k++) buckets.push({ p: [], u: [], ix: [] });
    var dkM = new THREE.MeshStandardMaterial({ color: 0x151719, metalness: 0.5, roughness: 0.5 }); dkM.userData.v8Skip = true;
    var WIN = [], WINR = [], RIBZ = []; for (var rz = -16; rz <= 17; rz += 3.8) RIBZ.push(rz);
    function clear(z) { if (Math.abs(z + 14) < 2.4 || Math.abs(z - 9) < 2.4) return false; for (var a = 0; a < WIN.length; a++) if (Math.abs(z - WIN[a]) < WINR[a]) return false; for (var b = 0; b < RIBZ.length; b++) if (Math.abs(z - RIBZ[b]) < 0.95) return false; return true; }
    function quad(b, x, y, z, s, w, h) { var v = b.p.length / 3, z0 = z - w / 2, z1 = z + w / 2; b.p.push(x, y - h / 2, z0, x, y - h / 2, z1, x, y + h / 2, z1, x, y + h / 2, z0); b.u.push(0, 0, 1, 0, 1, 1, 0, 1); b.ix.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    var bz = [], n = 0;
    [0, LOW].forEach(function (y0) { [-1, 1].forEach(function (s) { for (var zi = 0, z; zi < RIBZ.length && (z = RIBZ[zi] + 1.9) < 17.5; zi++) { if (!clear(z)) continue; quad(buckets[(n++ * 5 + (s > 0 ? 3 : 0) + (y0 ? 7 : 0)) % kinds], s * 4.49, y0 + 2.3, z, s, 2.7, 2.2); bz.push([s * 4.585, y0 + 2.3, z, s]); } }); });
    buckets.forEach(function (b, bi) { if (!b.p.length) return; var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.ix); var m = new THREE.Mesh(g, mats[bi]); m.name = 'HallPanels'; m.userData.v8Skip = true; m.userData.noCollide = true; m.frustumCulled = false; root.add(m); });
    /* bezels: dark frame + orange lip under each screen, so they read as built into the wall */
    var bez = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 2.36, 2.86), dkM, bz.length), lip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.04, 2.86), new THREE.MeshBasicMaterial({ color: 0x8fe6ff, fog: false, toneMapped: false }), bz.length), m4 = new THREE.Matrix4();
    bz.forEach(function (q, ii) { m4.makeTranslation(q[0], q[1], q[2]); bez.setMatrixAt(ii, m4); m4.makeTranslation(q[0], q[1] - 1.2, q[2]); lip.setMatrixAt(ii, m4); });
    bez.userData.v8Skip = lip.userData.v8Skip = true; bez.userData.noCollide = lip.userData.noCollide = true; root.add(bez); root.add(lip);
    var ivScreens = setInterval(function () { if (document.hidden) return; var t = performance.now(); if (window.WF_SAVER) { window.__hpTick = (window.__hpTick || 0) + 1; for (var q1 = window.__hpTick % 3; q1 < kinds; q1 += 3) draw(cvs[q1], q1, t); return; } for (var q = 0; q < kinds; q++) draw(cvs[q], q, t); }, MOB ? 120 : 66);
    /* Dec 8 (user pack "SS Wayfarer Wall Modules"): the live screens are replaced by six GLB wall modules (engineering access, emergency station, terminal,
       mechanical bulkhead, navigation signage, observation window) in the same bays. Everything is merged into 3 draw calls (solid metal, glow, signage
       text) instead of the 14 the screens used; the solid mesh is wfBody so the walls are solid. Screens stay as the fallback if the GLBs fail to load. */
    try {
      var FILES = ['01_engineering_access', '02_emergency_station', '03_interactive_terminal', '04_mechanical_bulkhead', '05_navigation_signage', '06_observation_window'], got = [], left = FILES.length, dead = false;
      FILES.forEach(function (f, fi) { new THREE.GLTFLoader().load('models/atrium/walls/' + f + '.glb?v=1', function (gl) {
        var parts = []; gl.scene.updateMatrixWorld(true);
        gl.scene.traverse(function (o) { if (!o.isMesh) return; var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), mt = [].concat(o.material)[0] || {}, c = mt.color || { r: .5, g: .5, b: .5 }, em = mt.emissive && mt.emissive.getHex() > 0;
          g.applyMatrix4(o.matrixWorld); parts.push({ pos: Array.from(g.attributes.position.array), glow: !!em, col: [c.r, c.g, c.b] }); g.dispose(); });
        got[fi] = parts; if (--left === 0 && !dead) assemble();
      }, undefined, function () { dead = true; }); });
      function assemble() {
        var SP = [], SC = [], GP = [], GC = [], TP = [], TU = [], v = new THREE.Vector3(), cnt = [0, 0, 0, 0, 0, 0], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
        function cell(low, sd) { return low ? 1 : 0; }
        bz.forEach(function (q, bi) {
          var sd = q[3], low = q[1] < -1, ti = (bi + (sd > 0 ? 2 : 0) + (low ? 3 : 0)) % 6; cnt[ti]++;
          E.set(0, sd < 0 ? Math.PI / 2 : -Math.PI / 2, 0); Q.setFromEuler(E); M.compose(new THREE.Vector3(sd * 4.49, q[1] - 2.3, q[2]), Q, ONE);
          got[ti].forEach(function (pt) { for (var i = 0; i < pt.pos.length; i += 3) { v.set(pt.pos[i], pt.pos[i + 1], pt.pos[i + 2]).applyMatrix4(M);
            if (pt.glow) { GP.push(v.x, v.y, v.z); GC.push(pt.col[0], pt.col[1], pt.col[2]); } else { SP.push(v.x, v.y, v.z); SC.push(pt.col[0] * 0.46, pt.col[1] * 0.46, pt.col[2] * 0.46); } } });
          if (ti === 4) {   /* signage: text plane over the abstract bars (x -0.55..0.55, y 1.4..2.2, z 0.395 in module space) */
            var cl = low ? 1 : 0, x0 = -0.55, x1 = 0.55, y0 = 1.4, y1 = 2.2, z = 0.396, k = TP.length / 3, pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
            pts.forEach(function (p, pi) { v.set(p[0], p[1], z).applyMatrix4(M); TP.push(v.x, v.y, v.z); TU.push(pi === 1 || pi === 2 ? 1 : 0, (pi < 2 ? 0 : 1) * 0.5 + (cl ? 0 : 0.5) - (pi < 2 ? 0 : 0.0)); });

          }
        });
        function geo(p, c) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
        var sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.55, envMapIntensity: 0.2 }); sm.userData.v8Skip = true;
        var gm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }); gm.userData.v8Skip = true;
        var solid = new THREE.Mesh(geo(SP, SC), sm), glow = new THREE.Mesh(geo(GP, GC), gm), out = [solid, glow];
        solid.name = 'WallModules'; solid.userData.wfBody = true; glow.name = 'WallModulesGlow'; glow.userData.noCollide = true;
        if (TP.length) {   /* signage text atlas: top half = lower deck, bottom half = upper deck (canvas y flipped by uv) */
          var cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; var cx = cv.getContext('2d'), sets = [['BRIDGE  \u25B2 FWD', 'LIBRARY  \u25BC AFT', 'HOLODECK \u00B7 LOUNGE'], ['HANGAR \u00B7 MEDBAY', 'XENO \u00B7 MESS', 'ARMORY \u00B7 CORE']];
          sets.forEach(function (L, si) { var oy = si * 256; cx.fillStyle = '#16222b'; cx.fillRect(0, oy, 512, 256); L.forEach(function (t, r) { var y = oy + 52 + r * 76; cx.fillStyle = '#6fe0ff'; cx.fillRect(18, y - 16, 22, 22); cx.fillStyle = '#e8f6ff'; cx.font = 'bold 34px -apple-system, Helvetica, Arial, sans-serif'; cx.textBaseline = 'middle'; cx.fillText(t, 56, y - 4); }); });
          var tx = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace; var ix = [], nq = TP.length / 12; for (var qi = 0; qi < nq; qi++) ix.push(qi * 4, qi * 4 + 1, qi * 4 + 2, qi * 4, qi * 4 + 2, qi * 4 + 3);
          var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(TP, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(TU, 2)); tg.setIndex(ix);
          var sg = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false, side: THREE.DoubleSide })); sg.name = 'WallSigns'; sg.userData.noCollide = true; out.push(sg);
        }
        out.forEach(function (m) { m.userData.v8Skip = true; m.frustumCulled = false; root.add(m); });
        var drop = []; root.children.forEach(function (c) { if (c.name === 'HallPanels' || c === bez || c === lip) drop.push(c); }); drop.forEach(function (c) { root.remove(c); });
        clearInterval(ivScreens);
      }
    } catch (e) {}
  }

  // ── Nov 28 LOWER ATRIUM GARDEN (user sketch IMG_7603: a small garden in the middle of the lower hall, lens-shaped like the opening above) ──
  var GD = { zc: 0.25, hl: 14.5, hw: 2.2 };
  function gardenHW(z) { var dz = Math.abs(z - GD.zc); if (dz >= GD.hl) return 0; var c = 3.0, e = GD.hl - dz; return GD.hw * (e >= c ? 1 : 0.5 + 0.5 * e / c); }   /* Nov 30: long OCTAGON (two flat ends, four chamfers) */

  // ───────── HALL STYLE v9 (Nov 30, user's reference/interior-vibe-target.jpg): cream moulded wall panels, dark arch ribs, ORANGE stripes + handrail, white fluorescent
  // tubes, vented white ceiling, dark hex-inlay floor with side grates, rounded-octagon framed windows. Showcase = both atrium decks; other rooms follow later.
  function hv9Canvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r); x.lineTo(a + w, b + h - r); x.quadraticCurveTo(a + w, b + h, a + w - r, b + h); x.lineTo(a + r, b + h); x.quadraticCurveTo(a, b + h, a, b + h - r); x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b); x.closePath(); }
  function hv9Noise(x, w, h, n, a) { for (var i = 0; i < n; i++) { var yy = Math.random() * h, l = 30 + Math.random() * w * 0.6, xx = Math.random() * w; x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255,' : '0,0,0,') + (a * Math.random()) + ')'; x.fillRect(xx, yy, l, 1); } }
  function hv9Rivet(x, cx, cy, r) { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(cx + 1, cy + 1.5, r, 0, 6.3); x.fill(); var g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0.5, cx, cy, r); g.addColorStop(0, '#8e9aa8'); g.addColorStop(1, '#2a323c'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); }
  function hv9Bevel(x, a, b, w, h, r, dark) { x.save(); rr(x, a, b, w, h, r); x.fillStyle = dark; x.fill(); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.22)'; x.save(); x.beginPath(); x.rect(a - 8, b - 8, w / 2 + 8, h / 2 + 8); x.clip(); rr(x, a, b, w, h, r); x.stroke(); x.restore(); x.strokeStyle = 'rgba(0,0,0,.75)'; x.save(); x.beginPath(); x.rect(a + w / 2, b + h / 2, w / 2 + 8, h / 2 + 8); x.clip(); rr(x, a, b, w, h, r); x.stroke(); x.restore(); x.restore(); }
  /* Dec 1 (user: black scheme, doors are the look to match): dark gunmetal spacecraft plating - bevelled recessed panels, rivets, brushed grain, one pale-blue hairline */
  function hv9Wall() { return hv9Canvas(512, 512, function (x, w, h) {
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4d5a6b'); g.addColorStop(0.5, '#3b4655'); g.addColorStop(1, '#2a323d'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    hv9Noise(x, w, h, 900, 0.07);
    x.fillStyle = '#0c1015'; x.fillRect(0, 0, w, h * 0.1);                                                                      // plain top band (door lintels use v .9-1)
    x.fillStyle = '#0a0d11'; x.fillRect(0, h * 0.9, w, h * 0.1); x.fillStyle = '#6fdcff'; x.fillRect(0, h * 0.9, w, 2);          // kick plate + cyan hairline
    hv9Bevel(x, w * 0.06, h * 0.16, w * 0.88, h * 0.34, 18, '#2f3945'); hv9Bevel(x, w * 0.06, h * 0.54, w * 0.88, h * 0.32, 18, '#2f3945');
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.5, h * 0.16); x.lineTo(w * 0.5, h * 0.5); x.moveTo(w * 0.5, h * 0.54); x.lineTo(w * 0.5, h * 0.86); x.stroke();
    [[0.09, 0.19], [0.91, 0.19], [0.09, 0.47], [0.91, 0.47], [0.09, 0.57], [0.91, 0.57], [0.09, 0.83], [0.91, 0.83]].forEach(function (p) { hv9Rivet(x, w * p[0], h * p[1], 4.5); });
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, 3, h); x.fillRect(w - 3, 0, 3, h); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(3, 0, 1, h);   // panel seams
  }); }
  function hv9Ceil() { var t = hv9Canvas(512, 512, function (x, w, h) { x.fillStyle = '#3a4554'; x.fillRect(0, 0, w, h); hv9Noise(x, w, h, 500, 0.06); hv9Bevel(x, 24, 24, w - 48, h - 48, 22, '#2b3440');
    x.fillStyle = '#05070a'; for (var i = 0; i < 6; i++) x.fillRect(w * 0.3, 90 + i * 22, w * 0.4, 8); x.fillStyle = '#6fdcff'; x.fillRect(w * 0.2, h * 0.86, w * 0.6, 2); [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]].forEach(function (p) { hv9Rivet(x, p[0], p[1], 4); }); }); t.repeat.set(1 / 3.2, 1 / 3.2); return t; }
  function hv9Floor() { var t = hv9Canvas(256, 512, function (x, w, h) { x.fillStyle = '#1b2129'; x.fillRect(0, 0, w, h); hv9Noise(x, w, h, 300, 0.05);
    x.strokeStyle = '#020304'; x.lineWidth = 8; x.strokeRect(0, 0, w, h);
    function chamf(x0, y0, w0, h0, c) { x.beginPath(); x.moveTo(x0 + c, y0); x.lineTo(x0 + w0 - c, y0); x.lineTo(x0 + w0, y0 + c); x.lineTo(x0 + w0, y0 + h0 - c); x.lineTo(x0 + w0 - c, y0 + h0); x.lineTo(x0 + c, y0 + h0); x.lineTo(x0, y0 + h0 - c); x.lineTo(x0, y0 + c); x.closePath(); }
    x.fillStyle = '#242c36'; chamf(22, 30, w - 44, h - 60, 30); x.fill(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 3; x.stroke();
    x.strokeStyle = 'rgba(111,220,255,.16)'; x.lineWidth = 2; chamf(48, 66, w - 96, h - 132, 20); x.stroke(); [[18, 22], [w - 18, 22], [18, h - 22], [w - 18, h - 22]].forEach(function (p) { hv9Rivet(x, p[0], p[1], 3.5); }); }); t.repeat.set(1 / 1.6, 1 / 3.2); return t; }
  function hv9Grate() { var t = hv9Canvas(128, 256, function (x, w, h) { x.fillStyle = '#0a0d11'; x.fillRect(0, 0, w, h); x.fillStyle = '#030405'; for (var i = 0; i < 16; i++) x.fillRect(14, 8 + i * 15, w - 28, 8); }); t.repeat.set(1, 1 / 3.2); return t; }
  function hv9Space() { return hv9Canvas(256, 160, function (x, w, h) { var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#05081c'); g.addColorStop(1, '#0d0a24'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (var i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1 + (Math.random() < 0.1), 1); }
    var p = x.createRadialGradient(190, 100, 4, 190, 100, 46); p.addColorStop(0, '#f1c490'); p.addColorStop(0.75, '#b0643a'); p.addColorStop(1, 'rgba(60,30,20,0)'); x.fillStyle = p; x.beginPath(); x.arc(190, 100, 44, 0, 6.3); x.fill(); }); }
  function buildHallStyle(root) {
    var scn = document.querySelector('a-scene'); if (scn) scn.object3D.traverse(function (l) { if (l.isLight && l.castShadow) l.castShadow = false; });
    var HUp = 5.2, HLw = -0.23 - LOW, cream = (function () { var t = hv9Wall(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, color: 0x5a5a5a, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide }); })(); cream.userData.v8Skip = true;
    (root.userData.hallWalls || []).forEach(function (q) { q[0].material = cream; q[0].userData.v8Skip = true; });
    var hc = root.getObjectByName('HallCeiling'); if (hc) { var cm = (function () { var t = hv9Ceil(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, color: 0x5a5a5a, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }); })(); cm.userData.v8Skip = true; hc.material = cm; hc.userData.v8Skip = true; }
    /* Dec 1 (user: "the other side of the hall, both levels, needs fixing like the command deck side"): the aft Library wall (upper + lower, r 10.2 / 9.4 / stair inner wall) gets the same
       self-lit cream moulded panels as the bow-side hall walls, with the panel texture repeated per ~3 m of arc. */
    (function () { var wt = hv9Wall(); root.traverse(function (o) { if (!o.isMesh || !o.geometry || o.geometry.type !== 'CylinderGeometry' || Math.abs(o.position.z - 36) > 0.01) return; var P = o.geometry.parameters, R = P.radiusTop; if (!((R > 10.15 && R < 10.26) || (R > 9.3 && R < 9.5)) || !P.openEnded || P.height > 40 || /Glass|Roof|Lid|Plate|Floor/.test(o.name) || (o.material && o.material.transparent)) return;
      var t = wt.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; var arc = Math.abs(P.thetaLength) * R; t.repeat.set(Math.max(1, Math.round(arc / 3.2)), P.height > 2.6 ? 1 : Math.max(0.35, P.height / 3.36)); t.offset.y = P.height > 2.6 ? 0 : 1 - t.repeat.y;
      var m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, color: 0x5a5a5a, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide }); m.userData.v8Skip = true; o.material = m; o.userData.v8Skip = true; }); })();
    // dark arch ribs (instanced tubes, mirrored for the second side)
    var rib = new THREE.MeshStandardMaterial({ color: 0x0e1217, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }); rib.userData.v8Skip = true;
    var ZS = []; for (var z = -16; z <= 17; z += 3.8) ZS.push(z);
    [0, LOW].forEach(function (y0) { var top = y0 + (y0 === 0 ? HUp : HLw), cross = (y0 === 0 ? 3.5 : 2.3);
      var curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-4.55, top - 2.4, 0), new THREE.Vector3(-4.5, top - 0.8, 0), new THREE.Vector3(-4.0, top - 0.22, 0), new THREE.Vector3(-(cross + (4.0 - cross) * 0.45), top - 0.14, 0), new THREE.Vector3(-cross, top - 0.14, 0)]);
      var tg = new THREE.TubeGeometry(curve, 14, 0.15, 8, false), im = new THREE.InstancedMesh(tg, rib, ZS.length * 2), m4 = new THREE.Matrix4(), k = 0;
      ZS.forEach(function (zz) { [-1, 1].forEach(function (sx) { m4.makeScale(sx, 1, 1); m4.setPosition(0, 0, zz); im.setMatrixAt(k++, m4); }); }); im.userData.v8Skip = true; /* ribs removed Dec 1 */
      // orange vertical stripes at each rib + white fluorescent tubes + side floor grates
      var ob = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 2.5, 0.26), M.orange, ZS.length * 2); k = 0; ZS.forEach(function (zz) { [-1, 1].forEach(function (sx) { m4.makeTranslation(sx * 4.585, y0 + 1.6, zz); ob.setMatrixAt(k++, m4); }); }); ob.visible = false;
      var tubeM = new THREE.MeshBasicMaterial({ color: 0xf6fbff, fog: false }); tubeM.userData.v8Skip = true;
      [-1, 1].forEach(function (sx) { var tb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 33), tubeM); tb.position.set(sx * 3.75, top - 0.3, 0.8); tb.userData.v8Skip = true; /* tubes removed */
        var gt = hv9Grate(), gm = new THREE.MeshStandardMaterial({ map: gt, roughness: 0.6, metalness: 0.4 }); gm.userData.v8Skip = true; var gr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 33), gm); gr.rotation.x = -Math.PI / 2; gr.rotation.z = 0; gr.position.set(sx * 4.3, y0 + 0.016, 0.8); gr.userData.v8Skip = true; gr.userData.noCollide = true; /* grates removed */ });
      // rounded-octagon framed windows onto space, both walls, clear of the doors (z -14, 9)
      function oct(w, h, c) { var s = new THREE.Shape(); s.moveTo(-w / 2 + c, -h / 2); s.lineTo(w / 2 - c, -h / 2); s.lineTo(w / 2, -h / 2 + c); s.lineTo(w / 2, h / 2 - c); s.lineTo(w / 2 - c, h / 2); s.lineTo(-w / 2 + c, h / 2); s.lineTo(-w / 2, h / 2 - c); s.lineTo(-w / 2, -h / 2 + c); s.closePath(); return s; }
      function roomGlass(sx, yy) { var id = yy === 0 ? (sx < 0 ? 'holodeck' : 'lounge') : (sx < 0 ? 'xeno' : 'mess'); var cv = document.createElement('canvas'); cv.width = 512; cv.height = 280; var cx = cv.getContext('2d'); cx.fillStyle = '#060f31'; cx.fillRect(0, 0, 512, 280); var tx = new THREE.CanvasTexture(cv); var im = new Image(); im.onload = function () { var W = im.width, H = im.height; cx.drawImage(im, W * 0.32, H * 0.3, W * 0.36, H * 0.36 * 0.98, 0, 0, 512, 280); cx.fillStyle = 'rgba(180,215,235,0.10)'; cx.fillRect(0, 0, 512, 280); tx.needsUpdate = true; }; im.src = 'images/portals/room-' + id + '.jpg'; if (THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding; var gm = new THREE.MeshBasicMaterial({ map: tx, fog: false, toneMapped: false }); gm.userData.v8Skip = true; return gm; }
      var fs = oct(2.5, 1.5, 0.38); fs.holes.push(new THREE.Path(oct(2.05, 1.1, 0.28).getPoints())); var fg = new THREE.ExtrudeGeometry(fs, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 });
      var glassM = new THREE.MeshBasicMaterial({ map: hv9Space(), fog: false, toneMapped: false }); glassM.userData.v8Skip = true;
      var ringS = oct(2.36, 1.36, 0.34), ringH = new THREE.Path(oct(2.22, 1.22, 0.31).getPoints()); ringS.holes.push(ringH);
      var ringG = new THREE.ExtrudeGeometry(ringS, { depth: 0.02, bevelEnabled: false }), glow9 = new THREE.MeshBasicMaterial({ color: 0x838e9d, fog: false, toneMapped: false }); glow9.userData.v8Skip = true;
      [].forEach(function (wq) {   /* Dec 1 (user): all hall windows removed */ var zz = wq[0], ws = wq[1]; [-1, 1].forEach(function (sx) { var ry = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        var fm = new THREE.Mesh(fg, cream); fm.position.set(sx * 4.5, y0 + 1.75, zz); fm.rotation.y = ry; fm.scale.set(ws, ws, 1); fm.userData.v8Skip = true; root.add(fm);
        var gl = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.15), roomGlass(sx, y0)); gl.position.set(sx * 4.575, y0 + 1.75, zz); gl.rotation.y = ry; gl.scale.set(ws, ws, 1); gl.userData.v8Skip = true; root.add(gl);
        var rg = new THREE.Mesh(ringG, glow9); rg.position.set(sx * (4.5 - 0.145 * ws), y0 + 1.75, zz); rg.rotation.y = ry; rg.scale.set(ws, ws, 1); rg.userData.v8Skip = true; rg.visible = false;
        var ol = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.0 * ws), rib); ol.position.set(sx * 4.56, y0 + 0.98, zz); ol.userData.v8Skip = true; root.add(ol); }); });
      /* chunky wall pillars at every rib (white pods with an orange light stripe + dark foot and cap) */
      var phh = (top - 2.4 - y0), orM = new THREE.MeshStandardMaterial({ color: 0x2e3237, roughness: 0.55, metalness: 0.4 }), pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, phh, 0.3), orM, ZS.length * 2), pft = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.2, 0.36), rib, ZS.length * 2), pst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, phh - 0.4, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff1de, fog: false, toneMapped: false }), ZS.length * 2), pm = new THREE.Matrix4(), pk = 0;
      ZS.forEach(function (zz) { if (Math.abs(zz + 14) < 1.5 || Math.abs(zz - 9) < 1.5) { pm.makeScale(0, 0, 0); for (var dq = 0; dq < 2; dq++) { pil.setMatrixAt(pk, pm); pft.setMatrixAt(pk, pm); pst.setMatrixAt(pk++, pm); } return; } [-1, 1].forEach(function (sx) { pm.makeTranslation(sx * 4.54, y0 + phh / 2, zz); pil.setMatrixAt(pk, pm); pm.makeTranslation(sx * 4.54, y0 + 0.1, zz); pft.setMatrixAt(pk, pm); pm.makeTranslation(sx * 4.485, y0 + phh / 2, zz); pst.setMatrixAt(pk++, pm); }); });
      /* pilasters removed Dec 1 */
      /* orange-outlined octagon light panels in the ceiling, one per bay per side */
      var oo = oct(1.9, 3.0, 0.55), oh = new THREE.Path(oct(1.76, 2.86, 0.5).getPoints()); oo.holes.push(oh);
      var og = new THREE.ExtrudeGeometry(oo, { depth: 0.02, bevelEnabled: false }), ig = new THREE.ShapeGeometry(oct(1.76, 2.86, 0.5)), wh9 = new THREE.MeshBasicMaterial({ color: 0x3a4652, fog: false, toneMapped: false, side: THREE.DoubleSide }); wh9.userData.v8Skip = true;
      var yo = y0 === 0 ? top - 0.045 : -0.292;
      if (false) ZS.forEach(function (zz) { [-1, 1].forEach(function (sx) { var a = new THREE.Mesh(og, glow9), b = new THREE.Mesh(ig, wh9); [a, b].forEach(function (m, mi) { m.rotation.x = Math.PI / 2; m.position.set(sx * 3.3, yo + (mi ? 0.002 : 0), zz + 1.9); m.userData.v8Skip = true; m.userData.noCollide = true; root.add(m); }); }); });
    });
    // detail pass: cross beams, wall conduits + clamps, vent grilles, status lights, floor cable runs, orange guard rail
    var dk = new THREE.MeshStandardMaterial({ color: 0x202326, metalness: 0.6, roughness: 0.45 }); dk.userData.v8Skip = true;
    var gl9 = new THREE.MeshBasicMaterial({ color: 0x8fe6ff, fog: false }); gl9.userData.v8Skip = true, vm = new THREE.MeshStandardMaterial({ map: hv9Grate(), roughness: 0.6, metalness: 0.4 }); vm.userData.v8Skip = true;
    /* conduits, clamps, vents, status lights, cable runs, orange rail: all removed Dec 1 (user: random bars) */
    // lower hall ceiling = the upper deck's underside: cream vented panels (same ceiling as above) instead of the grey V8 tiles
    (function () { // Dec 1 (user: "some techno pillars along the wall"): slim gunmetal pillars with a glowing pale-blue core strip + node lights, at the rib stations clear of doors/screens
      var zs = []; for (var rz = -16; rz <= 17; rz += 3.8) { if (Math.abs(rz + 14) < 1.9 || Math.abs(rz - 9) < 1.9 || rz < -9 && rz > -12.5 && 0) continue; zs.push(rz); }
      var decks = [[0, HUp], [-5.95, -0.30]], inst = [];
      zs.forEach(function (z) { decks.forEach(function (dk) { [-1, 1].forEach(function (sd) { inst.push([sd, dk[0], dk[1], z]); }); }); });
      var box = new THREE.BoxGeometry(1, 1, 1);
      var bm = new THREE.MeshStandardMaterial({ color: 0x1e252b, roughness: 0.4, metalness: 0.75, envMapIntensity: 0.2 }); bm.userData.v8Skip = true;
      var sm = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, fog: false }), nm = new THREE.MeshBasicMaterial({ color: 0xd8f6ff, fog: false });
      var nodes = 0; inst.forEach(function (q) { nodes += Math.max(0, Math.floor((q[2] - q[1] - 1.6) / 0.7) + 1); });
      var body = new THREE.InstancedMesh(box, bm, inst.length * 3), strip = new THREE.InstancedMesh(box, sm, inst.length), node = new THREE.InstancedMesh(box, nm, nodes);
      var d = new THREE.Object3D(), bi = 0, si = 0, ni = 0;
      function put(im, i, x, y, z, w, h, l) { d.position.set(x, y, z); d.scale.set(w, h, l); d.rotation.set(0, 0, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
      inst.forEach(function (q) { var sd = q[0], y0 = q[1], y1 = q[2], z = q[3], hh = y1 - y0;
        put(body, bi++, sd * 4.40, y0 + hh / 2, z, 0.2, hh - 0.1, 0.5);                       /* main column */
        put(body, bi++, sd * 4.36, y0 + 0.2, z, 0.3, 0.4, 0.66);                              /* foot block */
        put(body, bi++, sd * 4.36, y1 - 0.25, z, 0.3, 0.4, 0.66);                             /* head block */
        put(strip, si++, sd * 4.295, y0 + hh / 2, z, 0.03, hh - 1.5, 0.07);                   /* glowing core */
        for (var yy = y0 + 0.8, k = 0; yy < y1 - 0.8; yy += 0.7, k++) put(node, ni++, sd * 4.29, yy, z, 0.035, 0.12, 0.2);
      });
      node.count = ni;
      [body, strip, node].forEach(function (m) { m.name = 'TechnoPillars'; m.userData.v8Skip = true; m.userData.wfBody = m === body; m.userData.noCollide = m !== body; m.frustumCulled = false; root.add(m); });
      /* Dec 8 (user model "SS Wayfarer Wall Pillar"): swap the box pillars for models/atrium/wall-pillar.glb once it loads (boxes stay as the fallback).
         The 3.2 m model is stretched in its plain mid-section only (mounts, vent and node details keep their size), merged into 2 draw calls per deck
         (one vertex-coloured metal mesh, one glowing cyan mesh), instanced at the same stations, face turned into the hall. */
      try { new THREE.GLTFLoader().load('models/atrium/wall-pillar.glb?v=1', function (gl) {
        var parts = [], cy = { p: [], i: 0 }; gl.scene.updateMatrixWorld(true);
        gl.scene.traverse(function (o) { if (!o.isMesh) return; var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), mt = [].concat(o.material)[0], c = mt.color || new THREE.Color(0x444444);
          parts.push({ pos: Array.from(g.attributes.position.array), glow: !!(mt.emissive && mt.emissive.getHex() > 0), col: [c.r, c.g, c.b], rm: [mt.roughness, mt.metalness] }); g.dispose(); });
        function build(dl) {   // dl = extra height over the 3.2 m model
          function f(y) { return y <= 1.2 ? y : y >= 2.0 ? y + dl : 1.2 + (y - 1.2) * (1 + dl / 0.8); }
          var P = [], N = [], C = [], G = [];
          parts.forEach(function (pt) { var a = pt.pos; for (var i = 0; i < a.length; i += 3) { var y = f(a[i + 1]); if (pt.glow) G.push(a[i], y, a[i + 2]); else { P.push(a[i], y, a[i + 2]); C.push(pt.col[0], pt.col[1], pt.col[2]); } } });
          function geo(pos, col) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
          return { solid: geo(P, C), glow: geo(G) };
        }
        var mS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.7, envMapIntensity: 0.25 }); mS.userData.v8Skip = true;
        var mG = new THREE.MeshBasicMaterial({ color: 0x6fdcff, fog: false }); mG.userData.v8Skip = true;
        var made = [], d2 = new THREE.Object3D();
        decks.forEach(function (dk) {
          var list = inst.filter(function (q) { return q[1] === dk[0]; }), gg = build((dk[1] - dk[0]) - 3.2);
          var bs = new THREE.InstancedMesh(gg.solid, mS, list.length), bg = new THREE.InstancedMesh(gg.glow, mG, list.length);
          list.forEach(function (q, k) { d2.position.set(q[0] * 4.46, q[1], q[3]); d2.rotation.set(0, q[0] < 0 ? Math.PI / 2 : -Math.PI / 2, 0); d2.scale.set(1, 1, 1); d2.updateMatrix(); bs.setMatrixAt(k, d2.matrix); bg.setMatrixAt(k, d2.matrix); });
          [bs, bg].forEach(function (m) { m.name = 'TechnoPillars'; m.userData.v8Skip = true; m.userData.wfBody = m === bs; m.userData.noCollide = m !== bs; m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; made.push(m); });
        });
        [body, strip, node].forEach(function (m) { root.remove(m); m.dispose && m.dispose(); });
        made.forEach(function (m) { root.add(m); });
      }, undefined, function () {}); } catch (e) {}
    })();
    (function () { // Dec 1 (user): giant 3D emblems over the two end doors — the Halcyon BRAIN over THE LIBRARY, the SHIP over the COMMAND BRIDGE
      var ringM = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, fog: false, toneMapped: false }), plateM = new THREE.MeshStandardMaterial({ color: 0x14191e, roughness: 0.45, metalness: 0.7 });
      plateM.userData.v8Skip = true; ringM.userData.v8Skip = true;
      var hc = document.createElement('canvas'); hc.width = hc.height = 128; var hg = hc.getContext('2d'), hr = hg.createRadialGradient(64, 64, 6, 64, 64, 64); hr.addColorStop(0, 'rgba(255,255,255,.9)'); hr.addColorStop(.4, 'rgba(255,255,255,.25)'); hr.addColorStop(1, 'rgba(255,255,255,0)'); hg.fillStyle = hr; hg.fillRect(0, 0, 128, 128);
      var haloT = new THREE.CanvasTexture(hc);
      function frame(z, yaw, tint) { var g = new THREE.Group(); g.position.set(0, 4.0, z); g.rotation.y = yaw; g.name = 'DoorEmblem'; g.userData.v8Skip = true; g.userData.noCollide = true;
        var plate = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.08, 40), plateM); plate.rotation.x = Math.PI / 2; plate.position.z = 0.02;
        var ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.03, 8, 64), ringM), ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.012, 6, 64), ringM); ring.position.z = ring2.position.z = 0.07;
        var halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: haloT, color: tint, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.z = 0.0; halo.userData.v8Skip = true;
        [plate, ring, ring2].forEach(function (m) { m.userData.v8Skip = true; g.add(m); }); g.add(halo); root.add(g); return g; }
      // ── 3D brain: two folded hemispheres (hydrogel green + cyan wire), a ring of light orbiting it
      function brain() {
        var grp = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: 0x6fc79a, emissive: 0x1f6a4c, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.1 }), wm = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, wireframe: true, transparent: true, opacity: 0.16, fog: false, depthWrite: false });
        gm.userData.v8Skip = true; wm.userData.v8Skip = true;
        [-1, 1].forEach(function (sd) { var geo = new THREE.SphereGeometry(0.5, 56, 40), p = geo.attributes.position, v = new THREE.Vector3();
          for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var n = v.clone().normalize(); var f = Math.sin(n.x * 9 + n.y * 4) * Math.sin(n.z * 8 + n.x * 3) + Math.sin(n.y * 11 + n.z * 5) * .6; var r = 0.5 + 0.03 * f; v.copy(n).multiplyScalar(r); v.x *= 0.78; v.y *= 0.82; v.z *= 1.12; if (v.x * sd < 0.02) v.x = sd * 0.02; p.setXYZ(i, v.x + sd * 0.32, v.y, v.z); }
          geo.computeVertexNormals(); var m = new THREE.Mesh(geo, gm), w = new THREE.Mesh(geo, wm); w.scale.setScalar(1.015); m.userData.v8Skip = w.userData.v8Skip = true; grp.add(m); grp.add(w); });
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 14), gm); stem.position.set(0, -0.5, -0.2); stem.rotation.x = 0.3; stem.userData.v8Skip = true; grp.add(stem);
        var orb = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.012, 6, 80), ringM); orb.rotation.x = Math.PI / 2.4; orb.userData.v8Skip = true; grp.add(orb); grp.userData.orb = orb; return grp; }
      var items = [];
      var gB = frame(25.4, Math.PI, 0x3fe0c8);
      /* Dec 1 (user: emblem brain was two blobs): use the Library's real detailed brain-mesh (brain.js), loaded on demand, mounted on the plate */
      (function () { var sc = AFRAME.scenes[0] || document.querySelector('a-scene');
        function mount() { if (!AFRAME.components['brain-mesh'] || !sc) return; var e = document.createElement('a-entity'); e.setAttribute('position', '0 4.05 24.95'); e.setAttribute('rotation', '0 180 0'); e.setAttribute('scale', '0.15 0.15 0.15'); e.setAttribute('brain-mesh', 'detail: low; motes: 0; filaments: 8'); sc.appendChild(e); window.__emblemBrain = e; var n = 0, iv = setInterval(function () { var g = e.getObject3D && e.getObject3D('brain'); n++; if (g) { g.children.forEach(function (c, k) { if (k >= 3) c.visible = false; });
          g.traverse(function (o) { if (o.isPoints || o.isLine || o.isLight || o.isSprite) o.visible = false; if (o.isMesh && o.parent === g && g.children.indexOf(o) < 3 && o.material && o.material.color) { o.material.color.set(0x5fe08e); if (o.material.emissive) { o.material.emissive.set(0x0f5a30); o.material.emissiveIntensity = 0.5; } o.material.needsUpdate = true; } });
          if (n > 40) clearInterval(iv); } else if (n > 80) clearInterval(iv); }, 150); }
        if (AFRAME.components['brain-mesh']) mount(); else { var b = document.createElement('script'); b.src = 'brain.js?v=20261201b3'; b.onload = mount; document.head.appendChild(b); } })();
      var gS = frame(-23.6, 0, 0x4aa8ff);
      new THREE.GLTFLoader().load('models/ship/wayfarer_mobile.glb?v=1', function (gl) { var sh = gl.scene, bb = new THREE.Box3().setFromObject(sh), sz = new THREE.Vector3(); bb.getSize(sz); var k = 1.9 / Math.max(sz.x, sz.y, sz.z), c = bb.getCenter(new THREE.Vector3());
        /* mounted on the wall: fixed top-down plan view, nose to the right, own full-colour hull (no spin, no tilt) */
        var pivot = new THREE.Group(); sh.position.set(-c.x, -c.y, -c.z); pivot.add(sh); pivot.rotation.x = Math.PI / 2; pivot.rotation.order = 'ZXY'; pivot.rotation.z = -Math.PI / 2; pivot.scale.setScalar(k); pivot.position.z = 0.14;
        sh.traverse(function (o) { if (o.isMesh) { o.userData.v8Skip = true; o.userData.noCollide = true; } });
        gS.add(pivot);
        function skin() { try { if (window.WAYFARER_SHIPSKIN) WAYFARER_SHIPSKIN(sh); } catch (e) {} }
        if (window.WAYFARER_SHIPSKIN) skin(); else { var sc = document.createElement('script'); sc.src = 'shipskin.js?v=20261203st1'; sc.onload = skin; document.head.appendChild(sc); } }, undefined, function () {});
      (function tick() { requestAnimationFrame(tick); if (document.hidden) return; var t = performance.now() * 0.001;
        items.forEach(function (it) { if (it[0] === 'brain') { it[1].rotation.y = Math.sin(t * 0.5) * 0.7; it[1].rotation.x = Math.sin(t * 0.37) * 0.12; var s = 0.92 * (1 + 0.025 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 6)); it[1].scale.setScalar(s); it[1].userData.orb.rotation.z = t * 0.6; } }); })();
    })();
    (function () { // Dec 1 (user liked the soft blue wall glow): deliberate additive glow bands along the wall base and under the ceiling, both decks, broken at the side doors
      var cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; var g = cv.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128);
      var tx = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace && 'colorSpace' in tx) tx.colorSpace = THREE.SRGBColorSpace;
      var mat = new THREE.MeshBasicMaterial({ map: tx, color: 0x3fa9d8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      var segs = [[-21.9, -15.9], [-12.1, 7.1], [10.9, 16.6]];
      [[0, HUp], [-5.95, -0.30]].forEach(function (dk) { var y0 = dk[0], y1 = dk[1];
        [-1, 1].forEach(function (s) { segs.forEach(function (sg) { var len = sg[1] - sg[0], zm = (sg[0] + sg[1]) / 2;
          var base = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.7), mat); base.position.set(s * 4.46, y0 + 0.85, zm); base.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          var top = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.5), mat); top.position.set(s * 4.46, y1 - 0.75, zm); top.rotation.y = base.rotation.y; top.scale.y = -1;
          [base, top].forEach(function (m) { m.name = 'WallGlow'; m.userData.v8Skip = true; m.userData.noCollide = true; m.renderOrder = 3; root.add(m); }); }); }); });
    })();
    (function () { // recessed downlights: dark trim ring + glowing lens, both decks
      var pts = []; for (var zz = -14.1; zz <= 15.5; zz += 3.8) { [-3.95, 3.95].forEach(function (xx) { pts.push([xx, HUp - 0.05, zz]); }); }
      for (var z2 = -14.1; z2 <= 15.5; z2 += 3.8) { [-3.3, 3.3].forEach(function (x2) { pts.push([x2, -0.30, z2]); }); }
      var ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.15, 0.24, 20), new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide }), pts.length);
      var lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 20), new THREE.MeshBasicMaterial({ color: 0xcfe9f5, side: THREE.DoubleSide }), pts.length);
      var halo = new THREE.InstancedMesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x4fb4d8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), pts.length);
      var d = new THREE.Object3D(); d.rotation.x = Math.PI / 2;
      pts.forEach(function (p, k) { d.position.set(p[0], p[1], p[2]); d.updateMatrix(); ring.setMatrixAt(k, d.matrix); lens.setMatrixAt(k, d.matrix); d.position.y -= 0.01; d.updateMatrix(); halo.setMatrixAt(k, d.matrix); });
      [ring, lens, halo].forEach(function (m, k) { m.name = 'RecessedLights'; m.userData.v8Skip = true; m.userData.noCollide = true; m.frustumCulled = false; if (k === 2) m.renderOrder = 2; root.add(m); });
    })();
    (function () { var cm = (function () { var t = hv9Ceil(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, color: 0x5a5a5a, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }); })(); cm.userData.v8Skip = true;
      [[-4.55, -2.05, -17.2, 26], [2.05, 4.55, -17.2, 26], [-4.55, 4.55, -24, -18.05], [-4.55, 4.55, 17.55, 26]].forEach(function (r) { var m = new THREE.Mesh(new THREE.PlaneGeometry(r[1] - r[0], r[3] - r[2]), cm); m.rotation.x = Math.PI / 2; m.position.set((r[0] + r[1]) / 2, -0.285, (r[2] + r[3]) / 2); m.name = 'LowerHallCeiling'; m.userData.v8Skip = true; m.userData.noCollide = true; root.add(m); }); })();
    // dark hex-inlay floor: planar UVs on every kit floor mesh, skipped by the V8 pass
    var ft = hv9Floor(), fm2 = new THREE.MeshStandardMaterial({ map: ft, color: 0x707070, roughness: 0.5, metalness: 0.3, envMapIntensity: 0.15 }); ft.anisotropy = 8; fm2.userData.v8Skip = true;
    var floorPass = function () { (root.parent || root).traverse(function (o) { if (!o.isMesh || o.isInstancedMesh || o.userData.v8Skip && o.material !== fm2) { if (!(o.isMesh && !o.isInstancedMesh && o.material === M.floor)) return; } var bb9 = new THREE.Box3().setFromObject(o), sz9 = new THREE.Vector3(); bb9.getSize(sz9); var up = Math.abs(bb9.max.y) < 0.4 || Math.abs(bb9.max.y - LOW) < 0.4; if (!(o.material === M.floor || (sz9.x > 3 && sz9.z > 10 && sz9.y < 0.5 && up && !/Garden|Shaft|Tunnel|Roof|Lid/.test(o.name)))) return; var g = o.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (var i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.material = fm2; o.userData.v8Skip = true; o.userData.blk = true; }); }; (function () { var O = root.userData.openPoly; if (!O || O.length < 8) return; var g = new THREE.Group(); g.name = 'HallRail';
      /* Dec 1 v2 (user: "railing is still fucked up, needs redesigning"): built from the REAL opening outline (not the kit guard points), as boxes per
         segment: navy plinth with a cyan base line, one continuous glass screen, white flat handrail with an LED under it, slim navy posts. */
      var cx0 = 0, cz0 = 0.25, n = O.length, pts = O.map(function (q) { var dx = q[0] - cx0, dz = q[1] - cz0; var l = Math.hypot(dx, dz) || 1; return [q[0], q[1]]; });
      var nav = new THREE.MeshStandardMaterial({ color: 0x1f2125, metalness: 0.6, roughness: 0.4 }), wht = new THREE.MeshStandardMaterial({ color: 0x2a3138, metalness: 0.7, roughness: 0.35, emissive: 0x1a2530, emissiveIntensity: 0.3 }),
          gls = new THREE.MeshStandardMaterial({ color: 0x1c2630, metalness: 0.05, roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
          led = new THREE.MeshBasicMaterial({ color: 0x4fa8c4, fog: false, toneMapped: false });
      [nav, wht, gls, led].forEach(function (m) { m.userData.v8Skip = true; });
      function seg(box, mat, y, name, skipEvery) { var im = new THREE.InstancedMesh(box, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(); 
        for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz)); sc.set(1, 1, (l + 0.012)); ps.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); }
        im.name = name; im.userData.v8Skip = true; im.userData.noCollide = true; im.frustumCulled = false; g.add(im); return im; }
      var unit = function (w, h) { return new THREE.BoxGeometry(w, h, 1); };
      seg(unit(0.16, 0.14), nav, 0.07, 'RailPlinth');
      seg(unit(0.17, 0.012), led, 0.145, 'RailBaseLine');
      seg(unit(0.03, 0.5), gls, 0.5, 'RailGlass');
      seg(unit(0.09, 0.045), wht, 1.04, 'RailHandrail');
      seg(unit(0.03, 0.02), led, 0.99, 'RailLED');
      var capM = new THREE.MeshBasicMaterial({ color: 0xcdf3ff, fog: false, toneMapped: false }); capM.userData.v8Skip = true;
      seg(unit(0.1, 0.05), nav, 0.3, 'RailLowRail');                       /* lower guide rail */
      seg(unit(0.1, 0.05), nav, 0.7, 'RailMidRail');                       /* mid rail */
      g.children.forEach(function (c) { if (c.name === 'RailMidRail') c.userData.wfBody = true; });
      seg(unit(0.012, 0.012), led, 0.7 + 0.03, 'RailMidLED');
      /* Dec 1 v3 (user: fewer, more elaborate posts that actually reach the handrail; no glass band on top): one DESIGNED post every ~3.2 m along the outline
         (instanced parts, each in the post's own frame): foot block, tapered column up THROUGH the handrail, twin side fins, rail collars at the low/mid/top rails,
         glowing core strip, lamp cap. Balusters now run from the lower rail to the underside of the handrail. */
      var posts = [], acc = 0, STEP = 3.2;
      for (var i = 0; i < n; i++) { var a1 = pts[i], b1 = pts[(i + 1) % n], dx1 = b1[0] - a1[0], dz1 = b1[1] - a1[1], l1 = Math.hypot(dx1, dz1), yaw1 = Math.atan2(dx1, dz1);
        if (i === 0) posts.push([a1[0], a1[1], yaw1]);
        while (acc + STEP <= l1 + 1e-6) { acc += STEP; posts.push([a1[0] + dx1 / l1 * acc, a1[1] + dz1 / l1 * acc, yaw1]); }
        acc -= l1; if (acc < 0.4 && i > 0) { /* corner too close to the last post: keep */ } }
      var P = [   /* [geometry, material, local x, y, z] (local z runs along the rail) */
        [new THREE.BoxGeometry(0.3, 0.2, 0.42), nav, 0, 0.1, 0],
        [new THREE.BoxGeometry(0.17, 0.2, 0.17), nav, 0, 0.3, 0],
        [new THREE.BoxGeometry(0.11, 0.82, 0.11), nav, 0, 0.62, 0],                 /* column: top 1.03, runs into the 1.04 handrail */
        [new THREE.BoxGeometry(0.035, 0.7, 0.3), wht, 0.075, 0.55, 0],              /* fins */
        [new THREE.BoxGeometry(0.035, 0.7, 0.3), wht, -0.075, 0.55, 0],
        [new THREE.BoxGeometry(0.19, 0.1, 0.24), wht, 0, 1.04, 0],                  /* top collar clamping the handrail */
        [new THREE.BoxGeometry(0.15, 0.07, 0.2), wht, 0, 0.7, 0],                   /* mid-rail collar */
        [new THREE.BoxGeometry(0.15, 0.07, 0.2), wht, 0, 0.3, 0],                   /* low-rail collar */
        [new THREE.BoxGeometry(0.018, 0.62, 0.018), led, 0.062, 0.58, 0],           /* glowing core strips, both faces */
        [new THREE.BoxGeometry(0.018, 0.62, 0.018), led, -0.062, 0.58, 0],
        [new THREE.BoxGeometry(0.13, 0.05, 0.13), capM, 0, 1.12, 0],                /* lamp cap */
        [new THREE.BoxGeometry(0.06, 0.06, 0.06), capM, 0, 1.17, 0]];
      var pd = new THREE.Object3D(), ld = new THREE.Object3D();
      P.forEach(function (pp) { var im = new THREE.InstancedMesh(pp[0], pp[1], posts.length);
        posts.forEach(function (q, k) { pd.position.set(q[0], 0, q[1]); pd.rotation.set(0, q[2], 0); pd.updateMatrix(); ld.position.set(pp[2], pp[3], pp[4]); ld.rotation.set(0, 0, 0); ld.updateMatrix(); im.setMatrixAt(k, pd.matrix.clone().multiply(ld.matrix)); });
        im.name = 'RailPost'; im.userData.v8Skip = true; im.userData.wfBody = true; im.frustumCulled = false; g.add(im); });
      var bal = new THREE.BoxGeometry(0.022, 0.72, 0.022), nb = 0, BS = 0.42;
      for (var i = 0; i < n; i++) { var a2 = pts[i], b2 = pts[(i + 1) % n]; nb += Math.max(1, Math.round(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / BS)) - 1; }
      var balI = new THREE.InstancedMesh(bal, nav, Math.max(nb, 1)), bm4 = new THREE.Matrix4(), bi2 = 0;
      for (var i = 0; i < n; i++) { var a3 = pts[i], b3 = pts[(i + 1) % n], c3 = Math.max(1, Math.round(Math.hypot(b3[0] - a3[0], b3[1] - a3[1]) / BS)); for (var k = 1; k < c3; k++) { var tt = k / c3; bm4.makeTranslation(a3[0] + (b3[0] - a3[0]) * tt, 0.66, a3[1] + (b3[1] - a3[1]) * tt); balI.setMatrixAt(bi2++, bm4); } }
      balI.count = bi2; balI.name = 'RailBalusters'; balI.userData.v8Skip = true; balI.userData.noCollide = true; balI.frustumCulled = false; g.add(balI);
      root.add(g); })();
    floorPass(); (function () { var n9 = 0, iv9 = setInterval(function () { floorPass(); if (++n9 > 16) clearInterval(iv9); }, 1500); })();
  }

  // ── ROOM DRESSING (Dec 4, step 10): the atrium's pillars, wall glow, recessed lights and live screens for the other rooms.
  // d (baked by tools/bake-room-dress.py into room-dress.js): { p: [[x,z,yaw,h]], s: [[x,y,z,yaw]], g: [[x0,z0,x1,z1,top]], l: [[x,y,z]] }
  // yaw turns local +z away from the wall. About 9 draw calls per room.
  function dressRoom(root, d) {
    var g = new THREE.Group(); g.name = 'RoomDress'; g.userData.v8Skip = true; root.add(g);
    var o = new THREE.Object3D(), box = new THREE.BoxGeometry(1, 1, 1);
    function done(m, solid) { m.userData.v8Skip = true; m.userData.wfNoBatch = true; if (solid) m.userData.wfBody = true; else m.userData.noCollide = true; m.frustumCulled = false; g.add(m); return m; }
    // a box in wall space: (u along the wall, y, w out from the wall)
    function put(im, i, q, u, y, w, sx, sy, sz) { var c = Math.cos(q[2]), s = Math.sin(q[2]); o.position.set(q[0] + c * u + s * w, y, q[1] - s * u + c * w); o.rotation.set(0, q[2], 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    var P = d.p || [];
    if (P.length) {
      var bm = new THREE.MeshStandardMaterial({ color: 0x1e252b, roughness: 0.4, metalness: 0.75, envMapIntensity: 0.2 });
      var nodes = 0; P.forEach(function (q) { nodes += Math.max(0, Math.ceil((q[3] - 1.6) / 0.7)); });
      var body = new THREE.InstancedMesh(box, bm, P.length * 3), strip = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0x7fe3ff, fog: false }), P.length), node = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0xd8f6ff, fog: false }), Math.max(1, nodes)), bi = 0, ni = 0;
      P.forEach(function (q, k) { var h = q[3];
        put(body, bi++, q, 0, h / 2, 0.07, 0.42, h - 0.1, 0.14); put(body, bi++, q, 0, 0.18, 0.1, 0.54, 0.36, 0.2); put(body, bi++, q, 0, h - 0.2, 0.1, 0.54, 0.34, 0.2);
        put(strip, k, q, 0, h / 2, 0.145, 0.06, Math.max(0.2, h - 1.3), 0.012);
        for (var y = 0.8; y < h - 0.8; y += 0.7) put(node, ni++, q, 0, y, 0.15, 0.17, 0.1, 0.012);
      });
      node.count = ni; done(body, true).name = 'DressPillars'; done(strip); done(node);
    }
    var S = d.s || [];
    if (S.length) {
      var pt = screenPainter(), KINDS = [0, 6, 2, 10, 4, 9, 1, 5], atlas = document.createElement('canvas'), cell = [], n = 4;
      atlas.width = pt.W * 2; atlas.height = pt.H * 2; var ax = atlas.getContext('2d');
      var kind0 = (location.pathname.length * 3) % KINDS.length;
      for (var c = 0; c < n; c++) { var cv = document.createElement('canvas'); cv.width = pt.W; cv.height = pt.H; cv._t = {}; cell.push([cv, KINDS[(kind0 + c) % KINDS.length]]); }
      var tx = new THREE.CanvasTexture(atlas); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
      var paint = function (c, t) { pt.draw(cell[c][0], cell[c][1], t); ax.drawImage(cell[c][0], (c % 2) * pt.W, (c >> 1) * pt.H); tx.needsUpdate = true; };
      for (c = 0; c < n; c++) paint(c, 1000 + c * 700);
      var pos = [], uv = [], ix = [], W = 1.6, H = W * pt.H / pt.W;
      S.forEach(function (q, k) { var cs = Math.cos(q[3]), sn = Math.sin(q[3]), cx = (k % n) % 2 / 2, cy = 0.5 - ((k % n) >> 1) / 2, v = pos.length / 3;
        [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(function (r) { var u = r[0] * W / 2; pos.push(q[0] + cs * u + sn * 0.062, q[1] + r[1] * H / 2, q[2] - sn * u + cs * 0.062); uv.push(cx + r[2] / 2, cy + r[3] / 2); });
        ix.push(v, v + 1, v + 2, v, v + 2, v + 3); });
      var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
      done(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false }))).name = 'DressScreens';
      var bez = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0x151719, metalness: 0.5, roughness: 0.5 }), S.length), lip = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0x8fb8c8, fog: false }), S.length);
      S.forEach(function (q, k) { var w = [q[0], q[2], q[3]]; put(bez, k, w, 0, q[1], 0.03, W + 0.12, H + 0.12, 0.06); put(lip, k, w, 0, q[1] - H / 2 - 0.08, 0.04, W + 0.12, 0.025, 0.08); });
      done(bez); done(lip);
      var turn = 0; setInterval(function () { if (document.hidden) return; turn++; if (window.WF_SAVER && turn % 3) return; paint(turn % n, performance.now()); }, 160);
    }
    var G = d.g || [];
    if (G.length) {
      var gc = document.createElement('canvas'); gc.width = 8; gc.height = 128; var x = gc.getContext('2d'), gr = x.createLinearGradient(0, 128, 0, 0);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 8, 128);
      var gt = new THREE.CanvasTexture(gc); if (THREE.SRGBColorSpace) gt.colorSpace = THREE.SRGBColorSpace;
      var gp = [], gu = [], gi = [];
      var band = function (q, y0, y1) { var v = gp.length / 3; gp.push(q[0], y0, q[1], q[2], y0, q[3], q[2], y1, q[3], q[0], y1, q[1]); gu.push(0, 0, 1, 0, 1, 1, 0, 1); gi.push(v, v + 1, v + 2, v, v + 2, v + 3); };
      G.forEach(function (q) { band(q, 0.02, 1.25); if (q[4]) band(q, q[4], q[4] - 0.9); });
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2)); gg.setIndex(gi);
      var gm = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ map: gt, color: 0x3fa9d8, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); gm.renderOrder = 3; done(gm).name = 'DressGlow';
    }
    var Lt = d.l || [];
    if (Lt.length) {
      var ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.12, 0.19, 18), new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide }), Lt.length);
      var lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 18), new THREE.MeshBasicMaterial({ color: 0xcfe9f5, side: THREE.DoubleSide }), Lt.length);
      var halo = new THREE.InstancedMesh(new THREE.CircleGeometry(0.44, 18), new THREE.MeshBasicMaterial({ color: 0x4fb4d8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), Lt.length);
      o.scale.set(1, 1, 1); o.rotation.set(Math.PI / 2, 0, 0);
      Lt.forEach(function (p, k) { o.position.set(p[0], p[1] - 0.015, p[2]); o.updateMatrix(); ring.setMatrixAt(k, o.matrix); lens.setMatrixAt(k, o.matrix); o.position.y -= 0.01; o.updateMatrix(); halo.setMatrixAt(k, o.matrix); });
      done(ring).name = 'DressLights'; done(lens); done(halo).renderOrder = 2;
    }
    return g;
  }

  window.WF_KIT = { M: M, mats: function (env) { mats(env); return M; }, envMap: function (r) { return envMap(r); }, merge: function (root, walk, keep) { return merge(root, walk, keep); } };   /* kitroom.js */
  window.WF_CORE = { M: M, mats: mats, envMap: envMap, merge: merge, GD: GD, gardenHW: gardenHW, rr: rr,
    hv9: { canvas: hv9Canvas, noise: hv9Noise, rivet: hv9Rivet, bevel: hv9Bevel, wall: hv9Wall, ceil: hv9Ceil, floor: hv9Floor, grate: hv9Grate, space: hv9Space },
    hallStyle: buildHallStyle, wallScreens: wallScreens, dressRoom: dressRoom };
})();
