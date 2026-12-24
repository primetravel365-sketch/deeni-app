package com.deeni.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;

/** One saved interval, one pending alarm; sound is controlled by the app, not a channel. */
final class PeriodicReminderScheduler {
    static final String ACTION="com.deeni.app.PERIODIC_V6";
    private static final int REQUEST=9860;
    static boolean allowed(int n){return n==0||n==5||n==15||n==30;}
    static int minutes(Context c){return PrayerExtras.prefs(c).getInt("periodic_minutes",0);}
    static boolean permitted(Context c){return Build.VERSION.SDK_INT<33||ContextCompat.checkSelfPermission(c,Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED;}
    private static PendingIntent pending(Context c,long when,int flags){
        return PendingIntent.getBroadcast(c,REQUEST,new Intent(c,PeriodicReminderReceiver.class).setAction(ACTION).putExtra("when",when),flags|PendingIntent.FLAG_IMMUTABLE);
    }
    static void cancel(Context c){
        AlarmManager am=c.getSystemService(AlarmManager.class);PendingIntent p=pending(c,0,PendingIntent.FLAG_NO_CREATE);
        if(am!=null&&p!=null){am.cancel(p);p.cancel();}
        PrayerExtras.prefs(c).edit().remove("periodic_next").apply();
    }
    static boolean configure(Context c,int n){
        if(!allowed(n))return false;
        int old=minutes(c);PrayerExtras.prefs(c).edit().putInt("periodic_minutes",n).apply();
        if(n==0){cancel(c);PeriodicReminderService.stopPeriodicOnly();return true;}
        if(!permitted(c)||!PrayerExtras.exact(c)){cancel(c);PeriodicReminderService.stopPeriodicOnly();return false;}
        long previous=PrayerExtras.prefs(c).getLong("periodic_next",0);
        if(old==n&&previous>System.currentTimeMillis()&&pending(c,0,PendingIntent.FLAG_NO_CREATE)!=null)return true;
        if(old!=n)cancel(c);
        return arm(c,System.currentTimeMillis()+n*60000L);
    }
    static boolean arm(Context c,long when){
        if(minutes(c)==0||!permitted(c)||!PrayerExtras.exact(c)){cancel(c);return false;}
        AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return false;
        try{
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,pending(c,when,PendingIntent.FLAG_UPDATE_CURRENT));
            PrayerExtras.prefs(c).edit().putLong("periodic_next",when).apply();return true;
        }catch(Exception e){cancel(c);return false;}
    }
    static void rearm(Context c){
        if(minutes(c)>0)arm(c,System.currentTimeMillis()+minutes(c)*60000L);else cancel(c);
    }
    static boolean prayerHasPriority(Context c){
        return AzanPlaybackService.isPrayerPlaying()||AzanScheduler.prayerAlarmNear(c,System.currentTimeMillis(),90000L);
    }
    static void deliver(Context c,long when){
        long now=System.currentTimeMillis();int n=minutes(c);
        if(n==0||when<=0||PrayerExtras.prefs(c).getLong("periodic_next",0)!=when)return;
        long next=when+n*60000L;
        if(next<=now)next=now+n*60000L;
        arm(c,next); // missed/blocked sounds are skipped, never queued or replayed after prayer.
        if(!permitted(c)||now<when-1000L||now-when>120000L||prayerHasPriority(c))return;
        try{ContextCompat.startForegroundService(c,new Intent(c,PeriodicReminderService.class).setAction(ACTION));}catch(Exception ignored){}
    }
}
