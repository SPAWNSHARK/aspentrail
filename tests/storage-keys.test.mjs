// WF_STORE: every saved key is registered, nothing else touches browser storage directly, and old saves carry over.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const SKIP = /^(node_modules|reference|tests|docs|tools|app|\..*)$/;   // reference/ holds vendored packs no page loads; app/ is the desktop shell + its generated site copy
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => SKIP.test(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : /\.(m?js|html)$/.test(e.name) ? [path.join(d, e.name)] : []);
const files = walk('.'), src = Object.fromEntries(files.map(f => [f, fs.readFileSync(f, 'utf8')]));
function boot(disk = {}, { full = false } = {}) {
  const on = {}, timers = [];
  const localStorage = { getItem: k => k in disk ? disk[k] : null, setItem: (k, v) => { if (full) throw new Error('quota'); disk[k] = String(v); }, removeItem: k => { delete disk[k]; } };
  const add = (n, f) => (on[n] ||= []).push(f);
  const document = { visibilityState: 'visible', addEventListener: add };
  const ctx = { localStorage, document, addEventListener: add, setTimeout: f => timers.push(f), clearTimeout: () => {}, console: { warn: () => {} } };
  ctx.window = ctx; vm.runInNewContext(fs.readFileSync('store.js', 'utf8'), ctx);
  return { S: ctx.WF_STORE, disk, fire: n => (on[n] || []).forEach(f => f({})), tick: () => timers.splice(0).forEach(f => f()) };
}
test('no raw localStorage outside store.js', () => {
  const bad = files.filter(f => f !== 'store.js' && /localStorage\s*(\?\.|\.\s*\w|\[)|globalThis\.localStorage/.test(src[f]));
  assert.deepStrictEqual(bad, []);
});
test('every saved key is in the registry', () => {
  const { S } = boot(), missing = new Set();
  for (const f of files) for (const m of src[f].matchAll(/(?:\b(?:load|save|read|write)|(?:get|set|remove)Item)\(\s*'((?:wf-|wayfarer\.)[\w.-]+)'|\b\w*KEY\s*=\s*'((?:wf-|wayfarer\.)[\w.-]+)'/g)) { const k = m[1] || m[2]; if (!S.registry[k]) missing.add(k + ' (' + f + ')'); }
  assert.deepStrictEqual([...missing], []);
});
test('every page loads store.js before any other script', () => {
  for (const f of files.filter(f => f.endsWith('.html') && !f.includes('/') && src[f].includes('<script'))) assert.match(src[f].slice(src[f].indexOf('<script')), /^<script src="store\.js\?v=/, f);
});
test('old saves carry over untouched; the shard count migrates once', () => {
  const { S, disk } = boot({ 'wf-credits': '120', 'wf-glass': '7' });
  assert.strictEqual(S.get('wf-credits', 0), 120); assert.strictEqual(disk['wf-glass-count'], '7'); assert.ok(!('wf-glass' in disk));
  assert.strictEqual(boot({ 'wf-glass': 'lite' }).disk['wf-glass'], 'lite');
});
test('writes are held, readable at once, and saved when the page leaves', () => {
  const { S, disk, fire, tick } = boot();
  S.set('wf-credits', 5); assert.strictEqual(S.get('wf-credits'), 5); assert.ok(!('wf-credits' in disk));
  tick(); assert.strictEqual(disk['wf-credits'], '5');
  S.local.setItem('wf-near', 'ORINTH'); fire('pagehide'); assert.strictEqual(disk['wf-near'], 'ORINTH');
  S.set('wf-crew', { a: 1 }); assert.strictEqual(disk['wf-crew'], '{"a":1}', 'writes made while leaving are immediate');
});
test('update, subscribe, export and import', () => {
  const { S } = boot(), seen = []; S.subscribe('wf-credits', v => seen.push(v));
  S.update('wf-credits', n => n + 10, 0); S.set('wf-vol', 0.5);
  const dump = S.export(); assert.deepStrictEqual(seen, [10]); assert.strictEqual(dump.data['wf-credits'], '10'); assert.ok(!('wf-vol' in dump.data), 'device keys stay on the device');
  const b = boot(); assert.strictEqual(b.S.import({ schema: 1, data: { 'wf-credits': '10', 'evil': '1', 'wf-hp': '3' } }), 1); assert.strictEqual(b.disk['wf-credits'], '10');
});
test('full storage keeps the value for this visit without throwing', () => {
  const { S, tick } = boot({}, { full: true }); S.set('wf-credits', 9); tick(); assert.strictEqual(S.get('wf-credits'), 9);
});
test('glass-ui only accepts lite/full', () => { assert.ok(/v === 'lite' \|\| v === 'full'/.test(src['glass-ui.js'])); });
