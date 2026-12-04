// Top-down orthographic look-test render of one room (Bridge first).
//   node tools/render-room-top.js bridge   → /tmp/map-test/bridge-top.png
// Needs: python3 -m http.server 8765 in the repo, AF=<aframe-v1.5.0.min.js>.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const AF = process.env.AF || '/tmp/af/package/dist/aframe-v1.5.0.min.js';
const CFG = {   // y0 floor height, hide = hide objects whose centre is above this, wait = ms
  bridge: { n: 'COMMAND BRIDGE', hide: 3.0 }, holodeck: { n: 'HOLODECK', hide: 3.0 }, lounge: { n: 'CREW LOUNGE', hide: 3.0 },
  media: { n: 'MEDIA NEXUS', hide: 3.0 }, library: { n: 'LIBRARY', hide: 4.5, wait: 20000 }, quarters: { n: "CAPTAIN'S QUARTERS", hide: 2.6 },
  index: { n: 'UPPER ATRIUM', atrium: 1, hide: 2.9, wait: 22000, PPM: 24 }, 'index-lower': { page: 'index', n: 'LOWER ATRIUM', atrium: 1, y0: -5.95, hide: -2.5, wait: 22000, PPM: 24 },
  firefly: { n: 'FIREFLY HANGAR', hide: 3.4, clip: 3.2, wait: 16000 }, medbay: { n: 'MEDBAY', hide: 2.6 }, mess: { n: 'MESS HALL', hide: 2.9, clip: 2.7 },
  xeno: { n: 'XENOBIOLOGY', hide: 2.9, clip: 2.7 }, maint: { n: 'MAINTENANCE', hide: 2.9, clip: 2.7 }, core: { n: 'THE CORE / ENGINE ROOM', hide: 9.0, wait: 18000 }
};
const ROOMS = (process.argv[2] || 'bridge').split(',');
const PPM = +(process.env.PPM || 60);          // pixels per metre
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync('/tmp/map-test', { recursive: true });
  for (const room of ROOMS) {
    const C = CFG[room]; if (!C) { console.log('no config', room); continue; }
    const p = await b.newPage({ viewport: { width: 800, height: 600 } });
    await p.route('**/aframe.io/**', r => r.fulfill({ path: AF }));
    p.on('pageerror', e => console.log(room, 'page error:', e.message));
    await p.goto(BASE + (C.page || room) + '.html?capture=1'); await p.waitForTimeout(+process.env.WAIT * 1000 || C.wait || 12000);
    const LAY = JSON.parse(fs.readFileSync('reference/atrium-kit/layout.json'));
    const out = await p.evaluate(({ C, PPM0, LAY }) => {
      const PPM = C.PPM || PPM0, y0 = C.y0 || 0;
      const sc = document.querySelector('a-scene'), THREE = window.THREE, R = sc.renderer, scene = sc.object3D;
      scene.updateMatrixWorld(true);
      // 1) hull: WAYFARER.bounds if the page has one, else convex hull of the floor-level geometry
      let bnd = window.WAYFARER.bounds && window.WAYFARER.bounds.length > 2 && window.WAYFARER.bounds.length < 400 ? window.WAYFARER.bounds.map(q => [q[0], q[1]]) : null;
      if (!bnd) {
        const pts = [];
        scene.traverse(o => { if (!o.isMesh || !o.geometry || !o.visible) return; const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty()) return;
          const s2 = bb.getSize(new THREE.Vector3()); if (bb.max.y > y0 + 0.5 || bb.min.y < y0 - 0.4 || s2.x < 1.5 || s2.z < 1.5 || s2.x > 150) return;
          const pa = o.geometry.attributes.position, v = new THREE.Vector3(), st = Math.max(1, Math.floor(pa.count / 400));
          for (let i = 0; i < pa.count; i += st) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.z]); } });
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
        pts.forEach(q => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
        pts.slice().reverse().forEach(q => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
        bnd = lo.slice(0, -1).concat(up.slice(0, -1));
      }
      let hole = null; if (C.atrium) { bnd = LAY.corridor.outerPolygon.map(q => [q[0], q[1]]); if (!C.y0) hole = LAY.corridor.upperOpening.map(q => [q[0], q[1]]); }
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; bnd.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
      if (C.atrium) { z1 = Math.max(z1, 53); x0 = Math.min(x0, -17); x1 = Math.max(x1, 17); }
      const pad = 1.4; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad + 1.2;
      const W = Math.round((x1 - x0) * PPM), H = Math.round((z1 - z0) * PPM);
      // 2) hide ceiling + overhead + effects
      let hidden = 0;
      scene.traverse(o => { if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return; if (!o.visible) return;
        const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty()) return; const cy = (bb.min.y + bb.max.y) / 2;
        if (cy > C.hide || o.isPoints || o.isSprite) { o.visible = false; hidden++; } });
      const cam = new THREE.OrthographicCamera(-(x1 - x0) / 2, (x1 - x0) / 2, (z1 - z0) / 2, -(z1 - z0) / 2, 0.1, 80);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; cam.position.set(cx, y0 + 30, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, y0, cz); cam.updateMatrixWorld(true);
      R.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), C.clip || C.hide)];   // slices off merged ceilings that share a mesh with the walls
      const fill = new THREE.HemisphereLight(0xdcecff, 0x404858, +PPM0 && 1.6); scene.add(fill);   // map-only fill light: the dark interiors must stay readable from above
      R.setPixelRatio(1); R.setSize(W, H, false); scene.background = null; R.setClearColor(0x0a1428, 1); R.render(scene, cam);
      const c3 = document.createElement('canvas'); c3.width = W; c3.height = H; c3.getContext('2d').drawImage(R.domElement, 0, 0);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const X = x => (x - x0) * PPM, Z = z => (z - z0) * PPM;
      g.fillStyle = '#071226'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(70,140,200,.10)'; g.lineWidth = 1;
      for (let x = Math.ceil(x0); x < x1; x++) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); } for (let z = Math.ceil(z0); z < z1; z++) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke(); }
      const path = () => { g.beginPath(); bnd.forEach((q, i) => i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))); g.closePath(); };
      g.save(); path(); g.clip(); g.drawImage(c3, 0, 0); g.restore(); g.lineJoin = 'round';
      g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24; path(); g.lineWidth = 0.5 * PPM; g.strokeStyle = '#2a3038'; g.stroke(); g.restore();
      path(); g.lineWidth = 0.5 * PPM; g.strokeStyle = '#262c34'; g.stroke();
      g.save(); path(); g.lineWidth = 3; g.strokeStyle = '#b87040'; g.shadowColor = 'rgba(255,150,70,.6)'; g.shadowBlur = 8; g.stroke(); g.restore();
      g.font = '600 16px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillStyle = '#9fe8ff'; g.fillText(C.n, W / 2, H - 14);
      g.font = '11px ui-monospace, Menlo, monospace'; g.fillStyle = '#6fb4d0'; g.fillText('BOW ▲', W / 2, 16);
      // transparent layer for the deck assembler: 3D floor clipped to the room outline + wall band, no grid / labels
      const l = document.createElement('canvas'); l.width = W; l.height = H; const k = l.getContext('2d'); k.lineJoin = 'round';
      const lp = pts => { k.beginPath(); pts.forEach((q, i) => i ? k.lineTo(X(q[0]), Z(q[1])) : k.moveTo(X(q[0]), Z(q[1]))); k.closePath(); };
      k.save(); lp(bnd); k.restore();
      k.save(); k.beginPath(); bnd.forEach((q, i) => i ? k.lineTo(X(q[0]), Z(q[1])) : k.moveTo(X(q[0]), Z(q[1]))); k.closePath();
      if (hole) { hole.forEach((q, i) => i ? k.lineTo(X(q[0]), Z(q[1])) : k.moveTo(X(q[0]), Z(q[1]))); k.closePath(); } k.clip('evenodd'); k.drawImage(c3, 0, 0); k.restore();
      if (C.atrium) {   // stair shaft = annulus round the Library / Core wall, centre (0,36)
        const ri = C.y0 ? 9.4 : 10.2, ro = 16.05, cc = (r, a) => { for (let i = 0; i <= 96; i++) { const t = i / 96 * Math.PI * 2; k[i ? 'lineTo' : 'moveTo'](X(Math.sin(t) * r), Z(36 + Math.cos(t) * r * a)); } k.closePath(); };
        k.save(); k.beginPath(); cc(ro, 1); cc(ri, 1); k.clip('evenodd'); k.drawImage(c3, 0, 0); k.restore();
        [ro, ri].forEach(r => { k.save(); k.beginPath(); cc(r, 1); k.lineWidth = 0.45 * PPM; k.strokeStyle = '#262c34'; k.stroke(); k.lineWidth = 3; k.strokeStyle = '#b87040'; k.stroke(); k.restore(); });
      }
      k.lineJoin = 'round'; [bnd].concat(hole ? [hole] : []).forEach(pp => { k.save(); lp(pp); k.lineWidth = 0.45 * PPM; k.strokeStyle = '#262c34'; k.stroke(); lp(pp); k.lineWidth = 3; k.strokeStyle = '#b87040'; k.stroke(); k.restore(); });
      return { url: c.toDataURL('image/png'), layer: l.toDataURL('image/png'), meta: { x0, z0, x1, z1, PPM, W, H, bnd }, W, H, hidden, nb: bnd.length };
    }, { C, PPM0: PPM, LAY });
    fs.writeFileSync('/tmp/map-test/' + room + '-top.png', Buffer.from(out.url.split(',')[1], 'base64'));
    fs.writeFileSync('/tmp/map-test/' + room + '-layer.png', Buffer.from(out.layer.split(',')[1], 'base64')); fs.writeFileSync('/tmp/map-test/' + room + '-meta.json', JSON.stringify(out.meta));
    console.log(room, out.W + 'x' + out.H, 'hidden', out.hidden, 'hull pts', out.nb);
    await p.close();
  }
  await b.close();
})();
