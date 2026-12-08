/* FIELD WEAPONS + ON-FOOT COMBAT (every A-Frame room page; planet-only parts guarded by WF_PLANET). Uses the Armory V1 runtime (room 'field') for the weapon models/animations on the avatar,
   adds: an always-on FIRE button (emoji = the equipped gun) above the right stick, energy-cell ammo (cargo item 'cell'), hostile scrap-sentries beyond the outpost safe zone,
   player health with red screen edges, and a pass-out that wakes you in the Medbay (never death). */
(function () {
  var THREE = AFRAME.THREE, C = window.WF_COMBAT = { hp: 100, max: 100, kills: 0 }, BASE = 'assets/armory/';
  var L = function () { return window.WF_LIFE; }, ar = null, hostiles = [], bolts = [], pbolts = [], fx = [], root = null, bar, hud, fireB, edge, lastHit = -99, lastFire = 0, nextSpawn = 8, passed = false, T0 = performance.now();
  var SAFE = 36, PHONE = /iPhone|iPad|Android/.test(navigator.userAgent);
  // weapon stats: dmg per hit, cooldown (s), range (m), cell cost
  var W = { sidearm: { n: 'Pulse sidearm', d: 1, cd: 0.16, r: 45, c: 1, clip: 50, col: 0x66ffe0 }, rifle: { n: 'Plasma carbine', d: 2, cd: 0.1, r: 80, c: 1, clip: 120, col: 0x9a7bff },
    scatter: { n: 'Scatter blaster', d: 3, cd: 0.35, r: 18, c: 1, clip: 30, col: 0xffa040, cone: 0.24 }, marksman: { n: 'Marksman rifle', d: 5, cd: 0.4, r: 120, c: 1, clip: 30, col: 0xff4a6e, cone: 0.07 },
    launcher: { n: 'Arc launcher', d: 4, cd: 0.55, r: 60, c: 1, clip: 20, col: 0x4dff9a, splash: 3.5 },
    shield: { n: 'Wrist shield', d: 0, cd: 0.4, r: 0, c: 0, col: 0x7fd0ff } };
  var ORDER = ['sidearm', 'rifle', 'scatter', 'marksman', 'launcher'], shieldUp = 0, aim = false, stowed = false, baseFov = 0, holsterB, reticle, rl0 = 0, rlFrom = 0, rlTo = 0;
  C.precise = false;
  C.setPrecise = function (on) { on = !!on; if (C.precise === on) return; C.precise = on; window.WAYFARER.lookScale = on ? 0.35 : 1; };
  function blocked() { var B = document.body, ch = document.getElementById('cmd-hud'); return !!(window.WAYFARER && WAYFARER.frozen) || B.classList.contains('reading') || B.classList.contains('wf-cine') || !!(window.WF_PLANET && WF_PLANET.S && WF_PLANET.S.cut) || !!(ch && ch.getClientRects().length); }

  function cells() { return L() ? L().count('cell') : 0; }
  function toast(t) { L() && L().toast && L().toast(t); }
  function cam() { return (window.WF_PLANET && WF_PLANET.S.cam) || document.querySelector('[camera]'); }
  var SV = function (d) { return '<svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var FL = 'fill="rgba(255,255,255,.16)"', DT = 'stroke-width="1.5" opacity=".75"';
  var EMO = {
    sidearm: SV('<path ' + FL + ' d="M6 14h29l4 3.2V23H6z"/><path ' + DT + ' d="M10 16.5v4M13.5 16.5v4M17 16.5v4"/><path ' + FL + ' d="M21 16.5h9v3.5h-9z"/><path d="M8 11.5h3.5V14M34 11.5h3.2V14"/><path d="M39 17.2h3.5v4.3H39"/><path ' + FL + ' d="M7 23l3 17.5h10.5L18.5 23"/><path ' + DT + ' d="M11.2 29h6.8M12 33h6.8M12.8 37h6.8"/><path d="M20 24v5h9l3-5"/><path d="M24 24.5v3.4"/><path ' + DT + ' d="M10 40.5h10.5"/>'),
    rifle: SV('<path ' + FL + ' d="M2.5 20l8.5-2v10.5L2.5 27z"/><path ' + FL + ' d="M11 17h17v9.5H11z"/><path ' + FL + ' d="M28 18.5h12.5v7H28z"/><path ' + DT + ' d="M31 21h7M31 23.5h7"/><path d="M40.5 21.5h5.5M44.2 19.6v3.8"/><path d="M13 14.5h13M15 14.5V17M24 14.5V17"/><path ' + FL + ' d="M15.5 10h8.5v4.5h-8.5z"/><path ' + FL + ' d="M18 26.5l-1.4 10H24l1.2-10"/><path ' + FL + ' d="M11.5 26.5l-2.6 9h4.6l2.4-9"/><path d="M26.5 26.5h-5"/><path ' + DT + ' d="M20 17v9.5"/><path ' + DT + ' d="M4.6 20.7v5.6"/>'),
    scatter: SV('<path ' + FL + ' d="M3 19l9-2v11l-9-1z"/><path ' + FL + ' d="M12 16h15v11H12z"/><path ' + FL + ' d="M27 17h18v4H27zM27 22.5h18v4H27z"/><path ' + DT + ' d="M30 29.5h11M32 29.5v-3M38 29.5v-3"/><path d="M15 27l-2 9h6l2-9"/>'),
    marksman: SV('<path ' + FL + ' d="M2 22l10-2v8l-10 1z"/><path ' + FL + ' d="M12 20h17v7H12z"/><path d="M29 23h17M43 20.5v5"/><path ' + FL + ' d="M13 11.5h17v5H13z"/><path d="M17 16.5v3.5M26 16.5v3.5"/><path d="M16 27l-2 9h5.5l1.5-9M26 27v6"/>'),
    launcher: SV('<path ' + FL + ' d="M6 14h31v14H6z"/><path ' + FL + ' d="M37 12h6v18h-6z"/><path ' + DT + ' d="M17 14v14M24 14v14M31 14v14"/><path d="M13 28l-3 10h6.5l2.5-10M28 28l1 7h4l-1-7M12 14v-4h8v4"/>'),
    shield: SV('<path d="M24 5l15 6v11c0 9.5-6 16-15 20-9-4-15-10.5-15-20V11z"/><path d="M24 15v16M16 23h16"/>')
  };  C.targets = [];   // {pos: Vector3, r, hit(dmg)} — other pages register things to shoot (Armory holo targets)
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

    /* COMBAT HUD v4 (Dec 2, user spec "Combat HUD Refinement"): FIRE = big amber-rimmed circle diagonally up-right of the right stick, PRECISION AIM (crosshair, slows the look stick) and RELOAD (circular arrow, perimeter = progress) beside it,
       AMMO n / reserve label + MAGAZINE-proportional amber ring on the right stick, bottom-centre weapon display (name, big mag, reserve, pip bar, 4-weapon capsule; portrait floats the capsule above the sticks). HP heart label + ring live in health.js.
       Context: exploration (gun lowered) dims fire/ring/display and hides aim+reload; seated / cutscene / any open panel hides everything and blocks firing. Layout is searched from the real stick rects + safe-area (portrait + landscape), cached until the geometry changes. */
    (function () {
      ['width:0', 'height:0', 'overflow:hidden', 'opacity:0', 'pointer-events:none', 'padding:0', 'border:0'].forEach(function (x) { var k = x.split(':'); fireB.style[k[0]] = k[1]; holsterB.style[k[0]] = k[1]; });
      hud.style.left = '-9999px'; hud.style.top = '0'; hud.style.visibility = 'hidden'; hud.style.pointerEvents = 'none';
      var NS = 'http://www.w3.org/2000/svg', held = null, pend = null, NSEG = 24, AMB = '#ffa63d';
      var st = document.createElement('style');
      st.textContent = '.wfh{position:fixed;left:0;top:0;z-index:31;transition:opacity .2s ease,transform .15s ease,border-color .2s;-webkit-tap-highlight-color:transparent;touch-action:none;-webkit-user-select:none;user-select:none;opacity:0;pointer-events:none}' +
        '.wfh.b{border-radius:50%;display:grid;place-items:center;padding:0;line-height:0;color:#fff;cursor:pointer}.wfh.b.pr{transform:scale(.92)}' +
        '.wfh.b *{pointer-events:none}.wfh{-webkit-touch-callout:none}.wfh svg{display:block}.wfh .chv{position:absolute;top:50%;margin-top:-9px;font:300 17px/18px -apple-system,system-ui,sans-serif;color:#ffc27a;opacity:.9;pointer-events:none}.wfh .chv.l{left:5px}.wfh .chv.r{right:5px}' +
        '.wf-gunname{text-align:center;transition:opacity .25s}.wf-gunname i{display:inline-block;width:5px;height:5px;margin:0 2px;border-radius:50%;background:rgba(255,255,255,.28)}.wf-gunname i.on{background:var(--hue,#ffa63d);box-shadow:0 0 6px var(--hue,#ffa63d)}html.wf-glass-lite .wfh{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}html.wf-glass-lite .wfh.b,html.wf-glass-lite .wfh.cap{background:rgba(18,26,38,.82)!important}' +
        '.wfh .sl{display:grid;place-items:center;border-radius:50%;border:1px solid transparent;transition:background .2s,border-color .2s,box-shadow .2s;opacity:.7}.wfh .sl.on{opacity:1;background:rgba(80,220,200,.26);border-color:rgba(130,240,220,.9);box-shadow:0 0 10px rgba(110,235,215,.45)}';
      document.head.appendChild(st);
      function mk(cls, extra) { var e = document.createElement(cls === 'b' || cls === 'b cap' ? 'button' : 'div'); e.className = 'wfh ' + cls; if (extra) e.style.cssText += extra; return e; }
      function sv(d, n) { return '<svg viewBox="0 0 24 24" width="' + n + '" height="' + n + '" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
      function ico(id, n) { return EMO[id].replace('width="34" height="34"', 'width="' + n + '" height="' + n + '"'); }
      var fb = mk('b', GLASS + 'border:2px solid rgba(255,170,70,.92);box-shadow:0 0 16px rgba(255,150,40,.4),inset 0 1px 0 rgba(255,255,255,.3);'); fb.setAttribute('aria-label', 'Fire');
      var pb = mk('b', GLASS); pb.setAttribute('aria-label', 'Precision aim'); pb.innerHTML = sv('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', 24);
      var rb = mk('b', GLASS); rb.setAttribute('aria-label', 'Reload');
      rb.innerHTML = '<svg class="pg" viewBox="0 0 44 44" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible" fill="none"><circle cx="22" cy="22" r="20.5" stroke="rgba(255,255,255,.14)" stroke-width="2"/><circle class="pc" cx="22" cy="22" r="20.5" stroke="#7fd6ff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="128.8" stroke-dashoffset="128.8" transform="rotate(-90 22 22)"/></svg><span class="ri" style="position:relative;display:block">' + sv('<path d="M20 11a8 8 0 1 0 1 6"/><path d="M20.5 5v6h-6"/>', 22) + '</span>';
      var hb = mk('b', GLASS); hb.setAttribute('aria-label', 'Holster');
      var HI = { down: sv('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M6 20h12"/>', 24), up: sv('<path d="M12 20V9M7.5 13L12 8.5l4.5 4.5M6 4h12"/>', 24) };
      var stack = mk('stack', GLASS + 'display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;color:#fff;font-family:-apple-system,system-ui,sans-serif;text-shadow:0 1px 6px rgba(0,0,0,.85);box-sizing:border-box;padding:8px 6px 7px;border-radius:22px;overflow:hidden;');
      stack.innerHTML = '<span class="n" style="font-size:8px;font-weight:600;letter-spacing:.14em;opacity:.75;white-space:nowrap"></span><b class="m" style="font-size:36px;font-weight:300;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:0"></b><span class="r" style="font-size:15px;font-weight:300;opacity:.55;line-height:1;font-variant-numeric:tabular-nums;min-height:15px"></span><span class="bar" style="display:flex;gap:1.5px;height:5px;width:100%;margin-top:2px"></span>';
      var albl = mk('albl', GLASS + 'font:700 11px -apple-system,system-ui,sans-serif;letter-spacing:.16em;color:#fff;white-space:nowrap;transform:translateX(-50%);padding:4px 11px;border-radius:14px;box-sizing:border-box;');
      var ring = document.createElementNS(NS, 'svg'); ring.style.cssText = 'position:fixed;left:0;top:0;z-index:16;pointer-events:none;overflow:visible;opacity:0;transition:opacity .2s';
      [fb, pb, rb, hb].forEach(function (b) { ['touchstart', 'touchend', 'click'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); if (e.cancelable && n !== 'click') e.preventDefault(); }, { passive: false }); }); });
      document.body.appendChild(stack); document.body.appendChild(albl); document.body.appendChild(ring); document.body.appendChild(pb); document.body.appendChild(rb); document.body.appendChild(hb); document.body.appendChild(fb);
      // GUN NAME pop-up (bottom centre, right above the Agenda button; user Dec 5) for a moment after a swipe: name plus one dot per gun
      var gn = document.createElement('div'); gn.className = 'wf-gunname'; gn.setAttribute('role', 'status'); gn.style.cssText = GLASS + 'position:fixed;z-index:32;opacity:0;pointer-events:none;transform:translate(-100%,-50%);box-sizing:border-box;padding:6px 12px 7px;border-radius:16px;color:#fff;line-height:1.3;font:700 10px/1.3 -apple-system,system-ui,sans-serif;letter-spacing:.1em'; document.body.appendChild(gn);
      var gnT = 0;
      function showName(id) {   // user Dec 8: curved type. The name rides an arc concentric with the fire dial (SVG textPath), on a crescent glass band with one coloured dot per gun
        if (!LAY || !LAY.F) return; var F = LAY.F, hx = function (x) { return '#' + ('000000' + W[x].col.toString(16)).slice(-6); }, nm = W[id].n.toUpperCase();
        var Rin = F.r + 9, Rout = Rin + 36, rt = Rin + 18, rd = Rin + 8, SZ = Math.ceil((Rout + 10) * 2), c = SZ / 2, D = Math.PI / 180;
        function pt(r, ang) { return [c + r * Math.cos(ang * D), c + r * Math.sin(ang * D)]; }
        var a1 = 250, spanPx = nm.length * 7.6 + 30, a0 = Math.max(150, a1 - spanPx / rt / D);   // screen angles: 0 = right, 90 = down, 180 = left, 270 = up; type runs clockwise
        var o0 = pt(Rout, a0), o1 = pt(Rout, a1), i1 = pt(Rin, a1), i0 = pt(Rin, a0), t0 = pt(rt, a0), t1 = pt(rt, a1), big = a1 - a0 > 180 ? 1 : 0;
        var band = 'M' + o0 + ' A' + Rout + ' ' + Rout + ' 0 ' + big + ' 1 ' + o1 + ' L' + i1 + ' A' + Rin + ' ' + Rin + ' 0 ' + big + ' 0 ' + i0 + ' Z';
        var mid = (a0 + a1) / 2, step = 11 / rd / D, dots = ORDER.map(function (x, i) { var q = pt(rd, mid + (i - (ORDER.length - 1) / 2) * step), on = x === id; return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (on ? 3.6 : 2.6) + '" fill="' + hx(x) + '" opacity="' + (on ? 1 : 0.5) + '"' + (on ? ' style="filter:drop-shadow(0 0 4px ' + hx(x) + ')"' : '') + '/>'; }).join('');
        gn.innerHTML = '<svg width="' + SZ + '" height="' + SZ + '" viewBox="0 0 ' + SZ + ' ' + SZ + '" style="display:block;overflow:visible"><defs><path id="wfgnp" d="M' + t0 + ' A' + rt + ' ' + rt + ' 0 ' + big + ' 1 ' + t1 + '"/></defs><path d="' + band + '" fill="rgba(14,22,34,.66)" stroke="rgba(255,255,255,.26)" stroke-width="1" stroke-linejoin="round"/><text font-family="-apple-system,system-ui,sans-serif" font-weight="700" font-size="10.5" letter-spacing="1.6" fill="' + hx(id) + '" text-anchor="middle"><textPath href="#wfgnp" startOffset="50%">' + nm + '</textPath></text>' + dots + '</svg>';
        gn.style.cssText = 'position:fixed;z-index:32;pointer-events:none;transition:opacity .25s;opacity:1;left:' + Math.round(F.x - c) + 'px;top:' + Math.round(F.y - c) + 'px'; clearTimeout(gnT); gnT = setTimeout(function () { gn.style.opacity = 0; }, 1500); }
      function swap(step) { if (blocked()) return; var i = ORDER.indexOf(act()); if (i < 0) return; var id = ORDER[(i + step + ORDER.length) % ORDER.length]; if (C.equip(id, true)) { laKey = ''; showName(id); buzz(10); } }
      C.swap = swap;
      function buzz(n) { if (navigator.vibrate) try { navigator.vibrate(n); } catch (x) {} }
      function act() { if (!ar) return null; var q = ar.snapshot(); return q.active || (stowed ? q.selected : null); }
      // FIRE: independent pointer (the look stick keeps its own pointer), hold = auto-fire, never touches the camera
      function doFire() { if (blocked()) return; fire(); buzz(6); }
      // SWIPE on FIRE changes gun (left = next, right = previous). A press waits a beat before shooting, so a swipe never fires.
      function stopHold() { if (pend) { clearTimeout(pend.t); pend = null; } if (held) { clearInterval(held); held = null; } fb.classList.remove('pr'); }
      var lastTap = 0, from = null;
      function commit() { if (!pend) return; var down = pend.down; clearTimeout(pend.t); pend = null; doFire(); if (down - lastTap < 280) { setAim(!aim); buzz(8); } lastTap = down; }
      function startAuto() { var a = act(); held = setInterval(doFire, (a && W[a] ? W[a].cd : 0.4) * 1000 + 10); }
      fb.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); try { fb.setPointerCapture(e.pointerId); } catch (x) {} stopHold(); fb.classList.add('pr'); from = { id: e.pointerId, x: e.clientX, y: e.clientY, done: false }; pend = { down: performance.now(), t: setTimeout(function () { commit(); startAuto(); }, 130) }; });
      fb.addEventListener('pointermove', function (e) { if (!from || from.done || e.pointerId !== from.id) return; e.stopPropagation(); var dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.abs(dx) < 26 || Math.abs(dx) < Math.abs(dy)) return; from.done = true; stopHold(); swap(dx < 0 ? 1 : -1); });
      fb.addEventListener('pointerup', function (e) { e.stopPropagation(); if (from && !from.done) commit(); from = null; stopHold(); });
      ['pointercancel', 'lostpointercapture'].forEach(function (n) { fb.addEventListener(n, function (e) { e.stopPropagation(); from = null; stopHold(); }); });
      // PRECISION AIM (toggle; auto-clears when the gun is lowered / HUD hides)
      pb.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); pb.classList.add('pr'); C.setPrecise(!C.precise); buzz(8); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { pb.addEventListener(n, function () { pb.classList.remove('pr'); }); });
      // RELOAD (reload() itself refuses while reloading / full / no cells)
      hb.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); if (blocked()) return; C.stow(); buzz(10); laKey = ''; });
      rb.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); rb.classList.add('pr'); var a = act(); if (a && W[a] && W[a].clip && !reloading) { reload(a); buzz(10); } });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { rb.addEventListener(n, function () { rb.classList.remove('pr'); }); });
      // ───── layout (searched, cached) ─────
      var probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe);
      var segs = [], lastRad = 0, laKey = '', LAY = null, sizes = { fs: 0 };
      function mkRing(rad) { var sz = Math.ceil(rad * 2 + 14); ring.setAttribute('width', sz); ring.setAttribute('height', sz); ring.setAttribute('viewBox', -sz / 2 + ' ' + -sz / 2 + ' ' + sz + ' ' + sz); ring.style.marginLeft = ring.style.marginTop = (-sz / 2) + 'px'; ring.innerHTML = ''; segs = [];
        var mkc = function (w, stroke, cap) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', rad); c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', w); c.setAttribute('pathLength', 100); c.setAttribute('transform', 'rotate(-90)'); c.setAttribute('stroke', stroke); if (cap) c.setAttribute('stroke-linecap', 'round'); return c; };
        var hl = mkc(12.5, 'rgba(255,255,255,.22)'), tr = mkc(11, 'rgba(14,22,34,.55)'), tr2 = mkc(9.5, 'rgba(255,255,255,.10)'), fl = mkc(6, AMB, true); [hl, tr, tr2, fl].forEach(function (d) { ring.appendChild(d); }); segs = [fl]; lastRad = rad; }
      function circRect(x, y, r, q) { var nx = Math.max(q.x0, Math.min(x, q.x1)), ny = Math.max(q.y0, Math.min(y, q.y1)); return Math.hypot(x - nx, y - ny) < r; }
      function place() {
        var cs = getComputedStyle(probe), sa = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }, W_ = innerWidth, H_ = innerHeight;
        var Le = document.getElementById('wf-joy'), Re = document.getElementById('wf-stick'), lr = Le && Le.getBoundingClientRect(), rr = Re && Re.getBoundingClientRect();
        if (!(lr && lr.width > 20)) lr = { left: 18 + sa.l, right: 136 + sa.l, top: H_ - 136 - sa.b, bottom: H_ - 18 - sa.b, width: 118 };
        if (!(rr && rr.width > 20)) rr = { left: W_ - 136 - sa.r, right: W_ - 18 - sa.r, top: H_ - 136 - sa.b, bottom: H_ - 18 - sa.b, width: 118 };
        var key = [W_, H_, Math.round(lr.right), Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), sa.t, sa.r, sa.b, sa.l, act()].join('|'); if (key === laKey && LAY) return; laKey = key;
        var sw = rr.width, rad = Math.round(sw / 2 + 9), cx = rr.left + sw / 2, cy = rr.top + sw / 2, fs = Math.round(Math.max(66, Math.min(84, sw * 0.66))), ps = Math.round(fs * 0.5), rs = ps;
        var mL = sa.l + 6, mR = sa.r + 6, mT = sa.t + 64, mB = sa.b + 6, gap = rr.left - lr.right, land = gap >= 150, dw = Math.round(Math.max(96, Math.min(210, gap - 14))), cxm = (lr.right + rr.left) / 2;
        // weapon display: stack at the bottom centre; capsule under it (landscape) or floating above the stick tops (portrait)
        var sh = 96, capW = land ? 4 * 34 + 3 * 3 + 6 : Math.min(dw + 24, 150), capH = 40, bottom = Math.min(rr.bottom, H_ - mB + 2), stackTop = bottom - sh - (land ? capH + 6 : 0);
        var stackR = { x0: cxm - dw / 2, x1: cxm + dw / 2, y0: stackTop, y1: stackTop + sh }, capY = land ? bottom - capH : Math.min(lr.top, rr.top) - 16 - capH, capR = { x0: cxm - capW / 2, x1: cxm + capW / 2, y0: capY, y1: capY + capH };
        var alR = { x0: cx - 50, x1: cx + 50, y0: cy - rad - 32, y1: cy - rad - 4 };
        var obst = [];
        function ok(x, y, r, placed) { if (x - r < mL || x + r > W_ - mR || y - r < mT || y + r > H_ - mB) return false; if (Math.hypot(x - cx, y - cy) < rad + 4 + r) return false; if (Math.hypot(x - (lr.left + lr.width / 2), y - (lr.top + lr.width / 2)) < lr.width / 2 + 12 + r) return false;
          for (var i = 0; i < obst.length; i++) if (circRect(x, y, r + 5, obst[i])) return false; for (var j = 0; j < placed.length; j++) if (Math.hypot(x - placed[j].x, y - placed[j].y) < r + placed[j].r + 7) return false; return true; }
        function best(dx, dy, r, placed) { var bd = 1e9, bp = null; for (var gx = -240; gx <= 240; gx += 6) for (var gy = -300; gy <= 90; gy += 6) { var x = cx + gx, y = cy + gy; if (!ok(x, y, r, placed)) continue; var d = Math.hypot(x - dx, y - dy); if (d < bd) { bd = d; bp = { x: x, y: y, r: r }; } } return bp || { x: dx, y: dy, r: r }; }
        var an = -45 * Math.PI / 180, fd = rad + fs / 2 + 6, placed = [], F = best(cx + Math.cos(an) * fd, cy + Math.sin(an) * fd, fs / 2, placed); placed.push(F);
        var RL = best(F.x, F.y + fs / 2 + rs / 2 + 8, rs / 2, placed); placed.push(RL); var PR = best(F.x + 4, F.y - fs / 2 - ps / 2 - 8, ps / 2, placed); placed.push(PR); var HB = best(RL.x, RL.y + rs / 2 + ps / 2 + 8, ps / 2, placed);
        LAY = { F: F, RL: RL, PR: PR, HB: HB, cx: cx, cy: cy, rad: rad, fs: fs, stackR: stackR, capR: capR, dw: dw, capW: capW, capH: capH }; sizes.fs = fs;
        function box(e, o, r) { e.style.left = Math.round(o.x - r) + 'px'; e.style.top = Math.round(o.y - r) + 'px'; e.style.width = e.style.height = Math.round(r * 2) + 'px'; }
        box(fb, F, F.r); box(rb, RL, RL.r); box(pb, PR, PR.r); box(hb, HB, HB.r); sizes.ic = 0;
        stack.style.display = 'none'; stack.style.left = Math.round(stackR.x0) + 'px'; stack.style.top = Math.round(stackR.y0) + 'px'; stack.style.width = Math.round(dw) + 'px';
        albl.style.display = 'none';
        if (rad !== lastRad) mkRing(rad); ring.style.left = cx + 'px'; ring.style.top = cy + 'px';
      }
      var ck = '', rpk = '';
      function paint() {
        var a = act(), w = a ? W[a] : null; if (!w || !LAY) return;
        var f = w.clip ? clipOf(a) : 0, p = 0; if (reloading) { p = Math.min(1, (performance.now() - rl0) / 600); f = rlFrom + (rlTo - rlFrom) * p; } f = Math.round(f * 100) / 100;
        var lit = w.clip ? Math.ceil(f / w.clip * NSEG - 1e-6) : NSEG, hx = '#' + ('000000' + w.col.toString(16)).slice(-6), col = w.clip && !clipOf(a) && !reloading ? '#ffffff' : hx;
        var frac = w.clip ? Math.max(0, Math.min(1, f / w.clip)) * 100 : 100; segs[0].setAttribute('stroke', w.clip ? col : 'rgba(255,255,255,.35)'); segs[0].setAttribute('stroke-dasharray', frac + ' ' + (100 - frac)); segs[0].style.filter = w.clip ? 'drop-shadow(0 0 4px ' + col + ')' : 'none';
        var res = cells(), m = w.clip ? String(Math.round(f)) : '∞', key = [a, m, res, reloading].join('|');
        if (key !== ck) { ck = key; stack.querySelector('.n').textContent = w.n.toUpperCase(); stack.querySelector('.m').textContent = m; stack.querySelector('.r').textContent = w.clip ? String(res) : '';
          var h = ''; if (w.clip) for (var i = 0; i < w.clip; i++) h += '<u style="flex:1;border-radius:1px;text-decoration:none;display:block;background:' + (i < Math.round(f) ? hx : 'rgba(255,255,255,.17)') + '"></u>'; stack.querySelector('.bar').innerHTML = h;
          albl.innerHTML = '<span style="opacity:.6;font-size:9.5px;margin-right:6px">AMMO</span>' + m + (w.clip ? '<span style="opacity:.5;margin:0 4px">/</span><span style="opacity:.75">' + res + '</span>' : ''); }
        var rk = a + '|' + LAY.fs + '|' + m; if (rk !== rpk) { var swap = rpk && rpk.split('|')[0] !== a; rpk = rk; var isz = Math.round(LAY.fs * 0.38); fb.style.display = 'flex'; fb.style.flexDirection = 'column'; fb.style.alignItems = 'center'; fb.style.justifyContent = 'center'; fb.style.gap = '0'; fb.style.color = '#fff'; fb.style.fontFamily = '-apple-system,system-ui,sans-serif'; fb.innerHTML = '<span style="display:block;line-height:0;margin-bottom:1px">' + ico(a, isz) + '</span><b style="font-size:' + Math.round(LAY.fs * 0.24) + 'px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px rgba(0,0,0,.8)">' + m + '</b><span class="chv l">\u2039</span><span class="chv r">\u203a</span>';
          if (swap && fb.animate) { fb.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'cubic-bezier(.3,.8,.3,1)' }); } }
        rb.querySelector('.pc').setAttribute('stroke-dashoffset', String(128.8 * (1 - (reloading ? p : 0))));
        if (a === 'shield') C.equip('sidearm');
        fb.style.borderColor = hx; fb.style.boxShadow = '0 0 16px ' + hx + '66,inset 0 1px 0 rgba(255,255,255,.3)'; gn.style.setProperty('--hue', hx);
        pb.style.borderColor = C.precise ? 'rgba(130,240,220,.95)' : ''; pb.style.boxShadow = C.precise ? '0 0 12px rgba(110,235,215,.55),inset 0 1px 0 rgba(255,255,255,.3)' : '';
      }
      var lastS = '';
      function apply() {
        var a = act(), s = !a || blocked() ? 'off' : (aim ? 'combat' : 'calm'), w = a ? W[a] : null, can = !!(w && w.clip && !reloading && clipOf(a) < w.clip && cells() > 0);
        if (s !== lastS) { lastS = s; if (s !== 'combat') C.setPrecise(false); }
        function o(e, v, ptr) { e.style.opacity = v; e.style.pointerEvents = v > 0.05 && ptr !== false ? 'auto' : 'none'; }
        o(fb, s === 'off' ? 0 : s === 'calm' ? 0.42 : 1); o(pb, s === 'combat' && w && w.clip ? 1 : 0); o(rb, s === 'combat' && w && w.clip ? (can ? 1 : 0.4) : 0, can);
        o(hb, s === 'off' || stowed ? 0 : 1); if (!hb.dataset.k) { hb.dataset.k = 'down'; hb.innerHTML = HI.down; }
        o(stack, s === 'off' ? 0 : s === 'calm' ? 0.55 : 1, false); if (s === 'off') gn.style.opacity = 0; o(albl, s === 'off' ? 0 : s === 'calm' ? 0.4 : 1, false); ring.style.opacity = s === 'off' ? 0 : s === 'calm' ? 0.3 : 1;
        if (s === 'off') stopHold();
      }
      function loop() { place(); apply(); paint(); if (reloading) requestAnimationFrame(loop); else rafOn = false; }
      var rafOn = false; function step() { if (reloading && !rafOn) { rafOn = true; requestAnimationFrame(loop); } else if (!rafOn) { place(); apply(); paint(); } }
      setInterval(step, window.WF_SAVER ? 300 : 150); addEventListener('resize', function () { laKey = ''; step(); }); addEventListener('orientationchange', function () { laKey = ''; setTimeout(step, 250); });
      C.hudRefresh = step;
    })();
    document.body.appendChild(wheelB);
    document.body.appendChild(edge); document.body.appendChild(hud); document.body.appendChild(fireB); document.body.appendChild(holsterB); document.body.appendChild(reticle);
  }
  var wheelB, wheelEl;
  function closeWheel() { if (wheelEl) { wheelEl.remove(); wheelEl = null; } }
  function openWheel() {
    if (wheelEl) { closeWheel(); return; }
    var ids = ORDER, cur = ar ? ar.snapshot().active : null;
    wheelEl = css(document.createElement('div'), 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(4,8,14,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);touch-action:none');
    var box = css(document.createElement('div'), 'position:relative;width:260px;height:260px;border-radius:50%;border:1px solid rgba(160,220,255,.35);background:radial-gradient(circle,rgba(20,34,48,.8),rgba(10,18,28,.6));box-shadow:0 0 40px rgba(80,170,230,.25)');
    var mid = css(document.createElement('div'), 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#cfeaff;font:600 11px/1.3 -apple-system,system-ui,sans-serif;letter-spacing:.14em;text-align:center'); mid.textContent = 'WEAPONS'; box.appendChild(mid);
    ids.forEach(function (id, i) {
      var ang = -Math.PI / 2 + i * 2 * Math.PI / ids.length, b = document.createElement('button'), w = W[id];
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
    if (!a && aim) aim = false; fireB.style.display = a ? 'grid' : 'none'; if (wheelB) wheelB.style.display = 'none'; hud.style.display = a ? 'flex' : 'none'; holsterB.style.display = a && aim ? 'grid' : 'none'; reticle.style.display = a && aim ? 'block' : 'none'; var cv = scene() && scene().canvas, cr = cv && cv.getBoundingClientRect(); if (cr && cr.height) { reticle.style.left = (cr.left + cr.width / 2) + 'px'; reticle.style.top = (cr.top + cr.height / 2) + 'px'; } if (!a) return; var w = W[a]; fireB.innerHTML = EMO[a];
    hud.querySelector('#wfc-wp').textContent = w.n.toUpperCase();
    var am = hud.querySelector('#wfc-am'), rs = hud.querySelector('#wfc-rs'), pp = hud.querySelector('#wfc-pp');
    if (w.clip) { var cl = clipOf(a); am.textContent = cl; rs.textContent = cells(); var h = ''; for (var i = 0; i < w.clip; i++) h += '<u style="flex:1;max-width:8px;background:' + (i < cl ? '#e8f6ff' : 'rgba(255,255,255,.18)') + ';text-decoration:none;display:block"></u>'; pp.innerHTML = h; }
    else { am.textContent = '\u221E'; rs.textContent = ''; pp.innerHTML = ''; }
    hud.querySelector('#wfc-al').textContent = reloading ? 'RELOADING' : (w.clip && !clipOf(a) && !cells() ? 'NO AMMO' : (a === 'shield' ? 'BLOCK' : ''));
    var f = hud.querySelector('#wfc-hp i'); f.style.width = Math.max(0, C.hp) + '%'; f.style.background = C.hp > 50 ? '#7fe39a' : C.hp > 25 ? '#ffc86b' : '#ff6b6b';
  }
  var clip = {}, reloading = false; try { clip = JSON.parse(WF_STORE.local.getItem('wf-clip') || '{}') || {}; } catch (e) {}
  function clipOf(id) { return clip[id] || 0; }
  var RESERVE = 500;
  C.refillAll = function () { ORDER.forEach(function (id) { if (W[id].clip) clip[id] = W[id].clip; }); saveClip(); if (L()) L().give('cell', Math.max(0, RESERVE - cells())); refresh(); if (C.hudRefresh) C.hudRefresh(); };
  function saveClip() { try { WF_STORE.local.setItem('wf-clip', JSON.stringify(clip)); } catch (e) {} }
  function reload(id) { var w = W[id]; if (!w || !w.clip || reloading || clipOf(id) >= w.clip) return; if (cells() <= 0) { refresh(); return; } rl0 = performance.now(); rlFrom = clipOf(id); rlTo = Math.min(w.clip, clipOf(id) + cells()); reloading = true; try { if (ar && WF_STORE.local.getItem('wf-view') === 'third' && ar.animate('CellSwap')) { var cp = document.querySelector('a-scene').components['wf-avatar']; if (cp && cp.holdAct) cp.holdAct.timeScale = 2; } } catch (e) {} refresh(); if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster('reload', 0, 0.8);
    setTimeout(function () { var n = Math.min(w.clip - clipOf(id), cells()); if (n > 0) { L().take('cell', n); clip[id] = clipOf(id) + n; saveClip(); } reloading = false; refresh(); }, 600); }
  var ammoEl;
  function closeAmmo() { if (ammoEl) { ammoEl.remove(); ammoEl = null; } }
  function openAmmo() { closeAmmo(); if (!L()) return;
    ammoEl = document.createElement('div'); ammoEl.className = 'wf-ctl'; ammoEl.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(2,6,12,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;font-family:-apple-system,system-ui,sans-serif;color:#fff';
    var card = document.createElement('div'); card.style.cssText = 'width:min(92vw,420px);max-height:84vh;overflow:auto;margin-bottom:calc(18px + env(safe-area-inset-bottom,0px));padding:16px;border-radius:28px;background:linear-gradient(160deg,rgba(26,40,58,.9),rgba(10,18,30,.9));border:1px solid rgba(160,220,255,.28);box-shadow:0 14px 40px rgba(0,0,0,.55)';
    function draw() { var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px"><b style="letter-spacing:.2em;font-size:12px">AMMUNITION</b><span style="font-size:12px;color:#8fd2f2">RESERVE <b style="color:#fff;font-size:18px">' + cells() + '</b> CELLS</span></div>';
      ORDER.forEach(function (id) { var w = W[id], c = clipOf(id), pct = Math.round(c / w.clip * 100);
        h += '<div style="padding:10px 12px;margin-bottom:8px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(160,220,255,.16)"><div style="display:flex;justify-content:space-between;font-size:13px"><span>' + w.n + '</span><b>' + c + ' / ' + w.clip + '</b></div><div style="height:6px;border-radius:3px;background:rgba(255,255,255,.14);margin:8px 0"><div style="height:100%;width:' + pct + '%;border-radius:3px;background:linear-gradient(90deg,#4fc3f7,#e8f6ff);box-shadow:0 0 8px #4fc3f7"></div></div><button data-r="' + id + '" style="width:100%;padding:9px;border-radius:14px;border:1px solid rgba(160,220,255,.3);background:rgba(120,200,255,.14);color:#fff;font:600 12px -apple-system,system-ui,sans-serif;letter-spacing:.14em">RELOAD</button></div>'; });
      h += '<div style="font-size:11px;color:#8fd2f2;margin:6px 2px 12px;line-height:1.4">Free refills at the ammo dispensers beside ship doors (to 500 cells). Planet traders sell cells in the field.</div><button data-x="1" style="width:100%;padding:12px;border-radius:16px;border:1px solid rgba(160,220,255,.3);background:rgba(255,255,255,.08);color:#fff;font:600 12px -apple-system,system-ui,sans-serif;letter-spacing:.16em">CLOSE</button>'; card.innerHTML = h; }
    draw(); ammoEl.appendChild(card); document.body.appendChild(ammoEl);
    ammoEl.addEventListener('pointerdown', function (e) { var t = e.target.closest('button'); if (t && t.dataset.r) { reload(t.dataset.r); setTimeout(draw, 750); e.stopPropagation(); } else if ((t && t.dataset.x) || e.target === ammoEl) closeAmmo(); }); }
  C.ammo = function () { openAmmo(); };
  C.wheel = function () { openWheel(); };
  C.equip = function (id, quiet) { if (!ar || !W[id]) { toast('Weapon systems starting\u2026'); return false; } ar.select(id); if (!ar.draw()) return false; stowed = false; try { WF_STORE.local.setItem('wf-armed', '1'); } catch (e) {} reload(id); raised = false; setAim(true); refresh(); if (!quiet) toast('Equipped: ' + W[id].n); return true; };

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
    var eye = scene().camera.getWorldPosition(new THREE.Vector3()), near = from.distanceTo(eye) < 2;   /* first person: the barrel is a hand's width from the lens, so shrink the bolt and flash or they fill the screen */
    if (near) { from = from.clone().addScaledVector(dir, 1.4); m.scale.set(0.35, 0.3, 0.35); }
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.position.copy(from); m.userData.noCollide = true; root.add(m);
    pbolts.push({ m: m, v: dir.clone().multiplyScalar(75), t: Math.min(1.1, len / 75) });
    var fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })); fl.position.copy(from).addScaledVector(dir, near ? 0 : 0.3); if (near) fl.scale.setScalar(0.3); root.add(fl); fx.push({ m: fl, v: null, t: 0.1 });
  }
  var READY = { sidearm: 'SidearmReady', rifle: 'RifleReady', scatter: 'RifleReady', marksman: 'RifleReady', launcher: 'RifleReady', shield: 'ShieldHold' }, raised = false;
  function raise(id) { if (!ar || !ar.visuals) return; if (!raised) { ar.visuals.lock = true; ar.visuals.play(READY[id]); raised = true; } }
  function lower() { if (!raised) return; raised = false; try { ar.visuals.lock = false; ar.visuals.play('Idle'); } catch (e) {} }   // gun only comes up while shooting; carried at the hip otherwise
  function setAim(on) { if (!ar) return; var a = ar.snapshot().active; if (on && !a) return; aim = !!on; if (!aim) C.setPrecise(false); if (aim) raise(a); else lower(); refresh(); }
  C.setAim = setAim;
  C.stow = function () { if (!ar || stowed || !ar.snapshot().active) return; setAim(false); ar.holster(); stowed = true; try { WF_STORE.local.setItem('wf-armed', '0'); } catch (e) {} refresh(); };   // user Dec 8: holster = the gun really goes away (first person: out of view); tap the gun dial to draw it again
  // read-only view of the weapon state for player-moves.js (first-person weapon view, two-hand grip)
  C.runtime = function () { return ar; }; C.blocked = blocked; C.aiming = function () { return aim; }; C.baseFov = function () { return baseFov; };
  C.reloadProgress = function () { return reloading ? Math.min(1, (performance.now() - rl0) / 600) : -1; };
  function fire() {
    if (!ar || passed || blocked()) return; if (stowed) { var sel = ar.snapshot().selected; stowed = false; C.equip(sel, true); return; } var s = ar.snapshot(); if (!s.active) return; var w = W[s.active], now = performance.now() / 1000;
    if (s.active === 'shield') { shieldUp = 3.5; if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster('shield', 0, 0.8); C.shotAt = performance.now(); ar.pulse(); toast('Shield up'); return; }
    if (now - lastFire < w.cd * 0.9) return; if (reloading) return;
    if (w.clip) { if (!clipOf(s.active)) { if (cells() <= 0) toast('Out of energy cells \u2014 buy more from a trader'); else reload(s.active); return; } clip[s.active]--; saveClip(); if (!clip[s.active]) setTimeout(function () { reload(s.active); }, 250); }
    lastFire = now; C.shotAt = performance.now(); if (!aim) setAim(true); raise(s.active); if (window.WF_SOUND && WF_SOUND.blaster) WF_SOUND.blaster(s.active, 0, 0.9);
    var r = eyeRay(), best = null, bd = 1e9, bp = null, cone = w.cone || 0.14;   // aim assist cone ~8 deg
    function cand(pos, h) { var to = pos.clone().sub(r.o), dist = to.length(); if (dist > w.r) return; var ang = Math.acos(Math.max(-1, Math.min(1, to.normalize().dot(r.d)))); if (ang < cone && dist < bd) { bd = dist; best = h; bp = pos.clone(); } }
    hostiles.forEach(function (h) { cand(h.g.position, h); });
    C.targets.forEach(function (t) { cand(t.pos, t); });
    var ls = window.WF_MOVES && WF_MOVES.laser && WF_MOVES.laser();   // shots leave the barrel and land where the laser points
    var end = best ? bp : r.o.clone().add(r.d.clone().multiplyScalar(Math.min(w.r, ls ? ls.dist : 60)));
    var from = (window.WF_MOVES && WF_MOVES.shotFrom && WF_MOVES.shotFrom()) || (ls ? ls.from : r.o.clone()).add(r.d.clone().multiplyScalar(0.9)).add(new THREE.Vector3(0.22, -0.26, 0).applyQuaternion(r.q));
    if (s.active === 'scatter') { for (var q = 0; q < 5; q++) shotFX(from, end.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3)), w.col, false); }
    else shotFX(from, end, w.col, s.active !== 'sidearm');
    if (w.splash) { burst(end, w.col, 18); hostiles.slice().forEach(function (h) { if (h !== best && h.g.position.distanceTo(end) < w.splash) { h.hp -= w.d; h.flash = 1; if (h.hp <= 0) kill(h); } }); C.targets.slice().forEach(function (t) { if (t !== best && t.hit && t.pos.distanceTo(end) < w.splash) t.hit(w.d); }); }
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
    var cm = scene().camera; if (cm) { if (!baseFov) baseFov = cm.fov; var an = (ar && ar.snapshot().active) || '', tp3 = false, tf; try { tp3 = WF_STORE.local.getItem('wf-view') === 'third'; } catch (e) {} tf = (aim && !tp3 && W[an] && W[an].clip) ? baseFov * (C.precise ? (an === 'marksman' ? 0.28 : 0.46) : 0.62) : baseFov; if (Math.abs(cm.fov - tf) > 0.05) { cm.fov += (tf - cm.fov) * Math.min(1, dt * 9); cm.updateProjectionMatrix(); } }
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
    try { if (WF_STORE.local.getItem('wf-armed') === null) WF_STORE.local.setItem('wf-armed', '1'); } catch (e) {}   // first run: you start with the sidearm equipped (user Dec 2: no fire button / dial showed)
    if (!sc || !sc.object3D || !sc.camera || !document.querySelector('[camera]') || !V) return setTimeout(boot, 600);
    root = new THREE.Group(); root.name = 'FieldCombat'; sc.object3D.add(root); mkHud();
    try { if (!sessionStorage.getItem('wf-ammo-boot')) { sessionStorage.setItem('wf-ammo-boot', '1'); C.refillAll(); } } catch (e) {}   /* full guns every time the game is started (user, Dec 5) */
    try { if (!WF_STORE.local.getItem('wf-cells0')) { L() && L().give('cell', 30); WF_STORE.local.setItem('wf-cells0', '1'); } } catch (e) {}
    import('./' + BASE + 'armory-runtime.mjs?v=20261208hu1').then(function (M) {
      C.M = M; for (var hk in M.HUE) if (W[hk]) W[hk].col = M.HUE[hk]; ar = new M.Armory({ THREE: THREE, loader: new THREE.GLTFLoader(), visuals: V, onChange: refresh, onPractice: function () {} });
      return ar.init().then(function () { ar.setRoom('field'); try { if (WF_STORE.local.getItem('wf-armed') === '1') { ar.draw(); var ac = ar.snapshot().active; if (ac && W[ac] && W[ac].clip && !clipOf(ac)) reload(ac); } } catch (e) {} try { if (WF_STORE.local.getItem('wf-armed') === '0') stowed = true; } catch (e) {} refresh(); });
    }).catch(function (e) { console.warn('field combat: ' + (e && e.message || e)); });
    var last = performance.now(); (function loop() { requestAnimationFrame(loop); var n = performance.now(); try { tick(Math.min(0.1, (n - last) / 1000), n); } catch (e) {} last = n; })();
    addEventListener('keydown', function (e) { if (e.code === 'KeyF') fire(); });
    setInterval(refresh, 1500);
  }
  window.WF_ARMORY_PANEL = function () { if (ar && C.M) { C.M.openLoadout(ar); var p = document.getElementById('wf-armory-panel'); if (p) { p.style.zIndex = 9000; p.style.bottom = 'calc(20px + env(safe-area-inset-bottom,0px))'; } } else toast('Armory systems still starting\u2026'); };
  window.WF_ARMORY = window.WF_ARMORY || { open: window.WF_ARMORY_PANEL };
  boot();
})();
