package com.deeni.app;
import android.content.*;
public class PeriodicReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i){
        if(i!=null&&PeriodicReminderScheduler.ACTION.equals(i.getAction()))
            PeriodicReminderScheduler.deliver(c,i.getLongExtra("when",0),i.getLongExtra("generation",-1));
    }
}
