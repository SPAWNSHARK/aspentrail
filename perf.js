/* perf.js — frame diagnostics overlay (FPS, frame ms, draw calls, tris, lights, textures).
   Toggle: Settings → Display → Diagnostics, key P, or ?perf=1. Tap the panel = copy a JSON report.
   Owns localStorage 'wf-perfhud'. API: WF_PERF.on/off/toggle/snapshot/report/attach(renderer, scene). */
(function () {
  if (window.WF_PERF) return;
  var KEY = 'wf-perfhud', R = null, S = null, el = null, running = false, raf = 0;
  var frames = [], last = 0, acc = 0, nF = 0, worst = 0, lastRead = 0, samples = [], snap = {}, lightN = 0, lightAt = 0;
  var minFps = 999, started = 0;
  function get() { try { return WF_STORE.local.getItem(KEY) === '1'; } catch (e) { return false; } }
  function put(v) { try { WF_STORE.local.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  function find() {
    if (R && S) return true;
    var sc = document.querySelector('a-scene');
    if (sc && sc.renderer && sc.object3D) { R = sc.renderer; S = sc.object3D; return true; }
    return false;
  }
  function countLights() {
    var n = 0, v = 0; S.traverse(function (o) { if (o.isLight) { n++; if (o.visible && o.intensity > 0) v++; } }); lightN = v + '/' + n;
  }
  function pct(a, p) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; }
  function tick(t) {
    if (!running) return; raf = requestAnimationFrame(tick);
    if (last) { var d = t - last; frames.push(d); acc += d; nF++; if (d > worst) worst = d; }
    last = t;
    if (t - lastRead < 1000) return; lastRead = t;
    var fps = acc ? nF * 1000 / acc : 0, ms = nF ? acc / nF : 0;
    snap = { page: location.pathname.split('/').pop() || 'index.html', fps: Math.round(fps * 10) / 10, ms: Math.round(ms * 10) / 10, p95: Math.round(pct(frames, 0.95) * 10) / 10, worst: Math.round(worst * 10) / 10, dpr: R ? R.getPixelRatio() : 0, w: innerWidth, h: innerHeight };
    if (fps && fps < minFps) minFps = fps; snap.minFps = Math.round(minFps * 10) / 10;
    if (find()) {
      var i = R.info; snap.calls = i.render.calls; snap.tris = i.render.triangles; snap.geos = i.memory.geometries; snap.tex = i.memory.textures;
      if (t - lightAt > 3000) { lightAt = t; countLights(); } snap.lights = lightN;
    }
    if (performance.memory) snap.heapMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
    snap.saver = document.documentElement.classList.contains('wf-saver'); snap.glass = (window.WF_GLASS && WF_GLASS.mode) ? WF_GLASS.mode() : '';
    samples.push(snap); if (samples.length > 120) samples.shift();
    frames = []; acc = 0; nF = 0; worst = 0; paint();
  }
  function cls(v, good, ok, inv) { var g = inv ? v <= good : v >= good, o = inv ? v <= ok : v >= ok; return g ? '#7dffb0' : o ? '#ffd27d' : '#ff7d7d'; }
  function paint() {
    if (!el) return; var s = snap; if (!s.fps && s.fps !== 0) return;
    function row(k, v, c) { return '<div><span>' + k + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b></div>'; }
    el.innerHTML = row('FPS', s.fps + ' <small>min ' + s.minFps + '</small>', cls(s.fps, 55, 30)) + row('Frame', s.ms + ' ms <small>p95 ' + s.p95 + ' · max ' + s.worst + '</small>', cls(s.ms, 17, 33, 1)) +
      (s.calls != null ? row('Draw calls', s.calls, cls(s.calls, 150, 300, 1)) + row('Triangles', (s.tris / 1000).toFixed(1) + 'k') + row('Lights', s.lights) + row('Geo / Tex', s.geos + ' / ' + s.tex) : '') +
      row('Res', s.w + '×' + s.h + ' @' + s.dpr) + (s.heapMB != null ? row('JS heap', s.heapMB + ' MB') : '') + row('Mode', (s.saver ? 'Saver' : 'Full') + ' · glass ' + (s.glass || '?'));
  }
  function build() {
    if (el) return; el = document.createElement('div'); el.id = 'wf-perf';
    var st = document.createElement('style'); st.textContent = '#wf-perf{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 76px);z-index:99990;min-width:168px;max-width:230px;padding:8px 10px;border-radius:14px;font:11px/1.45 ui-monospace,Menlo,monospace;color:#e8f3ff;background:rgba(8,14,24,.62);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);box-shadow:0 4px 18px rgba(0,0,0,.35);touch-action:manipulation;user-select:none}#wf-perf div{display:flex;justify-content:space-between;gap:10px}#wf-perf span{opacity:.65}#wf-perf small{opacity:.6;font-weight:400}#wf-perf b{font-weight:600}body:has(#wf-set.open) #wf-perf{visibility:hidden}html.wf-glass-lite #wf-perf{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(8,14,24,.9)}';
    document.head.appendChild(st); document.body.appendChild(el);
    el.addEventListener('click', function () {
      var txt = JSON.stringify(report(), null, 1);
      var done = function (m) { var o = el.innerHTML; el.innerHTML = '<div><b>' + m + '</b></div>'; setTimeout(paint, 900); };
      try { navigator.clipboard.writeText(txt).then(function () { done('Report copied'); }, function () { done('Copy blocked'); }); } catch (e) { done('Copy blocked'); }
    });
  }
  function on() { put(1); if (running) return; running = true; started = performance.now(); minFps = 999; last = 0; lastRead = 0; build(); el.style.display = ''; raf = requestAnimationFrame(tick); }
  function off() { put(0); running = false; cancelAnimationFrame(raf); if (el) el.style.display = 'none'; }
  function toggle() { if (running) off(); else on(); return running; }
  function report() {
    var f = samples.map(function (s) { return s.fps; }), c = samples.map(function (s) { return s.calls || 0; });
    var avg = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length * 10) / 10 : 0; };
    return { when: new Date().toISOString(), ua: navigator.userAgent, standalone: !!(navigator.standalone || (matchMedia && matchMedia('(display-mode: standalone)').matches)),
      seconds: samples.length, avgFps: avg(f), minFps: f.length ? Math.min.apply(null, f) : 0, avgCalls: avg(c), maxCalls: c.length ? Math.max.apply(null, c) : 0,
      targets: { fps: 60, frameMs: 16.7, drawCalls: 150 }, latest: snap };
  }
  window.WF_PERF = { on: on, off: off, toggle: toggle, running: function () { return running; }, snapshot: function () { return snap; }, report: report,
    attach: function (renderer, scene) { R = renderer; S = scene; } };
  document.addEventListener('keydown', function (e) { if ((e.key === 'p' || e.key === 'P') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) toggle(); });
  function boot() { if (/[?&]perf=1/.test(location.search) || get()) on(); }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
