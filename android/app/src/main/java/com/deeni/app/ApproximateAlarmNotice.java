package com.deeni.app;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

/** Inexact broadcasts cannot reliably start a background media foreground service. */
final class ApproximateAlarmNotice {
    private static final String CHANNEL="prayer_approximate_v13";
    static void show(Context c,int id,String title){
        if(!PeriodicReminderScheduler.permitted(c))return;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(nm==null)return;
        try{
            if(Build.VERSION.SDK_INT>=26){
                NotificationChannel ch=new NotificationChannel(CHANNEL,PrayerLocale.playback(c)[7],NotificationManager.IMPORTANCE_DEFAULT);
                ch.setSound(null,null);ch.enableVibration(false);nm.createNotificationChannel(ch);
            }
            PendingIntent open=PendingIntent.getActivity(c,9899,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            nm.notify(id,new NotificationCompat.Builder(c,CHANNEL).setSmallIcon(c.getApplicationInfo().icon)
              .setContentTitle(title).setContentText(PrayerLocale.exactAlarmNotice(c)).setStyle(new NotificationCompat.BigTextStyle().bigText(PrayerLocale.exactAlarmNotice(c)))
              .setContentIntent(open).setAutoCancel(true).setSilent(true).build());
        }catch(Exception ignored){}
    }
}
