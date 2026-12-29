package com.deeni.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import android.media.RingtoneManager;
import android.media.AudioAttributes;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.text.SimpleDateFormat;
import java.util.*;

/** Independent pre-prayer reminders; never modifies the existing adhan/iqama scheduler. */
final class PrayerExtras {
    static final String PREF="deeni_prayer_extras_v5";
    static final String[] KEYS={"fajr","dhuhr","asr","maghrib","isha"};
    static final String[] NAMES={"الفجر","الظهر","العصر","المغرب","العشاء"};
    static final String REMIND="com.deeni.app.PRE_PRAYER", STOP="com.deeni.app.PRE_STOP";
    private static final String TONE="pre_prayer_tone_v5", SILENT="pre_prayer_silent_v5";
    static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
    static String date(Calendar c){return new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(c.getTime());}
    static boolean allowedMinutes(int m){return m==0||m==5||m==10||m==15;}
    static boolean validLocation(double lat,double lon){return Double.isFinite(lat)&&Double.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;}
    static boolean quick(Context c){return prefs(c).getBoolean("quickStop",false);}
    static boolean exact(Context c){return AzanScheduler.canScheduleExactly(c);}
    static int index(String key){for(int i=0;i<KEYS.length;i++)if(KEYS[i].equals(key))return i;return -1;}
    static boolean enabled(Context c,int i){return i>=0&&i<5&&prefs(c).getBoolean("master",false)&&prefs(c).getInt("minutes_"+i,0)>0;}
    static int[] localTimes(Calendar day,double lat,double lon,int method){
      PrayTimeCalculator.Times t=PrayTimeCalculator.compute(day.get(Calendar.YEAR),day.get(Calendar.MONTH)+1,day.get(Calendar.DAY_OF_MONTH),lat,lon,PrayTimeCalculator.timezoneOffsetHours(day),method,1);
      double[] vals={t.fajr,t.dhuhr,t.asr,t.maghrib,t.isha};int[] result=new int[5];
      for(int i=0;i<5;i++){if(!Double.isFinite(vals[i]))result[i]=-1;else {int[] h=PrayTimeCalculator.hms(vals[i]);result[i]=h[0]*60+h[1];}}
      return result;
    }
    static void saveVerified(Context c,double lat,double lon,int method,String date,int[] times){
      if(!validLocation(lat,lon)||!date(Calendar.getInstance()).equals(date))return;
      int[] calculated=localTimes(Calendar.getInstance(),lat,lon,method);
      android.content.SharedPreferences.Editor e=prefs(c).edit().putFloat("lat",(float)lat).putFloat("lon",(float)lon).putInt("method",method).putString("date",date).putBoolean("haveLocation",true);
      for(int i=0;i<5;i++){
        int diff=calculated[i]<0?0:((times[i]-calculated[i]+2160)%1440)-720;
        e.putInt("today_"+i,times[i]).putInt("adjust_"+i,diff);
      }
      e.apply();
    }
    static long prayerAt(Context c,Calendar day,int index){
      android.content.SharedPreferences p=prefs(c);if(!p.getBoolean("haveLocation",false))return 0;
      int min;
      if(date(day).equals(p.getString("date","")))min=p.getInt("today_"+index,-1);
      else {int[] times=localTimes(day,p.getFloat("lat",0),p.getFloat("lon",0),p.getInt("method",4));if(times[index]<0)return 0;min=(times[index]+p.getInt("adjust_"+index,0)+1440)%1440;}
      if(min<0||min>=1440)return 0;
      Calendar out=(Calendar)day.clone();out.set(Calendar.HOUR_OF_DAY,min/60);out.set(Calendar.MINUTE,min%60);out.set(Calendar.SECOND,0);out.set(Calendar.MILLISECOND,0);return out.getTimeInMillis();
    }
    static long nextAt(Context c,int index,int lead,long now){
      Calendar d=Calendar.getInstance();d.setTimeInMillis(now);
      for(int n=0;n<3;n++){long p=prayerAt(c,d,index);if(p>0&&p-lead*60000L>now+1000)return p-lead*60000L;d.add(Calendar.DAY_OF_YEAR,1);}
      return 0;
    }
    private static PendingIntent alarm(Context c,int i,long trigger,int flags){
      Intent intent=new Intent(c,PrayerExtrasReceiver.class).setAction(REMIND).putExtra("i",i).putExtra("trigger",trigger);
      return PendingIntent.getBroadcast(c,9600+i,intent,flags|PendingIntent.FLAG_IMMUTABLE);
    }
    static void cancel(Context c,int i){AlarmManager am=c.getSystemService(AlarmManager.class);PendingIntent pi=alarm(c,i,0,PendingIntent.FLAG_NO_CREATE);if(am!=null&&pi!=null){am.cancel(pi);pi.cancel();}prefs(c).edit().remove("armed_"+i).remove("exact_"+i).apply();NotificationManager nm=c.getSystemService(NotificationManager.class);if(nm!=null)nm.cancel(19800+i);}
    static boolean arm(Context c,int i){
      if(!enabled(c,i)){cancel(c,i);return true;}
      // No permission: keep the configured reminder and use an inexact notification.
      long trigger=nextAt(c,i,prefs(c).getInt("minutes_"+i,0),System.currentTimeMillis());if(trigger==0){cancel(c,i);return false;}
      AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return false;
      try{boolean exact=AlarmAccess.arm(c,am,trigger,alarm(c,i,trigger,PendingIntent.FLAG_UPDATE_CURRENT),false);prefs(c).edit().putLong("armed_"+i,trigger).putBoolean("exact_"+i,exact).apply();return true;}catch(Exception e){cancel(c,i);return false;}
    }
    static boolean rearm(Context c){boolean ok=true;for(int i=0;i<5;i++)ok=arm(c,i)&&ok;PrayerWidgetProvider.refresh(c);return ok;}
    static void deliver(Context c,int i,long trigger){
      if(!enabled(c,i)||trigger<=0||prefs(c).getLong("armed_"+i,0)!=trigger)return;
      long now=System.currentTimeMillis();
      boolean exact=prefs(c).getBoolean("exact_"+i,true)&&AlarmAccess.allowed(c);
      if(now>=trigger&&now<trigger+prefs(c).getInt("minutes_"+i,0)*60000L){
        if(exact&&now-trigger<120000L)showNotification(c,i);
        else if(!exact&&!PeriodicReminderScheduler.prayerHasPriority(c))ApproximateAlarmNotice.show(c,19800+i,PrayerLocale.texts(c)[0]+": "+PrayerLocale.name(c,i));
      }
      arm(c,i);PrayerWidgetProvider.refresh(c);
    }
    private static void showNotification(Context c,int i){
      if(Build.VERSION.SDK_INT>=33&&ContextCompat.checkSelfPermission(c,Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
      NotificationManager nm=c.getSystemService(NotificationManager.class);if(nm==null)return;
      boolean silent=prefs(c).getBoolean("silent",false);
      // A new silent channel avoids an uncancellable OS-owned tone. The optional tone is controlled by our player.
      String channel="pre_prayer_cancellable_v6";
      if(Build.VERSION.SDK_INT>=26){
       NotificationChannel n=new NotificationChannel(channel,PrayerLocale.texts(c)[0],NotificationManager.IMPORTANCE_LOW);
       n.setSound(null,null);n.enableVibration(false);nm.createNotificationChannel(n);
      }
      Intent stop=new Intent(c,PrayerExtrasReceiver.class).setAction(STOP).putExtra("i",i);
      PendingIntent stopIntent=PendingIntent.getBroadcast(c,9700+i,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
      NotificationCompat.Builder b=new NotificationCompat.Builder(c,channel).setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(PrayerLocale.texts(c)[0]+": "+PrayerLocale.name(c,i)).setContentText(PrayerLocale.texts(c)[6].replace("{n}",String.valueOf(prefs(c).getInt("minutes_"+i,0)))).setAutoCancel(true).setOnlyAlertOnce(true).addAction(0,PrayerLocale.texts(c)[2],stopIntent);
      b.setSilent(true);
      nm.notify(9800+i,b.build());
      if(!silent&&(Build.VERSION.SDK_INT<26||nm.getNotificationChannel(channel).getImportance()!=NotificationManager.IMPORTANCE_NONE))
        PeriodicReminderService.startPreTone(c,i);
    }
    static void stopNotification(Context c,int i){if(i<0||i>=5)return;NotificationManager m=c.getSystemService(NotificationManager.class);if(m!=null)m.cancel(9800+i);PeriodicReminderService.stopPreTone(c,i);}
}
