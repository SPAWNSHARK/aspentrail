// Free, dependency-less secret scan. Modes: --staged (pre-commit) | --tree (tracked files) | --history (every commit on every ref).
// Findings are redacted. A deliberate false positive: put "secret-scan:allow" on the same line.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const RULES = [
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}/],
  ['Google OAuth secret or token', /\bGOCSPX-[0-9A-Za-z_-]{20,}|\bya29\.[0-9A-Za-z_-]{30,}/],
  ['GitHub token', /\bgh[pousr]_[0-9A-Za-z]{36,}|\bgithub_pat_[0-9A-Za-z_]{40,}/],
  ['Slack token', /\bxox[abprs]-[0-9A-Za-z-]{20,}/],
  ['OpenAI or Anthropic key', /\bsk-(?:ant-|proj-|svcacct-)[0-9A-Za-z_-]{20,}|\bsk-[0-9A-Za-z]{32,}/],
  ['Stripe or Supabase secret', /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}|\bsb_secret_[0-9A-Za-z_-]{20,}/],
  ['JSON Web Token', /\beyJ[0-9A-Za-z_-]{10,}\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}/],
  ['assigned credential', /(?:client_secret|refresh_token|access_token|api[_-]?key|secret[_-]?key|password)["']?\s*[:=]\s*["'][0-9A-Za-z_\-\/+=.]{16,}["']/i],
];
const BAD_NAME = /(?:^|\/)(?:\.env[^/]*|[^/]*\.(?:pem|key|p12|pfx)|id_(?:rsa|ed25519)|credentials\.json|client_secret[^/]*\.json)$/i;

export const badName = f => BAD_NAME.test(f);
export function scanText(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    if (line.includes('secret-scan:allow')) return;
    for (const [name, re] of RULES) if (re.test(line)) hits.push({ line: i + 1, name });
  });
  return hits;
}

const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 30 });
const list = (...a) => git(...a).toString().split('\0').filter(Boolean);

export function scanIndex(files) {
  const out = [];
  for (const f of files) {
    if (badName(f)) out.push(`${f}: forbidden file name`);
    const buf = git('cat-file', 'blob', `:${f}`);
    if (buf.includes(0)) continue; // binary
    for (const h of scanText(buf.toString())) out.push(`${f}:${h.line}: ${h.name}`);
  }
  return out;
}

function scanHistory() {
  const out = new Set(); let commit = '', file = '';
  const log = git('log', '--all', '-p', '-m', '--no-textconv', '--no-ext-diff', '--no-color', '--unified=0', '--format=@@commit %h').toString();
  for (const l of log.split('\n')) {
    if (l.startsWith('@@commit ')) commit = l.slice(9);
    else if (l.startsWith('+++ ')) file = l.slice(6);
    else if (l.startsWith('+')) for (const h of scanText(l.slice(1))) out.add(`${commit} ${file}: ${h.name}`);
  }
  for (const f of git('log', '--all', '-m', '--name-only', '--format=').toString().split('\n')) if (f && badName(f)) out.add(`history: forbidden file name ${f}`);
  return [...out];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || '--staged';
  const hits = mode === '--history' ? scanHistory()
    : mode === '--tree' ? scanIndex(list('ls-files', '-z'))
    : scanIndex(list('diff', '--cached', '--name-only', '-z', '--diff-filter=ACMRT'));
  if (hits.length) { console.error('SECRET SCAN FAILED\n' + hits.join('\n')); process.exit(1); }
  console.log(`secret scan clean (${mode})`);
}
