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
}
