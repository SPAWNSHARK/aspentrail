/* SS Wayfarer service worker (Dec 9). Big static assets (models, images, audio) are cached once and then served from the phone: cache-first.
   HTML and scripts stay network-first (they carry ?v= cache tags and change often); the cached copy is only an offline fallback.
   The worker also learns which assets each page asks for, so a 'warm' message can fetch a room's assets in the background before the player walks in.
   Bump VER to drop every cached asset. */
var VER = 'wf-v1', ASSET = /\.(glb|gltf|bin|jpg|jpeg|png|webp|gif|mp3|ogg|wav|ktx2|hdr)(\?|$)/i, MAN = 'wf-manifest-' + VER, manifest = null, saveT = 0;
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('wf-') === 0 && k !== VER && k !== MAN && k !== VER + '-code'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
function loadMan() { if (manifest) return Promise.resolve(manifest); return caches.open(MAN).then(function (c) { return c.match('manifest.json'); }).then(function (r) { return r ? r.json() : {}; }).catch(function () { return {}; }).then(function (m) { return manifest = m; }); }
function saveMan() { clearTimeout(saveT); saveT = setTimeout(function () { caches.open(MAN).then(function (c) { return c.put('manifest.json', new Response(JSON.stringify(manifest))); }); }, 4000); }
function pageKey(u) { try { var x = new URL(u); var p = x.pathname.split('/').pop() || 'index.html'; return p; } catch (e) { return ''; } }
function learn(clientId, url) {
  if (!clientId) return; self.clients.get(clientId).then(function (cl) { if (!cl) return; var pg = pageKey(cl.url); if (!pg) return; loadMan().then(function (m) { var l = m[pg] || (m[pg] = []); if (l.indexOf(url) < 0 && l.length < 60) { l.push(url); saveMan(); } }); });
}
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return; var u = new URL(r.url);
  if (u.origin === location.origin && ASSET.test(u.pathname) && !r.headers.get('range')) {
    e.respondWith(caches.open(VER).then(function (c) { return c.match(r.url).then(function (hit) {
      if (hit) { learn(e.clientId, r.url); return hit; }
      return fetch(r).then(function (res) { if (res && res.ok) { c.put(r.url, res.clone()); learn(e.clientId, r.url); } return res; });
    }); }));
    return;
  }
  if (u.origin === location.origin && (r.mode === 'navigate' || /\.(html|js|mjs|css|json)(\?|$)/i.test(u.pathname))) {
    e.respondWith(fetch(r).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(VER + '-code').then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return caches.match(r); }));
  }
});
self.addEventListener('message', function (e) {
  var d = e.data || {}; if (d.type !== 'warm' || !d.page) return;
  e.waitUntil(loadMan().then(function (m) { var l = (m[d.page] || []).slice(); return caches.open(VER).then(function (c) { return l.reduce(function (p, url) { return p.then(function () { return c.match(url).then(function (h) { if (h) return; return fetch(url).then(function (res) { if (res && res.ok) return c.put(url, res); }).catch(function () {}); }); }); }, Promise.resolve()); }); }));
});
