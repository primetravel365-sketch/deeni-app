package com.deeni.app;
import android.content.*;
public class PrayerExtrasReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){
  if(i==null)return;
  if(PrayerExtras.REMIND.equals(i.getAction()))PrayerExtras.deliver(c,i.getIntExtra("i",-1),i.getLongExtra("trigger",0));
  else if(PrayerExtras.STOP.equals(i.getAction()))PrayerExtras.stopNotification(c,i.getIntExtra("i",-1));
 }
}
