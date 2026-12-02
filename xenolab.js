// SS Wayfarer — XENOBIOLOGY LAB rework (Nov 29, user: giant Venus flytrap that watches you from the corner, many more plants, NO grey tiling, space windows,
// humid-fogged hall windows toward the atrium, hydroponics / pods / beeping lights / supplies / growth hormone — Martian-lab gear). xeno.html only.
// Re-skins the kit shell with a procedural green/teal lab shader (no tile seams), then adds benches, towers, pods, shelves, windows and the flytrap.
// All decoration is procedural three.js + instancing (phone cost). Furniture the kit already placed (specimen tanks, console) stays and keeps its room jobs.
(function () {
  if (document.body.getAttribute('data-room') !== 'xeno') return;
  var THREE = AFRAME.THREE, G = null, leds = null, led = [], trap = null, sceneEl = null, T0 = performance.now();
  function rnd(seed) { var s = seed || 1; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function M(c, o) { o = o || {}; return new THREE.MeshStandardMaterial({ color: c, roughness: o.r == null ? 0.55 : o.r, metalness: o.m == null ? 0.2 : o.m, emissive: o.e || 0x000000, emissiveIntensity: o.ei == null ? 1 : o.ei, side: o.side || THREE.FrontSide, transparent: !!o.t, opacity: o.o == null ? 1 : o.o }); }
  function add(parent, geo, mat, x, y, z, name) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (name) m.name = name; m.userData.v8Skip = true; parent.add(m); return m; }
  function canvas(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  // ───────── shell shader: green/teal humid lab, mossy deck, grow-light ceiling — world-space noise, no tile seams ─────────
  function labMat() {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, envMapIntensity: 0.1, side: THREE.DoubleSide });
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;\n' +
        'float xh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
        'float xn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(xh(i), xh(i + vec2(1, 0)), f.x), mix(xh(i + vec2(0, 1)), xh(i + vec2(1, 1)), f.x), f.y); }\n' +
        'float xf(vec2 p){ return .55 * xn(p) + .3 * xn(p * 2.1) + .15 * xn(p * 4.3); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '  vec3 xe = vec3(0.); float fl = step(.6, vWN.y), ce = step(.6, -vWN.y), wl = 1. - fl - ce; float al = vWP.x * .8 + vWP.z * 1.2, hh = vWP.y;\n' +
        '  vec3 cf = vec3(.05, .12, .08) + vec3(.04, .12, .05) * xf(vWP.xz * 1.7) + vec3(.03, .05, .02) * xf(vWP.xz * 6.);\n' +
        '  cf += vec3(.05, .35, .2) * smoothstep(.93, 1., xn(vWP.xz * 3.3)) * .6;\n' +
        '  vec3 cc = vec3(.07, .17, .14) + vec3(.03, .06, .05) * xf(vWP.xz * 1.1);\n' +
        '  float gs = smoothstep(.12, .0, abs(fract(vWP.z / 2.4 + .5) - .5)) * smoothstep(.9, .5, abs(fract(vWP.x / 3.1) - .5) * 2.); xe += ce * gs * vec3(1., .3, .8) * .9;\n' +
        '  vec3 cw = mix(vec3(.028, .04, .042), vec3(.06, .08, .08), xf(vec2(al * .6, hh * .9)));\n' +
        '  cw *= .92 + .08 * xn(vec2(al * 11., hh * 11.));\n' +
        '  float drip = step(.92, xh(vec2(floor(al * 7.), 3.))) * smoothstep(0., 1., xf(vec2(al * 7., hh * .8 - 4.))) * smoothstep(2.6, 1.0, hh) * .22; cw += drip * .15;\n' +
        '  cw = mix(vec3(.04, .12, .1), cw, smoothstep(.92, 1.02, hh));\n' +
        '  cw = mix(cw, vec3(.12, .3, .42), smoothstep(.04, .0, abs(hh - .97)));\n' +
        '  xe += wl * vec3(.15, 1., .7) * smoothstep(.03, .0, abs(hh - 2.62)) * .8;\n' +
        '  diffuseColor.rgb = fl * cf + ce * cc + wl * cw;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += xe;');
    };
    m.customProgramCacheKey = function () { return 'xenolab-shell'; };
    return m;
  }

  // ───────── textures ─────────
  function frondTex() { return canvas(128, 256, function (x, w, h) { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, h); x.quadraticCurveTo(66, h * .5, 64, 4); x.stroke(); for (var i = 0; i < 22; i++) { var y = h - 14 - i * 10.5, L = 50 * (1 - i / 26) + 6; x.lineWidth = 2.2; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(64, y); x.quadraticCurveTo(64 + s * L * .6, y - 8, 64 + s * L, y - 22 + i * .5); x.stroke(); }); } }); }
  function labelTex(txt, bg, fg, sub) { return canvas(256, 128, function (x, w, h) { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = fg; x.font = '900 34px -apple-system,Helvetica,Arial'; x.textAlign = 'center'; x.fillText(txt, w / 2, 62); x.font = '700 18px -apple-system,Helvetica,Arial'; x.fillText(sub || '', w / 2, 96); }); }
  function spaceTex(seed) { var r = rnd(seed); return canvas(512, 256, function (x, w, h) { x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h); var g = x.createRadialGradient(w * .3, h * .4, 5, w * .3, h * .4, w * .6); g.addColorStop(0, 'rgba(90,60,160,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (var i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,255,255,' + (.3 + r() * .7) + ')'; var s = r() < .1 ? 2 : 1; x.fillRect(r() * w, r() * h, s, s); } var px = w * (.55 + r() * .25), py = h * (.35 + r() * .3), pr = 44 + r() * 26, pg = x.createRadialGradient(px - pr * .35, py - pr * .35, pr * .1, px, py, pr); pg.addColorStop(0, '#9fe0c0'); pg.addColorStop(.6, '#2f7a6a'); pg.addColorStop(1, '#06201c'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,10,.55)'; x.beginPath(); x.arc(px + pr * .5, py + pr * .3, pr * .98, 0, 7); x.fill(); }); }
  function hallView() { return canvas(256, 160, function (x, w, h) {   // Nov 30: CLEAR glass (no condensation) onto the lit lower atrium: floor line, light strips, garden glow
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d141b'); g.addColorStop(0.62, '#1a242c'); g.addColorStop(0.63, '#2a343c'); g.addColorStop(1, '#161c22'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d8f0ff'; for (var i = 0; i < 7; i++) x.fillRect(12 + i * 36, 12, 18, 4);
    x.fillStyle = 'rgba(90,190,130,.55)'; x.beginPath(); x.ellipse(70, 104, 38, 22, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(190, 100, 44, 26, 0, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(159,216,234,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 100); x.lineTo(w, 100); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(30, 0); x.lineTo(80, 0); x.lineTo(40, h); x.lineTo(0, h); x.fill(); }); }
  function fogTex() { var r = rnd(77); return canvas(256, 160, function (x, w, h) { x.fillStyle = '#a9cdbc'; x.fillRect(0, 0, w, h);   // dense condensation over a blurred glimpse of the lit atrium
      [[.2, .5, 70, 'rgba(255,240,210,.55)'], [.55, .35, 90, 'rgba(220,255,240,.5)'], [.82, .6, 60, 'rgba(120,255,190,.55)'], [.4, .85, 110, 'rgba(60,90,80,.6)']].forEach(function (b) { var g = x.createRadialGradient(w * b[0], h * b[1], 2, w * b[0], h * b[1], b[2]); g.addColorStop(0, b[3]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      var i, g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(235,250,245,.55)'); g2.addColorStop(1, 'rgba(235,250,245,.15)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
      for (i = 0; i < 260; i++) { var px = r() * w, py = r() * h, pr = .8 + r() * 2.6; x.fillStyle = 'rgba(255,255,255,' + (.12 + r() * .25) + ')'; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); x.fillStyle = 'rgba(40,80,70,.28)'; x.beginPath(); x.arc(px + pr * .3, py + pr * .35, pr * .55, 0, 7); x.fill(); }
      for (i = 0; i < 40; i++) { var sx = r() * w, sy = r() * h * .6; x.strokeStyle = 'rgba(255,255,255,' + (.14 + r() * .2) + ')'; x.lineWidth = 1.6 + r() * 1.4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - .5) * 5, sy + 30 + r() * 90); x.stroke(); }
      x.save(); x.globalCompositeOperation = 'destination-out'; var wg = x.createRadialGradient(w * .62, h * .55, 4, w * .62, h * .55, 34); wg.addColorStop(0, 'rgba(0,0,0,.75)'); wg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = wg; x.fillRect(0, 0, w, h);   // a wiped handprint patch
      x.lineWidth = 7; x.lineCap = 'round'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(w * .3, h * .3); x.quadraticCurveTo(w * .4, h * .6, w * .34, h * .9); x.stroke(); x.restore(); }); }

  // ───────── fronds: ONE instanced mesh of bent fern cards with per-instance tint ─────────
  function Fronds(cap) {
    var pg = new THREE.PlaneGeometry(0.5, 1.2, 1, 6), p = pg.attributes.position, i; for (i = 0; i < p.count; i++) { var t = (p.getY(i) + 0.6) / 1.2; p.setZ(i, 0.4 * t * t); p.setY(i, p.getY(i) + 0.6); } pg.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({ map: frondTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x0a2a10, emissiveIntensity: 0.6, color: 0xffffff });
    var im = new THREE.InstancedMesh(pg, mat, cap); im.userData.v8Skip = true; im.userData.noCollide = true; im.frustumCulled = false; im.count = 0; im.name = 'XenoFronds';
    var o = new THREE.Object3D(), c = new THREE.Color();
    return { mesh: im, add: function (x, y, z, s, ry, tilt, col) { if (im.count >= cap) return; o.position.set(x, y, z); o.rotation.set(tilt || 0, ry || 0, 0, 'YXZ'); o.scale.set(s, s, s); o.updateMatrix(); im.setMatrixAt(im.count, o.matrix); im.setColorAt(im.count, c.set(col || 0x4fbf5a)); im.count++; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; },
      tuft: function (x, y, z, s, n, cols, R) { for (var k = 0; k < n; k++) this.add(x + (R() - .5) * .08, y, z + (R() - .5) * .08, s * (.7 + R() * .6), R() * 6.28, -(.3 + R() * .7), cols[Math.floor(R() * cols.length)]); } };
  }

  // ───────── status LEDs that blink (instanced, colour-cycled at ~5 Hz) ─────────
  function Leds(cap) {
    var im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), cap); im.count = 0; im.userData.v8Skip = true; im.userData.noCollide = true; im.frustumCulled = false; var o = new THREE.Object3D();
    return { mesh: im, add: function (x, y, z, ry, kind) { if (im.count >= cap) return; o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); o.updateMatrix(); im.setMatrixAt(im.count, o.matrix); led.push({ k: kind == null ? im.count % 4 : kind, p: Math.random() * 6 }); im.setColorAt(im.count, new THREE.Color(0x00ff88)); im.count++; im.instanceMatrix.needsUpdate = true; } };
  }
  var LCOL = [new THREE.Color(0x24ff8a), new THREE.Color(0xff3a3a), new THREE.Color(0xffb020), new THREE.Color(0x4ab8ff)], OFF = new THREE.Color(0x0a1410);
  function blink(t) { if (!leds || !leds.mesh.instanceColor) return; for (var i = 0; i < led.length; i++) { var L = led[i], on; if (L.k === 0) on = true; else if (L.k === 1) on = ((t * 1.1 + L.p) % 2) < .25; else if (L.k === 2) on = ((t * .5 + L.p) % 3) < 1.3; else on = Math.sin(t * 3 + L.p) > -.2; leds.mesh.setColorAt(i, on ? LCOL[L.k] : OFF); } leds.mesh.instanceColor.needsUpdate = true; }

  // ───────── builders ─────────
  function bench(g, F, R, cx, z0, len, along) {   // hydroponic bench with a grow-light gantry: along 'z'
    var steel = M(0x5a6a66, { m: .6, r: .4 }), tray = M(0x0f2a1f, { r: .6 }), water = M(0x2ad7b8, { e: 0x0a7a66, ei: .9, r: .1, t: true, o: .8 }), pot = M(0x1a1f1c, { r: .7 }), pipe = M(0x9fb8b0, { m: .5, r: .35 }), bar = M(0xffffff, { e: 0xff4fd8, ei: 2.2 }), bar2 = M(0xffffff, { e: 0x7aa0ff, ei: 1.8 });
    add(g, new THREE.BoxGeometry(.9, .06, len), steel, cx, .86, z0 + len / 2, 'Xbench');
    add(g, new THREE.BoxGeometry(.8, .14, len - .1), tray, cx, .95, z0 + len / 2);
    add(g, new THREE.PlaneGeometry(.66, len - .26).rotateX(-Math.PI / 2), water, cx, 1.015, z0 + len / 2);
    [z0 + .12, z0 + len - .12].forEach(function (zz) { [-.38, .38].forEach(function (dx) { add(g, new THREE.BoxGeometry(.06, .86, .06), steel, cx + dx, .43, zz); }); });
    var n = Math.floor((len - .3) / .34), i, zz; for (i = 0; i < n; i++) { zz = z0 + .22 + i * 0.34; [-.17, .17].forEach(function (dx) { add(g, new THREE.CylinderGeometry(.07, .05, .1, 10), pot, cx + dx, 1.04, zz); F.tuft(cx + dx, 1.08, zz, .55 + R() * .5, 5, [0x3fbf5a, 0x62d46a, 0x2f9a58, 0x8fe06a], R); }); }
    add(g, new THREE.CylinderGeometry(.04, .04, len - .1, 8).rotateX(Math.PI / 2), pipe, cx + .3, .5, z0 + len / 2);   // feed pipes under the bench
    add(g, new THREE.CylinderGeometry(.03, .03, len - .1, 8).rotateX(Math.PI / 2), pipe, cx - .3, .4, z0 + len / 2);
    add(g, new THREE.BoxGeometry(.3, .25, .25), steel, cx, .25, z0 + len - .2);   // pump box + status LEDs
    for (i = 0; i < 4; i++) leds.add(cx - .1 + i * .07, .3, z0 + len - .07, 0);
    [-.5, .5].forEach(function (dx) { add(g, new THREE.BoxGeometry(.05, 1.15, .05), steel, cx + dx, 1.62, z0 + .08); add(g, new THREE.BoxGeometry(.05, 1.15, .05), steel, cx + dx, 1.62, z0 + len - .08); });   // gantry
    add(g, new THREE.BoxGeometry(.1, .06, len), steel, cx, 2.2, z0 + len / 2);
    add(g, new THREE.BoxGeometry(.18, .04, len - .2), bar, cx - .16, 2.14, z0 + len / 2); add(g, new THREE.BoxGeometry(.18, .04, len - .2), bar2, cx + .16, 2.14, z0 + len / 2);
    for (i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(.012, .012, .5, 5), pipe, cx, 1.95, z0 + .5 + i * (len - 1) / 2);   // hanging hoses
  }
  function tower(g, F, R, x, z0, len) {   // 3-tier rack against the west wall of the extension
    var steel = M(0x56655f, { m: .6, r: .4 }), tray = M(0x112a20, { r: .6 }), bar = M(0xffffff, { e: 0xff4fd8, ei: 2.4 }), liq = M(0x2ad7b8, { e: 0x0a8a6a, ei: .8, t: true, o: .75 }), i, j;
    [[z0, 0], [z0 + len, 0]].forEach(function (q) { [-.4, .4].forEach(function (dx) { add(g, new THREE.BoxGeometry(.06, 2.5, .06), steel, x + dx, 1.25, q[0]); }); });
    for (i = 0; i < 3; i++) { var y = .45 + i * .8; add(g, new THREE.BoxGeometry(.85, .06, len), steel, x, y, z0 + len / 2); add(g, new THREE.BoxGeometry(.75, .12, len - .1), tray, x, y + .08, z0 + len / 2); add(g, new THREE.PlaneGeometry(.6, len - .2).rotateX(-Math.PI / 2), liq, x, y + .135, z0 + len / 2);
      if (i > 0) add(g, new THREE.BoxGeometry(.16, .03, len - .2), bar, x, y - .1, z0 + len / 2);
      for (j = 0; j < Math.floor(len / .42); j++) F.tuft(x + (R() - .5) * .3, y + .14, z0 + .25 + j * .42, .38 + R() * .3, 4, [0x4fd46a, 0x2fbf70, 0x9be070, 0xc0e86a], R);
      for (j = 0; j < 3; j++) leds.add(x + .3 - j * .06, y + .02, z0 - .02, 0); }
  }
  function pod(g, F, R, x, z, rot, col) {   // growth pod: glass tube, glowing culture, dark base + cap, status lights
    var base = M(0x1b2420, { m: .6, r: .4 }), cap = M(0x2a3833, { m: .7, r: .3 }), glass = M(0xbfffe8, { t: true, o: .16, r: .05, m: .1 }), cult = M(col, { e: col, ei: 1.1, t: true, o: .78, r: .3 });
    var G2 = new THREE.Group(); G2.position.set(x, 0, z); G2.rotation.y = rot; g.add(G2);
    add(G2, new THREE.CylinderGeometry(.5, .56, .3, 20), base, 0, .15, 0, 'Xpod'); add(G2, new THREE.CylinderGeometry(.42, .42, 1.8, 20, 1, true), glass, 0, 1.2, 0); add(G2, new THREE.CylinderGeometry(.4, .4, 1.7, 20), cult, 0, 1.2, 0);
    add(G2, new THREE.CylinderGeometry(.5, .44, .22, 20), cap, 0, 2.2, 0);
    var s = add(G2, new THREE.SphereGeometry(.2, 12, 10), M(0xffffff, { e: 0xd8ffd0, ei: .8 }), 0, 1.15, 0); s.scale.set(1, 1.6, 1);   // the "specimen"
    for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28, tn = add(G2, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(Math.cos(a) * .2, 1.4, Math.sin(a) * .2), new THREE.Vector3(Math.cos(a) * .3, 1.8, Math.sin(a) * .3)]), 8, .015, 5), M(0xd8ffd0, { e: 0xaaffcc, ei: .5 }), 0, 0, 0); }
    for (i = 0; i < 6; i++) leds.add(x + Math.cos(rot) * (-.3 + i * .12), .22, z - Math.sin(rot) * (-.3 + i * .12) + .0, rot);
    var sp = new THREE.PointLight(col, 1.6, 4.5, 1.6); sp.position.set(0, 1.2, 0); G2.add(sp);
  }
  function shelf(g, F, R, cx, cz, w, rot) {   // supply shelving with bottles, hormone canisters and labelled jars
    var G2 = new THREE.Group(); G2.position.set(cx, 0, cz); G2.rotation.y = rot; g.add(G2); var steel = M(0x56655f, { m: .6, r: .4 });
    [-w / 2, w / 2].forEach(function (dx) { add(G2, new THREE.BoxGeometry(.05, 2.2, .45), steel, dx, 1.1, 0, 'Xshelf'); });
    var labs = [['GROWTH HORMONE', '#d0f0e0', '#0a5a3a', 'X-7 · 50 mL'], ['NUTRIENT A', '#f6e8b0', '#6a4a00', 'N-P-K 3-1-2'], ['NUTRIENT B', '#f0d0d8', '#6a1030', 'CALCIUM MIX'], ['pH DOWN', '#d0e4f6', '#0a3a6a', 'CAUTION'], ['GENE-SPLICE', '#e0d0f6', '#40186a', 'LOT 0417'], ['ALIEN SPORES', '#f6d0b0', '#6a2a00', 'KEEP COLD'], ['RHIZO-BOOST', '#d8f6d0', '#1a5a10', 'ROOT AGENT'], ['AGAR PLATES', '#f0f0f0', '#303030', 'STERILE']], tx = labs.map(function (l) { return new THREE.MeshStandardMaterial({ map: labelTex(l[0], l[1], l[2], l[3]), roughness: .5 }); });
    for (var i = 0; i < 4; i++) { var y = .35 + i * .55; add(G2, new THREE.BoxGeometry(w, .04, .45), steel, 0, y, 0); var n = Math.floor(w / .26), j; for (j = 0; j < n; j++) { var x = -w / 2 + .18 + j * (w - .3) / n, k = Math.floor(R() * 8), h = .18 + R() * .16, kind = R();
        if (kind < .35) { add(G2, new THREE.CylinderGeometry(.065, .065, h, 10), M([0x3fd49a, 0xd4e84a, 0xe06ab0, 0x6ab8ff][k % 4], { e: [0x0a6a4a, 0x6a7a10, 0x6a1a48, 0x103a6a][k % 4], ei: .7, t: true, o: .85, r: .2 }), x, y + h / 2 + .02, 0); }
        else if (kind < .7) { var can = add(G2, new THREE.CylinderGeometry(.075, .075, h + .06, 12), tx[k], x, y + (h + .06) / 2 + .02, .0); can.rotation.y = -.6 + R() * .3; }
        else add(G2, new THREE.BoxGeometry(.18, h * .8, .2), M([0x2f4a3f, 0x4a3a2a, 0x2a3a4a][k % 3], { r: .7 }), x, y + h * .4 + .02, 0); } }
    add(G2, new THREE.BoxGeometry(w, .04, .45), steel, 0, 2.2, 0);
  }
  function drumStack(g, x, z) { var hz = M(0xd8b020, { r: .55 }), dk = M(0x2a3a30, { r: .6, m: .3 }); [[0, 0], [.62, .1], [.3, -.58]].forEach(function (q, i) { add(g, new THREE.CylinderGeometry(.27, .27, .85, 16), i === 1 ? hz : dk, x + q[0], .43, z + q[1], 'Xdrum'); add(g, new THREE.CylinderGeometry(.275, .275, .1, 16), hz, x + q[0], .6, z + q[1]); }); }
  function window3(g, x, y, z, w, h, rotY, tex, fogged) {   // framed window: dark frame + glass plane (space view or fogged hall glass)
    var fr = M(0x16231e, { m: .6, r: .4 }), W = new THREE.Group(); W.position.set(x, y, z); W.rotation.y = rotY; g.add(W);
    var gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fogged ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .96, fog: false }) : new THREE.MeshBasicMaterial({ map: tex, fog: false })); gl.userData.v8Skip = true; W.add(gl);
    [[0, h / 2 + .05, w + .2, .1], [0, -h / 2 - .05, w + .2, .1]].forEach(function (q) { add(W, new THREE.BoxGeometry(q[2], q[3], .12), fr, q[0], q[1], .03); });
    [-w / 2 - .05, w / 2 + .05].forEach(function (dx) { add(W, new THREE.BoxGeometry(.1, h + .2, .12), fr, dx, 0, .03); });
    if (!fogged) add(W, new THREE.BoxGeometry(.04, h, .1), fr, 0, 0, .03);
    if (fogged) { var cond = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xcfeee0, transparent: true, opacity: .14, fog: false })); cond.position.z = .01; cond.userData.v8Skip = true; W.add(cond); }
  }

  // ───────── the giant Venus flytrap ─────────
  function flytrap(g, x, z, S) {
    var R = rnd(5), grp = new THREE.Group(); grp.position.set(x, 0, z); grp.scale.setScalar(S); g.add(grp);
    add(grp, new THREE.CylinderGeometry(.75, .62, .6, 20), M(0x2b3a33, { m: .5, r: .5 }), 0, .3, 0, 'Xtrappot');
    add(grp, new THREE.CylinderGeometry(.66, .66, .06, 20), M(0x2a1a10, { r: 1 }), 0, .6, 0);
    var stalkM = M(0x3f9a3a, { e: 0x0a2a08, ei: .6, r: .5 }), i;
    for (i = 0; i < 6; i++) { var a = i / 6 * 6.28, L = .35 + R() * .25; var cv = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * .3, .6, Math.sin(a) * .3), new THREE.Vector3(Math.cos(a) * (L + .3), 1.0, Math.sin(a) * (L + .3)), new THREE.Vector3(Math.cos(a) * (L + .5), 1.5 + R() * .4, Math.sin(a) * (L + .5)), new THREE.Vector3(Math.cos(a) * (L + .2), 2.0 + R() * .3, Math.sin(a) * (L + .2))]);
      if (i < 4) add(grp, new THREE.TubeGeometry(cv, 16, .06, 6), stalkM, 0, 0, 0);
      else { add(grp, new THREE.TubeGeometry(cv, 16, .05, 6), stalkM, 0, 0, 0); } }
    // small traps on the stalks
    // main stalk to the head
    var head = new THREE.Group(); head.position.set(0, 2.2, 0); grp.add(head);
    var mainC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .6, 0), new THREE.Vector3(.1, 1.1, 0), new THREE.Vector3(-.05, 1.7, 0), new THREE.Vector3(0, 2.2, 0)]); add(grp, new THREE.TubeGeometry(mainC, 18, .08, 8), stalkM, 0, 0, 0);
    var tilt = new THREE.Group(); head.add(tilt); tilt.rotation.x = 1.1;
    var outer = M(0x7ad65a, { e: 0x24602a, ei: .8, r: .55 }), inner = new THREE.MeshStandardMaterial({ color: 0xff4a6a, emissive: 0xc01838, emissiveIntensity: 1.5, roughness: .35, side: THREE.BackSide }), tooth = M(0xd8f0a0, { e: 0x3a5a10, ei: .6, r: .4 });
    var shellG = new THREE.SphereGeometry(1, 32, 20, 0, Math.PI), jaws = [];
    [1, -1].forEach(function (sg) {
      var piv = new THREE.Group(); tilt.add(piv); var lobe = new THREE.Group(); piv.add(lobe); lobe.scale.set(.8, 1.05, .34 * sg); lobe.position.y = 0;
      var sh = new THREE.Mesh(shellG, outer); sh.position.y = 1; sh.userData.v8Skip = true; lobe.add(sh); var si = new THREE.Mesh(shellG, inner); si.position.y = 1; si.scale.setScalar(.985); si.userData.v8Skip = true; lobe.add(si);
      for (var k = 0; k < 4; k++) { var vein = new THREE.Mesh(new THREE.TorusGeometry(1.002, .012, 5, 30, Math.PI), M(0x2f8a2a, { r: .5 })); vein.position.y = 1; vein.rotation.set(0, Math.PI / 2 - (k - 1.5) * .35, 0); vein.userData.v8Skip = true; lobe.add(vein); }
      var tg = new THREE.ConeGeometry(.045, .62, 6); tg.translate(0, .31, 0); var nT = 22; for (k = 0; k < nT; k++) { var tt = (k + .5) / nT * Math.PI, tc = new THREE.Mesh(tg, tooth); tc.position.set(Math.cos(tt) * .98, 1 + Math.sin(tt) * 1.0, 0); tc.rotation.set(-sg * Math.PI / 2, 0, 0); tc.rotation.z = -(tt - Math.PI / 2) * .35; tc.scale.set(1, .8 + .4 * Math.sin(tt), 1); tc.userData.v8Skip = true; lobe.add(tc); }
      jaws.push(piv); });
    var gl = new THREE.PointLight(0xff3a6a, 1.6, 5, 1.6); gl.position.set(0, .9, .3); tilt.add(gl);
    trap = { grp: grp, head: head, tilt: tilt, jaws: jaws, open: .5, snap: 0, yaw: 0, next: 0, near: 0, bite: 0, lunge: 0 };
    // vines + a few small snappers on the pot rim
    for (i = 0; i < 3; i++) { var sm = flytrapMini(); sm.position.set(Math.cos(i * 2.1 + .4) * 1.2, 0, Math.sin(i * 2.1 + .4) * 1.2); sm.scale.setScalar(.38 + i * .08); sm.rotation.y = i * 2; grp.add(sm); }
  }
  function flytrapMini() {
    var g = new THREE.Group(), st = M(0x3f9a3a, { r: .5 }), sh = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI), o = M(0x59c14a, { r: .5 }), inn = new THREE.MeshStandardMaterial({ color: 0xc02848, emissive: 0x6a0a22, emissiveIntensity: .9, side: THREE.BackSide });
    var s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 1.0, 6), st); s.position.y = .5; s.userData.v8Skip = true; g.add(s);
    [1, -1].forEach(function (sg) { var l = new THREE.Group(); l.position.y = 1.05; l.rotation.x = sg * .5; l.scale.set(.5, .7, .4 * sg); g.add(l); var a = new THREE.Mesh(sh, o), b = new THREE.Mesh(sh, inn); a.position.y = 1; b.position.y = 1; b.scale.setScalar(.98); a.userData.v8Skip = b.userData.v8Skip = true; l.add(a); l.add(b); });
    return g;
  }
  function tickTrap(t, dt) {
    if (!trap) return; var cam = sceneEl.camera; if (!cam) return; var cp = new THREE.Vector3(); cam.getWorldPosition(cp); var hp = new THREE.Vector3(); trap.head.getWorldPosition(hp);
    var dx = cp.x - hp.x, dz = cp.z - hp.z, dist = Math.hypot(dx, dz), want = Math.atan2(dx, dz), d = Math.atan2(Math.sin(want - trap.yaw), Math.cos(want - trap.yaw)); trap.yaw += d * Math.min(1, dt * 1.6); trap.head.rotation.y = trap.yaw - trap.grp.rotation.y;
    var py = Math.atan2(cp.y - hp.y, dist); trap.tilt.rotation.x = 1.25 - Math.max(-.3, Math.min(.5, py * .6));
    /* Dec 2: the head follows you; come within reach and it lunges — stay and it bites (damage after ~3 s, repeating) */
    var reach = dist < 3.0 && Math.abs(cp.y - hp.y) < 2.6; trap.near = reach ? trap.near + dt : Math.max(0, trap.near - dt * 2);
    trap.lunge += ((reach ? 1 : 0) - trap.lunge) * Math.min(1, dt * 3); trap.tilt.rotation.x -= trap.lunge * .35; trap.head.position.y = 2.2 - trap.lunge * .25;
    if (trap.near > 3 && trap.snap < -0.6) { trap.snap = .45; trap.near = 1.8; if (window.WF_HEALTH) WF_HEALTH.hurt(12, 'flytrap'); }
    else if (reach && trap.near > .8 && trap.snap < -1.4) { trap.snap = .35; if (window.WF_SOUND && WF_SOUND.droid) WF_SOUND.droid('negative', 0, .4); }
    trap.snap -= dt; if (!reach && dist < 4.5 && trap.snap < -4 && Math.random() < dt * .3) trap.snap = .5;
    var tgt = trap.snap > 0 ? .06 : (.85 + .12 * Math.sin(t * .0013) + (dist < 7 ? .15 : 0)); trap.open += (tgt - trap.open) * Math.min(1, dt * (trap.snap > 0 ? 14 : 2.2));
    trap.jaws[0].rotation.x = trap.open; trap.jaws[1].rotation.x = -trap.open;
  }

  function bigMeshes(sc) { var out = [], bb = new THREE.Box3(), sz = new THREE.Vector3(); sc.object3D.traverse(function (o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || (o.userData && (o.userData.wfPortal || o.userData.v8Skip))) return; if (!o.geometry) return; bb.setFromObject(o); bb.getSize(sz); if (Math.max(sz.x, sz.z) > 7 && sz.y < 12 && bb.max.x < 0 && bb.min.x > -20) out.push(o); }); return out; }
  // ───────── assemble ─────────
  function build(sc) {
    sceneEl = sc; var shellM = labMat(), R = rnd(11);
    bigMeshes(sc).forEach(function (o) { o.material = shellM; o.userData.v8Skip = true; });
    G = new THREE.Group(); G.name = 'XenoLab'; sc.object3D.add(G); var F = Fronds(1400); leds = Leds(220); G.add(F.mesh); G.add(leds.mesh);
    sc.setAttribute('fog', 'type: exponential; color: #0f2a22; density: 0.028');
    // benches (two rows) + wall towers
    bench(G, F, R, -10.9, -0.2, 3.5); bench(G, F, R, -10.9, 3.7, 3.5); bench(G, F, R, -5.9, -0.2, 3.5); bench(G, F, R, -5.9, 3.7, 3.4);
    tower(G, F, R, -14.2, 12.6, 3.0); tower(G, F, R, -14.2, 16.4, 3.0);
    // pods along the east side of the extension
    pod(G, F, R, -5.1, 19.6, 1.57, 0x6aff9a); pod(G, F, R, -5.0, 21.4, 1.57, 0xff6ab0); pod(G, F, R, -4.9, 23.2, 1.57, 0x6ab8ff);
    // supply shelving: south wall + west bay + east of the extension
    shelf(G, F, R, -8.6, -0.55, 3.6, 0); shelf(G, F, R, -14.3, 21.3, 2.2, Math.PI / 2); shelf(G, F, R, -11.9, 12.4, 1.8, Math.PI / 2);
    drumStack(G, -5.5, 0.1 - .3); drumStack(G, -12.6 + 1.6, 24.4);
    // windows: space (west + north), fogged hall glass (east)
    [1.9, 5.6].forEach(function (z, i) { window3(G, -11.97, 1.7, z, 2.4, 1.5, Math.PI / 2, spaceTex(20 + i)); });
    window3(G, -9.2, 1.65, 25.75, 6, 1.6, Math.PI, spaceTex(41));
    var ft = hallView(); [1.7, 5.0, 13.4, 16.4].forEach(function (z) { window3(G, -4.64, 1.65, z, 2.3, 1.4, -Math.PI / 2, ft, false); });
    // signs
    [[-11.96, 2.5, 10.7, Math.PI / 2, 'BIOHAZARD 3', '#f0d020', '#101010', 'AUTHORISED ONLY'], [-4.64, 2.45, 11.6, -Math.PI / 2, 'QUARANTINE', '#f6f0e0', '#a01010', 'DO NOT FEED']].forEach(function (s) { var m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({ map: labelTex(s[4], s[5], s[6], s[7]), fog: false })); m.position.set(s[0], s[1], s[2]); m.rotation.y = s[3]; m.userData.v8Skip = true; G.add(m); });
    // grow-light panels + ceiling pipes
    var pm = M(0xffffff, { e: 0xff6ad0, ei: 2.2 }), pm2 = M(0xffffff, { e: 0xa8e8ff, ei: 1.6 }), pipe = M(0x6a7a72, { m: .6, r: .4 }), z;
    for (z = 1.2; z < 25; z += 3.2) { add(G, new THREE.BoxGeometry(2.2, .05, .5), (Math.round(z / 3.2) % 2) ? pm : pm2, -8.3, 3.14, z); }
    [-5.3, -11.3].forEach(function (x) { add(G, new THREE.CylinderGeometry(.07, .07, 25.4, 10).rotateX(Math.PI / 2), pipe, x, 2.98, 12); for (z = 0; z < 25; z += 4.2) add(G, new THREE.CylinderGeometry(.1, .1, .16, 10).rotateX(Math.PI / 2), M(0xb8c8c0, { m: .6, r: .35 }), x, 2.98, z); });
    // hanging baskets with trailing vines
    [[-8.3, 12.2], [-8.3, 15.6], [-8.3, 22.6], [-11, 12.8]].forEach(function (q, i) { var by = 2.3 - i * .05; add(G, new THREE.SphereGeometry(.3, 12, 8, 0, 6.28, Math.PI / 2, Math.PI / 2), M(0x2a3a30, { r: .6 }), q[0], by, q[1]); add(G, new THREE.CylinderGeometry(.01, .01, .85, 4), pipe, q[0], by + .45, q[1]); F.tuft(q[0], by + .02, q[1], .55, 7, [0x4fd46a, 0x2fbf70, 0x9be070], R); for (var k = 0; k < 4; k++) { var a = k * 1.6 + i, vc = new THREE.CatmullRomCurve3([new THREE.Vector3(q[0] + Math.cos(a) * .25, by, q[1] + Math.sin(a) * .25), new THREE.Vector3(q[0] + Math.cos(a) * .4, by - .5, q[1] + Math.sin(a) * .4), new THREE.Vector3(q[0] + Math.cos(a) * .35, by - 1.0 - R() * .3, q[1] + Math.sin(a) * .35)]); add(G, new THREE.TubeGeometry(vc, 10, .012, 4), M(0x3fa84a, { r: .6 }), 0, 0, 0); } });
    // floor planters of big alien foliage + wall vines
    [[-8.3, 7.2], [-13.8, 9.2], [-6.0, 12.6], [-13.0, 24.6], [-6.4, 25.2], [-9.4, 12.4]].forEach(function (q, i) { add(G, new THREE.CylinderGeometry(.42, .34, .5, 14), M(0x233a2e, { r: .6, m: .3 }), q[0], .25, q[1], 'Xplanter'); F.tuft(q[0], .5, q[1], 1.1 + R() * .5, 11, [0x3fbf5a, 0x62d46a, 0x2f9a58, 0xb070e0, 0xd05aa0][i % 5 === 2 ? 3 : 0] ? [0x3fbf5a, 0x62d46a, 0x2f9a58, 0x8fe06a] : [], R); });
    [[-15.2, 22.0], [-6.4, 3.4]].forEach(function (q) { for (var k = 0; k < 7; k++) F.add(q[0] + (R() - .5) * .5, 2.5 - k * .22, q[1] + (R() - .5) * .8, .7 + R() * .4, R() * 6, -.2, 0x56d46a); });
    // flytrap in the north-west corner
    flytrap(G, -14.4, 23.9, 1.15);
    // blue-green + pink lights (replace the kit's amber)
    [[-8.3, 2.6, 3, 0xb8ffe0, 3], [-8.3, 2.6, 14, 0xffa8e8, 2.4], [-12.5, 2.4, 22, 0x9affc8, 2.4]].forEach(function (l) { var p = new THREE.PointLight(l[3], l[4], 14, 1.8); p.position.set(l[0], l[1], l[2]); G.add(p); });
    var tint = function () { sc.object3D.traverse(function (o) { if (o.isPointLight && !o.parent.name.match(/Xeno/) && !(o.parent === G)) { if (o.color.r > o.color.b) o.color.set(0xb8ffd8); if (!o.userData.xl) { o.userData.xl = 1; o.intensity *= 0.55; } } }); }; tint(); setTimeout(tint, 2500);
    window.WF_XENOLAB = { group: G, trap: trap };
  }
  AFRAME.registerComponent('wf-xenolab', {
    init: function () { var sc = this.el.sceneEl, n = 0, iv = setInterval(function () { if (++n > 300) clearInterval(iv); if (sc.camera && bigMeshes(sc).length > 2) { clearInterval(iv); build(sc); } }, 300); },
    tick: function (t, dt) { if (!G) return; var s = (t || performance.now()) / 1000; if (((s * 5) | 0) !== this._b) { this._b = (s * 5) | 0; blink(s); } tickTrap(t, Math.min(.1, (dt || 16) / 1000)); }
  });
}());
