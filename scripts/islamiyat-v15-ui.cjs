const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
const patch=(a,b)=>{assert.equal(html.split(a).length,2,'Unexpected V15 anchor: '+a.slice(0,180));html=html.replace(a,()=>b)};
const start=html.indexOf('<div class="reciter-item" style="margin-bottom:14px; flex-direction:column; align-items:flex-start; gap:10px;">',html.indexOf('id="prayer-notif-settings-wrap"'));
const end=html.indexOf('<div id="prayer-notif-rows"></div>',start);
assert.ok(start>0&&end>start);
const card=html.slice(start,end);
patch(card+'<div id="prayer-notif-rows"></div>','<div id="prayer-notif-rows"></div>\n            '+card.trimEnd());
patch('إذكارات دورية<div class="reciter-note">اختر المدة أو الإيقاف، ثم اضغط حفظ وإغلاق. مستقلة عن تنبيهات الصلاة.</div>','إذكارات دورية<div class="reciter-note" id="periodic-choice-note">اختر المدة أو الإيقاف؛ يُحفظ اختيارك تلقائيًا.</div>');
patch('<div id="periodic-save-status" role="status" aria-live="polite"></div>','<div class="periodic-save-line"><div id="periodic-save-status" role="status" aria-live="polite"></div><button type="button" id="periodic-choice-save" onclick="savePeriodicReminderChoice()">حفظ</button></div>');
patch('function setPeriodicReminderInterval(n){','function savePeriodicReminderChoice(){setPeriodicReminderInterval(periodicDraft)}\nfunction setPeriodicReminderInterval(n){');
patch(' const status=document.getElementById("periodic-save-status");',` const choiceText={
 ar:["حفظ","اختر المدة أو الإيقاف؛ يُحفظ اختيارك تلقائيًا."],
 en:["Save","Choose an interval or Off. Your choice is saved automatically."],
 ur:["محفوظ کریں","وقفہ یا بند منتخب کریں؛ انتخاب خود محفوظ ہوتا ہے۔"],
 fa:["ذخیره","فاصله یا خاموش را انتخاب کنید؛ انتخاب خودکار ذخیره می‌شود."],
 ku:["پاشەکەوتکردن","ماوە یان ناچالاک هەڵبژێرە؛ هەڵبژاردن خۆکارانە پاشەکەوت دەکرێت."],
 ru:["Сохранить","Выберите интервал или выключите; выбор сохранится автоматически."],
 id:["Simpan","Pilih interval atau nonaktif; pilihan disimpan otomatis."],
 ms:["Simpan","Pilih sela masa atau matikan; pilihan disimpan secara automatik."],
 hi:["सहेजें","अंतराल या बंद चुनें; चयन अपने आप सहेजा जाता है।"],
 tr:["Kaydet","Aralığı veya kapalıyı seçin; seçiminiz otomatik kaydedilir."],
 ps:["خوندي کول","موده یا بند وټاکئ؛ انتخاب مو په خپله خوندي کېږي."],
 prs:["ذخیره","فاصله یا خاموش را انتخاب کنید؛ انتخاب خودکار ذخیره می‌شود."]
 };
 const words=choiceText[(document.documentElement.lang||"ar").split("-")[0]]||choiceText.ar;
 const choiceSave=document.getElementById("periodic-choice-save"),choiceNote=document.getElementById("periodic-choice-note");
 if(choiceSave){choiceSave.textContent=words[0];choiceSave.disabled=periodicUiState==="saving"||savingPrayerPrefs;}
 if(choiceNote)choiceNote.textContent=words[1];
 const status=document.getElementById("periodic-save-status");`);
patch('ar:["يُحفظ اختيارك تلقائيًا","جارٍ الحفظ…","تم حفظ اختيارك ✓"','ar:["يُحفظ اختيارك تلقائيًا","جارٍ الحفظ…","✓ تم الحفظ"');
patch(' const lang=()=>labels[document.documentElement.lang]||labels.ar;',' const lang=()=>labels[(document.documentElement.lang||"ar").split("-")[0]]||labels.ar;');
patch(' let busy=false,allowed=null,rows=[];\n function paint(){',` const statusWords={
 ar:["✓ المنبهات الدقيقة مفعّلة","✗ المنبهات الدقيقة غير مفعّلة","منح الصلاحية","جارٍ التحقق من الصلاحية…","تعذّر التحقق من الصلاحية"],
 en:["✓ Exact alarms enabled","✗ Exact alarms disabled","Grant permission","Checking permission…","Unable to check permission"],
 ur:["✓ درست الارم فعال ہیں","✗ درست الارم غیر فعال ہیں","اجازت دیں","اجازت جانچ رہے ہیں…","اجازت کی تصدیق نہیں ہو سکی"],
 fa:["✓ هشدارهای دقیق فعال‌اند","✗ هشدارهای دقیق غیرفعال‌اند","اعطای مجوز","در حال بررسی مجوز…","بررسی مجوز ممکن نشد"],
 ku:["✓ ئاگادارکردنەوەی ورد چالاکە","✗ ئاگادارکردنەوەی ورد ناچالاکە","مۆڵەت بدە","پشکنینی مۆڵەت…","مۆڵەت نەپشکنرا"],
 ru:["✓ Точные будильники включены","✗ Точные будильники выключены","Предоставить разрешение","Проверка разрешения…","Не удалось проверить разрешение"],
 id:["✓ Alarm tepat waktu aktif","✗ Alarm tepat waktu tidak aktif","Berikan izin","Memeriksa izin…","Izin tidak dapat diperiksa"],
 ms:["✓ Penggera tepat diaktifkan","✗ Penggera tepat tidak diaktifkan","Berikan kebenaran","Menyemak kebenaran…","Kebenaran tidak dapat disemak"],
 hi:["✓ सटीक अलार्म सक्रिय हैं","✗ सटीक अलार्म सक्रिय नहीं हैं","अनुमति दें","अनुमति की जाँच हो रही है…","अनुमति की जाँच नहीं हो सकी"],
 tr:["✓ Kesin alarmlar etkin","✗ Kesin alarmlar devre dışı","İzin ver","İzin kontrol ediliyor…","İzin kontrol edilemedi"],
 ps:["✓ دقیقې خبرتیاوې فعالې دي","✗ دقیقې خبرتیاوې فعالې نه دي","اجازه ورکړئ","اجازه کتل کېږي…","اجازه ونه کتل شوه"],
 prs:["✓ هشدارهای دقیق فعال‌اند","✗ هشدارهای دقیق غیرفعال‌اند","اعطای مجوز","در حال بررسی مجوز…","بررسی مجوز ممکن نشد"]
 };
 let busy=false,allowed=null,checking=true,refreshId=0,rows=[];
 function paint(){`);
patch('  const a=lang();\n  for(const r of rows){\n   r.title.textContent=a[0];r.desc.textContent=a[1];r.status.textContent=allowed===true?a[2]:allowed===false?a[3]:"—";\n   r.button.textContent=a[4];r.button.disabled=busy||allowed===true;\n  }',`  const a=lang(),s=statusWords[(document.documentElement.lang||"ar").split("-")[0]]||statusWords.ar;
  for(const r of rows){
   r.title.textContent=a[0];r.desc.textContent=a[1];
   r.status.dataset.state=allowed===true?"granted":allowed===false?"denied":"unknown";
   r.status.textContent=allowed===true?s[0]:allowed===false?s[1]:s[checking?3:4];
   r.button.textContent=s[2];r.button.hidden=allowed===true;
   r.button.disabled=busy||checking||allowed===true;
  }`);
patch('  const api=plugin();if(!api)return;\n  try{allowed=(await api.canScheduleExactAlarms()).allowed===true;}catch{allowed=null;}paint();',`  const api=plugin();if(!api)return;
  const token=++refreshId;checking=true;paint();
  let value=null;
  try{const res=await api.canScheduleExactAlarms();if(typeof res?.allowed==="boolean")value=res.allowed;}catch{}
  if(token!==refreshId)return;
  allowed=value;checking=false;paint();`);
patch('  desc.className=welcome?"perm-row-sub":"setting-sub";status.className=desc.className;status.setAttribute("role","status");','  desc.className=welcome?"perm-row-sub":"setting-sub";status.className="isl-exact-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");');
patch('  copy.append(title,desc,status);wrap.append(copy,button);host.append(wrap);rows.push({title,desc,status,button});','  button.classList.add("isl-exact-grant");copy.append(title,desc,status);wrap.append(copy,button);host.append(wrap);rows.push({title,desc,status,button});paint();');
patch('</style>\n</body>','</style>\n<style id="islamiyat-v15-ui">\n.periodic-save-line{display:flex;align-items:center;gap:8px;width:100%}.periodic-save-line #periodic-save-status{flex:1 1 auto;width:auto;min-width:0}.periodic-save-line #periodic-save-status[data-state="saved"]{color:#136c38;background:#e2f6e7;border-radius:8px;padding:6px 9px;font-weight:800}.periodic-save-line #periodic-choice-save{flex:none;border:1px solid var(--green);border-radius:10px;padding:8px 13px;min-height:40px;font:inherit;font-weight:700;color:#fff;background:#147145;cursor:pointer}.periodic-save-line #periodic-choice-save:disabled{opacity:.6;cursor:wait}\n.isl-exact-status{display:block;width:fit-content;margin-top:7px;padding:6px 9px;border-radius:8px;line-height:1.45;font-size:13px;font-weight:800;color:var(--text);background:var(--card)}.isl-exact-status[data-state="granted"]{color:#136c38;background:#e2f6e7}.isl-exact-status[data-state="denied"]{color:#a32126;background:#fde9e9}.isl-exact-grant{color:#fff!important;background:#a32126!important;min-height:44px}.isl-exact-grant[hidden]{display:none!important}\n</style>\n</body>');
// Syntax-check both changed scripts without evaluating the rest of the application.
const f=html.indexOf('const PERIODIC_KEY='),a=html.lastIndexOf('<script>',f),b=html.indexOf('</script>',f);
assert.ok(a>=0&&b>f);new vm.Script(html.slice(a+8,b));
const x=html.indexOf('<script id="isl-exact-v13">'),y=html.indexOf('</script>',x);
assert.ok(x>=0&&y>x);new vm.Script(html.slice(html.indexOf('>',x)+1,y));
fs.writeFileSync(file,html);
console.log('PASS V15: prayer rows above periodic choices, manual and automatic save, permission state colors and native permission control');
