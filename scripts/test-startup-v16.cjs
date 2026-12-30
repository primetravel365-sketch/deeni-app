const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('www/index.html','utf8');
function script(needle){const start=html.indexOf(needle),end=html.indexOf('</script>',start);assert.ok(start>=0&&end>start);return html.slice(html.indexOf('>',start)+1,end)}
function section(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);assert.ok(start>=0&&end>start);return html.slice(start,end)}
const state=script('<script id="isl-v16-startup-state">'),splash=script('<script>\n(function(){\n  const state=window.IslStartupV16;');
const bootProfile=section('function bootstrapProfile(){','async function togglePermRow(');
const bootApp=section('function bootstrapApp(){','async function trySilentLocation(){');
const submit=section('function submitOnboarding(){','function pickBestArabicVoice()');
const PERM='deeni_perm_welcome_seen_v4',PROFILE='deeni_profile',DONE='deeni_onboarding_completed_v2',COMPLETE='deeni_startup_completed_v16',INTRO='deeni_intro_seen_v16';
function make(store){
 const element=()=>({classes:new Set(),get classList(){const v=this.classes;return {toggle(k,b){b?v.add(k):v.delete(k)},add(k){v.add(k)},contains(k){return v.has(k)}}}});
 const root=element(),phone=element(),elements=new Map(),timers=new Map(),activations=[],toasts=[];
 for(const id of ['permissions-welcome','onboarding','islamiyat-gateway','onb-name','islamiyat-splash'])elements.set(id,element());
 elements.get('islamiyat-splash').remove=()=>elements.delete('islamiyat-splash');
 const document={documentElement:root,getElementById:id=>elements.get(id)||null,querySelector:s=>s==='.phone'?phone:null};
 let timerId=0;
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const ctx=vm.createContext({document,performance:{now:()=>0},setTimeout:(f,ms)=>{timers.set(++timerId,{f,ms});return timerId},clearTimeout:id=>timers.delete(id),localStorage});
 ctx.window=ctx;
 vm.runInContext(state,ctx);
 const beforeSplash=ctx.IslStartupV16.read();
 vm.runInContext(splash,ctx);
 ctx.IslStartupV16.paintEarly(ctx.IslStartupV16.read().target);
 // Install main script dependencies only after initial markup has been prepared.
 function main(){
  Object.assign(ctx,{userCoords:null,userProfile:null,onbSelectedGender:'male',onbEditMode:false,
  loadLocalProfile:()=>{try{return JSON.parse(store.get(PROFILE)||'null')}catch{return null}},
  saveLocalProfile:p=>store.set(PROFILE,JSON.stringify(p)),
  selectOnbGender:g=>{ctx.onbSelectedGender=g},
  applyGreeting(){},updateProfileSettingsUI(){},reconcileBenefitNotifications:async()=>{},
  showToast:s=>toasts.push(s),cancelProfileEdit(){},
  activate:id=>{activations.push(id);ctx.IslStartupV16.paintEarly(id)},
  showOnbWelcomeSplash:()=>ctx.activate('islamiyat-gateway')});
  vm.runInContext(bootProfile+'\n'+bootApp+'\n'+submit,ctx);
  ctx.bootstrapApp();
 }
 const fire=()=>{for(const [id,t] of [...timers]){timers.delete(id);t.f()}};
 return {ctx,root,phone,elements,timers,activations,toasts,beforeSplash,main,fire};
}
const store=new Map();
let app=make(store);
assert.equal(app.beforeSplash.target,'permissions-welcome');
assert.equal(app.root.classList.contains('isl-no-intro'),false);
assert.ok(app.elements.has('islamiyat-splash'));
app.main();
assert.equal(app.timers.size,1);
app.fire();
assert.deepEqual(app.activations,['permissions-welcome']);
assert.equal(store.get(INTRO),'1');
assert.ok(!app.elements.has('islamiyat-splash'));
// Unfinished permission step is retained, but intro no longer returns.
app=make(store);app.main();assert.deepEqual(app.activations,['permissions-welcome']);assert.ok(!app.elements.has('islamiyat-splash'));
store.set(PERM,'1');
app=make(store);app.main();assert.deepEqual(app.activations,['onboarding']);assert.ok(!app.elements.has('islamiyat-splash'));
app.elements.get('onb-name').value='أحمد';app.ctx.submitOnboarding();
assert.equal(store.get(COMPLETE),'1');assert.equal(store.get(DONE),'1');
assert.equal(app.activations.at(-1),'islamiyat-gateway');
for(let i=0;i<3;i++){
 app=make(store);app.main();assert.equal(app.beforeSplash.target,'islamiyat-gateway');assert.equal(app.root.classList.contains('isl-no-intro'),true);
 assert.deepEqual(app.activations,['islamiyat-gateway']);assert.equal(app.timers.size,0);assert.ok(!app.elements.has('islamiyat-splash'));assert.deepEqual(app.toasts,[],'completed startup must not display a false location permission prompt before GPS fix');
}
// Migrate already-configured V13/V15 users without needing to enter preferences again.
for(const done of [null,'1']){
 const legacy=new Map([[PERM,'1'],[PROFILE,JSON.stringify({name:'مستخدم',gender:'female'})]]);
 if(done)legacy.set(DONE,done);
 app=make(legacy);app.main();assert.deepEqual(app.activations,['islamiyat-gateway']);assert.equal(legacy.get(COMPLETE),'1');assert.ok(!app.elements.has('islamiyat-splash'));
}
// A missing optional profile cannot reopen setup once completion is recorded.
app=make(new Map([[PERM,'1'],[DONE,'1']]));app.main();assert.deepEqual(app.activations,['islamiyat-gateway']);
// An explicit reset retains the completed permission step but requests profile setup.
app=make(store);app.ctx.IslStartupV16.resetProfile();app=make(store);app.main();assert.deepEqual(app.activations,['onboarding']);
assert.ok(!app.elements.has('islamiyat-splash'));
// Skip even before the main application script has loaded; no undefined activate call nor later splash race.
app=make(new Map());app.ctx.skipIslamiyatSplash();assert.ok(!app.elements.has('islamiyat-splash'));app.main();
assert.deepEqual(app.activations,['permissions-welcome']);assert.equal(app.timers.size,0);
assert.match(html,/id="islamiyat-gateway"[\s\S]{0,22000000}?ماذا تحتاج اليوم؟/);
assert.equal(html.split('window.showIslamiyatSplashThen=').length,2);
assert.ok(html.indexOf('id="isl-v16-startup-state"')<html.indexOf('id="islamiyat-splash"'));
console.log('PASS V16 first launch, skip, interrupted setup, completed profile, 3 cold restarts, legacy migration, explicit reset, no permission/splash replay.');
