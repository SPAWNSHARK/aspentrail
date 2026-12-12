// Vault (Pocket Bridge): zip reading, privacy filter, room mapping, links, sealing, and no network / no HTML rendering in vault.js.
// The zips are made here from fake notes; no real vault content is ever in the repo.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib'; import { createRequire } from 'node:module';
const V = createRequire(import.meta.url)('../vault.js');

function crc(b) { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; }
function zip(files) {   // files: {name: text}; even entries deflated, odd stored
  const local = [], central = []; let off = 0, i = 0;
  for (const [name, text] of Object.entries(files)) {
    const nm = Buffer.from(name), raw = Buffer.from(text), deflate = i++ % 2 === 0, data = deflate ? zlib.deflateRawSync(raw) : raw;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(deflate ? 8 : 0, 8);
    h.writeUInt32LE(crc(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(deflate ? 8 : 0, 10);
    c.writeUInt32LE(crc(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    local.push(h, nm, data); central.push(c, nm); off += 30 + nm.length + data.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(central.length / 2, 8); e.writeUInt16LE(central.length / 2, 10);
  e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  const b = Buffer.concat([...local, cd, e]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
const FAKE = {
  'Test Vault/Welcome.md': '---\ntags: [start]\n---\n# Welcome\nSee [[Seeds]] and [[Missing note]]. <script>alert(1)</script>',
  'Test Vault/Research/Seeds.md': '---\nroom: xeno\naliases:\n  - Seedbank\n---\nGenetic seeds. Back to [[Welcome]].',
  'Test Vault/Health/Routine.md': '---\nroom: medbay\n---\nMorning stretch. Links [[Welcome]].',
  'Test Vault/People/Crew.md': 'Crew list #room/mess and [[Routine]]',
  'Test Vault/Secret.md': '---\nprivate: true\n---\nnever stored',
  'Test Vault/Hidden.md': '---\nwayfarer: false\n---\nnever stored either',
  'Test Vault/Odd.md': '---\nroom: spaceport\n---\nunknown room goes to the Library',
  'Test Vault/.obsidian/workspace.md': 'settings',
  'Test Vault/Templates/Daily.md': 'template',
  'Test Vault/hello.pdf': '%PDF-1.4 fake',
  '__MACOSX/Test Vault/._Welcome.md': 'junk'
};

test('a vault zip unpacks, skips junk and private notes, and maps rooms', async () => {
  const r = await V.build(zip(FAKE), 'Test Vault.zip'), by = Object.fromEntries(r.notes.map(n => [n.title, n]));
  assert.strictEqual(r.vault.id, 'test-vault'); assert.strictEqual(r.vault.name, 'Test Vault');
  assert.deepStrictEqual(Object.keys(by).sort(), ['Crew', 'Odd', 'Routine', 'Seeds', 'Welcome']);
  assert.deepStrictEqual(r.vault.skipped, { private: 2, excluded: 2, tooBig: 0, failed: 0, other: 1 });
  assert.strictEqual(by.Seeds.room, 'xeno'); assert.strictEqual(by.Seeds.roomSource, 'frontmatter');
  assert.strictEqual(by.Crew.room, 'mess'); assert.strictEqual(by.Crew.roomSource, 'tag');
  assert.strictEqual(by.Welcome.room, 'library'); assert.strictEqual(by.Odd.room, 'library');
  assert.strictEqual(by.Seeds.path, 'Research/Seeds.md'); assert.deepStrictEqual(by.Seeds.aliases, ['Seedbank']);
  assert.ok(by.Welcome.links.includes(by.Seeds.id) && by.Seeds.backlinks.includes(by.Welcome.id));
  assert.deepStrictEqual(by.Welcome.unresolved, ['Missing note']);
  assert.ok(by.Welcome.body.includes('<script>'), 'note text is kept as text, not stripped or run');
  assert.ok(!JSON.stringify(r).includes('never stored'), 'private notes leave no trace');
});

test('Medbay and Mess Hall notes split off; clear notes lose links to them', async () => {
  const r = await V.build(zip(FAKE), 'x.zip'), s = V.split(r.notes), id = t => r.notes.find(n => n.title === t).id;
  assert.deepStrictEqual(s.sealed.map(n => n.title).sort(), ['Crew', 'Routine']);
  const welcome = s.clear.find(n => n.title === 'Welcome');
  assert.ok(!welcome.backlinks.includes(id('Routine')), 'a sealed note is not named in a clear room');
});

test('sealed notes need the passphrase; a wrong one fails', async () => {
  const r = await V.build(zip(FAKE), 'x.zip'), s = V.split(r.notes), out = await V.sealAll('correct horse', s.sealed);
  assert.strictEqual(out.records.length, 2);
  for (const rec of out.records) { assert.deepStrictEqual(Object.keys(rec).sort(), ['ct', 'id', 'iv', 'room', 'sealed']); assert.ok(!Buffer.from(rec.ct).toString('latin1').includes('Morning')); }
  assert.strictEqual(await V.unlock('wrong one', out.seal), null);
  const key = await V.unlock('correct horse', out.seal); assert.ok(key);
  const back = await V.dec(key, out.records.find(x => x.room === 'medbay')); assert.strictEqual(back.title, 'Routine'); assert.match(back.body, /Morning stretch/);
});

test('a file that is not a zip is refused with a plain message', async () => {
  await assert.rejects(V.build(new TextEncoder().encode('hello').buffer, 'hello.pdf'), /not a zip/);
});

test('vault.js has no network code and renders notes as text only', () => {
  const src = fs.readFileSync('vault.js', 'utf8');
  assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|importScripts|navigator\.share/);
  assert.doesNotMatch(src, /\b(local|session)Storage\s*[.[]/);
  const html = src.split('\n').filter(l => /innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test(l));
  assert.deepStrictEqual(html.map(l => l.trim().slice(0, 40)), ["b.innerHTML = ICON + '<span class=\"lb\">V"], 'only the fixed Settings icon uses HTML');
});
