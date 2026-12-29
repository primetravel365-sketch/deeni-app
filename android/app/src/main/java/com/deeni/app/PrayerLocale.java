package com.deeni.app;
import android.content.Context;
final class PrayerLocale {
 static String language(Context c){return PrayerExtras.prefs(c).getString("language","ar");}
 static String[] texts(Context c){switch(language(c)){
  default: return new String[]{"تنبيه قبل الصلاة","الصلاة القادمة","إيقاف التنبيه","افتح التطبيق لتحديث الموقع","افتح التطبيق لمتابعة الوقت","إشعار صامت","قبل {n} دقائق","الفجر","الظهر","العصر","المغرب","العشاء"};
  case "en": return new String[]{"Pre-prayer reminder","Next prayer","Stop reminder","Open app to update location","Open app to see the time","Silent notification","{n} minutes before","Fajr","Dhuhr","Asr","Maghrib","Isha"};
  case "ur": return new String[]{"نماز سے پہلے یاد دہانی","اگلی نماز","یاد دہانی روکیں","مقام تازہ کرنے کے لیے ایپ کھولیں","وقت دیکھنے کے لیے ایپ کھولیں","خاموش اطلاع","{n} منٹ پہلے","فجر","ظہر","عصر","مغرب","عشاء"};
  case "fa": return new String[]{"یادآوری پیش از نماز","نماز بعدی","توقف یادآوری","برای به‌روزرسانی موقعیت برنامه را باز کنید","برای مشاهده زمان برنامه را باز کنید","اعلان بی‌صدا","{n} دقیقه قبل","صبح","ظهر","عصر","مغرب","عشا"};
  case "ku": return new String[]{"بیرخستنەوە پێش نوێژ","نوێژی داهاتوو","وەستاندنی ئاگادارکردنەوە","بەرنامە بکەرەوە بۆ نوێکردنەوەی شوێن","بەرنامە بکەرەوە بۆ بینینی کات","ئاگادارکردنەوەی بێدەنگ","{n} خولەک پێشتر","بەیانی","نیوەڕۆ","عەسر","مەغریب","عیشا"};
  case "ru": return new String[]{"Напоминание до молитвы","Следующая молитва","Остановить напоминание","Откройте приложение для обновления местоположения","Откройте приложение, чтобы увидеть время","Тихое уведомление","За {n} мин","Фаджр","Зухр","Аср","Магриб","Иша"};
  case "id": return new String[]{"Pengingat sebelum salat","Salat berikutnya","Hentikan pengingat","Buka aplikasi untuk memperbarui lokasi","Buka aplikasi untuk melihat waktu","Notifikasi senyap","{n} menit sebelum","Subuh","Zuhur","Asar","Magrib","Isya"};
  case "ms": return new String[]{"Peringatan sebelum solat","Solat seterusnya","Hentikan peringatan","Buka aplikasi untuk mengemas kini lokasi","Buka aplikasi untuk melihat waktu","Pemberitahuan senyap","{n} minit sebelum","Subuh","Zuhur","Asar","Maghrib","Isyak"};
  case "hi": return new String[]{"नमाज़ से पहले याद दिलाएँ","अगली नमाज़","अनुस्मारक रोकें","स्थान अपडेट करने के लिए ऐप खोलें","समय देखने के लिए ऐप खोलें","मौन सूचना","{n} मिनट पहले","फ़ज्र","ज़ुहर","अस्र","मग़रिब","इशा"};
  case "tr": return new String[]{"Namaz öncesi hatırlatma","Sonraki namaz","Hatırlatmayı durdur","Konumu güncellemek için uygulamayı açın","Vakti görmek için uygulamayı açın","Sessiz bildirim","{n} dakika önce","Sabah","Öğle","İkindi","Akşam","Yatsı"};
  case "ps": return new String[]{"له لمانځه مخکې خبرتیا","راتلونکی لمونځ","خبرتیا ودروئ","د ځای تازه کولو لپاره اپ پرانیزئ","د وخت کتلو لپاره اپ پرانیزئ","غلې خبرتیا","{n} دقیقې مخکې","سهار","غرمه","مازیګر","ماښام","ماخستن"};
  case "prs": return new String[]{"یادآوری پیش از نماز","نماز بعدی","توقف یادآوری","برای تازه‌سازی موقعیت برنامه را باز کنید","برای دیدن وقت برنامه را باز کنید","اعلان بی‌صدا","{n} دقیقه قبل","صبح","ظهر","عصر","مغرب","عشا"};
 }}
 static String name(Context c,int i){return texts(c)[7+i];}
 static String locale(Context c){String l=language(c);return "ku".equals(l)?"ckb":"prs".equals(l)?"fa-AF":l;}

 static String[] playback(Context c){switch(language(c)){
  default: return new String[]{"أذان","إقامة","جاري تشغيل تنبيه الصلاة — اضغط إيقاف","إيقاف","إيقاف الإقامة","إذكارات دورية","إيقاف","تنبيه الصلاة","تشغيل الأذان الكامل"};
  case "en": return new String[]{"Adhan","Iqama","Prayer alert playing — tap Stop","Stop","Stop iqama","Periodic reminders","Stop","Prayer alert","Full adhan playback"};
  case "ur": return new String[]{"اذان","اقامت","نماز کی اطلاع چل رہی ہے — روکیں دبائیں","روکیں","اقامت روکیں","وقفے وقفے سے یاد دہانی","روکیں","نماز کی اطلاع","مکمل اذان چلائیں"};
  case "fa": return new String[]{"اذان","اقامه","اعلان نماز در حال پخش — توقف را بزنید","توقف","توقف اقامه","یادآوری‌های دوره‌ای","توقف","اعلان نماز","پخش اذان کامل"};
  case "ku": return new String[]{"بانگ","ئیقامە","ئاگادارکردنەوەی نوێژ لێدەدرێت — وەستاندن دابگرە","وەستاندن","ئیقامە بوەستێنە","بیرخستنەوەی خولی","وەستاندن","ئاگادارکردنەوەی نوێژ","لێدانی بانگی تەواو"};
  case "ru": return new String[]{"Азан","Икама","Идёт уведомление о молитве — нажмите «Стоп»","Стоп","Остановить икаму","Периодические напоминания","Стоп","Уведомление о молитве","Воспроизведение полного азана"};
  case "id": return new String[]{"Azan","Ikamah","Notifikasi salat diputar — ketuk Hentikan","Hentikan","Hentikan ikamah","Pengingat berkala","Hentikan","Notifikasi salat","Pemutaran azan lengkap"};
  case "ms": return new String[]{"Azan","Iqamah","Pemberitahuan solat dimainkan — tekan Henti","Henti","Hentikan iqamah","Peringatan berkala","Henti","Pemberitahuan solat","Main balik azan penuh"};
  case "hi": return new String[]{"अज़ान","इक़ामत","नमाज़ सूचना चल रही है — रोकें दबाएँ","रोकें","इक़ामत रोकें","नियमित अनुस्मारक","रोकें","नमाज़ सूचना","पूर्ण अज़ान प्लेबैक"};
  case "tr": return new String[]{"Ezan","Kamet","Namaz bildirimi çalıyor — Durdur'a dokunun","Durdur","Kameti durdur","Düzenli hatırlatmalar","Durdur","Namaz bildirimi","Tam ezan oynatma"};
  case "ps": return new String[]{"اذان","اقامت","د لمانځه خبرتیا غږېږي — ودرول کېکاږئ","ودرول","اقامت ودروئ","دوره‌يي خبرتیاوې","ودرول","د لمانځه خبرتیا","د بشپړ اذان غږول"};
  case "prs": return new String[]{"اذان","اقامه","اعلان نماز در حال پخش — توقف را بزنید","توقف","توقف اقامه","یادآوری‌های دوره‌ای","توقف","اعلان نماز","پخش اذان کامل"};
 }}
 static String exactAlarmNotice(Context c){switch(language(c)){
  case "en": return "Approximate notification. Allow exact alarms in app settings for timely audio.";
  case "ur": return "تقریبی اطلاع۔ بروقت آواز کے لیے ایپ کی ترتیبات میں درست وقت کے الارم کی اجازت دیں۔";
  case "fa": case "prs": return "اعلان تقریبی؛ برای پخش به‌موقع صدا، اجازهٔ هشدارهای دقیق را در تنظیمات برنامه فعال کنید.";
  case "ku": return "ئاگادارکردنەوەی نزیکەیی. بۆ دەنگی لەکاتی خۆیدا مۆڵەتی ئاگادارکردنەوەی ورد لە ڕێکخستنەکان بدە.";
  case "ru": return "Приблизительное уведомление. Разрешите точные будильники в настройках приложения.";
  case "id": return "Notifikasi perkiraan. Izinkan alarm tepat waktu di pengaturan aplikasi.";
  case "ms": return "Pemberitahuan anggaran. Benarkan penggera tepat dalam tetapan aplikasi.";
  case "hi": return "अनुमानित सूचना। समय पर ध्वनि के लिए ऐप सेटिंग में सटीक अलार्म की अनुमति दें।";
  case "tr": return "Yaklaşık bildirim. Zamanında ses için uygulama ayarlarında kesin alarmlara izin verin.";
  case "ps": return "اټکلي خبرتیا. پر وخت غږ لپاره د اپ په امستنو کې دقیقو خبرتیاوو ته اجازه ورکړئ.";
  default: return "إشعار تقريبي. اسمح بالمنبهات الدقيقة من إعدادات التطبيق لتشغيل الصوت في موعده.";
 }}
 static String prayerName(Context c,String key,String fallback){if(key!=null&&key.startsWith("iqama_"))key=key.substring(6);int i=PrayerExtras.index(key);return i>=0?name(c,i):fallback;}
}
