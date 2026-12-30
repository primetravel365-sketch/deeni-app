package com.deeni.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.NotificationManager;
import android.app.NotificationChannel;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import androidx.core.content.ContextCompat;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher;

/** V7: one persistent interval and one generation-tagged alarm. Old Capacitor periodic IDs are retired. */
final class PeriodicReminderScheduler {
    static final String ACTION="com.deeni.app.PERIODIC_V7";
    private static final String OLD="com.deeni.app.PERIODIC_V6";
    private static final int REQUEST=9860, FIRST_LEGACY=500, END_LEGACY=800;
    static boolean allowed(int n){return n==0||n==5||n==10||n==15||n==30;}
    static int minutes(Context c){return PrayerExtras.prefs(c).getInt("periodic_minutes",0);}
    static boolean configured(Context c){return PrayerExtras.prefs(c).getBoolean("periodic_configured_v14",false);}
    static long generation(Context c){return PrayerExtras.prefs(c).getLong("periodic_generation_v7",0);}
    static boolean permitted(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        return (Build.VERSION.SDK_INT<33||ContextCompat.checkSelfPermission(c,Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED)
                &&nm!=null&&nm.areNotificationsEnabled();
    }
    static long next(Context c){return PrayerExtras.prefs(c).getLong("periodic_next",0);}
    static boolean exact(Context c){return PrayerExtras.prefs(c).getBoolean("periodic_exact",false)&&AlarmAccess.allowed(c);}
    static void outcome(Context c,String result){
        PrayerExtras.prefs(c).edit().putString("periodic_last_outcome",result).putLong("periodic_last_outcome_at",System.currentTimeMillis()).apply();
        Log.i("IslamiyatPeriodic",result);
    }
    static boolean canPlay(Context c,long generation){
        return PrayerExtras.prefs(c).getBoolean("periodic_migrated_v7",false)&&minutes(c)>0&&generation==generation(c)&&permitted(c)&&!prayerHasPriority(c);
    }
    private static PendingIntent pending(Context c,String action,long when,long generation,int flags){
        return PendingIntent.getBroadcast(c,REQUEST,new Intent(c,PeriodicReminderReceiver.class).setAction(action).putExtra("when",when).putExtra("generation",generation),flags|PendingIntent.FLAG_IMMUTABLE);
    }
    private static void cancelIntent(Context c,PendingIntent p){
        if(p==null)return;AlarmManager am=c.getSystemService(AlarmManager.class);if(am!=null)am.cancel(p);p.cancel();
    }
    static void cancel(Context c){
        cancelIntent(c,pending(c,ACTION,0,0,PendingIntent.FLAG_NO_CREATE));
        cancelIntent(c,pending(c,OLD,0,0,PendingIntent.FLAG_NO_CREATE));
        PrayerExtras.prefs(c).edit().remove("periodic_next").remove("periodic_exact").apply();
        NotificationManager nm=c.getSystemService(NotificationManager.class);if(nm!=null)nm.cancel(19860);
    }
    /** Delete only the retired periodic range and channels; leave prayer, benefit and other notifications intact. */
    static void cancelLegacy(Context c){
        NotificationStorage storage=new NotificationStorage(c);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        int flags=PendingIntent.FLAG_NO_CREATE|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0);
        for(int id=FIRST_LEGACY;id<END_LEGACY;id++){
            try{cancelIntent(c,PendingIntent.getBroadcast(c,id,new Intent(c,TimedNotificationPublisher.class),flags));storage.deleteNotification(Integer.toString(id));if(nm!=null)nm.cancel(id);}catch(Exception ignored){}
        }
        if(Build.VERSION.SDK_INT>=26&&nm!=null)for(NotificationChannel channel:nm.getNotificationChannels()){
            if(channel.getId().startsWith("periodic_reminder_ch"))try{nm.deleteNotificationChannel(channel.getId());}catch(Exception ignored){}
        }
    }
    static void migrate(Context c){
        if(PrayerExtras.prefs(c).getBoolean("periodic_migrated_v7",false))return;
        // Fail closed until the app re-applies the last explicitly saved WebView choice.
        PrayerExtras.prefs(c).edit().putInt("periodic_minutes",0).putLong("periodic_generation_v7",generation(c)+1).commit();
        cancel(c);cancelLegacy(c);PeriodicReminderService.stopPeriodicOnly();
        PrayerExtras.prefs(c).edit().putBoolean("periodic_migrated_v7",true).commit();
    }
    static boolean configure(Context c,int n,boolean restart){
        if(!allowed(n))return false;
        migrate(c);int old=minutes(c);
        if(old!=n||n==0||restart){
            // Persist OFF/changed interval before touching timers; old broadcasts cannot play after this point.
            if(!PrayerExtras.prefs(c).edit().putInt("periodic_minutes",n).putBoolean("periodic_configured_v14",true).putLong("periodic_generation_v7",generation(c)+1).commit())return false;
            cancel(c);PeriodicReminderService.stopPeriodicOnly();
        }
        if(!configured(c)&&!PrayerExtras.prefs(c).edit().putInt("periodic_minutes",n).putBoolean("periodic_configured_v14",true).commit())return false;
        if(n==0){if(old!=0)cancelLegacy(c);outcome(c,"off");return true;}
        if(!permitted(c)){cancel(c);PeriodicReminderService.stopPeriodicOnly();outcome(c,"notifications_disabled");return false;}
        long previous=next(c);
        if(!restart&&old==n&&previous>System.currentTimeMillis()&&PrayerExtras.prefs(c).getBoolean("periodic_exact",true)==AlarmAccess.allowed(c)&&pending(c,ACTION,0,0,PendingIntent.FLAG_NO_CREATE)!=null)return true;
        return arm(c,System.currentTimeMillis()+n*60000L);
    }
    static boolean arm(Context c,long when){
        if(minutes(c)==0||!permitted(c)){cancel(c);return false;}
        AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return false;
        try{
            boolean exact=AlarmAccess.arm(c,am,when,pending(c,ACTION,when,generation(c),PendingIntent.FLAG_UPDATE_CURRENT),false);
            if(!PrayerExtras.prefs(c).edit().putLong("periodic_next",when).putBoolean("periodic_exact",exact).commit()){cancel(c);outcome(c,"alarm_storage_failed");return false;}
            outcome(c,exact?"armed_exact":"armed_approximate");return true;
        }catch(Exception e){Log.w("IslamiyatPeriodic","Cannot schedule reminder",e);cancel(c);outcome(c,"alarm_failed");return false;}
    }
    static void rearm(Context c){
        migrate(c);int n=minutes(c);
        if(n<=0){cancel(c);return;}
        long now=System.currentTimeMillis(),previous=next(c);
        // Permission refresh/resume must not continually restart the selected countdown.
        arm(c,previous>now?previous:now+n*60000L);
    }
    static void checkForegroundDue(Context c){
        long when=next(c);
        if(minutes(c)>0&&when>0&&when<=System.currentTimeMillis())deliver(c,when,generation(c));
    }
    static boolean prayerHasPriority(Context c){
        return AzanPlaybackService.isPrayerPlaying()||AzanScheduler.prayerAlarmNear(c,System.currentTimeMillis(),90000L);
    }
    static void deliver(Context c,long when,long gen){
        long now=System.currentTimeMillis();int n=minutes(c);
        if(!PeriodicDeliveryPolicy.current(n,generation(c),gen,when,next(c)))return;
        boolean exact=exact(c);
        long next=PeriodicDeliveryPolicy.following(when,now,n);
        arm(c,next);
        if(now<when-1000L||!canPlay(c,gen)){outcome(c,"skipped_permission_or_prayer");return;}
        // Inexact alarms may not start a media foreground service in the background.
        // Android's notification channel can still play the bundled reminder sound.
        if(!exact){PeriodicReminderNotice.show(c,gen);return;}
        // Matching generation and occurrence only. Even if Doze delayed it, deliver one
        // reminder, never a backlog: arm() already scheduled the next occurrence.
        try{ContextCompat.startForegroundService(c,new Intent(c,PeriodicReminderService.class).setAction(ACTION).putExtra("generation",gen));outcome(c,"service_requested");}
        catch(Exception e){Log.w("IslamiyatPeriodic","Media service start rejected; using notification",e);PeriodicReminderNotice.show(c,gen);}
    }
}
