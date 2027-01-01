const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class El{constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.textContent=''}append(...els){this.children.push(...els)}replaceChildren(...els){this.children=els}setAttribute(k,v){this.attrs[k]=v}}
class AudioMock{constructor(){this.paused=true;this.events={};this.src=''}canPlayType(){return 'maybe'}addEventListener(k,cb){this.events[k]=cb}emit(k){this.events[k]?.()}pause(){this.paused=true}removeAttribute(k){if(k==='src')this.src=''}load(){}play(){this.paused=false;return Promise.resolve()}}
let instances=[];
class Hls{static Events={ERROR:'error'};static isSupported(){return true}constructor(){instances.push(this);this.handlers={}}on(k,cb){this.handlers[k]=cb}attachMedia(a){this.audio=a}loadSource(url){this.url=url}destroy(){this.destroyed=true}fail(){this.handlers.error?.(null,{fatal:true})}}
const list=new El('div');
const ctx=vm.createContext({Audio:AudioMock,window:{Hls,IslApproved:{reportWebAudio(){}}},document:{documentElement:{lang:'ar'},getElementById:()=>list,createElement:t=>new El(t),querySelector:()=>null},activeAudioEntry:null,nativePrayerBusy:false,updateGlobalAudioMini(){},setTimeout,clearTimeout});
vm.runInContext('function exclusiveAudioPlay(audio,stop){activeAudioEntry={audio,stop,priority:false};return audio.play()}',ctx);
vm.runInContext(fs.readFileSync('scripts/islamiyat-v22-radio-player.js','utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
run('renderRadioList()');assert.equal(list.children.length,2);assert.ok(list.children.every(r=>r.children.find(c=>c.tagName==='button')));assert.ok(list.children.every(r=>!r.children.some(c=>c.tagName==='a')));
list.children[0].children[2].onclick();assert.equal(run('radioPlayingIdx'),0);assert.match(instances[0].url,/webvideocore/);assert.equal(run('radioConnected'),false);
run('radioAudio.emit("playing")');assert.equal(run('radioConnected'),true);
list.children[1].children[2].onclick();assert.equal(instances[0].destroyed,true);assert.equal(run('radioPlayingIdx'),1);assert.match(instances[1].url,/kwikmotion/);
instances[0].fail();assert.equal(run('radioPlayingIdx'),1);
instances[1].fail();assert.equal(instances[1].destroyed,true);assert.match(run('radioAudio.src'),/kwikmotion/);assert.equal(run('radioPlayingIdx'),1);
run('radioAudio.emit("error")');assert.equal(run('radioPlayingIdx'),null);assert.equal(run('radioErrorIdx'),1);assert.equal(list.children[1].children[3].attrs.role,'status');
assert.doesNotMatch(list.children[1].children[3].textContent,/موقع/);
run('toggleRadioStation(0)');const prev=instances.at(-1);run('activeAudioEntry.stop()');assert.equal(prev.destroyed,true);assert.equal(run('radioPlayingIdx'),null);
run('nativePrayerBusy=true;toggleRadioStation(1)');assert.equal(run('radioPlayingIdx'),null);
run('nativePrayerBusy=false;toggleRadioStation(0);toggleRadioStation(0)');assert.equal(run('radioPlayingIdx'),null);
for(const lang of ['ar','en','ur','fa','ku','ru','id','ms','hi','tr','ps','prs']){ctx.document.documentElement.lang=lang;assert.equal(run('radioText(2)'),run('radioLabels['+JSON.stringify(lang)+'][2]'))}
console.log('PASS direct radio: both HTTPS streams, in-app controls, HLS-to-native retry, stale events, stop, prayer cancellation, language coverage.');
