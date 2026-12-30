const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file='www/index.html';
let html=fs.readFileSync(file,'utf8');
function patch(a,b){assert.equal(html.split(a).length,2,'Unexpected V16 anchor: '+a.slice(0,150));html=html.replace(a,()=>b)}
// Evaluate startup status before the splash markup has a chance to be painted.
patch('<head>',`<head><style id="isl-v16-startup-style">html.isl-no-intro #islamiyat-splash{display:none!important;visibility:hidden!important;animation:none!important}</style>
<script id="isl-v16-startup-state">(function(){
 const PERM="deeni_perm_welcome_seen_v4",PROFILE="deeni_profile",DONE="deeni_onboarding_completed_v2",COMPLETE="deeni_startup_completed_v16",INTRO="deeni_intro_seen_v16";
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const remove=k=>{try{localStorage.removeItem(k)}catch{}};
 function read(){
  const perm=get(PERM)==="1",done=get(DONE)==="1",marked=get(COMPLETE)==="1";
  let profile=false;
  try{const p=JSON.parse(get(PROFILE)||"null");profile=typeof p?.name==="string"&&!!p.name.trim()&&(p.gender==="male"||p.gender==="female")}catch{}
  // Accept completed installations and migrate older installations that have saved a valid profile.
  // A new/unfinished install still sees the remaining setup step.
  const completed=marked||(perm&&(done||profile));
  if(completed&&!marked)put(COMPLETE,"1");
  return {target:completed?"islamiyat-gateway":perm?"onboarding":"permissions-welcome",
          completed,hideIntro:completed||perm||get(INTRO)==="1"};
 }
 function markIntro(){put(INTRO,"1");document.documentElement.classList.add("isl-no-intro")}
 function markCompleted(){put(COMPLETE,"1");markIntro()}
 function resetProfile(){remove(COMPLETE);remove(DONE);remove(PROFILE)}
 function paintEarly(target){
  document.querySelector(".phone")?.classList.toggle("v741-startup-mode",target==="permissions-welcome"||target==="onboarding");
  ["permissions-welcome","onboarding","islamiyat-gateway"].forEach(id=>document.getElementById(id)?.classList.toggle("active",id===target));
 }
 window.IslStartupV16={read,markIntro,markCompleted,resetProfile,paintEarly};
 document.documentElement.classList.toggle("isl-no-intro",read().hideIntro);
})();</script>`);
const before=html.indexOf('  window.finishIslamiyatSplash=function(){');
const after=html.indexOf('</script>',before);
assert.ok(before>0&&after>before);
patch(html.slice(before,after),`  const state=window.IslStartupV16;
  const splashDeadline=performance.now()+5000;
  let splashTimer;
  const el=()=>document.getElementById("islamiyat-splash");
  function finish(target){
    clearTimeout(splashTimer);splashTimer=null;
    state.markIntro();
    el()?.remove();
    window.islamiyatSplashTarget=null;
    if(target){
      if(typeof window.activate==="function")window.activate(target);
      else state.paintEarly(target);
    }
  }
  if(state.read().hideIntro)el()?.remove();
  function scheduleStartup(target, immediate=false){
    clearTimeout(splashTimer);
    if(immediate||state.read().hideIntro||!el())finish(target);
    else splashTimer=setTimeout(()=>finish(target),Math.max(0,splashDeadline-performance.now()));
  }
  window.finishIslamiyatSplash=()=>finish();
  window.showIslamiyatSplashThen=(target,delay)=>scheduleStartup(target,delay===0);
  window.islamiyatSplashTarget=null;
  window.holdIslamiyatSplashUntilSkip=function(target){
    window.islamiyatSplashTarget=target;
    scheduleStartup(target);
  };
  window.skipIslamiyatSplash=function(){
    scheduleStartup(window.islamiyatSplashTarget||state.read().target,true);
  };
})();
`);
// One early screen and one startup resolver, before the large application script is parsed.
let early=html.indexOf("        var target='permissions-welcome';",html.indexOf('إصلاح (دفعة ٦١)'));
let earlyEnd=html.indexOf('      })();',early);
assert.ok(early>0&&earlyEnd>early);
patch(html.slice(early,earlyEnd),`        const startup=window.IslStartupV16;
        startup.paintEarly(startup.read().target);
`);
const boot=html.indexOf('function bootstrapProfile(){'),bootEnd=html.indexOf('async function togglePermRow(',boot);
assert.ok(boot>0&&bootEnd>boot);
patch(html.slice(boot,bootEnd),`function bootstrapProfile(){
 const profile=loadLocalProfile(),startup=window.IslStartupV16,status=startup.read();
 if(status.completed){
  if(profile?.name)userProfile=profile;
  applyGreeting();updateProfileSettingsUI();
  startup.markCompleted();
  showIslamiyatSplashThen("islamiyat-gateway",0);
  return;
 }
 if(profile?.name){
  userProfile=profile;
  const name=document.getElementById("onb-name");
  if(name){name.value=profile.name;selectOnbGender(profile.gender||null)}
 }
 updateProfileSettingsUI();
 showIslamiyatSplashThen(status.target,0);
}`);
const app=html.indexOf('function bootstrapApp(){'),appEnd=html.indexOf('async function trySilentLocation(){',app);
assert.ok(app>0&&appEnd>app);
patch(html.slice(app,appEnd),`function bootstrapApp(){
 const status=window.IslStartupV16.read();
 if(status.target==="permissions-welcome"){
  holdIslamiyatSplashUntilSkip(status.target);
  return;
 }
 bootstrapProfile();
 if(!userCoords)showToast('📍 يرجى منح الإذن للموقع — فعِّله من شاشة "أوقات الصلاة" أو الإعدادات، حتى تكون مواقيت الصلاة والأذان والقبلة دقيقة فعليًا من مكانك');
}`);
patch(' try{localStorage.setItem("deeni_onboarding_completed_v2","1")}catch{}\n applyGreeting();',' try{localStorage.setItem("deeni_onboarding_completed_v2","1")}catch{}\n window.IslStartupV16.markCompleted();\n applyGreeting();');
patch('function resetLocalProfile(){try{localStorage.removeItem("deeni_profile")}catch(t){}','function resetLocalProfile(){window.IslStartupV16.resetProfile();');
const dupstart=html.indexOf('<script>\n(function(){\n  window.finishIslamiyatSplash=function(){');
assert.ok(dupstart>0);
const dupend=html.indexOf('</script>',dupstart)+9;
const duplicate=html.slice(dupstart,dupend);assert.match(duplicate,/window\.showIslamiyatSplashThen=function/);
patch(duplicate,'<!-- V16: startup splash controller is defined only once above. -->');
// Keep the visible settings version aligned with the Android manifest; keep the trial label.
patch('const APP_VERSION="V7.4.1 — نسخة تجريبية"','const APP_VERSION="V7.4.4 — نسخة تجريبية"');
for(const [needle,afterKey] of [['<script id="isl-v16-startup-state">','</script>'],['<script>\n(function(){\n  const state=window.IslStartupV16;','</script>'],['<script>const tabs=','</script>']]){
 const at=html.indexOf(needle),end=html.indexOf(afterKey,at);assert.ok(at>=0&&end>at);new vm.Script(html.slice(html.indexOf('>',at)+1,end));
}
assert.equal(html.split('window.showIslamiyatSplashThen=').length,2);
fs.writeFileSync(file,html);
console.log('PASS V16 startup: first install only, returning users directly to gateway, consistent early routing and no repeated splash controller.');
