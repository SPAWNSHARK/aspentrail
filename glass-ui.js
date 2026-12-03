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
    if (p === 'minigame.html') { try { return WF_STORE.local.getItem('wf-mode2') === 'combat' ? 'combat' : 'space'; } catch (e) { return 'space'; } }
    return 'wayfarer';
  }

  // red alert (crew.js shows/hides #wf-redalert) — check on a slow timer, no observers on the WebGL-heavy body
  function checkAlert() {
    if (/minigame\.html$/i.test(location.pathname)) { var d = detect(); if (d !== base) env(d); }   // Flight Mode switches Explore <-> Combat at runtime
    var ra = document.getElementById('wf-redalert'), on = !!(ra && ra.style.display === 'block');
    if (on !== alert) { alert = on; paint(resolve(on ? (ra.classList.contains('warp') ? base : 'emergency') : base)); }
  }
  setInterval(checkAlert, 1000);

  // 3 — effects mode: saved choice > auto. Auto = lite on reduced-transparency or weak devices.
  function saved() { try { var v = WF_STORE.local.getItem('wf-glass'); return v === 'lite' || v === 'full' ? v : 'auto'; } catch (e) { return 'auto'; } }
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
  function setMode(m) { try { if (m === 'auto') WF_STORE.local.removeItem('wf-glass'); else WF_STORE.local.setItem('wf-glass', m); } catch (e) {} applyMode(); }

  window.WF_GLASS = { env: env, mode: mode, setMode: setMode, ENV: ENV, WORLD: WORLD };
  applyMode(); env(detect());
}());

/* Standalone (Home Screen app) height: iOS reports a layout viewport ~44 pt shorter than the screen, leaving a black band
   under the scene. Measure the real screen and publish --wf-h. WF_VH() = height a full-screen canvas should use. */
(function(){
  if (window.WF_VH) return;
  var root = document.documentElement;
  function sa() { return !!(navigator.standalone || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches))); }
  function fit() {
    if (!sa()) { root.classList.remove('wf-sa'); root.style.removeProperty('--wf-h'); return; }
    var land = Math.abs(window.orientation) === 90 || innerWidth > innerHeight;
    var sh = land ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
    root.classList.add('wf-sa'); root.style.setProperty('--wf-h', Math.max(innerHeight, sh) + 'px');
  }
  var st = document.createElement('style');
  st.textContent = 'html.wf-sa,html.wf-sa body{height:max(var(--wf-h,0px),100%)!important;min-height:max(var(--wf-h,0px),100%)!important;background-color:#000}html.wf-sa body{position:fixed;top:0;left:0;width:100%;overflow:hidden}';
  document.head.appendChild(st);
  window.WF_VH = function () { return root.classList.contains('wf-sa') ? Math.max(innerHeight, parseFloat(root.style.getPropertyValue('--wf-h')) || 0) : innerHeight; };
  fit(); addEventListener('resize', fit);
  addEventListener('orientationchange', function () { setTimeout(function () { fit(); dispatchEvent(new Event('resize')); }, 300); });
}());

/* WF_I(name[, cls]) = small inline Wayfarer line icon (Icon System V1 subset) for panel text; '' if unknown */
(function(){var G={"feed": "<path d=\"M3 15h18l-3 5H6Z M8 11c-2-2 1-3 2-1l2 2 2-2c1-2 4-1 2 1l-2 2h-4Z\"/>", "laser": "<path d=\"m5 17 8-8 4 4-8 8Z M15 7l4-4m0 6 3-1M15 3l1-2\"/>", "interact": "<path d=\"M8 13V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5a5 5 0 0 1-5 5h-3l-7-7a2 2 0 0 1 3-2l2 2\"/>", "kitty-room": "<circle cx=\"6\" cy=\"8\" r=\"1.8\"/><circle cx=\"10\" cy=\"5\" r=\"1.8\"/><circle cx=\"15\" cy=\"5\" r=\"1.8\"/><circle cx=\"19\" cy=\"8\" r=\"1.8\"/><path d=\"M12 11c-3 0-7 4-7 7 0 4 5 2 7 2s7 2 7-2c0-3-4-7-7-7Z\"/>", "cargo": "<path d=\"M12 3 21 8v9l-9 5-9-5V8Z M3 8l9 5 9-5m-9 5v9M7.5 5.5l9 5\"/>", "navigation": "<path d=\"M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/>", "hangar": "<path d=\"M12 3 16 10l5 5v4l-7-3-2 5-2-5-7 3v-4l5-5Z M12 7v6\"/>", "planetary-travel": "<circle cx=\"12\" cy=\"12\" r=\"7\"/><path d=\"M3 16c-5 2 2 5 11 0 8-4 11-9 6-8M12 5c-4 4-4 10 0 14m0-14c4 4 4 10 0 14\"/>", "scan": "<path d=\"M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M3 12h18\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/>", "engineering": "<path d=\"m13 2-8 12h6l-1 8 9-12h-6Z\"/>", "warning": "<path d=\"M12 3 22 20H2Z M12 9v5m0 3v.1\"/>", "sit": "<circle cx=\"12\" cy=\"5\" r=\"2\"/><path d=\"M8 9h6l2 5h4v7m-12-9-2 6h11m-9 0v3\"/>", "drink": "<path d=\"M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 9h2a3 3 0 0 1 0 6h-2M8 3v2m4-2v2\"/>", "goals": "<path d=\"M5 12l4 4L19 6M3 5h9m-9 14h18\"/>", "pet": "<path d=\"M12 20 4 12C-1 6 7 2 12 8c5-6 13-2 8 4Z\"/>", "jump": "<path d=\"M12 19V4m-6 6 6-6 6 6M4 21h16\"/>"};window.WF_I=function(n,c){return G[n]?'<svg class="wfi '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true">'+G[n]+'</svg>':'';};})();

/* WayfarerOS hub (Dec 2): tap the clock (or key O) -> glass app grid */
(function(){
  var IC={map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',log:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',ai:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 3 4 3 3 0 0 0 5 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-3 4 3 3 0 0 1-5 1"/>',man:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',gun:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/>',set:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
  var hub;
  function btn(n){return document.querySelector('#wf-btns [aria-label="'+n+'"],#wf-btns [title="'+n+'"]');}
  var APPS=[['Deck Map','map',function(){window.WF_LIFE&&WF_LIFE.open&&(btn('Deck map')||btn('Map')||{click:function(){WF_LIFE.open('map');}}).click();}],
    ['Ship Log','log',function(){window.WF_LIFE&&WF_LIFE.open('goals');}],
    ['Halcyon','ai',function(){window.WF_AI&&WF_AI.open();}],
    ['Manual','man',function(){window.WF_MANUAL&&WF_MANUAL.open();}],
    ['Weapons','gun',function(){window.WF_COMBAT&&WF_COMBAT.wheel&&WF_COMBAT.wheel();}],
    ['Ammo','gun',function(){window.WF_COMBAT&&WF_COMBAT.ammo&&WF_COMBAT.ammo();}],
    ['Settings','set',function(){var b=btn('Settings');b&&b.click();}]];
  function close(){if(hub){hub.remove();hub=null;}}
  function open(){
    if(hub){close();return;}
    hub=document.createElement('div');hub.id='wf-os';
    hub.innerHTML='<div class="os-card"><div class="os-t">WAYFARER OS</div><div class="os-g">'+APPS.map(function(a,i){return '<button data-i="'+i+'"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+IC[a[1]]+'</svg><span>'+a[0]+'</span></button>';}).join('')+'</div></div>';
    hub.addEventListener('pointerdown',function(e){e.stopPropagation();var b=e.target.closest&&e.target.closest('button');if(b){var a=APPS[+b.dataset.i];close();setTimeout(a[2],60);}else if(e.target===hub)close();});
    ['touchstart','click'].forEach(function(n){hub.addEventListener(n,function(e){e.stopPropagation();});});
    document.body.appendChild(hub);
  }
  window.WF_OS={open:open,close:close};
  document.addEventListener('click',function(e){if(e.target&&e.target.id==='wf-time'){e.stopPropagation();open();}},true);
  document.addEventListener('keydown',function(e){if((e.key==='o'||e.key==='O')&&!/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))open();});
})();
