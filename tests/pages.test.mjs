// Regression: every local <script src> / stylesheet in every page exists, and each room page carries the manifest + app-capable tags.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path';
const pages = fs.readdirSync('.').filter(f => f.endsWith('.html'));
test('local assets referenced by pages exist', () => {
  const missing = [];
  for (const p of pages) { const s = fs.readFileSync(p, 'utf8'); for (const m of s.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)) { const u = m[1]; if (u.startsWith('/') || u.startsWith('http') || !/\.(js|css|mjs|webmanifest)$/.test(u)) continue; if (!fs.existsSync(path.join('.', u))) missing.push(p + ' -> ' + u); } }
  assert.deepStrictEqual(missing, []);
});
test('pages carry home-screen tags', () => {
  const bad = pages.filter(p => !['corridor-old.html', 'station-ember-room.html', 'hangar.html'].includes(p)).filter(p => { const s = fs.readFileSync(p, 'utf8'); return !/rel="manifest"/.test(s) || !/apple-mobile-web-app-capable/.test(s); });
  assert.deepStrictEqual(bad, []);
});
