// Only direct HTTPS live streams. The official providers' HLS transports can
// contain a video track; the in-app player renders audio only.
const QURAN_RADIO_STATIONS=[
 {name:"إذاعة القرآن الكريم من القاهرة",country:"مصر 🇪🇬",streamUrl:"https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8"},
 {name:"إذاعة القرآن الكريم",country:"السعودية 🇸🇦",streamUrl:"https://live.kwikmotion.com/sbrksaquranradiolive/srpksaquranradio/playlist.m3u8"}
];
let radioAudio=new Audio(),radioPlayingIdx=null,radioErrorIdx=null,radioWatchdogTimer=null,radioHls=null,radioToken=0,radioConnected=false;
const radioLabels={
 ar:["تشغيل","إيقاف","جارٍ الاتصال بالبث…","تعذّر تشغيل البث، حاول مرة أخرى."],
 en:["Play","Stop","Connecting to live stream…","Unable to play the stream; please try again."],
 ur:["چلائیں","روکیں","براہ راست نشر سے منسلک ہو رہا ہے…","نشر چل نہیں سکی، دوبارہ کوشش کریں۔"],
 fa:["پخش","توقف","در حال اتصال به پخش زنده…","پخش ناموفق بود، دوباره تلاش کنید."],
 ku:["لێدان","وەستاندن","پەیوەندی بە پەخشی ڕاستەوخۆ…","پەخش نەکرا، دووبارە هەوڵ بدەوە."],
 ru:["Воспроизвести","Остановить","Подключение к прямому эфиру…","Не удалось воспроизвести эфир. Повторите попытку."],
 id:["Putar","Hentikan","Menghubungkan ke siaran langsung…","Siaran gagal diputar. Coba lagi."],
 ms:["Mainkan","Hentikan","Menyambung ke siaran langsung…","Siaran gagal dimainkan. Cuba lagi."],
 hi:["चलाएँ","रोकें","लाइव प्रसारण से जुड़ रहा है…","प्रसारण नहीं चल सका, फिर कोशिश करें।"],
 tr:["Oynat","Durdur","Canlı yayına bağlanılıyor…","Yayın oynatılamadı. Tekrar deneyin."],
 ps:["غږول","بندول","له ژوندۍ خپرونې سره نښلول…","خپرونه غږېدلی نه شي، بیا هڅه وکړئ."],
 prs:["پخش","توقف","در حال وصل شدن به نشر زنده…","نشر پخش نشد، دوباره کوشش کنید."]
};
function radioText(n){const l=(document.documentElement.lang||"ar").split("-")[0];return (radioLabels[l]||radioLabels.en)[n]}
function renderRadioList(){
 const list=document.getElementById("radio-list");
 if(!list)return;
 list.replaceChildren();
 for(const [i,station] of QURAN_RADIO_STATIONS.entries()){
  const row=document.createElement("div");row.className="reciter-item";row.style.cssText="margin-bottom:10px;flex-wrap:wrap";
  const avatar=document.createElement("div");avatar.className="reciter-avatar";avatar.textContent="📻";
  const name=document.createElement("div");name.className="reciter-name";name.textContent=station.name;
  const country=document.createElement("div");country.className="reciter-note";country.textContent=station.country;name.append(country);
  const b=document.createElement("button");b.type="button";b.className="muezzin-preview-btn"+(radioPlayingIdx===i?" playing":"");b.dataset.radioStation=String(i);
  b.setAttribute("aria-label",radioText(radioPlayingIdx===i?1:0)+" "+station.name);b.setAttribute("aria-pressed",String(radioPlayingIdx===i));
  b.textContent=radioPlayingIdx===i?"⏹":"▶";b.onclick=()=>toggleRadioStation(i);
  row.append(avatar,name,b);
  if(radioErrorIdx===i||(radioPlayingIdx===i&&!radioConnected)){
   const status=document.createElement("div");status.className="reciter-note";status.style.cssText="flex-basis:100%;margin-top:6px";status.setAttribute("role","status");status.dataset.noTranslation="true";
   status.textContent=radioText(radioErrorIdx===i?3:2);row.append(status);
  }
  list.append(row);
 }
}
function releaseRadioAttempt(){
 if(radioWatchdogTimer!==null){clearTimeout(radioWatchdogTimer);radioWatchdogTimer=null}
 const old=radioAudio,hls=radioHls;
 radioHls=null;
 if(activeAudioEntry?.audio===old)activeAudioEntry=null;
 try{old.pause()}catch{}
 try{hls?.destroy()}catch{}
 try{old.removeAttribute("src");old.load()}catch{}
 window.IslApproved?.reportWebAudio?.();
}
function stopRadioPlayback(errorIdx=null){
 radioToken++;
 releaseRadioAttempt();
 radioPlayingIdx=null;radioConnected=false;radioErrorIdx=errorIdx;
 renderRadioList();updateGlobalAudioMini();
}
function toggleRadioStation(i){
 if(!QURAN_RADIO_STATIONS[i])return;
 if(radioPlayingIdx===i){stopRadioPlayback();return}
 if(radioPlayingIdx!==null)stopRadioPlayback();
 if(nativePrayerBusy||(activeAudioEntry?.priority&&!activeAudioEntry.audio.paused))return;
 document.querySelector("#isl-dialog audio")?.pause();
 radioErrorIdx=null;radioPlayingIdx=i;radioConnected=false;renderRadioList();updateGlobalAudioMini();
 const token=++radioToken;
 const url=QURAN_RADIO_STATIONS[i].streamUrl;
 const HlsClass=window.Hls;
 const canNative=!!new Audio().canPlayType("application/vnd.apple.mpegurl");
 const plans=[];
 if(HlsClass?.isSupported?.())plans.push("hls");
 if(canNative)plans.push("native");
 if(!plans.length){stopRadioPlayback(i);return}
 function attempt(k){
  if(token!==radioToken||radioPlayingIdx!==i)return;
  if(nativePrayerBusy||(activeAudioEntry?.priority&&!activeAudioEntry.audio.paused)){stopRadioPlayback();return}
  releaseRadioAttempt();
  radioConnected=false;
  const player=new Audio();radioAudio=player;player.preload="none";
  let ended=false;
  function isCurrent(){return !ended&&token===radioToken&&radioPlayingIdx===i&&radioAudio===player}
  function fail(){
   if(!isCurrent())return;
   ended=true;
   if(k+1<plans.length)attempt(k+1);
   else stopRadioPlayback(i);
  }
  function watchdog(){clearTimeout(radioWatchdogTimer);radioWatchdogTimer=setTimeout(fail,22000)}
  player.addEventListener("playing",()=>{if(!isCurrent())return;clearTimeout(radioWatchdogTimer);radioWatchdogTimer=null;radioConnected=true;renderRadioList();updateGlobalAudioMini()});
  player.addEventListener("waiting",()=>{if(isCurrent()&&radioConnected){radioConnected=false;renderRadioList();watchdog()}});
  player.addEventListener("error",fail);
  player.addEventListener("ended",fail);
  watchdog();
  try{
   if(plans[k]==="hls"){
    const hls=new HlsClass({enableWorker:false,lowLatencyMode:false,maxBufferLength:15,backBufferLength:10});
    radioHls=hls;
    hls.on(HlsClass.Events.ERROR,(_event,data)=>{if(data?.fatal)fail()});
    hls.attachMedia(player);hls.loadSource(url);
   }else player.src=url;
   // Register immediately with the existing exclusive audio controller so
   // another audio source or a prayer can cancel even while connecting.
   exclusiveAudioPlay(player,()=>{if(token===radioToken&&radioAudio===player)stopRadioPlayback()}).catch(fail);
  }catch{fail()}
 }
 attempt(0);
}
