const fs=require('node:fs'),assert=require('node:assert/strict');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
function patch(a,b){assert.equal(html.split(a).length,2,'Unexpected V18 anchor: '+a.slice(0,140));html=html.replace(a,()=>b)}
// An absent GPS fix at cold boot does not mean a denied location permission.
patch(` bootstrapProfile();
 if(!userCoords)showToast('📍 يرجى منح الإذن للموقع — فعِّله من شاشة "أوقات الصلاة" أو الإعدادات، حتى تكون مواقيت الصلاة والأذان والقبلة دقيقة فعليًا من مكانك');`,
 ' bootstrapProfile();\n // GPS refresh is silent on startup; do not mistake the pending fix for a denied permission.');
// The first-launch permission flow and explicitly requested location remain intact.
patch('if(permissions?.location!=="granted"){\n    try{permissions=await provider.requestPermissions({permissions:["location","coarseLocation"]})}catch{}',
 'if(permissions?.location!=="granted"&&permissions?.coarseLocation!=="granted"){\n    try{permissions=await provider.requestPermissions({permissions:["location","coarseLocation"]})}catch{}');
// Periodic choices are independent of the prayer save operation, including the busy CSS.
patch('#prayer-notif-settings-wrap[aria-busy="true"] .perm-toggle,\n#prayer-notif-settings-wrap[aria-busy="true"] #periodic-reminder-options{pointer-events:none;opacity:.7}',
 '#prayer-notif-settings-wrap[aria-busy="true"] .perm-toggle{pointer-events:none;opacity:.7}');
patch(' if(savingPrayerPrefs||!PERIODIC_MINUTES.includes(n))return;', ' if(!PERIODIC_MINUTES.includes(n))return;');
const saving={ar:"جارٍ الحفظ…",en:"Saving…",ur:"محفوظ ہو رہا ہے…",fa:"در حال ذخیره…",ku:"پاشەکەوت دەکرێت…",ru:"Сохранение…",id:"Menyimpan…",ms:"Menyimpan…",hi:"सहेजा जा रहा है…",tr:"Kaydediliyor…",ps:"خوندي کېږي…",prs:"در حال ذخیره…"};
const start=html.indexOf('  const messages={',html.indexOf('function renderPeriodicFeedback(){')),end=html.indexOf('\n  };',start);
assert.ok(start>0&&end>start);
let old=html.slice(start,end);
let next=old.replace(/^(\s+)(\w+):\["","",/gm,(_,ws,lang)=>ws+lang+':["",'+JSON.stringify(saving[lang])+',');
assert.ok(next!==old);
next=next.replace('"تم الحفظ؛ تحقّق من صلاحية الإشعارات والمنبهات الدقيقة","تم الحفظ؛ التوقيت تقريبي دون المنبهات الدقيقة"', '"✓ تم الحفظ؛ اسمح بالإشعارات من إعدادات الهاتف لتعمل الإذكارات","✓ تم الحفظ؛ قد يتأخر الصوت دون المنبهات الدقيقة"');
next=next.replace("تعذّر حفظ الاختيار؛ أعد المحاولة","تعذّر تأكيد تشغيل الإذكارات؛ أعد المحاولة");
patch(old,next);
patch('({"":0,saved:2,attention:3,approximate:4,error:5})','({"":0,saving:1,saved:2,attention:3,approximate:4,error:5})');
patch(' periodicUiState="saving";renderPeriodicReminderOptions();',' periodicUiState="saving";periodicHydrated=true;showPeriodicFeedback("saving",feedbackToken);renderPeriodicReminderOptions();');
patch('  periodicUiState=r?.ok&&!r.stale?(r.exact===false&&n>0?"approximate":"saved"):"attention";',
 '  periodicUiState=r?.ok&&!r.stale?(r.exact===false&&n>0?"approximate":"saved"):(r?.persisted&&r.notifications===false?"attention":"error");');
// Bound the native wait; a missing bridge reply must not freeze every later selection.
patch('function schedulePeriodicReminders(force=false,requestPermission=false){',
`function periodicBridgeWait(promise,ms=10000){
 let timer;return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Periodic bridge timeout")),ms)})]).finally(()=>clearTimeout(timer));
}
function schedulePeriodicReminders(force=false,requestPermission=false){`);
patch('const saved=await nativePeriodic.getPeriodic();','const saved=await periodicBridgeWait(nativePeriodic.getPeriodic());');
patch(`   if(desired>0&&plugin&&requestPermission){
    try{await notificationPermission(plugin,true)}catch{}
   }
   if(revision!==periodicRevision||desired!==periodicReminderIntervalMin)return {ok:true,stale:true};
   // Never replace the user's preference with OFF because a system permission is missing.
   const result=await nativePeriodic.setPeriodic({minutes:desired});`,
`   if(revision!==periodicRevision||desired!==periodicReminderIntervalMin)return {ok:true,stale:true};
   // Commit the selection in Android first. The local notification permission prompt must
   // never stand between the explicit choice and the native persistence call.
   let result=await periodicBridgeWait(nativePeriodic.setPeriodic({minutes:desired,restart:force}));
   if(revision!==periodicRevision||desired!==periodicReminderIntervalMin)return {ok:true,stale:true};
   if(desired>0&&result?.notifications===false&&plugin&&requestPermission){
    try{
     if(await periodicBridgeWait(notificationPermission(plugin,true),20000)&&revision===periodicRevision&&desired===periodicReminderIntervalMin)
      result=await periodicBridgeWait(nativePeriodic.setPeriodic({minutes:desired,restart:force}));
    }catch{}
   }`);
patch('return {ok:false,message:persisted?"تم حفظ المدة؛ تحقّق من إذن الإشعارات والمنبهات الدقيقة":"تعذّر حفظ الإذكارات الدورية؛ أعد المحاولة"};',
 'return {ok:false,persisted,notifications:result?.notifications,message:result?.notifications===false?"تم حفظ المدة؛ اسمح بالإشعارات من إعدادات الهاتف":persisted?"تم حفظ المدة لكن تعذّرت الجدولة؛ أعد الاختيار":"تعذّر حفظ الإذكارات الدورية؛ أعد المحاولة"};');
// Use exactly the confirmed native alarm mode, and do not promise exact timing on fallback.
patch('...(desired&&result.exact===false?{message:window.IslExactV13?.message()||"تم الحفظ؛ اسمح بالمنبهات الدقيقة لتشغيل الصوت في موعده."}:{} )'.replace(":{} )",":{})"),'...(desired&&result.exact===false?{message:"تم الحفظ؛ قد يتأخر صوت الإذكارات إلى أن تسمح بالمنبهات الدقيقة."}:{})');
patch('   const persisted=Number(result?.minutes)===desired&&result?.configured===true;', 
 '   const persisted=Number(result?.minutes)===desired&&result?.configured===true;\n   const armed=desired===0||Number(result?.scheduledAt)>0;');
patch('   if(!persisted||result?.ok!==true){','   if(!persisted||result?.ok!==true||!armed){');
patch('APP_VERSION="V7.4.5 — نسخة تجريبية"','APP_VERSION="V7.4.6 — نسخة تجريبية"');
fs.writeFileSync(file,html);
console.log('V18: no false location permission toast, independent periodic selection, visible pending state, bounded bridge, persisted native preference before permission prompt.');
