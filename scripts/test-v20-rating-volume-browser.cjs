const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  const p=await ctx.newPage();
  await p.addInitScript(()=>{
    localStorage.setItem('deeni_perm_welcome_seen_v4','1');localStorage.setItem('deeni_onboarding_completed_v2','1');localStorage.setItem('deeni_startup_completed_v16','1');
    window.__volumeCalls=[];window.__ratingCalls=0;window.__fail=false;
    const listener=async()=>({remove:async()=>{}});
    const impl={
      Geolocation:{checkPermissions:async()=>({location:'granted',coarseLocation:'granted'}),getCurrentPosition:async()=>{throw Error('no GPS in test')}},
      LocalNotifications:{checkPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),getDeliveredNotifications:async()=>({notifications:[]}),getChannels:async()=>({channels:[]}),listChannels:async()=>({channels:[]})},
      PrayerExtras:{
        getPeriodicVolumeMode:async()=>({mode:localStorage.getItem('__native_test_mode')||'notification'}),
        setPeriodicVolumeMode:async({mode})=>{__volumeCalls.push(mode);if(__fail)throw Error('mock save failure');localStorage.setItem('__native_test_mode',mode);return {mode}},
        openPlayStoreRating:async()=>{__ratingCalls++;if(__fail)throw Error('mock unavailable')},
        getPeriodic:async()=>({minutes:0,configured:true,exact:true,notifications:true}),
        getSafeAudioSettings:async()=>({screenMode:'off',mediaControls:true,focusStop:false,adhan:true,iqama:true,reminders:true})
      },
      BatteryOptim:{getLocationServiceStatus:async()=>({enabled:true}),isIgnoringBatteryOptimizations:async()=>({ignoring:true}),getExactAlarmStatus:async()=>({granted:true}),canScheduleExactAlarms:async()=>({granted:true})}
    };
    const make=name=>new Proxy(impl[name]||{},{get:(t,k)=>t[k]||(k==='addListener'?listener:k==='then'?undefined:async()=>({}))});
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',isPluginAvailable:()=>true,Plugins:new Proxy({},{get:(t,k)=>t[k]||(t[k]=make(k))})};
  });
  await p.route('**/*',r=>r.request().url()==='http://islamiyat.test/'?r.fulfill({path:path.resolve('www/index.html'),contentType:'text/html; charset=utf-8'}):r.request().url()==='http://islamiyat.test/vendor/hls-1.6.13.light.min.js'?r.fulfill({path:path.resolve('www/vendor/hls-1.6.13.light.min.js'),contentType:'application/javascript'}):r.abort());
  async function settings(){
    await p.goto('http://islamiyat.test/',{waitUntil:'domcontentloaded',timeout:90000});
    await p.waitForFunction(()=>typeof activate==='function'&&document.querySelector('.screen.active')?.id==='islamiyat-gateway',{},{timeout:20000});
    await p.evaluate(()=>{activate('settings');document.getElementById('v71-safe-panel').open=true});
    await p.waitForFunction(()=>!document.getElementById('v20-volume-mode').disabled);
  }
  await settings();
  const select=p.locator('#v20-volume-mode'), status=p.locator('#v20-volume-status');
  assert.equal(await select.inputValue(),'notification');
  await select.selectOption('media');await p.waitForFunction(()=>document.querySelector('#v20-volume-status').dataset.state==='saved');
  assert.equal(await status.textContent(),'✓ تم الحفظ');
  await select.selectOption('stop_on_change');await p.waitForFunction(()=>localStorage.getItem('__native_test_mode')==='stop_on_change');
  await p.waitForFunction(()=>!document.getElementById('v20-volume-mode').disabled);
  await settings();assert.equal(await select.inputValue(),'stop_on_change');
  await p.evaluate(()=>{window.__fail=true});
  await select.selectOption('media');await p.waitForFunction(()=>!document.getElementById('v20-volume-mode').disabled);
  assert.equal(await select.inputValue(),'stop_on_change');
  assert.match(await status.textContent(),/تعذّر الحفظ/);
  await p.evaluate(()=>{window.__fail=false});
  const rating=p.locator('#v20-rate-button button');
  assert.equal(await rating.count(),5);
  for(let n=1;n<=5;n++){
    await rating.nth(n-1).click();
    assert.equal(await p.locator('#v20-rate-button [data-filled="true"]').count(),n);
    assert.equal(await rating.nth(n-1).getAttribute('aria-pressed'),'true');
    await p.waitForFunction(n=>window.__ratingCalls===n,n);
    await p.waitForFunction(()=>!document.querySelector('#v20-rate-button button').disabled);
  }
  await p.evaluate(()=>{window.__fail=true});
  await rating.nth(1).click();await p.waitForFunction(()=>document.querySelector('#v20-rate-status').textContent.includes('تعذّر'));
  for(const language of ['en','ur','fa','ku','ru','id','ms','hi','tr','ps','prs']){
    await p.evaluate(lang=>document.documentElement.lang=lang,language);
    await p.waitForFunction(()=>document.getElementById('v20-rate-title').textContent!=='قيّم تطبيق إسلاميات');
    const labels=await p.locator('#v20-volume-mode option').allTextContents();
    assert.equal(labels.length,3);assert.ok(labels.every(x=>x.length>4&&!x.includes('الوضع الحالي')));
  }
  await p.evaluate(()=>document.documentElement.lang='ar');
  await p.waitForFunction(()=>document.getElementById('v20-rate-title').textContent==='قيّم تطبيق إسلاميات');
  // Regression: exercise the real prayer-specific preview buttons, not just the embedded file.
  await p.evaluate(()=>{closePrayerNotifSettings();activate('settings');openPrayerNotifSettings();});
  const prayerSelect=p.locator('#prayer-notif-selected');
  for(const key of ['fajr','dhuhr','asr','maghrib','isha']){
    await prayerSelect.selectOption(key);
    const preview=p.locator('#pn-toggle-preview-'+key);
    await preview.click();
    assert.equal(await p.evaluate(()=>rowPreviewAudio.src===SND_IQAMA),true,'Wrong iqama played: '+key);
    assert.equal(await p.evaluate(()=>!Object.hasOwn(window.islamiyatPreviewAudio,'iqama')),true);
    await p.evaluate(()=>stopRowPreview());
  }
  await p.evaluate(()=>closePrayerNotifSettings());
  console.log('PASS: every real settings iqama preview button points to the new recording, with no stale fallback.');
  await p.evaluate(()=>{activate('radio');window.openHomeRadios()});
  await p.waitForFunction(()=>document.querySelector('#isl-dialog.open #radio-list:not([hidden])'));
  const stationButtons=p.locator('#isl-dialog #radio-list button[data-radio-station]');
  assert.equal(await stationButtons.count(),2);assert.ok(await stationButtons.nth(0).isVisible());assert.ok(await stationButtons.nth(1).isVisible());
  assert.equal(await p.locator('#isl-dialog #radio-list a').count(),0);
  assert.equal(await p.evaluate(()=>typeof window.Hls), 'function');
  console.log('PASS: actual radio dialog shows both direct stations, no external links, bundled HLS library loaded.');
  console.log('PASS: actual mobile settings UI; native rate call and failure feedback; default, two opt-in volume choices, persisted after reload, failed save rollback, language switching.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
