package com.deeni.app;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

final class AlarmAccess {
    static boolean allowed(Context c) {
        try {
            AlarmManager am=c.getSystemService(AlarmManager.class);
            return am!=null&&(Build.VERSION.SDK_INT<31||am.canScheduleExactAlarms());
        } catch(RuntimeException e){return false;}
    }
    static boolean arm(Context c,AlarmManager am,long at,PendingIntent pi,boolean clock){
        return ExactAlarmPolicy.arm(allowed(c),()->{
            if(clock)am.setAlarmClock(new AlarmManager.AlarmClockInfo(at,null),pi);
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);
        },()->am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi));
    }
    static synchronized void reconcile(Context c,boolean force){
        boolean granted=allowed(c);
        SharedPreferences state=c.getSharedPreferences("deeni_exact_access_v13",Context.MODE_PRIVATE);
        if(!force&&state.contains("granted")&&state.getBoolean("granted",false)==granted)return;
        boolean ok=true;
        try{AzanScheduler.rearmAllFromPersisted(c);}catch(Exception e){ok=false;Log.w("AlarmAccess","Prayer rearm",e);}
        try{PeriodicReminderScheduler.rearm(c);}catch(Exception e){ok=false;Log.w("AlarmAccess","Periodic rearm",e);}
        try{PrayerExtras.rearm(c);}catch(Exception e){ok=false;Log.w("AlarmAccess","Pre-prayer rearm",e);}
        if(ok)state.edit().putBoolean("granted",granted).apply();
    }
}
