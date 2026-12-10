/* HALCYON ABYSS (Dec 9, Halcyon biohybrid upgrade, Phase 2). ONE builder used by BOTH rooms so the view down from the Library and the view out from the Second Brain match.
   The Abyss is SCENERY ONLY: a deep service shaft under the brain vat (receding rings, utility trunk, heat exchangers, heavy conduits) that fades to black with depth.
   No floor, door, stair, lift or collision (userData.noCollide, and the Core's wf-core-clamp keeps the player on the gallery ring).
   Models: models/halcyon/D_Core_Abyss/*.glb (Asset Kit 0.1). Repeats are INSTANCED (one InstancedMesh per source mesh) and the deep tiers use cheap stand-ins.
   API: WAYFARER.halcyon = { abyss(parent, opts) -> {group, dispose}, instance(gltf, matrices, opts), fade(material, uniform), load(name) }.
   opts: { y: local rim y (default 0), worldY: world y of that rim (default = y), lod: 'full' | 'proxy', R: shaft radius (5.5), depth: 44, trunkTop: y where the utility trunk starts (default -3; the Core's glass supply column ends at -5.55) } */
(function () {
  var THREE = AFRAME.THREE, ROOT = 'models/halcyon/D_Core_Abyss/', cache = {};
  window.WAYFARER = window.WAYFARER || {};
  function load(name) { return cache[name] || (cache[name] = new Promise(function (ok, no) { new THREE.GLTFLoader().load(ROOT + name + '.glb?v=1', ok, undefined, no); })); }

  /* depth fade: everything below world y = u.value.x darkens to black by y = u.value.y (works for instanced + plain meshes, emissive included) */
  function fade(m, u) {
    m.onBeforeCompile = function (sh) {
      sh.uniforms.wfFd = u;
      sh.vertexShader = 'varying float vWfY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wfp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wfp=instanceMatrix*wfp;\n#endif\n vWfY=(modelMatrix*wfp).y;');
      sh.fragmentShader = 'uniform vec3 wfFd; varying float vWfY;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb*=clamp((vWfY-wfFd.y)/(wfFd.x-wfFd.y),0.,1.);\n#include <dithering_fragment>');
    };
    m.customProgramCacheKey = function () { return 'wfabyss'; };
    m.needsUpdate = true; return m;
  }

  /* one InstancedMesh per mesh of a loaded GLTF; matrices = placement of the whole model; rotor meshes (parent 'inner_rotor') can be spun by update() */
  function instance(gltf, mats, o) {
    o = o || {}; var root = gltf.scene, g = new THREE.Group(), out = []; root.updateMatrixWorld(true);
    root.traverse(function (n) {
      if (!n.isMesh) return; var m = o.material ? o.material(n.material) : n.material, im = new THREE.InstancedMesh(n.geometry, m, mats.length), i;
      im.userData = { base: n.matrixWorld.clone(), rotor: !!(n.parent && n.parent.name === 'inner_rotor'), mats: mats }; im.frustumCulled = false;
      for (i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i].clone().multiply(n.matrixWorld));
      im.instanceMatrix.needsUpdate = true; g.add(im); out.push(im);
    });
    return { group: g, meshes: out };
  }

  function wallTex() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 512; var x = c.getContext('2d'), e = document.createElement('canvas'); e.width = 256; e.height = 512; var xe = e.getContext('2d'), i;
    x.fillStyle = '#242c32'; x.fillRect(0, 0, 256, 512); xe.fillStyle = '#000'; xe.fillRect(0, 0, 256, 512);
    for (i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.012 + Math.random() * 0.02) + ')'; x.fillRect(0, Math.random() * 512, 256, 1); }
    x.fillStyle = '#0b0f12'; x.fillRect(0, 0, 256, 6); x.fillRect(0, 0, 6, 512); x.fillRect(0, 250, 256, 6); x.fillStyle = 'rgba(160,190,205,.22)'; x.fillRect(0, 6, 256, 1.5); x.fillRect(6, 0, 1.5, 512);
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; x.strokeRect(24, 24, 208, 200); x.strokeRect(24, 280, 208, 200);
    xe.fillStyle = '#2f8bff'; xe.fillRect(36, 30, 70, 5); xe.fillRect(36, 286, 40, 5); xe.fillStyle = '#35d3ed'; xe.fillRect(170, 30, 50, 5); xe.fillRect(150, 286, 70, 5);
    var t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e); [t, te].forEach(function (q) { q.wrapS = q.wrapT = THREE.RepeatWrapping; if (THREE.sRGBEncoding) q.encoding = THREE.sRGBEncoding; q.anisotropy = 2; });
    return { map: t, emissive: te };
  }

  function abyss(parent, o) {
    o = o || {}; var lod = o.lod === 'proxy' ? 'proxy' : 'full', R = o.R || 5.5, D = o.depth || 44, TT = o.trunkTop == null ? -3 : o.trunkTop, y0 = o.y || 0, wy = o.worldY == null ? y0 : o.worldY, MOB = !!(window.WAYFARER && WAYFARER.mobile) || /iPhone|iPad|Android/i.test(navigator.userAgent);
    var group = new THREE.Group(), U = { value: new THREE.Vector3(wy - 1.5, wy - D + 4, 0) }, disposed = false, spin = [], seg = MOB || lod === 'proxy' ? 40 : 64, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), i;
    group.name = 'HalcyonAbyss'; group.position.y = y0; group.userData.noCollide = true; group.userData.v8Skip = true; group.userData.wfNoBatch = true; group.userData.noHalo = true; parent.add(group);
    /* shaft wall: dark plated, sparse amber/cyan slit lights, fades to black */
    var wt = wallTex(); wt.map.repeat.set(14, D / 5); wt.emissive.repeat.set(14, D / 5);
    var wm = fade(new THREE.MeshStandardMaterial({ map: wt.map, emissiveMap: wt.emissive, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.55, metalness: 0.6, side: THREE.BackSide }), U);
    var wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, D, seg, 1, true), wm); wall.position.y = -D / 2; wall.userData.v8Skip = true; group.add(wall);
    /* deep stand-ins (cheap): dark torus rings every 3.4 m, trunk core cylinder, heavy conduits (instanced cylinders), vertical amber light strips */
    var sm = fade(new THREE.MeshStandardMaterial({ color: 0x6b7680, metalness: 0.8, roughness: 0.4 }), U), am = fade(new THREE.MeshBasicMaterial({ color: 0x2f8bff, toneMapped: false, fog: false }), U), cm = fade(new THREE.MeshBasicMaterial({ color: 0x35d3ed, toneMapped: false, fog: false }), U),
        bm = fade(new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.9, roughness: 0.3, emissive: 0x1646ff, emissiveIntensity: 0.35 }), U);
    var N0 = lod === 'proxy' ? 2 : 3, NS = lod === 'proxy' ? 4 : 8, ry = [], k;
    for (k = 0; k < N0; k++) ry.push(-3.6 - k * 4.4);
    var standY = []; for (k = 0; k < NS; k++) standY.push(-3.6 - N0 * 4.4 - k * 3.6);
    var st = new THREE.InstancedMesh(new THREE.TorusGeometry(R - 0.35, 0.28, 6, seg), sm, standY.length); st.frustumCulled = false;
    standY.forEach(function (y, n) { E.set(Math.PI / 2, 0, 0); Q.setFromEuler(E); M.compose(P.set(0, y, 0), Q, S.set(1, 1, 1)); st.setMatrixAt(n, M); }); group.add(st);
    var sa = new THREE.InstancedMesh(new THREE.TorusGeometry(R - 0.1, 0.05, 4, seg), am, standY.length); sa.frustumCulled = false;
    standY.forEach(function (y, n) { E.set(Math.PI / 2, 0, 0); Q.setFromEuler(E); M.compose(P.set(0, y + 0.3, 0), Q, S.set(1, 1, 1)); sa.setMatrixAt(n, M); }); group.add(sa);
    var tk = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, D + TT, 14, 1, true), sm); tk.position.y = (TT - D) / 2; group.add(tk);
    var NSTR = lod === 'proxy' ? 8 : 16, strips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, D - 2, 0.05), am, NSTR); strips.frustumCulled = false;
    for (k = 0; k < NSTR; k++) { var a = k / NSTR * Math.PI * 2 + 0.2; E.set(0, a, 0); Q.setFromEuler(E); M.compose(P.set(Math.sin(a) * (R - 0.08), -D / 2, Math.cos(a) * (R - 0.08)), Q, S.set(1, 1, 1)); strips.setMatrixAt(k, M); } group.add(strips);
    /* heavy conduits: radial pipes from the trunk to the wall at a few depths + risers along the wall */
    var pipes = [], CY = new THREE.Vector3(0, 1, 0);
    for (k = 0; k < (lod === 'proxy' ? 5 : 11); k++) { var pa = k * 2.39996, py = -5.4 - k * 3.1, ln = R - 0.9; pipes.push([Math.sin(pa) * (0.7 + ln / 2), py, Math.cos(pa) * (0.7 + ln / 2), pa, ln, 0.17 + (k % 3) * 0.04, true]); }
    for (k = 0; k < 6; k++) { var ra = k / 6 * Math.PI * 2 + 0.55; pipes.push([Math.sin(ra) * (R - 0.55), -D / 2, Math.cos(ra) * (R - 0.55), 0, D - 3, 0.2, false]); }
    var pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, false), bm, pipes.length); pm.frustumCulled = false;
    pipes.forEach(function (p, n) { if (p[6]) { E.set(0, p[3], Math.PI / 2); Q.setFromEuler(E); } else Q.identity(); M.compose(P.set(p[0], p[1], p[2]), Q, S.set(p[5], p[4], p[5])); pm.setMatrixAt(n, M); }); group.add(pm);

    /* detailed GLB tiers (near the rim, where the player can see them): rings, trunk segments, heat exchangers */
    Promise.all([load('abyss_structural_ring'), load('abyss_utility_trunk'), load('abyss_heat_exchanger')]).then(function (gl) {
      if (disposed) return; var fm = function (m) { return fade(m.clone(), U); };
      var rm = ry.map(function (y, n) { E.set(0, n * 0.7, 0); Q.setFromEuler(E); return new THREE.Matrix4().compose(new THREE.Vector3(0, y, 0), Q, new THREE.Vector3(R * 0.55, 2.2, R * 0.55)); });   /* ring r 1.8 -> ~R-0.1 */
      var ri = instance(gl[0], rm, { material: fm }); group.add(ri.group); ri.meshes.forEach(function (m) { if (m.userData.rotor) spin.push(m); });
      var tm = []; for (k = 0; k < (lod === 'proxy' ? 3 : 5); k++) tm.push(new THREE.Matrix4().compose(new THREE.Vector3(0, TT - 4 - k * 4, 0), new THREE.Quaternion(), new THREE.Vector3(2.15, 2, 2.15)));
      group.add(instance(gl[1], tm, { material: fm }).group);
      var hm = [], NH = lod === 'proxy' ? 4 : 8; for (k = 0; k < NH; k++) { var ha = k * 2.2 + 0.4, hy = -5.2 - k * 3.4; E.set(0, ha, 0); Q.setFromEuler(E); hm.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(ha) * (R - 0.55), hy, Math.cos(ha) * (R - 0.55)), Q, new THREE.Vector3(1.7, 1.7, 1.7))); }
      group.add(instance(gl[2], hm, { material: fm }).group);
    }).catch(function (e) { console.warn('abyss models', e); });

    var T0 = 0, tmp = new THREE.Matrix4(), rq = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0);
    function update(T) {   /* slow, opposite-handed ring rotors (clip core_rotate: 20 s); ~20 Hz at most */
      if (lod === 'proxy' || !spin.length || T - T0 < 0.05) return; T0 = T;
      spin.forEach(function (im) { var mats = im.userData.mats, b = im.userData.base, n; for (n = 0; n < mats.length; n++) { rq.setFromAxisAngle(ax, (n % 2 ? -1 : 1) * T * Math.PI * 2 / 20 + n); tmp.makeRotationFromQuaternion(rq); im.setMatrixAt(n, tmp.premultiply(mats[n]).multiply(b)); } im.instanceMatrix.needsUpdate = true; });
    }
    if (lod !== 'proxy') {   /* one shared ticker component, updated through WAYFARER.halcyon._tick */
      if (!AFRAME.components['wf-abyss']) AFRAME.registerComponent('wf-abyss', { tick: function (t) { var f = window.WAYFARER.halcyon && window.WAYFARER.halcyon._tick; if (f) f(t / 1000); } });
      window.WAYFARER.halcyon._tick = update; document.querySelector('a-scene').setAttribute('wf-abyss', '');
    }
    return { group: group, update: update, dispose: function () { disposed = true; if (group.parent) group.parent.remove(group); } };
  }
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { abyss: abyss, instance: instance, fade: fade, load: load });
}());
