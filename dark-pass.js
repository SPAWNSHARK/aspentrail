(function () {
  var FF = /firefly/.test(location.pathname);
  function lum(c) { return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; }
  function pass(sc) {
    var T = window.THREE || (window.AFRAME && AFRAME.THREE); if (!T) return;
    var RJ = window.WF_ROOMJOBS, shipRoot = RJ && RJ.jobs && RJ.jobs.models && RJ.jobs.models.ship && RJ.jobs.models.ship.scene;
    sc.object3D.traverse(function (o) {
      var inI = false;
      if (shipRoot) { var inS = false; for (var q = o; q; q = q.parent) { if (q === shipRoot) inS = true; if (/Interior|Cabin/i.test(q.name || '')) inI = true; } if (inS && !inI) return; }   /* the Firefly keeps its copper hull */
      if (FF && o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.userData.ffFloor) { var bb = new T.Box3().setFromObject(o), sz = bb.getSize(new T.Vector3()); if (sz.x * sz.z > 60 && sz.y < 1.5 && bb.max.y < 0.2) { o.userData.ffFloor = true; o.material = new T.MeshLambertMaterial({ color: 0x151a20, side: o.material.side }); o.material.userData.rpDone = true; o.material.userData.ffd = true; o.material.userData.ffL = true; } }
      if (o.userData && o.userData.ffFloor && o.material && o.material.userData && o.material.userData.ffL) { o.material.color.setHex(0x151a20); return; }
      if (!o.isMesh || !o.material || (o.userData && o.userData.wfPortal)) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      if (inI) { ms.forEach(function (m) { if (!m || !m.isMeshStandardMaterial || m.userData.cabD || /^ui_|glass|canopy|cyan|amber|teal|blue/i.test(m.name || '')) return; m.userData.cabD = true; m.map = null; m.normalMap = m.normalMap; m.color.setHSL(0.58, 0.14, /seat|leather/i.test(m.name) ? 0.02 : 0.05); m.metalness = 0.3; m.roughness = 0.6; m.envMapIntensity = 0.12; m.needsUpdate = true; }); }
      ms.forEach(function (m) {
        if (!m || (m.userData.rpDone && !(m.color && lum(m.color) > 0.08) && !(FF && !m.userData.ffd)) || m.isShaderMaterial || m.isMeshBasicMaterial || m.isPointsMaterial || m.transparent) return;
        if (m.color) {
          var hsl = {}; m.color.getHSL(hsl);
          if (lum(m.color) > 0.08) { m.color.setHSL(0.58, 0.14, 0.03 + 0.015 * (1 - hsl.l)); if (m.map && (FF || lum(m.color) > 0.2)) m.map = null; m.roughness = FF ? 0.88 : 0.55; m.metalness = FF ? 0.12 : 0.4; m.envMapIntensity = FF ? 0.08 : 0.2; }
          else if (hsl.s > 0.35 && hsl.h < 0.14) { m.color.setHSL(0.58, 0.1, 0.2); m.metalness = 0.5; }
        }
        if (m.emissive && lum(m.emissive) > 0.02) { var h2 = {}; m.emissive.getHSL(h2); if (h2.h < 0.2 || h2.h > 0.9) m.emissive.setHSL(0.55, 0.7, Math.min(0.5, h2.l)); }
        if (FF && m.isMeshStandardMaterial && !m.userData.ffd) { m.userData.ffd = true; m.roughness = Math.max(m.roughness, 0.8); m.envMapIntensity = Math.min(m.envMapIntensity || 1, 0.08); if (m.map && lum(m.color) < 0.12 && !(m.emissive && lum(m.emissive) > 0.02)) m.map = null; }
        m.userData.rpDone = true; m.needsUpdate = true;
      });
    });
  }
  AFRAME.registerComponent('wf-dark-theme', { init: function () { var sc = this.el.sceneEl, n = 0, t = setInterval(function () { pass(sc); if (++n > 20) clearInterval(t); }, 1500); } });
  document.addEventListener('DOMContentLoaded', function () { var s = document.querySelector('a-scene'); if (s && !s.hasAttribute('wf-dark-theme')) s.setAttribute('wf-dark-theme', ''); });
})();

/* CEILING LIGHT PANELS (Dec 2, small room fixes): Mess + Armory ceilings read as dark slabs — add a grid of glowing panels flush under the ceiling (visual only). */
(function () {
  if (!/mess|maint/.test(location.pathname)) return;
  var tries = 0, t = setInterval(function () {
    var sc = document.querySelector('a-scene'), T = window.THREE, b = window.WAYFARER && WAYFARER.bounds;
    if (++tries > 40) return clearInterval(t);
    if (!sc || !sc.object3D || !T || !b || !b.length || !sc.camera) return;
    clearInterval(t);
    var xs = b.map(function (p) { return p[0]; }), zs = b.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), z0 = Math.min.apply(0, zs), z1 = Math.max.apply(0, zs);
    function inside(x, z) { var c = false; for (var i = 0, j = b.length - 1; i < b.length; j = i++) { var a = b[i], q = b[j]; if ((a[1] > z) !== (q[1] > z) && x < (q[0] - a[0]) * (z - a[1]) / (q[1] - a[1]) + a[0]) c = !c; } return c; }
    var rc = new T.Raycaster(), meshes = []; sc.object3D.traverse(function (o) { if (o.isMesh && o.visible && !o.userData.wfPortal) meshes.push(o); });
    var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; rc.set(new T.Vector3(cx, 0.5, cz), new T.Vector3(0, 1, 0));
    var pts = [], ceil = null;
    for (var x = x0 + 1.2; x < x1; x += 2.6) for (var z = z0 + 1.2; z < z1; z += 2.6) if (inside(x, z) && inside(x + .6, z + .3) && inside(x - .6, z - .3)) {
      rc.set(new T.Vector3(x, 0.5, z), new T.Vector3(0, 1, 0)); rc.far = 12; var h = rc.intersectObjects(meshes, false).filter(function (q) { return q.point.y > 2.2; })[0];
      if (h) { pts.push([x, h.point.y - 0.03, z]); ceil = ceil || h.point.y; }
    }
    if (!pts.length) return;
    var g = new T.PlaneGeometry(1.1, 0.5); g.rotateX(Math.PI / 2);
    var m = new T.MeshBasicMaterial({ color: 0x8fb4cc, side: T.DoubleSide, toneMapped: false }); m.userData = { v8Skip: true };
    var im = new T.InstancedMesh(g, m, pts.length), d = new T.Object3D(); pts.forEach(function (p, i) { d.position.set(p[0], p[1], p[2]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.name = 'CeilingPanels'; im.userData.noCollide = true; im.userData.v8Skip = true; im.frustumCulled = false; sc.object3D.add(im);
  }, 1500);
})();
