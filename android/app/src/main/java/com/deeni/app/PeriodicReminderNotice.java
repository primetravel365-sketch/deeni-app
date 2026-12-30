package com.deeni.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;

/** System-delivered audible fallback, only when an enabled reminder is due and prayer has no priority.
 * Android controls notification sound, DND, ringer mode and timing. No foreground start bypass. */
final class PeriodicReminderNotice {
    static void show(Context c,long generation) {
        if(!PeriodicReminderScheduler.canPlay(c,generation))return;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        AudioManager audio=c.getSystemService(AudioManager.class);
        if(nm==null||audio==null||audio.getRingerMode()!=AudioManager.RINGER_MODE_NORMAL){
            PeriodicReminderScheduler.outcome(c,"ringer_silent");return;
        }
        try {
            int[] sounds=PeriodicReminderService.SOUNDS;
            int index=Math.max(0,PrayerExtras.prefs(c).getInt("periodic_index",0))%sounds.length;
            String raw=c.getResources().getResourceEntryName(sounds[index]);
            Uri sound=Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+raw);
            String channel="periodic_audible_v18_"+raw;
            String title=PrayerLocale.playback(c)[5];
            AudioAttributes attr=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            if(Build.VERSION.SDK_INT>=26){
                NotificationChannel ch=new NotificationChannel(channel,title,NotificationManager.IMPORTANCE_DEFAULT);
                ch.setSound(sound,attr);ch.enableVibration(false);nm.createNotificationChannel(ch);
                NotificationChannel actual=nm.getNotificationChannel(channel);
                if(actual==null||actual.getImportance()==NotificationManager.IMPORTANCE_NONE||actual.getSound()==null){
                    PeriodicReminderScheduler.outcome(c,"notification_channel_muted");return;
                }
            }
            PendingIntent open=PendingIntent.getActivity(c,9863,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            if(!PeriodicReminderScheduler.canPlay(c,generation))return;
            NotificationCompat.Builder notice=new NotificationCompat.Builder(c,channel).setSmallIcon(c.getApplicationInfo().icon)
                    .setContentTitle(title).setContentIntent(open)
                    .setAutoCancel(true).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setPriority(NotificationCompat.PRIORITY_DEFAULT);
            if(Build.VERSION.SDK_INT<26)notice.setSound(sound);
            nm.notify(19860,notice.build());
            PrayerExtras.prefs(c).edit().putInt("periodic_index",(index+1)%sounds.length).apply();
            PeriodicReminderScheduler.outcome(c,"audible_notification");
        }catch(Exception error){Log.w("IslamiyatPeriodic","Notification playback failed",error);PeriodicReminderScheduler.outcome(c,"notification_failed");}
    }
}
