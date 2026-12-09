/* HALCYON LIBRARY (Dec 9, user: "the entire preexisting library needs to be changed out for the new techno books"; "swap the pillars for the new pillars").
   banks(scene, items): the Asset Kit archive shelf module (codex slots) replaces the painted bookcases; all bays merged per material NAME (6 draw calls for the whole ring).
   tubes(scene, slots, o): the Core's glass book-transport tubes as the Library pillars (instanced glass + bronze collars + one capsule with an amber book per tube).
   Static only apart from the capsules; nothing here uses real lights or shadows. */
(function () {
  var THREE = AFRAME.THREE; window.WAYFARER = window.WAYFARER || {};
  function mergeInto(group, byMat, prefix) {
    Object.keys(byMat).forEach(function (k) {
      var e = byMat[k], pos = [], nor = [], uv = [], idx = [], off = 0;
      e.geos.forEach(function (gm) { var p = gm.attributes.position, nn = gm.attributes.normal, u = gm.attributes.uv, j;
        for (j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); nor.push(nn.getX(j), nn.getY(j), nn.getZ(j)); uv.push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); }
        if (gm.index) for (j = 0; j < gm.index.count; j++) idx.push(gm.index.getX(j) + off); else for (j = 0; j < p.count; j++) idx.push(j + off); off += p.count; });
      var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mg.setIndex(idx); mg.computeBoundingSphere();
      var m = new THREE.Mesh(mg, e.mat); m.userData.v8Skip = true; m.name = prefix + k; group.add(m); });
  }
  /* items: [{ x, z, rot (radians about Y, +z faces the room centre) }]  o: { scale: 2.2 } */
  function banks(scene, items, o) {
    o = o || {}; var S = o.scale || 2.2, group = new THREE.Group(); group.name = 'HalcyonLibraryBanks'; group.userData.wfNoBatch = true; scene.add(group);
    return new Promise(function (ok, no) { new THREE.GLTFLoader().load('models/halcyon/B_Robotic_Archive/archive_shelf_module.glb?v=1', ok, undefined, no); }).then(function (g) {
      var byMat = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(S, S, S), UP = new THREE.Vector3(0, 1, 0);
      g.scene.updateMatrixWorld(true);
      items.forEach(function (it) { Q.setFromAxisAngle(UP, it.rot); P.set(it.x, 0, it.z); M.compose(P, Q, SC);
        g.scene.traverse(function (n) { if (!n.isMesh) return; var gm = n.geometry.clone(); gm.applyMatrix4(M.clone().multiply(n.matrixWorld)); var key = n.material.name || 'm'; (byMat[key] = byMat[key] || { mat: n.material, geos: [] }).geos.push(gm); }); });
      mergeInto(group, byMat, 'bank_'); return group; });
  }
  /* slots: [{ x, z }]  o: { H: tube height, collars: [y...], r } -> { update(T) } */
  function tubes(scene, slots, o) {
    o = o || {}; var H = o.H || 4.9, R = o.r || 0.18, CY = o.collars || [0.2, 1.6, 3.3, 4.7], NT = slots.length, M = new THREE.Matrix4(), group = new THREE.Group(); group.name = 'HalcyonLibraryTubes'; group.userData.wfNoBatch = true; scene.add(group);
    var glass = new THREE.MeshStandardMaterial({ color: 0x8fc4d4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
        bronze = new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.38, metalness: 0.85 }), steel = new THREE.MeshStandardMaterial({ color: 0xb8c7ce, roughness: 0.27, metalness: 0.8 }),
        bookM = new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.5, metalness: 0.3, emissive: 0xffa23a, emissiveIntensity: 0.9 });
    var tu = new THREE.InstancedMesh(new THREE.CylinderGeometry(R, R, H, 14, 1, true), glass, NT), co = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.13, 14), bronze, NT * CY.length), ci = 0,
        capB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 12), steel, NT), capK = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.2, 0.05), bookM, NT);
    slots.forEach(function (s, n) { M.makeTranslation(s.x, H / 2, s.z); tu.setMatrixAt(n, M); CY.forEach(function (cy) { M.makeTranslation(s.x, cy, s.z); co.setMatrixAt(ci++, M); }); });
    [tu, co, capB, capK].forEach(function (m) { m.userData.v8Skip = true; m.frustumCulled = false; group.add(m); }); tu.userData.wfBody = true; tu.renderOrder = 2;
    var Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
    return { group: group, update: function (T) { for (var n = 0; n < NT; n++) {
      var u = 0.5 - 0.5 * Math.cos(T * (0.09 + (n % 5) * 0.025) * 6.283 + n * 1.7); u = u * u * (3 - 2 * u); var y = 0.5 + (H - 1.0) * u;
      P.set(slots[n].x, y, slots[n].z); Q.set(0, 0, 0, 1); M.compose(P, Q, SC); capB.setMatrixAt(n, M); Q.setFromAxisAngle(UP, Math.atan2(slots[n].x, slots[n].z)); M.compose(P, Q, SC); capK.setMatrixAt(n, M); }
      capB.instanceMatrix.needsUpdate = true; capK.instanceMatrix.needsUpdate = true; } };
  }
  AFRAME.registerComponent('wf-halcyon-libtick', { tick: function (t) { if (window.__libTubes) window.__libTubes.update(t / 1000); } });
  window.WAYFARER.halcyon = Object.assign(window.WAYFARER.halcyon || {}, { banks: banks, tubes: tubes });
})();
