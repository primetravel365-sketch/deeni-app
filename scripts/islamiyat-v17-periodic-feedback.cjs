const fs=require('node:fs'),assert=require('node:assert/strict');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
function patch(a,b){
 assert.equal(html.split(a).length,2,'Unexpected V17 anchor: '+a.slice(0,130));
 html=html.replace(a,()=>b);
}
patch('<div class="reciter-name">إذكارات دورية<div class="reciter-note" id="periodic-choice-note">اختر المدة أو الإيقاف؛ يُحفظ اختيارك تلقائيًا.</div></div>',
 '<div class="reciter-name">إذكارات دورية</div>');
patch('<div class="periodic-save-line"><div id="periodic-save-status" role="status" aria-live="polite"></div><button type="button" id="periodic-choice-save" onclick="savePeriodicReminderChoice()">حفظ</button></div>',
 '<div id="periodic-save-status" role="status" aria-live="polite" hidden></div>');
// Remove the obsolete button/label styling without changing the exact alarm permission UI.
const cssStart=html.indexOf('.periodic-save-line{'),cssEnd=html.indexOf('\n.isl-exact-status{',cssStart);
assert.ok(cssStart>0&&cssEnd>cssStart);
patch(html.slice(cssStart,cssEnd),
 '#periodic-save-status[hidden]{display:none!important}\n#periodic-save-status[data-state="saved"]{color:var(--green);font-weight:800;text-align:center;margin-top:6px}');
patch('let periodicUiState="";','let periodicUiState="";\nlet periodicFeedbackState="",periodicFeedbackTimer=null,periodicFeedbackRevision=0;');
const uiStart=html.indexOf(' const choiceText={'),uiEnd=html.indexOf(' const status=document.getElementById("periodic-save-status");',uiStart);
assert.ok(uiStart>0&&uiEnd>uiStart);
patch(html.slice(uiStart,uiEnd),' renderPeriodicFeedback();\n}\nfunction renderPeriodicFeedback(){\n');
const msgStart=html.indexOf('  const messages={',html.indexOf('function renderPeriodicFeedback(){')),msgEnd=html.indexOf('\n  };',msgStart);
assert.ok(msgStart>0&&msgEnd>msgStart);
const oldMessages=html.slice(msgStart,msgEnd);
// Inactive status is blank in every already supported language.
const messages=oldMessages.replace(/^(\s+\w+:\[)"[^"]*","[^"]*",/gm,'$1"","",');
assert.notEqual(messages,oldMessages);
patch(oldMessages,messages);
patch('  status.textContent=(messages[lang]||messages.ar)[({"":0,saving:1,saved:2,attention:3,approximate:4,error:5})[periodicUiState]??0];\n  status.dataset.state=periodicUiState;',
 '  const message=(messages[lang]||messages.ar)[({"":0,saved:2,attention:3,approximate:4,error:5})[periodicFeedbackState]??0];\n  status.textContent=message;\n  status.dataset.state=periodicFeedbackState;\n  status.hidden=!message;');
patch('function savePeriodicReminderChoice(){setPeriodicReminderInterval(periodicDraft)}',
 `function showPeriodicFeedback(state,token){
 if(token!==periodicFeedbackRevision)return;
 if(periodicFeedbackTimer!==null){clearTimeout(periodicFeedbackTimer);periodicFeedbackTimer=null;}
 periodicFeedbackState=state;
 renderPeriodicFeedback();
 // Show success only after an explicit choice is confirmed, then remove it from layout.
 if(state==="saved")periodicFeedbackTimer=setTimeout(()=>{
  if(token!==periodicFeedbackRevision)return;
  periodicFeedbackTimer=null;periodicFeedbackState="";renderPeriodicFeedback();
 },2500);
}`);
patch(' if(savingPrayerPrefs||!PERIODIC_MINUTES.includes(n))return;\n // Save on selection',
 ' if(savingPrayerPrefs||!PERIODIC_MINUTES.includes(n))return;\n const feedbackToken=++periodicFeedbackRevision;\n showPeriodicFeedback("",feedbackToken);\n // Save on selection');
patch(' }catch(error){periodicUiState="error";renderPeriodicReminderOptions();return}',
 ' }catch(error){periodicUiState="error";showPeriodicFeedback("error",feedbackToken);renderPeriodicReminderOptions();return}');
patch(` const selectionRevision=periodicRevision;
 result.then(r=>{
  if(selectionRevision!==periodicRevision||periodicReminderIntervalMin!==n)return;
  periodicUiState=r?.ok?(r.exact===false&&n>0?"approximate":"saved"):"attention";
  renderPeriodicReminderOptions();
  if(!r?.ok&&r?.message)showToast(r.message);
 });`,
 ` let selectionRevision=periodicRevision;
 const receive=r=>{
  if(feedbackToken!==periodicFeedbackRevision||periodicReminderIntervalMin!==n)return;
  // A permission screen or resume may supersede scheduling; wait for the newest
  // native result for this same choice, rather than displaying a false success.
  if(selectionRevision!==periodicRevision){
   selectionRevision=periodicRevision;periodicQueue.then(receive);return;
  }
  periodicUiState=r?.ok&&!r.stale?(r.exact===false&&n>0?"approximate":"saved"):"attention";
  showPeriodicFeedback(periodicUiState,feedbackToken);
  if(!r?.ok&&r?.message)showToast(r.message);
 };
 result.then(receive);`);
patch('APP_VERSION="V7.4.4 — نسخة تجريبية"','APP_VERSION="V7.4.5 — نسخة تجريبية"');
assert.doesNotMatch(html,/periodic-choice-save|periodic-choice-note|savePeriodicReminderChoice|periodic-save-line/);
fs.writeFileSync(file,html);
console.log('V17: removed redundant periodic save controls; preserve native automatic save and show temporary localized confirmation.');
