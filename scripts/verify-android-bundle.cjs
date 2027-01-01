// Android bundle release-gate. No device required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base='android/app/src/main/assets/public';
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const scripts=['islamiyat-enhancements.js','islamiyat-ui-review.js','islamiyat-content-review.js'];
const integrated=html.includes('<!-- islamiyat-review-integrated-html -->');
// The APK must contain precisely the reviewed HTML, not an earlier transformed bundle.
const reviewManifest=JSON.parse(fs.readFileSync(path.join(__dirname,'review-2026-12-23-v2-parts','manifest.json'),'utf8'));
const copiedHash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(base,'index.html'))).digest('hex');
assert.equal(copiedHash,'1219237759f68bbdb1831f6fa2123473bc618f28d7902ea3a831e07515a6f719','APK HTML differs from the approved review file');

if(integrated){
  assert.ok(!html.includes('id="home-daily-dua"'), 'Removed daily dua control must stay absent');
  for(const id of ['ramadan-countdown','mushaf-reader']){
    assert.equal(html.split('id="'+id+'"').length-1,1,'Missing or duplicated screen control '+id);
  }
  assert.match(html,/scheduleFullAzan/,'Native adhan scheduling is missing');
}
if(!integrated) for(const name of scripts){
  assert.equal(html.split('<script defer src="'+name+'"></script>').length-1,1,
    'Missing or duplicated APK script: '+name);
  const source=fs.readFileSync(path.join(base,name),'utf8');
  assert.ok(source.length>500,'Unexpected empty script '+name);
  console.log('Verified copied Android module:',name);
}
const source=fs.readFileSync('android/app/src/main/java/com/deeni/app/AzanPlaybackService.java','utf8');
assert.match(source,/"content"\.equalsIgnoreCase\(local\.getScheme\(\)\)/,
  'Audio player must reject remote streaming URIs');
assert.match(source,/getIdentifier\(source, "raw", getPackageName\(\)\)/,
  'Offline audio must check for missing raw resource');
const audioDir='android/app/src/main/res/raw';
const files=fs.readdirSync(audioDir);
const voices=files.filter(x=>/^(azan_|sheikh_|yusuf_).*\.mp3$/i.test(x));
assert.ok(voices.length>=7,'Unexpected missing bundled muezzin files');
const removedVoices = ['sheikh_ahmed_nafees', 'sheikh_hafiz_ozcan', 'sheikh_abdulghaffar', 'yusuf_islam', 'sheikh_saber'];
for (const key of removedVoices) {
  assert.ok(!html.includes(key), 'Removed voice is still linked: '+key);
  for (const directory of [audioDir, path.join(base,'sounds/muezzins')]) {
    assert.ok(!fs.existsSync(path.join(directory,key+'.mp3')), 'Removed voice is still bundled: '+key);
  }
}
assert.ok(!fs.existsSync(path.join(base,'index.before_offline_muezzins.html')), 'Old preview is still bundled');
for(const file of voices){
  const stat=fs.statSync(path.join(audioDir,file));
  assert.ok(stat.size>10000,'Empty or invalid voice resource: '+file);
}
assert.ok(!fs.existsSync(path.join(audioDir,"sheikh_mansour_zahrani.mp3")));
assert.ok(!fs.existsSync(path.join(base,"sounds/muezzins/sheikh_mansour_zahrani.mp3")));
assert.ok(fs.existsSync(path.join(audioDir,"sheikh_nasser_qatami.mp3")));
assert.doesNotMatch(html, /rawKey:"sheikh_mansour_zahrani"|"sheikh_mansour_zahrani":"data:/);
console.log('Verified',voices.length,'offline muezzin files (content and licensing still require review).');
const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
assert.match(manifest,/android\.permission\.POST_NOTIFICATIONS/,
 'Android 13 notification permission missing from manifest');
assert.match(manifest,/android\.permission\.ACCESS_FINE_LOCATION/,
 'Precise-location permission missing from manifest');
assert.match(manifest,/android\.permission\.SCHEDULE_EXACT_ALARM/,'User-grant exact alarm permission missing');
assert.doesNotMatch(manifest,/android\.permission\.USE_EXACT_ALARM/,'Restricted exact alarm permission is not allowed');
assert.equal(html.split('id="isl-exact-v13"').length-1,1,'Permission-aware UI missing or duplicated');
const contentReview=integrated?html:fs.readFileSync(path.join(base,'islamiyat-content-review.js'),'utf8');
assert.match(contentReview,/requestPermissions\(\)/,
 'User-initiated notification permission request is missing');
const radioReview=integrated?html:fs.readFileSync(path.join(base,'islamiyat-enhancements.js'),'utf8');
assert.match(radioReview,/player\.src=stations\[0\]\.url/,
 'Quran radio initial station must be assigned before playback');
console.log('Verified notification permissions and Quran radio first-station initialization.');
const soundPlugin=fs.readFileSync('android/app/src/main/java/com/deeni/app/AzanSoundPlugin.java','utf8');
assert.match(soundPlugin,/call\.reject\("bundled adhan resource is missing:/,
 'The native scheduler must reject missing bundled voices before replacing alarms');
assert.match(soundPlugin,/call\.reject\("adhan voice must be an offline content URI"\)/,
 'The native scheduler must reject internet voices before replacing alarms');
assert.match(soundPlugin,/getCanonicalFile\(\)/,
 'Cached audio paths must be canonicalized to avoid traversal');
assert.match(soundPlugin,/getPath\(\)\.startsWith\(cache\.getPath\(\) \+ File\.separator\)/,
 'Cached audio must remain inside the app cache directory');
console.log('Verified native schedule rejection of invalid voices and path safety.');
const followupService=fs.readFileSync(
 'android/app/src/main/java/com/deeni/app/AzanPlaybackService.java','utf8');
const followupScheduler=fs.readFileSync(
 'android/app/src/main/java/com/deeni/app/AzanScheduler.java','utf8');
const followupPlugin=fs.readFileSync(
 'android/app/src/main/java/com/deeni/app/AzanSoundPlugin.java','utf8');
assert.match(followupService,/!"fajr"\.equals\(activePrayerKey\)/,
 'Fajr follow-up must never play with other prayers');
assert.match(followupService,/fajr_khayr_min_al_nawm/,
 'Fajr-only phrase needs its own dedicated raw resource');
assert.match(followupService,/lastPlayedDay/,
 'Fajr-only phrase must be guarded against duplicate playback');
assert.match(followupService,/now \+ 95000L >= deadline/,
 'Phrase must stop short of the actual iqama time');
assert.match(followupScheduler,/intent\.putExtra\("scheduledAtMillis", triggerAtMillis\)/,
 'Fajr follow-up must know the actual alarm occurrence');
assert.match(followupPlugin,/call\.getInt\("iqamaMinutes"\)/,
 'Fajr follow-up must use a real configured iqama interval');
console.log('Verified once-per-Fajr special phrase is gated after adhan and before iqama.');
console.log('APK module and offline audio safety gates passed.');


assert.match(html, /class="qibla-direction-marker"/, 'Qibla image is missing');
assert.match(html, /class="qibla-verse-ticker"/, 'Qibla verse ticker is missing');
// The approved integrated HTML retains the nearby-mosques tool; do not apply an older removal rule to it.
if(!integrated) assert.doesNotMatch(html, /isl-mosque-launch|overpass-api/, 'Removed nearby mosques feature is still active');
assert.match(followupService, /startAdhan\(adhan\), 2000L/, 'Adhan must wait two seconds after its announcement');
for (const prayer of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
  assert.ok(fs.existsSync(path.join(audioDir, 'adhan_' + prayer + '_now.wav')),
    'Missing local announcement for '+prayer);
}

assert.doesNotMatch(html, /schedulePrayerReminder\(alarm\)/, 'Standalone duplicate reminder still scheduled');
assert.doesNotMatch(followupService, /remaining < lead/, 'Late alarm delivery must still play the spoken announcement');

assert.match(html, /<dialog id="dua-library-dialog"/, 'Dua library sections must open inside a dialog');

// Only current native occurrence is stopped. No new alarm or future preference is cancelled.
assert.match(followupService,/PendingIntent\.getBroadcast\(this, 7802/);
assert.match(followupPlugin,/void stopIqamaNow\(PluginCall call\)/);
assert.match(html,/id="iqama-immediate-stop-v3"/);
assert.match(html,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);

assert.match(html,/id="islamiyat-v14-periodic-layout"/);
assert.match(html,/deeni_periodic_pending_v14/);
assert.match(html,/prayer-notif-footer/);
console.log("Verified periodic persistence and fixed footer in packaged HTML.");

assert.match(html,/id="islamiyat-v15-ui"/);
assert.doesNotMatch(html,/periodic-choice-save|periodic-choice-note|savePeriodicReminderChoice/);
assert.match(html,/id="periodic-save-status" role="status" aria-live="polite" hidden/);
assert.match(html,/periodicFeedbackTimer=setTimeout/);
assert.match(html,/},3500\)/);
assert.ok(html.indexOf('id="prayer-notif-rows"')<html.indexOf('id="periodic-reminder-options"'));
assert.match(html,/isl-exact-status\[data-state="granted"\]/);
assert.match(html,/isl-exact-status\[data-state="denied"\]/);
console.log("Verified V17 prayer order, automatic periodic save and exact permission states in packaged HTML.");

assert.match(html,/id="isl-v16-startup-state"/);
assert.ok(html.indexOf('id="isl-v16-startup-state"')<html.indexOf('id="islamiyat-splash"'));
assert.equal(html.split('window.showIslamiyatSplashThen=').length,2);
assert.match(html,/deeni_startup_completed_v16/);
assert.match(html,/showIslamiyatSplashThen\("islamiyat-gateway",0\)/);
assert.match(html,/APP_VERSION="V7\.4\.10/);
console.log("Verified one-time introduction and direct returning-user gateway in packaged HTML.");

assert.doesNotMatch(html,/if\(!userCoords\)showToast\('📍 يرجى منح الإذن للموقع/);
assert.match(html,/showPeriodicFeedback\("saved",feedbackToken\)/);
assert.match(html,/status\.style\.order=String\(periodicDraft===0\?1:periodicDraft<=10\?3:5\)/);
assert.match(html,/periodicBridgeWait\(nativePeriodic.setPeriodic/);
const periodicScheduler=fs.readFileSync('android/app/src/main/java/com/deeni/app/PeriodicReminderScheduler.java','utf8');
const periodicNotice=fs.readFileSync('android/app/src/main/java/com/deeni/app/PeriodicReminderNotice.java','utf8');
assert.match(periodicScheduler,/if\(!exact\)\{PeriodicReminderNotice.show\(c,gen\);return;\}/);
assert.match(periodicScheduler,/media service start rejected|Media service start rejected/);
assert.match(periodicNotice,/ch.setSound\(sound,attr\)/);
assert.match(periodicNotice,/PeriodicReminderScheduler.canPlay\(c,generation\)/);
console.log("Verified periodic audible fallback, native save confirmation and no false startup location prompt.");

assert.match(html,/id="v20-rate-button"/);
assert.match(html,/id="v20-volume-mode"/);
assert.match(html,/openPlayStoreRating/);
console.log("Verified V20 optional volume and rating UI in copied bundle.");

assert.equal((html.match(/class="v21-star" data-rating=/g)||[]).length,5);

const iqamaSha='7ed7578133a7305097eb3d12dfa0c87e01dec40c4e6de984e086a42c7ea9f2f1';
const iqamaName='iqama_real_moamen.m4a';
const iqama=fs.readFileSync(path.join(base,'sounds',iqamaName));
assert.equal(require('node:crypto').createHash('sha256').update(iqama).digest('hex'),iqamaSha);
assert.deepEqual(fs.readFileSync(path.join('android/app/src/main/res/raw',iqamaName)),iqama);
const inlineIqama=html.match(/const SND_IQAMA="data:audio\/mp4;base64,([A-Za-z0-9+/=]+)"/);
assert.ok(inlineIqama);
assert.deepEqual(Buffer.from(inlineIqama[1],'base64'),iqama);
assert.ok(!html.includes('iqama_real_moamen.mp3'));
assert.ok(!fs.existsSync('android/app/src/main/res/raw/iqama_real_moamen.mp3'));
console.log('V21 verified identical new iqama in native raw, offline web and HTML, with the original recording quality.');

assert.match(html,/https:\/\/service\.webvideocore\.net\/[^" ]+\.m3u8/);
assert.match(html,/https:\/\/live\.kwikmotion\.com\/sbrksaquranradiolive\/srpksaquranradio\/playlist\.m3u8/);
assert.doesNotMatch(html,/Radio-Quran-(?:Cairo|Saudi)\.html/);
assert.match(html,/script src="vendor\/hls-1\.6\.13\.light\.min\.js"/);
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(base,'vendor/hls-1.6.13.light.min.js'))).digest('hex'),'3ff29c965f23f6e45d0a33886ea959bd87a9fc4565825e9b7e85270d40fdaaaa');
console.log('V22 direct Quran radio and bundled HLS engine verified.');

assert.doesNotMatch(html,/window\.islamiyatPreviewAudio\.iqama/);
assert.doesNotMatch(html,/"iqama":"data:audio\/mpeg;base64,/);
assert.match(html,/function previewIqamaRow\(key,event\)\{event\?\.stopPropagation\(\);playRowPreviewSrc\("pn-toggle-preview-"\+key,SND_IQAMA\)\}/);
assert.match(html,/function toggleIqamaPreview\(\)\{playRowPreviewSrc\("iqama-preview-btn",SND_IQAMA\)\}/);
console.log('V23 verified copied HTML contains only the new iqama recording for both settings preview handlers.');
