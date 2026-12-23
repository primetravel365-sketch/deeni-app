// Reconstruct the exact user-approved 23 December v2 HTML from a binary patch.
// The large base file stays in git; splitting the delta avoids GitHub API file
// size limits. No old review transforms are run on the already integrated HTML.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const dir = path.join(__dirname, 'review-2026-12-23-v2-parts');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const file = path.join(root, 'www/index.html');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const initial = hash(fs.readFileSync(file));
if (initial !== manifest.approved_sha256) {
  if (initial !== manifest.base_sha256) throw new Error('Unexpected original HTML; refusing to overwrite');
  const patch = Buffer.concat(manifest.parts.map(name => fs.readFileSync(path.join(dir, name))));
  if (hash(patch) !== manifest.patch_sha256) throw new Error('Review patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== manifest.approved_sha256) throw new Error('Reconstructed HTML differs from approved file');
console.log('Exact approved HTML confirmed:', manifest.approved_sha256);
for (const name of ['test-review-v2-prayers.cjs', 'test-review-v2-benefits.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, name)], { cwd: root, stdio: 'inherit' });
}
