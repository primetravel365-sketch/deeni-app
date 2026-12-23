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
const v3Sha = '2fa5d34300191fb6271c6d58bc4f7401fd9d3e4b82ccc6d4d25d29469347c36f';
const v3PatchSha = '4d967c9267e18a04b82730d814e78f8b73535310ad191930643e13c5c2f2a016';
const initial = hash(fs.readFileSync(file));
if (initial !== manifest.approved_sha256 && initial !== v3Sha) {
  if (initial !== manifest.base_sha256) throw new Error('Unexpected original HTML; refusing to overwrite');
  const patch = Buffer.concat(manifest.parts.map(name => fs.readFileSync(path.join(dir, name))));
  if (hash(patch) !== manifest.patch_sha256) throw new Error('Review patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v3Sha) {
  if (hash(fs.readFileSync(file)) !== manifest.approved_sha256) throw new Error('Reconstructed v2 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-23dec-v3.patch'));
  if (hash(patch) !== v3PatchSha) throw new Error('Review v3 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v3Sha) throw new Error('Reconstructed HTML differs from v3 file');
console.log('Exact approved HTML v3 confirmed:', v3Sha);
for (const name of ['test-review-v2-prayers.cjs', 'test-review-v2-benefits.cjs', 'test-review-v3-iqama-stop.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, name)], { cwd: root, stdio: 'inherit' });
}
