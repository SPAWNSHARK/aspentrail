/* LAUNCH CINEMATIC (Dec 2): exterior view — the Wayfarer's bow jaw opens, the Firefly rides the jaw lip, shoots off, the jaw closes. */
(function () {
  var O = new THREE.Vector3(0, 600, 0);   // the exterior scene lives far above the hangar
  var loader = null, cache = {};
  function load(url) { return cache[url] || (cache[url] = new Promise(function (res, rej) { (loader = loader || new THREE.GLTFLoader()).load(url, res, null, rej); })); }
  function copperize(root, isShip) {
    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return; var ms = [].concat(o.material);
      ms.forEach(function (m) {
        if (!m.color) return; var n = (m.name || '').toLowerCase();
        if (/^copper|bronze|edge/.test(n)) { m.color.setHex(n === 'copper' || n === 'bronze' ? 0xb4784c : 0xc89a68); m.metalness = 0.82; m.roughness = 0.4; m.envMapIntensity = 1; }
        else if (/steel|titanium|silver|seam/.test(n)) { m.color.setHex(0x4a525a); m.metalness = 0.85; m.roughness = 0.38; }
        else if (/glass|canopy|teal|cyan|blue/.test(n)) { m.color.setHex(0x0e2a3a); m.metalness = 0.2; m.roughness = 0.1; if (m.emissive) m.emissive.setHex(0x1a6f95); m.emissiveIntensity = 0.7; }
        else if (/amber/.test(n)) { if (m.emissive) m.emissive.setHex(0xffb060); m.emissiveIntensity = 1.2; }
        m.needsUpdate = true;
      });
    });
  }

  /* procedural riveted copper plating, triplanar in object metres (the exterior GLB's baked texture is unusable) */
  function platingShader(m) {
    m.map = null; m.color.setHex(0xffffff); m.metalness = 0.6; m.roughness = 0.55;
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP; varying vec3 vON;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec4 plate(vec2 uv, vec2 sz){
  vec2 c = floor(uv/sz), f = fract(uv/sz); float r = h21(c);
  vec2 e = min(f, 1.-f) * sz; float seam = 1. - smoothstep(0.0, 0.09, min(e.x, e.y));
  float rv = 1. - smoothstep(0.06, 0.11, length(e - vec2(0.28)) );  /* corner rivets */
  vec3 base = mix(vec3(0.26,0.11,0.05), vec3(0.66,0.34,0.16), 0.35 + 0.55*r);
  base *= 0.82 + 0.3 * vn(uv*1.3);
  base = mix(base, vec3(0.16,0.34,0.30), smoothstep(0.62,0.9,vn(uv*0.55+c)) * (1.-f.y) * 0.5 * step(0.55, r));   /* verdigris runs */
  base = mix(base, base*0.35, seam); base += rv * vec3(0.35,0.2,0.1);
  return vec4(base, seam);
}`).replace('#include <map_fragment>', `
vec3 nn = pow(abs(normalize(vON)), vec3(6.)); nn /= (nn.x+nn.y+nn.z);
vec4 px = plate(vOP.zy, vec2(3.4,2.2)), py = plate(vOP.xz, vec2(3.4,3.4)), pz = plate(vOP.xy, vec2(3.4,2.2));
vec4 pl = px*nn.x + py*nn.y + pz*nn.z; diffuseColor.rgb = pl.rgb;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.34, 0.78, pl.a + 0.25*vn(vOP.xz*0.8));');
    };
    m.needsUpdate = true;
  }
  function makeEnv(renderer) {
    var sc = new THREE.Scene(), c = document.createElement('canvas'); c.width = 8; c.height = 256; var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#c9bba8'); g.addColorStop(.38, '#fff1dc'); g.addColorStop(.5, '#6d5a4a'); g.addColorStop(1, '#10151c'); x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    var t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; else if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
    var key = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); key.position.set(30, 25, 25); sc.add(key);
    var pm = new THREE.PMREMGenerator(renderer), r = pm.fromScene(sc, 0.02); pm.dispose(); return r.texture; }
  function applyEnv(root, env) { root.traverse(function (o) { if (!o.isMesh) return; [].concat(o.material).forEach(function (m) { if (m && m.isMeshStandardMaterial) { m.envMap = env; m.envMapIntensity = 0.6; m.needsUpdate = true; } }); }); }
  function stars(g) { var n = 2500, p = new Float32Array(n * 3); for (var i = 0; i < n; i++) { var u = Math.random() * 2 - 1, t = Math.random() * 6.283, q = Math.sqrt(1 - u * u), r = 3000; p.set([q * Math.cos(t) * r, u * r, q * Math.sin(t) * r], i * 3); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe6eeff, size: 2, sizeAttenuation: false, fog: false }))); }
  function plume(len, w) { var c = document.createElement('canvas'); c.width = 64; c.height = 256; var x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.15, 'rgba(120,200,255,.9)'); gr.addColorStop(1, 'rgba(40,100,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.geometry.translate(0, -len / 2, 0); return m; }
  window.WF_LAUNCHCINE = {
    /* debug handle */ O: O,
    run: function (sc, opts) {
      opts = opts || {}; var self = this, scene = sc.object3D, cam = sc.camera, camEl = document.getElementById('cam'), rig = document.getElementById('player');
      return Promise.all([load('models/atrium/Wayfarer_Exterior_Mobile_Animated_Jaw.glb'), load('models/atrium/Firefly_WF01_Mobile.glb')]).then(function (R) {
        scene.fog = null; var G = new THREE.Group(); G.position.copy(O); scene.add(G); stars(G);
        var env = makeEnv(sc.renderer), hull = R[0].scene; hull.traverse(function (o) { if (o.isMesh) [].concat(o.material).forEach(function (m) { if (m && m.isMeshStandardMaterial) platingShader(m); }); }); applyEnv(hull, env); G.add(hull);
        var ff = R[1].scene.clone(true); copperize(ff, true); applyEnv(ff, env); G.add(ff);
        var sun = new THREE.DirectionalLight(0xffe2c0, 1.7); sun.position.set(90, 70, 120); G.add(sun); G.add(sun.target); G.add(new THREE.HemisphereLight(0x8fb4ff, 0x2a1a10, 0.7));
        var planet = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshStandardMaterial({ color: 0x3a6fa0, roughness: 0.9 })); planet.position.set(-900, -1400, -1200); G.add(planet);
        var jaw = new THREE.AnimationMixer(hull), jo = THREE.AnimationClip.findByName(R[0].animations, 'Jaw_Open'), jc = THREE.AnimationClip.findByName(R[0].animations, 'Jaw_Close');
        var ao = jaw.clipAction(jo); ao.setLoop(THREE.LoopOnce); ao.clampWhenFinished = true; var ac = jaw.clipAction(jc); ac.setLoop(THREE.LoopOnce); ac.clampWhenFinished = true;
        G.traverse(function (o) { o.userData.wfPortal = true; o.userData.noCollide = true; if (o.isMesh) [].concat(o.material).forEach(function (m) { if (m) { m.userData.v8Skip = true; m.userData.rpDone = true; m.userData.ffd = true; } }); });
        var hinge = hull.getObjectByName('Wayfarer_Lower_Jaw_Hinge') || hull;
        var bb = new THREE.Box3().setFromObject(ff), sz = bb.getSize(new THREE.Vector3()), k = 15 / Math.max(sz.x, sz.z); ff.scale.setScalar(k); ff.updateMatrixWorld(true);
        var bb2 = new THREE.Box3().setFromObject(ff), c2 = bb2.getCenter(new THREE.Vector3()); ff.userData.off = new THREE.Vector3(c2.x - ff.position.x, bb2.min.y - ff.position.y, c2.z - ff.position.z);
        hinge.add(ff); ff.position.set(-ff.userData.off.x, 0.4 - ff.userData.off.y, -15 - ff.userData.off.z); ff.rotation.set(0, 0, 0);   /* sits on the jaw lip, nose toward the bow (-Z) */
        var pl = plume(30, 5.5); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 1.6, 8.5); ff.add(pl); pl.visible = false;
        var pl2 = pl.clone(); pl2.rotation.z = Math.PI / 2; ff.add(pl2); pl2.visible = false;
        var plight = new THREE.PointLight(0x8fd0ff, 0, 50); plight.position.set(0, 1.6, 8); ff.add(plight);
        var ce = document.createElement('a-entity'); ce.setAttribute('camera', 'active: true; near: 0.5; far: 9000; fov: 62'); sc.appendChild(ce);
        document.body.classList.add('wf-cine');
        var st = { G: G, hull: hull, hinge: hinge, ff: ff, jaw: jaw, ao: ao, ac: ac, pl: pl, pl2: pl2, plight: plight, t: 0, ce: ce, done: false, opts: opts, detached: false, closing: false, v: 0, jo: jo.duration, jc: jc.duration };
        ao.play(); ao.paused = true; ao.time = 0; jaw.update(0);
        self.st = st; return st; });
    },
    tick: function (dt) {
      var st = this.st; if (!st || st.done) return; dt = Math.min(dt, 50) / 1000; st.t += dt; var t = st.t, e = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
      var T_OPEN = 1.2, T_GO = 6.2, T_CLOSE = 8.2, T_END = 13;
      if (t > T_OPEN && !st.opened) { st.opened = true; st.ao.paused = false; if (window.WF_SOUND) WF_SOUND.droid('servo', 0, 0.7); }
      st.jaw.update(dt);
      var ff = st.ff, O3 = st.G.position;
      if (t > T_GO - 1.4 && t < T_GO) { var u = (t - (T_GO - 1.4)) / 1.4; st.pl.visible = st.pl2.visible = true; st.pl.material.opacity = st.pl2.material.opacity = 0.2 + u * 0.5; st.plight.intensity = u * 3; }
      if (t >= T_GO && !st.detached) { st.detached = true; ff.updateMatrixWorld(true); st.G.attach(ff); st.v = 0; }
      if (st.detached) { st.v += (6 + (t - T_GO) * 38) * dt; ff.position.z -= st.v * dt; ff.position.y += (t - T_GO) * 0.9 * dt; var s = 1 + Math.min(1, (t - T_GO) / 2) * 0.8; st.pl.scale.set(1, s * 1.4, 1); st.pl2.scale.set(1, s * 1.4, 1); st.plight.intensity = 6; ff.rotation.x = Math.min(0.06, (t - T_GO) * 0.02); }
      if (t >= T_CLOSE && !st.closing) { st.closing = true; st.ao.stop(); st.ac.reset().play(); if (window.WF_SOUND) WF_SOUND.droid('servo', 0, 0.7); }
      // camera: three shots
      var cam = st.ce.object3D, hv = new THREE.Vector3(O3.x, O3.y - 8, O3.z - 40), P, Lk;
      if (t < 5.2) { var a = e(t / 5.2); P = new THREE.Vector3(O3.x - 40 + 95 * a, O3.y - 8 + 10 * a, O3.z - 130 + 40 * a); Lk = new THREE.Vector3(O3.x, O3.y - 9, O3.z - 48); }          // wide, swinging round to the starboard side as the jaw opens
      else if (t < T_CLOSE) { var b = e((t - 5.2) / 3); P = new THREE.Vector3(O3.x + 62 - 20 * b, O3.y - 4, O3.z - 70 - 60 * b); var fp = ff.getWorldPosition(new THREE.Vector3()); Lk = fp.clone(); }   // chase beside the Firefly as it leaves
      else { var c = e((t - T_CLOSE) / (T_END - T_CLOSE)); P = new THREE.Vector3(O3.x + 70 + 40 * c, O3.y + 18 + 30 * c, O3.z - 40 + 30 * c); Lk = new THREE.Vector3(O3.x, O3.y - 6, O3.z - 60 - 40 * c); }                // pull back: jaw seals, ship small in the distance
      cam.position.copy(P); cam.lookAt(Lk); cam.rotateY(Math.PI);
      if (t > T_END - 0.9 && !st.fade) { st.fade = true; if (st.opts.onEnd) st.opts.onEnd(); }
      if (t > T_END) st.done = true;
    }
  };
})();
