// Regression: every door in door.js points at a real page and has a sign glyph mapping.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
const s = fs.readFileSync('door.js', 'utf8');
const portals = [...s.matchAll(/^\s{4}(\w+):\s+\{ name: (?:'([^']+)'|"([^"]+)"), page: '([^'?]+)/gm)].map(m => ({ id: m[1], name: m[2] || m[3], page: m[4] }));
test('door table parsed', () => assert.ok(portals.length >= 10, 'found ' + portals.length));
test('every door page exists', () => assert.deepStrictEqual(portals.filter(p => !fs.existsSync(p.page)).map(p => p.id), []));
test('every door name has a sign glyph', () => { const map = s.match(/SIGN_BY_NAME = \{([\s\S]*?)\};/)[1]; assert.deepStrictEqual(portals.filter(p => !map.includes("'" + p.name.replace(/'/g, "\\'") + "'") && !map.includes('"' + p.name + '"')).map(p => p.name), []); });
