package com.deeni.app;

import android.content.*;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="PrayerExtras")
public class PrayerExtrasPlugin extends Plugin {
    static volatile boolean webAudioActive=false;
    @PluginMethod public void setWebAudioActive(PluginCall call){webAudioActive=Boolean.TRUE.equals(call.getBoolean("active",false));call.resolve();}
    @PluginMethod public void setQuickStop(PluginCall call){
      getActivity().runOnUiThread(()->{
        boolean enabled=Boolean.TRUE.equals(call.getBoolean("enabled",false));
        if(!PrayerExtras.prefs(getContext()).edit().putBoolean("quickStop",enabled).commit()){call.reject("quick stop storage failed");return;}
        JSObject result=new JSObject();result.put("enabled",enabled);call.resolve(result);
      });
    }
    @PluginMethod public void openPlayStoreRating(PluginCall call){
      getActivity().runOnUiThread(()->{
        String id=getContext().getPackageName();
        try{
          Intent market=new Intent(Intent.ACTION_VIEW,android.net.Uri.parse("market://details?id="+id)).setPackage("com.android.vending");
          getActivity().startActivity(market);
          call.resolve();return;
        }catch(android.content.ActivityNotFoundException|SecurityException unavailable){/* HTTPS fallback */}
        try{
          getActivity().startActivity(new Intent(Intent.ACTION_VIEW,android.net.Uri.parse("https://play.google.com/store/apps/details?id="+id)));
          call.resolve();
        }catch(Exception e){call.reject("Play Store unavailable",e);}
      });
    }
    @PluginMethod public void getPeriodicVolumeMode(PluginCall call){
      JSObject result=new JSObject();result.put("mode",PeriodicVolumeSettings.read(getContext()));call.resolve(result);
    }
    @PluginMethod public void setPeriodicVolumeMode(PluginCall call){
      String mode=call.getString("mode","");
      if(!PeriodicVolumeSettings.save(getContext(),mode)){call.reject("Reminder volume setting not saved");return;}
      JSObject result=new JSObject();result.put("mode",PeriodicVolumeSettings.read(getContext()));call.resolve(result);
    }
    @PluginMethod public void getSafeAudioSettings(PluginCall call){
      SafeAudioPreferences.clearRetiredConsent(getContext());
      call.resolve(SafeAudioPreferences.status(getContext()));
    }
    @PluginMethod public void setSafeAudioSettings(PluginCall call){
      getActivity().runOnUiThread(()->{
        Context context=getContext();
        boolean ok=SafeAudioPreferences.save(context,call.getString("screenMode",ScreenStopGate.OFF),
          Boolean.TRUE.equals(call.getBoolean("mediaControls",true)),Boolean.TRUE.equals(call.getBoolean("focusStop",false)),
          Boolean.TRUE.equals(call.getBoolean("adhan",true)),Boolean.TRUE.equals(call.getBoolean("iqama",true)),
          Boolean.TRUE.equals(call.getBoolean("reminders",true)));
        if(!ok){call.reject("safe audio settings were not saved");return;}
        AzanPlaybackService.refreshSafeControls();PeriodicReminderService.refreshSafeControls();
        call.resolve(SafeAudioPreferences.status(context));
      });
    }
    @PluginMethod public void setLanguage(PluginCall call){
      String language=call.getString("language","ar");if(!language.matches("ar|en|ur|fa|ku|ru|id|ms|hi|tr|ps|prs"))language="ar";
      PrayerExtras.prefs(getContext()).edit().putString("language",language).apply();
      PrayerWidgetProvider.refresh(getContext());call.resolve();
    }
    private JSObject widgetStatus(Context c, AppWidgetManager manager, ComponentName component){
      int count=manager.getAppWidgetIds(component).length;
      JSObject result=new JSObject();
      result.put("alreadyAdded",count>0);
      result.put("count",count);
      result.put("supported",Build.VERSION.SDK_INT>=26&&manager.isRequestPinAppWidgetSupported());
      return result;
    }
    @PluginMethod public void getWidgetStatus(PluginCall call){
      try{
        Context c=getContext();
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        call.resolve(widgetStatus(c,manager,new ComponentName(c,PrayerWidgetProvider.class)));
      }catch(Exception e){call.reject("widget status unavailable",e);}
    }
    @PluginMethod public void pinWidget(PluginCall call){
      // Launcher pin requests require a foreground activity. Pinning itself is never assumed successful.
      getActivity().runOnUiThread(()->{
        try{
          Context c=getContext();AppWidgetManager manager=AppWidgetManager.getInstance(c);
          ComponentName component=new ComponentName(c,PrayerWidgetProvider.class);
          JSObject result=widgetStatus(c,manager,component);
          if(manager.getAppWidgetIds(component).length>0){
            PrayerWidgetProvider.refresh(c);result.put("requested",false);
          }else if(Build.VERSION.SDK_INT>=26&&manager.isRequestPinAppWidgetSupported()){
            Intent confirmed=new Intent(c,PrayerWidgetProvider.class).setAction(PrayerWidgetProvider.PIN_CONFIRMED);
            PendingIntent callback=PendingIntent.getBroadcast(c,9751,confirmed,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            result.put("requested",manager.requestPinAppWidget(component,null,callback));
          }else result.put("requested",false);
          call.resolve(result);
        }catch(Exception e){call.reject("widget pin unavailable",e);}
      });
    }
    @PluginMethod public void openWidgetHome(PluginCall call){
      getActivity().runOnUiThread(()->{
        try{
          Intent home=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
          getActivity().startActivity(home);
          call.resolve();
        }catch(Exception e){call.reject("home screen unavailable",e);}
      });
    }
    @PluginMethod public void getPeriodic(PluginCall call){
      getActivity().runOnUiThread(()->{
        try{
          Context c=getContext();PeriodicReminderScheduler.migrate(c);
          JSObject result=new JSObject();
          result.put("minutes",PeriodicReminderScheduler.minutes(c));
          result.put("configured",PeriodicReminderScheduler.configured(c));
          result.put("exact",AlarmAccess.allowed(c));
          result.put("notifications",PeriodicReminderScheduler.permitted(c));
          result.put("scheduledAt",PeriodicReminderScheduler.next(c));
          call.resolve(result);
        }catch(Exception e){call.reject("periodic state unavailable",e);}
      });
    }
    @PluginMethod public void setPeriodic(PluginCall call){
      Integer n=call.getInt("minutes");if(n==null||!PeriodicReminderScheduler.allowed(n)){call.reject("invalid interval");return;}
      getActivity().runOnUiThread(()->{
        try{
          boolean ok=PeriodicReminderScheduler.configure(getContext(),n,Boolean.TRUE.equals(call.getBoolean("restart",false)));
          JSObject result=new JSObject();result.put("ok",ok);result.put("minutes",PeriodicReminderScheduler.minutes(getContext()));result.put("configured",PeriodicReminderScheduler.configured(getContext()));result.put("exact",n==0?AlarmAccess.allowed(getContext()):PeriodicReminderScheduler.exact(getContext()));result.put("notifications",PeriodicReminderScheduler.permitted(getContext()));result.put("scheduledAt",PeriodicReminderScheduler.next(getContext()));call.resolve(result);
        }catch(Exception e){call.reject("periodic configuration failed",e);}
      });
    }
    @PluginMethod public void configure(PluginCall call){
      try{
        JSArray minutes=call.getArray("minutes"),times=call.getArray("times");
        if(minutes==null||times==null||minutes.length()!=5||times.length()!=5){call.reject("invalid prayer configuration");return;}
        int[] selected=new int[5],today=new int[5];
        for(int i=0;i<5;i++){selected[i]=minutes.getInt(i);today[i]=times.getInt(i);if(!PrayerExtras.allowedMinutes(selected[i])||today[i]<0||today[i]>=1440){call.reject("invalid prayer time or interval");return;}}
        Context c=getContext(); android.content.SharedPreferences.Editor edit=PrayerExtras.prefs(c).edit();
        edit.putString("language",call.getString("language","ar")).putBoolean("master",Boolean.TRUE.equals(call.getBoolean("master",false))).putBoolean("silent","silent".equals(call.getString("sound")));
        for(int i=0;i<5;i++)edit.putInt("minutes_"+i,selected[i]);edit.apply();
        if(Boolean.TRUE.equals(call.getBoolean("verified",false))){
          Double lat=call.getDouble("latitude"),lon=call.getDouble("longitude");
          if(lat!=null&&lon!=null)PrayerExtras.saveVerified(c,lat,lon,call.getInt("method",4),call.getString("date",""),today);
        }
        boolean ok=PrayerExtras.rearm(c);
        JSObject result=new JSObject(); result.put("scheduled",ok);result.put("message",ok?"تم حفظ الإعدادات":"تحقق من الموقع وصلاحية التنبيهات الدقيقة");call.resolve(result);
      }catch(Exception e){call.reject("cannot configure prayer extras",e);}
    }
}
