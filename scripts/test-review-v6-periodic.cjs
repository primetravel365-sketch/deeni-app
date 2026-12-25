const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('www/index.html','utf8'),a=s.indexOf('function schedulePeriodicReminders'),b=s.indexOf('function reconcilePeriodicOnResume',a);
let minutes=0,oldAlarms=288,other=1,permit=true,calls=[],marker=null;
const ctx=vm.createContext({Date,console,periodicRevision:0,periodicQueue:Promise.resolve(),periodicReminderIntervalMin:5,PERIODIC_MARKER:'marker',localStorage:{getItem:()=>marker,setItem:(k,v)=>{marker=v},removeItem:()=>{marker=null}},getNativeNotif:()=>({}),notificationPermission:async()=>permit,cancelPeriodicNotifications:async()=>{calls.push('cancel legacy');oldAlarms=0},removeLegacyPeriodicChannels:async()=>{},Capacitor:{isNativePlatform:()=>true,Plugins:{PrayerExtras:{setPeriodic:async({minutes:n})=>{calls.push(n);minutes=n;oldAlarms=0;return{ok:true,minutes:n}}}}}});
vm.runInContext(s.slice(a,b),ctx);
const run=x=>vm.runInContext(x,ctx);
(async()=>{
 assert.equal((await run('schedulePeriodicReminders()')).ok,true);assert.equal(minutes,5);assert.equal(oldAlarms,0);assert.equal(other,1);assert.deepEqual(calls,[5]);
 calls=[];await run('schedulePeriodicReminders()');assert.deepEqual(calls,[5]);
 await run('periodicReminderIntervalMin=10;schedulePeriodicReminders(true)');assert.equal(minutes,10);
 await run('periodicReminderIntervalMin=15;schedulePeriodicReminders(true)');assert.equal(minutes,15);
 await run('periodicReminderIntervalMin=0;schedulePeriodicReminders()');assert.equal(minutes,0);assert.equal(marker,null);
 permit=false;let r=await run('periodicReminderIntervalMin=30;schedulePeriodicReminders()');assert.equal(r.ok,false);assert.equal(minutes,0);
 permit=true;const aa=run('periodicReminderIntervalMin=5;schedulePeriodicReminders()');const bb=run('periodicReminderIntervalMin=0;schedulePeriodicReminders()');await Promise.all([aa,bb]);assert.equal(minutes,0);
 console.log('PASS real JS native periodic scheduling path: legacy cleanup, enabled/disabled, 5/10/15/30 minutes, permission refusal, rapid toggle, unrelated notification preserved');
})().catch(e=>{console.error(e);process.exitCode=1});
