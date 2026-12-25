const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync("www/index.html","utf8");
function slice(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,[a,b]);return html.slice(i,j)}
const storage=new Map(),pending=new Map(),calls=[],delivered=new Map(),elements=new Map();
const localStorage={getItem:key=>storage.get(key)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:key=>storage.delete(key)};
let isNative=true,granted=true,failSchedule=false,failCancel=false,delay=2;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const plugin={
 checkPermissions:async()=>({display:granted?"granted":"denied"}),
 requestPermissions:async()=>({display:granted?"granted":"denied"}),
 cancel:async({notifications})=>{await sleep(delay);if(failCancel)throw Error("injected cancel failure");for(const n of notifications){calls.push(["cancel",n.id]);pending.delete(n.id)}},
 createChannel:async()=>{},
 schedule:async({notifications})=>{await sleep(delay);if(failSchedule)throw Error("injected schedule failure");for(const n of notifications){calls.push(["schedule",n.id]);if(n.schedule)pending.set(n.id,n);else delivered.set(n.id,n)}},
 getPending:async()=>({notifications:[...pending.values()]}),
 getDeliveredNotifications:async()=>({notifications:[...delivered.values()]}),
 removeDeliveredNotifications:async({notifications})=>{notifications.forEach(n=>delivered.delete(n.id))}
};
function element(id){
 if(!elements.has(id)){
  const classes=new Set(),attrs={};elements.set(id,{id,style:{},innerHTML:"",value:"",textContent:"",disabled:false,attrs,parentElement:null,
   classList:{add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v),toggle:(v,state)=>state?classes.add(v):classes.delete(v)},
   setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k],append(el){el.parentElement=this}
  });
 }return elements.get(id);
}
let active=element("benefits");
const context=vm.createContext({
 console:{error(){},warn(){}},localStorage,Date,Promise,Set,Intl,appLanguage:"ar",useWesternNumerals:true,loadLocalProfile:()=>({name:"أحمد",gender:"male"}),
 getNativeNotif:()=>isNative?plugin:null,
 document:{getElementById:element,querySelector:()=>active,documentElement:{removeAttribute(){}}},
 toArabicDigits:v=>String(v),pad2:v=>String(v).padStart(2,"0"),ayahWord:()=> "آيات",
 showToast:m=>calls.push(["toast",m]),goTab:k=>{active=element(k);calls.push(["goTab",k])},activate:k=>{active=element(k);calls.push(["activate",k])},
 stopAllQuranReadingAudio:()=>calls.push(["stopAudio"]),quranMode:null,mushafReturnScreen:"quran",
 openMushafReading:async(surah)=>{calls.push(["mushaf",surah]);active=element("mushaf-reader")},
 openMushafPageForAyah:async(surah,ayah)=>{calls.push(["ayah",surah,ayah]);return true},
 closeMushafOptions:()=>{},surahs:[[1,"الفاتحة",7],[18,"الكهف",110],[67,"الملك",30]]
});
const run=src=>vm.runInContext(src,context);
run(slice("async function notificationPermission(","async function ensurePeriodicReminderChannel"));
run(slice("const benefitItems=","loadBenefitState(),renderBenefits();"));
run(slice("function getHifzProgress()","function jumpToMushafPageInput"));
run("loadBenefitState();renderBenefits()");
(async()=>{
 assert.equal((element("benefits-list").innerHTML.match(/role="switch"/g)||[]).length,4);
 for(const key of ["wird","kahf","mulk","tahfeez"]){
  assert(element("benefits-list").innerHTML.includes("toggleBenefit('"+key+"')"));
  assert(element("benefits-list").innerHTML.includes("openBenefitScheduler('"+key+"')"));
  assert(element("benefits-list").innerHTML.includes("openBenefitContent('"+key+"')"));
 }
 console.log("PASS all twelve benefit row controls point to their own key");
 // Initial reconciliation cancels stale disabled alarms, preserves unrelated periodic/prayer alarms.
 pending.set(201,{id:201});pending.set(500,{id:500});pending.set(300,{id:300});delivered.set(201,{id:201});delivered.set(900,{id:900});
 await run("reconcileBenefitNotifications(true)");
 assert.deepEqual([...pending.keys()].sort(),[300,500]);assert.deepEqual([...delivered.keys()],[900]);
 console.log("PASS stale benefit alarms cancelled at startup, unrelated alarms preserved");
 // All four switches really schedule their own independent reminder.
 for(const key of ["wird","kahf","mulk","tahfeez"])await run("toggleBenefit("+JSON.stringify(key)+")");
 for(let id=200;id<204;id++){assert(pending.has(id));assert.match(pending.get(id).body,/أخي أحمد/);assert.match(delivered.get(id+40).body,/أخي أحمد/);}
 assert.deepEqual(JSON.parse(JSON.stringify(pending.get(201).schedule.on)),{hour:11,minute:0,second:0,weekday:6});
 assert.deepEqual(JSON.parse(JSON.stringify(pending.get(200).schedule.on)),{hour:18,minute:0,second:0});
 assert.deepEqual(JSON.parse(JSON.stringify(pending.get(202).schedule.on)),{hour:22,minute:0,second:0});
 assert.deepEqual(JSON.parse(JSON.stringify(pending.get(203).schedule.on)),{hour:15,minute:0,second:0});
 console.log("PASS four actual schedule calls including Friday weekly reminder");
 // Bell and Save: choose a new weekly day and time; save other daily times too.
 for(const [key,id,time,day] of [["wird",200,"07:25",null],["kahf",201,"09:43",2],["mulk",202,"21:16",null],["tahfeez",203,"16:08",null]]){
  run("openBenefitScheduler("+JSON.stringify(key)+")");
  assert(element("benefit-sheet-wrap").classList.contains("show"));
  assert.equal(element("benefit-sheet-day-row").style.display,day===null?"none":"");
  element("benefit-sheet-time").value=time;if(day!==null)element("benefit-sheet-day").value=String(day);
  await run("saveBenefitScheduler()");
  assert(!element("benefit-sheet-wrap").classList.contains("show"));
  const [h,m]=time.split(":").map(Number);
  assert.equal(pending.get(id).schedule.on.hour,h);assert.equal(pending.get(id).schedule.on.minute,m);
  if(day!==null)assert.equal(pending.get(id).schedule.on.weekday,day+1);
  assert.equal(JSON.parse(storage.get("deeni_benefit_"+key)).h,h);
 }
 console.log("PASS four bells, all times, weekly day and Save persistence");
 // Verify reload does not recreate correct alarms unnecessarily.
 const cnt=calls.filter(x=>x[0]==="schedule").length;
 run("loadBenefitState()");
 await run("reconcileBenefitNotifications(true)");
 assert.equal(calls.filter(x=>x[0]==="schedule").length,cnt);
 // Turning off still cancels without notification permission.
 granted=false;await run("toggleBenefit('kahf')");assert(!pending.has(201));assert.equal(JSON.parse(storage.get("deeni_benefit_kahf")).enabled,false);
 await run("toggleBenefit('kahf')");assert(!pending.has(201));assert(run("benefitIssues.kahf").includes("اسمح"));
 granted=true;await run("toggleBenefit('kahf')");assert(pending.has(201));
 await run("toggleBenefit('kahf')");assert(!pending.has(201));
 console.log("PASS permission handling and disabling independent of permission");
 failSchedule=true;await run("toggleBenefit('kahf')");assert(!pending.has(201));assert.equal(run("benefitState.kahf.enabled"),false);assert(run("benefitIssues.kahf").includes("تعذّرت"));
 failSchedule=false;await run("toggleBenefit('kahf')");assert(pending.has(201));
 failCancel=true;await run("toggleBenefit('kahf')");assert(run("benefitIssues.kahf").includes("تعذّر"));assert.equal(run("benefitState.kahf.enabled"),false);
 failCancel=false;await run("reconcileBenefitNotifications(true)");assert(!pending.has(201));assert(!run("benefitIssues.kahf"));
 console.log("PASS native scheduling/cancellation failure status and recovery");
 // Concurrent toggles are serialized; no duplicate alarms. Different benefit remains independent.
 const a=run("toggleBenefit('kahf')"); const b=run("toggleBenefit('kahf')");await Promise.all([a,b]);
 assert(pending.has(201));assert.equal(run("benefitState.kahf.enabled"),true);
 // Browser controls save preferences, but don't claim background notifications.
 isNative=false;
 await run("toggleBenefit('kahf')");assert.equal(run("benefitState.kahf.enabled"),false);
 await run("toggleBenefit('kahf')");assert.equal(run("benefitState.kahf.enabled"),true);
 assert(element("benefits-list").innerHTML.includes("محفوظ للمعاينة فقط"));
 console.log("PASS browser preview switches without false native claims");
 // Content buttons use correct existing reader/verse and existing Hifz tracker.
 await run("openBenefitContent('kahf')");assert(calls.some(x=>x[0]==="mushaf"&&x[1]===18));assert.equal(context.mushafReturnScreen,"benefits");
 await run("openBenefitContent('mulk')");assert(calls.some(x=>x[0]==="mushaf"&&x[1]===67));
 const expected=run("JUZ_START[todaysWirdJuz()-1]");
 await run("openBenefitContent('wird')");assert(calls.some(x=>x[0]==="ayah"&&x[1]===expected[0]&&x[2]===expected[1]));
 await run("openBenefitContent('tahfeez')");assert.equal(active.id,"benefits");assert.equal(element("hifz-tracker-wrap").parentElement.id,"benefits");assert(element("hifz-tracker-wrap").classList.contains("show"));
 run("toggleHifzDone(18)");assert.equal(JSON.parse(storage.get("deeni_hifz_progress"))[18],true);
 run("closeHifzTracker();activate('mushaf-reader');openHifzTracker()");assert.equal(element("hifz-tracker-wrap").parentElement.id,"mushaf-reader");
 console.log("PASS four content routes and existing Hifz tracker remains reusable");
})().catch(error=>{console.error(error);process.exitCode=1});
