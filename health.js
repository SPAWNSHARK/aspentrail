/* PLAYER HEALTH (Dec 2, user): one shared HP for the whole ship + a slim bar under the clock/credits pill + a red edge blink on every hit.
   WF_HEALTH.hurt(n, src) / heal(n) / set(n) / hp. Persists in sessionStorage 'wf-hp'. 0 HP = pass out → wake in the Medbay. */
(function () {
  if (window.WF_HEALTH) return;
  var H = window.WF_HEALTH = { max: 100, hp: 100, last: -99, dead: false }, now = function () { return performance.now() / 1000; };
  try { var v = parseFloat(sessionStorage.getItem('wf-hp')); if (isFinite(v)) H.hp = Math.max(1, Math.min(100, v)); } catch (e) {}
  var st = document.createElement('style');
  st.textContent = '#wf-hpbar{position:fixed;left:calc(14px + env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 70px);z-index:2147482000;width:min(44vw,170px);height:16px;border-radius:9px;display:flex;align-items:center;gap:6px;padding:0 8px 0 7px;box-sizing:border-box;pointer-events:none;' +
    'background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.03)),rgba(10,16,24,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);font:700 8px -apple-system,system-ui,sans-serif;letter-spacing:.14em;color:#dff3ff}' +
    '#wf-hpbar .t{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}#wf-hpbar .f{height:100%;width:100%;border-radius:3px;transition:width .25s,background .25s;background:#7fe39a}' +
    '#wf-hpbar.low{animation:wfhpl 1s infinite}@keyframes wfhpl{50%{box-shadow:0 0 14px rgba(255,70,70,.8)}}' +
    '#wf-hurt{position:fixed;inset:0;z-index:2147481000;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 42%,rgba(255,20,20,.55) 78%,rgba(255,0,0,.85) 100%)}' +
    '#wf-hurt.on{animation:wfhb .9s ease-out}#wf-hurt.low{animation:wfhlow 1.4s infinite}@keyframes wfhb{0%{opacity:1}22%{opacity:.15}44%{opacity:.9}66%{opacity:.1}82%{opacity:.6}100%{opacity:0}}@keyframes wfhlow{0%,100%{opacity:0}50%{opacity:.4}}' +
    'body.wf-cine #wf-hpbar,body.reading #wf-hpbar{opacity:0}';
  document.head.appendChild(st);
  var bar = document.createElement('div'); bar.id = 'wf-hpbar'; bar.innerHTML = '<span>HP</span><span class="t"><span class="f" style="display:block"></span></span>';
  var fx = document.createElement('div'); fx.id = 'wf-hurt';
  function mount() { if (!document.body) return setTimeout(mount, 50); document.body.appendChild(bar); document.body.appendChild(fx); draw(); }
  function draw() { var f = bar.querySelector('.f'); f.style.width = H.hp + '%'; f.style.background = H.hp > 55 ? '#7fe39a' : H.hp > 28 ? '#ffc86b' : '#ff6b6b'; bar.classList.toggle('low', H.hp < 30);
    if (H.hp < 30 && !fx.classList.contains('on')) fx.classList.add('low'); else if (H.hp >= 30) fx.classList.remove('low'); try { sessionStorage.setItem('wf-hp', String(Math.round(H.hp))); } catch (e) {} }
  H.set = function (n) { H.hp = Math.max(0, Math.min(H.max, n)); draw(); };
  H.heal = function (n) { H.set(H.hp + n); };
  H.hurt = function (n, src) {
    if (H.dead) return; H.hp = Math.max(0, H.hp - n); H.last = now(); fx.classList.remove('on', 'low'); void fx.offsetWidth; fx.classList.add('on'); setTimeout(function () { fx.classList.remove('on'); draw(); }, 920);
    if (window.WF_SOUND && WF_SOUND.zap) WF_SOUND.zap(); if (window.navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} if (window.WF_LIFE && WF_LIFE.event) WF_LIFE.event('hurt'); if (H.pulse) H.pulse(); draw(); if (H.hp <= 0) H.passOut();
  };
  H.passOut = function () {
    if (H.dead) return; H.dead = true; if (window.WAYFARER) WAYFARER.frozen = true;
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;opacity:0;transition:opacity 1.6s;display:grid;place-items:center;color:#ddd;font:600 14px -apple-system,system-ui,sans-serif;letter-spacing:.2em'; d.textContent = 'SYSTEMS FAILING…'; document.body.appendChild(d); requestAnimationFrame(function () { d.style.opacity = 1; });
    try { sessionStorage.setItem('wf-passout', '1'); sessionStorage.setItem('wf-hp', '60'); } catch (e) {}
    setTimeout(function () { if (window.WF_LOADSCREEN && WF_LOADSCREEN.leave) WF_LOADSCREEN.leave('medbay.html', true); location.href = 'medbay.html'; }, 2300);
  };
  setInterval(function () { if (!H.dead && H.hp < H.max && now() - H.last > 8) H.heal(1.5); }, 500);
  mount();

  /* HEALTH DIAL (Dec 2, user): on touch devices the HP bar is replaced by a ring round the left thumbstick */
  (function () {
    var st2 = document.createElement('style'); st2.textContent = 'html.touch #wf-hpbar{display:none!important}#wf-hpring{position:fixed;left:0;top:0;z-index:16;pointer-events:none;display:none}html.touch #wf-hpring{display:block}body.wf-cine #wf-hpring,body.reading #wf-hpring{opacity:0}#wf-hpring{transition:opacity .2s}#wf-hpring.hit{filter:drop-shadow(0 0 7px rgba(255,90,90,.95))}#wf-hpring.hit path{animation:wfhph .45s ease-out}@keyframes wfhph{40%{stroke-width:9}}#wf-hpring.low{animation:wfhpl2 1s infinite}@keyframes wfhpl2{50%{filter:drop-shadow(0 0 8px rgba(255,70,70,.9))}}';
    (document.head || document.documentElement).appendChild(st2);
    var NS = 'http://www.w3.org/2000/svg', ring = document.createElementNS(NS, 'svg'); ring.id = 'wf-hpring'; ring.style.overflow = 'visible';
    ring.innerHTML = '<g class="lab"><path class="hh" d="M6 10.5C1 7 0 4.5 0 3a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 1.5-1 4-6 7.5z" transform="translate(-33,-9)" fill="#7fe39a"/><text class="l" x="7" text-anchor="middle" fill="#fff" font-size="10" font-family="-apple-system,system-ui,sans-serif" font-weight="700" letter-spacing="1.2" style="paint-order:stroke;stroke:rgba(0,0,0,.6);stroke-width:2px"></text></g>'; var hsegs = [], hrad = 0, HN = 20;
    function mount() { if (document.body) document.body.appendChild(ring); else document.addEventListener('DOMContentLoaded', mount); } mount();
    H.pulse = function () { ring.classList.remove('hit'); void ring.getBoundingClientRect(); ring.classList.add('hit'); setTimeout(function () { ring.classList.remove('hit'); }, 480); };
    setInterval(function () {
      var j = document.getElementById('wf-joy'); if (!j || !document.documentElement.classList.contains('touch')) return; var r = j.getBoundingClientRect(); if (r.width < 20) return;
      var rad = r.width / 2 + 9, sz = Math.ceil(rad * 2 + 14), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      ring.setAttribute('width', sz); ring.setAttribute('height', sz); ring.setAttribute('viewBox', -sz / 2 + ' ' + -sz / 2 + ' ' + sz + ' ' + sz); ring.style.left = (cx - sz / 2) + 'px'; ring.style.top = (cy - sz / 2) + 'px';
      if (rad !== hrad) { hrad = rad; hsegs.forEach(function (d) { d.remove(); }); hsegs = []; var mkc = function (w, stroke, cap) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', rad); c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', w); c.setAttribute('pathLength', 100); c.setAttribute('transform', 'rotate(-90)'); if (stroke) c.setAttribute('stroke', stroke); if (cap) c.setAttribute('stroke-linecap', 'round'); return c; }; var tr = mkc(11, 'rgba(14,22,34,.55)'), hl = mkc(12.5, 'rgba(255,255,255,.22)'), tr2 = mkc(9.5, 'rgba(255,255,255,.10)'), fl = mkc(6, '#7fe39a', true); fl.setAttribute('class', 'fill'); hl.setAttribute('stroke-width', 12.5); [fl, tr2, tr, hl].forEach(function (d) { ring.insertBefore(d, ring.firstChild); }); hsegs = [hl, tr, tr2, fl]; }
      var litH = Math.ceil(Math.max(0, Math.min(1, H.hp / H.max)) * HN - 1e-6), colH = H.hp > 55 ? '#7fe39a' : H.hp > 28 ? '#ffc86b' : '#ff6b6b', l = ring.querySelector('.l');
      var fl2 = hsegs[3], frac = Math.max(0, Math.min(1, H.hp / H.max)) * 100; fl2.setAttribute('stroke', colH); fl2.setAttribute('stroke-dasharray', frac + ' ' + (100 - frac)); fl2.style.filter = 'drop-shadow(0 0 4px ' + colH + ')'; fl2.style.transition = 'stroke-dasharray .35s ease';
      var lab = ring.querySelector('.lab'); lab.setAttribute('transform', 'translate(0,' + (-rad - 10) + ')'); l.textContent = 'HP ' + Math.round(H.hp) + '%'; ring.querySelector('.hh').setAttribute('fill', colH); ring.classList.toggle('low', H.hp < 30);
    }, 250);
  })();
})();
