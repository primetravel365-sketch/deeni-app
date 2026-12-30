const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   localStorage.setItem('deeni_perm_welcome_seen_v4','1');localStorage.setItem('deeni_onboarding_completed_v2','1');localStorage.setItem('deeni_startup_completed_v16','1');
   window.__calls=[];window.__done=[];window.__toasts=[];let minutes=0,configured=false;
   const observe=()=>{const toast=document.getElementById('toast');if(toast)new MutationObserver(()=>{if(toast.textContent)__toasts.push(toast.textContent)}).observe(toast,{childList:true,subtree:true,characterData:true});};
   document.addEventListener('DOMContentLoaded',observe,{once:true});
   const listener=async()=>({remove:async()=>{}});
   const impl={
    Geolocation:{checkPermissions:async()=>({location:'granted',coarseLocation:'granted'}),requestPermissions:async()=>{__calls.push(['locationRequest']);return {location:'granted',coarseLocation:'granted'}},getCurrentPosition:async()=>{throw Error('mock GPS temporarily unavailable')}},
    LocalNotifications:{checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),getDeliveredNotifications:async()=>({notifications:[]}),getChannels:async()=>({channels:[]}),listChannels:async()=>({channels:[]})},
    PrayerExtras:{getPeriodic:async()=>{__calls.push(['getPeriodic']);return {minutes,configured,exact:true,notifications:true}},setPeriodic:async({minutes:n,restart})=>{__calls.push(['setPeriodic',n,restart]);await new Promise(r=>setTimeout(r,n===5?1400:250));minutes=n;configured=true;__done.push(n);return {minutes,configured,ok:true,exact:true,notifications:true,scheduledAt:n?Date.now()+n*60000:0}}},
    BatteryOptim:{getLocationServiceStatus:async()=>({enabled:true}),isIgnoringBatteryOptimizations:async()=>({ignoring:true}),getExactAlarmStatus:async()=>({granted:true}),canScheduleExactAlarms:async()=>({granted:true})}
   };
   const make=name=>new Proxy(impl[name]||{},{get:(t,k)=>t[k]||(k==='addListener'?listener:k==='then'?undefined:async()=>({}))});
   window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',isPluginAvailable:()=>true,Plugins:new Proxy({},{get:(t,k)=>t[k]||(t[k]=make(k))})};
  });
  await p.route('**/*',r=>r.request().url()==='http://islamiyat.test/'?r.fulfill({path:path.resolve('www/index.html'),contentType:'text/html; charset=utf-8'}):r.abort());
  await p.goto('http://islamiyat.test/',{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForFunction(()=>typeof openPrayerNotifSettings==='function'&&document.querySelector('.screen.active')?.id==='islamiyat-gateway',{},{timeout:20000});
  assert.equal(await p.evaluate(()=>__calls.some(c=>c[0]==='locationRequest')),false);
  assert.doesNotMatch(await p.locator('#toast').textContent()||'',/يرجى منح الإذن للموقع/);
  await p.evaluate(()=>{activate('prayers');openPrayerNotifSettings()});
  const reminder=p.locator('#periodic-reminder-options button').nth(1);
  await reminder.click({timeout:15000});
  await p.waitForFunction(()=>document.getElementById('periodic-save-status')?.dataset.state==='saved',{},{timeout:15000});
  const status=p.locator('#periodic-save-status');
  assert.equal(await status.isVisible(),true);
  assert.equal(await p.evaluate(()=>__done.includes(5)),false,'confirmation must appear before native callback');
  await p.waitForFunction(()=>{
    const el=document.getElementById('periodic-save-status'),scroll=el.closest('.prayer-notif-scroll'),b=el.getBoundingClientRect(),c=scroll.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    return b.height>0&&b.top>=Math.max(c.top,0)-1&&b.bottom<=Math.min(c.bottom,innerHeight)+1&&el.contains(hit);
  },{},{timeout:2000}); // visible inside the sheet, not clipped or covered by its footer
  const position=await p.evaluate(()=>{
    const el=document.getElementById('periodic-save-status'),b=el.getBoundingClientRect(),selected=document.querySelector('#periodic-reminder-options .sel').getBoundingClientRect();
    return {below:b.top>=selected.bottom-1,gap:b.top-selected.bottom};
  });
  assert.equal(position.below,true);assert.ok(position.gap<30,'feedback must be directly below selected row');
  assert.equal((await status.textContent()).trim(),'✓ تم الحفظ');
  assert.equal(await p.evaluate(()=>localStorage.getItem('deeni_periodic_reminder_interval')),'5');
  await p.waitForFunction(()=>__done.includes(5));
  assert.equal(await p.evaluate(()=>__calls.some(c=>c[0]==='setPeriodic'&&c[1]===5&&c[2]===true)),true);
  await p.waitForFunction(()=>document.getElementById('periodic-save-status').hidden,{},{timeout:6000});
  await p.evaluate(()=>{closePrayerNotifSettings();openPrayerNotifSettings()});
  assert.equal(await p.locator('#periodic-reminder-options button').nth(1).getAttribute('aria-pressed'),'true');
  assert.equal(await status.isVisible(),false);
  console.log('PASS actual rendered HTML: mobile tap, immediate confirmation below selected row, unoccluded viewport, native bridge payload, timeout, reopen, no startup false permission request. Native audio still requires a device.');
  if(errors.length)console.log('Other browser errors:',errors.slice(0,10).join('; '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
