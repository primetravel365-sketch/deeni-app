const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('scripts/islamiyat-rating-volume-ui.js','utf8');
const ids=['v20-volume-mode','v20-volume-status','v20-rate-status','v20-rate-title','v20-rate-detail','v20-volume-label','v20-volume-help','v20-rate-button','v71-safe-panel'];
const nodes=Object.fromEntries(ids.map(id=>[id,{value:'notification',disabled:true,options:[{},{},{}],dataset:{},events:{},textContent:'',addEventListener(name,cb){this.events[name]=cb}}]));
let stored='notification',rating=0,fail=false,onLang,opened;
const ctx=vm.createContext({
 document:{documentElement:{lang:'ar'},getElementById:id=>nodes[id],addEventListener(){}},
 window:{Capacitor:{isNativePlatform:()=>true,Plugins:{PrayerExtras:{
  getPeriodicVolumeMode:async()=>({mode:stored}),
  setPeriodicVolumeMode:async({mode})=>{if(fail)throw Error('fail');stored=mode;return{mode}},
  openPlayStoreRating:async()=>{if(fail)throw Error('fail');rating++}
 }}},open:(...args)=>opened=args},
 MutationObserver:class {constructor(cb){onLang=cb}observe(){}}
});
(async()=>{
 vm.runInContext(source,ctx);await new Promise(setImmediate);
 const select=nodes['v20-volume-mode'];
 assert.equal(select.disabled,false);assert.equal(select.value,'notification');
 for(const mode of ['media','stop_on_change']){select.value=mode;await select.events.change();assert.equal(stored,mode);assert.equal(nodes['v20-volume-status'].textContent,'✓ تم الحفظ')}
 fail=true;select.value='media';await select.events.change();assert.equal(select.value,'stop_on_change');assert.match(nodes['v20-volume-status'].textContent,/تعذّر الحفظ/);
 fail=false;await nodes['v20-rate-button'].events.click();assert.equal(rating,1);fail=true;await nodes['v20-rate-button'].events.click();assert.match(nodes['v20-rate-status'].textContent,/تعذّر/);
 for(const lang of ['en','ur','fa','ku','ru','id','ms','hi','tr','ps','prs']){ctx.document.documentElement.lang=lang;onLang();assert.notEqual(nodes['v20-rate-title'].textContent,'قيّم تطبيق إسلاميات');assert.ok(select.options.every(o=>o.textContent.length>4))}
 ctx.window.Capacitor.isNativePlatform=()=>false;await nodes['v20-rate-button'].events.click();assert.equal(opened[0],'https://play.google.com/store/apps/details?id=com.deeni.islamiyat');
 const plugin=fs.readFileSync('android/app/src/main/java/com/deeni/app/PrayerExtrasPlugin.java','utf8');
 assert.match(plugin,/market:\/\/details\?id=/);assert.match(plugin,/setPackage\("com.android.vending"\)/);assert.match(plugin,/https:\/\/play.google.com\/store\/apps\/details\?id=/);
 const service=fs.readFileSync('android/app/src/main/java/com/deeni/app/PeriodicReminderService.java','utf8');
 assert.match(service,/volumeMode=pre\?PeriodicVolumePolicy.NOTIFICATION/);assert.match(service,/handler.postDelayed\(volumePoll,120L\)/);assert.match(service,/handler.removeCallbacksAndMessages\(null\)/);
 assert.doesNotMatch(service,/setStreamVolume|adjustStreamVolume|AccessibilityService/);
 console.log('PASS V20 bridge contract, translated controls, native failure rollback, Play Store fallback, default reminder behavior, scoped monitoring.');
})().catch(e=>{console.error(e);process.exitCode=1});
