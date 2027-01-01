package com.deeni.app;

import android.content.Context;

/** Separate device-local preference; does not touch the reminder schedule or prayer sounds. */
final class PeriodicVolumeSettings {
    private static final String KEY="periodic_volume_mode_v20";
    static String read(Context c){
        String mode=PrayerExtras.prefs(c).getString(KEY,PeriodicVolumePolicy.NOTIFICATION);
        return PeriodicVolumePolicy.valid(mode)?mode:PeriodicVolumePolicy.NOTIFICATION;
    }
    static boolean save(Context c,String mode){
        return PeriodicVolumePolicy.valid(mode)&&PrayerExtras.prefs(c).edit().putString(KEY,mode).commit();
    }
}
