// Builds app/dist: a copy of the SS Wayfarer static site for the Tauri desktop app.
// The web/iPhone build is NOT touched: only the copy in app/dist is rewritten.
//  1. Copies every runtime file from the repo root (skips git, docs, tests, tools, this app folder).
//  2. Copies the pinned A-Frame / three.js builds from node_modules into dist/vendor/ (roadmap PR-07).
//  3. Rewrites the CDN <script> tags in the copied pages to those local files.
//  4. Lists anything still remote, so the report stays honest.
// Run from app/: `npm ci && node prepare-site.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(APP, '..');
const DIST = path.join(APP, 'dist');

// Top-level entries that are not part of the running ship.
const SKIP_TOP = new Set(['.git', '.github', '.githooks', 'app', 'docs', 'tests', 'tools', 'node_modules', 'exports']);
// Safe file names only (the repo root holds one stray file with quotes and brackets in its name).
const SAFE = /^[A-Za-z0-9_@+().-][A-Za-z0-9_ @+().-]*$/;

// Pinned versions come from app/package-lock.json.
const VENDOR = [
  { cdn: 'https://aframe.io/releases/1.5.0/aframe.min.js', from: 'node_modules/aframe/dist/aframe-v1.5.0.min.js', to: 'vendor/aframe-1.5.0.min.js' },
  { cdn: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', from: 'node_modules/three/build/three.min.js', to: 'vendor/three-r128.min.js' },
  { cdn: 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', from: 'node_modules/three/examples/js/loaders/GLTFLoader.js', to: 'vendor/three-r128-GLTFLoader.js' },
  { cdn: 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js', from: 'node_modules/three/examples/js/controls/OrbitControls.js', to: 'vendor/three-r128-OrbitControls.js' },
];

const skipped = [];
let files = 0, bytes = 0;
function copyDir(src, dst, top) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (top && (SKIP_TOP.has(e.name) || e.name.startsWith('.') || /\.md$/i.test(e.name))) continue;
    if (!top && e.name.startsWith('.')) continue;
    if (!SAFE.test(e.name)) { skipped.push(path.relative(ROOT, path.join(src, e.name))); continue; }
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d, false);
    else if (e.isFile()) { fs.copyFileSync(s, d); files++; bytes += fs.statSync(s).size; }
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
copyDir(ROOT, DIST, true);

fs.mkdirSync(path.join(DIST, 'vendor'), { recursive: true });
for (const v of VENDOR) {
  const src = path.join(APP, v.from);
  if (!fs.existsSync(src)) { console.error('Missing ' + v.from + ': run `npm ci` in app/ first.'); process.exit(1); }
  fs.copyFileSync(src, path.join(DIST, v.to));
}

let rewrites = 0;
const remote = [];
for (const f of fs.readdirSync(DIST).filter((n) => n.endsWith('.html'))) {
  const p = path.join(DIST, f);
  let s = fs.readFileSync(p, 'utf8');
  for (const v of VENDOR) { const n = s.split(v.cdn).length - 1; if (n) { s = s.split(v.cdn).join(v.to); rewrites += n; } }
  fs.writeFileSync(p, s);
  for (const m of s.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https?:\/\/[^"]+)"/g)) remote.push(f + ' -> ' + m[1]);
}

console.log(`dist: ${files} files, ${(bytes / 1048576).toFixed(1)} MB; ${rewrites} CDN tags rewritten to dist/vendor/.`);
if (skipped.length) console.log('Skipped (unsafe file names): ' + skipped.join(', '));
// og:/twitter: meta URLs are never fetched, so they are not listed.
if (remote.length) { console.log('Still remote <script>/<link> tags:\n  ' + remote.join('\n  ')); }
else console.log('No remote <script>/<link> tags left in the pages.');
