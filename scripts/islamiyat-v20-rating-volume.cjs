const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
assert.equal(crypto.createHash('sha256').update(html).digest('hex'),'d9415fb33cef4ac4a84edf7c7ef1e65224e6c1c19a3532b473f63bd3a0e6edaf','Unexpected V19 base');
function patch(a,b){assert.equal(html.split(a).length,2,'Unexpected V20 anchor '+a.slice(0,100));html=html.replace(a,()=>b)}
patch('APP_VERSION="V7.4.7 — نسخة تجريبية"','APP_VERSION="V7.4.9 — نسخة تجريبية"');
patch('<p id="v71-safe-status" class="proposal-intro" aria-live="polite"></p>','<p id="v71-safe-status" class="proposal-intro" aria-live="polite"></p><div id="v20-reminder-volume" data-no-translation><label for="v20-volume-mode" id="v20-volume-label" class="setting-label">زر الصوت أثناء الإذكارات الدورية</label><select id="v20-volume-mode" disabled><option value="notification">الوضع الحالي (صوت الإشعارات)</option><option value="media">خفض / رفع صوت الذكر</option><option value="stop_on_change">إيقاف الذكر عند تغيير الصوت</option></select><p class="setting-sub" id="v20-volume-help"></p><p class="setting-sub" id="v20-volume-status" role="status" aria-live="polite"></p></div>');
patch('<div class="card v72-version">','<div id="v20-rate-card" class="card" data-no-translation><div class="v20-rate-layout"><span id="v20-rate-title">قيّم تطبيق إسلاميات</span><div class="v20-stars" id="v20-rate-button" role="group" aria-labelledby="v20-rate-title"><button type="button" class="v21-star" data-rating="1" data-filled="false" aria-label="1 / 5" aria-pressed="false">☆</button><button type="button" class="v21-star" data-rating="2" data-filled="false" aria-label="2 / 5" aria-pressed="false">☆</button><button type="button" class="v21-star" data-rating="3" data-filled="false" aria-label="3 / 5" aria-pressed="false">☆</button><button type="button" class="v21-star" data-rating="4" data-filled="false" aria-label="4 / 5" aria-pressed="false">☆</button><button type="button" class="v21-star" data-rating="5" data-filled="false" aria-label="5 / 5" aria-pressed="false">☆</button></div><span id="v20-rate-detail" class="setting-sub">قيّم التطبيق واكتب رأيك على Google Play</span></div><p class="setting-sub" id="v20-rate-status" role="status" aria-live="polite"></p></div><div class="card v72-version">');
assert.ok(html.endsWith('</body></html>'));
const style=`<style id="isl-v20-controls">
#v20-reminder-volume{border-top:1px solid var(--line);margin-top:10px;padding-top:12px}
#v20-reminder-volume select{display:block;width:100%;min-height:46px;margin:8px 0;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--text);font:inherit;padding:8px}
#v20-volume-status:empty,#v20-rate-status:empty{display:none}
#v20-volume-status[data-state="saved"]{color:var(--green);font-weight:700}
#v20-rate-card{margin-top:10px}
.v20-rate-layout{font:inherit;color:var(--text);width:100%;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;box-sizing:border-box}
#v20-rate-title{font-weight:800}
.v20-stars{direction:ltr;display:flex;gap:0;align-items:center;justify-content:center;width:100%;max-width:290px}
.v21-star{font:inherit;font-size:clamp(29px,10vw,42px);line-height:1.2;color:#97866d;background:none;border:0;padding:4px 0;flex:1;min-width:44px;min-height:48px;cursor:pointer;transition:color .12s,transform .12s}.v21-star[data-filled="true"]{color:#dca52c;text-shadow:0 1px 1px #80600d66;transform:scale(1.04)}.v21-star:disabled{cursor:default;opacity:1}
.v21-star:focus-visible,#v20-volume-mode:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
</style>`;
const js=fs.readFileSync('scripts/islamiyat-rating-volume-ui.js','utf8');
html=html.slice(0,-14)+style+'<script id="isl-v20-controls-script">'+js+'</script></body></html>';
fs.writeFileSync(file,html);
console.log('V20: Play Store rating and opt-in reminder volume controls only.');
