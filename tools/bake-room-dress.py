#!/usr/bin/env python3
"""Fits the atrium dressing (pillars, wall screens, wall glow, recessed lights) to each room's real walls and writes room-dress.js.
Serve the repo (python3 -m http.server 8765), then: python3 tools/bake-room-dress.py [room ...]
Env: BASE, AFRAME (local aframe-v1.5.0.min.js), WAIT (seconds per room, default 45). Needs playwright. Rooms not named keep their data."""
import json, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'room-dress.js')
LAYOUT = json.load(open(os.path.join(ROOT, 'reference/atrium-kit/layout.json')))['rooms']

def rect(x0, z0, x1, z1): return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
# wall outline per room. circle = (cx, cz, r); radial = traced at that height from a centre; kit = layout.json polygon
ROOMS = {
    'bridge':   dict(radial=(0, -1, 4.2), screens=4),
    'lounge':   dict(circle=(0, 0, 9.0), screens=5),
    'media':    dict(circle=(0, 0, 9.2), screens=4),
    'holodeck': dict(poly=rect(-9, -9, 9, 9), screens=2, grid=True),
    'library':  dict(circle=(0, 0, 10.7), screens=0, tol=0.07),
    'core':     dict(circle=(0, 0, 10.35), screens=0),
    'quarters': dict(poly=rect(-5, -4, 5, 4.45), screens=2, space=3.2),
    'medbay':   dict(poly=rect(-4, -3.5, 4, 3.55), screens=2, space=2.8, glowLit=3, ceilTol=0.1),
    'xeno':     dict(kit='Xenobiology', screens=4),
    'mess':     dict(kit='Mess_Hall', screens=5),
    'maint':    dict(kit='Maintenance_Storage', screens=5),
    'firefly':  dict(kit='Firefly_Hangar', screens=6, space=4.6, ceilTol=0.1, inset=1.4),
}

JS = r"""(cfg) => {
const sc = AFRAME.scenes[0], S = sc.object3D, T = THREE; S.updateMatrixWorld(true);
// every visible triangle, in a 1 m grid on x/z; flag: 0 solid, 1 lit/screen/glass (nothing may be mounted over it)
const grid = new Map(), tris = [], v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], mi = new T.Matrix4(), mw = new T.Matrix4();
function skip(o) { for (let p = o; p; p = p.parent) { if (!p.visible && !(o.userData.wfBatched)) return true; if (/RoomDress|AmmoConsole_none/.test(p.name) || /^crew_/.test(p.name) || p.userData.wfPortal && false) return true; if (p.isCamera) return true; } return false; }
S.traverse(o => {
  if (!o.isMesh || o.isSkinnedMesh || skip(o)) return;
  const m = [].concat(o.material)[0]; if (!m || m.visible === false) return;
  if (m.transparent && (m.opacity < 0.3 || m.blending === T.AdditiveBlending)) return;
  let flag = (m.isMeshBasicMaterial || m.transparent || m.isShaderMaterial) ? 1 : 0;
  const g = o.geometry, P = g.attributes.position; if (!P) return; const I = g.index, n = I ? I.count : P.count;
  const count = o.isInstancedMesh ? o.count : 1; if (n / 3 * count > 400000) return;
  for (let k = 0; k < count; k++) {
    mw.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, mi); mw.multiply(mi); }
    for (let i = 0; i + 2 < n; i += 3) {
      for (let j = 0; j < 3; j++) { v[j].fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(mw); }
      const x0 = Math.floor(Math.min(v[0].x, v[1].x, v[2].x)), x1 = Math.floor(Math.max(v[0].x, v[1].x, v[2].x)), z0 = Math.floor(Math.min(v[0].z, v[1].z, v[2].z)), z1 = Math.floor(Math.max(v[0].z, v[1].z, v[2].z));
      if (x1 - x0 > 60 || z1 - z0 > 60) continue;
      const id = tris.length; tris.push([v[0].clone(), v[1].clone(), v[2].clone(), flag, m.uuid]);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const key = x + ',' + z; let a = grid.get(key); if (!a) grid.set(key, a = []); a.push(id); }
    }
  }
});
const ray = new T.Ray(), hp = new T.Vector3();
function cast(o, d, far) {
  ray.origin.copy(o); ray.direction.copy(d); const seen = new Set(); let best = null;
  for (let s = 0; s <= far + 0.5; s += 0.4) { const x = Math.floor(o.x + d.x * Math.min(s, far)), z = Math.floor(o.z + d.z * Math.min(s, far));
    const a = grid.get(x + ',' + z); if (!a) continue;
    for (const id of a) { if (seen.has(id)) continue; seen.add(id); const t = tris[id]; if (!ray.intersectTriangle(t[0], t[1], t[2], false, hp)) continue; const dist = hp.distanceTo(o); if (dist <= far && (!best || dist < best.d)) best = { d: dist, f: t[3], m: t[4] }; } }
  return best;
}
// outline
let poly = cfg.poly;
if (cfg.circle) { const [cx, cz, r] = cfg.circle; poly = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; poly.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); } }
if (cfg.radial) { const [cx, cz, y] = cfg.radial; poly = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, d = new T.Vector3(Math.sin(a), 0, Math.cos(a)), h = cast(new T.Vector3(cx, y, cz), d, 16); if (h) poly.push([cx + d.x * h.d, cz + d.z * h.d]); } }
let area = 0, len = 0; const segs = [];
for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.02) continue; let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; if (area < 0) { nx = -nx; nz = -nz; } segs.push({ a, b, L, nx, nz, s0: len }); len += L; }
function at(s) { s = ((s % len) + len) % len; let g = segs[segs.length - 1]; for (const q of segs) if (s < q.s0 + q.L) { g = q; break; } const k = (s - g.s0) / g.L; return { x: g.a[0] + (g.b[0] - g.a[0]) * k, z: g.a[1] + (g.b[1] - g.a[1]) * k, nx: g.nx, nz: g.nz }; }
const door = [];
const D = window.WAYFARER && WAYFARER.door && WAYFARER.door.PORTALS; const page = cfg.id;
if (D && D[page] && D[page].room) door.push([D[page].room.x, D[page].room.z]);
if (page === 'core') { door.push([0, 10.6], [0, -10.6]); }
S.traverse(o => { if (o.userData.wfPortal) { const p = new T.Vector3(); o.getWorldPosition(p); if (p.length() > 0.5) door.push([p.x, p.z]); } });
const kit = []; S.traverse(o => { if (/^AmmoConsole$|^Engineering_Console$|wall_service_terminal/.test(o.name)) { const p = new T.Vector3(); o.getWorldPosition(p); kit.push([p.x, p.z]); } });
const nearDoor = (x, z, r) => door.some(d => Math.hypot(x - d[0], z - d[1]) < r) || kit.some(d => Math.hypot(x - d[0], z - d[1]) < 1.2);
// is the wall under a footprint flat, solid, one surface and near the outline? returns the standoff (metres in front of the outline) or null
const REACH = 1.1;
function probe(s, us, ys, tol, oneMat, lit) {
  let lo = 1e9, hi = -1e9, mat = null, nlit = 0; const mid = at(s);
  for (const u of us) { const p = at(s + u); if (p.nx * mid.nx + p.nz * mid.nz < 0.96) return null;
    for (const y of ys) { const h = cast(new T.Vector3(p.x + p.nx * REACH, y, p.z + p.nz * REACH), new T.Vector3(-p.nx, 0, -p.nz), REACH + 0.5);
      if (!h) { if (!lit || ++nlit > lit) return null; continue; }   // a seam in the kit wall
      if (h.f && !cfg.grid && ++nlit > (lit || 0)) return null; const off = REACH - h.d; if (off < -0.45 || off > 0.4) return null; lo = Math.min(lo, off); hi = Math.max(hi, off);
      if (oneMat && !cfg.grid) { if (mat && mat !== h.m) return null; mat = h.m; } } }
  if (hi - lo > tol) return null; return { lo, hi };
}
function ceilAt(x, z) { const h = cast(new T.Vector3(x, 1.9, z), new T.Vector3(0, 1, 0), 5); return h && !h.f ? 1.9 + h.d : null; }
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const out = { p: [], s: [], g: [], l: [] }, used = [];
const free = (s, r) => used.every(q => { let d = Math.abs(((s - q[0]) % len + len) % len); d = Math.min(d, len - d); return d >= r + q[1]; });
const yawOf = p => Math.atan2(p.nx, p.nz);
const r3 = n => Math.round(n * 1000) / 1000;
const tol = cfg.tol || 0.05;
// 1. screens first (they need the biggest clean patch), spread round the room
const cand = [];
for (let s = 0; s < len; s += 0.2) { const p = at(s); if (nearDoor(p.x, p.z, 2.4)) continue; const q = probe(s, lin(-0.95, 0.95, 9), lin(1.15, 2.65, 7), tol, true); if (q) cand.push([s, q]); }
while (out.s.length < cfg.screens && cand.length) {
  let best = null, bd = -1;
  for (const c of cand) { if (!free(c[0], 1.0)) continue; let d = len; for (const q of used) { let e = Math.abs(c[0] - q[0]); e = Math.min(e, len - e); d = Math.min(d, e); } if (d > bd) { bd = d; best = c; } }
  if (!best || (used.length && bd < 3.2)) break;
  const p = at(best[0]), off = best[1].hi + 0.005; out.s.push([r3(p.x + p.nx * off), 1.9, r3(p.z + p.nz * off), r3(yawOf(p))]); used.push([best[0], 1.0]);
}
// 2. pillars at a steady spacing, nudged to the nearest clean spot
const space = cfg.space || 3.8, n = Math.max(1, Math.round(len / space));
for (let i = 0; i < n; i++) {
  const s0 = (i + 0.5) * len / n;
  for (let k = 0; k <= 12; k++) { const s = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2, p = at(s); if (!free(s, 0.5) || nearDoor(p.x, p.z, 2.1)) continue;
    const c = ceilAt(p.x + p.nx * 0.6, p.z + p.nz * 0.6), top = Math.min(c ? c - 0.04 : 3.4, 3.9); if (top < 2.4) continue;
    const q = probe(s, [-0.3, -0.15, 0, 0.15, 0.3], lin(0.12, top - 0.25, 9), 0.2, false, 8); if (!q || q.hi > 0.28) continue;
    const off = q.hi; out.p.push([r3(p.x + p.nx * off), r3(p.z + p.nz * off), r3(yawOf(p)), r3(top)]); used.push([s, 0.35]); break; }
}
// 3. glow bands along clean wall base (top band where the ceiling meets it)
for (let s = 0; s < len; s += 0.5) {
  const m = s + 0.25, p = at(m); if (nearDoor(p.x, p.z, 1.7)) continue;
  const q = probe(m, [-0.24, 0, 0.24], [0.2, 0.55, 0.95], cfg.glowLit ? 0.12 : tol, false, cfg.glowLit); if (!q) continue;
  const a = at(s + 0.001), b = at(s + 0.499), off = q.hi + 0.025, c = ceilAt(p.x + p.nx * 0.6, p.z + p.nz * 0.6);
  let top = 0; if (c && c < 4.9) { const t = probe(m, [-0.24, 0, 0.24], [c - 0.75, c - 0.35, c - 0.12], tol, false); if (t && Math.abs(t.hi - q.hi) < 0.04) top = r3(c - 0.02); }
  out.g.push([r3(a.x + a.nx * off), r3(a.z + a.nz * off), r3(b.x + b.nx * off), r3(b.z + b.nz * off), top]);
}
// 4. recessed lights in the ceiling just inside the walls
const ln = Math.max(4, Math.round(len / 2.4));
for (let i = 0; i < ln; i++) {
  const p = at((i + 0.5) * len / ln), x = p.x + p.nx * (cfg.inset || 0.75), z = p.z + p.nz * (cfg.inset || 0.75), c = ceilAt(x, z); if (!c || c > 5.6 || c < 2.4) continue;
  if ([[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(o => { const d = ceilAt(x + o[0], z + o[1]); return d && Math.abs(d - c) < (cfg.ceilTol || 0.03); })) out.l.push([r3(x), r3(c), r3(z)]);
}
return { out, tris: tris.length, len: +len.toFixed(1), doors: door.length };
}"""

def load():
    if not os.path.exists(OUT): return {}
    m = re.search(r'/\*DATA\*/(.*?)/\*END\*/', open(OUT).read(), re.S)
    return json.loads(m.group(1)) if m else {}

def save(data):
    rows = ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(data[k], separators=(',', ':'))) for k in sorted(data))
    open(OUT, 'w').write("// SS Wayfarer — room dressing placements (step 10). GENERATED by tools/bake-room-dress.py: re-run it after a room's walls change.\n"
        "// Load after wayfarer-core.js. Builds this page's pillars, wall glow, recessed lights and live screens (WF_CORE.dressRoom).\n"
        "(function () {\n  var DATA = /*DATA*/{\n" + rows + "\n}/*END*/;\n"
        "  var page = (location.pathname.split('/').pop() || '').replace(/\\.html$/, ''), d = DATA[page]; window.WF_DRESS = DATA;\n"
        "  if (!d || /[?&]nodress/.test(location.search)) return;\n"
        "  var sc = document.querySelector('a-scene'), go = function () { window.WF_CORE.dressRoom(sc.object3D, d); };\n"
        "  if (!sc) document.addEventListener('DOMContentLoaded', function () { sc = document.querySelector('a-scene'); if (sc.hasLoaded) go(); else sc.addEventListener('loaded', go); });\n"
        "  else if (sc.hasLoaded) go(); else sc.addEventListener('loaded', go);\n})();\n")

data = load()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for room in (sys.argv[1:] or ROOMS):
        cfg = dict(ROOMS[room], id=room)
        if 'kit' in cfg: cfg['poly'] = LAYOUT[cfg['kit']]['polygon']
        c = b.new_context(viewport={'width': 390, 'height': 600})
        if os.environ.get('AFRAME'): c.route('**/aframe.min.js', lambda r: r.fulfill(path=os.environ['AFRAME'], content_type='application/javascript'))
        q = c.new_page(); q.set_default_timeout(400000)
        q.goto(os.environ.get('BASE', 'http://127.0.0.1:8765/') + room + '.html?capture=1&nodress=1', wait_until='domcontentloaded', timeout=200000)
        q.wait_for_timeout(int(os.environ.get('WAIT', 45)) * 1000)
        r = q.evaluate(JS, cfg); data[room] = r['out']; save(data)
        print(room, 'tris', r['tris'], 'outline', r['len'], 'doors', r['doors'], {k: len(v) for k, v in r['out'].items()}, flush=True)
        c.close()
