const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('www/index.html','utf8');
const a=html.indexOf('const safeDefaults='),b=html.indexOf('window.IslApproved={',a);
assert(a>=0&&b>a);
const ids=['v71-screen-mode','v71-media','v71-focus','v71-adhan','v71-iqama','v71-reminders','v71-safe-status','v71-safe-fields','v71-safe-form'];
const events={};
const elements=Object.fromEntries(ids.map(id=>[id,{value:'',checked:false,textContent:'',disabled:false,addEventListener:(event,fn)=>{events[event]=fn}}]));
const defaults={screenMode:'off',mediaControls:true,focusStop:false,adhan:true,iqama:true,reminders:false};
let state={...defaults},native=true,fail=false,preview=null;
const api={getSafeAudioSettings:async()=>state,setSafeAudioSettings:async(draft)=>{if(fail)throw Error('native failed');state={...draft};return state;}};
const ctx=vm.createContext({$:id=>elements[id],native:()=>api,window:{Capacitor:{isNativePlatform:()=>native}},read:(_key,def)=>preview||def,write:(_key,value)=>{preview=value;return true;}});
vm.runInContext(html.slice(a,b),ctx);
const run=s=>vm.runInContext(s,ctx);
(async()=>{
 await run('refreshSafeAudio()');
 assert.equal(elements['v71-screen-mode'].value,'off');
 assert.equal(elements['v71-adhan'].checked,true);
 assert.equal(elements['v71-reminders'].checked,false);
 elements['v71-screen-mode'].value='sleep';
 elements['v71-reminders'].checked=true;events.change();
 await run('refreshSafeAudio()');assert.equal(elements['v71-screen-mode'].value,'sleep');
 await events.submit({preventDefault(){}});
 assert.equal(state.screenMode,'sleep');assert.equal(state.reminders,true);
 assert.match(elements['v71-safe-status'].textContent,/حُفظت/);
 fail=true;elements['v71-screen-mode'].value='change';events.change();
 await events.submit({preventDefault(){}});
 assert.equal(state.screenMode,'sleep');assert.match(elements['v71-safe-status'].textContent,/تعذّر/);
 fail=false;native=false;
 await events.submit({preventDefault(){}});
 assert.equal(preview.screenMode,'change');assert.match(elements['v71-safe-status'].textContent,/المعاينة فقط/);
 const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
 for(const key of ['POST_NOTIFICATIONS','SCHEDULE_EXACT_ALARM','FOREGROUND_SERVICE_MEDIA_PLAYBACK','RECEIVE_BOOT_COMPLETED','WAKE_LOCK','REQUEST_IGNORE_BATTERY_OPTIMIZATIONS','AzanPlaybackService','PeriodicReminderService','BootReceiver']){
  assert.ok(manifest.includes(key),'background permission/component missing: '+key);
 }
 assert.doesNotMatch(manifest,/SYSTEM_ALERT_WINDOW|BIND_ACCESSIBILITY_SERVICE|OptionalVolumeStopService/);
 assert.doesNotMatch(html,/enableExternalStop|disableExternalStop|externalStopStatus|requestOverlayAccess|getOverlayStatus/);
 const dir='android/app/src/main/java/com/deeni/app/';
 const nativeSource=fs.readFileSync(dir+'SafePlaybackControls.java','utf8');
 for(const str of ['ACTION_SCREEN_OFF','ACTION_SCREEN_ON','isInteractive()','unregisterReceiver','MediaSession','ACTION_PAUSE','ACTION_STOP','stopCurrent()','close()'])assert.ok(nativeSource.includes(str),str);
 assert.doesNotMatch(nativeSource,/cancelAll|cancelAlarm|AccessibilityService|dispatchKeyEvent/);
 for(const name of ['AzanPlaybackService','PeriodicReminderService']){
  const source=fs.readFileSync(dir+name+'.java','utf8');
  assert.match(source,/new SafePlaybackControls\(/);assert.match(source,/old\.close\(\)/);
 }
 assert.ok(!fs.existsSync(dir+'OptionalVolumeStopService.java'));
 console.log('PASS: saved/unsaved settings, native ack and failure, browser preview, removed sensitive access, retained background services, isolated playback controls.');
})().catch(e=>{console.error(e);process.exitCode=1});
