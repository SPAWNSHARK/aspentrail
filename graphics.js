/* graphics.js — central graphics manager (user Dec 8, lighting & materials upgrade, stage 1).
   Owns the cinematic grade for every A-Frame page: filmic (ACES) tone mapping, exposure relative to each page's authored exposure, and a
   cheap vignette. Presets: performance / balanced (default) / cinematic. Key 'wf-gfx' (device). Battery: no post-processing, no extra render
   passes; the vignette is one static CSS gradient. Pixel ratio / shadows stay with the existing Performance (Saver) switch in menubar.js.
   API: WF_GFX.preset() / set(name) / presets / apply(). Later stages add materials, environment reflections and baked light here. */
(function () {
  var KEY = 'wf-gfx', PRESETS = { performance: { exp: 1.0, vig: 0 }, balanced: { exp: 0.9, vig: 0.5 }, cinematic: { exp: 0.82, vig: 0.7 } }, base = null, vig = null;
  function name() { try { var v = WF_STORE.local.getItem(KEY); return PRESETS[v] ? v : 'balanced'; } catch (e) { return 'balanced'; } }
  function vigEl() {
    if (vig) return vig; vig = document.createElement('div'); vig.id = 'wf-vig'; vig.setAttribute('aria-hidden', 'true');
    vig.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse 85% 75% at 50% 46%,rgba(2,7,14,0) 42%,rgba(2,7,14,.95) 100%)'; document.body.appendChild(vig); return vig;
  }
  function apply() {
    var sc = document.querySelector('a-scene'), r = sc && sc.renderer, T = window.AFRAME && AFRAME.THREE; if (!r || !T) return;
    if (base === null) base = r.toneMappingExposure || 1.1;
    var P = PRESETS[name()]; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = base * P.exp;
    var v = vigEl(); v.style.opacity = P.vig ? String(P.vig) : '0';
  }
  window.WF_GFX = { presets: Object.keys(PRESETS), preset: name, apply: apply, set: function (n) { if (!PRESETS[n]) return false; try { WF_STORE.local.setItem(KEY, n); } catch (e) {} apply(); return true; } };
  document.addEventListener('DOMContentLoaded', function () { var sc = document.querySelector('a-scene'); if (!sc) return; if (sc.hasLoaded) apply(); else sc.addEventListener('loaded', apply); setTimeout(apply, 3500); });
}());
