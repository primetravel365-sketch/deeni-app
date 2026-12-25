package com.deeni.app;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.*;
import android.widget.RemoteViews;
import java.util.*;
import java.text.SimpleDateFormat;

public class PrayerWidgetProvider extends AppWidgetProvider {
 private static final String REFRESH="com.deeni.app.WIDGET_REFRESH";
 static final String PIN_CONFIRMED="com.deeni.app.WIDGET_PIN_CONFIRMED";
 @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
 @Override public void onDisabled(Context c){cancelRefresh(c);}
 @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(i!=null&&(REFRESH.equals(i.getAction())||PIN_CONFIRMED.equals(i.getAction())))refresh(c);}
 static void refresh(Context c){
   AppWidgetManager manager=AppWidgetManager.getInstance(c);int[] ids=manager.getAppWidgetIds(new ComponentName(c,PrayerWidgetProvider.class));if(ids.length==0){cancelRefresh(c);return;}
   long now=System.currentTimeMillis(),next=0;int prayer=-1;
   for(int i=0;i<5;i++){long t=PrayerExtras.nextAt(c,i,0,now);if(t>0&&(next==0||t<next)){next=t;prayer=i;}}
   RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.prayer_widget);
   String date;
   if(Build.VERSION.SDK_INT>=24){date=new android.icu.text.SimpleDateFormat("d MMMM yyyy 'هـ'",new android.icu.util.ULocale(PrayerLocale.locale(c)+"@calendar=islamic-umalqura")).format(new Date(now));}
   else{date=new SimpleDateFormat("dd/MM/yyyy",Locale.forLanguageTag(PrayerLocale.locale(c))).format(new Date(now));}
   v.setTextViewText(R.id.widget_date,date);
   v.setOnClickPendingIntent(R.id.prayer_widget_root,PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
   if(prayer<0){
     v.setTextViewText(R.id.widget_prayer,PrayerLocale.texts(c)[1]);v.setTextViewText(R.id.widget_time,"— : —");v.setViewVisibility(R.id.widget_countdown,android.view.View.GONE);v.setViewVisibility(R.id.widget_hint,android.view.View.VISIBLE);v.setTextViewText(R.id.widget_hint,PrayerLocale.texts(c)[3]);cancelRefresh(c);
   }else{
     v.setTextViewText(R.id.widget_prayer,PrayerLocale.texts(c)[1]+": "+PrayerLocale.name(c,prayer));
     v.setTextViewText(R.id.widget_time,new SimpleDateFormat("HH:mm",Locale.ROOT).format(new Date(next)));
     if(Build.VERSION.SDK_INT>=24){v.setViewVisibility(R.id.widget_countdown,android.view.View.VISIBLE);v.setViewVisibility(R.id.widget_hint,android.view.View.GONE);v.setChronometerCountDown(R.id.widget_countdown,true);v.setChronometer(R.id.widget_countdown,SystemClock.elapsedRealtime()+Math.max(0,next-now),"%s",true);}
     else{v.setViewVisibility(R.id.widget_countdown,android.view.View.GONE);v.setViewVisibility(R.id.widget_hint,android.view.View.VISIBLE);v.setTextViewText(R.id.widget_hint,PrayerLocale.texts(c)[4]);}
     scheduleRefresh(c,next+2000);
   }
   manager.updateAppWidget(ids,v);
 }
 private static PendingIntent refreshIntent(Context c,int flags){return PendingIntent.getBroadcast(c,9750,new Intent(c,PrayerWidgetProvider.class).setAction(REFRESH),flags|PendingIntent.FLAG_IMMUTABLE);}
 private static void scheduleRefresh(Context c,long time){try{AlarmManager a=c.getSystemService(AlarmManager.class);if(a==null)return;PendingIntent p=refreshIntent(c,PendingIntent.FLAG_UPDATE_CURRENT);if(PrayerExtras.exact(c))a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,p);else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,p);}catch(Exception ignored){}}
 private static void cancelRefresh(Context c){AlarmManager a=c.getSystemService(AlarmManager.class);PendingIntent p=refreshIntent(c,PendingIntent.FLAG_NO_CREATE);if(a!=null&&p!=null){a.cancel(p);p.cancel();}}
}
