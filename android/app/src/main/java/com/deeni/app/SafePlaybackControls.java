package com.deeni.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

/** One controller per alarm occurrence; no receiver remains registered while idle. */
final class SafePlaybackControls implements AutoCloseable {
    private final Context context;
    private final ScreenStopGate.Kind kind;
    private final String title;
    private final Runnable stop;
    private final PowerManager power;
    private final ScreenStopGate gate;
    private boolean registered,closed;
    private final Handler screenHandler=new Handler(Looper.getMainLooper());
    // Fallback for OEMs which defer or drop a runtime screen broadcast. Active playback only.
    private final Runnable screenPoll=new Runnable(){
        @Override public void run(){
            if(closed||power==null)return;
            boolean interactive=power.isInteractive();
            if(gate.update(interactive,interactive,SafeAudioPreferences.included(context,kind),
                    SafeAudioPreferences.screenMode(context)))stopCurrent();
            if(!closed)screenHandler.postDelayed(this,200L);
        }
    };
    private MediaSession media;
    private final BroadcastReceiver receiver = new BroadcastReceiver(){
        @Override public void onReceive(Context c,Intent intent){
            if(closed||power==null||intent==null)return;
            String action=intent.getAction();
            if(!Intent.ACTION_SCREEN_ON.equals(action)&&!Intent.ACTION_SCREEN_OFF.equals(action))return;
            boolean on=Intent.ACTION_SCREEN_ON.equals(action);
            if(gate.update(on,power.isInteractive(),SafeAudioPreferences.included(context,kind),
                    SafeAudioPreferences.screenMode(context)))stopCurrent();
        }
    };
    SafePlaybackControls(Context context,ScreenStopGate.Kind kind,String title,Runnable stop){
        this.context=context;this.kind=kind;this.title=title;this.stop=stop;
        power=(PowerManager) context.getSystemService(Context.POWER_SERVICE);
        gate=new ScreenStopGate(power!=null&&power.isInteractive());
    }
    void start(){
        if(closed)return;
        // Runtime-only Android system broadcasts; no extra permission, no key event capture.
        if(!registered&&power!=null){
            IntentFilter filter=new IntentFilter();
            filter.addAction(Intent.ACTION_SCREEN_OFF);filter.addAction(Intent.ACTION_SCREEN_ON);
            try{
                if(Build.VERSION.SDK_INT>=33)context.registerReceiver(receiver,filter,Context.RECEIVER_NOT_EXPORTED);
                else context.registerReceiver(receiver,filter);
                registered=true;
            }catch(Exception ignored){/* The ordinary notification remains usable. */}
        }
        screenHandler.removeCallbacks(screenPoll);
        if(power!=null)screenHandler.postDelayed(screenPoll,200L);
        if(media==null&&SafeAudioPreferences.media(context,kind)){
            try{
                media=new MediaSession(context,"IslamiyatPrayer");
                media.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS|MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
                media.setCallback(new MediaSession.Callback(){
                    @Override public void onPause(){stopFromMedia();}
                    @Override public void onStop(){stopFromMedia();}
                },new Handler(Looper.getMainLooper()));
                media.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,title)
                        .putString(MediaMetadata.METADATA_KEY_ARTIST,"إسلاميات").build());
                media.setPlaybackState(new PlaybackState.Builder()
                        .setActions(PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_STOP|PlaybackState.ACTION_PLAY_PAUSE)
                        .setState(PlaybackState.STATE_PLAYING,PlaybackState.PLAYBACK_POSITION_UNKNOWN,1f).build());
                media.setActive(true);
            }catch(Exception e){releaseMedia();}
        }
    }
    void refreshPreferences(){
        if(closed)return;
        if(!SafeAudioPreferences.media(context,kind))releaseMedia();
        else start();
    }
    private void stopFromMedia(){
        if(SafeAudioPreferences.media(context,kind))stopCurrent();
    }
    private void stopCurrent(){if(!closed)stop.run();}
    boolean hasMedia(){return !closed&&media!=null;}
    Notification.MediaStyle style(){
        if(!hasMedia())return null;
        return new Notification.MediaStyle().setMediaSession(media.getSessionToken()).setShowActionsInCompactView(0);
    }
    boolean stopOnFocusLoss(){return !closed&&SafeAudioPreferences.focus(context,kind);}
    boolean focusChanged(int change){
        if(change<0&&stopOnFocusLoss()){stopCurrent();return true;}
        return false;
    }
    private void releaseMedia(){
        MediaSession old=media;media=null;
        if(old!=null){
            try{old.setPlaybackState(new PlaybackState.Builder().setState(PlaybackState.STATE_STOPPED,0,0).build());}catch(Exception ignored){}
            try{old.setActive(false);old.release();}catch(Exception ignored){}
        }
    }
    @Override public void close(){
        if(closed)return;
        closed=true;screenHandler.removeCallbacks(screenPoll);gate.close();
        if(registered){registered=false;try{context.unregisterReceiver(receiver);}catch(Exception ignored){}}
        releaseMedia();
    }
}
