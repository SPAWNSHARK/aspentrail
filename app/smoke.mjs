// Offline smoke test for app/dist (CI, Linux). Serves dist on 127.0.0.1, blocks every other host
// (the Wi-Fi-off case), opens each page in headless Chromium, and records:
//  - remote requests the page tried (scripts/styles = failure for roadmap PR-07; data feeds are only listed),
//  - page errors, whether the A-Frame scene loaded, and a screenshot.
// WebKit (the engine Tauri uses on macOS) is tried on index + library too, as information only.
// Output: app/smoke-out/report.json + PNGs. Usage: node smoke.mjs [page.html ...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const APP = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(APP, 'dist');
const OUT = path.join(APP, 'smoke-out');
fs.mkdirSync(OUT, { recursive: true });
const WAIT = +(process.env.WAIT || 15000);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const p = path.join(DIST, u === '/' ? 'index.html' : u);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const pages = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DIST).filter((f) => f.endsWith('.html')).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));

async function run(engine, name, list) {
  const browser = await engine.launch(engine === chromium ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const out = [];
  for (const pg of list) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const r = { engine: name, page: pg, remote: [], remoteCode: [], errors: [], missing: [] };
    await ctx.route('**/*', (route) => {
      const req = route.request(); const u = new URL(req.url());
      if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
      const t = req.resourceType(); (t === 'script' || t === 'stylesheet' ? r.remoteCode : r.remote).push(t + ' ' + u.origin + u.pathname);
      return route.abort('internetdisconnected');
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => r.errors.push(String(e.message || e).slice(0, 300)));
    page.on('response', (res) => { if (res.status() === 404 && res.url().startsWith(BASE)) r.missing.push(res.url().slice(BASE.length)); });
    try {
      await page.goto(BASE + pg, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(WAIT);
      r.scene = await page.evaluate(() => { const s = document.querySelector('a-scene'); return s ? { hasScene: true, loaded: !!s.hasLoaded, renderer: !!s.renderer } : { hasScene: false, threeCanvas: !!document.querySelector('canvas') }; });
      r.url = page.url().slice(BASE.length);
      await page.screenshot({ path: path.join(OUT, `${name}-${pg.replace(/\.html$/, '')}.png`) });
    } catch (e) { r.errors.push('NAV: ' + String(e.message || e).slice(0, 300)); }
    r.remote = [...new Set(r.remote)]; r.remoteCode = [...new Set(r.remoteCode)]; r.missing = [...new Set(r.missing)];
    out.push(r); console.log(JSON.stringify(r));
    await ctx.close();
  }
  await browser.close();
  return out;
}

const results = await run(chromium, 'chromium', pages);
let wk = [];
try { wk = await run(webkit, 'webkit', ['index.html', 'library.html']); } catch (e) { wk = [{ engine: 'webkit', error: String(e.message || e).slice(0, 300) }]; }
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ base: BASE, results, webkit: wk }, null, 2));
server.close();

const idx = results.find((r) => r.page === 'index.html');
const codeLeaks = results.filter((r) => r.remoteCode.length);
let fail = false;
if (!idx || !idx.scene || !idx.scene.loaded) { console.error('FAIL: index.html (Atrium) scene did not load offline'); fail = true; }
if (codeLeaks.length) { console.error('FAIL: pages still load remote scripts/styles: ' + codeLeaks.map((r) => r.page + ' ' + r.remoteCode.join(', ')).join(' | ')); fail = true; }
console.log(fail ? 'SMOKE: FAIL' : 'SMOKE: PASS');
process.exit(fail ? 1 : 0);
