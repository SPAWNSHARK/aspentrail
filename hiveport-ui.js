// HIVEPORT UI (Dec 4) — the station's own signs, screens and zone banner. All new signs share one texture atlas and one mesh
// (one draw call). Panel styling lives in hiveport-ui.css. Station page only.
(function () {
  'use strict';
  var THREE = AFRAME.THREE, AMBER = '#ffb34d', VIOLET = '#b253ff', MINT = '#9fffb8', FONT = 'ui-rounded, -apple-system, Helvetica, sans-serif';
  var ZONES = {
    nexus: ['THE NEXUS', 'Resin Spire bar · holo stage', AMBER], private_suites: ['PRIVATE SUITES', 'rest cells', VIOLET], trade_lounge: ['TRADE LOUNGE', 'three traders · west wall', MINT],
    lounge_pods: ['LOUNGE PODS', 'sink in and talk', '#ff9ad0'], dining: ['FEEDING HALL', 'eat among the hive', AMBER], service: ['SERVICE DECK', 'hive workers', '#9fb8ff'],
    detox: ['DETOX', 'clear your head', MINT], gaming: ['THE COMB', 'games of chance', '#ff7ad0'], quiet_lounge: ['QUIET LOUNGE', 'lower your voice', VIOLET]
  };
  function hex(x, cx, cy, r) { x.beginPath(); for (var k = 0; k <= 6; k++) { var a = k / 6 * Math.PI * 2; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
  function shell(x, w, h, col) {   // resin plate: notched corners, double edge, faint comb
    function path(i) { var c = 30; x.beginPath(); x.moveTo(i + c, i); x.lineTo(w - i - 6, i); x.lineTo(w - i, i + 6); x.lineTo(w - i, h - i - c); x.lineTo(w - i - c, h - i); x.lineTo(i + 6, h - i); x.lineTo(i, h - i - 6); x.lineTo(i, i + c); x.closePath(); }
    var g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#24142f'); g.addColorStop(1, '#08100b'); path(3); x.fillStyle = g; x.fill();
    x.save(); x.clip(); x.strokeStyle = 'rgba(255,179,77,.11)'; x.lineWidth = 2; for (var i = 0; i < w / 33 + 1; i++) for (var j = 0; j < h / 38 + 1; j++) { hex(x, i * 33, j * 38 + (i % 2) * 19, 21); x.stroke(); } x.restore();
    path(3); x.strokeStyle = col; x.lineWidth = 4; x.shadowColor = col; x.shadowBlur = 10; x.stroke(); x.shadowBlur = 0; path(11); x.strokeStyle = 'rgba(178,83,255,.6)'; x.lineWidth = 2; x.stroke();
  }
  function fit(x, text, px, weight, maxW) { do { x.font = weight + ' ' + px + 'px ' + FONT; px -= 2; } while (x.measureText(text).width > maxW && px > 12); }
  function plate(x, w, h, title, sub, col) {
    shell(x, w, h, col); x.textAlign = 'center'; x.textBaseline = 'middle';
    fit(x, title, Math.round(h * 0.38), '800', w - 120); x.fillStyle = '#fff6e8'; x.shadowColor = col; x.shadowBlur = 18; x.fillText(title, w / 2, h * 0.4); x.shadowBlur = 0;
    fit(x, sub, Math.round(h * 0.19), '600', w - 100); x.fillStyle = col; x.fillText(sub, w / 2, h * 0.73);
    x.fillStyle = col; [34, w - 34].forEach(function (cx) { hex(x, cx, h / 2, 11); x.fill(); });
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function texture(c) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function plateTexture(w, h, title, sub, col) { var c = canvas(w, h); plate(c.getContext('2d'), w, h, title, sub, col); return texture(c); }

  function directory(x, S, L) {   // floor plan from layout.json
    shell(x, S, S, AMBER); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffcf8a'; x.font = '800 34px ' + FONT; x.fillText('HIVEPORT DIRECTORY', S / 2, 48);
    var b = L.bounds, k = (S - 44) / (b[2] - b[0]), ox = 22, oy = 108;
    L.rooms.forEach(function (r) {
      var q = r.bounds, Z = ZONES[r.id] || [r.id.toUpperCase(), '', AMBER], X = ox + (q[0] - b[0]) * k, Y = oy + (q[1] - b[1]) * k * 1.5, w = (q[2] - q[0]) * k, h = (q[3] - q[1]) * k * 1.5;
      x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(X + 2, Y + 2, w - 4, h - 4); x.strokeStyle = Z[2]; x.lineWidth = 2; x.strokeRect(X + 2, Y + 2, w - 4, h - 4);
      var words = r.id === 'nexus' ? ['THE NEXUS'] : Z[0].split(' '); x.fillStyle = '#fff6e8'; words.forEach(function (t, i) { fit(x, t, r.id === 'nexus' ? 28 : 18, '700', w - 12); x.fillText(t, X + w / 2, Y + h / 2 + (i - (words.length - 1) / 2) * 20); });
    });
    var hx = ox + (0 - b[0]) * k, hy = oy + (20 - b[1]) * k * 1.5; x.fillStyle = MINT; x.shadowColor = MINT; x.shadowBlur = 14; hex(x, hx, hy, 10); x.fill(); x.shadowBlur = 0; x.font = '700 18px ' + FONT; x.fillText('YOU ARE HERE', hx, hy - 24);
    x.fillStyle = '#d9c8ea'; x.font = '600 20px ' + FONT; x.fillText('traders: west  ·  games: east  ·  airlock: behind you', S / 2, S - 30);
  }

  function build(scene, L) {
    var AW = 1024, AH = 2048, atlas = canvas(AW, AH), x = atlas.getContext('2d'), pos = [], uv = [], slot = 0;
    function quad(px, py, pw, ph, wm, hm, at, yaw) {
      var m = new THREE.Matrix4().makeRotationY(yaw).setPosition(at[0], at[1], at[2]), u0 = px / AW, u1 = (px + pw) / AW, v1 = 1 - py / AH, v0 = 1 - (py + ph) / AH;
      [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, -1, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]].forEach(function (c) { var v = new THREE.Vector3(c[0] * wm / 2, c[1] * hm / 2, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(c[2], c[3]); });
    }
    function sign(title, sub, col, places, wm) {
      var px = (slot % 2) * 512, py = Math.floor(slot / 2) * 128; slot++;
      x.save(); x.translate(px, py); plate(x, 512, 128, title, sub, col); x.restore();
      places.forEach(function (p) { quad(px, py, 512, 128, wm, wm / 4, p[0], p[1]); });
    }
    L.rooms.forEach(function (r) {   // a sign over each side room's doorway; the way back to the nexus on its other face
      if (r.id === 'nexus') return; var q = r.bounds, side = q[0] < 0 ? -1 : 1, z = (q[1] + q[3]) / 2, Z = ZONES[r.id]; if (!Z) return;
      sign(Z[0], Z[1], Z[2], [[[side * 21.72, 4.3, z], -side * Math.PI / 2]], 4.2);
    });
    sign('THE NEXUS', 'bar · stage · airlock', AMBER, [-16.5, -5.5, 5.5, 16.5].reduce(function (a, z) { return a.concat([[[-22.28, 4.3, z], -Math.PI / 2], [[22.28, 4.3, z], Math.PI / 2]]); }, []), 3.4);
    sign('THE RESIN SPIRE', 'tap the bartender to order', AMBER, [[[0, 4.9, 9.2], 0]], 5.2);
    sign('HOLO STAGE', 'live every cycle · step up and dance', VIOLET, [[[0, 5.6, -18.6], 0]], 6.4);
    sign('AIRLOCK', 'SS WAYFARER', MINT, [[[0, 4.3, 21.28], Math.PI]], 3.0);
    sign('HIVE CONTRACTS', 'tap to see today’s jobs', AMBER, [[[-4.2, 2.82, 21.38], Math.PI]], 2.2);
    sign('OPEN CONTRACTS', 'hauling · bounties · courier', MINT, [[[-4.2, 1.75, 21.38], Math.PI]], 1.7);
    var dy = 1280, S = 512; x.save(); x.translate(0, dy); directory(x, S, L); x.restore(); quad(0, dy, S, S, 2.5, 2.5, [8.2, 2.1, 21.45], Math.PI);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere();
    var mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texture(atlas), transparent: true, alphaTest: 0.05, toneMapped: false })); mesh.name = 'HiveSigns'; mesh.userData.noCollide = true; mesh.raycast = function () {}; scene.add(mesh);
    banner(L);
  }

  function banner(L) {   // names the zone you walk into
    var el = document.createElement('div'); el.id = 'hive-zone'; el.setAttribute('role', 'status'); el.innerHTML = '<b></b><span></span>'; document.body.appendChild(el);
    var cur = '', timer = 0, v = new THREE.Vector3();
    setInterval(function () {
      var sc = document.querySelector('a-scene'); if (!sc || !sc.camera || document.getElementById('loading').style.opacity !== '0') return; sc.camera.getWorldPosition(v);
      var r = L.rooms.filter(function (q) { var b = q.bounds; return v.x >= b[0] && v.x < b[2] && v.z >= b[1] && v.z < b[3]; })[0]; if (!r || r.id === cur) return; cur = r.id;
      var Z = ZONES[cur] || [cur.toUpperCase(), '']; el.firstChild.textContent = Z[0]; el.lastChild.textContent = Z[1]; el.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () { el.classList.remove('on'); }, 3200);
    }, 350);
  }
  window.WF_HUI = { build: build, plateTexture: plateTexture, zones: ZONES };
}());
