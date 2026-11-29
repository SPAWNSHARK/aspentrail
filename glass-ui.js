// SS Wayfarer — LIQUID GLASS controller (Nov 29). Loads glass-ui.css, tints the glass to the environment, owns the reduced-effects switch.
// Load BEFORE menubar.js. No per-frame work: tint changes only when the page / flight mode / red alert changes.
//   WF_GLASS.env('wayfarer'|'hive'|'space'|'combat'|'emergency'|'planet:varkesh'|{a:'r,g,b', b:'r,g,b'})
//   WF_GLASS.mode() -> 'full'|'lite'   WF_GLASS.setMode('full'|'lite'|'auto')
(function () {
  if (window.WF_GLASS) return;
  var sc = document.currentScript, src = sc && sc.src ? sc.src : '';
  var root = document.documentElement;

  // 1 — stylesheet (same ?v= as this file so one cache bump updates both)
  var v = (src.match(/\?v=([^&]+)/) || [])[1];
  var l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = (src ? src.replace(/glass-ui\.js.*$/, '') : '') + 'glass-ui.css' + (v ? '?v=' + v : '');
  document.head.appendChild(l);

  // 2 — environments: a = primary illumination, b = secondary (RGB triplets)
  var ENV = {
    wayfarer:  { a: '90,205,220',  b: '201,128,78' },    // cyan + copper
    hive:      { a: '52,211,153',  b: '24,128,92' },     // organic emerald
    space:     { a: '110,150,230', b: '150,170,210' },   // cool neutral blue
    combat:    { a: '255,170,60',  b: '255,96,70' },     // restrained amber / red
    emergency: { a: '255,72,60',   b: '255,150,50' }     // amber / red alert
  };
  var WORLD = {   // locally appropriate colours per planet (extend as worlds get landings)
    varkesh: { a: '226,150,92', b: '176,98,64' }
  };
  var cur = 'wayfarer', base = 'wayfarer', alert = false;

  function paint(e) { root.style.setProperty('--glass-a', e.a); root.style.setProperty('--glass-b', e.b); }
  function resolve(n) {
    if (n && typeof n === 'object') return n;
    if (typeof n === 'string' && n.indexOf('planet:') === 0) return WORLD[n.slice(7)] || { a: '160,190,170', b: '120,140,130' };
    return ENV[n] || ENV.wayfarer;
  }
  function env(n) { base = n; if (!alert) { cur = n; paint(resolve(n)); } }

  function detect() {
    var p = (location.pathname.split('/').pop() || 'index.html').toLowerCase(), q = location.search;
    if (p === 'station.html') return 'hive';
    if (p === 'planet.html') return 'planet:' + ((q.match(/world=([a-z0-9_-]+)/i) || [])[1] || 'varkesh').toLowerCase();
    if (p === 'minigame.html') { try { return localStorage.getItem('wf-mode2') === 'combat' ? 'combat' : 'space'; } catch (e) { return 'space'; } }
    return 'wayfarer';
  }

  // red alert (crew.js shows/hides #wf-redalert) — check on a slow timer, no observers on the WebGL-heavy body
  function checkAlert() {
    if (/minigame\.html$/i.test(location.pathname)) { var d = detect(); if (d !== base) env(d); }   // Flight Mode switches Explore <-> Combat at runtime
    var ra = document.getElementById('wf-redalert'), on = !!(ra && ra.style.display === 'block');
    if (on !== alert) { alert = on; paint(resolve(on ? 'emergency' : base)); }
  }
  setInterval(checkAlert, 1000);

  // 3 — effects mode: saved choice > auto. Auto = lite on reduced-transparency or weak devices.
  function saved() { try { return localStorage.getItem('wf-glass') || 'auto'; } catch (e) { return 'auto'; } }
  function weak() {
    try {
      if (window.matchMedia && matchMedia('(prefers-reduced-transparency: reduce)').matches) return true;
      if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
      if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return true;
    } catch (e) {}
    return false;
  }
  function mode() { var s = saved(); return s === 'lite' || s === 'full' ? s : (weak() ? 'lite' : 'full'); }
  function applyMode() { root.classList.toggle('wf-glass-lite', mode() === 'lite'); }
  function setMode(m) { try { if (m === 'auto') localStorage.removeItem('wf-glass'); else localStorage.setItem('wf-glass', m); } catch (e) {} applyMode(); }

  window.WF_GLASS = { env: env, mode: mode, setMode: setMode, ENV: ENV, WORLD: WORLD };
  applyMode(); env(detect());
}());
