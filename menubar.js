// SS Wayfarer — iOS-STYLE MENU BAR (user, Nov 26: "the menu bar icons aren't showing up… more like the iOS layout: a clock at the
// top left, more emojis… obvious icons, a Google-Maps pin for the map, spread out more, a settings gear on the far right that
// pops down and contains the level, the VR and the 3rd-person settings"). Load LAST on every page that has #wf-btns.
// Nov 27 (user: "not emojis — icons in a specific theme… space, digital, VR"): every glyph is now an inline SVG HUD icon on a dark
// glass tile with a neon accent (ICONS / ic()); no emoji anywhere on the bar, the credits chip or the settings sheet.
// It doesn't create the old buttons — mobile.js (Gyro, Level), sound.js (Sound), avatar.js (View), life.js (Log) and ai.js
// (Halcyon) still do. This file re-dresses them as emoji, adds Map and Manual, a live clock, and moves Gyro / Level /
// View into the settings drop-down.
(function () {
  var css = document.createElement('style');
  css.textContent =
    'html,body{position:fixed!important;top:0;left:0;right:0;bottom:0;width:100%!important;height:max(var(--wf-h,0px),100lvh,100%)!important;min-height:max(var(--wf-h,0px),100lvh,100%)!important;overflow:hidden;background:#000}' +
    'a-scene,a-scene .a-canvas,a-scene canvas.a-canvas{position:fixed!important;top:0!important;left:0!important;width:100%!important;height:max(var(--wf-h,0px),100lvh,100%)!important}' +
    '#wf-btns{justify-content:flex-end!important;gap:8px!important;box-sizing:border-box!important;height:calc(62px + env(safe-area-inset-top,0px))!important;padding-top:calc(env(safe-area-inset-top,0px) + 12px)!important;' +
      'background:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:0!important;box-shadow:none!important;pointer-events:none!important;' +
      'padding-left:calc(14px + env(safe-area-inset-left,0px))!important;padding-right:calc(12px + env(safe-area-inset-right,0px))!important}' +
    '#wf-btns > *{pointer-events:auto}' +
    '#wf-btns:before{display:none!important}' +
    'body.reading #wf-btns,body.reading #wf-btns.wf-ctl,body.reading #wf-btns .wf-ctl,body.reading #wf-set .wf-ctl{opacity:1!important;pointer-events:auto!important}' +
    '#wf-ai,#wf-log{top:calc(72px + env(safe-area-inset-top,0px))!important}#wf-log{max-height:calc(100vh - 92px - env(safe-area-inset-top,0px))!important}' +
    '#wf-clock{margin-right:auto;display:flex;align-items:center;height:38px;padding:0 15px;border-radius:999px;box-sizing:border-box;font:700 15px -apple-system,system-ui,sans-serif;color:#fff;letter-spacing:.3px;font-variant-numeric:tabular-nums}' +
    '#wf-clock small{display:inline-flex;align-items:center;gap:4px;font:600 11px -apple-system,system-ui,sans-serif;color:rgba(255,255,255,.82);margin-left:11px;padding-left:11px;height:18px;border-left:1px solid rgba(255,255,255,.28);letter-spacing:.4px}' +
    '#wf-clock > b{position:relative;display:inline-flex!important;align-items:center;justify-content:center;width:36px!important;height:36px!important;margin-left:8px;border-radius:50%;background:none!important;border:0!important;box-shadow:none!important;cursor:pointer}#wf-clock > b:before{content:none}#wf-clock{padding:0 15px!important}#wf-logpill{display:flex;align-items:center;height:40px;border-radius:999px;box-sizing:border-box;padding:0 6px}#wf-logpill > b{margin:0 2px;position:relative;display:inline-flex!important;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:none!important;border:0!important;box-shadow:none!important;cursor:pointer}#wf-logpill > b + b:before{content:"";position:absolute;left:-3px;top:9px;bottom:9px;width:1px;background:rgba(255,255,255,.28)}#wf-credits:before{content:none}#wf-logpill > b.open,#wf-logpill > b.sel{background:rgba(255,255,255,.12)!important}#wf-logpill > b i{position:absolute;right:3px;top:2px}' +
    '#wf-credits{display:inline-flex;align-items:center;gap:4px;height:20px;margin-left:11px;padding-left:11px;border-left:1px solid rgba(255,255,255,.28);font:600 12px -apple-system,system-ui,sans-serif;color:rgba(255,255,255,.9);letter-spacing:.4px;cursor:pointer}' +
    '#wf-btns > b{width:40px!important;height:40px!important;border-radius:50%!important;display:inline-flex!important;align-items:center;justify-content:center;box-sizing:border-box}' +
    '.ic{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;pointer-events:none;position:relative;z-index:1}' +
    '.ic svg{width:20px!important;height:20px!important;display:block!important;fill:none;stroke:#fff;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    '#wf-set .ic{width:28px;height:28px;flex:none}' +
    '#wf-set{position:fixed!important;right:calc(12px + env(safe-area-inset-right,0px));top:calc(72px + env(safe-area-inset-top,0px));z-index:70;display:none;width:min(320px,calc(100vw - 24px));box-sizing:border-box;max-height:calc(100dvh - 90px - env(safe-area-inset-top,0px));overflow-y:auto;padding:8px;border-radius:24px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}' +
    '#wf-set.open{display:grid;grid-template-columns:1fr 1fr;gap:8px}#wf-set > .t{grid-column:1/-1;padding:4px 8px 2px}#wf-set b{display:grid!important;grid-template-columns:38px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;align-content:center;width:auto!important;height:auto!important;min-height:64px;padding:10px 12px!important;border-radius:22px!important;cursor:pointer;color:#fff;background:rgba(255,255,255,.12);font:600 13px -apple-system,system-ui,sans-serif}#wf-set b .ic{grid-row:1/3;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.14)}#wf-set b .lb{grid-column:2;align-self:end;line-height:1.15}#wf-set b .st{grid-column:2;align-self:start}#wf-set b.on{background:#f4f6f8!important;color:#10151a}#wf-set b.on .ic{background:rgba(0,0,0,.08)}#wf-set b.on .ic svg{stroke:#2a7fe0}#wf-set b.on .st{color:rgba(16,21,26,.6)}' +
    '#wf-set b svg.raw{display:none!important}#wf-set b .lb{flex:1}#wf-set b .st{color:rgba(255,255,255,.7);font-size:12px}#wf-set b:active{transform:scale(.97)}#wf-set b.sl:active{transform:none}#wf-set b.sl{grid-column:1/-1;grid-template-columns:30px 92px 1fr;grid-template-rows:auto;min-height:0;padding:6px 12px!important;column-gap:8px}#wf-set b.sl .ic{transform:scale(.8)}#wf-set b.sl .lb{font-size:13px;line-height:1.1}#wf-set b.sl .ic{grid-row:1}#wf-set b.sl .lb{align-self:center}#wf-set b.sl input{grid-column:3;grid-row:1;margin:0;width:100%;height:16px;-webkit-appearance:none;appearance:none;border-radius:13px;outline:0;background:linear-gradient(90deg,#f4f6f8 var(--p,50%),rgba(255,255,255,.16) var(--p,50%))}#wf-set b.sl input::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.4)}#wf-set b.sl input::-moz-range-thumb{width:26px;height:26px;border:0;border-radius:50%;background:#fff}' +
    'body:has(#wf-log.bp) #wf-btns,body:has(#wf-log.bp) #wf-clock,body:has(#wf-log.bp) #wf-logpill,body:has(#wf-log.bp) #wf-set{display:none!important}' +
    '#wf-btns > [aria-label="Settings"]{order:9!important}' +
    '#wf-set b,#wf-set b + b,#wf-set b:first-of-type,#wf-set b:last-of-type{border:0!important;border-radius:22px!important}' +
    '#wf-btns > b.on,#wf-btns > b.sel,#wf-btns > b.active,#wf-btns > b[aria-pressed="true"]{background:radial-gradient(120% 120% at 30% 20%,rgba(143,224,168,.55),rgba(44,90,64,.75))!important;border-color:#8fe0a8!important;box-shadow:0 0 12px rgba(143,224,168,.55),inset 0 1px 0 rgba(255,255,255,.3)!important}' +
    'body.wf-vr #wf-btns,body.wf-vr #wf-btns *{display:revert!important;opacity:1!important;visibility:visible!important}#wf-btns{z-index:2147483000!important}' +
    '#wf-vrx{position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483001;display:none;padding:14px 28px;border-radius:999px;border:1px solid #8fe0a8;background:rgba(20,40,30,.85);color:#fff;font:700 13px -apple-system,Helvetica,sans-serif;letter-spacing:2px}body.wf-vr #wf-vrx{display:block}' +
    '#wf-set .t{font:800 10.5px -apple-system,system-ui,sans-serif;letter-spacing:2.5px;color:rgba(255,255,255,.6);padding:4px 12px 6px}';
  document.head.appendChild(css);
  // Standalone (Home Screen app) fix, Nov 27: iOS reports a layout viewport ~44 pt shorter than the screen, leaving a black band under the
  // scene even with position:fixed 100%. Measure the real screen height and size everything in px.
  function fitH() {
    var sa = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
    if (!sa) { document.documentElement.style.removeProperty('--wf-h'); return; }
    var p = Math.abs(window.orientation) === 90 || innerWidth > innerHeight;
    var sh = p ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
    var h = Math.max(innerHeight, sh);
    document.documentElement.style.setProperty('--wf-h', h + 'px');
  }
  fitH(); addEventListener('resize', fitH); addEventListener('orientationchange', function () { setTimeout(fitH, 300); });


  // HUD line icons (24×24, stroke only) + each one's neon accent — space / digital / VR theme
  var ICONS = {
    map:    ['#4de3ff', '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'],
    log:    ['#8aa4ff', '<circle cx="12" cy="12" r="9"/><path d="M7.8 12.4l3 3 5.6-6.2"/>'],
    ai:     ['#c58bff', '<path d="M12 5c-2-4-7-2-7 2-4 0-4 7-1 8-1 4 4 7 8 4 4 3 9 0 8-4 3-1 3-8-1-8 0-4-5-6-7-2ZM12 5v14M5 7l3 3-2 4M19 7l-3 3 2 4M8 10h4m0 4h6"/>'],
    manual: ['#6ff0c4', '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>'],
    sound:  ['#4de3ff', '<path d="M4 9.6h3.2L12 5.8v12.4l-4.8-3.8H4z"/><path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>'],
    mute:   ['#ff6f9a', '<path d="M4 9.6h3.2L12 5.8v12.4l-4.8-3.8H4z"/><path d="M15.6 9.6l5 4.8M20.6 9.6l-5 4.8"/>'],
    battery: ['#b6c6ff', '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3"/><path d="M6 11v3m3-3v3m3-3v3"/>'],
    gear:   ['#b6c6ff', '<path d="M4 7h16M4 12h16M4 17h16"/>'],
    vr:     ['#c58bff', '<path d="M3 8.5h18a1 1 0 0 1 1 1v6a2 2 0 0 1-2 2h-3.4a2 2 0 0 1-1.7-1l-1-1.6a1.2 1.2 0 0 0-2 0l-1 1.6a2 2 0 0 1-1.7 1H4a2 2 0 0 1-2-2v-6a1 1 0 0 1 1-1Z"/><circle cx="7.6" cy="12.6" r="1.5"/><circle cx="16.4" cy="12.6" r="1.5"/>'],
    cardboard: ['#6ff0c4', '<path d="M3 6.5h18v11H3z"/><path d="M12 6.5v4.2m0 0c-1 .9-1.4 1.8-1.4 2.8M12 10.7c1 .9 1.4 1.8 1.4 2.8"/><circle cx="7.4" cy="13" r="2.3"/><circle cx="16.6" cy="13" r="2.3"/>'],
    level:  ['#6ff0c4', '<rect x="3" y="8.6" width="18" height="6.8" rx="3.4"/><circle cx="12" cy="12" r="1.4"/><path d="M8 8.6v6.8M16 8.6v6.8"/>'],
    person: ['#4de3ff', '<circle cx="12" cy="7.8" r="3.3"/><path d="M5.4 20.5c.6-3.7 3.2-5.6 6.6-5.6s6 1.9 6.6 5.6"/>'],
    stick:  ['#8aa4ff', '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>'],
    eye:    ['#c58bff', '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'],
    glass:  ['#b6c6ff', '<path d="M12 3l8 9-8 9-8-9z"/><path d="M4 12h16"/>'],
    coin:   ['#7fe8ff', '<path d="M12 2 21 7v10l-9 5-9-5V7Z M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v12"/>']
  };
  function ic(n) { var d = ICONS[n] || ICONS.stick; return '<span class="em ic" style="--c:' + d[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + d[1] + '</svg></span>'; }
  function em(e) { return ic(e); }
  function stopper(b) { ['pointerdown', 'touchstart', 'mousedown'].forEach(function (n) { b.addEventListener(n, function (ev) { ev.stopPropagation(); }, { passive: true }); }); }
  function mk(label, emoji, fn) { var b = document.createElement('b'); b.className = 'wf-ctl wf-mb'; b.setAttribute('aria-label', label); b.innerHTML = em(emoji); stopper(b); b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); return b; }
  var row = null, set = null, gear = null;

  function clock() {
    var c = document.getElementById('wf-clock'); if (!c) return;
    var d = new Date(), h = d.getHours() % 12 || 12, m = ('0' + d.getMinutes()).slice(-2), cr = window.WF_LIFE ? WF_LIFE.credits() : null;
    var t = document.getElementById('wf-time'); if (t) t.textContent = h + ':' + m;
    var cc = document.getElementById('wf-credits'); if (cc && cr != null) cc.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" style="fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round">' + ICONS.coin[1] + '</svg>' + cr.toLocaleString();
  }
  function dress() {
    row = document.getElementById('wf-btns'); if (!row) return false;
    if (!document.getElementById('wf-clock')) { var c = document.createElement('div'); c.id = 'wf-clock'; c.innerHTML = '<span id="wf-time"></span><span id="wf-credits"></span>'; c.querySelector('#wf-credits').addEventListener('click', function (e) { e.stopPropagation(); var l = document.querySelector('.wf-logbtn'); if (l) l.click(); }); stopper(c); row.insertBefore(c, row.firstChild); clock(); setInterval(clock, 10000); }
    // the settings drop-down
    if (!set) { set = document.createElement('div'); set.id = 'wf-set'; set.className = 'wf-ctl'; set.innerHTML = '<div class="t">SETTINGS</div>'; document.body.appendChild(set); stopper(set);
      gear = mk('Settings', 'gear', function () { var o = !set.classList.contains('open'); set.classList.toggle('open', o); gear.classList.toggle('open', o); });
      document.addEventListener('pointerdown', function (e) { if (set.classList.contains('open') && !set.contains(e.target) && e.target !== gear) { set.classList.remove('open'); gear.classList.remove('open'); } }); 
      // THUMBSTICK size + opacity (roadmap: adjustable mobile controls), saved in localStorage 'wf-stick' {s, o}
      var cfg = { w: 118, o: 1 }; try { var c0 = JSON.parse(localStorage.getItem('wf-stick2') || '{}'); if (c0.w) cfg.w = c0.w; if (c0.o) cfg.o = c0.o; } catch (e) {}
      var stSt = document.createElement('style'); document.head.appendChild(stSt);
      function applyStick() { var w = cfg.w; stSt.textContent = '#wf-joy,#wf-stick{width:' + w + 'px!important;height:' + w + 'px!important;opacity:' + cfg.o + '}#wf-joy i,#wf-stick i{width:' + Math.round(w * 0.42) + 'px!important;height:' + Math.round(w * 0.42) + 'px!important;margin:-' + Math.round(w * 0.21) + 'px 0 0 -' + Math.round(w * 0.21) + 'px!important}';
        try { localStorage.setItem('wf-stick2', JSON.stringify(cfg)); } catch (e) {} }
      function setRow(icon, label, fn) { var b = document.createElement('b'); b.innerHTML = em(icon) + '<span class="lb">' + label + '</span><span class="st"></span>'; b.addEventListener('click', function (e) { e.stopPropagation(); fn(); applyStick(); }); set.appendChild(b); return b; }
      function slider(icon, label, min, max, val, fn) { var b = document.createElement('b'); b.className = 'sl'; b.innerHTML = em(icon) + '<span class="lb">' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="any">'; var r = b.querySelector('input'); r.value = val;
        function paint() { r.style.setProperty('--p', ((r.value - min) / (max - min) * 100) + '%'); } paint(); r.addEventListener('input', function () { paint(); fn(parseFloat(r.value)); }); ['pointerdown', 'touchstart', 'touchmove', 'click'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
        var drag = false; function setFrom(e) { var rc = b.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - rc.left) / rc.width)); r.value = min + f * (max - min); paint(); fn(parseFloat(r.value)); }
        b.style.touchAction = 'none'; r.style.pointerEvents = 'none'; r.tabIndex = -1;
        b.addEventListener('pointerdown', function (e) { drag = true; try { b.setPointerCapture(e.pointerId); } catch (x) {} setFrom(e); e.preventDefault(); });
        b.addEventListener('pointermove', function (e) { if (drag) { setFrom(e); e.preventDefault(); } });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { drag = false; }); });
        set.appendChild(b); return b; }
      slider('sound', 'Volume', 0, 1, window.WF_SOUND && WF_SOUND.volume ? WF_SOUND.volume() : 1, function (v) { if (window.WF_SOUND && WF_SOUND.volume) { WF_SOUND.volume(v); if (v > 0 && WF_SOUND.muted()) WF_SOUND.setMute(false); } });
      slider('stick', 'Thumbstick size', 80, 160, cfg.w, function (v) { cfg.w = Math.round(v); applyStick(); });
      slider('eye', 'Thumbstick opacity', 0.3, 1, cfg.o, function (v) { cfg.o = Math.round(v * 100) / 100; applyStick(); }); applyStick();
      var glB = setRow('glass', 'Glass effects', function () { if (window.WF_GLASS) WF_GLASS.setMode(WF_GLASS.mode() === 'lite' ? 'full' : 'lite'); glSt(); }); function glSt() { glB.querySelector('.st').textContent = window.WF_GLASS ? (WF_GLASS.mode() === 'lite' ? 'Lite' : 'Full') : ''; } glSt();
      function vrWire(sc) { if (!sc || sc._wfVr) return; sc._wfVr = 1; var x = document.createElement('button'); x.id = 'wf-vrx'; x.textContent = 'EXIT VR'; x.onclick = function () { try { sc.exitVR(); } catch (e) {} document.body.classList.remove('wf-vr'); }; document.body.appendChild(x); sc.addEventListener('enter-vr', function () { document.body.classList.add('wf-vr'); var pj = document.getElementById('wf-joy'), pk = document.getElementById('wf-stick'); [pj, pk].forEach(function (e) { if (e) e.style.display = 'none'; }); }); sc.addEventListener('exit-vr', function () { document.body.classList.remove('wf-vr'); [document.getElementById('wf-joy'), document.getElementById('wf-stick')].forEach(function (e) { if (e) e.style.display = ''; }); }); function wm() { var e = document.querySelector('[wayfarer-mobile]'); return e && e.components && e.components['wayfarer-mobile']; } var gw = false; function gaze(on) { gw = on; var c = wm(); if (c && c.vec) { c.vec.y = on ? 1 : 0; c.vec.x = 0; } }
      document.addEventListener('click', function (e) { if (!document.body.classList.contains('wf-vr') || (e.target && e.target.closest && e.target.closest('#wf-vrx,#wf-btns,#wf-set'))) return; gaze(!gw); });   /* Cardboard: tap / viewer button toggles walking where you look */
      sc.addEventListener('exit-vr', function () { gaze(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { try { sc.exitVR(); } catch (er) {} document.body.classList.remove('wf-vr'); } }); }
      var pfB = setRow('battery', 'Performance', function () { try { localStorage.setItem('wf-perf', pfGet() ? 'full' : 'saver'); } catch (e) {} pfApply(); }); function pfGet() { try { var v = localStorage.getItem('wf-perf'); return v ? v === 'saver' : (window.devicePixelRatio > 2 || /iPhone|Android/i.test(navigator.userAgent)); } catch (e) { return false; } }
      function pfApply() { var sc = document.querySelector('a-scene'), on = pfGet(); pfB.querySelector('.st').textContent = on ? 'Saver' : 'Full'; if (sc && sc.renderer) { sc.renderer.setPixelRatio(on ? 1 : Math.min(window.devicePixelRatio || 1, 2)); } if (window.WF_REALISM && WF_REALISM.group) WF_REALISM.group.visible = !on; document.documentElement.classList.toggle('wf-saver', on); if (sc && sc.renderer) { sc.renderer.shadowMap.enabled = !on; } window.WF_SAVER = on; if (sc && sc.object3D) sc.object3D.traverse(function (o) { if (o.isLight && o.shadow) o.castShadow = !on; }); } pfApply(); setTimeout(pfApply, 4000);
      var dgB = setRow('level', 'Diagnostics', function () { if (window.WF_PERF) WF_PERF.toggle(); dgSt(); }); function dgSt() { dgB.querySelector('.st').textContent = window.WF_PERF && WF_PERF.running() ? 'On' : 'Off'; } dgSt();
      setRow('cardboard', 'Cardboard VR', function () { var sc = document.querySelector('a-scene'); try { vrWire(sc); if (sc && sc.enterVR) sc.enterVR(); } catch (e) { alert('VR mode is not available in this browser. Try Chrome on Android with a Cardboard viewer.'); } });
      if (/maint\.html|planet\.html/.test(location.pathname)) setRow('person', 'Loadout', function () { if (window.WF_ARMORY) WF_ARMORY.open(); });
    }
    // new buttons
    if (!row.querySelector('.wf-mapbtn') && window.WF_LIFE) { var mp = mk('Deck map', 'map', function () { WF_LIFE.open('map'); }); mp.classList.add('wf-mapbtn'); (document.getElementById('wf-logpill') || document.getElementById('wf-clock')).appendChild(mp); }
    if (!set.querySelector('.wf-manrow') && window.WF_MANUAL) { var mn = document.createElement('b'); mn.className = 'wf-manrow'; mn.innerHTML = em('manual') + '<span class="lb">Captain\u2019s Manual</span><span class="st"></span>';
      mn.addEventListener('click', function (e) { e.stopPropagation(); set.classList.remove('open'); gear.classList.remove('open'); WF_MANUAL.open(); }); set.insertBefore(mn, set.children[1] || null); }
    // WF UX: reuse existing Settings entry and Ship Log panel, no extra HUD button.
    if (!set.querySelector('.wf-ux-hubrow') && window.WF_UX) {
      var hub = document.createElement('b'); hub.className = 'wf-ux-hubrow'; hub.setAttribute('role','button'); hub.tabIndex=0;
      hub.innerHTML = em('log') + '<span class="lb">Ship Hub</span><span class="st"></span>';
      function openHub(e) { e.stopPropagation(); set.classList.remove('open'); gear.classList.remove('open'); WF_UX.open(); }
      hub.addEventListener('click',openHub); hub.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openHub(e);}});
      set.insertBefore(hub,set.children[1]||null); WF_UX.badge();
    }
    // re-dress the existing ones
    var log = row.querySelector('.wf-logbtn'); if (log && log.getAttribute('data-ic') !== 'chk') { log.innerHTML = em('log') + '<i></i>'; log.setAttribute('data-ic', 'chk'); }
    var ai = row.querySelector('.wf-aibtn'); if (ai && !ai.querySelector('.em')) { ai.innerHTML = em('ai'); ai.style.color = ''; }
    var ai2 = row.querySelector('.wf-aibtn'), plx = document.getElementById('wf-logpill'); if (plx && ai2 && ai2.parentNode !== plx) plx.insertBefore(ai2, plx.firstChild);
    if (log && !document.getElementById('wf-logpill')) { var pl = document.createElement('div'); pl.id = 'wf-logpill'; pl.className = 'wf-ctl'; row.insertBefore(pl, log); if (ai) pl.appendChild(ai); pl.appendChild(log); stopper(pl); clock(); }
    // into the drop-down: Gyro (VR), Level, View
    [['[aria-label="Gyro"]', 'vr', 'VR / gyro look', function (b) { return b.classList.contains('sel') || b.classList.contains('on') ? 'on' : 'off'; }],
     ['[aria-label="Level"]', 'level', 'Level the view', null],
     ['#wf-view', 'person', '1st / 3rd person', function () { return window.WAYFARER && WAYFARER.avatar && WAYFARER.avatar.view ? (WAYFARER.avatar.view() === 'third' ? '3rd' : '1st') : ''; }]].forEach(function (q) {
      var b = document.querySelector(q[0]); if (!b) return;
      if (b.parentNode !== set) { set.appendChild(b); b.style.cssText = ''; }
      var st = q[3] ? q[3](b) : '', html = em(q[1]) + '<span class="lb">' + q[2] + '</span><span class="st">' + st + '</span>';
      if (b.getAttribute('data-h') !== html) { b.innerHTML = html; b.setAttribute('data-h', html); }
    });
    var sn = document.querySelector('.wf-snd'); if (sn) { var mu = !!(window.WF_SOUND && WF_SOUND.muted()), sh = em(mu ? 'mute' : 'sound') + '<span class="lb">Sound</span><span class="st">' + (mu ? 'off' : 'on') + '</span>';
      if (sn.parentNode !== set) { set.insertBefore(sn, set.children[1] || null); sn.style.cssText = ''; }
      sn.classList.toggle('on', !mu); if (sn.getAttribute('data-h') !== sh) { sn.innerHTML = sh; sn.setAttribute('data-h', sh); } }
    // order on the bar: map · log · Halcyon (brain) · settings (sound + the ? manual live in settings) (spread out)
    ['#wf-logpill'].forEach(function (sel) { var b = row.querySelector(sel); if (b) row.appendChild(b); });
    var pill = document.getElementById('wf-logpill');
    if (pill) { var want = [row.querySelector('.wf-aibtn') || pill.querySelector('.wf-aibtn'), row.querySelector('.wf-mapbtn'), pill.querySelector('.wf-logbtn') || row.querySelector('.wf-logbtn'), gear].filter(Boolean), cur = Array.prototype.slice.call(pill.children);
      if (want.length !== cur.length || want.some(function (b, i) { return b !== cur[i]; })) want.forEach(function (b) { pill.appendChild(b); }); }
    else row.appendChild(gear);
    return true;
  }
  function loop() { try { dress(); if (document.getElementById('wf-logpill')) document.documentElement.classList.add('wf-mb'); } catch (e) { if (!window.__mbE) { window.__mbE = 1; console.log('MBERR ' + e.message); } } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(loop, 300); }); else setTimeout(loop, 300);
  setInterval(loop, 700);       // buttons arrive late (sound.js 500 ms, avatar.js 400 ms) and re-render on toggles — keep them dressed
  // Settings grouping (user, Nov 30): Sound / Ship Hub / Manual tiles removed (duplicates of Volume + the bar's log); the rest grouped AUDIO · CONTROLS · DISPLAY · PLAYER
  var GROUPS = [['Audio', ['volume']], ['Display', ['thumbstick size', 'thumbstick opacity', 'glass effects', 'performance', 'diagnostics']], ['Gaming mode', ['vr / gyro', 'cardboard vr', '1st / 3rd', 'level the', 'loadout']]];
  function groupSet() {
    var set = document.getElementById('wf-set'); if (!set) return; var kids = set.children, n = 0;
    for (var i = 0; i < kids.length; i++) { var k = kids[i]; if (k.classList.contains('t')) continue; var tx = (k.textContent || '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (/^(sound|ship hub|captain)/.test(tx)) { k.style.setProperty('display', 'none', 'important'); continue; }
      for (var g = 0; g < GROUPS.length; g++) for (var j = 0; j < GROUPS[g][1].length; j++) if (tx.indexOf(GROUPS[g][1][j]) === 0) { k.style.order = g * 10 + j + 1; k.setAttribute('data-g', g); } }
    GROUPS.forEach(function (G, g) { var h = set.querySelector('.wf-gh' + g); if (!h) { h = document.createElement('div'); h.className = 'wf-gh wf-gh' + g; h.textContent = G[0]; set.appendChild(h); } h.style.order = g * 10; });
    var t = set.querySelector('.t'); if (t) t.style.order = -1;
  }
  var gcss = document.createElement('style'); gcss.textContent = '#wf-set b.sl{position:relative;overflow:hidden;min-height:48px!important;padding:0 12px!important;grid-template-columns:30px 1fr!important;border-radius:18px!important;background:rgba(255,255,255,.14)!important}#wf-set b.sl input{position:absolute!important;inset:0;grid-column:auto!important;grid-row:auto!important;width:100%!important;height:100%!important;margin:0;border-radius:0!important;opacity:1;background:linear-gradient(90deg,#f4f6f8 var(--p,50%),transparent var(--p,50%))!important;z-index:0}#wf-set b.sl input::-webkit-slider-thumb{-webkit-appearance:none;width:0;height:0;box-shadow:none;background:transparent}#wf-set b.sl input::-moz-range-thumb{width:0;height:0;border:0;background:transparent}#wf-set b.sl .ic,#wf-set b.sl .lb{position:relative;z-index:1;pointer-events:none;mix-blend-mode:difference;color:#fff!important}#wf-set b.sl .ic{background:none!important;box-shadow:none!important;transform:none!important;width:30px!important;height:30px!important}#wf-set b.sl .ic svg{stroke:#fff!important;width:20px!important;height:20px!important}#wf-set b.sl .lb{font:700 13px -apple-system,system-ui,sans-serif!important;grid-column:2;align-self:center}#wf-set b .ic{background:color-mix(in srgb,var(--c) 26%,transparent)!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 70%,transparent);width:34px!important;height:34px!important}#wf-set.open{grid-template-columns:repeat(2,minmax(0,1fr))!important}#wf-set b{grid-template-columns:34px minmax(0,1fr)!important;min-height:54px!important;padding:8px 10px!important;column-gap:8px!important;min-width:0}#wf-set b .ic svg{width:20px!important;height:20px!important;stroke:var(--c)!important;stroke-width:2!important}#wf-set b .lb{font:700 13px -apple-system,system-ui,sans-serif!important;color:#fff!important}#wf-set b .st{display:inline-block;justify-self:start;margin-top:2px;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.16);color:#fff!important;font:700 10px -apple-system,system-ui,sans-serif!important;letter-spacing:.04em;text-transform:uppercase}#wf-set b .st:empty{display:none}#wf-set .wf-gh{grid-column:1/-1;font:600 10px -apple-system,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.8);font-size:10px;font-weight:800;padding:6px 6px 0}'; gcss.textContent += '#wf-set b.sl{background:rgba(255,255,255,.10)!important}#wf-set b.sl input{background:linear-gradient(90deg,rgba(255,255,255,.34) var(--p,50%),transparent var(--p,50%))!important}#wf-set b.sl .ic,#wf-set b.sl .lb{mix-blend-mode:normal!important}.em.ic,#wf-btns .ic,#wf-set .ic,#wf-logpill .ic{--c:#fff!important}#wf-set b .ic{background:rgba(255,255,255,.14)!important;box-shadow:none!important;border-radius:50%!important}#wf-set b .ic svg,#wf-btns svg{stroke:#fff!important;stroke-width:1.9!important;stroke-linecap:round;stroke-linejoin:round}#wf-set b{background:rgba(255,255,255,.10)!important}#wf-set b .st{background:rgba(255,255,255,.14)!important;color:rgba(255,255,255,.85)!important}'; document.head.appendChild(gcss);
  setInterval(groupSet, 700);
}());
