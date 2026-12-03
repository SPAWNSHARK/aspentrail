// SHARED STATIC BATCHER (Dec 3 perf; moved out of atrium.js so every room can use the same one). Needs AFRAME.
//   WF_BATCH.run(host, roots, done)  roots() -> objects to batch; batch meshes are added to host. done(follow) gets the per-frame
//                                    updater for userData.wfMoves parts (call it from a tick).
//   WF_BATCH.local(group)            merge, at once, parts that never move relative to `group` (the group itself may move).
//   WF_BATCH.rigid(root, moving, keep)  local() per rigid node of a jointed model; `keep` names stay unmerged.
(function () {
  var THREE = AFRAME.THREE;
  // ── Dec 3 perf: static batching. Once the delayed material passes (interior-v8, floor passes) have settled, meshes that share a look
  // are merged into one draw call. Originals stay in place, hidden, so floor rays, collision and taps are unchanged. Plain untextured
  // materials that differ only in colour share a draw call through vertex colours. Door leaves (userData.wfMoves) are followed every
  // frame: when one moves, its vertices in the batch are rewritten. A mesh is only
  // taken if its transform, visibility and material read the same on three samples. Under a door (userData.wfNoBatch)
  // only the parts door.js flags userData.wfStatic are taken.
  function texSig(x) {   /* separate texture objects that sample the same image the same way count as one (A-Frame makes one per entity) */
    return !x ? '' : x.isRenderTargetTexture || !x.source ? x.uuid : [x.source.uuid, x.repeat.x, x.repeat.y, x.offset.x, x.offset.y, x.rotation, x.wrapS, x.wrapT, x.colorSpace, x.magFilter, x.minFilter, x.channel || 0, x.flipY].join(':');
  }
  // how freely two materials can share a draw call: 'pbr' = plain untextured standard material (colour, glow, roughness and metalness
  // all travel with the vertices), 'tint' = same textures, colour travels with the vertices, '' = must match exactly.
  function shareMode(m) {
    if (m.vertexColors || m.transparent || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return '';
    return m.type === 'MeshStandardMaterial' && !(m.map || m.emissiveMap || m.roughnessMap || m.metalnessMap || m.bumpMap || m.normalMap || m.alphaMap) ? 'pbr' : 'tint';
  }
  function matSig(m, mode) {
    var t = texSig, c = function (x) { return x ? x.getHexString() : ''; }, pbr = mode === 'pbr';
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
  function batchBuild(host, meshes, cell) {
    var inv = new THREE.Matrix4().copy(host.matrixWorld).invert(), wp = new THREE.Vector3(), made = 0;
    var items = meshes.map(function (o) {   /* one piece per material group */
      var g = o.geometry, arr = Array.isArray(o.material); g.computeBoundingSphere(); wp.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      var names = Object.keys(g.attributes).filter(function (a) { return /^(position|normal|uv|color)$/.test(a); });
      var parts = arr ? g.groups.map(function (gr) { return { m: o.material[gr.materialIndex], start: gr.start, count: gr.count }; }) : [{ m: o.material, start: 0, count: Infinity }];
      parts.forEach(function (p) { var t = shareMode(p.m); p.o = o; p.attrs = names.filter(function (a) { return a !== 'color' || p.m.vertexColors; }).sort(); p.mode = t; p.key = [matSig(p.m, t), p.attrs.join(), o.renderOrder, o.userData.wfMoves ? 'moves' : '', cell && !o.userData.wfMoves ? cell(wp, g.boundingSphere.radius, p.m) : ''].join('|'); });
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
    console.log('static batch', items.length, 'meshes ->', made);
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
  function run(host, roots, done, cell) {   /* cell(centre, radius, material) -> region name: parts in different regions stay separate, so off-screen regions are culled */
    var first = null, second = null;
    setTimeout(function () { first = new Map(batchScan(roots())); }, 31000);   /* interior-v8 runs its last pass at ~30 s */
    setTimeout(function () { second = new Map(batchScan(roots())); }, 33500);
    setTimeout(function () { done(batchBuild(host, batchScan(roots()).filter(function (q) { return first.get(q[0]) === q[1] && second.get(q[0]) === q[1]; }).map(function (q) { return q[0]; }), cell)); }, 36000);
  }
  function local(group) { group.updateWorldMatrix(true, true); batchBuild(group, batchScan([group]).map(function (q) { return q[0]; })); }
  function rigid(root, moving, keep) {   /* one merge per node that moves or hides on its own: root, plus descendants whose name matches `moving` */
    if (!root) return; var units = [root];
    root.traverse(function (o) { if (keep && keep.test(o.name)) o.userData.wfNoBatch = true; else if (o !== root && moving.test(o.name)) units.push(o); });
    units.forEach(function (u) { u.userData.wfNoBatch = true; });
    units.forEach(function (u) { u.userData.wfNoBatch = false; local(u); u.userData.wfNoBatch = true; });
  }
  window.WF_BATCH = { run: run, local: local, rigid: rigid };
}());
