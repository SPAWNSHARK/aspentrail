// SS Wayfarer — THE SPLIT-LEVEL ATRIUM (user, Nov 26: "Full rebuild" to the Wayfarer Atrium Asset Kit v0.3).
// Kit: models/atrium/*.glb + reference/atrium-kit/ (MASTER_SPEC, layout.json, navigation.json, Assembly_Guide.pdf).
// Ship-space coordinates straight from the kit (bow = −Z, port = −X); the whole kit is lowered 0.65 so the UPPER deck floor is y 0
// and the LOWER deck floor is y −5.95. The kit's blockout materials are re-skinned by NAME into the house style (copper, bronze,
// walnut, polished dark deck, amber light). Upper hall: walkways either side of a capsule opening looking down onto the lower
// hall; fore/aft crossovers; skylight. Aft: the hall's back end opens (beside the Library door) onto the apron that rings the
// Library, and twin curved stairs spiral down to the lower deck apron and the lower hall.
// Walking: wasd/thumbsticks move the camera; every frame a ray is cast DOWN onto the walkable meshes (floors, crossovers,
// landings, treads): steps up ≤ 0.5 m / down ≤ 0.7 m are taken (that is how the stairs work), anything else (the opening, a wall
// line, the end of a floor) puts you back where you were. Doors = the shared door.js, at the kit's thresholds.
(function () {
  var THREE = AFRAME.THREE, OFF = -0.65, SPEC = window.WF_SPEC, LOW = SPEC.decks.lower, KIT = 'models/atrium/';
  var MOB = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));

  // ── the ship's doorways in the atrium: kit thresholds; frame +z faces INTO the hall ──
  // id = existing room page (PORTALS in door.js) or a new room (locked until its page exists)
  var DOORS = [
    { id: 'bridge',   name: 'COMMAND BRIDGE',    x: 0,    z: -24,  rot: 0,    y: 0,   tint: 0x4aa8ff },
    { id: 'library',  name: 'THE LIBRARY',       x: 0,    z: 25.8, rot: 180,  y: 0,   tint: 0x3fe0c8 },   // Nov 27 segmentation: own page again
    { id: 'corenorth', name: 'THE CORE', x: SPEC.doors.corenorth.x, z: SPEC.doors.corenorth.z, rot: SPEC.doors.corenorth.rot, y: LOW, tint: 0x3fe0c8, inYaw: 180, noRecess: true, shallow: true },   // Nov 28: north doorway from the lower hall via a sealed tunnel
    { id: 'core',     name: 'THE CORE',          x: SPEC.doors.core.x, z: SPEC.doors.core.z, rot: SPEC.doors.core.rot, y: LOW, tint: 0x3fe0c8, noRecess: true, shallow: true },   // brain + reactor = core.html; Nov 27 (user sketch): the arch in the core wall at the foot of the stairs (was the forward door at z 26.6)
    { id: 'holodeck', name: 'HOLODECK',          x: -4.6, z: -14,  rot: 90,   y: 0,   tint: 0x8a5cff },
    { id: 'quarters', name: "CAPTAIN'S QUARTERS", x: -4.6, z: 9,   rot: 90,   y: 0,   tint: 0xc08a50 },
    { id: 'lounge',   name: 'CREW LOUNGE',       x: 4.6,  z: -14,  rot: -90,  y: 0,   tint: 0xffa060 },
    { id: 'media',    name: 'MEDIA NEXUS',       x: 4.6,  z: 9,    rot: -90,  y: 0,   tint: 0x4f8cff },
    { id: 'firefly',  name: 'FIREFLY HANGAR',    x: 0,    z: -24,  rot: 0,    y: LOW, tint: 0x6fd0ff},
    { id: 'medbay',   name: 'MEDBAY',            x: -4.6, z: -14,  rot: 90,   y: LOW, tint: 0x7fffd0},
    { id: 'xeno',     name: 'XENOBIOLOGY',       x: -4.6, z: 9,    rot: 90,   y: LOW, tint: 0x9aff6a},
    { id: 'mess',     name: 'MESS HALL',         x: 4.6,  z: -14,  rot: -90,  y: LOW, tint: 0xffc070},
    { id: 'maint',    name: 'ARMORY & WORKSHOP',       x: 4.6,  z: 9,    rot: -90,  y: LOW, tint: 0xd0a080},
    { id: 'libstair-starboard', name: 'THE LIBRARY', x: SPEC.doors.libstarboard.x, z: SPEC.doors.libstarboard.z, rot: SPEC.doors.libstarboard.rot, y: 0, tint: 0xffb040, wing: 'starboard' },   // Nov 27: back into the Library from the top of each staircase (core wall, same spot as the Library's own stairs door)
    { id: 'libstair-port',      name: 'THE LIBRARY', x: SPEC.doors.libport.x, z: SPEC.doors.libport.z, rot: SPEC.doors.libport.rot, y: 0, tint: 0x4f8cff, wing: 'port' },
    { id: 'lowerhall', name: 'LOWER ATRIUM',     x: SPEC.doors.lowerhall.x, z: SPEC.doors.lowerhall.z, rot: SPEC.doors.lowerhall.rot, y: LOW, tint: 0x6fd0ff, pass: true, noRecess: true }   // Nov 27: the stair apron's door into the lower hall (no page: just a doorway)
  ];
  window.WAYFARER = window.WAYFARER || {}; window.WAYFARER.atriumDoors = DOORS;
  window.WF_KIT = { M: M, mats: function (env) { mats(env); return M; }, envMap: function (r) { return envMap(r); }, merge: function (root, walk, keep) { return merge(root, walk, keep); } };   /* kitroom.js */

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

  // ── Dec 3 perf: static batching. Once the delayed material passes (interior-v8, floor passes) have settled, meshes that share a look
  // are merged into one draw call. Originals stay in place, hidden, so floor rays, collision and taps are unchanged. Plain untextured
  // materials that differ only in colour share a draw call through vertex colours. Door leaves (userData.wfMoves) are followed every
  // frame: when one moves, its vertices in the batch are rewritten. A mesh is only
  // taken if its transform, visibility and material read the same on three samples. Under a door (userData.wfNoBatch)
  // only the parts door.js flags userData.wfStatic are taken.
  // how freely two materials can share a draw call: 'pbr' = plain untextured standard material (colour, glow, roughness and metalness
  // all travel with the vertices), 'tint' = same textures, colour travels with the vertices, '' = must match exactly.
  function shareMode(m) {
    if (m.vertexColors || m.transparent || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return '';
    return m.type === 'MeshStandardMaterial' && !(m.map || m.emissiveMap || m.roughnessMap || m.metalnessMap || m.bumpMap || m.normalMap || m.alphaMap) ? 'pbr' : 'tint';
  }
  function matSig(m, mode) {
    var t = function (x) { return x ? x.uuid : ''; }, c = function (x) { return x ? x.getHexString() : ''; }, pbr = mode === 'pbr';
    return [m.type, mode ? mode : c(m.color), pbr ? '' : c(m.emissive), pbr ? '' : m.emissiveIntensity, pbr ? '' : m.roughness, pbr ? '' : m.metalness, t(m.map), t(m.emissiveMap), t(m.bumpMap), t(m.normalMap), t(m.roughnessMap), t(m.alphaMap), t(m.envMap), m.envMapIntensity,
      m.transparent, m.opacity, m.blending, m.side, m.depthWrite, m.depthTest, m.fog, m.toneMapped, m.flatShading, m.vertexColors, m.polygonOffset, m.polygonOffsetFactor, m.alphaTest, m.wireframe, m.visible,
      m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? m.uuid : ''].join(',');
  }
  function paletteMaterial(src) {   /* one standard material that reads colour, glow, roughness and metalness per vertex */
    var m = src.clone(); m.color.setRGB(1, 1, 1); m.vertexColors = true;
    m.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec2 wfRM; attribute vec3 wfE; varying vec2 vWfRM; varying vec3 vWfE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWfRM = wfRM; vWfE = wfE;');
      s.fragmentShader = 'varying vec2 vWfRM; varying vec3 vWfE;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vWfRM.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vWfRM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vWfE;');
    };
    m.customProgramCacheKey = function () { return 'wf-palette'; };
    return m;
  }
  function batchScan(roots) {
    var list = [];
    function plain(m) { return m && /^Mesh(Standard|Basic|Lambert)Material$/.test(m.type) && (!m.transparent || m.blending === THREE.AdditiveBlending); }
    function walkTree(o, locked) {
      if (!o.visible || o.userData.wfPortal || o.userData.wfBatch) return;
      locked = locked || !!o.userData.wfNoBatch;
      var g = o.geometry, mats = o.material && [].concat(o.material), mv = !!o.userData.wfMoves;
      if ((!locked || o.userData.wfStatic || mv) && o.isMesh && !o.isSkinnedMesh && !o.instanceColor && (mv || !o.children.length) && mats && mats.every(plain) && g && g.attributes.position &&
          !(g.morphAttributes && g.morphAttributes.position) && g.drawRange.count === Infinity && (!o.isInstancedMesh || o.count * g.attributes.position.count < 30000))
        list.push([o, mats.map(function (m) { return matSig(m, ''); }).join('/') + '|' + (mv ? 'moves' : o.matrixWorld.elements.join(',')) + '|' + g.attributes.position.version + (o.isInstancedMesh ? '|' + o.count + ',' + o.instanceMatrix.version : '')]);
      o.children.forEach(function (c) { walkTree(c, locked); });
    }
    roots.forEach(function (r) { r.updateMatrixWorld(true); walkTree(r, false); });
    return list;
  }
  function batchBuild(host, meshes) {
    var inv = new THREE.Matrix4().copy(host.matrixWorld).invert(), wp = new THREE.Vector3(), made = 0;
    var items = meshes.map(function (o) {   /* one piece per material group */
      var g = o.geometry, arr = Array.isArray(o.material); g.computeBoundingSphere(); wp.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      var names = Object.keys(g.attributes).filter(function (a) { return /^(position|normal|uv|color)$/.test(a); });
      var parts = arr ? g.groups.map(function (gr) { return { m: o.material[gr.materialIndex], start: gr.start, count: gr.count }; }) : [{ m: o.material, start: 0, count: Infinity }];
      parts.forEach(function (p) { var t = shareMode(p.m); p.o = o; p.attrs = names.filter(function (a) { return a !== 'color' || p.m.vertexColors; }).sort(); p.mode = t; p.key = [matSig(p.m, t), p.attrs.join(), o.renderOrder, o.userData.wfMoves ? 'moves' : ''].join('|'); });
      return { o: o, parts: parts };
    });
    var buckets, n;
    do {   /* only take a mesh if merging it really shares a draw call with another mesh */
      n = items.length; buckets = {};
      items.forEach(function (it) { it.parts.forEach(function (p) { (buckets[p.key] = buckets[p.key] || []).push(p); }); });
      items = items.filter(function (it) { return it.parts.some(function (p) { return buckets[p.key].some(function (q) { return q.o !== it.o; }); }); });
    } while (items.length !== n);
    var movers = [];
    function write(p, o, mt, a, sz, out, at0) {   /* copy one attribute of one piece into out[] from vertex at0 */
      var g = p.g, at = g.attributes[a], v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mt), flip = mt.determinant() < 0;
      for (var i = p.start, w = at0 * sz; i < p.end; i++) {
        var r = i % 3, j = flip && r ? i + 3 - 2 * r : i;   /* mirrored meshes: swap two corners so the winding stays front-facing */
        if (a === 'position') { v.fromBufferAttribute(at, j).applyMatrix4(mt); out[w++] = v.x; out[w++] = v.y; out[w++] = v.z; }
        else if (a === 'normal') { v.fromBufferAttribute(at, j).applyMatrix3(nm).normalize(); out[w++] = v.x; out[w++] = v.y; out[w++] = v.z; }
        else { out[w++] = at.getX(j); out[w++] = at.getY(j); if (sz > 2) out[w++] = at.getZ(j); if (sz > 3) out[w++] = at.getW(j); }
      }
    }
    Object.keys(buckets).forEach(function (k) {
      var list = buckets[k], names = list[0].attrs, moves = !!list[0].o.userData.wfMoves, total = 0;
      var f = list[0].m, mode = list[0].mode;
      var differs = mode && list.some(function (p) { var m = p.m; return !m.color.equals(f.color) || (mode === 'pbr' && (m.roughness !== f.roughness || m.metalness !== f.metalness || !m.emissive.equals(f.emissive) || m.emissiveIntensity !== f.emissiveIntensity)); });
      list.forEach(function (p) {
        p.g = p.o.geometry.index ? p.o.geometry.toNonIndexed() : p.o.geometry; p.end = Math.min(p.g.attributes.position.count, p.start + p.count);
        p.copies = p.o.isInstancedMesh ? p.o.count : 1; p.at = total; total += (p.end - p.start) * p.copies;
      });
      var geo = new THREE.BufferGeometry();
      names.forEach(function (a) {
        var sz = list[0].g.attributes[a].itemSize, out = new Float32Array(total * sz);
        list.forEach(function (p) {
          for (var c = 0; c < p.copies; c++) {
            var mt = new THREE.Matrix4().multiplyMatrices(inv, p.o.matrixWorld);
            if (p.o.isInstancedMesh) { var im = new THREE.Matrix4(); p.o.getMatrixAt(c, im); mt.multiply(im); }
            write(p, p.o, mt, a, sz, out, p.at + c * (p.end - p.start));
          }
        });
        geo.setAttribute(a, new THREE.BufferAttribute(out, sz));
      });
      var mat = f;
      if (differs) {
        var col = new Float32Array(total * 3), rm = new Float32Array(total * 2), em = new Float32Array(total * 3), e3 = new THREE.Color();
        list.forEach(function (p) {
          if (mode === 'pbr') e3.copy(p.m.emissive).multiplyScalar(p.m.emissiveIntensity);
          for (var i = p.at, e = p.at + (p.end - p.start) * p.copies; i < e; i++) { p.m.color.toArray(col, i * 3); if (mode === 'pbr') { rm[i * 2] = p.m.roughness; rm[i * 2 + 1] = p.m.metalness; e3.toArray(em, i * 3); } }
        });
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        if (mode === 'pbr') { geo.setAttribute('wfRM', new THREE.BufferAttribute(rm, 2)); geo.setAttribute('wfE', new THREE.BufferAttribute(em, 3)); mat = paletteMaterial(f); }
        else { mat = f.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; }
        mat.userData.v8 = true;
      }
      var mesh = new THREE.Mesh(geo, mat); mesh.name = 'WFBatch'; mesh.renderOrder = list[0].o.renderOrder;
      mesh.userData.wfBatch = mesh.userData.v8Skip = mesh.userData.noCollide = true; mesh.raycast = function () {};
      if (moves) { mesh.frustumCulled = false; list.forEach(function (p) { movers.push({ p: p, geo: geo, names: names, last: p.o.matrixWorld.elements.join(','), shown: true }); }); }
      else list.forEach(function (p) { if (p.g !== p.o.geometry) p.g.dispose(); });
      host.add(mesh); made++;
    });
    /* movers keep their children (button, hub) drawing, so they are taken off the camera layer instead of being made invisible */
    items.forEach(function (it) { it.o.userData.wfBatched = true; if (it.o.userData.wfMoves) it.o.layers.set(31); else it.o.visible = false; });
    console.log('atrium: static batch', items.length, 'meshes ->', made);
    return function () {
      movers.forEach(function (m) {
        var o = m.p.o; o.updateWorldMatrix(true, false);
        var now = o.matrixWorld.elements.join(',');
        if (now === m.last && o.visible === m.shown) return;
        m.last = now; m.shown = o.visible;
        var mt = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        if (!o.visible) mt.makeScale(0, 0, 0);
        m.names.forEach(function (a) { if (a !== 'position' && a !== 'normal') return; var at = m.geo.attributes[a]; write(m.p, o, mt, a, at.itemSize, at.array, m.p.at); at.needsUpdate = true; });
      });
    };
  }
  function staticBatch(el, done) {
    function roots() { var r = [el.object3D]; el.sceneEl.object3D.traverse(function (o) { if (o.name === 'furniture:wall_service_terminal' || o.name === 'Engineering_Console') r.push(o); }); return r; }
    var first = null, second = null;
    setTimeout(function () { first = new Map(batchScan(roots())); }, 31000);   /* interior-v8 runs its last pass at ~30 s */
    setTimeout(function () { second = new Map(batchScan(roots())); }, 33500);
    setTimeout(function () { done(batchBuild(el.object3D, batchScan(roots()).filter(function (q) { return first.get(q[0]) === q[1] && second.get(q[0]) === q[1]; }).map(function (q) { return q[0]; }))); }, 36000);
  }

  // ── walls: walnut panels along the hall outline (both decks), with gaps for every door and the open aft end ──
  function wallTex() {
    var L = window.TEX && window.TEX.library({ lite: MOB, wallOnly: true }), t = new THREE.TextureLoader().load(L.wall.albedo); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
    var gl = new THREE.TextureLoader().load(L.wall.glow); gl.colorSpace = THREE.SRGBColorSpace; gl.wrapS = THREE.RepeatWrapping; return { map: t, glow: gl };
  }
  function buildWalls(root, outline) {
    var T = wallTex(), H = 3.36, HU = 5.2,   /* Nov 30: the upper hall is taller (H stays for the Library wall) */ HL = -0.23 - LOW,   /* the lower hall is open up to the underside of the upper floor */ mat = new THREE.MeshStandardMaterial({ map: T.map, emissiveMap: T.glow, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6, metalness: 0.1, color: 0x9a8070 });
    var blackM = new THREE.MeshStandardMaterial({ color: 0x06080a, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.15, side: THREE.DoubleSide });
    [0, LOW].forEach(function (y0) {
      var pos = [], uv = [], idx = [], run = 0;
      var lpos = [], lidx = [], luv = [];
      for (var i = 0; i < outline.length; i++) {
        var a = outline[i], b = outline[(i + 1) % outline.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        if (Math.abs(a[1] - b[1]) < 1e-3 && Math.abs(a[1] - 25.8) < 0.01) { run += L; continue; }   // the aft end stays open onto the Library apron
        var steps = Math.max(1, Math.ceil(L / 0.1));   /* 10 cm strips: the doorway cut hugs the frame (0.5 m left gaps the sky showed through) */
        for (var s = 0; s < steps; s++) {
          var k0 = s / steps, k1 = (s + 1) / steps, x0 = a[0] + (b[0] - a[0]) * k0, z0 = a[1] + (b[1] - a[1]) * k0, x1 = a[0] + (b[0] - a[0]) * k1, z1 = a[1] + (b[1] - a[1]) * k1;
          var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          if (DOORS.some(function (d) { return d.y === y0 && Math.hypot(mx - d.x, mz - d.z) < 1.05; })) {      // doorway: only the lintel above it
            var vv = pos.length / 3, top = y0 + (y0 === 0 ? HU : HL), uu0 = run / 3, uu1 = (run + L / steps) / 3; run += L / steps;
            var dd = DOORS.filter(function (d) { return d.y === y0 && Math.hypot(mx - d.x, mz - d.z) < 1.05; })[0], du = Math.hypot(mx - dd.x, mz - dd.z) + 0.05, cu = Math.max(0, du - 0.55),
                lb = y0 + (du <= 0.55 ? 2.87 : 2.35 + Math.sqrt(Math.max(0, 0.3025 - cu * cu)) - 0.04);   /* Nov 28 (user: arch stuck on a rectangle): the wall opening follows the frame's rounded corners instead of a square notch */
            if (true) { var lv = lpos.length / 3; lpos.push(x0, lb, z0, x1, lb, z1, x1, top, z1, x0, top, z0); lidx.push(lv, lv + 1, lv + 2, lv, lv + 2, lv + 3); var hhL = y0 === 0 ? HU : HL, vb = (lb - y0) / hhL; luv.push(uu0, vb, uu1, vb, uu1, 1, uu0, 1); continue; } pos.push(x0, lb, z0, x1, lb, z1, x1, top, z1, x0, top, z0); uv.push(uu0, 0.9, uu1, 0.9, uu1, 1, uu0, 1); idx.push(vv, vv + 1, vv + 2, vv, vv + 2, vv + 3); continue; }
          var v = pos.length / 3, u0 = run / 3, u1 = (run + L / steps) / 3; run += L / steps;
          var hh = y0 === 0 ? HU : HL; pos.push(x0, y0, z0, x1, y0, z1, x1, y0 + hh, z1, x0, y0 + hh, z0); uv.push(u0, 0, u1, 0, u1, 1, u0, 1); idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
        }
      }
      if (lpos.length) { var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(luv, 2)); lg.setIndex(lidx); lg.computeVertexNormals(); var lm2 = new THREE.MeshStandardMaterial({ color: 0x2c343c, emissive: 0x2c343c, emissiveIntensity: 0.2, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }); lm2.userData.v8Skip = true; var lw = new THREE.Mesh(lg, lm2); lw.name = 'DoorLintelWall'; lw.userData.v8Skip = true; lw.userData.noCollide = true; (root.userData.hallWalls = root.userData.hallWalls || []).push([lw, y0]); root.add(lw); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      var w = new THREE.Mesh(g, y0 === LOW ? blackM : mat); mat.side = THREE.DoubleSide; mat.depthWrite = true; if (y0 === LOW) w.userData.v8Skip = true; (root.userData.hallWalls = root.userData.hallWalls || []).push([w, y0]); root.add(w);
    });
    // the Library (upper) / Engine room (lower) round outer wall at the aft core, gap in front for its door
    var cyl = new THREE.CylinderGeometry(10.2, 10.2, H, 96, 6, true, Math.PI + 0.11, Math.PI * 2 - 0.22);   // θ measured from +z: front (toward the hall) = π
    var cm = mat.clone(); cm.map = T.map.clone(); cm.map.repeat.set(20, 1); cm.map.needsUpdate = true; cm.emissiveMap = T.glow.clone(); cm.emissiveMap.repeat.set(20, 1); cm.emissiveMap.needsUpdate = true;
    (function () { var fw = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.2, HU - H + 0.1, 96, 1, true), (function () { var m = M.steel.clone(); m.side = THREE.DoubleSide; m.color.set(0x1b1e21); m.roughness = 0.8; m.userData.v8Skip = true; return m; })()); fw.position.set(0, (H + HU) / 2, 36); fw.name = 'LibraryWallUpper'; fw.userData.v8Skip = true; fw.userData.noCollide = true; root.add(fw); })();
    buildUpperCore(root, cm, H);   // Library wall (upper deck) with the two stair-top doorways
    buildLowerCore(root, cm, HL);   // lower deck: the same wall, but with glass windows onto the brain tank beside the stairs
    // upper hall ceiling (the kit's roof only covers the middle): the hall outline with the skylight cut out
    var sh = new THREE.Shape(outline.map(function (q) { return new THREE.Vector2(q[0], -q[1]); })), hole = new THREE.Path();
    hole.moveTo(-3.36, 17.45); hole.lineTo(3.36, 17.45); hole.lineTo(3.36, -17.95); hole.lineTo(-3.36, -17.95); hole.lineTo(-3.36, 17.45); sh.holes.push(hole);
    var hc = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.steel); hc.name = 'HallCeiling'; hc.rotation.x = -Math.PI / 2; hc.position.y = HU - 0.04; root.add(hc);
    // (the old upper aft-apron ceiling plane at y 3.22 is gone: it sat 2 cm under ShaftRoof (3.24) and covered nothing the shaft roof does not)
    /* Dec 1: Library cove ring removed (user: wall liner on one end only) */
    // amber cove strips along the top of the hall walls (both decks) and a bronze sill line
    // split round the side doors (z -14 and 9, gap ±1.7): the single 34 m bars used to run straight across every door frame (user: door-frame border glitches)
    var GAPS = [-14, 9], Z0 = -16.25, Z1 = 17.75, SEGS = [], zc = Z0;
    GAPS.forEach(function (gz) { SEGS.push([zc, gz - 1.7]); zc = gz + 1.7; }); SEGS.push([zc, Z1]);
    [0, LOW].forEach(function (y0) { [-1, 1].forEach(function (s) { SEGS.forEach(function (sg) { var len = sg[1] - sg[0], zm = (sg[0] + sg[1]) / 2;
      var strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, len), M.amber); strip.position.set(s * 4.52, y0 + (y0 === 0 ? HU - 0.4 : HL - 0.15), zm); strip.visible = false;
      var sill = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), M.orange); sill.position.set(s * 4.54, y0 + 0.9, zm); sill.visible = false; }); }); });

    /* Nov 29 (user: floors and walls need more detail): kick plates, vertical seam ribs with light slits, vent grilles, wall-mounted conduit, floor lane inlays, cross seams and deck chevrons - all instanced / merged-cheap, decoration only */
    if (0) (function () {
      var dm = new THREE.MeshStandardMaterial({ color: 0x1c1f22, metalness: 0.7, roughness: 0.45 }), pm = new THREE.MeshStandardMaterial({ color: 0x383d43, metalness: 0.8, roughness: 0.4 }), lm = new THREE.MeshBasicMaterial({ color: 0x8fc7dc, fog: false });
      var gc = document.createElement('canvas'); gc.width = 64; gc.height = 64; var gx = gc.getContext('2d'); gx.fillStyle = '#070f2f'; gx.fillRect(0, 0, 64, 64); gx.fillStyle = '#162e6f'; for (var i = 4; i < 64; i += 7) gx.fillRect(4, i, 56, 3);
      var gt = new THREE.CanvasTexture(gc), gm = new THREE.MeshStandardMaterial({ map: gt, metalness: 0.5, roughness: 0.6 });
      var door = function (z) { return Math.abs(z + 14) < 2.4 || Math.abs(z - 9) < 2.4; }, ribs = [], vents = [], cz;
      /* seam ribs removed (did not line up with the arch ribs) */
      /* vents removed */
      var kg = new THREE.BoxGeometry(0.05, 0.22, 1), rg = new THREE.BoxGeometry(0.07, 2.6, 0.12), sg2 = new THREE.BoxGeometry(0.03, 2.2, 0.025), vg = new THREE.BoxGeometry(0.04, 0.5, 0.9), cg = new THREE.CylinderGeometry(0.035, 0.035, 1, 8), fg = new THREE.BoxGeometry(0.03, 0.012, 1), xg = new THREE.BoxGeometry(1, 0.012, 0.03);
      var nrib = ribs.length * 4, kI = new THREE.InstancedMesh(kg, dm, 4 * 3), rI = new THREE.InstancedMesh(rg, pm, nrib), sI = new THREE.InstancedMesh(sg2, lm, nrib), vI = new THREE.InstancedMesh(vg, gm, vents.length * 4), cI = new THREE.InstancedMesh(cg, pm, 4), fI = new THREE.InstancedMesh(fg, lm, 4 * 2), xI = new THREE.InstancedMesh(xg, lm, 12 * 2);
      var o = new THREE.Object3D(), ki = 0, ri = 0, vi = 0, ci = 0, fi = 0, xi = 0, put = function (im, i, x, y, zz, sx, sy, sz, rx) { o.position.set(x, y, zz); o.scale.set(sx, sy, sz); o.rotation.set(rx || 0, 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
      [0, LOW].forEach(function (y0) {
        var fy = y0 + 0.014;
        [-1, 1].forEach(function (s) {
          SEGS.forEach(function (sg) { put(kI, ki++, s * 4.53, y0 + 0.12, (sg[0] + sg[1]) / 2, 1, 1, sg[1] - sg[0]); });
          ribs.forEach(function (z) { put(rI, ri, s * 4.52, y0 + 1.65, z, 1, 1, 1); put(sI, ri, s * 4.485, y0 + 1.65, z, 1, 1, 1); ri++; });
          vents.forEach(function (z) { put(vI, vi++, s * 4.52, y0 + 1.25, z + 1.5, 1, 1, 1); });
          put(cI, ci++, s * 4.5, y0 + 2.55, 0.9, 1, 37, 1, Math.PI / 2);
          put(fI, fi++, s * 3.0, fy, 0.9, 1, 1, 34);
        });
        for (cz = -20; cz <= 21; cz += 4) if (xi < 22) put(xI, xi++, 0, fy, cz, 8.4, 1, 1);
      });
      [[kI, ki], [rI, ri], [sI, ri], [vI, vi]].forEach(function (q) { var im = q[0]; im.count = Math.min(q[1], im.instanceMatrix.count); im.userData.v8Skip = true; im.userData.noCollide = true; im.name = 'HallDetail'; im.frustumCulled = false; im.instanceMatrix.needsUpdate = true; root.add(im); });
    })();

    /* Nov 30 (user: wall displays should be actively changing, GIF-like, integrated with the orange direction): 12 live canvas screen kinds, orange/white/cyan palette,
       dark bezels with an orange lip, placed between the rib stripes / windows / doors; one mesh per screen kind */
    (function () {
      var TW = 384, TH = 316, kinds = 12, cvs = [], mats = [], k, i, NAMES = ['NAV', 'ENGINE', 'LIFE', 'CARGO', 'COMMS', 'SHIELD', 'SENSOR', 'HYDRO', 'WARP', 'ORBIT', 'POWER', 'TRAFFIC'];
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
      setInterval(function () { if (document.hidden) return; var t = performance.now(); if (window.WF_SAVER) { window.__hpTick = (window.__hpTick || 0) + 1; for (var q1 = window.__hpTick % 3; q1 < kinds; q1 += 3) draw(cvs[q1], q1, t); return; } for (var q = 0; q < kinds; q++) draw(cvs[q], q, t); }, MOB ? 120 : 66);
    })();
    // lower deck hall floor = black too (kit floor meshes), re-applied while the kit streams in
    (function () { var fm = new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.35, metalness: 0.4, envMapIntensity: 0.15, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), bb = new THREE.Box3(), n = 0;
      var iv = setInterval(function () { var sz = new THREE.Vector3(); root.traverse(function (o) { if (!o.isMesh || o.userData.blk || o.name || o.isInstancedMesh) return; bb.setFromObject(o); bb.getSize(sz); if (bb.max.y < -5.7 && bb.max.y > -6.1 && sz.x > 5 && sz.z > 20) { o.material = fm; o.userData.v8Skip = true; o.userData.blk = true; } }); if (++n > 12) clearInterval(iv); }, 1500); })();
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
      [body, strip, node].forEach(function (m) { m.name = 'TechnoPillars'; m.userData.v8Skip = true; m.userData.noCollide = true; m.frustumCulled = false; root.add(m); });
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
        if (window.WAYFARER_SHIPSKIN) skin(); else { var sc = document.createElement('script'); sc.src = 'shipskin.js?v=20261127b'; sc.onload = skin; document.head.appendChild(sc); } }, undefined, function () {});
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
        im.name = 'RailPost'; im.userData.v8Skip = true; im.userData.noCollide = true; im.frustumCulled = false; g.add(im); });
      var bal = new THREE.BoxGeometry(0.022, 0.72, 0.022), nb = 0, BS = 0.42;
      for (var i = 0; i < n; i++) { var a2 = pts[i], b2 = pts[(i + 1) % n]; nb += Math.max(1, Math.round(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / BS)) - 1; }
      var balI = new THREE.InstancedMesh(bal, nav, Math.max(nb, 1)), bm4 = new THREE.Matrix4(), bi2 = 0;
      for (var i = 0; i < n; i++) { var a3 = pts[i], b3 = pts[(i + 1) % n], c3 = Math.max(1, Math.round(Math.hypot(b3[0] - a3[0], b3[1] - a3[1]) / BS)); for (var k = 1; k < c3; k++) { var tt = k / c3; bm4.makeTranslation(a3[0] + (b3[0] - a3[0]) * tt, 0.66, a3[1] + (b3[1] - a3[1]) * tt); balI.setMatrixAt(bi2++, bm4); } }
      balI.count = bi2; balI.name = 'RailBalusters'; balI.userData.v8Skip = true; balI.userData.noCollide = true; balI.frustumCulled = false; g.add(balI);
      root.add(g); })();
    floorPass(); (function () { var n9 = 0, iv9 = setInterval(function () { floorPass(); if (++n9 > 16) clearInterval(iv9); }, 1500); })();
  }
  /* Dec 1 (user: "still a hole into space in various places"): the kit floors don't reach the wall polygon everywhere (tapered ends, door
     thresholds). A full floor slab = the hall outline (upper: minus the opening) sits 5 mm under each deck, so no gap can show the void. */
  function buildFloorFill(root, C) { root.userData.openPoly = C.upperOpening;
    var fmT = hv9Floor(); fmT.repeat.set(1 / 1.1, 1 / 2.2); fmT.anisotropy = 8; var fm = new THREE.MeshStandardMaterial({ map: fmT, color: 0x8a8a8a, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.15 }); fm.userData.v8Skip = true;
    var um = new THREE.MeshStandardMaterial({ color: 0x121416, roughness: 0.8, side: THREE.DoubleSide }); um.userData.v8Skip = true;
    function shape(poly, ext) { var pts = poly.map(function (q) { return new THREE.Vector2(q[0], -q[1]); }); if (ext) { pts = pts.map(function (v) { var l = Math.hypot(v.x, 0); return new THREE.Vector2(v.x + Math.sign(v.x) * ext, v.y); }); } return new THREE.Shape(pts); }
    [[0, true], [LOW, false]].forEach(function (d) {
      var sh = shape(C.outerPolygon, 0.12); if (d[1]) sh.holes.push(new THREE.Path(C.upperOpening.map(function (q) { return new THREE.Vector2(q[0], -q[1]); })));
      var g = new THREE.ShapeGeometry(sh, 24), m = new THREE.Mesh(g, fm); m.rotation.x = -Math.PI / 2; m.position.y = d[0] - 0.006; m.name = 'FloorFill'; m.userData.v8Skip = true; m.userData.noCollide = true; root.add(m);
      if (d[1]) { var u = new THREE.Mesh(g, um); u.rotation.x = -Math.PI / 2; u.position.y = -0.25; u.name = 'FloorFillUnder'; u.userData.v8Skip = true; u.userData.noCollide = true; root.add(u); }
    });
    // slab edge round the opening so the upper floor has a visible thickness from below
    var pts = C.upperOpening.map(function (q) { return new THREE.Vector3(q[0], 0, q[1]); }), pos = [], idx = [];
    for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length], v = pos.length / 3; pos.push(a.x, 0, a.z, b.x, 0, b.z, b.x, -0.25, b.z, a.x, -0.25, a.z); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    var eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); eg.setIndex(idx); eg.computeVertexNormals(); var e = new THREE.Mesh(eg, um); e.name = 'OpeningEdge'; e.userData.v8Skip = true; e.userData.noCollide = true; root.add(e);
  }
  function buildUnderlay(root) {
    var bm = new THREE.MeshStandardMaterial({ color: 0x151619, roughness: 0.5, metalness: 0.3 }); bm.userData.v8Skip = true; var bs = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.4), bm); bs.rotation.x = -Math.PI / 2; bs.position.set(0, 0.006, -23.0); bs.name = 'BowFloorStrip'; bs.userData.v8Skip = true; bs.userData.noCollide = true; root.add(bs);
    var um = new THREE.MeshBasicMaterial({ color: 0x1e2024, fog: false }); um.userData.v8Skip = true;
    var d = new THREE.Mesh(new THREE.CircleGeometry(17, 64), um); d.rotation.x = -Math.PI / 2; d.position.set(0, LOW - 0.04, 36); d.name = 'LowerUnderlay'; d.userData.v8Skip = true; d.userData.noCollide = true; root.add(d);
    var r = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 52), um); r.rotation.x = -Math.PI / 2; r.position.set(0, LOW - 0.04, 0.5); r.name = 'LowerUnderlay'; r.userData.v8Skip = true; r.userData.noCollide = true; root.add(r);
  }
  function buildGarden(root) {
    var y0 = LOW, g = new THREE.Group(); g.name = 'LowerGarden'; root.add(g);
    function lens(k, n) { var pts = [], i, z, w; for (i = 0; i <= n; i++) { z = GD.zc - GD.hl + 2 * GD.hl * i / n; pts.push([gardenHW(z) * k, z]); } for (i = n; i >= 0; i--) { z = GD.zc - GD.hl + 2 * GD.hl * i / n; pts.push([-gardenHW(z) * k, z]); } return pts; }
    function shp(k) { return new THREE.Shape(lens(k, 58).map(function (p) { return new THREE.Vector2(p[0], -p[1]); })); }
    function mat(c, r, e) { var m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 }); if (e) { m.emissive = new THREE.Color(e); m.emissiveIntensity = 0.5; } return m; }
    function add(m, name) { m.name = name; m.userData.v8Skip = true; m.userData.noCollide = true; g.add(m); return m; }
    // curb: gunmetal ring with a pale-blue light line on top
    var outer = shp(1.08), hole = new THREE.Path(); shp(0.97).getPoints(60).forEach(function (p, i) { i ? hole.lineTo(p.x, p.y) : hole.moveTo(p.x, p.y); }); outer.holes.push(hole);
    var curb = add(new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.46, bevelEnabled: false }), mat(0x2a3138, 0.55)), 'GardenCurb'); curb.rotation.x = -Math.PI / 2; curb.position.y = y0;
    var line = add(new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.02, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0x818c9a })), 'GardenCurbLight'); line.rotation.x = -Math.PI / 2; line.position.y = y0 + 0.465;
    // soil + moss
    var soil = add(new THREE.Mesh(new THREE.ShapeGeometry(shp(0.97), 24), mat(0x1a2a16, 0.95, 0x050a04)), 'GardenSoil'); soil.rotation.x = -Math.PI / 2; soil.position.y = y0 + 0.28;
    var PZ = GD.zc + 4.5;   // pond centre z
    // deterministic scatter
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function spot(margin) { for (var t = 0; t < 40; t++) { var z = GD.zc + (rnd() * 2 - 1) * GD.hl * 0.95, w = gardenHW(z) - margin; if (w > 0.15) { var sx0 = (rnd() * 2 - 1) * w; if (Math.pow(sx0 / 1.5, 2) + Math.pow((z - PZ) / 1.15, 2) < 1) continue; return [sx0, z]; } } return [0, GD.zc]; }
    var M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    // frond texture: central rib + leaflets, glowing veins, transparent background
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; var cx = cv.getContext('2d'); cx.scale(2, 2);
    for (var li = 0; li < 14; li++) { var ly = 235 - li * 15, len = 52 * Math.sin(Math.PI * (0.15 + 0.85 * (1 - li / 14)) * 0.95) + 8;
      [-1, 1].forEach(function (sd) { cx.beginPath(); cx.moveTo(64, ly); cx.quadraticCurveTo(64 + sd * len * 0.6, ly - 18, 64 + sd * len, ly - 6); cx.quadraticCurveTo(64 + sd * len * 0.55, ly - 4, 64, ly + 2); cx.fillStyle = li % 2 ? '#7fe08a' : '#a6f0a0'; cx.fill(); cx.strokeStyle = '#e8fff0'; cx.lineWidth = 1; cx.stroke(); }); }
    cx.beginPath(); cx.moveTo(64, 250); cx.lineTo(64, 6); cx.strokeStyle = '#f2fff6'; cx.lineWidth = 3; cx.stroke();
    var ft = new THREE.CanvasTexture(cv); ft.anisotropy = 4;
    var fm = new THREE.MeshStandardMaterial({ map: ft, emissiveMap: ft, emissive: 0x2f8a4a, emissiveIntensity: 0.3, color: 0x2f8a48, roughness: 0.7, alphaTest: 0.35, side: THREE.DoubleSide });
    var fg = new THREE.PlaneGeometry(0.7, 1, 1, 4), fp = fg.attributes.position; for (var vi = 0; vi < fp.count; vi++) { var yy = fp.getY(vi) + 0.5; fp.setY(vi, yy); fp.setZ(vi, yy * yy * 0.45); } fg.computeVertexNormals();
    // shrub clumps: 4 fronds each
    var NC = MOB ? 22 : 36, fr = new THREE.InstancedMesh(fg, fm, NC * 4), ix = 0;
    for (var i = 0; i < NC; i++) { var s2 = spot(0.1), k = 0.5 + rnd() * 0.7, yaw0 = rnd() * 6.28; for (var f = 0; f < 4; f++) { e.set(-(0.15 + rnd() * 0.5), yaw0 + f * 1.57 + (rnd() - .5) * 0.5, 0, 'YXZ'); q.setFromEuler(e); p.set(s2[0], y0 + 0.28, s2[1]); sc.set(k, k, k); fr.setMatrixAt(ix++, M4.compose(p, q, sc)); } }
    add(fr, 'GardenFronds');
    // tall pale trees: 2-segment leaning trunk, big drooping fronds on top, hanging glow vines
    var NT = MOB ? 6 : 9, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.1, 1, 6), mat(0x6f8f74, 0.8, 0x1c3a28), NT * 2),
        crown = new THREE.InstancedMesh(fg, fm, NT * 8), vines = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), new THREE.MeshBasicMaterial({ color: 0x9dffc0 }), NT * 5);
    GD.trees = []; var tx = 0, cxi = 0, vx = 0;
    for (var j = 0; j < NT; j++) { var z = GD.zc - GD.hl * 0.85 + (GD.hl * 1.7) * (j + 0.5) / NT, w = gardenHW(z) - 0.4, x = (j % 2 ? 1 : -1) * w * (0.15 + rnd() * 0.6), h = 2.4 + rnd() * 0.9, lean = (rnd() - .5) * 0.5; if (Math.pow(x / 1.6, 2) + Math.pow((z - PZ) / 1.25, 2) < 1) z += 1.9; GD.trees.push([x, z]);
      var bx = x, bz = z, by = y0 + 0.28;
      for (var sg = 0; sg < 2; sg++) { var ex = bx + lean * (h / 2) * 0.5, ez = bz + (sg ? -0.15 : 0.1), ey = by + h / 2; e.set(0, 0, -lean * 0.5); q.setFromEuler(e); p.set((bx + ex) / 2, (by + ey) / 2, (bz + ez) / 2); sc.set(1 - sg * 0.35, h / 2, 1 - sg * 0.35); trunk.setMatrixAt(tx++, M4.compose(p, q, sc)); bx = ex; bz = ez; by = ey; }
      for (var f2 = 0; f2 < 8; f2++) { var ya = f2 * 0.785 + rnd() * 0.3, kk = 1.5 + rnd() * 0.7; e.set(-(0.9 + rnd() * 0.6), ya, 0, 'YXZ'); q.setFromEuler(e); p.set(bx, by, bz); sc.set(kk, kk, kk); crown.setMatrixAt(cxi++, M4.compose(p, q, sc)); }
      for (var v = 0; v < 5; v++) { var vl = 0.8 + rnd() * 1.5, ang = rnd() * 6.28, rr = 0.3 + rnd() * 0.5; q.identity(); p.set(bx + Math.cos(ang) * rr, by - vl / 2 - 0.1, bz + Math.sin(ang) * rr); sc.set(1, vl, 1); vines.setMatrixAt(vx++, M4.compose(p, q, sc)); } }
    add(trunk, 'GardenTrunks'); add(crown, 'GardenCrowns'); add(vines, 'GardenVines');
    // bioluminescent flowers + floating spores
    var NB = MOB ? 40 : 80, orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NB), cols = [0x7ffcff, 0xff7ad9, 0xc8ff7a, 0x9a8cff];
    for (var o = 0; o < NB; o++) { var s3 = spot(0.1), hgt = o % 3 ? 0.35 + rnd() * 0.5 : 1.2 + rnd() * 2.2, rs = o % 3 ? 0.045 : 0.025; p.set(s3[0], y0 + 0.28 + hgt, s3[1]); q.identity(); sc.set(rs, rs, rs); orbs.setMatrixAt(o, M4.compose(p, q, sc)); orbs.setColorAt(o, col.setHex(cols[o % 4])); }
    add(orbs, 'GardenGlow');
    // Dec 1 (user: darker grass, pond, mushrooms, more detail): grass carpet, pond with stone rim + lily pads, glowing mushroom clusters, rocks, stepping stones
    var gcv = document.createElement('canvas'); gcv.width = 256; gcv.height = 256; var gx = gcv.getContext('2d'); gx.fillStyle = '#16421f'; gx.fillRect(0, 0, 256, 256);
    for (var gi = 0; gi < 2600; gi++) { var gxx = Math.random() * 256, gyy = Math.random() * 256, gh = 5 + Math.random() * 11; gx.strokeStyle = ['#0f3318', '#1d5a2b', '#256a33', '#0c2a14'][gi % 4]; gx.lineWidth = 1.3; gx.beginPath(); gx.moveTo(gxx, gyy); gx.lineTo(gxx + (Math.random() - .5) * 5, gyy - gh); gx.stroke(); }
    var gtex = new THREE.CanvasTexture(gcv); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(4, 28); gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 4;
    var grassG = new THREE.ShapeGeometry(shp(0.97), 24), gpos = grassG.attributes.position, guv = new Float32Array(gpos.count * 2); for (var gv = 0; gv < gpos.count; gv++) { guv[gv * 2] = gpos.getX(gv) * 0.5; guv[gv * 2 + 1] = gpos.getY(gv) * 0.5; } grassG.setAttribute('uv', new THREE.BufferAttribute(guv, 2));
    var grass = add(new THREE.Mesh(grassG, new THREE.MeshStandardMaterial({ map: gtex, color: 0x5a8a5e, roughness: 0.95, metalness: 0 })), 'GardenGrass'); grass.rotation.x = -Math.PI / 2; grass.position.y = y0 + 0.3;
    // pond
    var pond = add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0x0b3a52, emissive: 0x0a6a8a, emissiveIntensity: 0.55, roughness: 0.04, metalness: 0.4 })), 'GardenPond'); pond.rotation.x = -Math.PI / 2; pond.scale.set(1.35, 1.0, 1); pond.position.set(0, y0 + 0.315, PZ);
    var pondGlow = add(new THREE.Mesh(new THREE.RingGeometry(0.55, 0.62, 40), new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.5 })), 'GardenPondRipple'); pondGlow.rotation.x = -Math.PI / 2; pondGlow.scale.set(1.35, 1.0, 1); pondGlow.position.set(0.1, y0 + 0.322, PZ - 0.05);
    var NR = 22, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(0x4a5560, 0.9), NR);
    for (var ri2 = 0; ri2 < NR; ri2++) { var ra = ri2 / NR * 6.283 + rnd() * 0.2, rk = 0.09 + rnd() * 0.09; p.set(Math.cos(ra) * 1.5, y0 + 0.33, PZ + Math.sin(ra) * 1.12); e.set(rnd(), rnd() * 6, rnd(), 'XYZ'); q.setFromEuler(e); sc.set(rk * 1.5, rk, rk * 1.3); rocks.setMatrixAt(ri2, M4.compose(p, q, sc)); }
    add(rocks, 'GardenPondRocks');
    var lil = new THREE.InstancedMesh(new THREE.CircleGeometry(0.14, 9), mat(0x2f8f45, 0.7, 0x0a3a18), 7);
    for (var li2 = 0; li2 < 7; li2++) { p.set((rnd() - .5) * 1.7, y0 + 0.325, PZ + (rnd() - .5) * 1.1); e.set(-Math.PI / 2, 0, rnd() * 6); q.setFromEuler(e); sc.set(1, 1, 1); lil.setMatrixAt(li2, M4.compose(p, q, sc)); }
    add(lil, 'GardenLilyPads');
    // mushroom clusters (glowing caps) near the pond and scattered
    var NM = MOB ? 24 : 48, mst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.07, 1, 6), mat(0x8a8a78, 0.8), NM),
        mcap = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.45), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.35 }), NM), mcols = [0xff5a6e, 0xb68cff, 0x5ae0d0, 0xffb25a], mi = 0;
    for (var mc = 0; mc < (MOB ? 8 : 16) && mi < NM; mc++) { var base = mc < 6 ? [Math.cos(mc * 1.1 + 0.4) * 1.9, PZ + Math.sin(mc * 1.1 + 0.4) * 1.5] : spot(0.2); if (mc < 6 && Math.abs(base[0]) > gardenHW(base[1]) - 0.15) base = spot(0.2);
      for (var mm = 0; mm < 3 && mi < NM; mm++) { var mh = 0.12 + rnd() * 0.22, mr = 0.07 + rnd() * 0.09; p.set(base[0] + (rnd() - .5) * 0.35, y0 + 0.3 + mh / 2, base[1] + (rnd() - .5) * 0.35); q.identity(); sc.set(1, mh, 1); mst.setMatrixAt(mi, M4.compose(p, q, sc)); p.y = y0 + 0.3 + mh; e.set((rnd() - .5) * 0.3, 0, (rnd() - .5) * 0.3); q.setFromEuler(e); sc.set(mr, mr * 0.7, mr); mcap.setMatrixAt(mi, M4.compose(p, q, sc)); mcap.setColorAt(mi, col.setHex(mcols[(mc + mm) % 4])); mi++; } }
    mst.count = mi; mcap.count = mi; add(mst, 'GardenMushStems'); add(mcap, 'GardenMushCaps');
    // stepping stones winding down the bed
    var NS = 16, stn = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 7), mat(0x59636e, 0.85), NS);
    for (var si = 0; si < NS; si++) { var sz = GD.zc - GD.hl * 0.8 + (GD.hl * 1.6) * si / (NS - 1); if (Math.abs(sz - PZ) < 1.6) sz += 2.2; p.set(Math.sin(si * 0.9) * 0.5, y0 + 0.33, sz); q.identity(); sc.set(1, 1, 1); stn.setMatrixAt(si, M4.compose(p, q, sc)); }
    add(stn, 'GardenStones');
  }

  // ── Nov 28 REBUILD (user: "just a plain ass stairwell"): ONE wide flight per side, wall to wall (Library wall r 10.2 -> shaft wall r 16),
  // open to the tall lit shaft, no tunnel / kit rails / foyer arches. Same footprint as before (foot θ 0.41, top θ 1.92, landing to 2.18) so
  // the map routes, spawns and Library stair doors still line up. Treads/risers = 34 plain steps of 17.5 cm; a flat landing in front of the Library door.
  var ST_T0 = SPEC.stairs.t0, ST_T1 = SPEC.stairs.t1, ST_TE = SPEC.stairs.te, ST_N = SPEC.stairs.n, ST_RI = SPEC.stairs.ri, ST_RO = SPEC.stairs.ro;   // ship-spec.js
  function buildStairs(root) {
    var rise = -LOW / ST_N, d = (ST_T1 - ST_T0) / ST_N;
    var topM = M.steel.clone(); topM.side = THREE.DoubleSide; topM.color.set(0x2f3338); topM.roughness = 0.6; topM.metalness = 0.3; topM.emissive = new THREE.Color(0x0f1112); topM.envMapIntensity = 0.3;
    var risM = topM.clone(); risM.color.set(0x1d1f22); risM.emissive = new THREE.Color(0x08090a);
    var wallM = M.steel.clone(); wallM.side = THREE.DoubleSide; wallM.color.set(0x1b1d20); wallM.roughness = 0.85; wallM.metalness = 0.1; wallM.emissive = new THREE.Color(0x0a0b0c); wallM.envMapIntensity = 0.1;
    var glowM = new THREE.MeshBasicMaterial({ color: 0x8fb8d8, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var lineM = new THREE.MeshBasicMaterial({ color: 0x9cbcd6, fog: false, side: THREE.DoubleSide });
    var railM = new THREE.MeshStandardMaterial({ color: 0x383d43, metalness: 0.85, roughness: 0.35 });
    var flrM = M.floor.clone(); flrM.map = null; flrM.color.set(0x14181e); flrM.emissive = new THREE.Color(0x05070a); flrM.roughness = 0.55; flrM.metalness = 0.3; flrM.envMapIntensity = 0.12; flrM.side = THREE.DoubleSide; flrM.polygonOffset = true; flrM.polygonOffsetFactor = -2; flrM.polygonOffsetUnits = -2;
    function mk(P, I, mat, name, isWalk) {
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      var m = new THREE.Mesh(g, mat); m.name = name; m.userData.v8Skip = true; root.add(m); if (isWalk) walk.push(m); return m;
    }
    function sector(sg, r0, r1, t0, t1, y, nr, nt, mat, name, w) {
      var P = [], I = [], i, j;
      for (i = 0; i <= nr; i++) for (j = 0; j <= nt; j++) { var r = r0 + (r1 - r0) * i / nr, t = t0 + (t1 - t0) * j / nt; P.push(sg * r * Math.sin(t), y, 36 + r * Math.cos(t)); }
      for (i = 0; i < nr; i++) for (j = 0; j < nt; j++) { var a = i * (nt + 1) + j, c = a + nt + 1; I.push(a, a + 1, c + 1, a, c + 1, c); }
      return mk(P, I, mat, name, w);
    }
    function yLine(t) { return t >= ST_T1 ? 0.03 : Math.min(0, LOW + rise + (t - ST_T0) / d * rise); }   // height of the tread nosings along the flight
    function ribbon(sg, r, yFn, h, t0, t1, n, mat, name) {
      var P = [], I = [], j; for (j = 0; j <= n; j++) { var t = t0 + (t1 - t0) * j / n, y = yFn(t), x = sg * r * Math.sin(t), z = 36 + r * Math.cos(t); P.push(x, y, z, x, y + h, z); if (j < n) { var q = j * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
      return mk(P, I, mat, name, false);
    }
    function rail(sg, r, t0, t1, name) {
      var pts = [], n = Math.max(6, Math.ceil((t1 - t0) / 0.07)), j; for (j = 0; j <= n; j++) { var t = t0 + (t1 - t0) * j / n; pts.push(new THREE.Vector3(sg * r * Math.sin(t), yLine(t) + 0.92, 36 + r * Math.cos(t))); }
      var tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.03, 6, false), railM); tube.name = name; tube.userData.v8Skip = true; root.add(tube);
    }
    function radial(sg, r0, r1, t, y0, y1, mat, name) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(r1 - r0, y1 - y0), mat), rm = (r0 + r1) / 2, cs = Math.cos(t), sn = Math.sin(t);
      m.position.set(sg * rm * sn, (y0 + y1) / 2, 36 + rm * cs); m.rotation.y = Math.atan2(-cs, sg * sn); m.name = name; m.userData.v8Skip = true; root.add(m);
    }
    function quad(P, I, p0, p1, p2, p3) { var v = P.length / 3; [p0, p1, p2, p3].forEach(function (p) { P.push(p[0], p[1], p[2]); }); I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    [1, -1].forEach(function (sg) {
      var tp = [], ti = [], rp = [], ri = [], np = [], ni = [], k;
      function pt(r, t, y) { return [sg * r * Math.sin(t), y, 36 + r * Math.cos(t)]; }
      for (k = 0; k < ST_N; k++) {
        var ta = ST_T0 + k * d, tb = ta + d, y0 = LOW + k * rise, y1 = y0 + rise;
        quad(tp, ti, pt(ST_RI, ta, y1), pt(ST_RO, ta, y1), pt(ST_RO, tb, y1), pt(ST_RI, tb, y1));                          // tread top (walkable)
        quad(rp, ri, pt(ST_RI, ta, y0), pt(ST_RO, ta, y0), pt(ST_RO, ta, y1), pt(ST_RI, ta, y1));                          // riser
        quad(np, ni, pt(ST_RI + 0.1, ta + 0.0015, y1 + 0.004), pt(ST_RO - 0.1, ta + 0.0015, y1 + 0.004), pt(ST_RO - 0.1, ta + 0.006, y1 + 0.004), pt(ST_RI + 0.1, ta + 0.006, y1 + 0.004));   // glowing nosing line
      }
      mk(tp, ti, topM, 'Stair_tread_' + sg, true); mk(rp, ri, risM, 'StairRiser_' + sg, false); mk(np, ni, glowM, 'StairNosing_' + sg, false);
      sector(sg, ST_RI, ST_RO, ST_T1, ST_TE, 0.03, 3, 6, flrM, 'Landing_stair_' + sg, true);                                // top landing in front of the Library door
      var wall = new THREE.Mesh(new THREE.CylinderGeometry(ST_RI + 0.01, ST_RI + 0.01, -LOW, 48, 1, true, sg > 0 ? ST_T0 : -ST_TE, ST_TE - ST_T0), wallM);   // inner wall: the Library wall carried down to the lower deck
      wall.position.set(0, LOW / 2, 36); wall.name = 'StairWallInner'; wall.userData.v8Skip = true; root.add(wall);
      radial(sg, ST_RI + 0.01, ST_RO, ST_TE, LOW, SH_TOP, wallM, 'StairCap');                                                  // closes the top of the flight
      radial(sg, 9.4, ST_RI + 0.01, ST_T0, LOW, SH_TOP, wallM, 'StairFootPlate');                                              // closes the gap behind the inner wall at the foot
      rail(sg, ST_RI + 0.045, ST_T0, ST_T1, 'StairHandrailI'); rail(sg, ST_RO - 0.045, ST_T0, ST_TE - 0.05, 'StairHandrailO');
      ribbon(sg, ST_RI + 0.02, function (t) { return yLine(t) + 2.5; }, 0.05, ST_T0, ST_T1 - 0.2, 22, lineM, 'StairLineI');
      ribbon(sg, ST_RO - 0.02, function (t) { return yLine(t) + 2.5; }, 0.05, ST_T0, ST_TE - 0.03, 28, lineM, 'StairLineO');
      [0.12, 0.45, 0.78].forEach(function (f) { var t = ST_T0 + (ST_T1 - ST_T0) * f, l = new THREE.PointLight(0xcfe6ff, 1.1, 11, 1.5); l.position.set(sg * 13.1 * Math.sin(t), yLine(t) + 2.2, 36 + 13.1 * Math.cos(t)); root.add(l); });
    });
    // lower foyer: one wide floor between the two feet, lit, with the Core door in its wall (the lower core wall r 9.4 is raised to the roof in buildLowerCore)
    sector(1, 9.4, ST_RO, -ST_T0 - 0.02, ST_T0 + 0.02, LOW + 0.012, 4, 12, flrM, 'Floor_foyer', true);
    ribbon(1, 9.38, function () { return LOW + 3.3; }, 0.06, -ST_T0, ST_T0, 20, lineM, 'FoyerLine');
    [[-3.4, 46.5], [3.4, 46.5], [0, 51]].forEach(function (q) { var l = new THREE.PointLight(0xe4f0ff, 1.3, 12, 1.5); l.position.set(q[0], LOW + 2.6, q[1]); root.add(l); });
  }

  // upper core (the Library's outer wall, r 10.2): solid except the front gap and a doorway at each staircase top (θ ±1.38 rad)
  function buildUpperCore(root, cm, H) {
    var R = 10.2, hw = 1.05 / R, gaps = [-2.02, 2.02], cur = -Math.PI + 0.11, parts = [];
    gaps.forEach(function (c) { parts.push([cur, c - hw]); cur = c + hw; }); parts.push([cur, Math.PI - 0.11]);
    function seg(a, b, y0, y1) { var g = new THREE.CylinderGeometry(R, R, y1 - y0, Math.max(4, Math.ceil((b - a) / 0.05)), Math.max(1, Math.round((y1 - y0) / 1.2)), true, a, b - a), m = new THREE.Mesh(g, cm); m.position.set(0, (y0 + y1) / 2, 36); root.add(m); }
    parts.forEach(function (q) { seg(q[0], q[1], 0, H); });
    gaps.forEach(function (c) { seg(c - hw, c + hw, 2.95, H); });                // lintel over each doorway
    seg(Math.PI - 0.11, Math.PI + 0.11, 2.92, H);   /* Dec 1: the Library door's own gap (θ=π) had no lintel = dark hole above the door into the tower */
  }
  // ── Nov 27: STAIRWELL SHAFT, BRAIN WINDOWS, LIGHTING ─────────────────────────────────────────────────────────────
  // The twin stairs spiral round the Library/Engine core inside a shaft: outer wall r 16 from the lower floor to the upper ceiling
  // (D-shaped: it meets the hall mouth at z 25.8), lights, and glass windows in the lower core wall onto the electrogel tank + brain.
  var SH_R = SPEC.shaft.wallR, SH_TOP = SPEC.shaft.roofY, MOUTH = SPEC.shaft.mouthZ;
  function polyWall(root, mat, pts, y0, y1, rows, name) {
    var pos = [], uv = [], idx = [], run = 0, i, j;
    for (i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (j = 0; j < rows; j++) {
        var ya = y0 + (y1 - y0) * j / rows, yb = y0 + (y1 - y0) * (j + 1) / rows, v = pos.length / 3;
        pos.push(a[0], ya, a[1], b[0], ya, b[1], b[0], yb, b[1], a[0], yb, a[1]);
        uv.push(run / 3, ya / 3, (run + L) / 3, ya / 3, (run + L) / 3, yb / 3, run / 3, yb / 3); idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
      run += L;
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, mat); m.name = name || 'wall'; if (/^(ShaftArc|ShaftFront|Part)/.test(m.name)) m.userData.v8Skip = true; root.add(m); return m;
  }
  function arcPts(r, d0, d1, step, cx, cz) { var p = [], n = Math.max(2, Math.ceil(Math.abs(d1 - d0) / step)), k; for (k = 0; k <= n; k++) { var a = (d0 + (d1 - d0) * k / n) * Math.PI / 180; p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return p; }

  // ── Nov 28: windows in the shaft wall + facade round the Core door ───────────────────────────────────────────────

  // Gothic pointed-arch stained-glass window (Nov 28, user ref: church stairwell window): backlit leaded glass in stone tracery, drawn once and shared
  function gothicGlassTex() {
    var W = 256, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d'), i, k;
    x.fillStyle = '#4a443d'; x.fillRect(0, 0, W, H);                                                          // stone spandrels
    function arch(x0, x1, yb, ys, ya) { x.beginPath(); x.moveTo(x0, yb); x.lineTo(x0, ys); x.quadraticCurveTo(x0, (ys + ya) / 2 + 6, (x0 + x1) / 2, ya); x.quadraticCurveTo(x1, (ys + ya) / 2 + 6, x1, ys); x.lineTo(x1, yb); x.closePath(); }
    function glass(x0, x1, yb, ys, ya, hue) {
      x.save(); arch(x0, x1, yb, ys, ya); x.clip();
      var g = x.createLinearGradient(0, ya, 0, yb); g.addColorStop(0, 'hsl(' + hue + ',55%,62%)'); g.addColorStop(0.5, 'hsl(' + (hue + 25) + ',60%,48%)'); g.addColorStop(1, 'hsl(' + (hue - 20) + ',55%,70%)'); x.fillStyle = g; x.fillRect(x0, ya, x1 - x0, yb - ya);
      x.fillStyle = 'rgba(255,240,200,0.45)'; x.beginPath(); x.ellipse((x0 + x1) / 2, (ya + yb) / 2 + 30, (x1 - x0) * 0.4, (yb - ya) * 0.12, 0, 0, 7); x.fill();   // pale clear panes behind the motif
      x.strokeStyle = '#080e27'; x.lineWidth = 3;
      var cx = (x0 + x1) / 2;
      for (k = 0; k < 4; k++) { var yy = yb - 40 - k * 62, sw = (x1 - x0) * (0.38 - k * 0.04);                         // fleur-de-lis style leaves stacked up the lancet
        [-1, 1].forEach(function (sd) { x.fillStyle = k % 2 ? 'rgba(70,170,90,0.9)' : 'rgba(40,150,110,0.9)'; x.beginPath(); x.moveTo(cx, yy); x.bezierCurveTo(cx + sd * sw * 1.5, yy - 10, cx + sd * sw * 1.3, yy - 52, cx + sd * 2, yy - 56); x.closePath(); x.fill(); x.stroke(); });
        x.beginPath(); x.moveTo(cx, yy + 14); x.lineTo(cx, yy - 56); x.stroke(); }
      for (i = 0; i < 10; i++) { x.beginPath(); x.moveTo(x0, yb - i * 52); x.lineTo(x1, yb - i * 52 + (i % 2 ? 18 : -18)); x.stroke(); }          // lead cames
      x.restore();
    }
    glass(28, 122, 504, 250, 150, 95); glass(134, 228, 504, 250, 150, 150);                                    // two lancets
    x.save(); x.beginPath(); x.arc(128, 98, 58, 0, 7); x.clip();                                                // rose: quatrefoil of four coloured petals
    [[128, 60, 40], [128, 136, 140], [90, 98, 110], [166, 98, 70]].forEach(function (p) { var g2 = x.createRadialGradient(p[0], p[1], 2, p[0], p[1], 40); g2.addColorStop(0, 'hsl(' + p[2] + ',70%,75%)'); g2.addColorStop(1, 'hsl(' + (p[2] + 30) + ',55%,40%)'); x.fillStyle = g2; x.beginPath(); x.arc(p[0], p[1], 34, 0, 7); x.fill(); x.strokeStyle = '#080e27'; x.lineWidth = 3; x.stroke(); });
    x.restore();
    x.strokeStyle = '#6f675c'; x.lineWidth = 9; x.beginPath(); x.arc(128, 98, 58, 0, 7); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(128, 250); x.lineTo(128, 512); x.stroke();   // stone tracery
    x.lineWidth = 6; x.strokeStyle = '#6f675c'; arch(28, 122, 504, 250, 150); x.stroke(); arch(134, 228, 504, 250, 150); x.stroke();
    x.lineWidth = 12; x.strokeStyle = '#7a7266'; arch(6, 250, 520, 250, 8); x.stroke();                           // outer pointed arch frame
    var t = new THREE.CanvasTexture(cv); t.anisotropy = 2; return t;
  }
  function stainedPane(root, a1, a2, y0, y1, tex) {
    var n = 8, pos = [], uv = [], idx = [], k, r = SH_R - 0.03;
    for (k = 0; k <= n; k++) { var a = (a1 + (a2 - a1) * k / n) * Math.PI / 180, u = k / n; pos.push(r * Math.cos(a), y0, 36 + r * Math.sin(a), r * Math.cos(a), y1, 36 + r * Math.sin(a)); uv.push(u, 0, u, 1); if (k) { var v = (k - 1) * 2; idx.push(v, v + 2, v + 3, v, v + 3, v + 1); } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, color: 0x86a8e0, side: THREE.DoubleSide, fog: false })); m.name = 'ShaftArcGlass'; m.userData.v8Skip = true; root.add(m);
    var lp = new THREE.PointLight(0x9fe6b8, 0.5, 7, 1.5); lp.position.set((r - 2.2) * Math.cos((a1 + a2) / 360 * Math.PI), (y0 + y1) / 2, 36 + (r - 2.2) * Math.sin((a1 + a2) / 360 * Math.PI)); root.add(lp);   // coloured spill into the foyer
  }
  function buildShaftWindows(root, mat, a0) {
    /* Nov 29 (user: panels read as fake; wanted the WHOLE stairwell as one long space-viewing pane): the shaft wall is open from a0 to end between a sill and a header
       (thin mullions every 15 deg). Outside it is REAL 3D (parallax): starfield + planet + two nacelles (lathe hulls, ribbed, glowing nozzles) with layered additive plumes
       streaming aft (+Z). */
    var end = 180 - a0, WY0 = LOW + 0.9, WY1 = 2.7, CZ = 36, k, A0 = a0 + 1.2, A1 = end - 1.2;
    var fm = new THREE.MeshStandardMaterial({ color: 0x303439, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.3 }), lm = new THREE.MeshBasicMaterial({ color: 0x8fdcff, fog: false });
    polyWall(root, mat, arcPts(SH_R, a0, end, 2, 0, CZ), LOW, WY0, 4, 'ShaftArc');
    polyWall(root, mat, arcPts(SH_R, a0, end, 2, 0, CZ), WY1, SH_TOP, 3, 'ShaftArc');
    [[a0, A0], [A1, end]].forEach(function (q) { polyWall(root, mat, arcPts(SH_R, q[0], q[1], 2, 0, CZ), WY0, WY1, 3, 'ShaftArc'); });
    [WY0, WY1].forEach(function (y) { polyWall(root, fm, arcPts(SH_R - 0.04, A0, A1, 2, 0, CZ), y - 0.09, y + 0.09, 1, 'ShaftWinRail').userData.v8Skip = true; });
    for (var aa = A0; aa <= A1 + 0.1; aa += 15) polyWall(root, fm, arcPts(SH_R - 0.04, aa - 0.35, aa + 0.35, 1, 0, CZ), WY0, WY1, 1, 'ShaftWinPier').userData.v8Skip = true;
    polyWall(root, lm, arcPts(SH_R - 0.06, A0, A1, 2, 0, CZ), WY0 + 0.1, WY0 + 0.14, 1, 'ShaftWinLight').userData.v8Skip = true;
    polyWall(root, lm, arcPts(SH_R - 0.06, A0, A1, 2, 0, CZ), WY1 - 0.14, WY1 - 0.1, 1, 'ShaftWinLight').userData.v8Skip = true;
    var out = new THREE.Group(); out.name = 'ShaftSpace'; out.userData.v8Skip = true; out.userData.noCollide = true; root.add(out);
    // starfield
    var n = 1800, p = new Float32Array(n * 3), c = new Float32Array(n * 3), i, s = 7;
    function R() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (i = 0; i < n; i++) { var u = R() * 2 - 1, t = R() * 6.2832, q = Math.sqrt(1 - u * u), r = 320; p[i * 3] = r * q * Math.cos(t); p[i * 3 + 1] = r * u; p[i * 3 + 2] = CZ + r * q * Math.sin(t); var b = 0.4 + R() * 0.6, w = R(); c[i * 3] = b * (w < 0.2 ? 1 : 0.8); c[i * 3 + 1] = b * 0.9; c[i * 3 + 2] = b * (w > 0.7 ? 1 : 0.85); }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    var stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false, fog: false })); stars.frustumCulled = false; out.add(stars);
    // nebula glow billboards (big soft sprites)
    function sprite(col, x, y, z, sc, op) { var cv = document.createElement('canvas'); cv.width = cv.height = 128; var g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y, z); m.scale.set(sc, sc, 1); out.add(m); return m; }
    sprite('rgba(90,70,200,1)', -160, 60, -60, 260, 0.35); sprite('rgba(40,120,200,1)', 150, -40, 160, 300, 0.3); sprite('rgba(200,90,160,1)', 40, 80, 200, 200, 0.18);
    // planet
    var pl = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ uniforms: {}, fog: false, vertexShader: 'varying vec3 vN, vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vN, vP; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }\n' +
      'void main(){ vec3 L = normalize(vec3(-.6, .35, -.7)); float d = max(0., dot(normalize(vN), L)); float f = .5 * n(vP.xy * .09 + vP.z * .05) + .3 * n(vP.xz * .22) + .2 * n(vP.yz * .5); vec3 land = mix(vec3(.12, .3, .45), vec3(.55, .5, .35), smoothstep(.45, .65, f)); vec3 col = land * (.04 + d * 1.05); float rim = pow(1. - max(0., dot(normalize(vN), vec3(0., 0., 1.))), 3.); col += vec3(.2, .5, 1.) * rim * (.15 + d * .5); gl_FragColor = vec4(col, 1.); }' }));
    pl.position.set(-150, -25, 120); out.add(pl);
    // nacelles
    var hullM = new THREE.MeshStandardMaterial({ color: 0xb8733f, emissive: 0x17131a, roughness: 0.42, metalness: 0.7, envMapIntensity: 0.6 }), darkM = new THREE.MeshStandardMaterial({ color: 0x6b3c1d, emissive: 0x1e0e05, roughness: 0.5, metalness: 0.7 }), glowM = new THREE.MeshBasicMaterial({ color: 0xbfeaff, fog: false });
    var prof = [[0.0, 0.0], [0.5, 0.9], [1.5, 1.45], [3, 1.62], [10, 1.62], [11, 1.5], [12, 1.62], [13, 1.45], [13.4, 1.3]], pts = prof.map(function (q) { return new THREE.Vector2(q[1], q[0]); });
    var plumeFS = 'varying vec2 vUv; uniform float uT, uA; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }\n' +
      'void main(){ float s = vUv.y, a = vUv.x; float q = .55 * n(vec2(a * 14., s * 6. - uT * 3.)) + .3 * n(vec2(a * 28., s * 12. - uT * 5.5)) + .15 * n(vec2(a * 50., s * 20. - uT * 9.)); float fall = pow(1. - s, 1.3); float core = pow(1. - s, 2.6); vec3 col = mix(vec3(.1, .3, 1.), vec3(.5, .9, 1.), core) + vec3(1.) * pow(core, 3.) * .8; float al = (q * .9 + .25) * fall * uA; al *= smoothstep(0., .04, s); gl_FragColor = vec4(col * (.6 + q), al); }';
    var plumes = [];
    [-1, 1].forEach(function (sd, ix) {
      var g = new THREE.Group(); g.position.set(sd * 24.5, -1.4, 36 + 12); out.add(g);
      var body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), hullM); body.rotation.x = Math.PI / 2; body.position.z = -13.4; g.add(body); body.userData.v8Skip = true;
      for (var j = 0; j < 7; j++) { var ring = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.07, 6, 28), darkM); ring.position.z = -11.5 + j * 1.25; g.add(ring); }
      [-8.5, -3.5].forEach(function (pz) { var wx = Math.sqrt(Math.max(0, SH_R * SH_R - Math.pow(36 + 12 + pz - CZ, 2))), ex = -sd * (24.5 - wx + 0.4), ey = WY1 + 1.4 + 0.9, sx = 0, sy = 0.9, dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy), py = new THREE.Mesh(new THREE.BoxGeometry(len, 0.55, 0.5), hullM); py.position.set((sx + ex) / 2, (sy + ey) / 2, pz); py.rotation.z = Math.atan2(dy, dx); g.add(py); });   /* pylons: nacelle body back to the hull wall */
      var strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 8), glowM); strip.position.set(0, 1.64, -6.5); g.add(strip);
      var noz = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.18, 8, 32), glowM); noz.position.z = 0.1; g.add(noz);
      var pm = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1, 24, 1, true), darkM); pm.visible = false; g.add(pm);
      [[1.25, 24, 0.9], [0.9, 30, 0.8], [1.9, 18, 0.35]].forEach(function (L, li) {
        var geo = new THREE.CylinderGeometry(L[0] * 0.15, L[0], L[1], 20, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, L[1] / 2);
        var uv = geo.attributes.uv; for (var z = 0; z < uv.count; z++) uv.setY(z, geo.attributes.position.getZ(z) / L[1]);
        var m = new THREE.ShaderMaterial({ uniforms: { uT: { value: ix * 3 + li }, uA: { value: L[2] } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: plumeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
        var pmesh = new THREE.Mesh(geo, m); pmesh.frustumCulled = false; g.add(pmesh); plumes.push({ m: m, off: ix * 3 + li });
      });
      var gl = sprite('rgba(120,200,255,1)', g.position.x, g.position.y, g.position.z + 1, 9, 0.8);
      var lp = new THREE.PointLight(0x6fb8ff, 1.2, 40, 1.5); lp.position.set(g.position.x * 0.5, g.position.y, g.position.z + 6); root.add(lp);
    });
    var clk = new THREE.Object3D(); clk.onBeforeRender = function () {}; out.add(clk);
    stars.onBeforeRender = function () { var t = performance.now() / 1000; plumes.forEach(function (q) { q.m.uniforms.uT.value = t + q.off; }); };
  }
  function buildCoreFacade(root) {
    var CZ = 36, R0 = 9.4, R1 = 9.74, TH0 = 0.135, TH1 = 0.40, H = SH_TOP - LOW, k, side;
    var cv = document.createElement('canvas'); cv.width = cv.height = 256; var x = cv.getContext('2d'), i;
    x.fillStyle = '#112257'; x.fillRect(0, 0, 256, 256);
    for (i = 0; i < 700; i++) { x.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',0.035)'; x.fillRect(0, Math.random() * 256, 256, 1); }
    x.strokeStyle = '#081235'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 252); x.strokeStyle = 'rgba(160,200,225,0.18)'; x.lineWidth = 1.5; x.strokeRect(9, 9, 238, 238);
    x.fillStyle = '#060e2f'; [[18, 18], [238, 18], [18, 238], [238, 238]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill(); });
    var base = new THREE.CanvasTexture(cv); base.wrapS = base.wrapT = THREE.RepeatWrapping;
    function pm(w) { var t = base.clone(); t.needsUpdate = true; t.repeat.set(w / 2.2, H / 2.2); return new THREE.MeshStandardMaterial({ map: t, color: 0x4a545e, roughness: 0.55, metalness: 0.45, envMapIntensity: 0.25, side: THREE.DoubleSide }); }
    var steel = new THREE.MeshStandardMaterial({ color: 0x383d43, roughness: 0.4, metalness: 0.75, envMapIntensity: 0.3 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide });
    var glow = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, fog: false }), teal = new THREE.MeshBasicMaterial({ color: 0x3fe0c8, fog: false });
    function put(m, name) { m.name = name; m.userData.v8Skip = true; root.add(m); return m; }
    function polar(r, th, y) { return [r * Math.sin(th), y, CZ + r * Math.cos(th)]; }
    function cyl(a, b, r, y0, y1, mat, name) { var g = new THREE.CylinderGeometry(r, r, y1 - y0, Math.max(4, Math.ceil((b - a) / 0.04)), Math.max(1, Math.round((y1 - y0) / 1.5)), true, a, b - a), m = new THREE.Mesh(g, mat); m.position.set(0, (y0 + y1) / 2, CZ); return put(m, name); }
    function box(w, h, d, r, th, y, mat, name) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), p = polar(r, th, y); m.position.set(p[0], p[1], p[2]); m.rotation.y = th; return put(m, name); }
    var OPEN = LOW + 3.05;                                                                           // top of the doorway opening
    [-1, 1].forEach(function (sd) {
      var a = sd > 0 ? TH0 : -TH1, b = sd > 0 ? TH1 : -TH0, w = (TH1 - TH0) * R1;
      cyl(a, b, R1, LOW, SH_TOP, pm(w), 'CoreWallFacade');                                          // full-height front panel either side of the door
      box(0.34, H, 0.5, R1 + 0.06, sd * (TH1 + 0.012), LOW + H / 2, steel, 'CoreWallPilaster');   // outer pilaster
      box(0.05, H - 0.4, 0.06, R1 + 0.33, sd * (TH1 + 0.012), LOW + H / 2, glow, 'CoreFacadeLight'); // its pale light line
      box(0.3, OPEN - LOW + 0.2, 0.62, R1 + 0.1, sd * (TH0 - 0.004), (LOW + OPEN) / 2, steel, 'CoreWallJamb');   // door-side pilaster (the surround)
      box(0.05, OPEN - LOW - 0.1, 0.06, R1 + 0.42, sd * (TH0 + 0.005), (LOW + OPEN) / 2, teal, 'CoreFacadeLight');
      box(2 * 0.14, 3.4, 0.05, (R0 + R1) / 2, sd * 0.001 + sd * (TH0 - 0.02), LOW + 1.5, dark, 'CoreFacadeReveal').visible = false;
    });
    cyl(-TH0, TH0, R1, OPEN, SH_TOP, pm(2 * TH0 * R1), 'CoreWallFacade');                          // panel over the door
    cyl(-TH0, TH0, R0 + 0.04, LOW, OPEN, dark, 'CoreFacadeSoffit').visible = false;
    box(3.7, 0.3, 0.8, R1 + 0.12, 0, OPEN + 0.15, steel, 'CoreWallHeader');                          // projecting header over the doorway
    box(3.4, 0.05, 0.06, R1 + 0.52, 0, OPEN - 0.02, teal, 'CoreFacadeLight');
    // soffit + reveal jambs (inside the opening, between the Core wall and the facade skin)
    box(2.8, 0.1, R1 - R0, (R0 + R1) / 2, 0, OPEN - 0.05, dark, 'CoreFacadeSoffit');
    [-1, 1].forEach(function (sd) { box(0.1, OPEN - LOW, R1 - R0, (R0 + R1) / 2, sd * 0.136, (LOW + OPEN) / 2, dark, 'CoreFacadeReveal'); });
    // emblem: glowing ring + core dot above the header, flanked by two light bars
    (function () {
      var p = polar(R1 + 0.03, 0, LOW + 5.1), ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 48), teal), dot = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), teal), r2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.93, 48), glow);
      [ring, dot, r2].forEach(function (m) { m.position.set(p[0], p[1], p[2]); put(m, 'CoreFacadeEmblem'); });
      [-1, 1].forEach(function (sd) { box(1.5, 0.05, 0.05, R1 + 0.04, sd * 0.19, LOW + 5.1, glow, 'CoreFacadeLight'); });
    })();
    // horizontal light bands across both panels
    [LOW + 6.3, LOW + 7.6].forEach(function (y) { [-1, 1].forEach(function (sd) { var a = sd > 0 ? TH0 + 0.02 : -TH1 + 0.02, b = sd > 0 ? TH1 - 0.02 : -TH0 - 0.02; cyl(a, b, R1 + 0.02, y, y + 0.05, glow, 'CoreFacadeLight'); }); });
    // a warm-white spot on the facade so the foyer reads lit
    var pl = new THREE.PointLight(0xd8e8ff, 1.0, 9, 1.5); pl.position.set(0, LOW + 3.6, CZ + R1 + 2.2); root.add(pl);
  }
  function buildStairShaft(root) {
    var mat = M.steel.clone(); mat.side = THREE.DoubleSide; mat.color.set(0x17191b); mat.roughness = 0.7; mat.envMapIntensity = 0.3; root.userData.shaftMat = mat;
    var a0 = Math.asin(-(36 - MOUTH) / SH_R) * 180 / Math.PI;                 // where r 16 crosses z 25.8  (≈ −40.8°)
    var xE = SH_R * Math.cos(a0 * Math.PI / 180);
    buildShaftWindows(root, mat, a0);   /* Nov 28 (user: 'behind me shouldn't there be windows'): five tall slot windows onto space in the curved wall behind the foyer */
    /* Dec 1: facade arch removed (user) */ buildUnderlay(root);              /* Nov 28 (user: 'add a front-facing cover around the door'): framed facade on the Core wall at the stair foot */
    polyWall(root, mat, [[xE, MOUTH], [2.62, MOUTH]], LOW, SH_TOP, 9, 'ShaftFrontE');                     // flat front either side of the hall mouth
    polyWall(root, mat, [[-xE, MOUTH], [-2.62, MOUTH]], LOW, SH_TOP, 9, 'ShaftFrontW');
    // Nov 27 (user sketch: stairs live inside a CLOSED tower round the core): roof over the whole shaft, hole = the Library wall r 10.2
    (function () {
      var sh = new THREE.Shape(), k, n = 72;
      for (k = 0; k <= n; k++) { var an = (a0 + (180 - 2 * a0) * k / n) * Math.PI / 180; sh[k ? 'lineTo' : 'moveTo'](SH_R * Math.cos(an), 36 + SH_R * Math.sin(an)); }
      sh.lineTo(-xE, MOUTH); sh.lineTo(xE, MOUTH);
      var hole = new THREE.Path(); for (k = 0; k <= 64; k++) { var b2 = k / 64 * Math.PI * 2; hole[k ? 'lineTo' : 'moveTo'](10.2 * Math.cos(b2), 36 + 10.2 * Math.sin(b2)); } sh.holes.push(hole);
      var g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2);      /* shape x,y → x,z ; flip so y is up */
      var pos = g.attributes.position; for (k = 0; k < pos.count; k++) pos.setY(k, SH_TOP);
      var cm2 = mat.clone(); cm2.polygonOffset = true; cm2.polygonOffsetFactor = 1; cm2.polygonOffsetUnits = 1;
      var roof = new THREE.Mesh(g, cm2); roof.name = 'ShaftRoof'; roof.userData.v8Skip = true; root.add(roof);
      var lid = new THREE.Mesh(new THREE.CircleGeometry(10.25, 72), cm2); lid.rotation.x = Math.PI / 2; lid.position.set(0, SH_TOP, 36); lid.name = 'CoreLid'; lid.userData.v8Skip = true; root.add(lid);   /* the Library wall r 10.2 had no roof: looking up from the stairs showed the void */
    })();
    // Dec 3 (stairwell ceiling): the shaft roof was a flat black slab — radial ribs, two concentric light rings and glowing panel pairs on its underside
    (function () {
      var ribs = [], pans = [], k, n = 13, ya = SH_TOP - 0.03;
      function strip(ang, r0, r1, w, out) { var c = Math.cos(ang), sn = Math.sin(ang), px = -sn * w / 2, pz = c * w / 2, x0 = r0 * c, z0 = 36 + r0 * sn, x1 = r1 * c, z1 = 36 + r1 * sn;
        out.push([x0 - px, z0 - pz, x0 + px, z0 + pz, x1 + px, z1 + pz, x1 - px, z1 - pz]); }
      for (k = 0; k <= n; k++) { var an = (a0 + (180 - 2 * a0) * k / n) * Math.PI / 180; strip(an, 10.4, SH_R - 0.2, 0.22, ribs);
        if (k < n) { var am = (a0 + (180 - 2 * a0) * (k + 0.5) / n) * Math.PI / 180; strip(am, 11.8, 12.6, 0.55, pans); strip(am, 14.0, 14.8, 0.55, pans); } }
      function mk(list, hex, y, nm) { var pos = []; list.forEach(function (q) { pos.push(q[0], y, q[1], q[2], y, q[3], q[4], y, q[5], q[0], y, q[1], q[4], y, q[5], q[6], y, q[7]); });
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, toneMapped: false })); m.name = nm; m.userData.v8Skip = true; m.userData.noCollide = true; root.add(m); }
      mk(ribs, 0x1b2026, ya, 'ShaftRoofRibs'); mk(pans, 0x6fa6c8, ya - 0.005, 'ShaftRoofPanels');
      [11.2, 15.6].forEach(function (R, i) { var rg = new THREE.RingGeometry(R - 0.025, R + 0.025, 96, 1, (a0 * Math.PI / 180), ((180 - 2 * a0) * Math.PI / 180)); rg.rotateX(Math.PI / 2);
        /* ring lies in x/y of the shape → after rotateX it is in x/z about the origin; recentre on the Library axis */ rg.translate(0, ya - 0.01, 36);
        var rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x3f86ad, side: THREE.DoubleSide, toneMapped: false })); rm.name = 'ShaftRoofRing' + i; rm.userData.v8Skip = true; rm.userData.noCollide = true; root.add(rm); });
    })();
    // upper-deck lintel over the hall mouth + lower-deck partition with its doorway (door 'lowerhall' at z 24.9)
    var pm = mat;
    polyWall(root, pm, [[-2.62, 24.9], [-1.05, 24.9]], LOW, -0.23, 3, 'PartL'); polyWall(root, pm, [[1.05, 24.9], [2.62, 24.9]], LOW, -0.23, 3, 'PartR');
    polyWall(root, pm, [[-1.05, 24.9], [1.05, 24.9]], LOW + 2.95, -0.23, 1, 'PartLintel');
    polyWall(root, pm, [[-2.62, 24.9], [-2.62, 27.1]], LOW, -0.23, 3, 'NTunnelL'); polyWall(root, pm, [[2.62, 24.9], [2.62, 27.1]], LOW, -0.23, 3, 'NTunnelR');
    // north-tunnel floor + roof (the kit's Aft_Transition floor slabs that used to carry these covered the whole stair shaft and are no longer loaded)
    (function () { var fm = new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }), g = new THREE.PlaneGeometry(5.24, 1.4); g.rotateX(-Math.PI / 2);
      var fl = new THREE.Mesh(g, fm); fl.name = 'Floor_tunnel'; fl.position.set(0, LOW + 0.005, 26.4); fl.userData.v8Skip = true; root.add(fl); walk.push(fl);
      var rf = new THREE.Mesh(g, fm); rf.name = 'TunnelRoof'; rf.position.set(0, -0.23, 26.4); rf.userData.v8Skip = true; root.add(rf); })();
    (function () { var pl = new THREE.PointLight(0xd8e8ff, 1.2, 7, 1.5); pl.position.set(0, LOW + 2.4, 25.9); root.add(pl); var bm2 = new THREE.MeshBasicMaterial({ color: 0x4fa8c4, fog: false }); [-1.05, 1.05].forEach(function (x) { var ln = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.9, 0.05), bm2); ln.position.set(x, LOW + 1.5, 24.95); ln.name = 'ArchLine'; ln.userData.v8Skip = true; root.add(ln); }); })();   // Nov 28: sealed passage from the lower-hall door to the north Core door
    // thin light lines round the shaft + a bronze band at each deck
    [[LOW + 0.55, M.teal], [-0.34, M.gun], [2.95, M.amber]].forEach(function (q) { polyWall(root, q[1], arcPts(SH_R - 0.04, a0, 180 - a0, 2, 0, 36), q[0], q[0] + 0.07, 1, 'ShaftBand'); });
    // lights: white-blue, spread down the shaft (fewer on phones)
    var L = MOB ? [[0, -4.6], [90, -3.2], [180, -4.6], [60, 0.8], [120, 0.8]] : [[0, -4.6], [45, -3.0], [90, -4.6], [135, -3.0], [180, -4.6], [30, 0.8], [90, 0.8], [150, 0.8], [60, -1.6], [120, -1.6]];
    L.forEach(function (q) { var a = q[0] * Math.PI / 180, l = new THREE.PointLight(0xd8e8ff, 0.8, 13, 1.5); l.position.set(12.9 * Math.cos(a), q[1], 36 + 12.9 * Math.sin(a)); root.add(l); });
    [-1, 1].forEach(function (d) { var ll = new THREE.PointLight(0xd8e8ff, 0.3, 8, 1.5); ll.position.set(d * 10.6, 2.4, 29.2); root.add(ll); });   // upper landings: the Library wall beside the door read black
    var mid = new THREE.PointLight(0xd8e8ff, 0.8, 14, 1.5); mid.position.set(0, -2.8, 44.5); root.add(mid);       // base of the stairs, between the two flights
  }
  // glass portholes in the lower core wall (r 9.4, y LOW … −0.23): θ is CylinderGeometry's (from +z toward +x)
  function buildLowerCore(root, cm, HL) {
    var R = 9.4, h = HL, y0 = LOW, WIN = [], wins = [], k;
    WIN.forEach(function (w) { wins.push(w); wins.push([-w[1], -w[0]]); }); wins.sort(function (a, b) { return a[0] - b[0]; });
    var cursor = -Math.PI + 0.118, solid = [];
    wins.forEach(function (w) { solid.push([cursor, w[0]]); cursor = w[1]; }); solid.push([cursor, Math.PI - 0.118]);
    // Nov 27: gap for the 'core' door (θ 0, z 45.4) — the wall was solid behind the open door, so the portal photo sat inside it (user: 'flat grey wall in the arch')
    var GAPW = 0.118; solid = solid.reduce(function (o, q) { if (q[0] < 0 && q[1] > 0) { o.push([q[0], -GAPW]); o.push([GAPW, q[1]]); } else o.push(q); return o; }, []);
    function seg(a, b, mat, r, hh, yc) { var g = new THREE.CylinderGeometry(r, r, hh, Math.max(4, Math.ceil((b - a) / 0.05)), Math.max(1, Math.round(hh / 1.2)), true, a, b - a), m = new THREE.Mesh(g, mat); m.position.set(0, yc, 36); root.add(m); return m; }
    solid.forEach(function (s) { if (s[1] - s[0] > 0.01) seg(s[0], s[1], cm, R, h, y0 + h / 2); });
    var lm = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.75, metalness: 0.15, emissive: new THREE.Color(0x0c0d0f), envMapIntensity: 0.1, side: THREE.DoubleSide });   // door headers: too small for the V8 pass, so they showed the raw warm wall texture
    seg(-GAPW, GAPW, lm, R, h - 2.95, y0 + 2.95 + (h - 2.95) / 2).userData.v8Skip = true;   // lintel over the core door
    (function () { var xm = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.85, metalness: 0.1, emissive: new THREE.Color(0x0a0b0c), envMapIntensity: 0.1, side: THREE.DoubleSide }), top = SH_TOP + 0.23 - 0.23, bot = y0 + h; if (top > bot) { var q = seg(-ST_T0, ST_T0, xm, 10.22, top - bot, (top + bot) / 2);   /* the Library's own wall (r 10.2) is what the foyer actually sees above y -0.23: skin it graphite */ q.userData.v8Skip = true; } })();   // Nov 28: the stair-foot foyer is a tall room: its Core wall runs up to the shaft roof
    seg(Math.PI - GAPW, Math.PI + GAPW, lm, R, h - 2.95, y0 + 2.95 + (h - 2.95) / 2).userData.v8Skip = true;   // lintel over the north core door
    var wy0 = y0 + 0.25, wy1 = -1.2, wh = wy1 - wy0;
    wins.forEach(function (w) {
      var gm = M.glass.clone(); gm.opacity = 0.10; seg(w[0], w[1], gm, R, wh, wy0 + wh / 2);                       // the pane
      seg(w[0], w[1], cm, R, y0 + h - wy1, (wy1 + y0 + h) / 2 - 0.0 + 0.0);                                         // wall above the window
      seg(w[0], w[1], cm, R, 0.25, y0 + 0.125);                                                                    // wall below it
      seg(w[0], w[1], M.bronze, R + 0.03, 0.1, wy1 - 0.05); seg(w[0], w[1], M.bronze, R + 0.03, 0.1, wy0 + 0.05); // bronze rails
      [w[0], w[1]].forEach(function (t) { var p = new THREE.Mesh(new THREE.BoxGeometry(0.14, wh, 0.14), M.bronze); p.position.set((R + 0.03) * Math.sin(t), wy0 + wh / 2, 36 + (R + 0.03) * Math.cos(t)); p.rotation.y = t; root.add(p); });
    });
  }
  // ── Nov 27: ONE VERTICAL CORE (user: brain over reactor, one structure) ──
  // upper: green-hydrogel chamber (glass, r CR) holding the brain, y CB…CT; lower: plasma-column reactor rising from a pit through the engineering
  // gallery to the chamber base; conduits + buttresses tie them together. Gallery ring (walkable, r GI…9.6) at the lower deck.
  var CR = 5.0, CB = -4.6, CT = 2.9, GI = 5.55, PIT = -11.5, CZ = 36, plasma = null;
  function buildCore(sc, root) {
    var g = new THREE.Group(); g.position.set(0, 0, CZ); root.add(g);
    function cyl(r0, r1, y0, y1, mat, open, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, y1 - y0, seg || (MOB ? 40 : 72), 1, !!open), mat); m.position.y = (y0 + y1) / 2; g.add(m); return m; }
    function ring(r, y, t, mat) { var m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, MOB ? 48 : 96), mat); m.rotation.x = Math.PI / 2; m.position.y = y; g.add(m); return m; }
    var gm = M.glass.clone(); gm.color.set(0x7dffb8); gm.opacity = 0.16; gm.side = THREE.DoubleSide; gm.depthWrite = false;
    cyl(CR, CR, CB, CT, gm, true);                                                                                         // chamber glass
    var gel = new THREE.MeshBasicMaterial({ color: 0x0c9a4c, transparent: true, opacity: 0.42, side: THREE.BackSide, depthWrite: false, fog: false });
    cyl(CR - 0.06, CR - 0.06, CB, CT, gel, true);                                                                          // hydrogel glow
    var cap = new THREE.Mesh(new THREE.CircleGeometry(CR, 64), gm); cap.rotation.x = -Math.PI / 2; cap.position.y = CT; g.add(cap);
    var plate = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.35, 64), M.steel); plate.rotation.x = Math.PI / 2; plate.position.y = CB - 0.02; g.add(plate);   // chamber floor (faces down = underside seen from the gallery)
    var plate2 = new THREE.Mesh(new THREE.CircleGeometry(CR, 64), new THREE.MeshStandardMaterial({ color: 0x0c1a16, roughness: 0.5, metalness: 0.7, emissive: 0x1a1d1f, emissiveIntensity: 0.6 })); plate2.rotation.x = -Math.PI / 2; plate2.position.y = CB + 0.02; g.add(plate2);
    [CB, CB + 1.6, 0, CT - 0.05].forEach(function (y, i) { ring(CR + 0.05, y, i === 1 ? 0.07 : 0.16, i === 1 ? M.teal : M.bronze); });
    // reactor: dark housing in the pit, glass plasma column from pit floor to the chamber base
    var pitM = M.steel.clone(); pitM.side = THREE.DoubleSide; pitM.color.set(0x1a1d20);
    cyl(GI - 0.05, GI - 0.05, PIT, LOW, pitM, true);                                                                       // pit wall
    var pf = new THREE.Mesh(new THREE.CircleGeometry(GI, 64), M.steel); pf.rotation.x = -Math.PI / 2; pf.position.y = PIT; g.add(pf);
    var RC = 1.35, cg = gm.clone(); cg.opacity = 0.2; cyl(RC, RC, PIT, CB, cg, true, 40);
    plasma = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform float t; varying vec3 p; void main(){ float a = atan(p.z,p.x); float f = .5+.5*sin(p.y*3.2 - t*2.4 + sin(a*3.+t)*1.5); float g = .5+.5*sin(a*6.+p.y*1.7+t*1.3); float c = f*.6+g*.4; vec3 col = mix(vec3(.05,.45,.9), vec3(.55,1.,.95), c*c); gl_FragColor = vec4(col, .35+.5*c); }' });
    cyl(RC * 0.62, RC * 0.62, PIT, CB, plasma, true, 28);                                                                    // plasma spine
    var spine = cyl(0.3, 0.3, CB, CB + 3.1, new THREE.MeshBasicMaterial({ color: 0x9cffe0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), true, 16);   // reactor → brain stem
    [PIT + 0.5, -9.5, -7.8, -6.2, CB - 0.35].forEach(function (y) { ring(RC + 0.08, y, 0.12, M.bronze); });
    ring(RC + 0.1, PIT + 1.4, 0.05, M.teal);
    // conduits: 8 pipes up the outside of the chamber from the pit to the chamber top, bracketed by the three rings
    var pipe = new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.4, metalness: 0.85 }), i;
    for (i = 0; i < 8; i++) {
      var an = i / 8 * Math.PI * 2 + 0.2, c = Math.cos(an), s2 = Math.sin(an);
      var curve = new THREE.CatmullRomCurve3([new THREE.Vector3(c * (RC + 0.2), PIT + 1.6, s2 * (RC + 0.2)), new THREE.Vector3(c * 3.2, -9.0, s2 * 3.2), new THREE.Vector3(c * (CR + 0.45), -6.0, s2 * (CR + 0.45)), new THREE.Vector3(c * (CR + 0.45), CB + 0.6, s2 * (CR + 0.45)), new THREE.Vector3(c * (CR + 0.45), CT - 0.3, s2 * (CR + 0.45))]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.13, 8, false), pipe));
    }
    // structural buttresses: 4 struts from the gallery rail line up to the chamber base ring
    for (i = 0; i < 4; i++) {
      var ab = i / 4 * Math.PI * 2 + Math.PI / 4, p0 = new THREE.Vector3(Math.cos(ab) * (GI + 0.1), LOW, Math.sin(ab) * (GI + 0.1)), p1 = new THREE.Vector3(Math.cos(ab) * (CR + 0.1), CB, Math.sin(ab) * (CR + 0.1));
      var mid = p0.clone().add(p1).multiplyScalar(0.5), len = p0.distanceTo(p1), st = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, len, 10), M.bronze);
      st.position.copy(mid); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); g.add(st);
    }
    // engineering gallery: walkable ring + inner rail + underside of the mezzanine above
    var gal = new THREE.Mesh(new THREE.RingGeometry(GI, 9.6, MOB ? 72 : 128, 6), (function () { var m = M.floor.clone(); m.side = THREE.DoubleSide; return m; })());
    gal.rotation.x = -Math.PI / 2; gal.position.set(0, LOW + 0.01, CZ); gal.name = 'Floor_gallery'; root.add(gal); walk.push(gal);
    ring(GI + 0.08, LOW + 1.05, 0.04, M.bronze); ring(GI + 0.08, LOW + 0.55, 0.025, M.teal);
    for (i = 0; i < 36; i++) { var ap = i / 36 * Math.PI * 2, po = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), M.steel); po.position.set(Math.cos(ap) * (GI + 0.08), LOW + 0.52, Math.sin(ap) * (GI + 0.08)); g.add(po); }
    var ce = new THREE.Mesh(new THREE.RingGeometry(CR + 0.35, 9.6, 96, 2), (function () { var m = M.steel.clone(); m.side = THREE.DoubleSide; m.color.set(0x1e2124); return m; })()); ce.rotation.x = -Math.PI / 2; ce.position.set(0, -0.23, CZ); root.add(ce);
    // upper mezzanine = the Library ring: walkable annulus round the chamber (Library door is gone: the hall opens straight onto it), inner rail, ceiling + cove
    var mz = new THREE.Mesh(new THREE.RingGeometry(CR + 0.8, 10.45, MOB ? 72 : 128, 6), (function () { var m = M.floor.clone(); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; })());
    mz.rotation.x = -Math.PI / 2; mz.position.set(0, 0.02, CZ); mz.name = 'Floor_mezz'; root.add(mz); walk.push(mz);
    var MR = CR + 0.85; ring(MR, 1.05, 0.04, M.bronze); ring(MR, 0.55, 0.025, M.teal);
    for (i = 0; i < 36; i++) { var aq = i / 36 * Math.PI * 2, pq = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), M.steel); pq.position.set(Math.cos(aq) * MR, 0.52, Math.sin(aq) * MR); g.add(pq); }
    var mc = M.steel.clone(); mc.side = THREE.DoubleSide; mc.color.set(0x1e2124); mc.polygonOffset = true; mc.polygonOffsetFactor = 2; mc.polygonOffsetUnits = 2;
    var mcm = new THREE.Mesh(new THREE.CircleGeometry(10.2, MOB ? 72 : 128), mc); mcm.rotation.x = Math.PI / 2; mcm.position.set(0, 3.24, CZ); root.add(mcm);
    ring(8.6, 3.1, 0.07, new THREE.MeshBasicMaterial({ color: 0x4fa8c4, fog: false })); ring(CR + 0.5, 3.1, 0.06, M.teal);
    [[0, 8], [90, 8], [180, 8], [270, 8]].forEach(function (q) { var a = q[0] * Math.PI / 180, l = new THREE.PointLight(0xd8e8ff, 4.5, 14, 1.6); l.position.set(Math.cos(a) * q[1], 2.5, CZ + Math.sin(a) * q[1]); root.add(l); });
    // brain in the chamber (scaled to sit inside it), lights: green in the chamber, cool white on the gallery, blue on the reactor
    if (AFRAME.components['brain-mesh']) { var br = document.createElement('a-entity'); br.id = 'brain'; br.setAttribute('position', '0 -0.4 ' + CZ); br.setAttribute('scale', '0.55 0.55 0.55'); br.setAttribute('brain-mesh', { detail: MOB ? 'low' : 'high' }); sc.appendChild(br); }
    [[0, -0.4, 0, 0x2dff7a, 2.2, 9], [0, -3.4, 0, 0x2dffa0, 1.6, 8], [0, -8.2, 0, 0x3fb8ff, 5, 12], [0, LOW + 2.4, 7.2, 0xd8e8ff, 4, 12], [0, LOW + 2.4, -7.2, 0xd8e8ff, 4, 12], [7.2, LOW + 2.4, 0, 0xd8e8ff, 4, 12], [-7.2, LOW + 2.4, 0, 0xd8e8ff, 4, 12]].forEach(function (q) { var l = new THREE.PointLight(q[3], q[4], q[5], 1.6); l.position.set(q[0], q[1], CZ + q[2]); root.add(l); });
  }
  // movement limits the floor ray can't see: the shaft wall, the hall-mouth jambs and the lower partition (door open = passable)
  function wallBlocked(fy, x0, z0, x1, z1, lowDoor) {
    if (fy < -3 && gardenHW(z1) > 0 && Math.abs(x1) < gardenHW(z1) * 1.08 + BODY_R) return true;   // the garden bed (lower hall)
    if (z1 > MOUTH - 0.1 && Math.hypot(x1, z1 - 36) > SH_R - 0.35) return true;
    if ((z0 < MOUTH) !== (z1 < MOUTH)) { var t = (MOUTH - z0) / (z1 - z0), xx = x0 + (x1 - x0) * t; if (Math.abs(xx) > 2.45) return true; }
    if (fy < -3 && (z0 < 24.9) !== (z1 < 24.9)) { var t2 = (24.9 - z0) / (z1 - z0), x2 = x0 + (x1 - x0) * t2; if (Math.abs(x2) > 0.95) return true; }
    var r1w = Math.hypot(x1, z1 - 36), th1 = Math.atan2(Math.abs(x1), z1 - 36);   // the flights run wall to wall: keep out of the inner (Library) wall, except at its stair-top door
    if (th1 > ST_T0 + 0.02 && th1 < ST_TE && r1w < (Math.abs(th1 - 2.02) < 0.13 ? 10.0 : SPEC.stairs.ri + BODY_R + 0.05) && r1w > 9.0 && z1 > 25) return true;
    return false;
  }

  // An opaque, depth-tested viewport surface. No hyperspace particles or exterior
  // tunnel geometry exist anywhere else in the atrium scene. Bridge/room effects
  // remain untouched. Sync with the existing ship-wide wf-warp schedule.
  function buildSkylightView(root) {
    var NEAR = 'VARKESH'; try { NEAR = (localStorage.getItem('wf-near') || 'VARKESH').toUpperCase(); } catch (e) {}
    var PCOL = { VARKESH: [0.80, 0.46, 0.28], AURALIS: [0.35, 0.58, 0.78], ORINTH: [0.80, 0.70, 0.50], CRYOVALE: [0.75, 0.88, 0.95], PYRAXIS: [0.85, 0.32, 0.18], MYCELION: [0.45, 0.70, 0.40], NYXARA: [0.45, 0.35, 0.70], 'FERRUM PRIME': [0.62, 0.55, 0.50], THALASSA: [0.25, 0.50, 0.70], VESPERA: [0.85, 0.75, 0.30], SELENITE: [0.50, 0.40, 0.65], 'KHARON FRACTURE': [0.40, 0.25, 0.22] }, pc = PCOL[NEAR] || PCOL.VARKESH;
    var uniforms = { clock: {value:0}, warp: {value:0}, pc: {value: new THREE.Vector3(pc[0], pc[1], pc[2])} };
    var material = new THREE.ShaderMaterial({
      uniforms:uniforms, side:THREE.DoubleSide, depthTest:true, depthWrite:true,
      transparent:false, toneMapped:false, fog:false,
      vertexShader:'varying vec2 uv0; varying vec3 vW; void main(){uv0=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:[
        'uniform float clock; uniform float warp; uniform vec3 pc; varying vec2 uv0; varying vec3 vW;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
        'float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
        'float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7);a*=.5;}return s;}',
        'vec3 starLayer(vec3 d,float sc,float thr,float t){vec3 q=d*sc;vec3 id=floor(q);vec3 f=fract(q)-.5;float hh=h3(id);vec3 off=(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.6;float s=step(thr,hh)*(1.-smoothstep(.02,.2,length(f-off)));float tmp=h3(id+9.);vec3 col=mix(vec3(1.,.72,.5),vec3(.7,.82,1.),tmp);float tw=.82+.18*sin(t*2.+hh*60.);return s*col*tw*(.7+1.6*h3(id+5.));}',
        'vec3 sky(vec3 d){',
        ' float ang=clock*.012;float ca=cos(ang),sa=sin(ang);d.xz=mat2(ca,-sa,sa,ca)*d.xz;',
        ' vec3 col=vec3(.004,.007,.018);',
        ' col+=starLayer(d,70.,.985,clock)+starLayer(d,150.,.992,clock)*.8+starLayer(d,300.,.994,clock)*.55;',
        ' vec3 mn=normalize(vec3(.25,.85,.45));float b=dot(d,mn);float band=exp(-b*b*16.);float nz=fbm(d*5.+3.);float dust=smoothstep(.5,.72,fbm(d*9.+7.));',
        ' vec3 c0=normalize(vec3(.65,.25,.72));float core=pow(max(dot(d,c0),0.),5.);',
        ' col+=band*(vec3(.07,.09,.17)+vec3(.30,.26,.36)*nz)*(1.-.7*dust)+band*core*vec3(.95,.72,.5)*.55;',
        ' vec3 nb=normalize(vec3(-.55,.55,-.45));float nm=exp(-pow(dot(d,nb)-.35,2.)*9.)*fbm(d*2.6+vec3(4.,1.,2.));col+=nm*vec3(.05,.32,.38)*.7+nm*nm*vec3(.5,.1,.45)*.6;',
        ' vec3 sd=normalize(vec3(-.62,.42,-.25));float sg=max(dot(d,sd),0.);col+=vec3(1.,.93,.8)*(pow(sg,900.)*3.5+pow(sg,40.)*.25+pow(sg,6.)*.03);',
        ' vec3 pd=normalize(vec3(.18,.64,-.58));float R=.27;vec3 t1=normalize(cross(pd,vec3(0.,1.,0.)));vec3 t2=cross(pd,t1);vec2 p=vec2(dot(d,t1),dot(d,t2))/sin(R);float r2=dot(p,p);float fwd=dot(d,pd);',
        ' vec3 sL=normalize(vec3(dot(sd,t1),dot(sd,t2),dot(sd,pd)));',
        ' if(fwd>0.){ if(r2<1.){vec3 N=vec3(p,sqrt(1.-r2));float lam=clamp(dot(N,sL),0.,1.);float lat=N.y;vec3 sp=N*3.+vec3(clock*.01,0.,0.);float surf=fbm(sp)*.6+.4*fbm(sp*3.);float bands=.5+.5*sin(lat*9.+fbm(sp*2.)*3.);vec3 pcol=pc*(.55+.45*surf)*(.8+.3*bands);float cl=smoothstep(.55,.8,fbm(N*5.+vec3(clock*.03,0.,0.)));pcol=mix(pcol,vec3(.95),cl*.5);float rim=pow(1.-N.z,3.);vec3 lit=pcol*(.03+1.25*lam)+rim*vec3(.35,.55,1.)*(.15+lam*.9);float term=smoothstep(0.,.18,dot(N,sL));lit+=vec3(.9,.45,.2)*pow(max(-dot(N,sL),0.),2.)*.02*rim;col=lit;}',
        '  else {float hl=exp(-(sqrt(r2)-1.)*16.);float dayside=clamp(dot(normalize(vec3(p,.2)),sL)*.5+.5,0.,1.);col+=vec3(.25,.45,1.)*hl*.55*dayside;} }',
        ' vec3 md=normalize(vec3(-.3,.75,.55));float mr=.055;vec3 m1=normalize(cross(md,vec3(0.,1.,0.)));vec3 m2=cross(md,m1);vec2 mp=vec2(dot(d,m1),dot(d,m2))/sin(mr);float mr2=dot(mp,mp);if(dot(d,md)>0.&&mr2<1.){vec3 N=vec3(mp,sqrt(1.-mr2));vec3 ml=normalize(vec3(dot(sd,m1),dot(sd,m2),dot(sd,md)));float lam=clamp(dot(N,ml),0.,1.);col=vec3(.62,.6,.58)*(.85+.3*fbm(N*6.))*(.02+lam);}',
        ' return col;}',
        'void main(){',
        'vec3 d=normalize(vW-cameraPosition);',
        'vec3 quiet=sky(d);',
        'float lane=floor(uv0.x*100.);float n=h(vec2(lane,4.));',
        'float z=fract(uv0.y*(3.+n*8.)+clock*(1.3+n*2.5)+n*31.);',
        'float line=pow(max(0.,1.-abs(fract(uv0.x*100.)-.5)*2.),5.);',
        'float tail=pow(max(0.,1.-z),5.);',
        'vec3 fast=quiet*(1.-.5*warp)+vec3(.01,.02,.05)*warp+line*tail*vec3(.2,.4,.8)*(.25+n*.5)*warp;',
        'fast=fast*.9+vec3(.008,.014,.022);gl_FragColor=vec4(fast,1.);}'
      ].join('\n')
    });
    // Nov 30: a curved glass VAULT over the hall (user: taller ceiling, curved + dynamic window showing space accurately). The shader samples the sky by the real
    // view direction (stars, Milky Way, nebula, the last-visited planet lit by the sun, a moon), so it is a true window: it moves as you walk under it.
    var HUp = 5.2, A = 3.5, SAG = 1.8, Rr = (A * A + SAG * SAG) / (2 * SAG), NX = 28, NZ = 80, z0 = -18.05, z1 = 17.55;
    function arcY(x) { return HUp - 0.04 + Math.sqrt(Rr * Rr - x * x) - (Rr - SAG); }
    var vp = [], vu = [], vi = [];
    for (var iz = 0; iz <= NZ; iz++) for (var ix = 0; ix <= NX; ix++) { var xx = -A + 2 * A * ix / NX, zz = z0 + (z1 - z0) * iz / NZ; vp.push(xx, arcY(xx), zz); vu.push(ix / NX, iz / NZ); }
    for (var jz = 0; jz < NZ; jz++) for (var jx = 0; jx < NX; jx++) { var q = jz * (NX + 1) + jx; vi.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); }
    var vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); vg.setIndex(vi);
    var pane = new THREE.Mesh(vg, material); pane.name = 'V04_Skylight_Only'; root.add(pane);
    [z0, z1].forEach(function (zc) {   // glass end caps (arch segments) so the vault is closed
      var sh = new THREE.Shape(); sh.moveTo(-A, 0); for (var k = 0; k <= 20; k++) { var xk = -A + 2 * A * k / 20; sh.lineTo(xk, arcY(xk) - (HUp - 0.04)); } sh.lineTo(A, 0); sh.closePath();
      var capM = new THREE.MeshStandardMaterial({ color: 0x1e252d, emissive: 0x1e252d, emissiveIntensity: 0.3, roughness: 0.65, side: THREE.DoubleSide }); capM.userData.v8Skip = true; var cap = new THREE.Mesh(new THREE.ShapeGeometry(sh), capM); cap.position.set(0, HUp - 0.04, zc); cap.name = 'VaultEndBulkhead'; cap.userData.v8Skip = true; root.add(cap);
      var ln = new THREE.Mesh(new THREE.BoxGeometry(2 * A - 0.6, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: 0xbfe9f7, fog: false })); ln.position.set(0, HUp + 0.5, zc + (zc < 0 ? 0.03 : -0.03)); ln.userData.v8Skip = true; root.add(ln); });
    var frameM = new THREE.MeshStandardMaterial({ color: 0x383d43, metalness: 0.8, roughness: 0.4 }); frameM.userData.v8Skip = true, glowM = new THREE.MeshBasicMaterial({ color: 0x9fd8ea, fog: false });
    [-1, 1].forEach(function (sx) { var rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, z1 - z0 + 0.3), frameM); rail.position.set(sx * (A + 0.04), HUp - 0.02, (z0 + z1) / 2); root.add(rail);
      var gl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, z1 - z0), glowM); gl.position.set(sx * (A - 0.1), HUp - 0.1, (z0 + z1) / 2); gl.userData.v8Skip = true; root.add(gl); });
    /* Dec 1 (user: "make the entire ceiling better"): a real glazed vault. Box-section ribs with a light line on their underside at every wall rib,
       longitudinal glazing bars splitting the glass into panes, a crown spine, a suspended light spine and an uplight wash at the springline. */
    (function () {
      var CY = HUp - 0.04 - (Rr - SAG), rp = [], ri = [], lp = [], li = [];
      function quad(P, I, a, b, c, d) { var v = P.length / 3; P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
      function rib(z, w, dep) {   // U-section rib following the arc, inward depth dep, width w along z
        var N = 32, pts = [];
        for (var i = 0; i <= N; i++) { var x = -A + 2 * A * i / N, y = arcY(x), nx = -x, ny = CY - y, l = Math.hypot(nx, ny); pts.push([x, y, nx / l, ny / l]); }
        for (i = 0; i < N; i++) { var p = pts[i], q = pts[i + 1];
          var p0 = [p[0], p[1] + 0.01, 0], q0 = [q[0], q[1] + 0.01, 0], p1 = [p[0] + p[2] * dep, p[1] + p[3] * dep, 0], q1 = [q[0] + q[2] * dep, q[1] + q[3] * dep, 0];
          function at(v, zz) { return [v[0], v[1], zz]; }
          quad(rp, ri, at(p1, z - w / 2), at(q1, z - w / 2), at(q1, z + w / 2), at(p1, z + w / 2));           // underside
          quad(rp, ri, at(p0, z - w / 2), at(q0, z - w / 2), at(q1, z - w / 2), at(p1, z - w / 2));           // faces
          quad(rp, ri, at(p0, z + w / 2), at(p1, z + w / 2), at(q1, z + w / 2), at(q0, z + w / 2));
          var e = dep + 0.004, lw = 0.035;                                                                   // light line on the underside
          if (i > 2 && i < N - 3) quad(lp, li, [p[0] + p[2] * e, p[1] + p[3] * e, z - lw], [q[0] + q[2] * e, q[1] + q[3] * e, z - lw], [q[0] + q[2] * e, q[1] + q[3] * e, z + lw], [p[0] + p[2] * e, p[1] + p[3] * e, z + lw]);
        }
      }
      /* intermediate vault ribs removed (user Dec 1: random bars on the ceiling) */
      [z0 + 0.12, z1 - 0.12].forEach(function (zc) { rib(zc, 0.3, 0.34); });
      function mk(P, I, m, name) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); var o = new THREE.Mesh(g, m); o.name = name; o.userData.v8Skip = true; o.userData.noCollide = true; root.add(o); return o; }
      var ribM = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }); ribM.userData.v8Skip = true;
      var lineM = new THREE.MeshBasicMaterial({ color: 0xbfe9f7, fog: false, toneMapped: false, side: THREE.DoubleSide }); lineM.userData.v8Skip = true;
      mk(rp, ri, ribM, 'VaultRib'); mk(lp, li, lineM, 'VaultRibLight');
      var L = z1 - z0;
      // springline cove: a soft additive wash rising up the glass from both edges
      var cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; var cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(150,210,235,0.55)'); gr.addColorStop(0.35, 'rgba(110,170,210,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 4, 128);
      var wt = new THREE.CanvasTexture(cv), wm = new THREE.MeshBasicMaterial({ map: wt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }); wm.userData.v8Skip = true;
      [-1, 1].forEach(function (sx) { var P = [], U = [], I = [], M2 = 12;
        for (var k = 0; k <= M2; k++) { var t = k / M2, x = sx * (A - t * 1.6), y = arcY(x) - 0.02; P.push(x, y, z0 + 0.3, x, y, z1 - 0.3); U.push(0, 1 - t, 1, 1 - t); if (k < M2) { var v = k * 2; I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } }
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); var o = new THREE.Mesh(g, wm); o.name = 'VaultWash'; o.renderOrder = 3; o.userData.v8Skip = true; o.userData.noCollide = true; root.add(o);
        var strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, L), lineM); strip.position.set(sx * (A - 0.16), HUp + 0.02, (z0 + z1) / 2); strip.userData.v8Skip = true; root.add(strip); });
    })();
    [z0, z1].forEach(function (zc) { var r = new THREE.Mesh(new THREE.BoxGeometry(2 * A + 0.3, 0.12, 0.16), frameM); r.position.set(0, HUp - 0.02, zc); root.add(r); });
    var last=null, nextCheck=-1, target=0, current=0, soundCheck=-1;
    function scheduled(){
      var now=Date.now(),w=null;
      try{w=JSON.parse(localStorage.getItem('wf-warp')||'null');}catch(e){}
      if(!w){w={until:0,next:now+(4+Math.random()*8)*60000};try{localStorage.setItem('wf-warp',JSON.stringify(w));}catch(e){}}
      var gr=+sessionStorage.getItem('wf-warp-grace'); if(!gr){gr=now+(70+Math.random()*60)*1000; try{sessionStorage.setItem('wf-warp-grace',gr);}catch(e){}} if(now>w.next&&now>gr){w={until:now+75000,next:now+(7+Math.random()*6)*60000,at:now};try{localStorage.setItem('wf-warp',JSON.stringify(w));}catch(e){}}
      return now<w.until?1:0;
    }
    current=target=scheduled(); uniforms.warp.value=current;
    return {update:function(t){
      var dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
      if(Math.floor(t)!==nextCheck){nextCheck=Math.floor(t);target=scheduled();}
      current+=Math.sign(target-current)*Math.min(Math.abs(target-current),dt/2.5);
      uniforms.clock.value=t;uniforms.warp.value=current;
      if(window.WF_SOUND&&Math.floor(t*4)!==soundCheck){soundCheck=Math.floor(t*4);WF_SOUND.warp(current);}
    }};
  }

  // ── lights ──
  function buildLights(root) {
    root.add(new THREE.HemisphereLight(0xdfe6ee, 0x121416, 0.35));
    var L = MOB ? [[0, 2.6, -12], [0, 2.6, 12], [0, -3.4, -10], [0, -3.4, 10]] : [[0, 2.6, -16], [0, 2.6, 0], [0, 2.6, 16], [0, -3.4, -14], [0, -3.4, 0], [0, -3.4, 14], [-10, 2.4, 32], [10, -3.4, 40]];
    L.forEach(function (p) { var l = new THREE.PointLight(0xe4ecf4, (p[0] === 0 ? 6 : 1.2), 18, 1.8); l.position.set(p[0], p[1], p[2]); root.add(l); });
  }

  // ── doors (shared door.js) ──
  var promptEl, promptT; function say(msg, col) { promptEl = promptEl || document.getElementById('room-prompt'); promptEl.textContent = msg; promptEl.style.color = col || '#ffcc66'; promptEl.style.opacity = '1'; clearTimeout(promptT); promptT = setTimeout(function () { promptEl.style.opacity = '0'; }, 1800); }
  var doors = [], navigating = false;
  function buildDoors(sc, root) {
    var before = root.children.length;
    var PT = window.WAYFARER.door.PORTALS, from = fromRoom();
    DOORS.forEach(function (d) {
      if (d.pass) return;   /* Nov 28 (user: black void behind this door): the lower-hall doorway is now an open archway, no door */
      var P = PT[d.id];
      var D = window.WAYFARER.door.create({ sc: sc, parent: root, frame: { x: d.x, y: d.y, z: d.z, rot: d.rot }, name: d.name, tint: d.tint, depth: 0.1, noRecess: !!d.noRecess, shallow: !!d.shallow,
        other: P ? P.room : null, space: P ? P.space : null, img: d.wing ? 'images/portals/wing-' + d.wing + '.jpg' : (P && !d.locked ? 'images/portals/room-' + d.id + '.jpg' : null), locked: !!d.locked,
        page: d.wing ? 'library.html' : (P && !d.locked ? P.page : null), /* WF_INTERACTION_V11 */ autoPass: false, onPass: function () { go(d); }, startOpen: from === d.id, holdMs: from === d.id ? 900 : 8000, say: say });
      D.d = d; doors.push(D);
    });
    root.children.slice(before).forEach(function (o) { o.userData.wfNoBatch = true; });   /* doors animate: never batch them */
    window.WAYFARER.corridorDoors = doors;
   /* crew.js waits on these when droids/cats pass a doorway */
  }
  function go(d) { if (navigating || d.locked) return; if (d.wing) { navigating = true; window.WAYFARER.door.leave('library.html?wing=' + d.wing, 'images/portals/wing-' + d.wing + '.jpg', d.wing === 'starboard' ? -100.8 : 100.8); return; } var P = window.WAYFARER.door.PORTALS[d.id]; if (!P) return; navigating = true; window.WAYFARER.door.leave(P.page, 'images/portals/room-' + d.id + '.jpg', d.inYaw || 0); }
  function fromRoom() {
    var explicit = new URLSearchParams(location.search).get('fromRoom');
    if (explicit && DOORS.some(function(d){return d.id === explicit;})) return explicit;
    try { var nav = performance.getEntriesByType('navigation')[0]; if (nav && nav.type !== 'navigate') return null; var ref = document.referrer || ''; if (ref.indexOf(location.host) < 0) return null;
      var m = ref.split('?')[0].split('#')[0].split('/').pop(), PT = window.WAYFARER.door.PORTALS; for (var k in PT) if (PT[k].page === m) return k; } catch (e) {}
    return null;
  }

  // ── walking on two decks: downward ray onto the walkable meshes ──
  var walk = [], ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), O = new THREE.Vector3();
  function floorAt(x, z, cur) {
    O.set(x, cur + 1.0, z); ray.set(O, DOWN); ray.far = 1.8; var hits = ray.intersectObjects(walk, false), best = null;
    for (var i = 0; i < hits.length; i++) { var y = hits[i].point.y; if (y <= cur + 0.5 && y >= cur - 0.7) { if (best === null || y > best) best = y; } }
    return best;
  }

  // ── Nov 28 BODY + HEAD COLLISION (the floor ray alone knew nothing about the player's volume) ──
  // solids: procedural wall/shaft/door-reveal meshes; ceils: roofs. Checked per 9 cm sub-step with horizontal rays at knee/chest/head height
  // (movement direction ± 45°) and an upward ray for head clearance. Treads/risers/floors are NOT solids (they are the walk surface).
  var solids = [], ceils = [], rayH = new THREE.Raycaster(), rayU = new THREE.Raycaster(), HV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), BODY_R = SPEC.bodyRadius, HEAD = SPEC.headroom;
  function collectSolids(g) {
    g.traverse(function (o) {
      if (!o.isMesh || !o.name) return;
      if (/^(StairWallInner|StairCap|StairFootPlate|ShaftArc|ShaftFront|PartL|PartR|PartLintel|NTunnel|TunnelMouth|CoreWall|Wall)/.test(o.name)) { o.material.side = THREE.DoubleSide; solids.push(o); }
      else if (/^(ShaftRoof|CoreLid|TunnelRoof|HallCeiling)/.test(o.name)) { o.material.side = THREE.DoubleSide; ceils.push(o); }
    });
  }
  function bodyBlocked(x0, z0, x1, z1, fy) {
    var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 1e-6) return false;
    var hs = [0.4, 1.0, 1.7], a, h, k, base = Math.atan2(dz, dx), offs = [0, 0.8, -0.8];
    if (solids.length) for (h = 0; h < hs.length; h++) for (k = 0; k < offs.length; k++) {
      a = base + offs[k]; HV.set(Math.cos(a), 0, Math.sin(a)); O.set(x0, fy + hs[h], z0); rayH.set(O, HV); rayH.far = BODY_R + L;
      var hit = rayH.intersectObjects(solids, false); if (hit.length && hit[0].distance < BODY_R + L * 0.5) return true;
    }
    if (ceils.length) { O.set(x1, fy + 0.3, z1); rayU.set(O, UP); rayU.far = HEAD - 0.3; if (rayU.intersectObjects(ceils, false).length) return true; }
    return false;
  }

  AFRAME.registerComponent('wf-atrium', {
    init: function () {
      var self = this, sc = this.el.sceneEl; this.cam = document.getElementById('cam'); this.player = document.getElementById('player'); this.floorY = 0; this.last = null;
      var go2 = function () { self.build(sc); }; if (sc.hasLoaded) go2(); else sc.addEventListener('loaded', go2);
    },
    build: function (sc) {
      var self = this, root = new THREE.Group(); root.position.y = OFF; this.el.object3D.add(root);   // kit space (upper floor at kit y 0.65)
      var flat = new THREE.Group(); this.el.object3D.add(flat);                                          // game space (upper floor y 0)
      mats(envMap(sc.renderer)); buildLights(flat); buildStairShaft(flat); buildStairs(flat); collectSolids(flat);   /* Nov 27: the core + mezzanine Library moved to core.html / library.html (loading weight) */
      var loader = new THREE.GLTFLoader(), parts = ['Split_Hall_Upper', 'Atrium_Lower'], left = parts.length + 1, failed = [];
      parts.forEach(function (n) { loader.load(KIT + n + '.glb?v=1', function (g) { root.add(merge(g.scene, walk)); if (--left === 0) self.ready(failed); }, null, function (e) { console.error('atrium', n, e); failed.push(n); if (--left === 0) self.ready(failed); }); });
      fetch('reference/atrium-kit/layout.json').then(function(r){if(!r.ok)throw Error('layout '+r.status);return r.json();}).then(function(LY){buildWalls(flat,LY.corridor.outerPolygon);buildFloorFill(flat,LY.corridor);buildHallStyle(flat);buildGarden(flat);}).catch(function(e){console.error(e);failed.push('layout / walls');}).then(function(){if(--left===0)self.ready(failed);});
      buildDoors(sc, flat);
      // v0.4: exterior effects are confined to the real skylight.
      this.hyper = buildSkylightView(flat);
      this.spawn(); this.loadingPosition=this.cam.object3D.position.clone();
    },
    ready: function (failed) {
      this.el.object3D.updateMatrixWorld(true);
      var f=document.getElementById('wf-fade'); if(f)setTimeout(function(){f.style.opacity='0'; if(window.WF_LOADSCREEN)setTimeout(WF_LOADSCREEN.ready,700);},1700);   /* hold the cover until interior-v8's material passes finish (no copper flash) */
      if(failed && failed.length){this.loadFailed=true;window.WAYFARER.frozen=true; say('ATRIUM LOAD ERROR: '+failed.join(', '),'#ff8f70'); console.error('Atrium missing required assets',failed);return;}
      var p=this.cam.object3D.position; if(this.loadingPosition)p.copy(this.loadingPosition); var y=floorAt(p.x,p.z,this.floorY);
      if(y===null){ this.spawnFallback=true; p.x=0; p.z=-21; this.floorY=0; y=floorAt(p.x,p.z,0); }
      if(y===null){this.loadFailed=true;window.WAYFARER.frozen=true;say('ATRIUM: NO SAFE SPAWN','#ff8f70');return;}
      if (window.WF_FURN) [[4.55, 0, 2, -Math.PI / 2], [-4.55, 0, 3.5, Math.PI / 2], [4.55, -5.95, 2, -Math.PI / 2], [-4.55, -5.95, 3.5, Math.PI / 2]].forEach(function (q) { WF_FURN.place('wall_service_terminal', { position: [q[0], q[1], q[2]], yaw: q[3] }); });   /* Furniture 01: service terminals on both decks */
      this.floorY=y; this.player.object3D.position.y=y; this.last={x:p.x,z:p.z}; this.walkReady=true;
      var me = this; staticBatch(this.el, function (follow) { me.followDoors = follow; });
      try { var gg = JSON.parse(sessionStorage.getItem('wf-goto') || 'null'); if (gg && gg.page === 'corridor' && Date.now() - gg.t < 90000) { sessionStorage.removeItem('wf-goto'); if (this.gotoSpot(gg.x, gg.z, gg.y || 0)) y = this.floorY; } } catch (e) {}   /* arrived from a map tap */
      say(this.spawnFallback?'SAFE SPAWN · UPPER DECK':(y < -3 ? 'LOWER DECK':'UPPER DECK'));
    },
    gotoSpot: function (x, z, fy) { var fl = floorAt(x, z, fy); if (fl === null || !this.walkReady) return false; var p = this.cam.object3D.position; p.x = x; p.z = z; this.floorY = fl; this.last = { x: x, z: z }; this.player.object3D.position.y = fl; return true; },   /* map tap-to-travel (life.js) */
    spawn: function () {
      var from = fromRoom(), d = from && DOORS.filter(function (q) { return q.id === from; })[0], p = this.cam.object3D.position, yaw = Math.PI;   // default: facing aft (+Z) down the atrium
      if (d) { var a = d.rot * Math.PI / 180; p.x = d.x + Math.sin(a) * 1.3; p.z = d.z + Math.cos(a) * 1.3; this.floorY = d.y; yaw = Math.atan2(-Math.sin(a), -Math.cos(a)); }   // one step out, facing away from the door
      else { p.x = 0; p.z = -20; this.floorY = 0; }
      var st = (location.search.match(/[?&]stairs=(port|starboard)/) || [])[1];   // through a Library stairs door: top of that staircase
      if (st) { var side = st === 'port' ? -1 : 1, angle = -0.51; p.x = side * 11.35 * Math.cos(angle); p.z = 36 + 11.35 * Math.sin(angle); this.floorY = 0; yaw = Math.atan2(side * Math.sin(angle), -Math.cos(angle)); if (this.last) { this.last.x = p.x; this.last.z = p.z; } }
      this.player.object3D.position.y = this.floorY;
      var lc = this.cam.components['look-controls']; if (lc && lc.yawObject) lc.yawObject.rotation.y = yaw;
    },
    // Nov 28 (user: walking down the stairs lags): the atrium had 41 real-time point lights (every fragment pays for each). They are now "virtual":
    // a pool of POOL real lights is re-assigned every 0.25 s to the virtual lights nearest the player (count stays constant = no shader recompiles).
    lightPool: function (t, camP) {
      if (t - (this._lpT || 0) < 250) return; this._lpT = t;
      var self = this, sc = this.el.sceneEl.object3D, POOL = window.WAYFARER && window.WAYFARER.mobile ? 6 : 10;
      if (!this._pool) {
        var found = []; sc.traverse(function (o) { if (o.isPointLight) found.push(o); });
        if (found.length < POOL + 2) return;                      /* wait until the scene's lights exist */
        this._virt = []; this._pool = [];
        found.forEach(function (l) { l.updateMatrixWorld(true); var w = new THREE.Vector3(); l.getWorldPosition(w); self._virt.push({ p: w, c: l.color.clone(), i: l.intensity, d: l.distance, k: l.decay }); if (l.parent) l.parent.remove(l); });
        for (var q = 0; q < POOL; q++) { var pl = new THREE.PointLight(0xffffff, 0, 10, 1.6); pl.userData.wfPool = true; pl.castShadow = false; sc.add(pl); this._pool.push(pl); }
        console.log('atrium: light pool', found.length, '->', POOL);
      }
      var wp = new THREE.Vector3(); this.cam.object3D.getWorldPosition(wp);
      var sc2 = this._virt.map(function (v) { return { v: v, s: v.p.distanceTo(wp) / Math.max(v.d || 8, 4) - v.i * 0.02 }; }).sort(function (a, b) { return a.s - b.s; });
      this._pool.forEach(function (pl, k) { var v = sc2[k].v; pl.castShadow = false; pl.position.copy(v.p); pl.color.copy(v.c); pl.intensity = v.i; pl.distance = v.d; pl.decay = v.k; });
    },
    tick: function (t, dt) {
      var p = this.cam.object3D.position, s = Math.min(dt, 60) / 1000, wp = new THREE.Vector3();
      if (this.hyper) this.hyper.update(t / 1000); if (plasma) plasma.uniforms.t.value = t / 1000;
      if(!this.walkReady){if(this.loadingPosition)p.copy(this.loadingPosition);return;}
      this.lightPool(t, p);
      if (this.walkReady && !window.WAYFARER.frozen) {
        if (!this.last) this.last = { x: p.x, z: p.z };
        var moved = Math.abs(p.x - this.last.x) + Math.abs(p.z - this.last.z) > 1e-5;
        if (moved) {
          // Sweep short segments to prevent skipping treads or jumping across holes at low FPS.
          var dx = p.x - this.last.x, dz = p.z - this.last.z;
          var n = Math.max(1, Math.ceil(Math.hypot(dx,dz) / 0.09));
          var sx = this.last.x, sz = this.last.z;
          for (var i=1;i<=n;i++) {
            var x=sx+dx*i/n, z=sz+dz*i/n, y=floorAt(x,z,this.floorY);
            var radius = this.floorY < -3 ? 9.4 : 10.2;
            var insideCore = Math.hypot(x,z-36) < radius && z > 25.5;
            if (this.floorY >= -3) { var u0 = Math.hypot(this.last.x, this.last.z - 36), u1 = Math.hypot(x, z - 36), th = Math.atan2(x, z - 36); insideCore = (u0 - 10.2) * (u1 - 10.2) < 0 && !((Math.abs(x) < 0.95 && z < 36) || Math.abs(Math.abs(th) - 2.02) < 0.1); }   // upper deck: the Library wall is crossed only at the hall gap and the two stair doorways
            if (this.floorY < -3) { var rr0 = Math.hypot(this.last.x, this.last.z - 36), rr1 = Math.hypot(x, z - 36); insideCore = (rr0 - 9.4) * (rr1 - 9.4) < 0 && !(Math.abs(x) < 0.95 && z < 36); }   // lower deck: the core is the open engineering gallery, entered only by the old Engine doorway
            if (y===null || insideCore || bodyBlocked(this.last.x, this.last.z, x, z, this.floorY) || wallBlocked(this.floorY, this.last.x, this.last.z, x, z, doors.filter(function (q) { return q.d.id === 'lowerhall'; })[0])) break;
            this.floorY=y; this.last.x=x; this.last.z=z;
          }
          p.x=this.last.x; p.z=this.last.z;
        }
        var py = this.player.object3D.position; py.y += (this.floorY - py.y) * Math.min(1, s * 12);   // ease up/down the stairs
      }
      this.cam.object3D.getWorldPosition(wp);
      var fy = this.floorY;
      doors.forEach(function (D) {
        var d = D.d; if (Math.abs(fy - d.y) > 1.5) { D.update(dt, new THREE.Vector3(1e4, 0, 1e4)); return; }
        D.update(dt, wp);
        if (d.pass) { if (Math.hypot(p.x - d.x, p.z - d.z) < 3 && D.target === 0) D.open(true); return; }
        var a = d.rot * Math.PI / 180, dx = p.x - d.x, dz = p.z - d.z, lx = Math.cos(a) * dx - Math.sin(a) * dz, lz = Math.sin(a) * dx + Math.cos(a) * dz;
        if (D.p > 0.92 && Math.abs(lx) < 0.65 && lz < 0.55 && lz > -1.2) go(d);
      });
      if (this.followDoors) this.followDoors();
    }
  });
}());
