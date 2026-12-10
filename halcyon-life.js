/* HALCYON LIFE SUPPORT (Dec 9, Halcyon Phase 3). Equipment ring on the Second Brain gallery: perfusion pump, membrane oxygenator, nutrient reservoirs,
   metabolic filter, thermal regulator, neural interface, digital coprocessor (models/halcyon/A_Biological/*.glb, Asset Kit 0.1).
   ONE merged static mesh per material NAME across all units (the kit shares titanium/bronze/steel/cyan/glass/...), so the whole ring is ~8 draw calls.
   Pump rotors stay separate and spin (pump_beat). Pipes: three SEPARATE lines per unit (fluid = blue, power = amber, data = cyan), never one shared glowing tube.
   Units are solid (window.WAYFARER.coreSolids, read by wf-core-clamp). Halcyon fiction: labels say "neural activity", not clinical EEG.
   API: WAYFARER.halcyon.life(parent, { MOB }) -> { group, update(t) } */
(function () {
  var THREE = AFRAME.THREE, ROOT = 'models/halcyon/A_Biological/';
  window.WAYFARER = window.WAYFARER || {};
  var NAMES = ['perfusion_pump', 'membrane_oxygenator', 'nutrient_reservoir', 'metabolic_filter', 'thermal_regulator', 'neural_interface', 'digital_coprocessor'];
  function loadAll() { return Promise.all(NAMES.map(function (n) { return new Promise(function (ok) { new THREE.GLTFLoader().load(ROOT + n + '.glb?v=1', function (g) { ok([n, g]); }, undefined, function () { ok([n, null]); }); }); })); }

  function life(parent, o) {
    o = o || {}; var MOB = !!o.MOB, GE = (o.GI || 5.55) + 0.3, R = 9.42, SC = 1.5, group = new THREE.Group(), rotors = [];
    group.name = 'HalcyonLife'; group.userData.noCollide = true; group.userData.v8Skip = true; group.userData.wfNoBatch = true; parent.add(group);
    /* slot angles (deg) skip the two doorways at +-Z (90/270) */
    var slots = MOB ? [[20, 'perfusion_pump'], [60, 'membrane_oxygenator'], [135, 'metabolic_filter'], [180, 'nutrient_reservoir'], [225, 'neural_interface'], [300, 'digital_coprocessor'], [340, 'nutrient_reservoir']]
                    : [[20, 'perfusion_pump'], [60, 'membrane_oxygenator'], [135, 'metabolic_filter'], [180, 'nutrient_reservoir'], [225, 'thermal_regulator'], [265 - 0, 'neural_interface'], [305, 'digital_coprocessor'], [340, 'nutrient_reservoir']].filter(function (s) { return Math.abs(s[0] - 270) > 25; });
    var solids = window.WAYFARER.coreSolids = window.WAYFARER.coreSolids || [];
    loadAll().then(function (list) {
      var G = {}; list.forEach(function (p) { if (p[1]) G[p[0]] = p[1]; });
      var byMat = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(SC, SC, SC), P = new THREE.Vector3(), E = new THREE.Euler();
      slots.forEach(function (s) {
        var g = G[s[1]]; if (!g) return; var a = s[0] * Math.PI / 180, px = Math.cos(a) * R, pz = Math.sin(a) * R;
        E.set(0, Math.atan2(-px, -pz), 0); Q.setFromEuler(E); P.set(px, 0.02, pz); M.compose(P, Q, S); g.scene.updateMatrixWorld(true);
        solids.push({ x: px, z: pz, r: 0.95 });
        g.scene.traverse(function (n) {
          if (!n.isMesh) return; var key = n.material.name || 'm', gm = n.geometry.clone(), mm = M.clone().multiply(n.matrixWorld);
          if (n.parent && n.parent.name === 'pump_rotor') { var rm = new THREE.Mesh(n.geometry, n.material); var pv = new THREE.Group(); pv.matrixAutoUpdate = false; pv.matrix.copy(M.clone().multiply(n.parent.matrixWorld)); group.add(pv); rm.position.copy(n.position); rm.quaternion.copy(n.quaternion); rm.scale.copy(n.scale); pv.add(rm); rotors.push(pv); return; }
          gm.applyMatrix4(mm); (byMat[key] = byMat[key] || { mat: n.material, geos: [] }).geos.push(gm);
        });
      });
      Object.keys(byMat).forEach(function (k) {
        var e = byMat[k], pos = [], nor = [], uv = [], idx = [], off = 0;
        e.geos.forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, u = gm.attributes.uv, i;
          for (i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
          if (gm.index) for (i = 0; i < gm.index.count; i++) idx.push(gm.index.getX(i) + off); else for (i = 0; i < p.count; i++) idx.push(i + off); off += p.count; });
        var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mg.setIndex(idx);
        var TUNE = { titanium: [0x101113, 0.6, 0.4], black: [0x060607, 0.6, 0.45], steel: [0x2a2d31, 0.7, 0.35], bronze: [0x1a1b1e, 0.85, 0.3] }, tn = TUNE[k]; if (tn) { e.mat = e.mat.clone(); e.mat.color.setHex(tn[0]); e.mat.metalness = tn[1]; e.mat.roughness = tn[2]; }
        if (k === 'glass') { e.mat = e.mat.clone(); e.mat.depthWrite = false; e.mat.opacity = 0.2; }   /* Dec 9: units read as dark gunmetal + see-through glass, not flat pale-blue blocks */
        var mesh = new THREE.Mesh(mg, e.mat); mesh.frustumCulled = false; mesh.userData.v8Skip = true; mesh.name = 'life_' + k; if (k === 'glass') mesh.renderOrder = 2; group.add(mesh);
      });
      /* three separate lines per unit, laid as low conduits from the unit toward the vat plate (fluid blue, power amber, data cyan). One merged mesh per colour. */
      var COL = [[0xf2f2f2, -0.27], [0x2c2c32, -0.09], [0xe01820, 0.09], [0x2f6bff, 0.27]];
      COL.forEach(function (c) {
        var geos = []; slots.forEach(function (s) { if (!G[s[1]]) return; var a = s[0] * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, nz = ca, r0 = R - 0.45, r1 = GE, d = c[1];
          var A = new THREE.Vector3(ca * r0 + nx * d, 0.09, sa * r0 + nz * d), B = new THREE.Vector3(ca * r1 + nx * d * 0.4, 0.09, sa * r1 + nz * d * 0.4), len = A.distanceTo(B);
          var cg = new THREE.CylinderGeometry(0.02, 0.02, len, 6, 1); cg.rotateX(Math.PI / 2); var m4 = new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(0, 1, 0)); m4.setPosition(A.clone().add(B).multiplyScalar(0.5)); cg.applyMatrix4(m4); geos.push(cg); });
        var pos = [], idx = [], off = 0; geos.forEach(function (gm) { var p = gm.attributes.position, i; for (i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); for (i = 0; i < gm.index.count; i++) idx.push(gm.index.getX(i) + off); off += p.count; });
        var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx);
        var pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0]).multiplyScalar(0.55), fog: false, toneMapped: false })); pm.userData.noCollide = true; pm.frustumCulled = false; pm.userData.v8Skip = true; pm.userData.noHalo = true; group.add(pm); });

      /* Dec 9: conduits no longer just stop. Bronze ferrules cap both ends of every line and a collector ring ties them together at the vat plate. */
      (function () {
        var fg = [], y = new THREE.Vector3(0, 1, 0);
        COL.forEach(function (c) { slots.forEach(function (s) { if (!G[s[1]]) return; var a = s[0] * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, nz = ca, d = c[1];
          [[R - 0.56, 1], [GE, 0.4]].forEach(function (q) { var g = new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10); g.rotateX(Math.PI / 2); var m4 = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(ca, 0, sa), y); m4.setPosition(ca * q[0] + nx * d * q[1], 0.09, sa * q[0] + nz * d * q[1]); g.applyMatrix4(m4); fg.push(g); }); }); });
        var tg = new THREE.TorusGeometry(GE - 0.02, 0.045, 8, 128); tg.rotateX(Math.PI / 2); tg.translate(0, 0.09, 0); fg.push(tg);
        var pos = [], nor = [], idx = [], off = 0; fg.forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, i; for (i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); } for (i = 0; i < gm.index.count; i++) idx.push(gm.index.getX(i) + off); off += p.count; });
        var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setIndex(idx);
        var bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.9, roughness: 0.3, emissive: 0x1646ff, emissiveIntensity: 0.35 })); bm.userData.noCollide = true; bm.userData.v8Skip = true; bm.frustumCulled = false; group.add(bm); }());
    });
    return { group: group, update: function (t) { var a = t / 1000 * 5.5, i; for (i = 0; i < rotors.length; i++) { rotors[i].matrix.copy(rotors[i].userData.base || (rotors[i].userData.base = rotors[i].matrix.clone())); rotors[i].matrix.multiply(new THREE.Matrix4().makeRotationY(a)); rotors[i].matrixWorldNeedsUpdate = true; } } };
  }

  /* SUPPORT LEADS (Phase 3b): fine electrode leads, perfusion/telemetry lines and suspension cables from the chamber's top and base rings to the LOCKED brain.
     Pure additions around the brain (no brain/eel mesh is touched). Three merged meshes (wire / amber tips + suspension / cyan telemetry). Brain centre (0,5.65,0), half-extents ~(1.55,1.25,1.8). */
  function leads(parent, o) {
    o = o || {}; var MOB = !!o.MOB, g = new THREE.Group(), V = THREE.Vector3, C = new V(0, 5.65, 0), HX = 1.55, HY = 1.25, HZ = 1.8, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    g.name = 'HalcyonLeads'; g.userData.noCollide = true; g.userData.v8Skip = true; g.userData.wfNoBatch = true; parent.add(g);
    var buckets = { wire: [], amber: [], cyan: [] };
    function onBrain(th, ph, k) { return new V(C.x + Math.cos(th) * Math.sin(ph) * HX * k, C.y + Math.cos(ph) * HY * k, C.z + Math.sin(th) * Math.sin(ph) * HZ * k); }
    function lead(kind, A, B, sag, rad, seg) {
      var mid = A.clone().lerp(B, 0.5); mid.y -= sag; mid.x += (rnd() - 0.5) * 0.35; mid.z += (rnd() - 0.5) * 0.35;
      var cv = new THREE.CatmullRomCurve3([A, A.clone().lerp(mid, 0.55), mid, mid.clone().lerp(B, 0.55), B]); buckets[kind].push(new THREE.TubeGeometry(cv, seg, rad, 4, false));
    }
    var nTop = MOB ? 10 : 18, nBase = MOB ? 4 : 8, nSusp = MOB ? 4 : 6, i, th;
    for (i = 0; i < nTop; i++) { th = i / nTop * 6.283 + rnd() * 0.2; lead(i % 4 === 0 ? 'cyan' : 'wire', new V(Math.cos(th) * 4.5, 8.78, Math.sin(th) * 4.5), onBrain(th + (rnd() - 0.5) * 0.5, 0.35 + rnd() * 0.5, 0.97), 0.55 + rnd() * 0.5, 0.011, MOB ? 10 : 16); }
    for (i = 0; i < nBase; i++) { th = (i + 0.5) / nBase * 6.283; lead(i % 2 ? 'cyan' : 'amber', new V(Math.cos(th) * 4.35, 1.42, Math.sin(th) * 4.35), onBrain(th, 1.9 + rnd() * 0.3, 0.98), -0.3, 0.02, MOB ? 10 : 16); }
    for (i = 0; i < nSusp; i++) { th = (i + 0.25) / nSusp * 6.283; lead('amber', new V(Math.cos(th) * 4.6, 8.78, Math.sin(th) * 4.6), onBrain(th, 0.55, 1.0), 0.15, 0.017, 12); }
    var MAT = { wire: new THREE.MeshStandardMaterial({ color: 0x8c98a2, metalness: 0.8, roughness: 0.4 }), amber: new THREE.MeshStandardMaterial({ color: 0x0a0b0e, metalness: 0.85, roughness: 0.35, emissive: 0x1646ff, emissiveIntensity: 0.6 }), cyan: new THREE.MeshBasicMaterial({ color: 0x35d3ed, toneMapped: false, fog: false }) };
    Object.keys(buckets).forEach(function (k) {
      var pos = [], idx = [], off = 0, nor = []; buckets[k].forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, j; for (j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); nor.push(nn.getX(j), nn.getY(j), nn.getZ(j)); } for (j = 0; j < gm.index.count; j++) idx.push(gm.index.getX(j) + off); off += p.count; });
      var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mg.setIndex(idx);
      var m = new THREE.Mesh(mg, MAT[k]); m.frustumCulled = false; m.userData.v8Skip = true; m.userData.noHalo = true; m.name = 'lead_' + k; g.add(m);
    });
    return { group: g };
  }
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { life: life, leads: leads });
})();
