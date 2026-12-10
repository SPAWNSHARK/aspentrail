/* SS WAYFARER loading screen (Nov 28). Shared by every page; load it FIRST in <head>.
   Covers the page with images/wayfarer-loading-clean.gif (the user's loading GIF with its "LOADING THE LIBRARY..." caption
   painted out) and overlays a live caption "LOADING THE <ROOM>..." at the same spot.
   WF_LOADSCREEN.show(min, instant, target)  cover now; target = page ('bridge.html?x'), room id ('medbay') or full caption text
   WF_LOADSCREEN.leave(target, instant)      show + remember in sessionStorage so the NEXT page opens already covered, same caption
   WF_LOADSCREEN.ready()                     destination in place: hide once the minimum display time has passed
   WF_LOADSCREEN.label(target)               caption text for a page / room id
   Also shown on the first page load of a session (app / tab just opened; sessionStorage 'wf-opened').
   Used by: deck-map taps (life.js), every door (door.js leave), Halcyon "take me to…" (ai.js).
   Pages hide it via ready(); a page with no #wf-fade / pending wf-goto gets a fallback (scene loaded + 1.8 s). Hard cap 25 s. */
(function () {
  var KEY = 'wf-loadscreen', SRC = 'images/wayfarer-loading-clean.gif?v=1', CAP = 25000, IW = 852, IH = 1846, TY = 1333;
  var NAMES = { planet: 'VARKESH OUTPOST', index: 'ATRIUM', atrium: 'ATRIUM', corridor: 'ATRIUM', bridge: 'COMMAND BRIDGE', holodeck: 'HOLODECK', lounge: 'CREW LOUNGE', media: 'MEDIA NEXUS',
    library: 'LIBRARY', core: 'CORE', corenorth: 'CORE', medbay: 'MEDBAY', xeno: 'XENOBIOLOGY LAB', mess: 'MESS HALL', maint: 'ARMORY & WORKSHOP', firefly: 'HANGAR',
    quarters: "CAPTAIN'S QUARTERS", engine: 'ENGINE ROOM', station: 'HIVEPORT', hangar: 'SHIP VIEW', minigame: 'FLIGHT MODE', core2: 'CORE' };
  var FULL = { minigame: 'LAUNCHING FLIGHT MODE...', hangar: 'LOADING SHIP VIEW...' };
  function label(t) {
    if (!t) t = location.pathname;
    if (/\s/.test(t) && t === t.toUpperCase()) return t;                       // already a caption
    var k = String(t).split('#')[0].split('?')[0].split('/').pop().replace(/\.html$/, '').toLowerCase() || 'index';
    if (FULL[k]) return FULL[k];
    return 'LOADING THE ' + (NAMES[k] || k.toUpperCase()) + '...';
  }
  var ROOMIMG = [['HIVEPORT','hiveport'],['ARMORY','armory-workshop'],['COMMAND BRIDGE','command-bridge'],['ATRIUM','main-corridor'],['LIBRARY','library'],['CREW LOUNGE','crew-lounge'],['MEDIA NEXUS','media-nexus'],['HOLODECK','holodeck'],
    ["CAPTAIN'S QUARTERS",'captains-quarters'],['ENGINE ROOM','engine-room'],['CORE','engine-room'],['XENOBIOLOGY','xenobiology-lab'],['MEDBAY','medbay'],['MESS HALL','mess-hall'],['HANGAR','hangar']];
  function imgFor(c) { c = String(c || '').toUpperCase(); if (c.indexOf('SS WAYFARER') >= 0) return null; for (var i = 0; i < ROOMIMG.length; i++) if (c.indexOf(ROOMIMG[i][0]) >= 0) return 'images/loading/' + ROOMIMG[i][1] + '.webp'; return null; }   // concept-art room previews (Nov 29); no image = the GIF
  var intro = null;
  var gb = null, fillEl = null, P = { v: 0, t: 0 }, raf = 0, po = null;
  function bump(x) { if (x > P.t) P.t = Math.min(100, x); }
  function tickP() {   // REAL progress: stages of the page + every finished network/asset request nudge it forward; ready() sends it to 100
    raf = el ? requestAnimationFrame(tickP) : 0; if (!el) return;
    var sc = document.querySelector('a-scene'); if (document.readyState !== 'loading') bump(12); if (document.readyState === 'complete') bump(40); if (sc && sc.hasLoaded) bump(55); if (sc && sc.renderStarted) bump(68);
    P.v += (P.t - P.v) * 0.09; if (P.t - P.v < 0.15) P.v = P.t; if (fillEl) fillEl.style.width = P.v + '%';
  }
  function startP() {
    P.v = 0; P.t = 6; if (!po && window.PerformanceObserver) { try { po = new PerformanceObserver(function (l) { if (el && l.getEntries().length) bump(P.t + (90 - P.t) * 0.05 * Math.min(4, l.getEntries().length)); }); po.observe({ type: 'resource', buffered: false }); } catch (e) { po = 0; } }
    if (!raf) raf = requestAnimationFrame(tickP);
  }
var el = null, box = null, cap = null, minUntil = 0, timer = null, capT = null, onRs = null;
  function css() {
    if (document.getElementById('wf-ls-css')) return;
    var s = document.createElement('style'); s.id = 'wf-ls-css';
    s.textContent = '#wf-loadscreen{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;background:#04060b;z-index:2147483000;opacity:0;transition:opacity .35s ease;overflow:hidden;touch-action:none}' +
      '#wf-loadscreen .b{position:absolute;left:50%;top:50%}' +
      '#wf-loadscreen img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;-webkit-user-drag:none;user-select:none}' +
      '#wf-loadscreen .rm{position:absolute;inset:0;background:#04060b center/cover no-repeat}#wf-loadscreen .rm:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,6,11,.35) 0%,rgba(4,6,11,0) 30%,rgba(4,6,11,0) 55%,rgba(4,6,11,.8) 100%)}' +
      '#wf-loadscreen .rc{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);transform:translateX(-50%);max-width:88vw;text-align:center;color:#f2f8ff;font:600 13px/1.2 -apple-system,"SF Pro Text",system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;padding:13px 22px;border-radius:999px;background:rgba(14,20,32,.5);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:1px solid rgba(255,255,255,.22);white-space:nowrap}' +
      '#wf-loadscreen .pb{position:absolute;left:12vw;right:12vw;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);height:3px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden}#wf-loadscreen .pb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7fe3ff,#fff);border-radius:2px;}' +
      '#wf-loadscreen .gb{position:absolute;left:50%;transform:translate(-50%,-50%);border-radius:999px;background:#04070d;box-shadow:0 0 16px 12px #04070d;box-sizing:border-box}#wf-loadscreen .gb .gt{position:absolute;left:3%;right:3%;top:50%;height:3px;margin-top:-1.5px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden}#wf-loadscreen .gb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7fe3ff,#fff);border-radius:2px}' +
      '#wf-loadscreen .c{position:absolute;left:0;width:100%;text-align:center;white-space:nowrap;transform:translateY(-50%);color:#ecd9ad;text-shadow:0 0 .6em rgba(255,190,110,.35),0 1px 2px rgba(0,0,0,.6);' +
      'font-family:"Avenir Next","Avenir","Montserrat","Futura","Helvetica Neue",Helvetica,Arial,sans-serif;font-weight:300;text-transform:uppercase;pointer-events:none}';
    (document.head || document.documentElement).appendChild(s);
  }
  function fit() {                                                              // size the 852×1846 art like object-fit (cover portrait / contain landscape) and place the caption on it
    if (!el || !box) return;
    var w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight, s = (w > h) ? Math.min(w / IW, h / IH) : Math.max(w / IW, h / IH);
    box.style.width = IW * s + 'px'; box.style.height = IH * s + 'px'; box.style.marginLeft = -IW * s / 2 + 'px'; box.style.marginTop = -IH * s / 2 + 'px';
    cap.style.top = TY * s + 'px';
    if (gb) { gb.style.top = (TY + 57) * s + 'px'; gb.style.width = 650 * s + 'px'; gb.style.height = 46 * s + 'px'; }
    var fs = 24 * s; cap.style.fontSize = fs + 'px'; cap.style.letterSpacing = '0.44em'; cap.style.paddingLeft = '0.44em';
    var tw = cap.scrollWidth, maxW = IW * s * 0.9; var span = cap.firstChild; if (span && span.getBoundingClientRect) { tw = span.getBoundingClientRect().width; }
    if (tw > maxW) cap.style.fontSize = fs * maxW / tw + 'px';
  }
  function show(min, instant, target) {
    css(); clearTimeout(timer); clearTimeout(capT);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    el = document.createElement('div'); el.id = 'wf-loadscreen';
    var ri = imgFor(label(target));
    if (ri) {                                                                   // room concept art + glass caption + progress bar
      box = null; var rm = document.createElement('div'); rm.className = 'rm'; rm.style.backgroundImage = 'url(' + ri + ')'; el.appendChild(rm);
      cap = document.createElement('div'); cap.className = 'rc'; cap.textContent = label(target).replace(/\.+$/, ''); el.appendChild(cap);
      var pb = document.createElement('div'); pb.className = 'pb'; var pi = document.createElement('i'); pb.appendChild(pi); el.appendChild(pb);
      document.documentElement.appendChild(el); if (instant) el.style.transition = 'none'; void el.offsetWidth; el.style.opacity = '1';
      gb = null; fillEl = pi; startP(); minUntil = Date.now() + (min == null ? 2500 : min); capT = setTimeout(hide, CAP); return;
    }
    box = document.createElement('div'); box.className = 'b';
    var im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = SRC; box.appendChild(im);
    cap = document.createElement('div'); cap.className = 'c'; var sp = document.createElement('span'); sp.style.display = 'inline-block'; sp.textContent = label(target); cap.appendChild(sp); box.appendChild(cap);
    gb = document.createElement('div'); gb.className = 'gb'; var gt = document.createElement('div'); gt.className = 'gt'; fillEl = document.createElement('i'); gt.appendChild(fillEl); gb.appendChild(gt); box.appendChild(gb); startP();
    el.appendChild(box); document.documentElement.appendChild(el); fit();
    if (!onRs) { onRs = function () { fit(); }; addEventListener('resize', onRs); addEventListener('orientationchange', onRs); }
    if (instant) el.style.transition = 'none';
    void el.offsetWidth; el.style.opacity = '1';
    minUntil = Date.now() + (min == null ? 2500 : min);
    capT = setTimeout(hide, CAP);
  }
  function hide() {
    clearTimeout(timer); clearTimeout(capT); try { sessionStorage.removeItem(KEY); } catch (e) {}
    var e = el; if (!e) return; el = null; box = null; cap = null; gb = null; fillEl = null; e.style.transition = 'opacity .5s ease'; e.style.opacity = '0';
    setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 600);
  }
  function ready() { if (!el) return; bump(100); clearTimeout(timer); timer = setTimeout(hide, Math.max(700, minUntil - Date.now())); }
  function leave(target, instant) { show(2500, instant, target); try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), l: label(target) })); } catch (e) {} }
  window.WF_LOADSCREEN = { show: show, hide: hide, ready: ready, leave: leave, label: label, active: function () { return !!el || !!intro; } };

  /* SS WAYFARER intro film (Nov 28, user's SS_Wayfarer_Intro_Final_Quiet_Sensors.mp4, 12 s, 864×1872): plays once when the app is opened, over the loading screen.
     Tries sound first; iOS usually blocks that without a tap, so it falls back to muted and the first tap unmutes. SKIP button ends it. */
  function playIntro() {
    if (intro) return;
    var d = document.createElement('div'); d.id = 'wf-intro';
    d.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;background:#000;z-index:2147483001;opacity:1;transition:opacity .6s ease;overflow:hidden';
    var v = document.createElement('video'); v.src = 'images/intro.mp4?v=1'; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto';
    v.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:' + (innerWidth > innerHeight ? 'contain' : 'cover') + ';background:#000';
    var b = document.createElement('button'); b.innerHTML = '<svg viewBox="0 0 24 24" width="46%" height="46%" fill="currentColor"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg>'; b.setAttribute('aria-label', 'Skip intro');
    b.style.cssText = 'position:absolute;left:50%;top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);transform:translateX(-50%);width:60px;height:60px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,255,255,.22);background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.22),rgba(255,255,255,.04) 55%),rgba(16,22,34,.55);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 6px 20px rgba(0,0,0,.35);color:#fff;padding:0;-webkit-tap-highlight-color:transparent'
    d.appendChild(v); d.appendChild(b); document.documentElement.appendChild(d); intro = d;
    var done = false, held = false, sharing = false, pill = null, pillShown = false;
    function end() { if (done) return; done = true; try { v.pause(); } catch (e) {} d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); if (intro === d) intro = null; }, 700); }
    b.onclick = function (e) { e.stopPropagation(); end(); };
    d.addEventListener('click', function () { try { v.muted = false; v.volume = 1; v.play(); } catch (e) {} });
    /* Dec 10 (user): a glass "add to Home Screen" hint pill appears under WELCOME ABOARD for a few seconds (browser only, not in the installed app); its share button opens the iOS share sheet.
       The film now holds its last frame for a few extra seconds so there is time to tap it (the SKIP button still ends it at once). */
    var standalone = false; try { standalone = !!navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); } catch (e) {}
    function showPill() {
      if (pillShown || standalone) return; pillShown = true;
      pill = document.createElement('div');
      pill.style.cssText = 'position:absolute;left:50%;top:62%;transform:translate(-50%,8px);width:max-content;max-width:88vw;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.2),rgba(255,255,255,.04) 55%),rgba(16,22,34,.55);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 6px 20px rgba(0,0,0,.35);color:#f1e6d0;font:600 13px/1.25 -apple-system,system-ui,sans-serif;letter-spacing:.2px;opacity:0;transition:opacity .6s ease,transform .6s ease;z-index:2'
      var t = document.createElement('span'); t.textContent = 'For a better experience, share this web app to your Home Screen'; t.style.cssText = 'flex:1 1 auto;text-align:left';
      var sb = document.createElement('button'); sb.setAttribute('aria-label', 'Share to Home Screen');
      sb.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18 10.5h-1"/></svg>';
      sb.style.cssText = 'flex:0 0 auto;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;padding:0;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.14);color:#fff;-webkit-tap-highlight-color:transparent';
      sb.onclick = function (e) {
        e.stopPropagation();
        if (navigator.share) { sharing = true; navigator.share({ title: 'SS Wayfarer', text: 'SS Wayfarer', url: new URL('.', location.href).href }).catch(function () {}).then(function () { sharing = false; if (held) setTimeout(end, 1500); }); }
        else { t.textContent = 'Tap your browser\u2019s Share button, then Add to Home Screen'; }
      };
      pill.appendChild(t); pill.appendChild(sb); pill.addEventListener('click', function (e) { e.stopPropagation(); });
      d.appendChild(pill); requestAnimationFrame(function () { requestAnimationFrame(function () { pill.style.opacity = '1'; pill.style.transform = 'translate(-50%,0)'; }); });
      setTimeout(function () { if (!sharing && pill) { pill.style.opacity = '0'; } }, 10500);
    }
    v.addEventListener('timeupdate', function () { if (v.currentTime >= 5.5) showPill(); });
    v.addEventListener('ended', function () { showPill(); held = true; setTimeout(function () { if (!sharing) end(); }, pillShown ? 4500 : 2200); });
    v.addEventListener('error', end);
    setTimeout(function () { if (!sharing) end(); else setTimeout(end, 20000); }, 22000);
    v.muted = false;
    var p = v.play();
    if (p && p.catch) p.catch(function () { v.muted = true; var q = v.play(); if (q && q.catch) q.catch(end); });
  }

  /* arrived from a teleport / door / Halcyon request on another page: cover immediately, before anything else paints */
  var rec = null; try { rec = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (typeof rec === 'number') rec = { t: rec };
  var opened = false; try { opened = !!sessionStorage.getItem('wf-opened'); sessionStorage.setItem('wf-opened', '1'); } catch (e) { opened = true; }
  var sameRef = false; try { sameRef = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
  var forced = false; try { forced = sessionStorage.getItem('wf-force-fresh') === '1'; sessionStorage.removeItem('wf-force-fresh'); } catch (e) {}
  var fresh = !opened || !sameRef || forced;                 // every app launch: new session, or no in-app referrer (Home Screen launch / typed URL); in-app navigation keeps a same-origin referrer
  window.WF_FIRSTOPEN = fresh;
  /* Nov 29 (user: the game should start in the Captain's Quarters): a fresh launch of the bare atrium page goes to quarters.html instead; the intro + loading screen play there */
  if (fresh && !forced && !location.search && !location.hash && /(^|\/)(index\.html)?$/.test(location.pathname) && !(function () { try { return sessionStorage.getItem('wf-goto'); } catch (e) { return null; } })()) {
    try { sessionStorage.setItem('wf-force-fresh', '1'); } catch (e) {} location.replace('quarters.html'); return;
  }
  var viaTravel = !!(rec && rec.t && Date.now() - rec.t < 60000);
  if (viaTravel || fresh) {                      // travel arrival, or the app/tab was just opened (first page of the session)
    var hadGoto = false; try { hadGoto = !!sessionStorage.getItem('wf-goto'); } catch (e) {}
    show(2000, true, viaTravel ? rec.l : 'LOADING THE SS WAYFARER...');
    if (!viaTravel) playIntro();
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    document.addEventListener('DOMContentLoaded', function () {
      if (hadGoto || document.getElementById('wf-fade')) return;       /* life.js arrive() / atrium ready() call ready() themselves */
      var done = false, go = function () { if (done) return; done = true; setTimeout(ready, 1800); };
      var sc = document.querySelector('a-scene');
      if (sc && !sc.hasLoaded) sc.addEventListener('loaded', go); else go();
      setTimeout(go, 12000);
    });
  }
})();


/* SERVICE WORKER + BACKGROUND ROOM WARM-UP (Dec 9). Caches the big models/images on the phone (sw.js) and, after the page has settled, quietly pulls the
   assets of the other rooms one at a time (only when the connection is not save-data / 2g-3g). Never blocks the page. */
(function () {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  /* ?resetcache=1 on any page: unregister the service worker and wipe its caches (stale-asset recovery), then load this visit uncached; the next visit re-registers fresh. */
  if (/[?&]resetcache(=|&|$)/.test(location.search)) { try { navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }); if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }); } catch (e) {} return; }
  var reg = navigator.serviceWorker.register('sw.js').catch(function () {});
  window.addEventListener('load', function () {
    setTimeout(function () {
      var cn = navigator.connection || {}; if (cn.saveData || /(^|-)(2g|3g)$/.test(cn.effectiveType || '')) return;
      var D = window.WAYFARER && WAYFARER.door; if (!D || !D.PORTALS) return;
      var here = (location.pathname.split('/').pop() || 'index.html'), pages = [], seen = {};
      Object.keys(D.PORTALS).forEach(function (k) { var p = D.PORTALS[k].page; if (p && p !== here && !seen[p]) { seen[p] = 1; pages.push(p); } });
      navigator.serviceWorker.ready.then(function (r) { var i = 0; (function next() { if (i >= pages.length || !r.active) return; r.active.postMessage({ type: 'warm', page: pages[i++] }); setTimeout(next, 6000); }()); });
    }, 20000);
  });
}());
