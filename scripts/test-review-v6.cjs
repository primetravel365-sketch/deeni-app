const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('www/index.html','utf8');
function between(a,b){let i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
function dictionary(n){const a=html.indexOf('const '+n+' = ')+'const '.length+n.length+' = '.length;return JSON.parse(html.slice(a,html.indexOf(';\n',a)))}
let scripts=0;for(const [,c] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)){if(!c.trim()||c.trim().startsWith('{'))continue;new vm.Script(c);scripts++}
const v7=JSON.parse(html.slice(html.indexOf("const v7Labels=")+"const v7Labels=".length,html.indexOf(";\n",html.indexOf("const v7Labels="))));
const v7Hijri=JSON.parse(html.slice(html.indexOf("const v7Hijri=")+"const v7Hijri=".length,html.indexOf(";\n",html.indexOf("const v7Hijri="))));
const base=dictionary('v5Base'),v6=dictionary('v6Labels'),old=dictionary('extraScreenLabels'),v5=dictionary('v5Labels');
for(const l of Object.keys(v6)){Object.assign(old[l],v5[l],v6[l],v7[l])}
const ctx=vm.createContext({I18N:base,extraScreenLabels:old,v6Labels:v6,v7Labels:v7,v7Hijri,arabic:/[ء-ي]/,currentLanguage:'ar',dateNames:new Map(),welcomeLabels:{},gregorianMonthsAr:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],HIJRI_MONTHS_AR:['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'],rtl:new Set(['ar','ur','fa','ku','ps','prs']),document:{documentElement:{},querySelectorAll:()=>[]},window:{},translateTree:()=>{},console,Intl,Date});
vm.runInContext(between('let labels = new Map(), normalizedLabels','const englishDuaTitles'),ctx);
vm.runInContext(between('function translateDate(value)','function translateText(node)'),ctx);
vm.runInContext(between('function applyScreenLabels(language)','if (typeof window.applyAppLanguage'),ctx);
for(const l of ['ar',...Object.keys(v6)]){
 ctx.lang=l;vm.runInContext('applyScreenLabels(lang)',ctx);
 assert.equal(ctx.document.documentElement.lang,l);assert.equal(ctx.document.documentElement.dir,['ar','ur','fa','ku','ps','prs'].includes(l)?'rtl':'ltr');
 for(const t of ['إذكارات دورية','إعدادات الإقامة والتنبيهات','متابعة الإقامة','اتجاهك الآن','إضافة الويدجت إلى شاشة الهاتف','رقم المبنى','جارٍ تحديد موقعك الحالي…','متبقي 2 ساعة و15 دقيقة','١٥ دقيقة','أذان الفجر','تقويم رمضان ١٤٤٨ هـ','الدقة: 13 متر.']){
  ctx.source=t;const result=vm.runInContext('window.islUiText(source)',ctx);
  if(l==='ar')assert.equal(result,t);else assert.notEqual(result,t,l+' '+t);
 }
}
console.log('PASS: actual localization functions in 12 languages, dynamic countdown, units, prayer names, Arabic restoration; '+scripts+' scripts');
assert(html.includes('.mushaf-ayah,.mushaf-bismillah,.surah-reader-bismillah,.ayah-block'));
assert(!html.includes('input,#mushaf-reader,#surah-reader'));
assert(html.includes('api.pinWidget()'));
const pulse=[];
let callback,clears=[],provider={watchPosition:async(opts,cb)=>{assert.equal(opts.enableHighAccuracy,true);callback=cb;return 'watch'},getCurrentPosition:async()=>({coords:{latitude:25,longitude:55,accuracy:28},timestamp:Date.now()}),clearWatch:async({id})=>clears.push(id)};
const local=vm.createContext({Date,setTimeout,clearTimeout,console,provider,pulse});
vm.runInContext(between('function readProgressiveLocation(provider','function acceptLocationFix'),local);
(async()=>{
 const first=await vm.runInContext('readProgressiveLocation(provider,(f,refined)=>pulse.push([f.accuracy,refined]))',local);
 assert.equal(first.accuracy,28);
 callback({coords:{latitude:25,longitude:55,accuracy:13},timestamp:Date.now()});
 callback({coords:{latitude:25,longitude:55,accuracy:21},timestamp:Date.now()});
 callback({coords:{latitude:25,longitude:55,accuracy:4},timestamp:Date.now()});
 await new Promise(r=>setTimeout(r,20));
 assert.equal(JSON.stringify(pulse),JSON.stringify([[28,false],[13,true],[4,true]]));assert.deepEqual(clears,['watch']);
 console.log('PASS: first real GPS result returned immediately, improvement only, lower-quality fix rejected, watch released, no invented accuracy');
 let time=1000,hidden=false,events={},attrs={},screen={scrollTop:0,scrollHeight:1900,clientHeight:700};
 const classes={contains:k=>k==='v6-nav-hidden'?hidden:false,toggle:(k,v)=>{if(k==='v6-nav-hidden')hidden=v}};
 const nav={offsetHeight:80,inert:false,setAttribute:(k,v)=>attrs[k]=v,contains:()=>false};
 const phone={querySelector:()=>nav,classList:classes,style:{setProperty(){}}};
 let mut;const doc={querySelector:q=>q==='.phone'?phone:screen,addEventListener:(event,fn)=>events[event]=fn};
 const scroll=vm.createContext({document:doc,performance:{now:()=>time},window:{addEventListener(){}},MutationObserver:class{constructor(cb){mut=cb}observe(){}},console});
 vm.runInContext(between('<script id="v6-scroll">','</script>').replace('<script id="v6-scroll">',''),scroll);
 screen.scrollTop=100;events.scroll({target:screen});assert(hidden&&nav.inert);
 time+=300;screen.scrollTop=70;events.scroll({target:screen});assert(!hidden&&!nav.inert);
 time+=300;screen.scrollTop=120;events.scroll({target:screen});assert(hidden);
 screen={scrollTop:0,scrollHeight:2000,clientHeight:700};mut();assert(!hidden);
 console.log('PASS: actual scroll handler hides on downward scroll, restores upward and page change');
 const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
 const sched=fs.readFileSync('android/app/src/main/java/com/deeni/app/PeriodicReminderScheduler.java','utf8');
 const player=fs.readFileSync('android/app/src/main/java/com/deeni/app/PeriodicReminderService.java','utf8');
 const azan=fs.readFileSync('android/app/src/main/java/com/deeni/app/AzanPlaybackService.java','utf8');
 assert(manifest.includes('.PeriodicReminderService')&&manifest.includes('.PeriodicReminderReceiver'));
 assert(sched.includes('AzanPlaybackService.isPrayerPlaying()')&&sched.includes('AzanScheduler.prayerAlarmNear'));
 assert(player.includes('PeriodicReminderScheduler.prayerHasPriority(this)')&&player.includes('PeriodicReminderScheduler.canPlay(this,generation)'));
 assert(azan.indexOf('PeriodicReminderService.stopPlayback(this)')<azan.indexOf('playPrayerSequence(adhan)'));
 assert(html.includes('nativePeriodic.setPeriodic({minutes:0})'));
 console.log('PASS: periodic native priority and migration wiring static checks (Android device still required)');
})().catch(e=>{console.error(e);process.exitCode=1})
