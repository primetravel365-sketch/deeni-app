const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('www/index.html','utf8');
const start=html.indexOf('const PERIODIC_KEY='),end=html.indexOf('const iqamaPreviewAudio=',start);
assert.ok(start>0&&end>start);
const source=html.slice(start,end);
const KEY='deeni_periodic_reminder_interval',PENDING='deeni_periodic_pending_v14';
const saveStart=html.indexOf('async function savePrayerNotifSettings(){'),saveEnd=html.indexOf('\nfunction applyRealTimings(',saveStart);
assert.ok(saveStart>0&&saveEnd>saveStart);
const openStart=html.indexOf('function openPrayerNotifSettings(){'),openEnd=html.indexOf('/* V14:',openStart);
assert.ok(openStart>0&&openEnd>openStart);
assert.equal(html.split('id="prayer-notif-save"').length,2);
assert.ok(html.indexOf('id="prayer-notif-rows"')<html.indexOf('id="periodic-reminder-options"'),'prayer rows precede periodic reminders');
assert.doesNotMatch(html,/periodic-choice-save|periodic-choice-note|savePeriodicReminderChoice/);
assert.match(html,/id="periodic-save-status" role="status" aria-live="polite" hidden/);
assert.match(html,/<\/div><div class="prayer-notif-footer"><button[^>]*id="prayer-notif-save"/);
const devices=()=>({minutes:0,configured:false,exact:true,notifications:true,calls:[],delay:null,fail:false,hang:false,restarts:[]});
function boot(store,phone,android=true){
 const timers=new Map();let timerId=0;
 const elements=new Map(),element=id=>{
  if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',hidden:true,dataset:{},style:{},scrollIntoView(){},classList:{toggle(){},add(){},remove(){}},setAttribute(){},getAttribute(){return 'false'},removeAttribute(){},append(){},parentElement:null});
  return elements.get(id);
 };
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const api={checkPermissions:async()=>({display:phone.notifications?'granted':'denied'}),requestPermissions:async()=>({display:phone.notifications?'granted':'denied'})};
 const extras={
  getPeriodic:async()=>({minutes:phone.minutes,configured:phone.configured,exact:phone.exact,notifications:phone.notifications}),
  setPeriodic:async({minutes,restart})=>{
   phone.calls.push(minutes);phone.restarts.push(restart);
   if(phone.hang)return new Promise(()=>{});
   if(phone.delay)await phone.delay;
   if(phone.fail)throw Error('simulated bridge failure');
   phone.minutes=minutes;phone.configured=true;
   return {minutes,configured:true,ok:minutes===0||phone.notifications,exact:phone.exact,notifications:phone.notifications,scheduledAt:minutes>0&&phone.notifications?Date.now()+minutes*60000:0};
  }
 };
 const ctx=vm.createContext({setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),console:{error(){},warn(){}},document:{getElementById:element,documentElement:{lang:'ar'},querySelector(){return null}},
 localStorage:storage,Capacitor:{isNativePlatform:()=>android,Plugins:{PrayerExtras:extras}},
 getNativeNotif:()=>android?api:null,showToast(){},stopRowPreview(){},renderPrayerNotifRows(){},updateNotifSettingsUI(){},scheduleAdhanNotifications:async()=>({ok:true}),
 prayerSchedule:[],adhanNotificationsEnabled:false,fajrFollowupEnabled:()=>false,adhanPhase:'',finishAdhanSequence(){},PERIODIC_REMINDER_SOUNDS:[],
 });
 ctx.window=ctx;
 vm.runInContext(source+'\n'+html.slice(openStart,openEnd)+'\n'+html.slice(saveStart,saveEnd)+'\nthis.run={select:setPeriodicReminderInterval,schedule:schedulePeriodicReminders,open:openPrayerNotifSettings,close:closePrayerNotifSettings,save:savePrayerNotifSettings,interval:()=>periodicReminderIntervalMin,queue:()=>periodicQueue};',ctx);
 return {run:ctx.run,element,timers,expire(){for(const [id,t] of [...timers]){assert.equal(t.ms,3500);timers.delete(id);t.fn()}}};
}
(async()=>{
 const store=new Map(),phone=devices();
 let app=boot(store,phone);await app.run.schedule();assert.equal(app.element('periodic-save-status').hidden,true);
 for(const minutes of [5,10,15,30]){
  app.run.open();app.run.select(minutes);
  assert.equal(app.element("periodic-save-status").hidden,false);assert.equal(app.element("periodic-save-status").dataset.state,"saved");
  assert.equal(store.get(PENDING),String(minutes),'selection journal before native callback');
  assert.equal(store.get(KEY),String(minutes),'selection mirror immediate');
  assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');assert.equal(app.element('periodic-save-status').style.order,minutes<=10?'3':'5');
  await app.run.queue();assert.equal(app.element('periodic-save-status').dataset.state,'saved');assert.equal(phone.restarts.at(-1),true);assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');
  assert.equal(app.element('periodic-save-status').hidden,false);assert.equal(app.timers.size,1);
  app.expire();assert.equal(app.element('periodic-save-status').hidden,true);assert.equal(app.element('periodic-save-status').textContent,'');
  assert.equal(phone.minutes,minutes,'automatic save retains selected interval');app.run.close();
  assert.equal(phone.minutes,minutes);
  assert.equal(store.get(PENDING),undefined);
  app=boot(store,phone);await app.run.schedule();app.run.open();
  assert.equal(app.run.interval(),minutes,'saved after reopening app');
  assert.equal(app.element('periodic-save-status').hidden,true,'no misleading confirmation on reopen');
  assert.match(app.element('periodic-reminder-options').innerHTML,new RegExp('aria-pressed="true" onclick="setPeriodicReminderInterval\\('+minutes+'\\)"'));
  await app.run.save();assert.equal(phone.minutes,minutes,'prayer master independent');
 }
 app.run.select(0);await app.run.queue();assert.equal(phone.minutes,0);assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');app.expire();assert.equal(app.element('periodic-save-status').hidden,true);app=boot(store,phone);await app.run.schedule();assert.equal(app.run.interval(),0);
 // Migration from v13 WebView selection, and native recovery when WebView storage is missing.
 const legacy=new Map([[KEY,'15']]),migration=devices();app=boot(legacy,migration);await app.run.schedule();assert.equal(migration.minutes,15);
 const recovered=new Map();app=boot(recovered,migration);await app.run.schedule();assert.equal(app.run.interval(),15);assert.equal(recovered.get(KEY),'15');
 // An explicit durable pending choice survives process termination before the bridge completes.
 const pending=new Map([[KEY,'15'],[PENDING,'5']]);app=boot(pending,migration);await app.run.schedule();assert.equal(migration.minutes,5);
 // Permission denial preserves user intent, never writes OFF.
 migration.notifications=false;app.run.select(10);let denied=await app.run.queue();assert.equal(denied.ok,false);assert.equal(migration.minutes,10);assert.equal(pending.get(KEY),'10');assert.equal(app.element('periodic-save-status').dataset.state,'attention');
 app=boot(pending,migration);await app.run.schedule();assert.equal(app.run.interval(),10);assert.equal(migration.minutes,10);
 migration.notifications=true;migration.exact=false;app.run.select(15);await app.run.queue();assert.equal(app.element('periodic-save-status').dataset.state,'approximate');app.run.select(10);let approx=await app.run.queue();assert.equal(approx.exact,false);assert.equal(migration.minutes,10);
 migration.exact=true;await app.run.schedule();assert.equal(migration.minutes,10);
 // Rapid taps while previous native request remains in flight must never reset the latest choice.
 let release;phone.delay=new Promise(r=>release=r);app=boot(store,phone);app.run.select(5);await new Promise(r=>setImmediate(r));app.run.select(15);app.run.select(30);release();phone.delay=null;await app.run.queue();assert.equal(phone.minutes,30);assert.equal(store.get(KEY),'30');
 assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');const oldTimer=[...app.timers.values()][0];
 app.run.select(5);await app.run.queue();assert.equal(app.timers.size,1);oldTimer.fn();assert.equal(app.element('periodic-save-status').hidden,false,'stale timeout must not dismiss latest save');app.expire();assert.equal(app.element('periodic-save-status').hidden,true);
 // A concurrent resume must wait for the latest schedule result for the explicit choice.
 app.run.select(15);await app.run.schedule();await new Promise(r=>setImmediate(r));assert.equal(phone.minutes,15);assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');
 // Bridge failure still journals the intent and restores on next launch.
 phone.fail=true;app.run.select(10);assert.equal((await app.run.queue()).ok,false);assert.equal(store.get(PENDING),'10');phone.fail=false;app=boot(store,phone);await app.run.schedule();assert.equal(phone.minutes,10);
 // Confirm the durable preference before the native callback, but do not show a duplicate success when it returns later.
 let resolveSlow;phone.delay=new Promise(r=>resolveSlow=r);app.run.select(15);await new Promise(r=>setImmediate(r));
 assert.equal(app.element('periodic-save-status').textContent,'✓ تم الحفظ');
 const feedback=[...app.timers].find(([,t])=>t.ms===3500);assert.ok(feedback);app.timers.delete(feedback[0]);feedback[1].fn();
 assert.equal(app.element('periodic-save-status').hidden,true);
 resolveSlow();phone.delay=null;await app.run.queue();assert.equal(phone.minutes,15);assert.equal(app.element('periodic-save-status').hidden,true);
 // A hung native callback must not leave the UI blank or freeze the queue.
 phone.hang=true;app.run.select(30);await new Promise(r=>setImmediate(r));
 assert.equal(app.element('periodic-save-status').dataset.state,'saved');
 const hung=[...app.timers].find(([id,t])=>t.ms===10000);assert.ok(hung);app.timers.delete(hung[0]);hung[1].fn();
 assert.equal((await app.run.queue()).ok,false);assert.equal(app.element('periodic-save-status').dataset.state,'error');
 phone.hang=false;app.run.select(5);await app.run.queue();assert.equal(phone.minutes,5);assert.equal(app.element('periodic-save-status').dataset.state,'saved');
 // Preview still retains the chosen interval.
 const web=new Map();app=boot(web,devices(),false);app.run.select(5);await app.run.queue();app=boot(web,devices(),false);assert.equal(app.run.interval(),5);
 console.log('PASS periodic V19: immediate visible local save, adjacent row, no repeat on delayed native acknowledgement, native alarm confirmed and bridge timeout recovery, automatic save, temporary success, no duplicate save button, no startup success, 5/10/15/30 reopen, OFF, migration, native recovery, interrupted save, permission denial/grant, approximate state, rapid taps, prayer-save independence, preview and fixed footer');
})().catch(e=>{console.error(e);process.exitCode=1});
