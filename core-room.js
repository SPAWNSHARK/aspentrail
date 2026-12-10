// THE CORE (Nov 27) — the brain + reactor, as its own room (user: the unified atrium loaded too heavily; segment it).
// Same design as the old atrium core, in room-local metres: floor (the engineering gallery) at y 0, entrance at +Z (door.js 'core').
// Hydrogel chamber r 5 holding the brain y 1.35…8.85 overhead; plasma-column reactor rising from a pit (y −5.55) to the chamber base;
// conduits + buttresses; eels orbiting the brain. Gallery ring r 5.55…10.45 is the only walkable floor; inner rail keeps you off the pit.
(function () {
  var THREE = AFRAME.THREE, MOB = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  var CR = 5.0, CB = 1.35, CT = 8.85, GI = 7.0, PIT = -5.55, WR = 10.2, WH = 9.4, SEGS = MOB ? 40 : 72;
  var plasma = null, steam = null, hv = new THREE.Vector2(); function sc0() { return document.querySelector('a-scene'); }
  function mat(c, m, r, e, ei) { return new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, emissive: e || 0, emissiveIntensity: ei || 0, side: THREE.DoubleSide }); }
  var steel = mat(0x0e0f11, 0.6, 0.45), dark = mat(0x050506, 0.6, 0.5), bronze = mat(0x17181b, 0.85, 0.3), ti = mat(0x121316, 0.8, 0.35), amberB = new THREE.MeshBasicMaterial({ color: 0x2f8bff, fog: false }), floor = mat(0x08090a, 0.5, 0.3),
      teal = new THREE.MeshBasicMaterial({ color: 0x7dfff0, fog: false }), white = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, fog: false });
  var glass = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });

  var bio = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.35, metalness: 0.85, emissive: 0x1646ff, emissiveIntensity: 0.5, side: THREE.DoubleSide }),   // Dec 9 palette: bronze machinery with an amber pump-pulse glow
      vessel = new THREE.MeshStandardMaterial({ color: 0x3a4650, roughness: 0.38, metalness: 0.8, emissive: 0x20b8d8, emissiveIntensity: 0.5, side: THREE.DoubleSide });   // Dec 9: titanium data/coolant lines with a cyan pulse
  function build(sc) {
    var g = new THREE.Group(); sc.object3D.add(g);
    function cyl(r0, r1, y0, y1, m, open, seg) { var o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, y1 - y0, seg || SEGS, 1, !!open), m); o.position.y = (y0 + y1) / 2; g.add(o); return o; }
    function ring(r, y, t, m) { var o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, MOB ? 48 : 96), m); o.rotation.x = Math.PI / 2; o.position.y = y; g.add(o); return o; }
    // chamber
    cyl(CR, CR, CB, CT, glass, true);
    cyl(CR - 0.06, CR - 0.06, CB, CT, new THREE.MeshBasicMaterial({ color: 0x1646ff, transparent: true, opacity: 0.34, side: THREE.BackSide, depthWrite: false, fog: false }), true);
    var cap = new THREE.Mesh(new THREE.CircleGeometry(CR, 64), glass); cap.rotation.x = -Math.PI / 2; cap.position.y = CT; g.add(cap);
    var plate = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.35, 64), steel); plate.rotation.x = Math.PI / 2; plate.position.y = CB - 0.02; g.add(plate);
    var p2m = (function () { var W = 1024, c = document.createElement('canvas'); c.width = c.height = W; var x = c.getContext('2d'), h = W / 2, i, r;   /* Dec 10 (user): vat floor = radial jet-black plate, metallic spokes + rings + bolts */
      x.fillStyle = '#050607'; x.fillRect(0, 0, W, W); x.translate(h, h);
      for (i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.fillStyle = '#6d7885'; x.fillRect(40, -3, h - 50, 6); x.fillStyle = 'rgba(160,190,230,.35)'; x.fillRect(40, -1, h - 50, 2); x.restore(); }
      [0.16, 0.36, 0.6, 0.82, 0.97].forEach(function (f, k) { x.strokeStyle = k % 2 ? '#47515c' : '#7f8b99'; x.lineWidth = k % 2 ? 4 : 7; x.beginPath(); x.arc(0, 0, f * h, 0, 7); x.stroke(); });
      [0.27, 0.48, 0.71, 0.9].forEach(function (f, k) { var n = 24 + k * 12; for (i = 0; i < n; i++) { var a = (i + 0.5) / n * Math.PI * 2; x.fillStyle = '#9aa6b4'; x.beginPath(); x.arc(Math.cos(a) * f * h, Math.sin(a) * f * h, 5, 0, 7); x.fill(); x.fillStyle = '#10151a'; x.beginPath(); x.arc(Math.cos(a) * f * h + 1, Math.sin(a) * f * h + 1, 2, 0, 7); x.fill(); } });
      var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.45, metalness: 0.6, emissive: 0x0a2a9a, emissiveIntensity: 0.12 }); }());
    var p2 = new THREE.Mesh(new THREE.CircleGeometry(CR, 64), p2m); p2.rotation.x = -Math.PI / 2; p2.position.y = CB + 0.02; g.add(p2);
    [CB, CB + 1.6, CT - 3.6, CT - 0.05].forEach(function (y, i) { ring(CR + 0.05, y, i === 1 ? 0.07 : 0.16, i === 1 ? teal : bronze); });
    // Dec 9: the old pit (green wall + floor at y -5.55) is gone. Under the vat is now the ABYSS: a deep, non-traversable service shaft (halcyon-abyss.js, shared with the Library's view down).
    if (window.WAYFARER.halcyon) window.WAYFARER.halcyon.abyss(g, { y: 0, lod: MOB ? 'proxy' : 'full', R: GI - 0.05, depth: 44, trunkTop: PIT });
    var RC = 1.35, cg = glass.clone(); cg.opacity = 0.2; cyl(RC, RC, PIT, CB, cg, true, 40); ring(RC + 0.08, PIT, 0.14, bronze); ring(RC + 0.08, PIT + 0.35, 0.05, amberB);   // Dec 9: supply trunk collar where the glass tube meets the utility trunk below
    plasma = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec3 p, vN, vV; void main(){ p = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float t; varying vec3 p, vN, vV; void main(){ float ndv = abs(dot(normalize(vN), normalize(vV))); float soft = pow(ndv, 1.6); float a = atan(p.z,p.x); float fl = .5+.5*sin(p.y*5. - t*3. + sin(a*2.+t*.7)*1.2); float y = clamp((p.y + 5.55) / 9.6, 0., 1.); float fade = smoothstep(0., .18, y) * (1. - smoothstep(.78, 1., y)); vec3 col = mix(vec3(.04,.22,1.), vec3(.35,.7,1.), fl * .6); gl_FragColor = vec4(col * (.5 + .5 * fl), soft * fade * (.16 + .22 * fl)); }' });
    cyl(0.42, 0.42, PIT, CB + 0.2, plasma, true, 28);   // ONE column from the pit floor into the brain stem (was 0.84 below / 0.3 above, offset)
    /* Dec 9 (user idea): steam venting from under the brain vat. ONE Points cloud (one draw call), all motion in the vertex shader (no per-frame JS per particle),
       soft mint puffs that start in the gap UNDER the vat plate (y .2-.4, r 4.9) and roll out low across the floor, drift outward over the gallery and rise while growing and fading. No lights, no shadows. */
    (function () { var N = MOB ? 190 : 320, V = 14, pos = new Float32Array(N * 3), av = new Float32Array(N), ap = new Float32Array(N), asd = new Float32Array(N), ar = new Float32Array(N);
      for (var i = 0; i < N; i++) { av[i] = (Math.floor(Math.random() * V) / V) * 6.2832 + 0.22; ap[i] = Math.random(); asd[i] = 0.75 + Math.random() * 0.5; ar[i] = Math.random(); }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aV', new THREE.BufferAttribute(av, 1)); geo.setAttribute('aP', new THREE.BufferAttribute(ap, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(asd, 1)); geo.setAttribute('aR', new THREE.BufferAttribute(ar, 1));
      steam = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uH: { value: 800 } }, transparent: true, depthWrite: false, fog: false,
        vertexShader: 'attribute float aV,aP,aS,aR; uniform float uT,uH; varying float vA; void main(){ float a=fract(uT*.2*aS+aP); float r=4.9+2.6*(1.-exp(-2.4*a))*(.6+.8*aR); float y=.18+.22*aR+.5*a+1.1*a*a*(.4+aR); float an=aV+(aR-.5)*.12+.18*sin(uT*.6+aR*6.)*a; vec3 p=vec3(cos(an)*r,y,sin(an)*r); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float sz=(.7+1.7*a)*(.8+.4*aR); gl_PointSize=min(110.,sz*projectionMatrix[1][1]*uH*.5/max(.2,-mv.z)); vA=smoothstep(0.,.12,a)*(1.-smoothstep(.5,1.,a))*.36*smoothstep(2.,5.5,-mv.z); }',
        fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=1.-smoothstep(.15,1.,d); gl_FragColor=vec4(.32,.58,1.,vA*k*(.55+.45*k)); }' });
      var pts = new THREE.Points(geo, steam); pts.frustumCulled = false; pts.renderOrder = 3; pts.name = 'CoreSteam'; pts.userData.v8Skip = true; pts.userData.noCollide = true; pts.userData.wfNoBatch = true; pts.userData.noHalo = true; g.add(pts); }());

    /* Dec 10 (user): the neon rectangles were removed — they did nothing. The wall screens are the interface now (tap one: see the tap handler below). */
    ring(0.74, CB - 0.35, 0.1, bio);   // Dec 10 (user): under the vat is ONE straight trunk down to the abyss — hoses and sheath rings removed
    var i;
    for (i = 0; i < 4; i++) {
      var ab = i / 4 * Math.PI * 2 + Math.PI / 4, p0 = new THREE.Vector3(Math.cos(ab) * (GI + 0.1), 0, Math.sin(ab) * (GI + 0.1)), p1 = new THREE.Vector3(Math.cos(ab) * (CR + 0.1), CB, Math.sin(ab) * (CR + 0.1));
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, p0.distanceTo(p1), 10), bronze); st.position.copy(p0.clone().add(p1).multiplyScalar(0.5)); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); g.add(st);
    }
    // walkable gallery + inner rail
    // Nov 27 (user: the floor was random squares not following the room): POLAR deck plates — UVs run round the ring (u) and out from the pit (v), so every seam is a radial or a concentric line
    var GSEG = MOB ? 72 : 128, ggeo = new THREE.RingGeometry(GI, 10.45, GSEG, 6), guv = ggeo.attributes.uv, NPL = 48, NRW = 4, gi;
    for (gi = 0; gi < guv.count; gi++) { var gu = gi % (GSEG + 1), gv = Math.floor(gi / (GSEG + 1)); guv.setXY(gi, gu / GSEG * NPL, gv / 6 * NRW); }
    var pc = document.createElement('canvas'); pc.width = pc.height = 256; var px = pc.getContext('2d'), pg = px.createLinearGradient(0, 0, 0, 256);
    pg.addColorStop(0, '#39414a'); pg.addColorStop(1, '#2b3239'); px.fillStyle = pg; px.fillRect(0, 0, 256, 256);
    for (gi = 0; gi < 90; gi++) { px.fillStyle = 'rgba(255,255,255,' + (0.015 + Math.random() * 0.025) + ')'; px.fillRect(0, Math.random() * 256, 256, 1); }      // brushed grain
    px.fillStyle = '#0c1014'; px.fillRect(0, 0, 256, 5); px.fillRect(0, 0, 5, 256); px.fillStyle = 'rgba(190,215,235,.35)'; px.fillRect(0, 5, 256, 1.5); px.fillRect(5, 0, 1.5, 256);   // groove + lit edge
    px.strokeStyle = 'rgba(0,0,0,.35)'; px.lineWidth = 2; px.strokeRect(30, 30, 196, 196); px.strokeStyle = 'rgba(190,215,235,.18)'; px.lineWidth = 1; px.strokeRect(32, 32, 192, 192);       // inset panel
    [[18, 18], [238, 18], [18, 238], [238, 238]].forEach(function (q) { px.fillStyle = '#12171c'; px.beginPath(); px.arc(q[0], q[1], 4, 0, 7); px.fill(); px.fillStyle = 'rgba(200,220,240,.5)'; px.beginPath(); px.arc(q[0] - 1, q[1] - 1, 1.6, 0, 7); px.fill(); });
    var ptx = new THREE.CanvasTexture(pc); ptx.wrapS = ptx.wrapT = THREE.RepeatWrapping; ptx.anisotropy = 4; if (THREE.sRGBEncoding) ptx.encoding = THREE.sRGBEncoding;
    var fm2 = floor.clone(); fm2.map = ptx; fm2.color.set(0xffffff); fm2.needsUpdate = true;
    var gal = new THREE.Mesh(ggeo, fm2); gal.userData.v8Skip = true; gal.rotation.x = -Math.PI / 2; gal.position.y = 0.0; g.add(gal);
    ring(GI + 0.9, 0.012, 0.025, teal); ring(10.2, 0.012, 0.025, teal);                      // lit inlay rings at the inner and outer edge of the deck
    ring(GI + 0.08, 1.05, 0.04, bronze); ring(GI + 0.08, 0.55, 0.025, teal);
    for (i = 0; i < 36; i++) { var ap = i / 36 * Math.PI * 2, po = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), steel); po.position.set(Math.cos(ap) * (GI + 0.08), 0.52, Math.sin(ap) * (GI + 0.08)); g.add(po); }
    // outer wall (θ from +z: the doorway gap faces +z), light bands, ceiling
    // Nov 28 (user: "make this whole room feel like a biotech monitoring room"; friendly, NOT Borg/Yuuzhan Vong/Collectors): smooth graphite wall,
    // grown-tissue ribbed pilasters, two tiers of live monitor panels (canvas), glowing organic interface pods on a ledge
    var wallM = mat(0x050607, 0.3, 0.6); wallM.userData.v8Skip = true;
    [0.108, Math.PI + 0.108].forEach(function (t0) { var wall = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, WH, 48, 1, true, t0, Math.PI - 0.216), wallM); wall.userData.v8Skip = true; wall.position.y = WH / 2; g.add(wall); });   // Nov 28: two arcs, doorways at +Z (stairs) and -Z (lower hall)
    [[0.12, amberB], [1.12, amberB], [9.1, white]].forEach(function (q) { [0.108, Math.PI + 0.108].forEach(function (t0) { var b = new THREE.Mesh(new THREE.CylinderGeometry(WR - 0.04, WR - 0.04, 0.07, 48, 1, true, t0, Math.PI - 0.216), q[1]); b.position.y = q[0]; g.add(b); }); });
    (function () {
      var NB = 22, TH0 = 0.3, SPAN = Math.PI * 2 - 0.6, DT = SPAN / NB, R = WR - 0.06, k, i;
      // ledge round the wall
      [-Math.PI / 2 + 0.108, Math.PI / 2 + 0.108].forEach(function (a0) { var led = new THREE.Mesh(new THREE.RingGeometry(WR - 0.7, WR - 0.1, 48, 1, a0, Math.PI - 0.216), steel.clone()); led.material.side = THREE.DoubleSide; led.userData.v8Skip = true; led.rotation.x = -Math.PI / 2; led.position.y = 1.05; /* Nov 28: floating slab removed (user) */ });   // Nov 28: was a CLOSED cylinder = a full disc over the floor + pit (user: 'no need to cover the bottom layer'); now a 0.6 m ledge ring
      // Dec 9 (user: "swap for tubes"): the 22 ribbed pilasters are now glass book-transport tubes. Each carries one capsule (amber book inside) gliding between its
      // bronze terminal collars; one instanced glass tube + one instanced collar set + two instanced capsule parts (4 draw calls). Slot 11 stays empty (north doorway).
      var glassT = new THREE.MeshStandardMaterial({ color: 0x8fc4d4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }); glassT.userData.v8Skip = true;
      var TUBE_R = 0.2, M = new THREE.Matrix4(), tubeSlots = [];
      for (i = 0; i <= NB; i++) if (i !== 11) tubeSlots.push(i);
      var NT = tubeSlots.length, tubes = new THREE.InstancedMesh(new THREE.CylinderGeometry(TUBE_R, TUBE_R, WH, 14, 1, true), glassT, NT), COL_Y = [0.2, 2.3, 4.7, 7.0, 9.2], colls = new THREE.InstancedMesh(new THREE.CylinderGeometry(TUBE_R + 0.07, TUBE_R + 0.07, 0.14, 14), bronze, NT * COL_Y.length), ci = 0, tpos = [];
      tubeSlots.forEach(function (sl, n) { var ta = TH0 + sl * DT, px = Math.sin(ta) * (WR - 0.2), pz = Math.cos(ta) * (WR - 0.2); tpos.push([px, pz]); M.makeTranslation(px, WH / 2, pz); tubes.setMatrixAt(n, M);
        COL_Y.forEach(function (cy) { M.makeTranslation(px, cy, pz); colls.setMatrixAt(ci++, M); }); });
      tubes.userData.v8Skip = true; tubes.userData.wfBody = true; tubes.renderOrder = 2; colls.userData.v8Skip = true; g.add(tubes); g.add(colls);
      var capB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 12), steel, NT), bookM = new THREE.MeshStandardMaterial({ color: 0x0a1330, roughness: 0.5, metalness: 0.3, emissive: 0x2f8bff, emissiveIntensity: 0.9 }), capK = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.22, 0.05), bookM, NT);
      capB.userData.v8Skip = capK.userData.v8Skip = true; capB.frustumCulled = capK.frustumCulled = false; g.add(capB); g.add(capK);
      var TU = [], qI = new THREE.Quaternion(), pP = new THREE.Vector3(), sS = new THREE.Vector3(1, 1, 1);
      window.__coreTubes = { update: function (T) { for (var n = 0; n < NT; n++) {
        var ph = n * 1.7, sp = 0.09 + (n % 5) * 0.025, u = 0.5 - 0.5 * Math.cos(T * sp * 6.283 + ph);   // eased ping-pong between terminals (dwells at the ends)
        u = u * u * (3 - 2 * u); TU[n] = u; var y = 0.55 + (WH - 1.1) * u; pP.set(tpos[n][0], y, tpos[n][1]); M.compose(pP, qI, sS); capB.setMatrixAt(n, M);
        var a = Math.atan2(tpos[n][0], tpos[n][1]); qI.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); pP.y = y; M.compose(pP, qI, sS); capK.setMatrixAt(n, M); qI.set(0, 0, 0, 1); }
        capB.instanceMatrix.needsUpdate = true; capK.instanceMatrix.needsUpdate = true; } };
      /* Dec 10 (user idea): a small wheeled intake bot waits at the foot of one book tube, takes the capsule's book when it lands, rolls to the walkway edge, reaches across the gap and
         hands it to the digester (a microwave-style box beside the vat); the box glows, a pulse runs down a conduit into the vat and the brain's heartbeat lifts. ~8 draw calls, no collision (the walkway is clamped clear of it). */
      (function () {
        var SL = 5, NS = tubeSlots.indexOf(SL), dx = tpos[NS][0] / Math.hypot(tpos[NS][0], tpos[NS][1]), dz = tpos[NS][1] / Math.hypot(tpos[NS][0], tpos[NS][1]), rot = Math.atan2(-dx, -dz);
        function mergeG(list) { var nv = 0, o2 = 0, pa = [], na = []; list.forEach(function (q) { q = q.index ? q.toNonIndexed() : q; pa.push(q.attributes.position.array); na.push(q.attributes.normal.array); nv += q.attributes.position.count; });
          var P = new Float32Array(nv * 3), N2 = new Float32Array(nv * 3); pa.forEach(function (a, k) { P.set(a, o2 * 3); N2.set(na[k], o2 * 3); o2 += a.length / 3; }); var m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); return m; }
        function mk(geo, m) { var o3 = new THREE.Mesh(geo, m); o3.userData.v8Skip = true; o3.userData.noCollide = true; o3.userData.wfNoBatch = true; return o3; }
        var metal = new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide }), neon = new THREE.MeshBasicMaterial({ color: 0x4fa8ff, fog: false, toneMapped: false }), glowM = new THREE.MeshBasicMaterial({ color: 0x1646ff, fog: false, toneMapped: false });
        // bot (local +z = forward)
        var bb = new THREE.Group(); var bg = [new THREE.BoxGeometry(0.46, 0.26, 0.56)]; bg[0].translate(0, 0.3, 0);
        [-1, 1].forEach(function (sx) { [-0.2, 0.2].forEach(function (zz) { var w = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12); w.rotateZ(Math.PI / 2); w.translate(sx * 0.27, 0.11, zz); bg.push(w); }); });
        var mast = new THREE.BoxGeometry(0.1, 0.34, 0.1); mast.translate(0, 0.6, -0.15); bg.push(mast);
        bb.add(mk(mergeG(bg), metal)); var st = mk(new THREE.BoxGeometry(0.48, 0.03, 0.58), neon); st.position.y = 0.4; bb.add(st);
        var arm = new THREE.Group(); arm.position.set(0, 0.62, 0.0); var al = mk(new THREE.BoxGeometry(0.06, 0.06, 1), metal); al.position.z = 0.5; arm.add(al);
        var book = mk(new THREE.BoxGeometry(0.17, 0.05, 0.23), glowM); book.position.set(0, 0.07, 1.0); arm.add(book); bb.add(arm); g.add(bb);
        // digester box beside the vat, on a bracket over the gap, door facing the walkway
        var bx = new THREE.Group(), BR = 6.15, BY = 0.85; bx.position.set(dx * BR, BY, dz * BR); bx.rotation.y = Math.atan2(dx, dz);
        var bodyG = [new THREE.BoxGeometry(1.0, 0.62, 0.72)]; var br = new THREE.CylinderGeometry(0.1, 0.14, 1.6, 8); br.translate(0, -1.1, -0.1); bodyG.push(br);
        bx.add(mk(mergeG(bodyG), metal)); var door = mk(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ color: 0x1646ff, fog: false, toneMapped: false })); door.position.set(-0.08, 0.02, 0.365); bx.add(door); g.add(bx);
        var conduit = mk(new THREE.CylinderGeometry(0.07, 0.07, BR - CR - 0.2, 8), glowM); conduit.rotation.z = Math.PI / 2; conduit.rotation.y = -Math.atan2(dz, dx); conduit.position.set(dx * (BR + CR + 0.2) / 2 + 0, BY + 0.1, dz * (BR + CR + 0.2) / 2); g.add(conduit);
        var pulse = mk(new THREE.SphereGeometry(0.11, 10, 8), neon); g.add(pulse);
        var R0 = 9.55, R1 = 7.75, state = 0, t0 = 0, last = 0;
        function setPos(r) { bb.position.set(dx * r, 0.0, dz * r); bb.rotation.y = rot; }
        setPos(R0); arm.scale.set(1, 1, 0.001); pulse.visible = false; book.visible = false;
        window.__coreBot = { update: function (T) { var u = TU[NS] || 0, el = T - t0, k;
          if (state === 0) { if (u < 0.03 && T - last > 6) { state = 1; t0 = T; } }                                     // wait for the capsule to land
          else if (state === 1) { book.visible = el > 0.5; arm.scale.z = Math.max(0.001, Math.min(el / 0.5, 1) * 0.0 + 0.001); if (el > 1.0) { state = 2; t0 = T; } }   // take the book
          else if (state === 2) { k = Math.min(el / 1.5, 1); setPos(R0 + (R1 - R0) * k); if (k >= 1) { state = 3; t0 = T; } }                                   // roll in
          else if (state === 3) { k = Math.min(el / 1.0, 1); arm.scale.z = 0.001 + k * 1.15; if (k >= 1) { state = 4; t0 = T; book.visible = false; } }       // reach across and hand over
          else if (state === 4) { door.material.color.setHex(el % 0.3 < 0.15 ? 0x9fd4ff : 0x1646ff); arm.scale.z = Math.max(0.001, 1.15 - el * 1.6); pulse.visible = el > 0.6; k = Math.max(0, Math.min((el - 0.6) / 1.2, 1)); pulse.position.set(dx * (BR - 0.3 - k * (BR - CR - 0.3)), BY + 0.1, dz * (BR - 0.3 - k * (BR - CR - 0.3))); if (el > 1.9) { pulse.visible = false; window.__coreBoost = performance.now() + 1800; door.material.color.setHex(0x1646ff); state = 5; t0 = T; } }   // digest → into the vat
          else if (state === 5) { arm.scale.z = 0.001; k = Math.min(el / 1.5, 1); setPos(R1 + (R0 - R1) * k); if (k >= 1) { state = 0; last = T; } } } };
      }());
      // glowing organic interface pods (squashed ellipsoids on the ledge) – soft translucent green, pulse with the same heartbeat
      var podM = new THREE.MeshStandardMaterial({ color: 0x0a1330, roughness: 0.3, metalness: 0.5, emissive: 0x2f8bff, emissiveIntensity: 0.7, transparent: true, opacity: 0.88 }); podM.userData.v8Skip = true; window.__corePod = podM;
      var pg = new THREE.SphereGeometry(0.3, 14, 10); pg.scale(1.5, 0.5, 0.8);
      var pods = new THREE.InstancedMesh(pg, podM, NB), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
      for (i = 0; i < NB; i++) { var tb = TH0 + (i + 0.5) * DT; E.set(0, tb, 0); Q.setFromEuler(E); P.set(Math.sin(tb) * (WR - 0.45), 1.18, Math.cos(tb) * (WR - 0.45)); M.compose(P, Q, (i === 10 || i === 11) ? new THREE.Vector3(0, 0, 0) : S); pods.setMatrixAt(i, M); }
      pods.userData.v8Skip = true; /* pods sat on the removed ledge */
      // live monitor textures: 6 kinds, shared by both tiers
      var TW = 256, TX = [], CV = [], kind;
      for (kind = 0; kind < 6; kind++) { var cv = document.createElement('canvas'); cv.width = cv.height = TW; var tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.repeat.x = -1; tx.offset.x = 1; TX.push(tx); CV.push(cv); }
      var NAMES = ['NEURAL ACTIVITY', 'VITALS · PULSE', 'NEURAL FLUX', 'PERFUSATE CHEM', 'PERFUSION SCAN', 'SYNAPSE MAP'];
      var SCR = [], MODE = [0, 0, 0, 0, 0, 0], DETAIL = [['SPIKE RATE 38 Hz', 'CORTEX LINK ACTIVE'], ['BEAT PUSHED +25%', 'PACER OVERRIDE ON'], ['FLUX GRID LOCKED', 'PATTERN STORED'], ['PERFUSATE FLUSH', 'LINES CLEARED'], ['SWEEP 4 CONTACTS', 'ALL INSIDE VAT'], ['SYNAPSE BURST', 'NODES FIRED']],
        DETAIL2 = ['ZAPPING THE BRAIN', 'HEART BOOST 6 s', 'LOGGED TO CORE', 'FLOW RESTORED', 'NO INTRUDERS', 'ARCS TO THE BRAIN'];
      function frame(c, kind, t) {
        c.fillStyle = '#071017'; c.fillRect(0, 0, TW, TW);
        var gr = c.createLinearGradient(0, 0, 0, TW); gr.addColorStop(0, 'rgba(40,120,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, TW, TW);
        c.strokeStyle = 'rgba(125,205,255,.55)'; c.lineWidth = 3; c.strokeRect(4, 4, TW - 8, TW - 8);
        c.strokeStyle = 'rgba(125,205,255,.18)'; c.lineWidth = 1; for (var q = 1; q < 6; q++) { c.beginPath(); c.moveTo(14, 36 + q * 34); c.lineTo(TW - 14, 36 + q * 34); c.stroke(); }
        c.fillStyle = '#bfe6ff'; c.font = '600 15px monospace'; c.fillText(NAMES[kind], 14, 26);
        c.fillStyle = (Math.floor(t * 2) % 2) ? '#7dd8ff' : '#103a7a'; c.beginPath(); c.arc(TW - 20, 21, 5, 0, 7); c.fill();
      }
      function draw(kind, t) {
        var c = CV[kind].getContext('2d'), x, y, j; frame(c, kind, t);
        if (kind === 0) { for (j = 0; j < 4; j++) { c.strokeStyle = ['#7dd8ff', '#5fc4ff', '#6fd0ff', '#dff0ff'][j]; c.lineWidth = 2; c.beginPath(); for (x = 14; x < TW - 14; x += 4) { y = 70 + j * 44 + Math.sin(x * 0.07 + t * 3 + j * 1.7) * 10 * (0.6 + 0.4 * Math.sin(x * 0.02 + t + j)) + Math.sin(x * 0.31 + t * 7 + j) * 4; x === 14 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } }
        else if (kind === 1) { c.strokeStyle = '#8fd8ff'; c.lineWidth = 2.5; c.beginPath(); for (x = 14; x < TW - 14; x += 2) { var u = (((x / TW * 3 - t * 0.9) % 1) + 1) % 1; y = 140 - 62 * Math.exp(-Math.pow((u - 0.3) / 0.012, 2)) + 14 * Math.exp(-Math.pow((u - 0.2) / 0.03, 2)) + 12 * Math.exp(-Math.pow((u - 0.5) / 0.05, 2)); x === 14 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.fillStyle = '#dff0ff'; c.font = '700 38px monospace'; c.fillText('62', 22, 214); c.font = '600 14px monospace'; c.fillStyle = '#7dd8ff'; c.fillText('BPM  ·  STABLE', 84, 212); }
        else if (kind === 2) { for (var gi = 0; gi < 12; gi++) for (var gj = 0; gj < 9; gj++) { var v = (Math.sin(gi * 0.7 + t * 1.3) + Math.sin(gj * 0.9 - t * 1.7) + Math.sin((gi + gj) * 0.5 + t)) / 3; c.fillStyle = 'hsla(' + (215 - v * 25) + ',90%,' + (30 + v * 25) + '%,' + (0.55 + v * 0.4) + ')'; c.fillRect(16 + gi * 19, 44 + gj * 19, 16, 16); } c.fillStyle = '#bfe6ff'; c.font = '600 13px monospace'; c.fillText('ACTIVITY  NOMINAL', 16, 236); }
        else if (kind === 3) { var L = ['pH 7.41', 'O2  94%', 'GLU 5.2', 'TEMP 37.0', 'FLOW 0.8']; for (j = 0; j < 5; j++) { var f = 0.62 + 0.18 * Math.sin(t * 0.4 + j * 1.3); c.fillStyle = '#bfe6ff'; c.font = '600 13px monospace'; c.fillText(L[j], 16, 66 + j * 36); c.fillStyle = 'rgba(125,205,255,.18)'; c.fillRect(104, 53 + j * 36, 134, 12); c.fillStyle = j === 3 ? '#a8d4ff' : '#4aa8ff'; c.fillRect(104, 53 + j * 36, 134 * f, 12); } }
        else if (kind === 4) { c.strokeStyle = 'rgba(125,205,255,.4)'; c.lineWidth = 1.5; for (j = 1; j <= 4; j++) { c.beginPath(); c.arc(128, 142, j * 24, 0, 7); c.stroke(); } var an = t * 1.4; c.strokeStyle = 'rgba(150,215,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(128, 142); c.lineTo(128 + Math.cos(an) * 96, 142 + Math.sin(an) * 96); c.stroke(); for (j = 0; j < 7; j++) { var ba = j * 2.1 + 0.5, br = 26 + (j * 37) % 62; c.fillStyle = 'rgba(125,205,255,' + (0.4 + 0.5 * Math.max(0, Math.sin(an - ba))) + ')'; c.beginPath(); c.arc(128 + Math.cos(ba) * br, 142 + Math.sin(ba) * br, 4, 0, 7); c.fill(); } }
        else { var N = []; for (j = 0; j < 14; j++) N.push([40 + (j * 53) % 180 + Math.sin(t * 0.5 + j) * 6, 60 + (j * 71) % 150 + Math.cos(t * 0.6 + j * 1.3) * 6]); c.lineWidth = 1; for (j = 0; j < 14; j++) for (var m = j + 1; m < 14; m++) { var dd = Math.hypot(N[j][0] - N[m][0], N[j][1] - N[m][1]); if (dd < 72) { c.strokeStyle = 'rgba(125,205,255,' + (0.5 - dd / 160) + ')'; c.beginPath(); c.moveTo(N[j][0], N[j][1]); c.lineTo(N[m][0], N[m][1]); c.stroke(); } } for (j = 0; j < 14; j++) { c.fillStyle = Math.sin(t * 2 + j * 2.3) > 0.7 ? '#e8f4ff' : '#4aa8ff'; c.beginPath(); c.arc(N[j][0], N[j][1], 4, 0, 7); c.fill(); } }
        if (MODE[kind]) { c.fillStyle = 'rgba(4,14,40,.78)'; c.fillRect(8, 168, TW - 16, 80); c.strokeStyle = 'rgba(95,196,255,.8)'; c.lineWidth = 1.5; c.strokeRect(8, 168, TW - 16, 80);
          c.fillStyle = '#dff0ff'; c.font = '700 15px monospace'; c.fillText(DETAIL[kind][MODE[kind] - 1], 16, 192); c.font = '600 12px monospace'; c.fillStyle = '#8fc8ff'; c.fillText(DETAIL2[kind], 16, 214); c.fillText('TAP AGAIN: ' + (MODE[kind] >= 2 ? 'CLOSE' : 'MORE'), 16, 236); }
        TX[kind].needsUpdate = true;
      }
      for (kind = 0; kind < 6; kind++) draw(kind, 0);
      // panels: tier A 1.5–3.3, tier B 3.9–5.9; every second bay of tier B is a tall ticker strip higher up
      var pw = DT * 0.8, panelBy = [[], [], [], [], [], []];
      for (i = 0; i < NB; i++) {
        if (i === 10 || i === 11) continue;      /* north doorway */
        var t0 = TH0 + i * DT + (DT - pw) / 2;
        [[0.15, 2.1, i % 6], [2.4, 2.1, (i + 2) % 6], [4.65, 2.1, (i + 4) % 6], [6.9, 2.1, (i + 1) % 6]].forEach(function (p) {   /* Dec 10 (user): four tiers = full wall height, each panel ~square so the 256px screens are not stretched */ var pg = new THREE.CylinderGeometry(R, R, p[1], 6, 1, true, t0, pw); pg.translate(0, p[0] + p[1] / 2, 0); panelBy[p[2]].push(pg.toNonIndexed()); });
      }
      /* Dec 9: the 40 panels are merged per screen texture (6 draw calls, was 40) */
      panelBy.forEach(function (list, ti) { var nv = 0, o = 0; list.forEach(function (gg) { nv += gg.attributes.position.count; }); var pa = new Float32Array(nv * 3), na = new Float32Array(nv * 3), ua = new Float32Array(nv * 2);
        list.forEach(function (gg) { pa.set(gg.attributes.position.array, o * 3); na.set(gg.attributes.normal.array, o * 3); ua.set(gg.attributes.uv.array, o * 2); o += gg.attributes.position.count; });
        var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(na, 3)); mg.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
        var pm = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: TX[ti], color: 0x7a7a7a, side: THREE.DoubleSide, toneMapped: false, fog: false })); pm.userData.v8Skip = true; pm.userData.screenKind = ti; SCR.push(pm); g.add(pm); });
      // Dec 10 (user): no round recessed lights — curved rectangular light strips that follow the wall circle, one per bay, merged into ONE mesh, blue-white
      (function () { var gs = [], nv = 0, o = 0, q; for (i = 0; i < NB; i += 1) { if (i === 10 || i === 11) continue; var cg2 = new THREE.CylinderGeometry(WR - 0.3, WR - 0.3, 0.26, 10, 1, true, TH0 + i * DT + DT * 0.1, DT * 0.8).toNonIndexed(); cg2.translate(0, 7.6, 0); gs.push(cg2); nv += cg2.attributes.position.count; }
        var pa = new Float32Array(nv * 3); gs.forEach(function (gg) { pa.set(gg.attributes.position.array, o * 3); o += gg.attributes.position.count; }); var mg2 = new THREE.BufferGeometry(); mg2.setAttribute('position', new THREE.BufferAttribute(pa, 3));
        var lm = new THREE.Mesh(mg2, new THREE.MeshBasicMaterial({ color: 0x9fd4ff, side: THREE.DoubleSide, fog: false, toneMapped: false })); lm.userData.v8Skip = true; lm.userData.noCollide = true; lm.userData.wfNoBatch = true; lm.name = 'CoreLightStrips'; g.add(lm); }());
      var last = 0;
      AFRAME.registerComponent('wf-core-displays', { tick: function (t) {
        var T = t / 1000, step = MOB ? 130 : 80; if (t - last < step) return; last = t; var n = Math.floor(t / step);
        draw(n % 2 === 0 ? 0 : 1, T); if (n % 4 === 0) draw(2 + (Math.floor(n / 4) % 4), T);
        if (window.__corePod) window.__corePod.emissiveIntensity = 0.55 + 0.4 * Math.pow(Math.max(0, Math.sin(2.6 * T)), 3);
      } });
      /* Dec 10 (user): the screens are the interface. Tap one: it opens a detail readout (tap again: more, again: close) and acts on the brain — neural screens zap it, vitals boost the heartbeat. */
      (function () {
        var rc = new THREE.Raycaster(), ndc = new THREE.Vector2(), d0 = null;
        function cv() { return sc.canvas; }
        function go() { var c = cv(); if (!c) return; c.addEventListener('pointerdown', function (e) { d0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
          c.addEventListener('pointerup', function (e) { if (!d0 || e.target !== c) return; var mv = Math.hypot(e.clientX - d0.x, e.clientY - d0.y), dt = performance.now() - d0.t; d0 = null; if (mv > 10 || dt > 380) return;
            var r = c.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, sc.camera); rc.far = 14;
            var h = rc.intersectObjects(SCR, false)[0]; if (!h) return; var k = h.object.userData.screenKind; MODE[k] = (MODE[k] + 1) % 3; draw(k, performance.now() / 1000);
            var bm = document.querySelector('#brain'), bc = bm && bm.components && bm.components['brain-mesh'];
            if (MODE[k] === 1) { if ((k === 0 || k === 2 || k === 5) && bc && bc.strike) { try { bc.strike(); } catch (x) {} } if (k === 1) window.__coreBoost = performance.now() + 6000; if (window.WF_LIFE && WF_LIFE.toast) WF_LIFE.toast(NAMES[k] + ' · ' + DETAIL[k][0]); }
            if (MODE[k]) setTimeout(function () { if (MODE[k]) { MODE[k] = 0; draw(k, performance.now() / 1000); } }, 12000); }); }
        if (sc.canvas) go(); else sc.addEventListener('render-target-loaded', go); }());
      sc.setAttribute('wf-core-displays', '');
    })();
    // Nov 27 (user: the lower deck should have a glass viewing area up into the Library): solid centre disc round the chamber, glass annulus out to the wall, the Library (shelves, dome, lamps) visible above
    (function () {
      var seg = MOB ? 72 : 128, gm = new THREE.MeshStandardMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
      var gl = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.6, seg), gm); gl.rotation.x = Math.PI / 2; gl.position.y = WH; gl.userData.v8Skip = true; g.add(gl);   // Nov 28: glass = the hole over the chamber (looks up at the Library + brain)
      /* Dec 10 (user): the hole in the ceiling looks up into the Library THROUGH rippling blue water: tinted blended plane + moving caustic lines + a wavy edge glow (one draw call). */
      var wm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform float uT; varying vec2 vP; float cau(vec2 p, float t){ float a = sin(p.x * 1.9 + t * .8 + sin(p.y * 1.3 + t * .5) * 1.6) + sin(p.y * 2.3 - t * .7 + sin(p.x * 1.5 - t * .4) * 1.4) + sin((p.x * .8 + p.y) * 1.6 + t * .9); return pow(1. - abs(sin(a * 1.4)), 6.); } void main(){ vec2 p = vP; float c = cau(p, uT) * .7 + cau(p * 1.7 + 3., uT * 1.3) * .5; float r = length(p) / " + (CR + 0.6).toFixed(2) + "; float rim = smoothstep(.75, 1., r); vec3 deep = vec3(.02, .1, .55), hi = vec3(.45, .8, 1.); gl_FragColor = vec4(mix(deep, hi, clamp(c, 0., 1.)) + hi * rim * .35, .34 + .4 * clamp(c, 0., 1.) + .25 * rim); }' });
      var wp = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.6, seg), wm); wp.rotation.x = Math.PI / 2; wp.position.y = WH - 0.12; wp.userData.v8Skip = true; wp.userData.noCollide = true; wp.userData.wfNoBatch = true; wp.renderOrder = 5; g.add(wp); window.__coreWater = wm;
      /* Dec 10 (user sketch): the ceiling is a reverse staircase — three stepped rings narrowing down to a collar round the glass, so the Core reads as carrying the Library's load. Jet-black, bolted, blue light line on each riser. */
      (function () { var blk = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.5, metalness: 0.65, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ color: 0x4f9bff, fog: false, toneMapped: false, side: THREE.DoubleSide }), rs = [9.4, 8.0, 6.7, CR + 0.6], dy = 1.1, k2;
        function add(m, o) { o.userData.v8Skip = true; o.userData.noCollide = true; o.userData.wfNoBatch = true; g.add(o); return o; }
        for (k2 = 0; k2 < 3; k2++) { var yb = WH - dy * (k2 + 1), ro = rs[k2], ri = rs[k2 + 1];
          var rz = new THREE.Mesh(new THREE.CylinderGeometry(ro, ro, dy, seg, 1, true), blk); rz.position.y = yb + dy / 2; add(blk, rz);                    // riser (outer face of the step)
          var un = new THREE.Mesh(new THREE.RingGeometry(ri, ro, seg, 1), blk); un.rotation.x = Math.PI / 2; un.position.y = yb; add(blk, un);                  // underside of the step
          var ln = new THREE.Mesh(new THREE.TorusGeometry(ro - 0.04, 0.028, 6, seg), lit); ln.rotation.x = Math.PI / 2; ln.position.y = yb + 0.06; add(lit, ln);   // blue light line on the lip
          var rb = new THREE.Mesh(new THREE.TorusGeometry(ri + 0.12, 0.05, 6, seg), blk); rb.rotation.x = Math.PI / 2; rb.position.y = yb - 0.02; add(blk, rb); }                // rolled edge hint
        var ci = rs[3], cl = new THREE.Mesh(new THREE.CylinderGeometry(ci, ci, dy * 3, seg, 1, true), blk); cl.position.y = WH - dy * 1.5; add(blk, cl);              // collar to the glass
        var bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 6), new THREE.MeshStandardMaterial({ color: 0x9aa6b4, metalness: 0.8, roughness: 0.35 }), 3 * 48), bm = new THREE.Matrix4(), bi = 0, bq = new THREE.Quaternion();
        for (k2 = 0; k2 < 3; k2++) for (i = 0; i < 48; i++) { var ba = i / 48 * Math.PI * 2, rr = (rs[k2] + rs[k2 + 1]) / 2; bm.makeTranslation(Math.cos(ba) * rr, WH - dy * (k2 + 1) - 0.02, Math.sin(ba) * rr); bolts.setMatrixAt(bi++, bm); }
        add(null, bolts); }());
      var fgeo = new THREE.RingGeometry(CR + 0.6, WR, seg, 6), fuv = fgeo.attributes.uv, fi; for (fi = 0; fi < fuv.count; fi++) fuv.setXY(fi, (fi % (seg + 1)) / seg * 36, Math.floor(fi / (seg + 1)) / 6 * 2);   // Nov 28: polar plates (36 round x 2 rows) so the seams run radial + concentric like the room
      var fmat = fm2.clone(); fmat.color.set(0x050506); fmat.roughness = 0.6; fmat.metalness = 0.3; if (fmat.map) fmat.map = null; if (fmat.emissive) fmat.emissive.set(0x000000);   /* Dec 10 (user): jet-black underside whatever the Library colour */ fmat.side = THREE.DoubleSide; fmat.needsUpdate = true;
      var fl = new THREE.Mesh(fgeo, fmat); fl.userData.v8Skip = true; fl.rotation.x = Math.PI / 2; fl.position.y = WH; g.add(fl);   // solid Library floor underside round it
      [0, Math.PI].forEach(function (t) { var lt = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, WH - 2.9, 16, 1, true, t - 0.108, 0.216), wallM); lt.userData.v8Skip = true; lt.position.y = 2.9 + (WH - 2.9) / 2; g.add(lt);
        /* Nov 28 (user: gaps all over): close the doorway reveal — jambs, soffit and a back plate in front of the door so no void shows round the frame */
        var jm = wallM.clone(); jm.side = THREE.DoubleSide; jm.userData.v8Skip = true; var sg2 = Math.cos(t) > 0 ? 1 : -1;
        [-1.08, 1.08].forEach(function (jx) { var j = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.9), jm); j.rotation.y = Math.PI / 2; j.position.set(jx, 1.45, sg2 * 10.55); j.userData.v8Skip = true; g.add(j); });
        var sf = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.0), jm); sf.rotation.x = Math.PI / 2; sf.position.set(0, 2.9, sg2 * 10.55); sf.userData.v8Skip = true; g.add(sf); });   // lintels over both doorways
      var k; for (k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(WR - CR - 0.6, 0.08, 0.14), steel); sp.position.set(Math.cos(a) * (CR + 0.6 + WR) / 2, WH, Math.sin(a) * (CR + 0.6 + WR) / 2); sp.rotation.y = -a; g.add(sp); }
      ring(WR - 0.1, WH, 0.1, steel);
      var UH = 5.4, UY = WH + 0.15;                               // the Library above: shelved wall, dome, lamps
      var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; var cx = cv.getContext('2d'); cx.fillStyle = '#7a3e16'; cx.fillRect(0, 0, 1024, 256);
      var pal = ['#f0961a', '#c87533', '#e08a2c', '#b5651d', '#ffb040', '#8a4a18', '#d9792a'], sh, x2, r2 = 7;
      for (sh = 0; sh < 5; sh++) { var by = 18 + sh * 48; cx.fillStyle = '#3a1c08'; cx.fillRect(0, by + 38, 1024, 6); x2 = 0; while (x2 < 1024) { var w = 6 + (r2 = (r2 * 9301 + 49297) % 233280) / 233280 * 10, h = 24 + (r2 % 14); cx.fillStyle = pal[r2 % pal.length]; cx.fillRect(x2, by + 38 - h, w, h); x2 += w + 1; } }
      for (x2 = 0; x2 < 1024; x2 += 128) { cx.fillStyle = '#ffb040'; cx.fillRect(x2, 0, 5, 256); }
      var tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(2, 1);
      var lw = new THREE.Mesh(new THREE.CylinderGeometry(WR - 0.2, WR - 0.2, UH, seg, 1, true), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, color: 0xffd9b0 })); lw.position.y = UY + UH / 2; lw.userData.v8Skip = true; g.add(lw);
      var dc = document.createElement('canvas'); dc.width = dc.height = 256; var dx = dc.getContext('2d'); dx.fillStyle = '#0a1424'; dx.fillRect(0, 0, 256, 256); for (k = 0; k < 160; k++) { dx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')'; dx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
      var dm = new THREE.Mesh(new THREE.SphereGeometry(WR - 0.2, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc), side: THREE.BackSide })); dm.position.y = UY + UH; dm.scale.y = 0.55; dm.userData.v8Skip = true; g.add(dm);
      var rl = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.07, 6, seg), new THREE.MeshBasicMaterial({ color: 0xeaf4ff })); rl.rotation.x = Math.PI / 2; rl.position.y = UY + UH - 0.2; g.add(rl);
      var ul = new THREE.PointLight(0x4fa8ff, 1.2, 18, 1.6); ul.position.set(0, UY + 3, 0); g.add(ul);
    })();
    ring(8.4, WH - 0.1, 0.07, white); ring(CR + 0.5, WH - 0.1, 0.06, teal);
    [[0, 8, 0x2dff7a, 2.2, 9, 5.5], [0, -2.5, 0x3fb8ff, 5, 12, 0], [7.4, 2.6, 0xd8e8ff, 4, 13, 0], [-7.4, 2.6, 0xd8e8ff, 4, 13, 0], [0, 2.6, 7.4, 0xd8e8ff, 4, 13, 0], [0, 2.6, -7.4, 0xd8e8ff, 4, 13, 0]];
    var LT = [[0, 5.5, 0, 0x58d8ff, 2.6, 10], [0, 3.0, 0, 0x4fa8ff, 1.8, 9], [0, -2.8, 0, 0x3fb8ff, 5, 12], [7.4, 2.4, 0, 0xd8e8ff, 4, 14], [-7.4, 2.4, 0, 0xd8e8ff, 4, 14], [0, 2.4, 7.4, 0xd8e8ff, 4, 14], [0, 2.4, -7.4, 0xd8e8ff, 4, 14]];
    LT.forEach(function (q) { var l = new THREE.PointLight(q[3], q[4], q[5], 1.6); l.position.set(q[0], q[1], q[2]); g.add(l); });
    g.add(new THREE.HemisphereLight(0x4a5060, 0x050607, 0.26));
    // brain (a-entity placed in the HTML at y 5.55) + eels
    var br = document.getElementById('brain'); if (br && AFRAME.components['brain-mesh']) br.setAttribute('brain-mesh', { detail: MOB ? 'low' : 'high' });
    /* Dec 9 (user): eels removed on both levels to save draw calls (eels(sc) kept below, uncalled) */
    if (window.WAYFARER.halcyon && window.WAYFARER.halcyon.leads) window.WAYFARER.halcyon.leads(g, { MOB: MOB });   // electrode / perfusion / suspension leads around the locked brain
    if (window.WAYFARER.halcyon && window.WAYFARER.halcyon.life) window.__coreLife = window.WAYFARER.halcyon.life(g, { MOB: MOB, GI: GI });   // Halcyon Phase 3: life-support equipment ring (solid, merged per material)
    // keep the player off the pit: inner rail r 5.8
    AFRAME.registerComponent('wf-core-clamp', { tick: function () { try { var cm0 = document.getElementById('cam'), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(); cm0.object3D.getWorldPosition(v0); (window.WAYFARER.signs || []).forEach(function (sg0) { sg0.getWorldPosition(v1); sg0.material.opacity = Math.max(0.06, Math.min(1, 1.3 - v0.distanceTo(v1) / 9)); }); } catch (e0) {}   /* Nov 29 (user: door sign too visible through the Core glass): signs fade with distance on this page */
      var pl = document.getElementById('player'); if (!pl || window.WAYFARER.frozen) return; var cam = document.getElementById('cam'), wp = new THREE.Vector3(); cam.object3D.getWorldPosition(wp); var r = Math.hypot(wp.x, wp.z); var RDS = window.WAYFARER.roomDoors || {}, sg = wp.z >= 0 ? 1 : -1, RD = RDS[sg > 0 ? 'core' : 'corenorth']; if (RD && Math.abs(wp.z) > 7.8 && Math.abs(wp.x) < 1.7) RD.open();   /* walk up to an exit and it opens */
      var sol = window.WAYFARER.coreSolids; if (sol) for (var si = 0; si < sol.length; si++) { var dx = wp.x - sol[si].x, dz = wp.z - sol[si].z, dd = Math.hypot(dx, dz); if (dd < sol[si].r && dd > 1e-4) { pl.object3D.position.x += dx / dd * (sol[si].r - dd); pl.object3D.position.z += dz / dd * (sol[si].r - dd); wp.x += dx / dd * (sol[si].r - dd); wp.z += dz / dd * (sol[si].r - dd); r = Math.hypot(wp.x, wp.z); } }
      if (r < GI + 0.3 && r > 1e-3) { var k = (GI + 0.3) / r; pl.object3D.position.x += wp.x * (k - 1); pl.object3D.position.z += wp.z * (k - 1); }
      /* outer limit = the wall (r 10.0), except through the two doorways (|x| < 0.95) where you may walk on to the door's pass line (|z| 11.2) */
      else if (r > 10.0) { if (Math.abs(wp.z) > 9.5 && Math.abs(wp.x) < 0.95) { if (Math.abs(wp.z) > 11.2) pl.object3D.position.z -= sg * (Math.abs(wp.z) - 11.2); } else { var k2 = 10.0 / r; pl.object3D.position.x += wp.x * (k2 - 1); pl.object3D.position.z += wp.z * (k2 - 1); } } } });
    sc.setAttribute('wf-core-clamp', '');
    document.getElementById('wf-fade').style.opacity = '0';
  }

  // eels: orbit r 4.05–4.75 inside the glass (chamber centre y 5.1); brain re-tinted green every second
  function eels(sc) {
    var NE = MOB ? 3 : 5, SEG = 22, g = new THREE.Group(); g.position.set(0, 5.95, 0); g.userData.noCollide = true; sc.object3D.add(g);
    var eelM = new THREE.MeshStandardMaterial({ color: 0x0c3a2a, roughness: 0.35, metalness: 0.2, emissive: 0x0b7a48, emissiveIntensity: 0.5 }),
        eel = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), eelM, NE * SEG), eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: 0xc8ffe0, toneMapped: false }), NE * 2);
    eel.frustumCulled = eyes.frustumCulled = false; g.add(eel); g.add(eyes);
    var E = []; for (var i = 0; i < NE; i++) E.push({ ph: i * 1.3, sp: 0.22 + (i % 3) * 0.07, dir: i % 2 ? -1 : 1, r: 4.05 + (i % 3) * 0.35, y: [-3.4, -1.2, 1.3, -2.2, 0.2][i], sz: 0.085 + (i % 2) * 0.02 });
    var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), V = new THREE.Vector3(), tt = 0;
    /* Nov 29 (user: eels should follow the player around somewhat): each eel keeps a head angle e.a that drifts along its own orbit but is pulled toward the player's bearing
       (the first three strongly, the rest lightly, each with its own offset so they fan out); depth eases toward the player's eye height and the radius toward the glass.
       The body trails behind the head along the direction it is actually swimming. */
    E.forEach(function (e, n) { e.a = e.ph; e.v = e.sp * e.dir; e.yc = e.y; e.rc = e.r; e.fw = n < 3 ? 0.9 : 0.35; e.off = (n - 1) * 0.5; });
    var CAMW = new THREE.Vector3(), lastT = 0;
    function at(e, T, k, out) { var sg = e.v < 0 ? -1 : 1, a = e.a - sg * k * 0.1 * Math.max(Math.abs(e.v), 0.15), w = Math.sin(T * 5 - k * 0.7) * 0.08 * (k / SEG); out.set(Math.cos(a) * (e.rc + w), e.yc + Math.sin((T - k * 0.1) * 0.5 + e.ph) * 0.9 * (1 - e.fw * 0.6), Math.sin(a) * (e.rc + w)); }
    function steer(T, dt) {
      var cam = document.getElementById('cam'), near = false, ei; if (cam && cam.object3D) { cam.object3D.getWorldPosition(CAMW); near = Math.hypot(CAMW.x, CAMW.z) > 4.5 && Math.hypot(CAMW.x, CAMW.z) < 11.5; }
      for (ei = 0; ei < NE; ei++) { var e = E[ei], base = e.sp * e.dir, vi = base;
        if (near) { var tgt = Math.atan2(CAMW.z, CAMW.x) + e.off, err = Math.atan2(Math.sin(tgt - e.a), Math.cos(tgt - e.a)); vi = base * (1 - e.fw) + Math.max(-1.3, Math.min(1.3, err * 1.6)) * e.fw;
          e.yc += ((Math.max(-3.6, Math.min(1.4, CAMW.y + 0.9 - g.position.y)) + (ei - 2) * 0.35) - e.yc) * Math.min(1, dt * 0.6 * e.fw);
          e.rc += ((4.62 + (ei % 2) * 0.1) - e.rc) * Math.min(1, dt * 0.5 * e.fw); }
        else { e.yc += (e.y - e.yc) * Math.min(1, dt * 0.3); e.rc += (e.r - e.rc) * Math.min(1, dt * 0.3); }
        e.v += (vi - e.v) * Math.min(1, dt * 1.5); e.a += e.v * dt; }
    }
    AFRAME.registerComponent('wf-core-eels', { tick: function (t) {
      var T = t / 1000, ei, k; if (window.__coreTubes) window.__coreTubes.update(T); if (window.__coreBot) window.__coreBot.update(T); if (window.__coreNeon) window.__coreNeon(T); if (window.__coreLife) window.__coreLife.update(t); if (plasma) plasma.uniforms.t.value = T; if (window.__coreWater) window.__coreWater.uniforms.uT.value = T; if (steam) { steam.uniforms.uT.value = T; try { steam.uniforms.uH.value = sc0().renderer.getDrawingBufferSize(hv).y; } catch (e) {} } var hb = 0.55 + 0.35 * Math.pow(Math.max(0, Math.sin(T * 2.6)), 3); bio.emissiveIntensity = hb; vessel.emissiveIntensity = hb * 0.9;
      var dtE = Math.min(0.1, Math.max(0, T - lastT)); lastT = T; steer(T, dtE);
      for (ei = 0; ei < NE; ei++) { var e = E[ei]; for (k = 0; k < SEG; k++) { at(e, T, k, P0); at(e, T, k + 1, P1); V.subVectors(P0, P1).normalize(); Q.setFromUnitVectors(UP, V);
          var tp = e.sz * (k < 2 ? 0.85 + k * 0.1 : 1 - (k - 2) / SEG * 0.85); SC.set(tp, tp * 0.75, tp * 1.9); M.compose(P0, Q, SC); eel.setMatrixAt(ei * SEG + k, M);
          if (k === 0) for (var s = 0; s < 2; s++) { M.makeTranslation(P0.x + V.z * (s ? 1 : -1) * tp * 0.6, P0.y + tp * 0.4, P0.z - V.x * (s ? 1 : -1) * tp * 0.6); eyes.setMatrixAt(ei * 2 + s, M); } } }
      eel.instanceMatrix.needsUpdate = eyes.instanceMatrix.needsUpdate = true;
    } });
    sc.setAttribute('wf-core-eels', '');
  }
  var sc = document.querySelector('a-scene');
  if (sc.hasLoaded) build(sc); else sc.addEventListener('loaded', function () { build(sc); });
})();
