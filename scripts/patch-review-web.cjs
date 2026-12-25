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
const v7Sha = '03b45acdb337657cb126395f60943b6983db8bc70fcebccd3b56746040a4e2d4';
const v7PatchSha = '46ccca093f78ee343e32b3efc092d99395bd6c33b1f20c63af7436357c0ec2fc';
const initial = hash(fs.readFileSync(file));
if (initial !== manifest.approved_sha256 && initial !== v3Sha && initial !== v4Sha && initial !== v5Sha && initial !== v6Sha && initial !== v7Sha) {
  if (initial !== manifest.base_sha256) throw new Error('Unexpected original HTML; refusing to overwrite');
  const patch = Buffer.concat(manifest.parts.map(name => fs.readFileSync(path.join(dir, name))));
  if (hash(patch) !== manifest.patch_sha256) throw new Error('Review patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v3Sha && hash(fs.readFileSync(file)) !== v4Sha && hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha) {
  if (hash(fs.readFileSync(file)) !== manifest.approved_sha256) throw new Error('Reconstructed v2 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-23dec-v3.patch'));
  if (hash(patch) !== v3PatchSha) throw new Error('Review v3 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v4Sha && hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha) {
  if (hash(fs.readFileSync(file)) !== v3Sha) throw new Error('Reconstructed v3 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v4.patch'));
  if (hash(patch) !== v4PatchSha) throw new Error('Review v4 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v5Sha && hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha) {
  if (hash(fs.readFileSync(file)) !== v4Sha) throw new Error('Reconstructed v4 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v5.patch'));
  if (hash(patch) !== v5PatchSha) throw new Error('Review v5 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v6Sha && hash(fs.readFileSync(file)) !== v7Sha) {
  if (hash(fs.readFileSync(file)) !== v5Sha) throw new Error('Reconstructed v5 HTML differs');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-24dec-v6.patch'));
  if (hash(patch) !== v6PatchSha) throw new Error('Review v6 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v7Sha) {
  if (hash(fs.readFileSync(file)) !== v6Sha) throw new Error('Reconstructed HTML differs from v6 file');
  const patch = fs.readFileSync(path.join(__dirname, 'islamiyat-review-25dec-v7.patch'));
  if (hash(patch) !== v7PatchSha) throw new Error('Review v7 patch checksum mismatch');
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
  execFileSync('git', ['apply', '-'], { cwd: root, input: patch, stdio: ['pipe', 'inherit', 'inherit'] });
}
if (hash(fs.readFileSync(file)) !== v7Sha) throw new Error('Reconstructed HTML differs from v7 file');
console.log('Exact review HTML v7 confirmed:', v7Sha);
// Package the existing Qatami recording, byte-for-byte, so migrated alarms are offline.
const qatami = fs.readFileSync(file,'utf8').match(/"sheikh_nasser_qatami":"data:audio\/[^;]+;base64,([^"]+)"/);
if (!qatami) throw new Error('Missing embedded Qatami recording');
const qatamiBytes = Buffer.from(qatami[1],'base64');
if(qatamiBytes.length<10000)throw new Error('Invalid Qatami recording');
fs.writeFileSync(path.join(root,'android/app/src/main/res/raw/sheikh_nasser_qatami.mp3'),qatamiBytes);
for (const name of ['test-review-v2-prayers.cjs', 'test-review-v2-benefits.cjs', 'test-review-v3-iqama-stop.cjs', 'test-review-v4-location-audio.cjs', 'test-review-v5-language.cjs','test-review-v6.cjs','test-review-v6-periodic.cjs','test-review-v6-external-stop.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, name)], { cwd: root, stdio: 'inherit' });
}
