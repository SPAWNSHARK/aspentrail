// HIVEPORT MESH MERGER (step 4, perf). The aliens and drinks are built from 10 to 52 parts, one draw call each. Parts that share
// the same textures are merged into one mesh; colour, glow, roughness and metalness move into per-vertex data, so the look holds.
//   WF_HMERGE.actor(root)   skinned rigs (parts share a skeleton) and node-animated models (each part becomes a rigid bone)
//   WF_HMERGE.prop(root)    still objects (drinks): baked into one mesh per material group
// Merged actors get a fixed generous bounding sphere, so off-screen aliens are culled (the originals never were).
(function () {
  var T = AFRAME.THREE, GEO = {}, MAT = {};
  var MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'];
  function mergeable(o) { var m = o.material; return o.isMesh && !o.isInstancedMesh && m && !Array.isArray(m) && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !Object.keys(o.geometry.morphAttributes).length; }
  function matKey(m) {
    return MAPS.map(function (k) { return m[k] ? m[k].uuid : '-'; }).concat([m.normalScale.x, m.normalScale.y, m.transparent, m.opacity, m.blending, m.side, m.depthWrite, m.alphaTest, m.envMapIntensity, m.toneMapped, m.flatShading, m.vertexColors]).join();
  }
  function palette(src, key) {
    if (MAT[key]) return MAT[key];
    var m = src.clone(); m.color.set(0xffffff); m.emissive.set(0xffffff); m.emissiveIntensity = 1; m.roughness = 1; m.metalness = 1; m.vertexColors = true;
    m.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec2 wfRM; attribute vec3 wfE; varying vec2 vWfRM; varying vec3 vWfE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWfRM = wfRM; vWfE = wfE;');
      s.fragmentShader = 'varying vec2 vWfRM; varying vec3 vWfE;\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= vWfRM.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= vWfRM.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vWfE;');
    };
    m.customProgramCacheKey = function () { return 'wf-hive-palette'; };
    return (MAT[key] = m);
  }
  // concatenate parts: [{ mesh, bone (index or null), matrix (bake, or null) }]
  function build(parts) {
    var first = parts[0].mesh.geometry, names = Object.keys(first.attributes).filter(function (n) { return n !== 'color' && n !== 'tangent'; });
    var nv = 0, ni = 0; parts.forEach(function (p) { var g = p.mesh.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    var out = new T.BufferGeometry(), arr = {}, size = {};
    names.forEach(function (n) { size[n] = first.attributes[n].itemSize; arr[n] = n === 'skinIndex' ? new Uint16Array(nv * 4) : new Float32Array(nv * size[n]); });
    if (parts[0].bone != null) { arr.skinIndex = new Uint16Array(nv * 4); arr.skinWeight = new Float32Array(nv * 4); size.skinIndex = size.skinWeight = 4; }
    var col = new Float32Array(nv * 3), rm = new Float32Array(nv * 2), em = new Float32Array(nv * 3), idx = new Uint32Array(ni), v0 = 0, i0 = 0, v = new T.Vector3(), nm = new T.Matrix3();
    var GET = ['getX', 'getY', 'getZ', 'getW'];
    parts.forEach(function (p) {
      var g = p.mesh.geometry, m = p.mesh.material, n = g.attributes.position.count, c = g.attributes.color, i, k, a;
      names.forEach(function (name) { a = g.attributes[name]; for (i = 0; i < n; i++) for (k = 0; k < size[name]; k++) arr[name][(v0 + i) * size[name] + k] = a[GET[k]](i); });
      if (p.matrix) {
        nm.getNormalMatrix(p.matrix);
        for (i = 0; i < n; i++) {
          v.fromArray(arr.position, (v0 + i) * 3).applyMatrix4(p.matrix).toArray(arr.position, (v0 + i) * 3);
          if (arr.normal) v.fromArray(arr.normal, (v0 + i) * 3).applyMatrix3(nm).normalize().toArray(arr.normal, (v0 + i) * 3);
        }
      }
      var e = m.emissive, ei = m.emissiveIntensity;
      for (i = 0; i < n; i++) {
        var j = v0 + i, own = c && m.vertexColors;
        if (p.bone != null) { arr.skinIndex[j * 4] = p.bone; arr.skinWeight[j * 4] = 1; }
        col[j * 3] = m.color.r * (own ? c.getX(i) : 1); col[j * 3 + 1] = m.color.g * (own ? c.getY(i) : 1); col[j * 3 + 2] = m.color.b * (own ? c.getZ(i) : 1);
        rm[j * 2] = m.roughness; rm[j * 2 + 1] = m.metalness; em[j * 3] = e.r * ei; em[j * 3 + 1] = e.g * ei; em[j * 3 + 2] = e.b * ei;
      }
      var count = g.index ? g.index.count : n, flip = p.matrix && p.matrix.determinant() < 0;
      for (i = 0; i < count; i++) { var s = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; idx[i0 + i] = v0 + (g.index ? g.index.getX(s) : s); }
      v0 += n; i0 += count;
    });
    Object.keys(arr).forEach(function (name) { out.setAttribute(name, new T.BufferAttribute(arr[name], size[name])); });
    out.setAttribute('color', new T.BufferAttribute(col, 3)); out.setAttribute('wfRM', new T.BufferAttribute(rm, 2)); out.setAttribute('wfE', new T.BufferAttribute(em, 3));
    out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere(); return out;
  }
  function groups(root) {
    var G = new Map(), all = [];
    root.traverse(function (o) { if (mergeable(o)) all.push(o); });
    all.forEach(function (o) {
      var k = matKey(o.material) + '|' + Object.keys(o.geometry.attributes).sort().join() + '|' + (o.isSkinnedMesh ? 's' + o.bindMatrix.elements.join() + o.skeleton.bones.map(function (b) { return b.uuid; }).join() : 'r');
      if (!G.has(k)) G.set(k, []); G.get(k).push(o);
    });
    return G;
  }
  function cached(list, parts) {
    var key = list.map(function (o, i) { return o.geometry.uuid + ':' + o.material.uuid + ':' + (parts[i].bone == null ? '' : parts[i].bone); }).join('|');
    return GEO[key] || (GEO[key] = build(parts));
  }
  function cullSphere(root, mesh, radius) {
    var c = root.getWorldPosition(new T.Vector3()); c.y += 1.6;
    var inv = new T.Matrix4().copy(mesh.matrixWorld).invert(), s = mesh.matrixWorld.getMaxScaleOnAxis();
    mesh.boundingSphere = new T.Sphere(c.applyMatrix4(inv), radius / s); mesh.frustumCulled = true;
  }
  function actor(root, radius) {
    root.updateMatrixWorld(true); radius = radius || 3;
    var G = groups(root), rigid = [];
    G.forEach(function (list) { if (!list[0].isSkinnedMesh) rigid.push.apply(rigid, list); });
    var bones = rigid.slice(), skel = bones.length ? new T.Skeleton(bones, bones.map(function () { return new T.Matrix4(); })) : null;
    G.forEach(function (list) {
      var f = list[0], sk = f.isSkinnedMesh, parts = list.map(function (o) { return { mesh: o, bone: sk ? null : bones.indexOf(o), matrix: null }; });
      var mesh = new T.SkinnedMesh(cached(list, parts), palette(f.material, matKey(f.material)));
      mesh.name = 'WFMerged'; mesh.userData.noCollide = true;
      if (sk) { mesh.position.copy(f.position); mesh.quaternion.copy(f.quaternion); mesh.scale.copy(f.scale); f.parent.add(mesh); mesh.bind(f.skeleton, f.bindMatrix); }
      else { root.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skel, new T.Matrix4()); }
      mesh.updateMatrixWorld(true); cullSphere(root, mesh, radius);
      list.forEach(function (o) { if (sk) o.removeFromParent(); else o.layers.set(31); });   /* rigid originals stay: they are the bones */
    });
    return root;
  }
  function prop(root) {
    root.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(root.matrixWorld).invert();
    groups(root).forEach(function (list) {
      var parts = list.map(function (o) { return { mesh: o, bone: null, matrix: new T.Matrix4().multiplyMatrices(inv, o.matrixWorld) }; });
      var mesh = new T.Mesh(build(parts), palette(list[0].material, matKey(list[0].material))); mesh.name = 'WFMerged'; mesh.userData.noCollide = true; root.add(mesh);
      list.forEach(function (o) { if (o.children.length) o.layers.set(31); else o.removeFromParent(); });
    });
    return root;
  }
  window.WF_HMERGE = { actor: actor, prop: prop };
}());
