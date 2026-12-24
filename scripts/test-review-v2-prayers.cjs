const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync('www/index.html','utf8');
function between(a,b){let i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)}
const state=new Map(),pending=new Map(),native=new Map(),cancelled=[],calls=[];
const channels=new Map([['periodic_reminder_ch_v4',{id:'periodic_reminder_ch_v4'}],['before_iqama_alert_v5',{id:'before_iqama_alert_v5'}],['iqama_ch_v5',{id:'iqama_ch_v5'}]]);
let permission=true,failSchedule=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const notif={
 checkPermissions:async()=>({display:permission?'granted':'denied'}),
 requestPermissions:async()=>({display:permission?'granted':'denied'}),
 cancel:async({notifications})=>{calls.push(['cancel',notifications.map(n=>n.id)]);await sleep(1);notifications.forEach(n=>pending.delete(n.id))},
 getPending:async()=>({notifications:[...pending.values()]}),
 getDeliveredNotifications:async()=>({notifications:[]}),
 removeDeliveredNotifications:async()=>{},
 createChannel:async c=>{channels.set(c.id,c)},
 listChannels:async()=>({channels:[...channels.values()]}),
 deleteChannel:async({id})=>channels.delete(id),
 schedule:async({notifications})=>{calls.push(['schedule',notifications.map(n=>n.id)]);await sleep(2);if(failSchedule)throw Error('test failure');notifications.forEach(n=>pending.set(n.id,n))}
};
const sound={
 cancelAllFullAzan:async()=>{calls.push(['cancelAll']);native.clear()},
 cancelFullPrayerAlarm:async({key})=>{cancelled.push(key);native.delete(key)},
 scheduleFullAzan:async alarm=>native.set(alarm.key,alarm),
 openExactAlarmSettings:async()=>{}
};
const el=new Map();
function elem(id){if(!el.has(id))el.set(id,{id,dataset:{},attrs:{},innerHTML:'',textContent:'',disabled:false,getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=String(v)},removeAttribute(k){delete this.attrs[k]},classList:{toggle(){},add(){},remove(){}}});return el.get(id)}
const localStorage={getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,String(v)),removeItem:k=>state.delete(k)};
const sessionStorage={...localStorage};
const mkPrayer=(key,h,m)=>({key,name:key,h,m,iqamah:15,iqamaEnabled:true,adhanNowEnabled:true,beforeIqamaEnabled:true,beforeIqamaMins:5});
const context=vm.createContext({
 console:{...console,error:()=>{},warn:()=>{}},Date,localStorage,sessionStorage,
 document:{getElementById:elem,querySelector:()=>null},
 getNativeNotif:()=>notif,getNativeAzanSound:()=>sound,
 PERIODIC_REMINDER_SOUNDS:['default','salawat','istighfar','tasbih','lailaha'].map(key=>({key,channelId:'periodic_reminder_ch_'+key+'_v5',label:key,file:'periodic_'+key+'.mp3'})),
 ADHAN_NOTIF_IDS:Array.from({length:20},(_,i)=>i+1),IQAMA_NOTIF_IDS:Array.from({length:6},(_,i)=>300+i),BEFORE_IQAMA_NOTIF_IDS:Array.from({length:6},(_,i)=>350+i),
 prayerSchedule:[mkPrayer('fajr',4,30),mkPrayer('shuroq',6,30),mkPrayer('dhuhr',12,30),mkPrayer('asr',15,30),mkPrayer('maghrib',18,30),mkPrayer('isha',20,30)],
 selectedMuezzin:{fajr:0,dhuhr:1,asr:0,maghrib:0,isha:0},muezzins:[{name:"Ali",rawKey:"ali_ahmad_mulla_hq"},{name:"Suraihi",rawKey:"sheikh_abdulmajid_suraihi"},{name:"Omar",rawKey:"sheikh_omar_sunbul_fajr",note:"مخصص لاذان الفجر",fajrOnly:true}],
 aladhanMethodIds:{method:4},selectedMethod:'method',userCoords:null,realTimesLoaded:false,adhanNotificationsEnabled:false,
 azanNowPlayingKey:null,adhanPhase:null,finishAdhanSequence(){},inAppIqamaAudio:{pause(){}},ensureRealAzanSoundDownloaded:async()=> 'content://real-suraihi',
 updateNotifSettingsUI(){},stopRowPreview(){},closePrayerNotifSettings(){calls.push(['close'])},showToast(message){calls.push(['toast',message])}
});
vm.runInContext(between('function canUseMuezzin(','let selectedMuezzin='),context);
vm.runInContext(between('/* Periodic reminders:','const iqamaPreviewAudio'),context);
vm.runInContext(between('/* A single native scheduling queue;','const ADHAN_FULL_AZAN_GAP_SEC'),context);
vm.runInContext(between('function togglePrayerNotifSwitch(key,prefix){','function applyRealTimings'),context);
const v=s=>vm.runInContext(s,context);
(async()=>{
 pending.set(500,{id:500});pending.set(799,{id:799});pending.set(200,{id:200}); 
 await v('schedulePeriodicReminders()');assert.deepEqual([...pending.keys()],[200]);assert(!channels.has('periodic_reminder_ch_v4'));
 v('setPeriodicReminderInterval(5)');assert.equal(v('periodicDraft'),5);assert.equal(v('periodicReminderIntervalMin'),0);assert.equal(state.get('deeni_periodic_reminder_interval'),undefined);assert.equal(pending.size,1);
 elem('pn-master-toggle').setAttribute('aria-checked','false');
 await v('savePrayerNotifSettings()');
 assert.equal(v('periodicReminderIntervalMin'),5);assert.equal(state.get('deeni_periodic_reminder_interval'),'5');assert.equal(pending.size,289);
 for(const n of pending.values())if(n.id>=500){assert.equal(n.title,'إذكارات دورية');assert.equal(n.schedule.on.second,0);assert.match(n.channelId,/_v5$/)}
 assert.equal(channels.get('periodic_reminder_ch_default_v5').importance,4);
 console.log('PASS legacy cleanup, draft, save 5-minute interval, channels');
 const schedules=calls.filter(c=>c[0]==='schedule').length;await v('schedulePeriodicReminders()');assert.equal(calls.filter(c=>c[0]==='schedule').length,schedules);
 v('setPeriodicReminderInterval(15)'); await v('savePrayerNotifSettings()');assert.equal(pending.size,97);
 v('setPeriodicReminderInterval(30)'); await v('savePrayerNotifSettings()');assert.equal(pending.size,49);
 v('setPeriodicReminderInterval(0)'); await v('savePrayerNotifSettings()');assert.deepEqual([...pending.keys()],[200]);assert.equal(state.get('deeni_periodic_reminder_interval'),'0');
 console.log('PASS 15/30 minute intervals, OFF and unrelated reminder preserved');
 v('periodicReminderIntervalMin=5');let race=v('schedulePeriodicReminders(true)');await sleep(4);v('periodicReminderIntervalMin=0');let off=v('schedulePeriodicReminders(true)');await Promise.all([race,off]); assert.deepEqual([...pending.keys()],[200]);
 console.log('PASS concurrent on/off leaves zero periodic alarms');
 // A permission failure must not create alarms and must be visible.
 permission=false;v('periodicReminderIntervalMin=5');assert.equal((await v('schedulePeriodicReminders(true)')).ok,false);assert.deepEqual([...pending.keys()],[200]);
 permission=true;failSchedule=true;assert.equal((await v('schedulePeriodicReminders(true)')).ok,false);assert.deepEqual([...pending.keys()],[200]);failSchedule=false;
 console.log('PASS permission/schedule failures do not leave old alarms');
 // Native prayer alarms must be cancelled even without location or verified times.
 for(let id=350;id<=355;id++)pending.set(id,{id});native.set('fajr',{});native.set('iqama_fajr',{});v('adhanNotificationsEnabled=true;prayerSchedule[0].adhanNowEnabled=false;prayerSchedule[0].iqamaEnabled=false');
 await v('scheduleAdhanNotifications()');assert(!native.has('fajr')&&!native.has('iqama_fajr'));assert(cancelled.includes('fajr')&&cancelled.includes('iqama_fajr'));assert(![...pending.keys()].some(id=>id>=350&&id<=355));assert(!channels.has('before_iqama_alert_v5'));assert(channels.has('iqama_ch_v5'));console.log('PASS retired reminder IDs and obsolete channel cancelled without deleting actual iqama channel');
 v('userCoords={lat:25,lon:55};realTimesLoaded=true');
 await v('scheduleAdhanNotifications()');assert(!native.has('fajr'));assert(!native.has('iqama_fajr'));assert(native.has('dhuhr'));assert.equal(native.get('dhuhr').source,'content://real-suraihi');assert.equal(native.get('dhuhr').soundType,'real');
 v('adhanNotificationsEnabled=false'); await v('scheduleAdhanNotifications()');assert.equal(native.size,0);assert([...pending.keys()].every(k=>k===200));
 console.log('PASS real prayer toggles, offline cancellation, chosen recording, global OFF');
 // Save prayer switches for chosen and hidden other prayers.
 elem('pn-master-toggle').setAttribute('aria-checked','true');
 for (const [id,on] of [['pn-adhannow-toggle-fajr',true],['pn-toggle-fajr',false],['pn-before-iqama-toggle-fajr',false],['pn-adhannow-toggle-dhuhr',false]])elem(id).setAttribute('aria-checked',String(on));
 v('periodicDraft=0');await v('savePrayerNotifSettings()');
 const prefs=JSON.parse(state.get('deeni_prayer_notif_prefs'));assert.equal(prefs.fajr.adhanNowEnabled,true);assert.equal(prefs.fajr.iqamaEnabled,false);assert.equal(prefs.fajr.beforeIqamaEnabled,false);assert.equal(prefs.dhuhr.adhanNowEnabled,false);assert(native.has('fajr')&&!native.has('iqama_fajr')&&!native.has('dhuhr'));
 console.log('PASS saved preferences update native per-prayer flags');
 // New Fajr followup must be disabled by default, including when iqama is enabled.
 assert.equal(prefs.fajr.fajrFollowupEnabled,false);
 assert.equal(native.get("fajr").iqamaMinutes,0);
 // Explicit enable uses positive native gate independent of iqama alarm setting.
 elem("pn-fajr-followup-toggle").setAttribute("aria-checked","true");
 await v("savePrayerNotifSettings()");
 assert.equal(JSON.parse(state.get("deeni_prayer_notif_prefs")).fajr.fajrFollowupEnabled,true);
 assert(native.get("fajr").iqamaMinutes>0);assert(!native.has("iqama_fajr"));
 // Off suppresses separate audio but keeps actual Fajr iqama alarm enabled.
 elem("pn-fajr-followup-toggle").setAttribute("aria-checked","false");
 elem("pn-toggle-fajr").setAttribute("aria-checked","true");
 await v("savePrayerNotifSettings()");
 assert.equal(native.get("fajr").iqamaMinutes,0);assert.equal(native.get("iqama_fajr").iqamaMinutes,15);
 console.log("PASS separate Fajr phrase gate independent of iqama");
 // Old pending Fajr with a stale enabled followup is cancelled if verified timing is not available.
 v("realTimesLoaded=false;markNativeFajrGate('1')");
 native.set("fajr",{iqamaMinutes:20});native.set("iqama_fajr",{iqamaMinutes:15});
 await v("scheduleAdhanNotifications()");assert(!native.has("fajr"));assert(native.has("iqama_fajr"));
 v("realTimesLoaded=true");await v("scheduleAdhanNotifications()");assert.equal(native.get("fajr").iqamaMinutes,0);
 console.log("PASS offline stale Fajr cancelled and rebuilt after verification, iqama preserved");
 // Voice chooser: direct selection, Fajr-only visibility, apply-all protection.
 context.activeAzanPrayerKey="fajr";context.applyMuezzinToAll=true;context.azanPreviewPlayingIdx=null;
 context.muezzinPreviewSrc=()=>"data:test";context.syncRealAzanSounds=()=>{};
 context.activate=()=>{};context.stopAzanPreview=()=>{};context.stopManualAudio=()=>{};
 vm.runInContext(between("function saveMuezzinPrefs(){","(function migrateMuezzinPrefs()"),context);
 vm.runInContext(between("function syncAzanApplyAllSwitch(){","function toggleAzanPreview(t){"),context);
 v("renderAzanMuezzinList()");
 v("muezzins[0].note='SOURCE SHOULD NOT SHOW'");v("renderAzanMuezzinList()");assert.match(elem("azan-muezzin-list").innerHTML,/مخصص لاذان الفجر/);assert(!elem("azan-muezzin-list").innerHTML.includes('SOURCE SHOULD NOT SHOW'));assert.equal((elem("azan-muezzin-list").innerHTML.match(/class="reciter-note"/g)||[]).length,1);
 const otherBefore=v("selectedMuezzin.dhuhr");
 v("selectMuezzin(2)");
 assert.equal(v("selectedMuezzin.fajr"),2);assert.equal(v("selectedMuezzin.dhuhr"),otherBefore);
 assert.equal(v("applyMuezzinToAll"),false);assert.equal(elem("azan-apply-all-toggle").getAttribute("aria-disabled"),"true");
 v("toggleApplyMuezzinAll()");assert.equal(v("selectedMuezzin.dhuhr"),otherBefore);
 v("activeAzanPrayerKey='dhuhr';renderAzanMuezzinList();selectMuezzin(2)");
 assert(!elem("azan-muezzin-list").innerHTML.includes("Omar"));
 assert.equal(v("selectedMuezzin.dhuhr"),otherBefore);
 v("selectedMuezzin.dhuhr=2");assert.equal(v("prayerMuezzinIndex('dhuhr')"),0);
 v("selectedMuezzin.dhuhr=1");
 console.log("PASS Fajr-only visibility, selection, apply-all and stored-index guards");
 // Rendering stays Fajr-only; other prayers cannot show the extra toggle.
 elem("prayer-notif-rows").querySelector=()=>({value:"fajr",addEventListener(){}});
 elem("prayer-notif-rows").querySelectorAll=()=>[];
 vm.runInContext(between("function renderPrayerNotifRows(){","function togglePrayerNotifSwitch"),context);
 v("renderPrayerNotifRows()");assert.equal((elem("prayer-notif-rows").innerHTML.match(/id="pn-fajr-followup-toggle"/g)||[]).length,1);
 assert.match(elem("prayer-notif-rows").innerHTML,/id="pn-fajr-followup-toggle"[^>]*aria-checked="false"/);assert(!elem("prayer-notif-rows").innerHTML.includes('pn-before-iqama'));assert.equal((elem("prayer-notif-rows").innerHTML.match(/id="pn-toggle-/g)||[]).length,10);
 // Full preview stage changes from adhan -> extra only if enabled and Fajr -> dua.
 const stages=[];context.playAdhanStage=(source,phase)=>{stages.push(phase);context.adhanPhase=phase};
 context.fajrFollowupSource="extra";context.postAdhanDuaSource="dua";
 let ended;context.azanNowAudio={addEventListener(event,fn){if(event==="ended")ended=fn}};
 vm.runInContext(between('azanNowAudio.addEventListener("ended",()=>{\n if(adhanPhase==="adhan")','function playPrayerAzan(key,event)'),context);
 v("azanNowPlayingKey='fajr';adhanPhase='adhan';prayerSchedule[0].fajrFollowupEnabled=false");ended();assert.equal(stages.at(-1),"dua");
 v("azanNowPlayingKey='fajr';adhanPhase='adhan';prayerSchedule[0].fajrFollowupEnabled=true");ended();assert.equal(stages.at(-1),"fajr-followup");ended();assert.equal(stages.at(-1),"dua");
 v("azanNowPlayingKey='dhuhr';adhanPhase='adhan'");ended();assert.equal(stages.at(-1),"dua");
 console.log("PASS manual playback sequence and separate phrase default OFF");
 // Dhikr time behavior unchanged, rendering avoided when period unchanged.
 context.morningAdhkar=[{text:'morning',title:'t',count:'1'}];context.eveningAdhkar=[{text:'evening',title:'t',count:'2'}];vm.runInContext(between('function isMorningPeriod','renderDhikrList();const duaCategories'),context);
 v('renderDhikrList(new Date(2026,11,22,7))');assert.equal(elem('dhikr-section-label').textContent,'أذكار الصباح');assert.match(elem('dhikr-list').innerHTML,/morning/);v('renderDhikrList(new Date(2026,11,22,19))');assert.equal(elem('dhikr-section-label').textContent,'أذكار المساء');assert.match(elem('dhikr-list').innerHTML,/evening/);
 console.log('PASS morning/evening switching');
})().catch(e=>{console.error(e);process.exitCode=1})
