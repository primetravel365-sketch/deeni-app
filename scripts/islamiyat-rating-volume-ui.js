(()=>{
 const labels={
 ar:["قيّم تطبيق إسلاميات","قيّم التطبيق واكتب رأيك على Google Play","زر الصوت أثناء الإذكارات الدورية","الوضع الحالي (صوت الإشعارات)","خفض / رفع صوت الذكر","إيقاف الذكر عند تغيير الصوت","يُستخدم صوت الوسائط في الخيارين الجديدين. الإيقاف يعتمد على تغيّر مستوى الصوت فعليًا؛ زر الإيقاف في الإشعار متاح دائمًا. يطبق الاختيار على الذكر التالي.","✓ تم الحفظ","تعذّر الحفظ؛ أعد المحاولة","تعذّر فتح Google Play","معاينة فقط — يتطلب تطبيق أندرويد"],
 en:["Rate Islamiyat","Rate the app and write your review on Google Play","Volume button during periodic reminders","Current setting (notification volume)","Lower / raise reminder volume","Stop reminder when volume changes","The two new modes use media volume. Stopping requires an actual volume change; the notification stop button remains available. Applies to the next reminder.","✓ Saved","Could not save; try again","Could not open Google Play","Preview only — requires the Android app"],
 ur:["اسلامیات کی درجہ بندی کریں","Google Play پر ایپ کی درجہ بندی کریں اور رائے لکھیں","دوری یاد دہانیوں کے دوران آواز کا بٹن","موجودہ ترتیب (اطلاع کی آواز)","یاد دہانی کی آواز کم / زیادہ کریں","آواز بدلنے پر یاد دہانی روکیں","دونوں نئے طریقے میڈیا کی آواز استعمال کرتے ہیں۔ رکنے کے لیے آواز کی سطح بدلنا ضروری ہے؛ اطلاع کا اسٹاپ بٹن دستیاب ہے۔ اگلی یاد دہانی پر لاگو ہوگا۔","✓ محفوظ ہوگیا","محفوظ نہیں ہو سکا؛ دوبارہ کوشش کریں","Google Play نہیں کھل سکا","صرف پیش منظر — اینڈرائیڈ ایپ درکار ہے"],
 fa:["به اسلامیات امتیاز دهید","در Google Play به برنامه امتیاز دهید و نظر بنویسید","دکمه صدا هنگام یادآوری‌های دوره‌ای","تنظیم فعلی (صدای اعلان)","کم / زیاد کردن صدای یادآوری","توقف یادآوری هنگام تغییر صدا","دو حالت جدید از صدای رسانه استفاده می‌کنند. توقف به تغییر واقعی سطح صدا نیاز دارد؛ دکمه توقف اعلان در دسترس است. از یادآوری بعدی اعمال می‌شود.","✓ ذخیره شد","ذخیره نشد؛ دوباره تلاش کنید","Google Play باز نشد","فقط پیش‌نمایش — نیازمند برنامه اندروید"],
 ku:["هەڵسەنگاندنی ئیسلامیات","لە Google Play هەڵسەنگاندن و بۆچوون بنووسە","دوگمەی دەنگ لە کاتی یادخستنەوەی خولی","ڕێکخستنی ئێستا (دەنگی ئاگادارکردنەوە)","کەم / زیادکردنی دەنگی یادخستنەوە","وەستاندنی یادخستنەوە کاتێک دەنگ دەگۆڕێت","دوو هەڵبژاردەی نوێ دەنگی میدیا بەکاردەهێنن. وەستاندن پێویستی بە گۆڕانی ئاستی دەنگ هەیە؛ دوگمەی وەستاندن لە ئاگادارکردنەوەدا هەیە. لە یادخستنەوەی داهاتوو جێبەجێ دەبێت.","✓ پاشەکەوت کرا","پاشەکەوت نەکرا؛ دووبارە هەوڵ بدە","Google Play نەکرایەوە","تەنها پێشبینین — ئەپی ئەندرۆید پێویستە"],
 ru:["Оцените Islamiyat","Оцените приложение и напишите отзыв в Google Play","Кнопки громкости во время напоминаний","Текущий режим (громкость уведомлений)","Уменьшить / увеличить громкость","Остановить напоминание при изменении громкости","Два новых режима используют громкость мультимедиа. Для остановки нужно фактическое изменение громкости; кнопка остановки в уведомлении доступна. Применяется к следующему напоминанию.","✓ Сохранено","Не удалось сохранить; повторите","Не удалось открыть Google Play","Только просмотр — требуется приложение Android"],
 id:["Beri nilai Islamiyat","Beri nilai aplikasi dan tulis ulasan di Google Play","Tombol volume saat pengingat berkala","Pengaturan saat ini (volume notifikasi)","Turunkan / naikkan volume pengingat","Hentikan pengingat saat volume berubah","Dua mode baru memakai volume media. Penghentian memerlukan perubahan volume; tombol berhenti di notifikasi tetap tersedia. Berlaku pada pengingat berikutnya.","✓ Tersimpan","Gagal menyimpan; coba lagi","Google Play tidak dapat dibuka","Pratinjau saja — memerlukan aplikasi Android"],
 ms:["Nilai Islamiyat","Beri penilaian dan ulasan di Google Play","Butang kelantangan semasa peringatan berkala","Tetapan semasa (kelantangan pemberitahuan)","Kurangkan / naikkan kelantangan peringatan","Hentikan peringatan apabila kelantangan berubah","Dua mod baharu menggunakan kelantangan media. Henti memerlukan perubahan kelantangan sebenar; butang henti dalam pemberitahuan masih tersedia. Terpakai pada peringatan seterusnya.","✓ Disimpan","Gagal menyimpan; cuba lagi","Google Play tidak dapat dibuka","Pratonton sahaja — memerlukan aplikasi Android"],
 hi:["Islamiyat को रेट करें","Google Play पर ऐप को रेट करें और समीक्षा लिखें","नियमित रिमाइंडर के दौरान वॉल्यूम बटन","वर्तमान सेटिंग (सूचना की आवाज़)","रिमाइंडर की आवाज़ घटाएँ / बढ़ाएँ","वॉल्यूम बदलने पर रिमाइंडर बंद करें","दो नए मोड मीडिया वॉल्यूम इस्तेमाल करते हैं। बंद करने के लिए वॉल्यूम का बदलना ज़रूरी है; सूचना में रोकने का बटन उपलब्ध है। अगले रिमाइंडर पर लागू होगा।","✓ सहेजा गया","सहेज नहीं सके; फिर कोशिश करें","Google Play नहीं खुल सका","केवल पूर्वावलोकन — Android ऐप आवश्यक है"],
 tr:["Islamiyat'ı değerlendirin","Google Play'de uygulamayı değerlendirin ve yorum yazın","Düzenli hatırlatmalar sırasında ses düğmesi","Mevcut ayar (bildirim sesi)","Hatırlatma sesini azalt / artır","Ses değişince hatırlatmayı durdur","İki yeni mod medya sesini kullanır. Durdurma için ses düzeyinin gerçekten değişmesi gerekir; bildirimdeki durdurma düğmesi kullanılabilir. Sonraki hatırlatmada geçerlidir.","✓ Kaydedildi","Kaydedilemedi; tekrar deneyin","Google Play açılamadı","Yalnızca önizleme — Android uygulaması gerekir"],
 ps:["اسلامیات ته درجه ورکړئ","په Google Play کې اپلیکیشن وارزوئ او نظر ولیکئ","د دوراني یادونو پر مهال د غږ تڼۍ","اوسنی امستنه (د خبرتیا غږ)","د یادونې غږ کم / زیات کړئ","د غږ په بدلېدو یادونه ودروئ","دوه نوې طریقې د رسنیو غږ کاروي. درول د غږ حقیقي بدلون ته اړتیا لري؛ د خبرتیا د درولو تڼۍ شته. په راتلونکې یادونه پلي کېږي.","✓ خوندي شو","خوندي نشو؛ بیا هڅه وکړئ","Google Play خلاص نشو","یوازې مخکتنه — د اندروید اپلیکیشن ته اړتیا ده"],
 prs:["به اسلامیات امتیاز بدهید","در Google Play به برنامه امتیاز بدهید و نظر بنویسید","دکمه صدا هنگام یادآوری‌های دوره‌ای","تنظیم فعلی (صدای اطلاعیه)","کم / زیاد کردن صدای یادآوری","توقف یادآوری هنگام تغییر صدا","دو حالت جدید از صدای رسانه استفاده می‌کنند. توقف به تغییر واقعی سطح صدا نیاز دارد؛ دکمه توقف در اطلاعیه موجود است. از یادآوری بعدی تطبیق می‌شود.","✓ ذخیره شد","ذخیره نشد؛ دوباره کوشش کنید","Google Play باز نشد","فقط پیش‌نمایش — نیازمند برنامه اندروید"]
 };
 const modes=["notification","media","stop_on_change"],$=id=>document.getElementById(id);
 const select=$("v20-volume-mode"),volumeStatus=$("v20-volume-status"),rateStatus=$("v20-rate-status");
 const rateButtons=Array.from(document.querySelectorAll("#v20-rate-button [data-rating]"));
 const valid=value=>modes.includes(value);
 const native=()=>!!window.Capacitor?.isNativePlatform?.();
 const api=()=>window.Capacitor?.Plugins?.PrayerExtras;
 let mode="notification",volumeMessage=-1,rateMessage=-1,busy=false,ready=false,selectedRate=0,ratingBusy=false;
 function paint(){
   const t=labels[document.documentElement.lang]||labels.ar;
   $("v20-rate-title").textContent=t[0];$("v20-rate-detail").textContent=t[1];
   $("v20-volume-label").textContent=t[2];
   modes.forEach((value,i)=>{select.options[i].textContent=t[3+i]});
   $("v20-volume-help").textContent=t[6];volumeStatus.textContent=volumeMessage<0?"":t[volumeMessage];
   volumeStatus.dataset.state=volumeMessage===7?"saved":"";
   rateStatus.textContent=rateMessage<0?"":t[rateMessage];
   for(const star of rateButtons){
     const value=Number(star.dataset.rating),filled=value<=selectedRate;
     star.dataset.filled=String(filled);star.textContent=filled?"★":"☆";
     star.setAttribute("aria-pressed",String(value===selectedRate));
     star.setAttribute("aria-label",value+" / 5 — "+t[0]);
     star.disabled=ratingBusy;
   }
 }
 async function load(){
   if(busy)return;
   busy=true;select.disabled=true;
   try{
     const saved=native()?(await api().getPeriodicVolumeMode()).mode:localStorage.getItem("isl_preview_volume_v20");
     if(native()&&!valid(saved))throw Error("Invalid native setting");
     mode=valid(saved)?saved:"notification";select.value=mode;ready=true;volumeMessage=native()?-1:10;
   }catch{volumeMessage=8;ready=false}
   finally{busy=false;select.disabled=!ready;paint()}
 }
 select.addEventListener("change",async()=>{
   if(busy||!ready||!valid(select.value))return;
   const next=select.value;busy=true;select.disabled=true;
   try{
     if(native()){
       const result=await api().setPeriodicVolumeMode({mode:next});
       if(result.mode!==next)throw Error("Native setting not saved");
     }else localStorage.setItem("isl_preview_volume_v20",next);
     mode=next;volumeMessage=native()?7:10;
   }catch{select.value=mode;volumeMessage=8}
   finally{busy=false;select.disabled=false;paint()}
 });
 // All five values follow the identical public Play Store route; no local rating is submitted.
 for(const star of rateButtons)star.addEventListener("click",async()=>{
   if(ratingBusy)return;
   selectedRate=Number(star.dataset.rating);if(!Number.isInteger(selectedRate)||selectedRate<1||selectedRate>5)return;
   ratingBusy=true;rateMessage=-1;paint();
   // Leave the chosen count visibly highlighted before the native activity takes over.
   await new Promise(resolve=>setTimeout(resolve,350));
   try{
     if(native())await api().openPlayStoreRating();
     else window.open("https://play.google.com/store/apps/details?id=com.deeni.islamiyat","_blank","noopener,noreferrer");
   }catch{rateMessage=9}
   finally{ratingBusy=false;paint()}
 });
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 $("v71-safe-panel").addEventListener("toggle",()=>{if($("v71-safe-panel").open&&!ready)load()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!ready)load()});
 paint();load();
})();
