// Use the same verified iqama recording for settings previews and scheduled playback.
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto'), vm=require('node:vm');
const expected='7ed7578133a7305097eb3d12dfa0c87e01dec40c4e6de984e086a42c7ea9f2f1';
const obsolete='23e41cc1b9d0b5c8108ca589b4802262b8f4ea8594dc596a33e3dc9b8849c510';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=process.argv[2]||'www', file=base+'/index.html';
const sound=fs.readFileSync(base+'/sounds/iqama_real_moamen.m4a');
assert.equal(sha(sound),expected);
assert.deepEqual(fs.readFileSync('android/app/src/main/res/raw/iqama_real_moamen.m4a'),sound);
let html=fs.readFileSync(file,'utf8');
const inline=html.match(/const SND_IQAMA="data:audio\/mp4;base64,([A-Za-z0-9+/=]+)"/);
assert.ok(inline,'New embedded iqama missing');
assert.deepEqual(Buffer.from(inline[1],'base64'),sound);
const audioMap=/window\.islamiyatPreviewAudio\s*=\s*(\{[^}]*\})\s*;/;
const mapMatch=html.match(audioMap);assert.ok(mapMatch,'Preview map missing');
const preview=JSON.parse(mapMatch[1]);
const oldKey=/,"iqama":"data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)"/g;
if(Object.hasOwn(preview,'iqama')){
 assert.equal(sha(Buffer.from(preview.iqama.split(',')[1],'base64')),obsolete,'Unexpected prior preview recording');
 assert.equal([...mapMatch[1].matchAll(oldKey)].length,1);
 const fixed=mapMatch[0].replace(oldKey,'');
 html=html.replace(mapMatch[0],()=>fixed);
 const calls='window.islamiyatPreviewAudio.iqama,SND_IQAMA';
 assert.equal(html.split(calls).length-1,2,'Unexpected preview call sites');
 html=html.split(calls).join('SND_IQAMA');
 fs.writeFileSync(file,html);
}
const fixedMap=JSON.parse(html.match(audioMap)[1]);
assert.ok(!Object.hasOwn(fixedMap,'iqama'));
assert.ok(!html.includes('window.islamiyatPreviewAudio.iqama'));
for(const [key,val] of Object.entries(preview))if(key!=='iqama')assert.equal(fixedMap[key],val,'Unrelated preview changed: '+key);
assert.equal(Object.keys(fixedMap).length,Object.keys(preview).length-Number(Object.hasOwn(preview,'iqama')));
assert.match(html,/key:"iqama_"\+p\.key,iqamaMinutes,soundType:"bundled",source:"iqama_real_moamen"/);
assert.match(html,/inAppIqamaAudio\.src=SND_IQAMA/);
assert.ok(!html.includes('iqama_real_moamen.mp3'));
// Execute the actual two settings handlers with a spy; ensure they pass the
// new audio as the sole source (including when the user selects each prayer).
const grab=name=>{const re=new RegExp('function '+name+'\\([^)]*\\)\\{[^}]*\\}');const m=html.match(re);assert.ok(m,name);return m[0]};
const calls=[];
const ctx=vm.createContext({playRowPreviewSrc:(...args)=>calls.push(args)});
vm.runInContext('const SND_IQAMA="data:audio/mp4;base64,'+inline[1]+'";'+grab('toggleIqamaPreview')+'\n'+grab('previewIqamaRow'),ctx);
vm.runInContext('toggleIqamaPreview()',ctx);
for(const key of ['fajr','dhuhr','asr','maghrib','isha'])vm.runInContext('previewIqamaRow('+JSON.stringify(key)+',{stopPropagation(){}})',ctx);
assert.equal(calls.length,6);
for(const [index,call] of calls.entries()){
 assert.equal(call.length,2,'No stale fallback allowed');
 assert.equal(call[0],index===0?'iqama-preview-btn':'pn-toggle-preview-'+['fajr','dhuhr','asr','maghrib','isha'][index-1]);
 assert.equal(sha(Buffer.from(call[1].split(',')[1],'base64')),expected);
}
console.log('PASS V23: both preview handlers, all five prayer keys, foreground scheduled audio, native resource, and unchanged other muezzin previews use the intended sources.');
