package com.deeni.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;

/** All choices are device-local, scoped to the current playback, and never change alarms. */
final class SafeAudioPreferences {
    static SharedPreferences prefs(Context c){return PrayerExtras.prefs(c);}
    static void clearRetiredConsent(Context c){prefs(c).edit().remove("external_key_stop_consent").apply();}
    static String screenMode(Context c){
        String value=prefs(c).getString("safe_screen_mode_v71",ScreenStopGate.OFF);
        return ScreenStopGate.validMode(value)?value:ScreenStopGate.OFF;
    }
    static boolean included(Context c,ScreenStopGate.Kind kind){
        switch(kind){
            case ADHAN:return prefs(c).getBoolean("safe_adhan_v71",true);
            case IQAMA:return prefs(c).getBoolean("safe_iqama_v71",true);
            default:return prefs(c).getBoolean("safe_reminder_v71",false);
        }
    }
    static boolean media(Context c,ScreenStopGate.Kind kind){
        return prefs(c).getBoolean("safe_media_v71",true)&&included(c,kind);
    }
    static boolean focus(Context c,ScreenStopGate.Kind kind){
        return prefs(c).getBoolean("safe_focus_v71",false)&&included(c,kind);
    }
    static JSObject status(Context c){
        JSObject result=new JSObject();
        result.put("screenMode",screenMode(c));
        result.put("mediaControls",prefs(c).getBoolean("safe_media_v71",true));
        result.put("focusStop",prefs(c).getBoolean("safe_focus_v71",false));
        result.put("adhan",included(c,ScreenStopGate.Kind.ADHAN));
        result.put("iqama",included(c,ScreenStopGate.Kind.IQAMA));
        result.put("reminders",included(c,ScreenStopGate.Kind.REMINDER));
        return result;
    }
    static boolean save(Context c,String mode,boolean media,boolean focus,boolean adhan,boolean iqama,boolean reminders){
        if(!ScreenStopGate.validMode(mode))return false;
        return prefs(c).edit().putString("safe_screen_mode_v71",mode)
                .putBoolean("safe_media_v71",media).putBoolean("safe_focus_v71",focus)
                .putBoolean("safe_adhan_v71",adhan).putBoolean("safe_iqama_v71",iqama)
                .putBoolean("safe_reminder_v71",reminders).remove("external_key_stop_consent").commit();
    }
}
