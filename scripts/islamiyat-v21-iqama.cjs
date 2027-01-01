// Replace only the iqama recording, preserving resource name, channels and schedules.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const file='www/index.html', basename='iqama_real_moamen';
const sound=fs.readFileSync('www/sounds/'+basename+'.m4a');
const sha='7ed7578133a7305097eb3d12dfa0c87e01dec40c4e6de984e086a42c7ea9f2f1';
assert.equal(crypto.createHash('sha256').update(sound).digest('hex'),sha);
assert.deepEqual(fs.readFileSync('android/app/src/main/res/raw/'+basename+'.m4a'),sound);
let html=fs.readFileSync(file,'utf8');
const old=/const SND_IQAMA\s*=\s*"data:audio\/mpeg;base64,[A-Za-z0-9+/=]+"/g;
assert.equal([...html.matchAll(old)].length,1,'Missing original inline IQAMA');
assert.equal(html.split(basename+'.mp3').length-1,4,'Unexpected original IQAMA filenames');
html=html.replace(old,()=> 'const SND_IQAMA="data:audio/mp4;base64,'+sound.toString('base64')+'"');
html=html.split(basename+'.mp3').join(basename+'.m4a');
assert.equal(html.split(basename+'.m4a').length-1,4);
assert.match(html,/source:\s*"iqama_real_moamen"/);
assert.ok(html.includes('iqama_ch_v5'));
fs.writeFileSync(file,html);
console.log('V21: original AAC stream copied to M4A; offline HTML and Android raw use same sound.');
