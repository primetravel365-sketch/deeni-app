const fs=require('node:fs'),assert=require('node:assert/strict');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
function patch(a,b){assert.equal(html.split(a).length,2,'Unexpected V19 anchor: '+a.slice(0,120));html=html.replace(a,()=>b)}
// Keep the same reminder scheduler and sound implementation. Only move the save feedback
// to the row below the selected interval and confirm the saved *preference* immediately.
patch(' const target=document.getElementById("periodic-reminder-options"); if(!target)return;\n target.innerHTML=',
 ' const target=document.getElementById("periodic-reminder-options"); if(!target)return;\n const status=document.getElementById("periodic-save-status");\n target.innerHTML=');
patch('aria-pressed="${periodicDraft===o.v}" onclick="setPeriodicReminderInterval(${o.v})">${globalThis.islUiText?.(o.label)||o.label}</button>`).join("");\n renderPeriodicFeedback();',
 'aria-pressed="${periodicDraft===o.v}" onclick="setPeriodicReminderInterval(${o.v})" style="order:${o.v===0?0:o.v<=10?2:4}">${globalThis.islUiText?.(o.label)||o.label}</button>`).join("");\n if(status)target.append(status);\n renderPeriodicFeedback();');
patch('  status.dataset.state=periodicFeedbackState;\n  status.hidden=!message;',
 '  status.dataset.state=periodicFeedbackState;\n  status.style.order=String(periodicDraft===0?1:periodicDraft<=10?3:5);\n  status.hidden=!message;');
patch('#periodic-save-status[data-state="saved"]{color:var(--green);font-weight:800;text-align:center;margin-top:6px}',
 '#periodic-reminder-options #periodic-save-status{grid-column:1/-1;box-sizing:border-box;width:100%;margin:0;padding:7px 8px;border-radius:9px;font-size:14px;line-height:1.5;text-align:center}\n#periodic-save-status[data-state="saved"]{color:#136c38;background:#e2f6e7;font-weight:800;text-align:center}');
patch(' // Show success only after an explicit choice is confirmed, then remove it from layout.\n if(state==="saved")periodicFeedbackTimer=setTimeout(()=>{',
 ' // Feedback is attached to the selected row, inside the scrollable sheet.\n const status=document.getElementById("periodic-save-status");\n if(state&&status&&!status.hidden&&document.getElementById("prayer-notif-settings-wrap")?.getAttribute("aria-hidden")==="false")status.scrollIntoView?.({block:"nearest",inline:"nearest",behavior:"auto"});\n if(state==="saved")periodicFeedbackTimer=setTimeout(()=>{');
patch(' },2500);\n}\nfunction setPeriodicReminderInterval(n){',' },3500);\n}\nfunction setPeriodicReminderInterval(n){');
patch(' periodicUiState="saving";periodicHydrated=true;showPeriodicFeedback("saving",feedbackToken);renderPeriodicReminderOptions();',
 ' periodicUiState="saving";periodicHydrated=true;renderPeriodicReminderOptions();\n // The durable selection journal was saved above; confirm that preference now,\n // independently of the async native scheduler response. Native failures still surface.\n showPeriodicFeedback("saved",feedbackToken);');
patch('  showPeriodicFeedback(periodicUiState,feedbackToken);\n  if(!r?.ok&&r?.message)showToast(r.message);',
 '  // Do not wait for or repeat the success message on the native callback.\n  if(periodicUiState!=="saved")showPeriodicFeedback(periodicUiState,feedbackToken);\n  if(!r?.ok&&r?.message)showToast(r.message);');
patch('APP_VERSION="V7.4.6 — نسخة تجريبية"','APP_VERSION="V7.4.7 — نسخة تجريبية"');
fs.writeFileSync(file,html);
console.log('V19: confirmation next to selected interval, visible immediately after durable preference save, disappears after 3.5 sec; all native scheduling unchanged.');
