package com.deeni.app;

/** Pure occurrence rules shared by AlarmManager and the in-app foreground watchdog. */
final class PeriodicDeliveryPolicy {
    static boolean current(int minutes, long expectedGeneration, long receivedGeneration, long when, long storedWhen){
        return minutes>0&&receivedGeneration==expectedGeneration&&when>0&&storedWhen==when;
    }
    static long following(long when,long now,int minutes){
        long step=minutes*60000L, next=when+step;
        return next<=now?now+step:next;
    }
}
