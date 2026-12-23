// Guards two Dec 22 fixes: no real shadow lights (they overflow the 16 texture slots Macs allow per surface, so rooms go black),
// and no placeholder systems on the galaxy map.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
import { validateGalaxy } from '../nav/navigation-core.mjs';
test('the Performance switch never turns real shadows on', () => {
  const s = fs.readFileSync('menubar.js', 'utf8');
  assert.ok(!/castShadow\s*=\s*(?!\s|false)/.test(s)); assert.ok(!/shadowMap\.enabled\s*=\s*(?!\s|false)/.test(s));
});
test('every system on the galaxy map has somewhere to go', () => {
  const g = JSON.parse(fs.readFileSync('nav/galaxy.json', 'utf8')); validateGalaxy(g);
  for (const s of g.systems) assert.ok(s.destinations.length, s.name);
});
