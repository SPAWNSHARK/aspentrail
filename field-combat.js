/* FIELD WEAPONS + ON-FOOT COMBAT (every A-Frame room page; planet-only parts guarded by WF_PLANET). Uses the Armory V1 runtime (room 'field') for the weapon models/animations on the avatar,
   adds: an always-on FIRE button (emoji = the equipped gun) above the right stick, energy-cell ammo (cargo item 'cell'), hostile scrap-sentries beyond the outpost safe zone,
   player health with red screen edges, and a pass-out that wakes you in the Medbay (never death). */
(function () {
  var THREE = AFRAME.THREE, C = window.WF_COMBAT = { hp: 100, max: 100, kills: 0 }, BASE = 'assets/armory/';
  var L = function () { return window.WF_LIFE; }, ar = null, hostiles = [], bolts = [], pbolts = [], fx = [], root = null, bar, hud, fireB, edge, lastHit = -99, lastFire = 0, nextSpawn = 8, passed = false, T0 = performance.now();
  var SAFE = 36, PHONE = /iPhone|iPad|Android/.test(navigator.userAgent);
  // weapon stats: dmg per hit, cooldown (s), range (m), cell cost
  var W = { sidearm: { n: 'Pulse sidearm', d: 1, cd: 0.38, r: 45, c: 1, clip: 12, col: 0x66ffe0 }, rifle: { n: 'Plasma carbine', d: 2, cd: 0.22, r: 80, c: 1, clip: 30, col: 0x9a7bff },
    baton: { n: 'Shock baton', d: 3, cd: 0.55, r: 2.8, c: 0, col: 0xfff08a }, shield: { n: 'Wrist shield', d: 0, cd: 0.4, r: 0, c: 0, col: 0x7fd0ff } };
  var shieldUp = 0, aim = false, baseFov = 0, holsterB, reticle;

  function cells() { return L() ? L().count('cell') : 0; }
  function toast(t) { L() && L().toast && L().toast(t); }
  function cam() { return (window.WF_PLANET && WF_PLANET.S.cam) || document.querySelector('[camera]'); }
  var SV = function (d) { return '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var EMO = { sidearm: SV('<path d="M3 8h14l3 2.2V13h-7l-1.2 6H8.8l1-6H7.2L5.6 15H3z"/><path d="M15 8v2"/>'), rifle: SV('<path d="M2 11.5h13l2-2h5v3h-3.5l-2 2H13l-.8 3.5H9.4l.8-3.5H8l-1.6 2.5H2z"/><path d="M10 9.5h4"/>'), baton: SV('<path d="M5 19 17 7"/><path d="M15 5l4 4"/><path d="M13 2l-2.5 4h3.5L11.5 10"/>'), shield: SV('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 8v7M9 11h6"/>') };
  C.targets = [];   // {pos: Vector3, r, hit(dmg)} — other pages register things to shoot (Armory holo targets)
  function pos(o) { var v = new THREE.Vector3(); o.object3D.getWorldPosition(v); return v; }
  function scene() { return document.querySelector('a-scene'); }

  // ───────── HUD ─────────
  function css(el, s) { el.style.cssText = s; return el; }
  var GLASS = 'background:radial-gradient(120% 90% at 30% 15%,rgba(255,255,255,.2),rgba(255,255,255,.04) 55%),rgba(16,22,34,.55);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 6px 20px rgba(0,0,0,.35);color:#fff;-webkit-tap-highlight-color:transparent;';
  var ICON_FIRE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>';
  function stop(e) { e.stopPropagation(); }
  function mkHud() {
    edge = css(document.createElement('div'), 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 48%,rgba(210,10,10,.72) 100%)');
    hud = css(document.createElement('div'), 'position:fixed;left:0;top:0;z-index:31;display:none;flex-direction:column;gap:3px;align-items:center;width:104px;padding:8px 8px 7px;border-radius:20px;box-sizing:border-box;' + GLASS + ';font:600 10px -apple-system,system-ui,sans-serif;letter-spacing:.18em;text-align:center;color:#fff;pointer-events:none;text-shadow:0 1px 6px rgba(0,0,0,.85);');
    hud.innerHTML = '<span id="wfc-wp" style="opacity:.75;font-size:9px"></span><span style="display:flex;align-items:baseline;gap:6px;line-height:1"><b id="wfc-am" style="font-size:28px;font-weight:300;letter-spacing:0;font-variant-numeric:tabular-nums"></b><i style="font-style:normal;opacity:.45;font-size:16px;font-weight:200">/</i><span id="wfc-rs" style="font-size:13px;font-weight:300;opacity:.7;font-variant-numeric:tabular-nums"></span></span><span id="wfc-pp" style="display:flex;gap:2px;height:7px;width:100%;justify-content:center"></span><span id="wfc-al" style="font-size:9px;letter-spacing:.3em;color:#8fd4ea;min-height:11px"></span><span id="wfc-hp" style="display:block;width:70%;height:2px;border-radius:1px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:2px"><i style="display:block;height:100%;width:100%;background:#7fe39a"></i></span>';
    fireB = css(document.createElement('button'), 'position:fixed;right:calc(46px + env(safe-area-inset-right,0px));bottom:calc(172px + env(safe-area-inset-bottom,0px));z-index:31;width:74px;height:74px;border-radius:50%;display:none;place-items:center;padding:0;line-height:1;touch-action:none;' + GLASS);
    fireB.setAttribute('aria-label', 'Fire'); fireB.innerHTML = EMO.sidearm;
    var held = null;
    function stopHold() { if (held) { clearInterval(held); held = null; } fireB.style.transform = ''; }
    fireB.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); fireB.style.transform = 'scale(.92)'; fire(); stopHold(); var cd = (ar && W[ar.snapshot().active] ? W[ar.snapshot().active].cd : 0.4) * 1000; held = setInterval(fire, cd + 10); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { fireB.addEventListener(n, function (e) { e.stopPropagation(); stopHold(); }); });
    ['touchstart', 'touchend', 'click'].forEach(function (n) { fireB.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable && n !== 'click') e.preventDefault(); }, { passive: false }); });
    holsterB = css(document.createElement('button'), 'position:fixed;left:calc(46px + env(safe-area-inset-left,0px));bottom:calc(172px + env(safe-area-inset-bottom,0px));z-index:31;width:58px;height:58px;border-radius:50%;display:none;place-items:center;padding:0;touch-action:none;' + GLASS);
    holsterB.setAttribute('aria-label', 'Holster'); holsterB.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/></svg>';
    ['pointerdown', 'touchstart'].forEach(function (n) { holsterB.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (n === 'pointerdown') setAim(false); }, { passive: false }); });
    holsterB.addEventListener('click', function (e) { e.stopPropagation(); });
    reticle = css(document.createElement('div'), 'position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;z-index:29;display:none;pointer-events:none;filter:drop-shadow(0 0 3px rgba(0,0,0,.7))');
    reticle.innerHTML = '<svg viewBox="0 0 46 46" width="46" height="46" fill="none" stroke="#bfe9f7" stroke-width="1.6" stroke-linecap="round"><path d="M23 3v10M23 33v10M3 23h10M33 23h10"/><circle cx="23" cy="23" r="1.4" fill="#bfe9f7"/></svg>';
    wheelB = css(document.createElement('button'), 'position:fixed;right:calc(58px + env(safe-area-inset-right,0px));bottom:calc(256px + env(safe-area-inset-bottom,0px));z-index:31;width:48px;height:48px;border-radius:50%;display:none;place-items:center;padding:0;touch-action:none;' + GLASS);
    wheelB.setAttribute('aria-label', 'Weapons'); wheelB.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/></svg>';
    ['pointerdown', 'touchstart', 'click'].forEach(function (n) { wheelB.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (n === 'pointerdown') openWheel(); }, { passive: false }); });

    /* CONTROLS v3 (Dec 2, user: nothing off-screen; easier): the middle between the sticks = wide FIRE bar over a weapon SLIDER; right stick wears a segmented ORANGE AMMO ring (small badge = rounds in the clip); the left stick's green segmented HP ring lives in health.js. Old round FIRE / holster buttons + the ammo card are hidden data stubs. */
    (function () {
      ['width:0', 'height:0', 'overflow:hidden', 'opacity:0', 'pointer-events:none', 'padding:0', 'border:0'].forEach(function (x) { var k = x.split(':'); fireB.style[k[0]] = k[1]; holsterB.style[k[0]] = k[1]; });
      hud.style.left = '-9999px'; hud.style.top = '0'; hud.style.visibility = 'hidden'; hud.style.pointerEvents = 'none';
      var NS = 'http://www.w3.org/2000/svg', IDS = ['sidearm', 'rifle', 'baton', 'shield'], held = null, drag = false, cur = 0, thumbX = null;
      var pan = css(document.createElement('div'), 'position:fixed;left:0;top:0;width:86px;z-index:31;display:none;flex-direction:column;gap:6px;pointer-events:none;touch-action:none');
      var fb = css(document.createElement('button'), 'pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:100%;height:50px;border-radius:18px;padding:0;touch-action:none;font:700 12px -apple-system,system-ui,sans-serif;letter-spacing:.2em;' + GLASS);
      fb.innerHTML = '<span style="display:flex;align-items:center;gap:6px;line-height:0"><span class="fi" style="display:block;transform:scale(.62);margin:-4px"></span><b style="font-weight:700">FIRE</b></span><i class="fn" style="font-style:normal;font-size:7px;letter-spacing:.12em;opacity:.7;max-width:96%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis"></i>';
      var sl = css(document.createElement('div'), 'pointer-events:auto;position:relative;height:40px;border-radius:16px;touch-action:none;overflow:hidden;' + GLASS);
      var th = css(document.createElement('div'), 'position:absolute;top:3px;bottom:3px;border-radius:13px;background:rgba(60,150,200,.5);border:1.5px solid rgba(127,214,255,.95);box-shadow:0 0 12px rgba(127,214,255,.5);pointer-events:none;transition:left .12s');
      sl.appendChild(th);
      var slots = IDS.map(function (id) { var e = css(document.createElement('div'), 'position:absolute;top:0;bottom:0;display:grid;place-items:center;line-height:0;pointer-events:none'); e.innerHTML = '<span style="display:block;transform:scale(.5)">' + EMO[id] + '</span>'; sl.appendChild(e); return e; });
      pan.appendChild(fb); pan.appendChild(sl);
      function stopEv(n, t) { t.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable && n !== 'click') e.preventDefault(); }, { passive: false }); }
      ['touchstart', 'touchend', 'click'].forEach(function (n) { stopEv(n, fb); stopEv(n, sl); });
      // FIRE (hold = auto-fire)
      function stopHold() { if (held) { clearInterval(held); held = null; } fb.style.transform = ''; }
      fb.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); try { fb.setPointerCapture(e.pointerId); } catch (x) {} fb.style.transform = 'scale(.96)'; fire(); stopHold(); fb.style.transform = 'scale(.96)'; var a = ar ? ar.snapshot().active : null; held = setInterval(fire, (a && W[a] ? W[a].cd : 0.4) * 1000 + 10); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { fb.addEventListener(n, function (e) { e.stopPropagation(); stopHold(); }); });
      // WEAPON SLIDER (drag or tap; tap the lit one = aim on/off)
      function pos(e) { var r = sl.getBoundingClientRect(); return Math.max(0, Math.min(r.width, e.clientX - r.left)) / r.width; }
      function near(f) { return Math.max(0, Math.min(IDS.length - 1, Math.floor(f * IDS.length))); }
      var moved = false;
      sl.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); drag = true; moved = false; try { sl.setPointerCapture(e.pointerId); } catch (x) {} thumbX = pos(e); cur = near(thumbX); layout(); });
      sl.addEventListener('pointermove', function (e) { if (!drag) return; e.stopPropagation(); moved = true; thumbX = pos(e); cur = near(thumbX); layout(); });
      function end(e) { if (!drag) return; drag = false; e.stopPropagation(); thumbX = null; var act = ar ? ar.snapshot().active : null; if (act !== IDS[cur]) C.equip(IDS[cur]); else if (!moved && e.type === 'pointerup') setAim(!aim); layout(); }
      sl.addEventListener('pointerup', end); sl.addEventListener('pointercancel', end);
      function layout() {
        var w = sl.clientWidth || pan.clientWidth || 86, cw = w / IDS.length, act = ar ? ar.snapshot().active : null, k = act ? IDS.indexOf(act) : -1; if (!drag && k >= 0) cur = k;
        th.style.width = (cw - 4) + 'px'; th.style.left = ((drag && thumbX != null ? Math.max(0, Math.min(w - cw, thumbX * w - cw / 2)) : cur * cw) + 2) + 'px'; th.style.transition = drag ? 'none' : 'left .12s';
        slots.forEach(function (e, i) { e.style.left = (i * cw) + 'px'; e.style.width = cw + 'px'; e.style.opacity = i === cur ? 1 : .6; });
        var a = act || IDS[cur]; fb.querySelector('.fi').innerHTML = EMO[a]; fb.querySelector('.fn').textContent = (W[a] ? W[a].n : a).toUpperCase();
      }
      // AMMO RING round the right stick (orange segments) + clip badge
      var ring = document.createElementNS(NS, 'svg'); ring.style.cssText = 'position:fixed;left:0;top:0;z-index:16;pointer-events:none;display:none;overflow:visible';
      var badge = css(document.createElement('div'), 'position:fixed;left:0;top:0;z-index:32;display:none;min-width:26px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;place-items:center;pointer-events:none;font:700 11px -apple-system,system-ui,sans-serif;letter-spacing:.04em;color:#ffd9a8;transform:translate(-50%,-50%);' + GLASS + 'border-color:rgba(255,166,61,.8)');
      var segs = [], NSEG = 24, lastRad = 0;
      function mkRing(rad) { var sz = Math.ceil(rad * 2 + 14); ring.setAttribute('width', sz); ring.setAttribute('height', sz); ring.setAttribute('viewBox', -sz / 2 + ' ' + -sz / 2 + ' ' + sz + ' ' + sz); ring.style.marginLeft = ring.style.marginTop = (-sz / 2) + 'px'; ring.innerHTML = ''; segs = [];
        for (var i = 0; i < NSEG; i++) { var a0 = (-90 + i * 360 / NSEG + 2.2) * Math.PI / 180, a1 = (-90 + (i + 1) * 360 / NSEG - 2.2) * Math.PI / 180, d = document.createElementNS(NS, 'path'); d.setAttribute('d', 'M' + Math.cos(a0) * rad + ' ' + Math.sin(a0) * rad + 'A' + rad + ' ' + rad + ' 0 0 1 ' + Math.cos(a1) * rad + ' ' + Math.sin(a1) * rad); d.setAttribute('fill', 'none'); d.setAttribute('stroke-width', 6); ring.appendChild(d); segs.push(d); } lastRad = rad; }
      document.body.appendChild(pan); document.body.appendChild(ring); document.body.appendChild(badge);
      function place() {
        var L = document.getElementById('wf-joy'), R = document.getElementById('wf-stick'), lr = L && L.getBoundingClientRect(), rr = R && R.getBoundingClientRect(), W_ = innerWidth, H_ = innerHeight;
        if (!(lr && lr.width > 20)) lr = { left: 18, right: 136, bottom: H_ - 18, width: 118 };
        if (!(rr && rr.width > 20)) rr = { left: W_ - 136, right: W_ - 18, top: H_ - 136, bottom: H_ - 18, width: 118 };
        var m = 13, gap = (rr.left - m) - (lr.right + m) - 8, w = Math.max(80, Math.min(170, gap)), cxm = (lr.right + rr.left) / 2;
        pan.style.width = w + 'px'; pan.style.left = Math.round(Math.max(4, Math.min(W_ - w - 4, cxm - w / 2))) + 'px'; pan.style.top = Math.round(Math.min(rr.bottom, H_ - 4) - (pan.offsetHeight || 96)) + 'px';
        var rad = Math.round(rr.width / 2 + 9), cx = rr.left + rr.width / 2, cy = (rr.top != null ? rr.top : rr.bottom - rr.width) + rr.width / 2; if (rad !== lastRad) mkRing(rad);
        ring.style.left = cx + 'px'; ring.style.top = cy + 'px';
        var ba = 225 * Math.PI / 180; badge.style.left = (cx + Math.cos(ba) * rad) + 'px'; badge.style.top = (cy + Math.sin(ba) * rad) + 'px';
      }
      function paint() {
        var act = ar ? ar.snapshot().active : null, w = act ? W[act] : null, cl = w && w.clip ? clipOf(act) : null, res = cells(), tot = (cl || 0) + res, frac = Math.max(0, Math.min(1, tot / Math.max(90, tot))), lit = Math.ceil(frac * NSEG - 1e-6);
        segs.forEach(function (d, i) { d.setAttribute('stroke', i < lit ? (cl === 0 ? '#ff6b3d' : '#ffa63d') : 'rgba(255,255,255,.16)'); });
        badge.textContent = w && w.clip ? String(cl) : '∞';
      }
      setInterval(function () { var act = ar ? ar.snapshot().active : null; pan.style.display = act ? 'flex' : 'none'; ring.style.display = badge.style.display = act ? (badge.style.display === 'none' || !badge.style.display ? 'grid' : badge.style.display) : 'none'; if (act) { place(); layout(); paint(); } }, 200);
    })();
    document.body.appendChild(wheelB);
    document.body.appendChild(edge); document.body.appendChild(hud); document.body.appendChild(fireB); document.body.appendChild(holsterB); document.body.appendChild(reticle);
  }
  var wheelB, wheelEl;
  function closeWheel() { if (wheelEl) { wheelEl.remove(); wheelEl = null; } }
  function openWheel() {
    if (wheelEl) { closeWheel(); return; }
    var ids = ['sidearm', 'rifle', 'baton', 'shield'], cur = ar ? ar.snapshot().active : null;
    wheelEl = css(document.createElement('div'), 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(4,8,14,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);touch-action:none');
    var box = css(document.createElement('div'), 'position:relative;width:260px;height:260px;border-radius:50%;border:1px solid rgba(160,220,255,.35);background:radial-gradient(circle,rgba(20,34,48,.8),rgba(10,18,28,.6));box-shadow:0 0 40px rgba(80,170,230,.25)');
    var mid = css(document.createElement('div'), 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#cfeaff;font:600 11px/1.3 -apple-system,system-ui,sans-serif;letter-spacing:.14em;text-align:center'); mid.textContent = 'WEAPONS'; box.appendChild(mid);
    ids.forEach(function (id, i) {
      var ang = -Math.PI / 2 + i * Math.PI / 2, b = document.createElement('button'), w = W[id];
      css(b, 'position:absolute;width:76px;height:76px;margin:-38px 0 0 -38px;left:' + (130 + Math.cos(ang) * 92) + 'px;top:' + (130 + Math.sin(ang) * 92) + 'px;border-radius:50%;display:grid;place-items:center;align-content:center;gap:2px;padding:0;color:#fff;font:600 9px -apple-system,system-ui,sans-serif;letter-spacing:.08em;' + GLASS + (id === cur ? ';box-shadow:0 0 0 2px #7fd6ff,0 0 18px rgba(127,214,255,.6)' : ''));
      b.innerHTML = '<span style="display:block;line-height:0">' + EMO[id] + '</span><span>' + (w ? w.n.toUpperCase() : id.toUpperCase()) + '</span>';
      ['pointerdown', 'touchstart'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (n === 'pointerdown') { C.equip(id); closeWheel(); } }, { passive: false }); });
      box.appendChild(b);
    });
    wheelEl.appendChild(box);
    ['pointerdown', 'touchstart'].forEach(function (n) { wheelEl.addEventListener(n, function (e) { if (e.target === wheelEl) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); closeWheel(); } }, { passive: false }); });
    document.body.appendChild(wheelEl);
  }
  function refresh() {
    if (!hud) return; var s = ar ? ar.snapshot() : { active: null, selected: 'sidearm' }, a = s.active;
    if (!a && aim) aim = false; fireB.style.display = a ? 'grid' : 'none'; if (wheelB) wheelB.style.display = 'none'; hud.style.display = a ? 'flex' : 'none'; holsterB.style.display = a && aim ? 'grid' : 'none'; reticle.style.display = a && aim ? 'block' : 'none'; if (!a) return; var w = W[a]; fireB.innerHTML = EMO[a];
    hud.querySelector('#wfc-wp').textContent = w.n.toUpperCase();
    var am = hud.querySelector('#wfc-am'), rs = hud.querySelector('#wfc-rs'), pp = hud.querySelector('#wfc-pp');
    if (w.clip) { var cl = clipOf(a); am.textContent = cl; rs.textContent = cells(); var h = ''; for (var i = 0; i < w.clip; i++) h += '<u style="flex:1;max-width:8px;background:' + (i < cl ? '#e8f6ff' : 'rgba(255,255,255,.18)') + ';text-decoration:none;display:block"></u>'; pp.innerHTML = h; }
    else { am.textContent = '\u221E'; rs.textContent = ''; pp.innerHTML = ''; }
    hud.querySelector('#wfc-al').textContent = reloading ? 'RELOADING' : (w.clip && !clipOf(a) && !cells() ? 'NO AMMO' : (a === 'shield' ? 'BLOCK' : ''));
    var f = hud.querySelector('#wfc-hp i'); f.style.width = Math.max(0, C.hp) + '%'; f.style.background = C.hp > 50 ? '#7fe39a' : C.hp > 25 ? '#ffc86b' : '#ff6b6b';
  }
  var clip = {}, reloading = false; try { clip = JSON.parse(localStorage.getItem('wf-clip') || '{}') || {}; } catch (e) {}
  function clipOf(id) { return clip[id] || 0; }
  function saveClip() { try { localStorage.setItem('wf-clip', JSON.stringify(clip)); } catch (e) {} }
  function reload(id) { var w = W[id]; if (!w || !w.clip || reloading || clipOf(id) >= w.clip) return; if (cells() <= 0) { refresh(); return; } reloading = true; refresh(); if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster('reload', 0, 0.8);
    setTimeout(function () { var n = Math.min(w.clip - clipOf(id), cells()); if (n > 0) { L().take('cell', n); clip[id] = clipOf(id) + n; saveClip(); } reloading = false; refresh(); }, 1150); }
  var ammoEl;
  function closeAmmo() { if (ammoEl) { ammoEl.remove(); ammoEl = null; } }
  function openAmmo() { closeAmmo(); if (!L()) return;
    ammoEl = document.createElement('div'); ammoEl.className = 'wf-ctl'; ammoEl.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(2,6,12,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;font-family:-apple-system,system-ui,sans-serif;color:#fff';
    var card = document.createElement('div'); card.style.cssText = 'width:min(92vw,420px);margin-bottom:calc(18px + env(safe-area-inset-bottom,0px));padding:16px;border-radius:28px;background:linear-gradient(160deg,rgba(26,40,58,.9),rgba(10,18,30,.9));border:1px solid rgba(160,220,255,.28);box-shadow:0 14px 40px rgba(0,0,0,.55)';
    function draw() { var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px"><b style="letter-spacing:.2em;font-size:12px">AMMUNITION</b><span style="font-size:12px;color:#8fd2f2">RESERVE <b style="color:#fff;font-size:18px">' + cells() + '</b> CELLS</span></div>';
      ['sidearm', 'rifle'].forEach(function (id) { var w = W[id], c = clipOf(id), pct = Math.round(c / w.clip * 100);
        h += '<div style="padding:10px 12px;margin-bottom:8px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(160,220,255,.16)"><div style="display:flex;justify-content:space-between;font-size:13px"><span>' + w.n + '</span><b>' + c + ' / ' + w.clip + '</b></div><div style="height:6px;border-radius:3px;background:rgba(255,255,255,.14);margin:8px 0"><div style="height:100%;width:' + pct + '%;border-radius:3px;background:linear-gradient(90deg,#4fc3f7,#e8f6ff);box-shadow:0 0 8px #4fc3f7"></div></div><button data-r="' + id + '" style="width:100%;padding:9px;border-radius:14px;border:1px solid rgba(160,220,255,.3);background:rgba(120,200,255,.14);color:#fff;font:600 12px -apple-system,system-ui,sans-serif;letter-spacing:.14em">RELOAD</button></div>'; });
      h += '<div style="font-size:11px;color:#8fd2f2;margin:6px 2px 12px;line-height:1.4">Free refills at the ammo dispensers beside ship doors (to 90 cells). Planet traders sell cells in the field.</div><button data-x="1" style="width:100%;padding:12px;border-radius:16px;border:1px solid rgba(160,220,255,.3);background:rgba(255,255,255,.08);color:#fff;font:600 12px -apple-system,system-ui,sans-serif;letter-spacing:.16em">CLOSE</button>'; card.innerHTML = h; }
    draw(); ammoEl.appendChild(card); document.body.appendChild(ammoEl);
    ammoEl.addEventListener('pointerdown', function (e) { var t = e.target.closest('button'); if (t && t.dataset.r) { reload(t.dataset.r); setTimeout(draw, 1300); e.stopPropagation(); } else if ((t && t.dataset.x) || e.target === ammoEl) closeAmmo(); }); }
  C.ammo = function () { openAmmo(); };
  C.wheel = function () { openWheel(); };
  C.equip = function (id) { if (!ar || !W[id]) { toast('Weapon systems starting\u2026'); return false; } ar.select(id); if (!ar.draw()) return false; try { localStorage.setItem('wf-armed', '1'); } catch (e) {} reload(id); setAim(true); refresh(); toast('Equipped: ' + W[id].n); return true; };

  // ───────── hostiles ─────────
  function mkSentry(p) {
    var g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.7, roughness: 0.4 }));
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); eye.position.z = 0.34; eye.name = 'eye';
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: 0x66332a, emissive: 0xff2a1a, emissiveIntensity: 0.9 })); ring.rotation.x = Math.PI / 2;
    [-1, 1].forEach(function (sx) { var f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a2a26, metalness: 0.6, roughness: 0.5 })); f.position.set(sx * 0.5, 0, -0.1); g.add(f); });
    g.add(body, eye, ring); g.position.copy(p); g.userData.noCollide = true; g.userData.v8Skip = true; root.add(g);
    return { g: g, hp: 3, t: Math.random() * 6, shoot: 1.5 + Math.random() * 2, strafe: Math.random() < 0.5 ? 1 : -1, flash: 0 };
  }
  function groundY(x, z) { return window.WF_PLANET ? WF_PLANET.hAt(x, z) : 0; }
  function spawn(pp) {
    var a = Math.random() * 6.283, d = 38 + Math.random() * 22, x = pp.x + Math.cos(a) * d, z = pp.z + Math.sin(a) * d, P = WF_PLANET.PAD || { x: 0, z: -22 };
    if (Math.hypot(x - P.x, z - P.z) < SAFE + 6 || Math.hypot(x, z) > 112) return;
    hostiles.push(mkSentry(new THREE.Vector3(x, groundY(x, z) + 2.4, z)));
  }
  function burst(p, col, n) { for (var i = 0; i < (n || 8); i++) { var s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: col, transparent: true })); s.position.copy(p); root.add(s); fx.push({ m: s, v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), t: 0.5 }); } }
  function beam(a, b, col) { var g = new THREE.BufferGeometry().setFromPoints([a, b]), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true })); root.add(l); fx.push({ m: l, v: null, t: 0.14 }); }
  function hurt(n) {
    if (passed) return; if (shieldUp > 0) n *= 0.2; lastHit = performance.now() / 1000;
    if (window.WF_HEALTH) { WF_HEALTH.hurt(n, 'field'); C.hp = WF_HEALTH.hp; refresh(); if (C.hp <= 0) passed = true; return; }
    C.hp -= n; edge.style.opacity = Math.min(1, 0.55 + (100 - C.hp) / 120);
    setTimeout(function () { edge.style.opacity = C.hp < 35 ? 0.35 : 0; }, 260); if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); refresh(); if (C.hp <= 0) passOut();
  }
  function passOut() {
    passed = true; if (ar) ar.holster(); window.WAYFARER.frozen = true; var d = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2147483000;background:#000;opacity:0;transition:opacity 1.6s;display:grid;place-items:center;color:#ddd;font:600 14px -apple-system,system-ui,sans-serif;letter-spacing:.2em');
    d.textContent = 'SYSTEMS FAILING…'; document.body.appendChild(d); requestAnimationFrame(function () { d.style.opacity = 1; });
    try { sessionStorage.setItem('wf-passout', '1'); } catch (e) {} L() && L().event('passout');
    setTimeout(function () { if (window.WF_LOADSCREEN && WF_LOADSCREEN.leave) WF_LOADSCREEN.leave('medbay.html', true); location.href = 'medbay.html'; }, 2300);
  }

  // ───────── firing ─────────
  function eyeRay() { var c = cam(), o = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(); var cm = scene().camera; cm.getWorldPosition(o); cm.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); return { o: o, d: d, q: q }; }
  function shotFX(from, end, col, big) {   // visible travelling bolt + muzzle flash
    var len = from.distanceTo(end), dir = end.clone().sub(from).normalize();
    var m = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.07 : 0.045, big ? 0.07 : 0.045, 2.2, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
    var core = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.add(core);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.position.copy(from); m.userData.noCollide = true; root.add(m);
    pbolts.push({ m: m, v: dir.clone().multiplyScalar(75), t: Math.min(1.1, len / 75) });
    var fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })); fl.position.copy(from).addScaledVector(dir, 0.3); root.add(fl); fx.push({ m: fl, v: null, t: 0.1 });
  }
  var READY = { sidearm: 'SidearmReady', rifle: 'RifleReady', baton: 'BatonReady', shield: 'ShieldHold' }, raised = false;
  function raise(id) { if (!ar || !ar.visuals) return; if (!raised) { ar.visuals.lock = true; ar.visuals.play(READY[id]); raised = true; } }
  function lower() { if (!raised) return; raised = false; try { ar.visuals.lock = false; ar.visuals.play('Idle'); } catch (e) {} }   // gun only comes up while shooting; carried at the hip otherwise
  function setAim(on) { if (!ar) return; var a = ar.snapshot().active; if (on && !a) return; aim = !!on; if (aim) raise(a); else lower(); refresh(); }
  C.setAim = setAim;
  function fire() {
    if (!ar || passed || window.WAYFARER.frozen) return; var s = ar.snapshot(); if (!s.active) return; var w = W[s.active], now = performance.now() / 1000;
    if (s.active === 'shield') { shieldUp = 3.5; if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster('shield', 0, 0.8); ar.pulse(); toast('Shield up'); return; }
    if (now - lastFire < w.cd * 0.9) return; if (reloading) return;
    if (w.clip) { if (!clipOf(s.active)) { if (cells() <= 0) toast('Out of energy cells \u2014 buy more from a trader'); else reload(s.active); return; } clip[s.active]--; saveClip(); if (!clip[s.active]) setTimeout(function () { reload(s.active); }, 250); }
    lastFire = now; if (!aim) setAim(true); if (s.active === 'baton') { try { ar.pulse(); } catch (e) {} } else raise(s.active); if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster(s.active, 0, 0.9);
    var r = eyeRay(), best = null, bd = 1e9, bp = null, cone = s.active === 'baton' ? 0.6 : 0.14;   // aim assist cone ~8 deg
    function cand(pos, h) { var to = pos.clone().sub(r.o), dist = to.length(); if (dist > w.r) return; var ang = Math.acos(Math.max(-1, Math.min(1, to.normalize().dot(r.d)))); if (ang < cone && dist < bd) { bd = dist; best = h; bp = pos.clone(); } }
    hostiles.forEach(function (h) { cand(h.g.position, h); });
    C.targets.forEach(function (t) { cand(t.pos, t); });
    var end = best ? bp : r.o.clone().add(r.d.clone().multiplyScalar(Math.min(w.r, 60)));
    if (s.active !== 'baton') { var from = r.o.clone().add(r.d.clone().multiplyScalar(0.9)).add(new THREE.Vector3(0.22, -0.26, 0).applyQuaternion(r.q)); shotFX(from, end, w.col, s.active === 'rifle'); }
    else burst(end, w.col, 6);
    if (best) { burst(end, w.col, 6); if (window.WF_SOUND && WF_SOUND.blaster) setTimeout(function () { WF_SOUND.blaster('hit', 0, 0.7); }, 60); if (best.g) { best.hp -= w.d; best.flash = 1; if (best.hp <= 0) kill(best); } else if (best.hit) best.hit(w.d); }
    refresh();
  }
  function kill(h) {
    root.remove(h.g); hostiles.splice(hostiles.indexOf(h), 1); burst(h.g.position, 0xff8a40, 14); C.kills++;
    if (L()) { L().add(25, 'sentry bounty'); L().event('groundkill'); if (Math.random() < 0.3) { L().give('cell', 3); toast('Sentry destroyed · +25 cr · +3 cells'); } else toast('Sentry destroyed · +25 cr'); }
    refresh();
  }

  // ───────── per-frame ─────────
  function tick(dt, t) {
    var c = cam(); if (!c || !root) return; var PL = window.WF_PLANET, pp = pos(c), P = (PL && PL.PAD) || { x: 0, z: -22 }, now = t / 1000;
    if (shieldUp > 0) shieldUp -= dt;
    if (window.WF_HEALTH && !passed) { if (Math.abs(C.hp - WF_HEALTH.hp) > 0.5) { C.hp = WF_HEALTH.hp; refresh(); } } else if (!passed && C.hp < C.max && now - lastHit > 6) { C.hp = Math.min(C.max, C.hp + 3 * dt); if (Math.random() < 0.05) refresh(); }
    if (ar) ar.update();
    if (raised && !aim && now - lastFire > 1.3) lower();
    var cm = scene().camera; if (cm) { if (!baseFov) baseFov = cm.fov; var tf = (aim && ar && /sidearm|rifle/.test(ar.snapshot().active || '')) ? baseFov * 0.62 : baseFov; if (Math.abs(cm.fov - tf) > 0.05) { cm.fov += (tf - cm.fov) * Math.min(1, dt * 9); cm.updateProjectionMatrix(); } }
    var frozen = window.WAYFARER.frozen || (PL && PL.S.cut);
    if (PL && !frozen && !passed) { nextSpawn -= dt; if (nextSpawn <= 0) { nextSpawn = 14 + Math.random() * 16; if (hostiles.length < (PHONE ? 2 : 3) && Math.hypot(pp.x - P.x, pp.z - P.z) > SAFE - 6) spawn(pp); } }
    hostiles.forEach(function (h) {
      h.t += dt; var g = h.g, to = pp.clone().sub(g.position); to.y = 0; var d = to.length(); to.normalize(); var inSafe = Math.hypot(g.position.x - P.x, g.position.z - P.z) < SAFE;
      if (!frozen && !passed) {
        var want = d > 16 ? 1 : d < 9 ? -0.7 : 0, side = new THREE.Vector3(-to.z, 0, to.x).multiplyScalar(h.strafe * 0.8), sp = 3.4;
        var mv = to.clone().multiplyScalar(want).add(side).multiplyScalar(sp * dt); var nx = g.position.x + mv.x, nz = g.position.z + mv.z;
        if (Math.hypot(nx - P.x, nz - P.z) >= SAFE && Math.hypot(nx, nz) < 118) { g.position.x = nx; g.position.z = nz; } else if (inSafe) { var out = new THREE.Vector3(g.position.x - P.x, 0, g.position.z - P.z).normalize().multiplyScalar(5 * dt); g.position.x += out.x; g.position.z += out.z; } else h.strafe *= -1;
        h.shoot -= dt; if (h.shoot <= 0 && d < 34 && !inSafe) { h.shoot = 2 + Math.random() * 1.6; var from = g.position.clone(), dir = pp.clone().add(new THREE.Vector3(0, -0.3, 0)).sub(from).normalize();
          var b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); b.position.copy(from); root.add(b); bolts.push({ m: b, v: dir.multiplyScalar(17), t: 3.2 }); }
      }
      g.position.y += (groundY(g.position.x, g.position.z) + 2.4 + Math.sin(h.t * 2) * 0.25 - g.position.y) * Math.min(1, dt * 4);
      g.lookAt(pp.x, pp.y - 0.4, pp.z); g.children[0].material.emissive = g.children[0].material.emissive || new THREE.Color(0); g.children[0].material.emissive.setRGB(h.flash * 0.9, h.flash * 0.9, h.flash * 0.9); h.flash = Math.max(0, h.flash - dt * 4);
      g.children.forEach(function (m) { if (m.name === 'eye') m.scale.setScalar(1 + 0.25 * Math.sin(h.t * 8)); });
    });
    for (var k = pbolts.length - 1; k >= 0; k--) { var pb = pbolts[k]; pb.m.position.addScaledVector(pb.v, dt); pb.t -= dt; if (pb.t <= 0) { root.remove(pb.m); pbolts.splice(k, 1); } }
    for (var i = bolts.length - 1; i >= 0; i--) { var b = bolts[i]; b.m.position.addScaledVector(b.v, dt); b.t -= dt;
      var dd = b.m.position.distanceTo(pp.clone().add(new THREE.Vector3(0, -0.35, 0)));
      if (dd < 0.7 && !passed) { hurt(12); root.remove(b.m); bolts.splice(i, 1); continue; }
      if (b.t <= 0 || b.m.position.y < groundY(b.m.position.x, b.m.position.z)) { root.remove(b.m); bolts.splice(i, 1); } }
    for (var j = fx.length - 1; j >= 0; j--) { var f = fx[j]; f.t -= dt; if (f.v) { f.m.position.addScaledVector(f.v, dt); f.v.y -= 6 * dt; } if (f.m.material) f.m.material.opacity = Math.max(0, f.t * 4); if (f.t <= 0) { root.remove(f.m); fx.splice(j, 1); } }
  }

  // ───────── boot ─────────
  function boot() {
    var V = window.WAYFARER && WAYFARER.avatar && WAYFARER.avatar.visuals && WAYFARER.avatar.visuals(), sc = scene();
    try { if (localStorage.getItem('wf-armed') === null) localStorage.setItem('wf-armed', '1'); } catch (e) {}   // first run: you start with the sidearm equipped (user Dec 2: no fire button / dial showed)
    if (!sc || !sc.object3D || !sc.camera || !document.querySelector('[camera]') || !V) return setTimeout(boot, 600);
    root = new THREE.Group(); root.name = 'FieldCombat'; sc.object3D.add(root); mkHud();
    try { if (!localStorage.getItem('wf-cells0')) { L() && L().give('cell', 30); localStorage.setItem('wf-cells0', '1'); } } catch (e) {}
    import('./' + BASE + 'armory-runtime.mjs?v=f4').then(function (M) {
      C.M = M; ar = new M.Armory({ THREE: THREE, loader: new THREE.GLTFLoader(), visuals: V, onChange: refresh, onPractice: function () {} });
      return ar.init().then(function () { ar.setRoom('field'); try { if (localStorage.getItem('wf-armed') === '1') { ar.draw(); var ac = ar.snapshot().active; if (ac && W[ac] && W[ac].clip && !clipOf(ac)) reload(ac); } } catch (e) {} refresh(); });
    }).catch(function (e) { console.warn('field combat: ' + (e && e.message || e)); });
    var last = performance.now(); (function loop() { requestAnimationFrame(loop); var n = performance.now(); try { tick(Math.min(0.1, (n - last) / 1000), n); } catch (e) {} last = n; })();
    addEventListener('keydown', function (e) { if (e.code === 'KeyF') fire(); });
    setInterval(refresh, 1500);
  }
  window.WF_ARMORY_PANEL = function () { if (ar && C.M) { C.M.openLoadout(ar); var p = document.getElementById('wf-armory-panel'); if (p) { p.style.zIndex = 9000; p.style.bottom = 'calc(20px + env(safe-area-inset-bottom,0px))'; } } else toast('Armory systems still starting\u2026'); };
  window.WF_ARMORY = window.WF_ARMORY || { open: window.WF_ARMORY_PANEL };
  boot();
})();
