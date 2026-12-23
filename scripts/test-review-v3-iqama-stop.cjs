const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'www/index.html','utf8');
const section=(a,b)=>html.slice(html.indexOf(a)+a.length,html.indexOf(b,html.indexOf(a)+a.length));
const js=section('<script id="iqama-immediate-stop-v3">','</script>');
let result={playing:true,key:'iqama_fajr',occurrence:1735000000000};
const calls=[],toasts=[],elements=new Map(),state={};let fail=false,dialog=null;
const parent={append(button){button.parentElement=this;elements.set(button.id,button)}};
const document={body:parent,hidden:false,getElementById:id=>elements.get(id)||null,
 createElement:()=>({hidden:false,disabled:false,setAttribute(){}}),
 querySelectorAll:()=>dialog?[dialog]:[],addEventListener(){}};
const sound={getIqamaPlaybackStatus:async()=>({...result}),stopIqamaNow:async args=>{
 calls.push(args);if(fail)throw Error('native failure');
 if(args.key===result.key&&(args.occurrence===undefined||args.occurrence===result.occurrence)){result={playing:false};return {stopped:true}};
 return {stopped:false};
}};
const ctx=vm.createContext({document,window:{addEventListener(){}},setInterval(){},console:{warn(){},error(){}},
 getNativeAzanSound:()=>sound,showToast:t=>toasts.push(t),rowPreviewPlayingId:null,stopRowPreview(){state.rowStopped=true},
 inAppIqamaPlayingKey:null,inAppIqamaAudio:{paused:true,pause(){state.webStopped=true}},savingPrayerPrefs:false});
vm.runInContext(js,ctx);
(async()=>{
 await new Promise(r=>setImmediate(r));
 let button=elements.get('active-iqama-stop');
 assert(button&&!button.hidden);assert.equal(button.textContent,'⏹ إيقاف صوت الإقامة');
 await button.onclick();assert.equal(calls.length,1);assert.equal(calls[0].key,'iqama_fajr');assert.equal(calls[0].occurrence,1735000000000);assert(button.hidden);
 console.log('PASS: in-app stop directly calls bridge, exact occurrence, hides button on success');
 result={playing:true,key:'iqama_asr',occurrence:1735100000000};await vm.runInContext('refreshNativeIqamaStop()',ctx);assert(!button.hidden);
 fail=true;await button.onclick();assert(!button.hidden&&!button.disabled);assert(toasts.some(x=>x.includes('تعذّر')));fail=false;
 console.log('PASS: bridge failure does not pretend stop; retry possible');
 await vm.runInContext('stopIqamaImmediately("fajr")',ctx);assert.equal(result.key,'iqama_asr'); 
 await vm.runInContext('stopIqamaImmediately("asr")',ctx);assert(!result.playing);
 console.log('PASS: only requested prayer stops; no cancel/schedule calls');
 result={playing:true,key:'iqama_maghrib',occurrence:1735200000000};dialog={append(b){b.parentElement=this;elements.set(b.id,b)}};await vm.runInContext('refreshNativeIqamaStop()',ctx);assert(button.parentElement===dialog);
 console.log('PASS: control remains above open native dialog');
 await vm.runInContext('stopIqamaImmediately("maghrib",null,true)',ctx);assert(calls.at(-1).local===true);
 console.log('PASS: local notification action targets delivered iqama only');
 // Existing preference switch still uses draft + immediate stop, not auto-saving.
 const a=html.indexOf('function togglePrayerNotifSwitch(key,prefix){'),b=html.indexOf('function togglePrayerMaster()',a);
 vm.runInContext(html.slice(a,b),ctx);
 const sw={checked:'true',getAttribute(){return this.checked},setAttribute(k,v){this.checked=v},classList:{toggle(){}}};elements.set('pn-toggle-isha',sw);
 result={playing:true,key:'iqama_isha',occurrence:1735300000000};
 vm.runInContext('togglePrayerNotifSwitch("isha","pn-toggle-")',ctx);
 await new Promise(r=>setImmediate(r));assert.equal(sw.checked,'false');assert(!result.playing);
 console.log('PASS: switching off currently sounding iqama stops now without saving future preferences');
})().catch(e=>{console.error(e);process.exitCode=1});
