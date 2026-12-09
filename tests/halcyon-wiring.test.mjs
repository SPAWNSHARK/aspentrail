import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const pages = fs.readdirSync('.').filter((f) => f.endsWith('.html'));
const tags = new Map();
for (const p of pages) {
  const html = fs.readFileSync(p, 'utf8');
  for (const m of html.matchAll(/<script[^>]+src="([a-z0-9_-]+\.js)\?v=([A-Za-z0-9]+)"/gi)) {
    assert.ok(fs.existsSync(m[1]), `${p} references missing ${m[1]}`);
    if (!tags.has(m[1])) tags.set(m[1], new Set());
    tags.get(m[1]).add(m[2]);
  }
}
test('every local script tag is the same in every page', () => {
  for (const [f, set] of tags) assert.equal(set.size, 1, `${f} has mixed cache tags: ${[...set]}`);
});
test('halcyon scripts parse and the right pages load them', () => {
  for (const f of ['halcyon-abyss.js', 'halcyon-life.js', 'halcyon-archive.js']) new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f });
  const core = fs.readFileSync('core.html', 'utf8'), lib = fs.readFileSync('library.html', 'utf8');
  assert.ok(core.indexOf('halcyon-abyss.js') < core.indexOf('core-room.js'), 'abyss before core-room');
  assert.ok(core.indexOf('halcyon-life.js') < core.indexOf('core-room.js'), 'life before core-room');
  assert.ok(lib.includes('halcyon-archive.js') && lib.includes('wf-halcyon-lane'));
  assert.ok(lib.indexOf('halcyon-abyss.js') < lib.indexOf('brain.js'), 'abyss before brain');
});
test('hero brain look is not retinted by the Halcyon work (eels were removed by the user on Dec 9)', () => {
  const lib = fs.readFileSync('library.html', 'utf8'), core = fs.readFileSync('core-room.js', 'utf8');
  assert.ok(lib.includes('0x5fa87a'), 'library brain tint unchanged');
  assert.ok(!/\n    eels\(sc\);/.test(core), 'core eels are not spawned');
});
test('all Halcyon GLBs and audio referenced by modules exist', () => {
  for (const f of ['A_Biological/perfusion_pump', 'B_Robotic_Archive/archive_robot', 'C_Transport/transfer_terminal', 'C_Transport/transport_tube_straight', 'D_Core_Abyss/abyss_utility_trunk'])
    assert.ok(fs.existsSync(`models/halcyon/${f}.glb`), f);
  assert.ok(fs.existsSync('halcyon/audio/capsule_down.wav'));
});
