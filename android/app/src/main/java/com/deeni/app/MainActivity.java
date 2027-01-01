package com.deeni.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.content.Context;
import java.lang.ref.WeakReference;
import android.view.KeyEvent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static WeakReference<MainActivity> current=new WeakReference<>(null);
    private final VolumeStopGate gate=new VolumeStopGate();
    private final Handler periodicCheckHandler=new Handler(Looper.getMainLooper());
    private boolean periodicForeground;
    private final Runnable periodicCheck=new Runnable(){
        @Override public void run(){
            if(!periodicForeground)return;
            try{PeriodicReminderScheduler.checkForegroundDue(MainActivity.this);}catch(Exception e){android.util.Log.w("IslamiyatPeriodic","Foreground check",e);}
            if(periodicForeground)periodicCheckHandler.postDelayed(this,5000L);
        }
    };
    static boolean canStopOwnWebAudio(){
        MainActivity activity=current.get();
        return PrayerExtrasPlugin.webAudioActive&&activity!=null&&!activity.isDestroyed()
                &&activity.getBridge()!=null&&activity.getBridge().getWebView()!=null;
    }
    static boolean ownAudioPlaying(){
        return AzanPlaybackService.isPrayerPlaying()||PeriodicReminderService.isPlaying()||canStopOwnWebAudio();
    }
    static void stopOwnAudio(Context context){
        if(AzanPlaybackService.isPrayerPlaying())AzanPlaybackService.stopAll(context);
        if(PeriodicReminderService.isPlaying())PeriodicReminderService.stopPlayback(context);
        if(canStopOwnWebAudio()){
            MainActivity activity=current.get();
            if(activity!=null)activity.runOnUiThread(()->{
                if(!canStopOwnWebAudio()||current.get()!=activity)return;
                PrayerExtrasPlugin.webAudioActive=false;
                activity.getBridge().getWebView().evaluateJavascript("window.IslApproved?.stopWebSound()",null);
            });
        }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event){
        // A separate media-volume choice governs periodic reminders instead of the old in-app global stop.
        boolean onlyMediaReminder=PeriodicReminderService.isMediaVolumeReminderPlaying()&&
                !AzanPlaybackService.isPrayerPlaying()&&!canStopOwnWebAudio();
        int decision=gate.decide(event.getKeyCode(),event.getAction(),event.getRepeatCount(),onlyMediaReminder?PeriodicReminderService.isStopOnVolumeReminderPlaying():PrayerExtras.quick(this),ownAudioPlaying());
        if(decision==VolumeStopGate.STOP_AND_CONSUME)stopOwnAudio(this);
        return decision!=VolumeStopGate.PASS||super.dispatchKeyEvent(event);
    }
    @Override public void onResume(){
        super.onResume();
        AlarmAccess.reconcile(this,false);
        periodicForeground=true;periodicCheckHandler.removeCallbacks(periodicCheck);periodicCheck.run();
    }
    @Override public void onPause(){
        periodicForeground=false;periodicCheckHandler.removeCallbacks(periodicCheck);super.onPause();
    }
    @Override public void onDestroy(){
        periodicForeground=false;periodicCheckHandler.removeCallbacks(periodicCheck);
        gate.clear();
        if(current.get()==this){current.clear();PrayerExtrasPlugin.webAudioActive=false;}
        super.onDestroy();
    }
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // تسجيل إضافة (دفعة ٣٠): استثناء التطبيق من توفير البطارية — عشان يقدر يبعت تنبيهات الأذان
        // حتى لو النظام حاول يقفله في الخلفية (مشكلة شائعة جدًا في أجهزة شاومي/أوبو/هواوي)
        registerPlugin(BatteryOptimPlugin.class);
        // تسجيل إضافة (دفعة ٣٥): توليد رابط content:// آمن لملف صوت مؤذن حقيقي متنزّل على الجهاز،
        // عشان يُستخدم كصوت أذان فعلي في قنوات الإشعارات بدل الإعلان القصير الثابت
        registerPlugin(AzanSoundPlugin.class);
        registerPlugin(CalendarExportPlugin.class);
        registerPlugin(PreciseAddressPlugin.class);
        registerPlugin(PrayerExtrasPlugin.class);
        super.onCreate(savedInstanceState);
        current=new WeakReference<>(this);
        PeriodicReminderScheduler.migrate(this);
    }
}
