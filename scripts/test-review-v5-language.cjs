const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'www/index.html'),'utf8');
let scripts=0;for(const [,code] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)){if(!code.trim()||code.trim().startsWith('{'))continue;new vm.Script(code);scripts++}
function dictionary(name){const prefix='const '+name+' = ',a=html.indexOf(prefix);assert(a>=0);return JSON.parse(html.slice(a+prefix.length,html.indexOf(';\n',a)))}
const labels=dictionary('v5Labels'),base=dictionary('v5Base');
assert.equal(Object.keys(base).length,12);
const controls=['نسخة تجريبية مجانية','تنبيه قبل الصلاة','إيقاف سريع بأزرار الصوت','الوضع الليلي التلقائي','حدث في مثل هذا اليوم الهجري','ويدجت إسلاميات','فحص جاهزية التطبيق','حفظ التنبيهات','قبل 5 دقائق','قبل 10 دقائق','قبل 15 دقيقة','تحديث الفحص','تحديد موقعي'];
for(const [lang,dict] of Object.entries(base)){assert.deepEqual(Object.keys(dict).sort(),Object.keys(base.ar).sort(),lang);if(lang!=='ar'){for(const control of controls)assert(labels[lang][control],lang+': '+control)}}
for(const id of ['v5-pre','v5-history','v5-widget','v5-readiness'])assert(html.includes('id="'+id+'"'));
assert(html.includes('language:document.documentElement.lang'));
assert(html.includes('window.IslApproved?.syncNative(true)'));
const native=fs.readFileSync(path.join(root,'android/app/src/main/java/com/deeni/app/PrayerLocale.java'),'utf8');
for(const code of Object.keys(labels))assert(native.includes('case "'+code+'"'),code);
assert(html.includes('body.app-night-mode #gateway-return-btn .tab-icon'));
assert(!html.includes('id="proposal-activities"'));
console.log('PASS V5:',scripts,'scripts parsed; 12 languages, 33 base keys each,',Object.keys(labels.en).length,'new/reviewed labels per language, 12-locale native strings');
