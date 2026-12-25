package com.deeni.app;

import android.content.*;
import android.appwidget.AppWidgetManager;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="PrayerExtras")
public class PrayerExtrasPlugin extends Plugin {
    static volatile boolean webAudioActive=false;
    @PluginMethod public void setWebAudioActive(PluginCall call){webAudioActive=Boolean.TRUE.equals(call.getBoolean("active",false));call.resolve();}
    private JSObject externalStatus(){
      JSObject result=new JSObject();
      boolean consent=PrayerExtras.prefs(getContext()).getBoolean(OptionalVolumeStopService.CONSENT,false);
      boolean connected=OptionalVolumeStopService.connected();
      boolean quick=PrayerExtras.quick(getContext());
      result.put("consented",consent);result.put("connected",connected);result.put("quickStop",quick);
      result.put("available",consent&&connected&&quick);
      return result;
    }
    @PluginMethod public void externalStopStatus(PluginCall call){call.resolve(externalStatus());}
    @PluginMethod public void setQuickStop(PluginCall call){
      getActivity().runOnUiThread(()->{
        boolean enabled=Boolean.TRUE.equals(call.getBoolean("enabled",false));
        if(!PrayerExtras.prefs(getContext()).edit().putBoolean("quickStop",enabled).commit()){call.reject("quick stop storage failed");return;}
        call.resolve(externalStatus());
      });
    }
    @PluginMethod public void enableExternalStop(PluginCall call){
      if(!Boolean.TRUE.equals(call.getBoolean("consent",false))){call.reject("explicit consent required");return;}
      getActivity().runOnUiThread(()->{
        try{
          PrayerExtras.prefs(getContext()).edit().putBoolean(OptionalVolumeStopService.CONSENT,true).apply();
          getActivity().startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
          call.resolve(externalStatus());
        }catch(Exception e){
          PrayerExtras.prefs(getContext()).edit().putBoolean(OptionalVolumeStopService.CONSENT,false).apply();
          call.reject("accessibility settings unavailable",e);
        }
      });
    }
    @PluginMethod public void disableExternalStop(PluginCall call){
      PrayerExtras.prefs(getContext()).edit().putBoolean(OptionalVolumeStopService.CONSENT,false).apply();
      getActivity().runOnUiThread(()->{OptionalVolumeStopService.disableByUser();call.resolve(externalStatus());});
    }
    @PluginMethod public void setLanguage(PluginCall call){
      String language=call.getString("language","ar");if(!language.matches("ar|en|ur|fa|ku|ru|id|ms|hi|tr|ps|prs"))language="ar";
      PrayerExtras.prefs(getContext()).edit().putString("language",language).apply();
      PrayerWidgetProvider.refresh(getContext());call.resolve();
    }
    @PluginMethod public void pinWidget(PluginCall call){
      try{
        Context c=getContext();AppWidgetManager manager=AppWidgetManager.getInstance(c);
        ComponentName component=new ComponentName(c,PrayerWidgetProvider.class);
        JSObject result=new JSObject();
        boolean added=manager.getAppWidgetIds(component).length>0;
        if(added){PrayerWidgetProvider.refresh(c);result.put("alreadyAdded",true);result.put("requested",false);}
        else {boolean requested=Build.VERSION.SDK_INT>=26&&manager.isRequestPinAppWidgetSupported()&&manager.requestPinAppWidget(component,null,null);result.put("alreadyAdded",false);result.put("requested",requested);}
        call.resolve(result);
      }catch(Exception e){call.reject("widget pin unavailable",e);}
    }
    @PluginMethod public void setPeriodic(PluginCall call){
      Integer n=call.getInt("minutes",0);if(n==null||!PeriodicReminderScheduler.allowed(n)){call.reject("invalid interval");return;}
      getActivity().runOnUiThread(()->{
        try{
          boolean ok=PeriodicReminderScheduler.configure(getContext(),n);
          JSObject result=new JSObject();result.put("ok",ok);result.put("minutes",PeriodicReminderScheduler.minutes(getContext()));call.resolve(result);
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
