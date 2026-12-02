(function () {
  function lum(c) { return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; }
  function pass(sc) {
    var T = window.THREE || (window.AFRAME && AFRAME.THREE); if (!T) return;
    sc.object3D.traverse(function (o) {
      if (!o.isMesh || !o.material || (o.userData && o.userData.wfPortal)) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(function (m) {
        if (!m || (m.userData.rpDone && !(m.color && lum(m.color) > 0.08)) || m.isShaderMaterial || m.isMeshBasicMaterial || m.isPointsMaterial || m.transparent) return;
        if (m.color) {
          var hsl = {}; m.color.getHSL(hsl);
          if (lum(m.color) > 0.08) { m.color.setHSL(0.58, 0.14, 0.03 + 0.015 * (1 - hsl.l)); if (m.map && lum(m.color) > 0.2) m.map = null; m.roughness = 0.55; m.metalness = 0.4; m.envMapIntensity = 0.2; }
          else if (hsl.s > 0.35 && hsl.h < 0.14) { m.color.setHSL(0.58, 0.1, 0.2); m.metalness = 0.5; }
        }
        if (m.emissive && lum(m.emissive) > 0.02) { var h2 = {}; m.emissive.getHSL(h2); if (h2.h < 0.2 || h2.h > 0.9) m.emissive.setHSL(0.55, 0.7, Math.min(0.5, h2.l)); }
        m.userData.rpDone = true; m.needsUpdate = true;
      });
    });
  }
  AFRAME.registerComponent('wf-dark-theme', { init: function () { var sc = this.el.sceneEl, n = 0, t = setInterval(function () { pass(sc); if (++n > 20) clearInterval(t); }, 1500); } });
  document.addEventListener('DOMContentLoaded', function () { var s = document.querySelector('a-scene'); if (s && !s.hasAttribute('wf-dark-theme')) s.setAttribute('wf-dark-theme', ''); });
})();
