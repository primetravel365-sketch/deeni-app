package com.deeni.app;

import android.content.Context;
import android.app.NotificationManager;
import android.service.notification.StatusBarNotification;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/**
 * إضافة (دفعة ٣٥): جزء من إصلاح صوت الأذان الحقيقي — بعد ما اكتُشف إن قائمة اختيار المؤذن (٢٢ صوت) كانت
 * "للمعاينة بس" وغير مربوطة خالص بالصوت الفعلي المجدول وقت الأذان، طلب المستخدم صراحة تعديلًا أعمق يخلي
 * صوت المؤذن المُختار فعليًا هو اللي بيتشغّل وقت الأذان، مش إعلان قصير ثابت.
 *
 * السبب التقني اللي بيمنع ده افتراضيًا: قنوات إشعارات أندرويد (NotificationChannel) بتحتاج ملف صوت إما (أ)
 * مُضمَّن جوه التطبيق وقت البناء (res/raw) أو (ب) رابط content:// قابل للقراءة من عملية النظام. أصوات
 * المؤذنين الـ٢٢ كلها روابط بث حقيقية على الإنترنت (cdn.aladhan.com/assabile.com/praytimes.org) — مش ملفات
 * مُضمَّنة، فمينفعش تتحط كـ"sound" مباشرة في قناة إشعار.
 *
 * الحل: بجانب التعديل ده، الجافاسكريبت بينزّل صوت المؤذن المُختار فعليًا على جهاز المستخدم نفسه (عبر
 * @capacitor/filesystem، باستخدام إنترنت الجهاز الحقيقي — التنزيل بيحصل مرة واحدة بس لكل مؤذن، ومتخزّن محليًا
 * بعد كده) في مجلد الكاش الخاص بالتطبيق، وبعدين بيستدعي الإضافة دي (`getContentUri`) للحصول على رابط
 * content:// آمن للملف المتنزّل ده عبر FileProvider الموجود من قبل في المشروع (استخدام مماثل تمامًا
 * لمشاركة واتساب من دفعة ٣٠) — والرابط ده هو اللي بيتحط كـ"sound" وقت إنشاء قناة الإشعار (بعد تعديل مماثل
 * في NotificationChannelManager.java عبر patch-package، عشان يقبل روابط content:// كاملة مش بس أسماء ملفات
 * raw resource).
 *
 * ⚠️ ملحوظة أمانة: التعديل ده جديد كليًا ومافيش جهاز أندرويد حقيقي متاح للاختبار عليه قبل الإرسال — كل خطوة
 * هنا ملفوفة بمعالجة أخطاء كاملة (try/catch) فالأسوأ اللي ممكن يحصل لو فيه مشكلة (صلاحيات، توافق إصدار أندرويد
 * قديم، إلخ) هو رجوع تلقائي للسلوك القديم (الإعلان الصوتي القصير) من غير أي عطل أو تعليق في التطبيق.
 *
 * تعديل لاحق (إصلاح انحراف الأذان الكامل): scheduleFullAzan بقت تستقبل latitude/longitude/method
 * كمان وتحفظهم عبر AzanScheduler.persistLocation، عشان الجدولة اليومية التلقائية (AzanAlarmReceiver)
 * تقدر تحسب وقت الصلاة الحقيقي لبكرة بنفسها من غير ما تحتاج فتح التطبيق.
 */
@CapacitorPlugin(name = "AzanSound")
public class AzanSoundPlugin extends Plugin {

    @PluginMethod
    public void getContentUri(PluginCall call) {
        String relativePath = call.getString("path"); // مسار نسبي جوه مجلد الكاش الخاص بالتطبيق، مثال: "azan/muezzin_3.mp3"
        if (relativePath == null || relativePath.isEmpty()) {
            call.reject("path is required");
            return;
        }
        try {
            Context context = getContext();
            File cache = context.getCacheDir().getCanonicalFile();
            File file = new File(cache, relativePath).getCanonicalFile();
            // FileProvider must never expose arbitrary paths outside the app cache.
            if (!file.getPath().startsWith(cache.getPath() + File.separator)
                    || !file.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".mp3")) {
                call.reject("invalid cached adhan file path");
                return;
            }
            if (!file.isFile() || file.length() <= 0) {
                call.reject("cached file not found or empty");
                return;
            }
            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", file);
            // منح صلاحية قراءة صريحة لواجهة النظام المسؤولة عن تشغيل صوت الإشعار — بعض إصدارات/واجهات أندرويد
            // محتاجة الصلاحية دي صريحة حتى لو الـFileProvider نفسه grantUriPermissions="true" بشكل عام
            try {
                context.grantUriPermission("com.android.systemui", uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignore) {
                // بعض الأجهزة/الواجهات المعدَّلة ممكن ترفض المنح الصريح ده — مش لازم يوقف باقي العملية
            }
            JSObject ret = new JSObject();
            ret.put("uri", uri.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("failed to build content uri: " + e.getMessage());
        }
    }

    /**
     * إضافة (دفعة ٦٣): جدولة تشغيل الأذان الكامل فعليًا وقت الصلاة عبر منبّه دقيق مستقل (AlarmManager) +
     * خدمة أمامية بتشغّل الصوت بـMediaPlayer — بديل عن "صوت قناة إشعار" اللي كان بيتوقف تلقائيًا بعد
     * ثواني قليلة (السبب الحقيقي وراء توقف الأذان بعد "الله أكبر الله أكبر" بس).
     */
    @PluginMethod
    public void scheduleFullAzan(PluginCall call) {
        try {
            String key = call.getString("key");
            String name = call.getString("name", key);
            Integer hour = call.getInt("hour");
            Integer minute = call.getInt("minute");
            Integer second = call.getInt("second", 0);
            String soundType = call.getString("soundType");
            String source = call.getString("source");
            Double lat = call.getDouble("latitude");
            Double lon = call.getDouble("longitude");
            Integer method = call.getInt("method");
            if (key == null || hour == null || minute == null || source == null || source.trim().isEmpty()) {
                call.reject("missing required params");
                return;
            }
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59
                    || (second != null && (second < 0 || second > 59))) {
                call.reject("invalid prayer time");
                return;
            }
            if ((lat == null) != (lon == null)
                    || (lat != null && (!Double.isFinite(lat) || !Double.isFinite(lon)
                    || lat < -90 || lat > 90 || lon < -180 || lon > 180))) {
                call.reject("invalid location coordinates");
                return;
            }
            // Never accept a remote audio stream for scheduled prayers.
            // Validate before saving schedule so a missing voice cannot silently
            // replace the already configured alarm with an unplayable one.
            if ("bundled".equals(soundType)) {
                if (!source.matches("[a-z][a-z0-9_]*")
                        || getContext().getResources().getIdentifier(
                            source, "raw", getContext().getPackageName()) == 0) {
                    call.reject("bundled adhan resource is missing: " + source);
                    return;
                }
            } else if ("real".equals(soundType)) {
                Uri local = Uri.parse(source);
                if (!"content".equalsIgnoreCase(local.getScheme())) {
                    call.reject("adhan voice must be an offline content URI");
                    return;
                }
            } else {
                call.reject("unsupported adhan sound type");
                return;
            }
            if (lat != null && lon != null) {
                AzanScheduler.persistLocation(getContext(), lat, lon, method == null ? 16 : method);
            }
            if ("fajr".equals(key)) {
                // The caller must supply the real iqama interval. If absent,
                // do not guess an iqama time or play a potentially overlapping clip.
                Integer iqamaMinutes = call.getInt("iqamaMinutes");
                AzanScheduler.setFajrIqamaMinutes(getContext(),
                        iqamaMinutes == null ? 0 : iqamaMinutes);
            }
            // Preserve the configured prayer even when exact access is denied.
            if (key.startsWith("iqama_")) {
                Integer offset = call.getInt("iqamaMinutes", 0);
                if (offset == null || offset < 1 || offset > 180) {
                    call.reject("invalid iqama interval");
                    return;
                }
                AzanScheduler.setIqamaOffset(getContext(), key, offset);
            }
            AzanScheduler.schedule(getContext(), key, name, hour, minute, second == null ? 0 : second, soundType, source,
                    Boolean.TRUE.equals(call.getBoolean("verifiedTime", false)));
            if(!AzanScheduler.hasArmedAlarm(getContext(),key)){call.reject("Could not arm prayer alarm");return;}
            JSObject result=new JSObject();
            result.put("exact",AzanScheduler.armedExactly(getContext(),key));
            call.resolve(result);
        } catch (Exception e) {
            call.reject("failed to schedule full azan: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 31 && !AzanScheduler.canScheduleExactly(getContext())) {
                getActivity().startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + getContext().getPackageName())));
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to open alarm settings", error);
        }
    }

    /** Offline night calculation: Maghrib today to Fajr tomorrow (device-local zone). */
    @PluginMethod
    public void getIslamicNightTimes(PluginCall call) {
        try {
            Double lat = call.getDouble("latitude");
            Double lon = call.getDouble("longitude");
            Integer methodId = call.getInt("method");
            Integer asrFactor = call.getInt("asrFactor");
            if (lat == null || lon == null) {
                call.reject("latitude and longitude are required");
                return;
            }
            NightTimeCalculator.Night night = NightTimeCalculator.calculate(
                    java.util.Calendar.getInstance(), lat, lon,
                    methodId == null ? 16 : methodId,
                    asrFactor != null && asrFactor == 2 ? 2 : 1);
            JSObject ret = new JSObject();
            ret.put("maghrib", night.maghribMillis);
            ret.put("nextFajr", night.nextFajrMillis);
            ret.put("midnight", night.midpointMillis);
            ret.put("lastThird", night.lastThirdMillis);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("failed to calculate night times: " + e.getMessage());
        }
    }

    /** إضافة (دفعة ٦٣): إلغاء كل منبّهات الأذان الكامل الخمسة المجدوَلة — يُستدعى قبل إعادة الجدولة. */
    // All calls into the playback service are marshalled to its main thread.
    @PluginMethod
    public void getIqamaPlaybackStatus(PluginCall call) {
        new Handler(Looper.getMainLooper()).post(() -> {
            try {
                JSObject result = new JSObject();
                result.put("prayerPlaying", AzanPlaybackService.isPrayerPlaying());
                String key = AzanPlaybackService.currentIqamaKey();
                if (key != null) {
                    result.put("key", key);
                    result.put("occurrence", AzanPlaybackService.currentOccurrence());
                    result.put("playing", true);
                } else {
                    StatusBarNotification local = findLocalIqama(null, null);
                    boolean recent = local != null && System.currentTimeMillis() - local.getPostTime() < 80000L;
                    result.put("playing", recent);
                    if (recent) {
                        result.put("key", PrayerPlaybackStop.keyForLocalId(local.getId()));
                        result.put("occurrence", local.getPostTime());
                        result.put("local", true);
                    }
                }
                call.resolve(result);
            } catch (Exception error) { call.reject("failed to read iqama playback", error); }
        });
    }

    private StatusBarNotification findLocalIqama(String key, Long occurrence) {
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        if (manager == null) return null;
        StatusBarNotification latest = null;
        for (StatusBarNotification local : manager.getActiveNotifications()) {
            String candidate = PrayerPlaybackStop.keyForLocalId(local.getId());
            if (candidate == null || (key != null && !key.equals(candidate))) continue;
            if (android.os.Build.VERSION.SDK_INT >= 26
                    && !"iqama_ch_v5".equals(local.getNotification().getChannelId())) continue;
            if (occurrence != null && occurrence != local.getPostTime()) continue;
            if (latest == null || local.getPostTime() > latest.getPostTime()) latest = local;
        }
        return latest;
    }

    @PluginMethod
    public void stopIqamaNow(PluginCall call) {
        String requested = call.getString("key");
        if (requested != null && !PrayerPlaybackStop.isIqama(requested)) {
            call.reject("invalid iqama key"); return;
        }
        Long occurrence = call.getData().has("occurrence") ? call.getData().optLong("occurrence", -1L) : null;
        boolean localOnly = Boolean.TRUE.equals(call.getBoolean("local", false));
        new Handler(Looper.getMainLooper()).post(() -> {
            try {
                boolean stopped = false;
                String key = AzanPlaybackService.currentIqamaKey();
                if (!localOnly && key != null && (requested == null || requested.equals(key))) {
                    long activeOccurrence = AzanPlaybackService.currentOccurrence();
                    if (occurrence == null || occurrence == activeOccurrence)
                        stopped = AzanPlaybackService.stopOccurrence(key, activeOccurrence);
                }
                // A fallback notification can also be sounding in Android itself.
                // Remove delivered iqama only; never cancel any future alarm.
                NotificationManager manager = getContext().getSystemService(NotificationManager.class);
                StatusBarNotification local = findLocalIqama(requested, localOnly ? occurrence : null);
                if (manager != null && local != null && (occurrence == null || localOnly || stopped)) {
                    manager.cancel(local.getTag(), local.getId());
                    stopped = true;
                }
                JSObject result = new JSObject(); result.put("stopped", stopped); call.resolve(result);
            } catch (Exception error) { call.reject("failed to stop iqama playback", error); }
        });
    }

    @PluginMethod
    public void cancelFullPrayerAlarm(PluginCall call) {
        try {
            AzanScheduler.cancelOne(getContext(), call.getString("key"));
            call.resolve();
        } catch (Exception error) {
            call.reject("failed to cancel prayer alarm: " + error.getMessage());
        }
    }

    @PluginMethod
    public void cancelAllFullAzan(PluginCall call) {
        try {
            AzanScheduler.cancelAll(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("failed to cancel full azan: " + e.getMessage());
        }
    }
}
