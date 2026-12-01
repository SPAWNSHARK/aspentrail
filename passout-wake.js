/* Wake in the Medbay after passing out on a planet (sessionStorage 'wf-passout'). */
(function () {
  var f; try { f = sessionStorage.getItem('wf-passout'); sessionStorage.removeItem('wf-passout'); } catch (e) {}
  if (!f) return;
  var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;opacity:1;transition:opacity 3.2s;pointer-events:none';
  (document.body || document.documentElement).appendChild(d);
  function go() {
    setTimeout(function () { d.style.opacity = 0; setTimeout(function () { d.remove(); }, 3400); }, 1800);
    var L = window.WF_LIFE; if (L) { var fee = Math.min(40, L.credits()); if (fee) L.spend(fee, 'medical fee'); L.event && L.event('medbay'); setTimeout(function () { L.toast && L.toast('Your crew carried you back aboard. Medical fee −' + fee + ' cr.'); }, 3200); }
  }
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
