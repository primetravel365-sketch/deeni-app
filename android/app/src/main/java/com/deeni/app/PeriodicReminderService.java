package com.deeni.app;

import android.app.*;
import android.content.*;
import android.media.*;
import android.os.*;
import androidx.core.app.NotificationCompat;

/** Cancellable spoken reminder. Adhan/iqama must always win, even if reminder has started. */
public class PeriodicReminderService extends Service {
    private static final String CHANNEL="periodic_playback_v6",STOP="com.deeni.app.PERIODIC_STOP_V6";
    private static final int NOTIFICATION=9861;
    private static final String PRE="com.deeni.app.PRE_TONE_V6";
    private int prePrayer=-1;
    static void startPreTone(Context c,int prayer){
        if(PeriodicReminderScheduler.prayerHasPriority(c))return;
        try{androidx.core.content.ContextCompat.startForegroundService(c,new Intent(c,PeriodicReminderService.class).setAction(PRE).putExtra("prayer",prayer));}catch(Exception ignored){}
    }
    static void stopPeriodicOnly(){PeriodicReminderService service=running;if(service!=null&&service.prePrayer<0)service.finish();}
    static void stopPreTone(Context c,int prayer){
        PeriodicReminderService service=running;
        if(service!=null&&service.prePrayer==prayer)service.finish();
    }
    private static volatile PeriodicReminderService running;
    private MediaPlayer player;
    private SafePlaybackControls safeControls;
    private long activeToken;
    private AudioManager audio;
    private String volumeMode=PeriodicVolumePolicy.NOTIFICATION;
    private int previousVolume=-1;
    // Only sample the public media-stream volume during a spoken periodic reminder.
    // This observes changes, not hardware events, and never changes system volume.
    private final Runnable volumePoll=new Runnable(){
        @Override public void run(){
            if(running!=PeriodicReminderService.this||prePrayer>=0||player==null||audio==null||
                !PeriodicVolumePolicy.STOP.equals(volumeMode))return;
            if(!PeriodicVolumePolicy.STOP.equals(PeriodicVolumeSettings.read(PeriodicReminderService.this)))return;
            try{
                int current=audio.getStreamVolume(AudioManager.STREAM_MUSIC);
                if(PeriodicVolumePolicy.shouldStop(volumeMode,previousVolume,current)){finish();return;}
                previousVolume=current;
            }catch(Exception ignored){return;}
            handler.postDelayed(this,120L);
        }
    };
    private AudioFocusRequest focus;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final AudioManager.OnAudioFocusChangeListener focusListener=change->{if(change<0)finish();};
    static final int[] SOUNDS={R.raw.periodic_reminder_sound,R.raw.periodic_salawat,R.raw.periodic_istighfar,R.raw.periodic_tasbih,R.raw.periodic_lailaha};
    @Override public IBinder onBind(Intent i){return null;}
    static boolean isPlaying(){return running!=null&&running.player!=null;}
    static boolean isMediaVolumeReminderPlaying(){
        PeriodicReminderService service=running;
        return service!=null&&service.player!=null&&service.prePrayer<0&&PeriodicVolumePolicy.usesMedia(service.volumeMode);
    }
    static boolean isStopOnVolumeReminderPlaying(){
        PeriodicReminderService service=running;
        return service!=null&&service.player!=null&&service.prePrayer<0&&PeriodicVolumePolicy.STOP.equals(service.volumeMode);
    }
    static void stopPlayback(Context c){
        PeriodicReminderService service=running;
        if(service!=null)service.finish();
        else {try{c.stopService(new Intent(c,PeriodicReminderService.class));}catch(Exception ignored){}}
    }
    @Override public int onStartCommand(Intent i,int flags,int id){
        if(i==null){finish();return START_NOT_STICKY;}
        if(STOP.equals(i.getAction())){
            if(running!=this||i.getLongExtra("token",-1L)==activeToken)finish();
            return START_NOT_STICKY;
        }
        boolean pre=PRE.equals(i.getAction());
        long generation=i.getLongExtra("generation",-1);
        if(!pre&&!PeriodicReminderScheduler.ACTION.equals(i.getAction())){finish();return START_NOT_STICKY;}
        if(!pre&&running==this&&prePrayer>=0&&player!=null)return START_NOT_STICKY;
        release();
        prePrayer=pre?i.getIntExtra("prayer",-1):-1;
        activeToken=SystemClock.elapsedRealtimeNanos();
        // Post immediately to satisfy the foreground-service start contract, even if prayer won the race.
        try{startForeground(NOTIFICATION,notification());}catch(Exception e){finish();if(!pre)PeriodicReminderNotice.show(this,generation);return START_NOT_STICKY;}
        if((!pre&&!PeriodicReminderScheduler.canPlay(this,generation))||PeriodicReminderScheduler.prayerHasPriority(this)||!PeriodicReminderScheduler.permitted(this)){finish();return START_NOT_STICKY;}
        running=this;
        try{
            volumeMode=pre?PeriodicVolumePolicy.NOTIFICATION:PeriodicVolumeSettings.read(this);
            boolean mediaVolume=PeriodicVolumePolicy.usesMedia(volumeMode);
            AudioAttributes attr=new AudioAttributes.Builder().setUsage(mediaVolume?AudioAttributes.USAGE_MEDIA:AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            audio=(AudioManager)getSystemService(AUDIO_SERVICE);
            if(audio==null||audio.getRingerMode()!=AudioManager.RINGER_MODE_NORMAL){if(!pre)PeriodicReminderScheduler.outcome(this,"ringer_silent");finish();return START_NOT_STICKY;}
            // Media usage must not bypass a user's existing Do Not Disturb choice.
            if(mediaVolume){
                NotificationManager notifications=getSystemService(NotificationManager.class);
                if(notifications!=null&&notifications.getCurrentInterruptionFilter()!=NotificationManager.INTERRUPTION_FILTER_ALL){
                    PeriodicReminderScheduler.outcome(this,"ringer_silent");finish();return START_NOT_STICKY;
                }
            }
            int granted;
            if(Build.VERSION.SDK_INT>=26){
                focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attr).setOnAudioFocusChangeListener(focusListener).build();
                granted=audio.requestAudioFocus(focus);
            }else granted=audio.requestAudioFocus(focusListener,mediaVolume?AudioManager.STREAM_MUSIC:AudioManager.STREAM_NOTIFICATION,AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            if(granted!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED||PeriodicReminderScheduler.prayerHasPriority(this)){
                finish();if(!pre&&!PeriodicReminderScheduler.prayerHasPriority(this))PeriodicReminderNotice.show(this,generation);return START_NOT_STICKY;
            }
            int index=PrayerExtras.prefs(this).getInt("periodic_index",0)%SOUNDS.length;
            if(index<0)index=0;
            if(pre){
                player=new MediaPlayer();
                player.setAudioAttributes(attr);
                player.setDataSource(this,RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
                player.prepare();
            }else player=MediaPlayer.create(this,SOUNDS[index],attr,AudioManager.AUDIO_SESSION_ID_GENERATE);
            if(player==null){finish();if(!pre)PeriodicReminderNotice.show(this,generation);return START_NOT_STICKY;}
            player.setOnCompletionListener(p->finish());
            player.setOnErrorListener((p,w,e)->{finish();return true;});
            if(PeriodicReminderScheduler.prayerHasPriority(this)||(!pre&&!PeriodicReminderScheduler.canPlay(this,generation))){finish();return START_NOT_STICKY;}
            safeControls=new SafePlaybackControls(this,ScreenStopGate.Kind.REMINDER,notificationTitle(),this::finish);
            if(PeriodicVolumePolicy.STOP.equals(volumeMode))previousVolume=audio.getStreamVolume(AudioManager.STREAM_MUSIC);
            safeControls.start();
            player.start();
            if(PeriodicVolumePolicy.STOP.equals(volumeMode))handler.postDelayed(volumePoll,120L);
            if(!pre)PeriodicReminderScheduler.outcome(this,"playing");
            updateNotification();
            if(!pre)PrayerExtras.prefs(this).edit().putInt("periodic_index",(index+1)%SOUNDS.length).apply();
            handler.postDelayed(this::finish,30000L);
        }catch(Exception e){android.util.Log.w("IslamiyatPeriodic","Media playback failed",e);boolean started=player!=null&&isPlayerPlaying();finish();if(!pre&&!started)PeriodicReminderNotice.show(this,generation);}
        return START_NOT_STICKY;
    }
    private boolean isPlayerPlaying(){try{return player!=null&&player.isPlaying();}catch(Exception ignored){return false;}}
    private String notificationTitle(){return prePrayer>=0?PrayerLocale.texts(this)[0]:PrayerLocale.playback(this)[5];}
    private void updateNotification(){
        try{NotificationManager manager=getSystemService(NotificationManager.class);if(manager!=null)manager.notify(NOTIFICATION,notification());}catch(Exception ignored){}
    }
    static void refreshSafeControls(){
        PeriodicReminderService service=running;if(service==null||service.safeControls==null)return;
        service.safeControls.refreshPreferences();service.updateNotification();
    }
    private Notification notification(){
        NotificationManager nm=getSystemService(NotificationManager.class);
        String[] locale=PrayerLocale.playback(this);
        if(Build.VERSION.SDK_INT>=26&&nm!=null){
            NotificationChannel ch=new NotificationChannel(CHANNEL,locale[5],NotificationManager.IMPORTANCE_LOW);
            ch.setSound(null,null);ch.enableVibration(false);nm.createNotificationChannel(ch);
        }
        Intent stopIntent=new Intent(this,PeriodicReminderService.class).setAction(STOP)
                .setData(android.net.Uri.parse("deeni://stop-reminder/"+activeToken)).putExtra("token",activeToken);
        PendingIntent stop=PendingIntent.getService(this,9862,stopIntent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        if(safeControls!=null&&safeControls.hasMedia()){
            Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
            return builder.setSmallIcon(getApplicationInfo().icon).setContentTitle(notificationTitle())
                .setContentText(locale[6]).setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true)
                .setOnlyAlertOnce(true).setContentIntent(stop).setPriority(Notification.PRIORITY_LOW)
                .addAction(android.R.drawable.ic_media_pause,locale[3],stop)
                .setStyle(safeControls.style()).build();
        }
        return new NotificationCompat.Builder(this,CHANNEL).setSmallIcon(getApplicationInfo().icon).setContentTitle(prePrayer>=0?PrayerLocale.texts(this)[0]:locale[5])
                .setContentText(locale[6]).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setSilent(true)
                .setContentIntent(stop).addAction(0,locale[3],stop).build();
    }
    private void release(){
        SafePlaybackControls old=safeControls;safeControls=null;if(old!=null)old.close();
        handler.removeCallbacksAndMessages(null);
        if(player!=null){try{player.stop();}catch(Exception ignored){}try{player.release();}catch(Exception ignored){}player=null;}
        if(audio!=null){try{if(Build.VERSION.SDK_INT>=26&&focus!=null)audio.abandonAudioFocusRequest(focus);else audio.abandonAudioFocus(focusListener);}catch(Exception ignored){}}
        focus=null;audio=null;previousVolume=-1;volumeMode=PeriodicVolumePolicy.NOTIFICATION;
    }
    private void finish(){
        release();if(running==this)running=null;
        try{stopForeground(true);}catch(Exception ignored){}stopSelf();
    }
    @Override public void onDestroy(){release();if(running==this)running=null;super.onDestroy();}
}
