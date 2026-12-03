// Fake keys are assembled at run time so this file never matches the scanner itself.
import test from 'node:test'; import assert from 'node:assert'; import { execFileSync } from 'node:child_process';
import { scanText, badName, scanIndex } from '../tools/secret-scan.mjs';
test('scanner catches key shapes and forbidden names', () => {
  for (const s of ['AKIA' + 'A'.repeat(16), 'AIza' + 'b'.repeat(35), 'ghp_' + 'c'.repeat(36), '-----BEGIN ' + 'PRIVATE KEY-----', 'client_secret: "' + 'd'.repeat(24) + '"']) assert.strictEqual(scanText(s).length > 0, true, s.slice(0, 8));
  for (const f of ['.env', 'a/.env.local', 'x.pem']) assert.ok(badName(f), f);
  assert.deepStrictEqual(scanText("localStorage.getItem('wf-glass')"), []);
});
test('tracked files hold no secrets', () => {
  assert.deepStrictEqual(scanIndex(execFileSync('git', ['ls-files', '-z']).toString().split('\0').filter(Boolean)), []);
});
