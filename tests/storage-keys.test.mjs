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
