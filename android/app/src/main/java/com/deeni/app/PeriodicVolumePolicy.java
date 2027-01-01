package com.deeni.app;

/** Pure policy. Hardware keys are not intercepted by the background service. */
final class PeriodicVolumePolicy {
    static final String NOTIFICATION="notification", MEDIA="media", STOP="stop_on_change";
    static boolean valid(String mode){return NOTIFICATION.equals(mode)||MEDIA.equals(mode)||STOP.equals(mode);}
    static boolean usesMedia(String mode){return MEDIA.equals(mode)||STOP.equals(mode);}
    static boolean shouldStop(String mode,int previous,int current){
        return STOP.equals(mode)&&previous>=0&&current>=0&&previous!=current;
    }
}
