package com.deeni.app;

import android.accessibilityservice.AccessibilityService;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

/** User-opt-in: no screen content, gestures, event reading, logging or networking. */
public final class OptionalVolumeStopService extends AccessibilityService {
    static final String CONSENT="external_key_stop_consent";
    private final VolumeStopGate gate=new VolumeStopGate();
    private static volatile OptionalVolumeStopService connected;
    @Override protected void onServiceConnected(){connected=this;}
    @Override public void onAccessibilityEvent(AccessibilityEvent ignored){}
    @Override public void onInterrupt(){}
    @Override public void onDestroy(){gate.clear();if(connected==this)connected=null;super.onDestroy();}
    static boolean connected(){return connected!=null;}
    static void disableByUser(){OptionalVolumeStopService service=connected;if(service!=null)service.disableSelf();}
    @Override protected boolean onKeyEvent(KeyEvent event){
        if(event==null)return false;
        boolean enabled=PrayerExtras.quick(this)&&PrayerExtras.prefs(this).getBoolean(CONSENT,false);
        int decision=gate.decide(event.getKeyCode(),event.getAction(),event.getRepeatCount(),enabled,MainActivity.ownAudioPlaying());
        if(decision==VolumeStopGate.STOP_AND_CONSUME)MainActivity.stopOwnAudio(this);
        return decision!=VolumeStopGate.PASS;
    }
}
