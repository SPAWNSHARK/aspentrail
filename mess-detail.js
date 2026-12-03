// SS Wayfarer — MESS HALL detail pass (Dec 3, user: "Mess Hall design"). Ship coordinates (kit room page): x 2.5…14.2, z −24…−1, floor y 0.
// Adds a lit galley menu screen, pendant lamps, a glowing floor ring under the dining area, a starboard space window and a fill light.
// All visual: MeshBasic / canvas, no collision.
(function () {
  function build(sc) {
    var T = window.THREE, root = sc.object3D;
    if (root.getObjectByName('MessDetail')) return;
    var g = new T.Group(); g.name = 'MessDetail'; g.userData.v8Skip = true; g.userData.noCollide = true; g.userData.wfPortal = false;
    function basic(hex, o) { var m = new T.MeshBasicMaterial(Object.assign({ color: hex, toneMapped: false }, o || {})); m.userData.rpDone = true; m.userData.v8Skip = true; return m; }
    function tex(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
    // 1 — galley menu screen above the replicator (wall z −18.2 facing +z)
    var menu = tex(512, 192, function (x, w, h) {
      x.fillStyle = '#06121c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4fa8d0'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10);
      x.fillStyle = '#9fdcf5'; x.font = '600 24px system-ui'; x.fillText('GALLEY  ·  TODAY', 24, 40);
      x.fillStyle = '#e8f6ff'; x.font = '500 22px system-ui';
      ['Dune-grain stew', 'Auralis kelp noodles', 'Mycelion spore bread', 'Hive-honey tea'].forEach(function (s, i) { x.fillText(s, 24, 80 + i * 28); x.fillStyle = '#4fa8d0'; x.fillRect(w - 120, 66 + i * 28, 90 * (0.5 + 0.12 * ((i * 3) % 4)), 6); x.fillStyle = '#e8f6ff'; });
    });
    var scr = new T.Mesh(new T.PlaneGeometry(3.0, 1.125), basic(0xffffff, { map: menu })); scr.position.set(8.6, 2.95, -17.9); g.add(scr);
    var bez = new T.Mesh(new T.PlaneGeometry(3.12, 1.245), basic(0x10161c)); bez.position.set(8.6, 2.95, -17.92); g.add(bez);
    // 2 — counter front light line
    var cl = new T.Mesh(new T.BoxGeometry(4.2, 0.03, 0.03), basic(0x7fd4ff)); cl.position.set(8.6, 1.08, -17.15); g.add(cl);
    // 3 — floor ring under the dining area + pendant lamps
    var cx = 9, cz = -9;
    var ring = new T.Mesh(new T.RingGeometry(3.3, 3.4, 96), basic(0x5fb8e0, { transparent: true, opacity: 0.8, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.02, cz); g.add(ring);
    var ring2 = new T.Mesh(new T.RingGeometry(2.4, 2.44, 96), basic(0x3f86ad, { transparent: true, opacity: 0.6, side: T.DoubleSide })); ring2.rotation.x = -Math.PI / 2; ring2.position.set(cx, 0.02, cz); g.add(ring2);
    [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].forEach(function (p) {
      var x = cx + p[0], z = cz + p[1];
      var cord = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.1, 6), basic(0x2a3138)); cord.position.set(x, 4.15, z); g.add(cord);
      var shade = new T.Mesh(new T.CylinderGeometry(0.16, 0.42, 0.22, 24, 1, true), basic(0x1e252b, { side: T.DoubleSide })); shade.position.set(x, 3.52, z); g.add(shade);
      var glow = new T.Mesh(new T.CircleGeometry(0.34, 24), basic(0xcdeeff)); glow.rotation.x = Math.PI / 2; glow.position.set(x, 3.41, z); g.add(glow);
      var halo = new T.Mesh(new T.CircleGeometry(0.9, 24), basic(0x6fb8dc, { transparent: true, opacity: 0.18, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.set(x, 0.03, z); g.add(halo);
    });
    // 4 — starboard space window (east wall x ≈ 11.95, facing −x)
    var win = tex(512, 256, function (x, w, h) {
      var gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#02040c'); gr.addColorStop(1, '#0a1230'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1 + (Math.random() < 0.1), 1 + (Math.random() < 0.1)); }
      var pg = x.createRadialGradient(380, 150, 4, 380, 150, 70); pg.addColorStop(0, '#9fd8ff'); pg.addColorStop(0.7, '#2f6fa8'); pg.addColorStop(1, 'rgba(20,60,110,0)'); x.fillStyle = pg; x.beginPath(); x.arc(380, 150, 70, 0, 7); x.fill();
    });
    var wp = new T.Mesh(new T.PlaneGeometry(3.6, 1.5), basic(0xffffff, { map: win })); wp.rotation.y = -Math.PI / 2; wp.position.set(11.7, 2.3, -5.6); g.add(wp);
    var fr = new T.Mesh(new T.PlaneGeometry(3.78, 1.68), basic(0x10161c)); fr.rotation.y = -Math.PI / 2; fr.position.set(11.72, 2.3, -5.6); g.add(fr);
    var wl = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 3.78), basic(0x7fd4ff)); wl.position.set(11.68, 1.5, -5.6); g.add(wl);
    // 5 — fill light so the room is not a black box (cool, soft)
    var pl = new T.PointLight(0xbfe4ff, 1.4, 16, 1.6); pl.position.set(9, 3.6, -10); pl.castShadow = false; pl.userData.cabBase = undefined; g.add(pl);
    root.add(g);
  }
  AFRAME.registerComponent('wf-mess-detail', { init: function () { var sc = this.el; setTimeout(function () { try { build(sc); } catch (e) { console.warn('MESSDETAIL', e); } }, 7000); } });
  document.addEventListener('DOMContentLoaded', function () { var s = document.querySelector('a-scene'); if (s && !s.hasAttribute('wf-mess-detail')) s.setAttribute('wf-mess-detail', ''); });
})();
