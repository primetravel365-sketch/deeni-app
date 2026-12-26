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
const v4Sha = 'a6a20c0df2eb141c1e5d0b6a753fa62bb7d61a897bfa17beba369465bc15f8e6';
const v4PatchSha = 'a19cff67f5bca682ee898f3d6a28c329b7cbbd0bb2b95fc9ddba121fc93f925a';
const v5Sha = '2a2678d28a7107d32569b3048a70b1e119be36329635d324cfd5676718b792ba';
const v5PatchSha = '29baae4a88e8c9bd966f4fca9b3126892ad704b71dd409bdd62d61482fa79255';
const v6Sha = '06ee3ef3e47c8816baac5dc9d40eb609f9bd7c53b29e4398d2aafb691db1ef76';
const v6PatchSha = '4ccf731567097bf93759ba9603c460d220d7e92a4096ee4683d0ca68414a863f';
const v7Sha = 'c77bcdba4fc502c7251537c1b52b8695be3c4c9b9c8b3007de49a5edd473afc9';
const v7PatchSha = '336e8bce05ebdcb09702a2e2f484fb30383ecde449bb8d80d0a8925cd033416f';
const v71Sha = 'd7e19eb00d68299f3b8d9b3c8916a279785a01ba55c139aeb87da32328a2b8c4';
const v71PatchSha = '978cb7dd8d45f37e8f5a7148786ea961977c8a23e6a5ee507a7a20a9b8b18d41';
const v72Sha = '388feb20d2fa75a4e8fb65ee864e7fdb4474878628905c5e2d21c206a2697f95';
const v72PatchSha = '6283c424886d43d195090acbe67182e9b6121335c9cba6f1598430abd292b5db';
const v73Sha = 'ff84c11e920932c243896e93d5dd57a94fd5f29aed6332042f4792197f3e8b46';
const v73PatchSha = '37d26191babff17098fae996983fa181a3ab02b163ecb087c219b7f4621e0578';
const v74Sha = '7ddfa2e7ac758b8f2f2c42ae5b6278002c09c0a4b057e856bed4296cb67ada22';
const v74PatchSha = '5c55714f57ae65e3869337061bf0addca42c000a01e1d49e093e6395aab18908';
const v741Sha = '50f52d64090092cb111904f57abd381a35b7106b6b7b9b3b39756deaeb1d0906';
const v741PatchSha = '00f5c728e6ace9d3019214250f0c67eea125ed3aba896ab461b7a5785f28fb5e';
const initial = hash(fs.readFileSync(file));
if (initial !== manifest.approved_sha256 && initial !== v3Sha && initial !== v4Sha && initial !== v5Sha && initial !== v6Sha && initial !== v7Sha && initial !== v71Sha && initial !== v72Sha && initial !== v73Sha && initial !== v74Sha && initial !== v741Sha) {
  if (initial !== manifest.base_sha256) throw new Error('Unexpected original HTML; refusing to overwrite');
  const patch = Buffer.concat(manifest.parts.map(name => fs.readFileSync(path.join(dir, name))));
  if (hash(patch) !== manifest.patch_sha256) throw new Error('Review patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v3Sha && hash(fs.readFileSync(file)) !== v4Sha && hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha && hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== manifest.approved_sha256) throw new Error('Reconstructed v2 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-23dec-v3.patch'));
  if (hash(patch) !== v3PatchSha) throw new Error('Review v3 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v4Sha && hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha && hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v3Sha) throw new Error('Reconstructed v3 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v4.patch'));
  if (hash(patch) !== v4PatchSha) throw new Error('Review v4 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha && hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v4Sha) throw new Error('Reconstructed v4 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v5.patch'));
  if (hash(patch) !== v5PatchSha) throw new Error('Review v5 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha && hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v5Sha) throw new Error('Reconstructed v5 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v6.patch'));
  if (hash(patch) !== v6PatchSha) throw new Error('Review v6 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v7Sha && hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v6Sha) throw new Error('Reconstructed HTML differs from v6 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-25dec-v7.patch'));
  if (hash(patch) !== v7PatchSha) throw new Error('Review v7 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v71Sha && hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v7Sha) throw new Error('Reconstructed HTML differs from v7 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-25dec-v71.patch'));
  if (hash(patch) !== v71PatchSha) throw new Error('Review v7.1 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v72Sha && hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v71Sha) throw new Error('Reconstructed HTML differs from v7.1 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-25dec-v72.patch'));
  if (hash(patch) !== v72PatchSha) throw new Error('Review v7.2 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v73Sha && hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v72Sha) throw new Error('Reconstructed HTML differs from v7.2 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-26dec-v73.patch'));
  if (hash(patch) !== v73PatchSha) throw new Error('Review v7.3 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v74Sha && hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v73Sha) throw new Error('Reconstructed HTML differs from v7.3 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-26dec-v74.patch'));
  if (hash(patch) !== v74PatchSha) throw new Error('Review v7.4 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v741Sha) {
  if (hash(fs.readFileSync(file)) !== v74Sha) throw new Error('Reconstructed HTML differs from v7.4 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-26dec-v741.patch'));
  if (hash(patch) !== v741PatchSha) throw new Error('Review v7.4.1 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v741Sha) throw new Error('Reconstructed HTML differs from v7.4.1 file');
console.log('Exact review HTML v7.4.1 confirmed:', v741Sha);
// Package the existing Qatami recording, byte-for-byte, so migrated alarms are offline.
const qatami = fs.readFileSync(file,'utf8').match(/"sheikh_nasser_qatami":"data:audio\/[^;]+;base64,([^"]+)"/);
if (!qatami) throw new Error('Missing embedded Qatami recording');
const qatamiBytes = Buffer.from(qatami[1],'base64');
if(qatamiBytes.length<10000)throw new Error('Invalid Qatami recording');
fs.writeFileSync(path.join(root,'android/app/src/main/res/raw/sheikh_nasser_qatami.mp3'),qatamiBytes);
for (const name of ['test-review-v2-prayers.cjs', 'test-review-v2-benefits.cjs', 'test-review-v3-iqama-stop.cjs', 'test-review-v4-location-audio.cjs', 'test-review-v5-language.cjs','test-review-v6.cjs','test-review-v6-periodic.cjs','test-review-v71-safe-audio.cjs','test-review-v72-compact.cjs','test-review-v73-daily.cjs','test-review-v74-widget.cjs','test-review-v741-welcome-daily.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, name)], { cwd: root, stdio: 'inherit' });
}
