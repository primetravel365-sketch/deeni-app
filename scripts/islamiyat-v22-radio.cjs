const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
assert.equal(crypto.createHash('sha256').update(html).digest('hex'),'4338038a0cc2e01f90e04013fe43f46228cefffb492e11ede0e76fe4d3a9e88a','Unexpected V21 base');
const a=html.indexOf('const QURAN_RADIO_STATIONS='),b=html.indexOf('function goHome()',a);
assert.ok(a>=0&&b>a&&b-a<10000);
const source=fs.readFileSync('scripts/islamiyat-v22-radio-player.js','utf8');
html=html.slice(0,a)+source+'\n'+html.slice(b);
const listeners=html.indexOf('radioAudio.addEventListener("playing"'),last=html.indexOf('renderRadioList();const I18N=',listeners);
assert.ok(listeners>=0&&last>listeners&&last-listeners<2000);
html=html.slice(0,listeners)+html.slice(last);
function patch(from,to){assert.equal(html.split(from).length,2,from.slice(0,100));html=html.replace(from,()=>to)}
patch('APP_VERSION="V7.4.9 — نسخة تجريبية"','APP_VERSION="V7.4.10 — نسخة تجريبية"');
patch('null!==radioPlayingIdx&&(radioAudio.pause(),radioPlayingIdx=null,renderRadioList())','null!==radioPlayingIdx&&stopRadioPlayback()');
patch('{id:109082,name:"إذاعة القرآن الكريم - السعودية",url:"https://stream.radiojar.com/0tpy1h0kxtzuv"},','');
// Avoid duplicate broken RadioJar entries returned dynamically by the existing API.
const needle='typeof x.url===\'string\'&&/^https:\\/\\//i.test(x.url)';
assert.equal(html.split(needle).length-1,2);
html=html.split(needle).join(needle+"&&!/\\/(?:0tpy1h0kxtzuv|8s5u5tpdtwzuv)(?:[/?#]|$)/i.test(x.url)");
assert.ok(!html.includes('Radio-Quran-Cairo.html')&&!html.includes('Radio-Quran-Saudi.html'));
assert.ok(!html.includes('stream.radiojar.com/0tpy1h0kxtzuv'));
assert.ok(html.endsWith('</body></html>'));
html=html.slice(0,-14)+'<script src="vendor/hls-1.6.13.light.min.js"></script></body></html>';
fs.writeFileSync(file,html);
console.log('V22 direct HTTPS Quran radio: embedded playback, no external links.');
