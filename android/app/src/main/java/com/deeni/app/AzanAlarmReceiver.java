package com.deeni.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

/**
 * دفعة ٦٣: بيستقبل منبّه الأذان الدقيق (AlarmManager) وقت دخول وقت الصلاة فعليًا، ويبدأ خدمة تشغيل
 * الأذان الكامل (AzanPlaybackService)، وبعدين يعيد جدولة نفس المنبّه تلقائيًا لليوم التالي (لأن منبهات
 * AlarmManager تطلق مرة واحدة بس، مش متكررة زي الإشعارات المجدولة).
 *
 * تعديل لاحق (إصلاح انحراف الأذان الكامل): بدل ما يعيد استخدام نفس الساعة/الدقيقة القديمة المخزّنة في
 * الـ intent extras (اللي كانت بتسبب تجمّد الوقت وابتعاده عن الوقت الحقيقي كل يوم مفتوحش فيه التطبيق)،
 * بقى ينادي AzanScheduler.rescheduleWithRecalculation اللي بتحسب وقت الصلاة الحقيقي لبكرة محليًا.
 */
public class AzanAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        // The notification action targets only the active playback occurrence.
        // Return before alarm handling: never reschedule/cancel tomorrow when stopping sound.
        if (AzanPlaybackService.ACTION_STOP_OCCURRENCE.equals(intent.getAction())) {
            AzanPlaybackService.stopOccurrence(
                    intent.getStringExtra(AzanPlaybackService.EXTRA_STOP_KEY),
                    intent.getLongExtra(AzanPlaybackService.EXTRA_STOP_OCCURRENCE, -1L));
            return;
        }

        // Guard against duplicate delivery of the same prayer alarm.
        String alarmKey = intent.getStringExtra("key");
        // Ignore pending text reminders created by older app versions.
        if (alarmKey == null || alarmKey.isEmpty() || alarmKey.startsWith("reminder_")) return;
        long now = System.currentTimeMillis();
        long scheduled = intent.getLongExtra("scheduledAtMillis", 0L);
        if(!AzanScheduler.isCurrentAlarm(context,alarmKey,scheduled))return;
        boolean exact=AzanScheduler.armedExactly(context,alarmKey)&&AlarmAccess.allowed(context);
        long maxDelay=exact?(AzanScheduler.announcementLeadMillis(alarmKey)>0?120000L:30000L):
                (alarmKey.startsWith("iqama_")?5*60000L:30*60000L);
        if (scheduled > 0L && now >= scheduled && now - scheduled <= maxDelay) {
            SharedPreferences guard = context.getSharedPreferences("deeni_azan_receiver_guard_v1", Context.MODE_PRIVATE);
            long last = guard.getLong(alarmKey, 0L);
            long occurrence = intent.getLongExtra("occurrenceMillis", scheduled);
            java.util.Calendar day = java.util.Calendar.getInstance();
            day.setTimeInMillis(occurrence);
            int dayKey = day.get(java.util.Calendar.YEAR) * 1000 + day.get(java.util.Calendar.DAY_OF_YEAR);
            if (last == scheduled || guard.getInt(alarmKey + "_day", 0) == dayKey) return;

            try {
                if(exact)startPrayerAudio(context,intent);
                else {
                    boolean iqama=alarmKey.startsWith("iqama_");
                    int index=PrayerExtras.index(iqama?alarmKey.substring(6):alarmKey);
                    if(index>=0)ApproximateAlarmNotice.show(context,(iqama?19101:19001)+index,
                            PrayerLocale.playback(context)[iqama?1:0]+" — "+PrayerLocale.prayerName(context,alarmKey,alarmKey));
                }
                guard.edit().putLong(alarmKey, scheduled).putInt(alarmKey + "_day", dayKey).commit();
            } catch (Exception error) {
                Log.w("AzanAlarmReceiver", "Could not start prayer playback for " + alarmKey, error);
            }

        }

        try {
            String key = intent.getStringExtra("key");
            String name = intent.getStringExtra("name");
            String soundType = intent.getStringExtra("soundType");
            String source = intent.getStringExtra("source");
            if (key != null && source != null) {
                AzanScheduler.rescheduleWithRecalculation(context, key, name, soundType, source);
            }
        } catch (Exception ignore) {}
    }
    private void startPrayerAudio(Context context, Intent intent) {
        Intent serviceIntent = new Intent(context, AzanPlaybackService.class);
        serviceIntent.putExtras(intent);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(serviceIntent);
        } else {
            context.startService(serviceIntent);
        }
    }

}
