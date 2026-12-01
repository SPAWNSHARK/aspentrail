// Regression: every localStorage key must have ONE owner (audit Nov 29: planet.js and glass-ui.js both wrote 'wf-glass').
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const files = fs.readdirSync('.').filter(f => f.endsWith('.js'));
const uses = {};
for (const f of files) { const s = fs.readFileSync(f, 'utf8'); for (const m of s.matchAll(/(?:setItem|getItem|removeItem)\(\s*'(wf-[\w-]+)'/g)) (uses[m[1]] ||= new Set()).add(f); }
test("'wf-glass' is only touched by glass-ui.js (+ the one-time migration in planet.js)", () => {
  const f = [...(uses['wf-glass'] || [])].sort(); assert.deepStrictEqual(f, ['glass-ui.js', 'planet.js']);
  const p = fs.readFileSync('planet.js', 'utf8'); assert.ok(!/load\('wf-glass'|save\('wf-glass'/.test(p));
  assert.ok(/wf-glass-count/.test(p));
});
test('glass-ui only accepts lite/full', () => { assert.ok(/v === 'lite' \|\| v === 'full'/.test(fs.readFileSync('glass-ui.js', 'utf8'))); });
// Keys intentionally written by several files (shapes checked by hand Nov 29). A NEW multi-writer key fails this test: review its shape, then add it here.
test('multi-writer keys are the known set', () => {
  const multi = Object.keys(uses).filter(k => uses[k].size > 1).sort();
  const known = ['wf-glass', 'wf-credits', 'wf-warp', 'wf-warp-grace', 'wf-visited', 'wf-mode2', 'wf-goto', 'wf-near', 'wf-passout'].sort();
  for (const k of multi) assert.ok(known.includes(k), k);
  assert.ok(multi.every(k => known.includes(k)), 'unreviewed multi-writer keys: ' + multi.filter(k => !known.includes(k)));
});
