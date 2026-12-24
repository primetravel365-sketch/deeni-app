package com.deeni.app;

import android.content.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="PrayerExtras")
public class PrayerExtrasPlugin extends Plugin {
    static volatile boolean webAudioActive=false;
    @PluginMethod public void setWebAudioActive(PluginCall call){webAudioActive=Boolean.TRUE.equals(call.getBoolean("active",false));call.resolve();}
    @PluginMethod public void configure(PluginCall call){
      try{
        JSArray minutes=call.getArray("minutes"),times=call.getArray("times");
        if(minutes==null||times==null||minutes.length()!=5||times.length()!=5){call.reject("invalid prayer configuration");return;}
        int[] selected=new int[5],today=new int[5];
        for(int i=0;i<5;i++){selected[i]=minutes.getInt(i);today[i]=times.getInt(i);if(!PrayerExtras.allowedMinutes(selected[i])||today[i]<0||today[i]>=1440){call.reject("invalid prayer time or interval");return;}}
        Context c=getContext(); android.content.SharedPreferences.Editor edit=PrayerExtras.prefs(c).edit();
        edit.putString("language",call.getString("language","ar")).putBoolean("quickStop",Boolean.TRUE.equals(call.getBoolean("quickStop",true))).putBoolean("master",Boolean.TRUE.equals(call.getBoolean("master",false))).putBoolean("silent","silent".equals(call.getString("sound")));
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
