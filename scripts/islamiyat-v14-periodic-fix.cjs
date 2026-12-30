const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
const replace=(a,b)=>{assert.equal(html.split(a).length,2,'Unexpected periodic fix anchor: '+a.slice(0,160));html=html.replace(a,()=>b)};
const moveStart=html.indexOf('<div id="prayer-notif-rows"></div>');
const cardStart=html.indexOf('<div class="reciter-item"',moveStart);
const cardEnd=html.indexOf('<button type="button" class="tasbih-btn" id="prayer-notif-save"',cardStart);
assert.ok(moveStart>0&&cardStart>moveStart&&cardEnd>cardStart);
const card=html.slice(cardStart,cardEnd).trimEnd();
replace(html.slice(moveStart,cardEnd),card+'\n            <div id="prayer-notif-rows"></div>\n            ');
replace('<div class="perm-lang-sheet" style="max-height:82vh; overflow-y:auto;">','<div class="perm-lang-sheet prayer-notif-layout">');
replace('onclick="closePrayerNotifSettings()">✕</div>\n            </div>\n            <div class="card"','onclick="closePrayerNotifSettings()">✕</div>\n            </div>\n            <div class="prayer-notif-scroll">\n            <div class="card"');
replace('<div class="ask-islam-chip-row" id="periodic-reminder-options" style="margin-bottom:0;"></div>','<div class="ask-islam-chip-row" id="periodic-reminder-options" style="margin-bottom:0;"></div>\n              <div id="periodic-save-status" role="status" aria-live="polite"></div>');
replace('<button type="button" class="tasbih-btn" id="prayer-notif-save" style="margin-top:14px;" onclick="savePrayerNotifSettings()">حفظ وإغلاق</button>','</div><div class="prayer-notif-footer"><button type="button" class="tasbih-btn" id="prayer-notif-save" onclick="savePrayerNotifSettings()">حفظ وإغلاق</button></div>');
replace('/* Periodic reminders: the selection is a draft until Save, reconciled with Android on launch. */','/* V14: periodic selection is its own persistent preference, independent of prayer settings. */');
replace('let periodicReminderIntervalMin=0;\ntry{const n=Number(localStorage.getItem(PERIODIC_KEY)); if(PERIODIC_MINUTES.includes(n))periodicReminderIntervalMin=n}catch{}\nlet periodicDraft=periodicReminderIntervalMin;',`const PERIODIC_PENDING_KEY="deeni_periodic_pending_v14";
function readPeriodicPreference(key){
 try{const v=localStorage.getItem(key);if(v!==null&&PERIODIC_MINUTES.includes(Number(v)))return Number(v)}catch{}
 return null;
}
let periodicReminderIntervalMin=readPeriodicPreference(PERIODIC_PENDING_KEY)??readPeriodicPreference(PERIODIC_KEY)??0;
let periodicDraft=periodicReminderIntervalMin;
let periodicHydrated=false;
let periodicUiState="";`);
replace(' periodicDraft=n;\n renderPeriodicReminderOptions();\n}',` // Save on selection, not on closing the long prayer settings sheet.
 try{
  localStorage.setItem(PERIODIC_PENDING_KEY,String(n));
  // The separate durable journal is written first, so a process restart cannot lose the choice.
  try{localStorage.setItem(PERIODIC_KEY,String(n))}catch{}
 }catch(error){periodicUiState="error";renderPeriodicReminderOptions();return}
 periodicDraft=periodicReminderIntervalMin=n;
 periodicUiState="saving";renderPeriodicReminderOptions();
 const result=schedulePeriodicReminders(true,n>0);
 const selectionRevision=periodicRevision;
 result.then(r=>{
  if(selectionRevision!==periodicRevision||periodicReminderIntervalMin!==n)return;
  periodicUiState=r?.ok?(r.exact===false&&n>0?"approximate":"saved"):"attention";
  renderPeriodicReminderOptions();
  if(!r?.ok&&r?.message)showToast(r.message);
 });
}`);
replace('  `<button type="button" class="ask-islam-chip ${periodicDraft===o.v?"sel":""}" aria-pressed="${periodicDraft===o.v}" onclick="setPeriodicReminderInterval(${o.v})">${o.label}</button>`).join("");\n}',`  \`<button type="button" class="ask-islam-chip \${periodicDraft===o.v?"sel":""}" aria-pressed="\${periodicDraft===o.v}" onclick="setPeriodicReminderInterval(\${o.v})">\${globalThis.islUiText?.(o.label)||o.label}</button>\`).join("");
 const status=document.getElementById("periodic-save-status");
 if(status){
  const messages={
   ar:["يُحفظ اختيارك تلقائيًا","جارٍ الحفظ…","تم حفظ اختيارك ✓","تم الحفظ؛ تحقّق من صلاحية الإشعارات والمنبهات الدقيقة","تم الحفظ؛ التوقيت تقريبي دون المنبهات الدقيقة","تعذّر حفظ الاختيار؛ أعد المحاولة"],
   en:["Your selection saves automatically","Saving…","Selection saved ✓","Saved; check notification and exact alarm permissions","Saved; timing is approximate without exact alarms","Could not save; try again"],
   ur:["آپ کا انتخاب خود محفوظ ہوتا ہے","محفوظ ہو رہا ہے…","انتخاب محفوظ ✓","محفوظ؛ اطلاعات اور الارم کی اجازت دیکھیں","درست الارم کے بغیر وقت تخمینی ہے","محفوظ نہیں ہوا؛ دوبارہ کوشش کریں"],
   fa:["انتخاب شما خودکار ذخیره می‌شود","در حال ذخیره…","انتخاب ذخیره شد ✓","ذخیره شد؛ مجوز اعلان و هشدار دقیق را بررسی کنید","بدون هشدار دقیق زمان تقریبی است","ذخیره نشد؛ دوباره تلاش کنید"],
   ku:["هەڵبژاردنەکەت خۆکارانە پاشەکەوت دەکرێت","پاشەکەوت دەکرێت…","پاشەکەوت کرا ✓","مۆڵەتی ئاگادارکردنەوە بپشکنە","بێ مۆڵەت کات نزیکەییە","پاشەکەوت نەکرا؛ دووبارە هەوڵ بدە"],
   ru:["Выбор сохраняется автоматически","Сохранение…","Выбор сохранён ✓","Сохранено; проверьте разрешения уведомлений и будильников","Без точных будильников время приблизительное","Не удалось сохранить; повторите попытку"],
   id:["Pilihan disimpan otomatis","Menyimpan…","Pilihan tersimpan ✓","Tersimpan; periksa izin notifikasi dan alarm tepat","Tanpa alarm tepat, waktu hanya perkiraan","Gagal menyimpan; coba lagi"],
   ms:["Pilihan disimpan secara automatik","Menyimpan…","Pilihan disimpan ✓","Disimpan; semak kebenaran notifikasi dan penggera","Tanpa penggera tepat, masa adalah anggaran","Gagal menyimpan; cuba lagi"],
   hi:["चयन अपने आप सहेजा जाता है","सहेजा जा रहा है…","चयन सहेजा गया ✓","सहेजा गया; सूचना और अलार्म अनुमतियाँ जाँचें","सटीक अलार्म के बिना समय अनुमानित है","सहेजा नहीं गया; पुनः प्रयास करें"],
   tr:["Seçiminiz otomatik kaydedilir","Kaydediliyor…","Seçim kaydedildi ✓","Kaydedildi; bildirim ve kesin alarm izinlerini kontrol edin","Kesin alarm olmadan zaman yaklaşık","Kaydedilemedi; tekrar deneyin"],
   ps:["ستاسې انتخاب په خپله خوندي کېږي","خوندي کېږي…","انتخاب خوندي شو ✓","خوندي شو؛ د خبرتیاوو او الارم اجازه وګورئ","له دقیق الارم پرته وخت اټکلي دی","خوندي نه شو؛ بیا هڅه وکړئ"],
   prs:["انتخاب شما خودکار ذخیره می‌شود","در حال ذخیره…","انتخاب ذخیره شد ✓","ذخیره شد؛ مجوز اعلان و هشدار دقیق را بررسی کنید","بدون هشدار دقیق زمان تقریبی است","ذخیره نشد؛ دوباره تلاش کنید"]
  };
  const lang=(document.documentElement.lang||"ar").split("-")[0];
  status.textContent=(messages[lang]||messages.ar)[({"":0,saving:1,saved:2,attention:3,approximate:4,error:5})[periodicUiState]??0];
  status.dataset.state=periodicUiState;
 }
}`);
const oldAndroidStart=html.indexOf('  if(isAndroid){\n   if(!nativePeriodic?.setPeriodic)');
const oldAndroidEnd=html.indexOf('  if(!plugin)return {ok:true,preview:true};',oldAndroidStart);
assert.ok(oldAndroidStart>0&&oldAndroidEnd>oldAndroidStart);
replace(html.slice(oldAndroidStart,oldAndroidEnd),`  if(isAndroid){
   if(!nativePeriodic?.setPeriodic||!nativePeriodic?.getPeriodic)return {ok:false,message:"تعذّر تحديث الإذكارات الدورية؛ أعد المحاولة من الإعدادات"};
   // Read native saved state before sending a default. A journaled explicit selection always wins.
   if(!periodicHydrated){
    const saved=await nativePeriodic.getPeriodic();
    if(revision!==periodicRevision)return {ok:true,stale:true};
    const pending=readPeriodicPreference(PERIODIC_PENDING_KEY),legacy=readPeriodicPreference(PERIODIC_KEY);
    const nativeMinutes=Number(saved?.minutes);
    const nativeValid=PERIODIC_MINUTES.includes(nativeMinutes);
    if(!nativeValid)throw Error("Invalid native periodic state");
    const chosen=pending??(saved.configured?nativeMinutes:legacy??nativeMinutes);
    periodicReminderIntervalMin=periodicDraft=chosen;
    try{localStorage.setItem(PERIODIC_KEY,String(chosen))}catch{}
    periodicHydrated=true;renderPeriodicReminderOptions();
   }
   const desired=periodicReminderIntervalMin;
   if(desired>0&&plugin&&requestPermission){
    try{await notificationPermission(plugin,true)}catch{}
   }
   if(revision!==periodicRevision||desired!==periodicReminderIntervalMin)return {ok:true,stale:true};
   // Never replace the user's preference with OFF because a system permission is missing.
   const result=await nativePeriodic.setPeriodic({minutes:desired});
   if(revision!==periodicRevision||desired!==periodicReminderIntervalMin)return {ok:true,stale:true};
   const persisted=Number(result?.minutes)===desired&&result?.configured===true;
   if(persisted){
    try{localStorage.setItem(PERIODIC_KEY,String(desired));if(readPeriodicPreference(PERIODIC_PENDING_KEY)===desired)localStorage.removeItem(PERIODIC_PENDING_KEY)}catch{}
   }
   if(!persisted||result?.ok!==true){
    try{localStorage.removeItem(PERIODIC_MARKER)}catch{}
    periodicUiState="attention";renderPeriodicReminderOptions();
    return {ok:false,message:persisted?"تم حفظ المدة؛ تحقّق من إذن الإشعارات والمنبهات الدقيقة":"تعذّر حفظ الإذكارات الدورية؛ أعد المحاولة"};
   }
   try{desired?localStorage.setItem(PERIODIC_MARKER,"native-v14:"+desired):localStorage.removeItem(PERIODIC_MARKER)}catch{}
   periodicUiState=desired&&result.exact===false?"approximate":"saved";renderPeriodicReminderOptions();
   return {ok:true,exact:result.exact,...(desired&&result.exact===false?{message:window.IslExactV13?.message()||"تم الحفظ؛ اسمح بالمنبهات الدقيقة لتشغيل الصوت في موعده."}:{})};
  }
`);
replace('  if(!plugin)return {ok:true,preview:true};','  if(!plugin){try{localStorage.setItem(PERIODIC_KEY,String(interval));localStorage.removeItem(PERIODIC_PENDING_KEY)}catch{}return {ok:true,preview:true};}');
replace(' const nextInterval=PERIODIC_MINUTES.includes(periodicDraft)?periodicDraft:0;','');
replace('  const oldKeys=["deeni_prayer_notif_prefs","deeni_notif_enabled",PERIODIC_KEY];','  const oldKeys=["deeni_prayer_notif_prefs","deeni_notif_enabled"];');
replace('   localStorage.setItem(oldKeys[2],String(nextInterval));\n','');
replace('  periodicReminderIntervalMin=nextInterval;\n','');
replace('  if(!nextInterval)offTasks.push(schedulePeriodicReminders(true));','  // Periodic preferences are committed by their own control and not by the prayer master.');
replace('  if(nextInterval)results.push(await schedulePeriodicReminders(true,false));','  // Let any in-flight periodic selection finish before closing; do not overwrite it.\n  const periodicResult=await periodicQueue.catch(()=>null);');
replace('  const message=results.find(result=>result?.message)?.message;','  const message=periodicResult?.message||results.find(result=>result?.message)?.message;');
replace('if(plugin&&(nextMaster||nextInterval)){','if(plugin&&nextMaster){');
const css=`
<style id="islamiyat-v14-periodic-layout">
#prayer-notif-settings-wrap .prayer-notif-layout{display:flex;flex-direction:column;box-sizing:border-box;max-height:min(84dvh,100%);overflow:hidden;padding:14px 16px 0;min-height:0;background:var(--card)}
#prayer-notif-settings-wrap .perm-lang-sheet-head{flex:none;margin-bottom:8px}
#prayer-notif-settings-wrap .prayer-notif-scroll{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:2px 1px 8px}
#prayer-notif-settings-wrap .prayer-notif-footer{flex:none;background:var(--card);padding:10px 0 max(16px,env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}
#prayer-notif-save{margin:0!important;min-height:48px}
#periodic-save-status{font-size:12px;line-height:1.6;width:100%;min-height:20px;font-weight:600;color:var(--text)}
#periodic-save-status[data-state="saved"]{color:var(--green)}
#periodic-save-status[data-state="attention"],#periodic-save-status[data-state="error"],#periodic-save-status[data-state="approximate"]{color:var(--text);border-inline-start:3px solid var(--gold);padding-inline-start:8px}
</style>`;
replace('</body>',css+'\n</body>');
// Parse the entire containing inline script without evaluating the giant app.
const f=html.indexOf('const PERIODIC_KEY'), a=html.lastIndexOf('<script>',f), b=html.indexOf('</script>',f);
assert.ok(a>=0&&b>f);new vm.Script(html.slice(a+8,b));
fs.writeFileSync(file,html);
console.log('PASS V14 periodic: immediate durable selection, native reconciliation, fixed save footer');
