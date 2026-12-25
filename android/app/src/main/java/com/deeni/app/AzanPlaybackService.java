package com.deeni.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.audiofx.LoudnessEnhancer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;
import androidx.core.app.NotificationCompat;

/**
 * دفعة ٦٣: خدمة أمامية (Foreground Service) بتشغّل صوت الأذان الكامل فعليًا بنفسها عبر MediaPlayer،
 * بدل الاعتماد على "صوت قناة إشعار" (NotificationChannel.sound) زي ما كان الحال قبل كده.
 *
 * السبب الجذري الحقيقي للمشكلة ("الله أكبر الله أكبر" ثم توقف مفاجئ في كل الصلوات): أندرويد بيوقف صوت
 * قناة الإشعار تلقائيًا بعد ثواني قليلة جدًا (٤-٦ ثواني تقريبًا، مرتبط بمدة ظهور نافذة الإشعار المنبثقة
 * heads-up ثم اختفائها) — لأن قنوات الإشعارات (NotificationChannel) مصمَّمة أصلًا لنغمات تنبيه قصيرة،
 * مش لتسجيل أذان كامل ممكن ياخد دقيقة أو أكتر. هذا خطأ معماري حقيقي في الطريقة اللي كان بيتشغّل بيها
 * الأذان الكامل من البداية (موثّق بصراحة في تعليق AzanSoundPlugin.java القديم كتعديل غير مُختبَر على جهاز
 * حقيقي وقت إضافته). الحل الصحيح المتّبع في تطبيقات الأذان الاحترافية: تشغيل الصوت بمشغّل مستقل
 * (MediaPlayer) جوه خدمة تفضل شغالة لحد ما الأذان يخلص طبيعيًا، بعيدًا تمامًا عن دورة حياة أي إشعار.
 */
public class AzanPlaybackService extends Service {

    private static final String CHANNEL_ID = "azan_playback_fg_v1";
    private static final int NOTIF_ID = 7801;
    private static final long MAX_DURATION_MS = 6 * 60 * 1000; // حد أقصى أمان (٦ دقايق) لو فشل onCompletion لأي سبب
    private static final String ACTION_STOP = "com.deeni.app.action.STOP_AZAN";
    private static final String ACTION_STOP_PRAYER = "com.deeni.app.action.STOP_PRAYER_AUDIO";
    static final String EXTRA_STOP_KEY = "stopPrayerKey";
    static final String ACTION_STOP_OCCURRENCE = "com.deeni.app.action.STOP_PRAYER_OCCURRENCE";
    static final String EXTRA_STOP_OCCURRENCE = "stopOccurrenceMillis";
    // The service and UI/receiver callbacks run in the same process. All access
    // to this instance is on the main looper; stopping never starts a new service.
    private static AzanPlaybackService runningService;

    private MediaPlayer mediaPlayer;
    private AudioManager audioManager;
    private AudioFocusRequest prayerFocus;
    private AudioManager.OnAudioFocusChangeListener focusListener;
    private SafePlaybackControls safeControls;
    private String activePrayerName;
    private LoudnessEnhancer loudnessEnhancer;
    private PowerManager.WakeLock wakeLock;
    private Handler failSafeHandler;
    private Runnable failSafeRunnable;
    private boolean fajrFollowupStarted;
    private boolean adhanStarted;
    private Uri fallbackAdhan;
    private Intent queuedIqama;
    private String activePrayerKey;
    private long scheduledAtMillis;

    @Override
    public void onCreate() {
        super.onCreate();
        runningService = this;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopSelfSafely();
            return START_NOT_STICKY;
        }
        if (intent != null && ACTION_STOP_PRAYER.equals(intent.getAction())) {
            String requestedKey = intent.getStringExtra(EXTRA_STOP_KEY);
            if (requestedKey == null || requestedKey.isEmpty()) {
                stopSelfSafely();
            } else {
                boolean cancelledQueuedPrayer = queuedIqama != null
                        && requestedKey.equals(queuedIqama.getStringExtra("key"));
                if (cancelledQueuedPrayer) {
                    queuedIqama = null;
                }
                if (requestedKey.equals(activePrayerKey)) {
                    stopSelfSafely();
                }
                // Do not stop an idle service when a different prayer is queued.
                // The queued alarm may belong to another prayer and must remain intact.
            }
            return START_NOT_STICKY;
        }

        String incomingKey = intent == null ? null : intent.getStringExtra("key");
        if (failSafeHandler != null && AzanScheduler.announcementLeadMillis(activePrayerKey) > 0
                && incomingKey != null && incomingKey.startsWith("iqama_")) {
            // A short iqama interval must not interrupt the adhan or its closing dua.
            queuedIqama = new Intent(intent);
            return START_NOT_STICKY;
        }

        queuedIqama = null;
        beginPlayback(intent);
        return START_NOT_STICKY;
    }

    private void beginPlayback(Intent intent) {
        releasePlaybackResources();

        fajrFollowupStarted = false;
        adhanStarted = false;
        activePrayerKey = intent != null ? intent.getStringExtra("key") : null;
        PeriodicReminderService.stopPlayback(this);
        scheduledAtMillis = intent == null ? 0L : intent.getLongExtra("prayerAtMillis",
                intent.getLongExtra("scheduledAtMillis", 0L));
        String prayerName = intent != null ? intent.getStringExtra("name") : null;
        activePrayerName = prayerName;
        String soundType = intent != null ? intent.getStringExtra("soundType") : null;
        String source = intent != null ? intent.getStringExtra("source") : null;

        // Controls belong to this occurrence only. They never cancel scheduled alarms.
        ScreenStopGate.Kind kind=PrayerPlaybackStop.isIqama(activePrayerKey)?ScreenStopGate.Kind.IQAMA:ScreenStopGate.Kind.ADHAN;
        safeControls=new SafePlaybackControls(this,kind,notificationTitle(prayerName),this::stopSelfSafely);
        safeControls.start();
        ensureChannel();
        try {
            startForeground(NOTIF_ID, buildNotification(prayerName));
        } catch (Exception ignore) {}

        fallbackAdhan = AzanScheduler.announcementLeadMillis(activePrayerKey) > 0
                ? resolveUri("bundled", "ali_ahmad_mulla_hq") : null;
        Uri adhan = resolveUri(soundType, source);
        if (adhan == null) adhan = fallbackAdhan;
        if (adhan == null) {
            finishPlayback();
            return;
        }
        if(!requestPrayerFocus()){stopSelfSafely();return;}
        acquireWakeLock();
        failSafeHandler = new Handler(Looper.getMainLooper());
        failSafeRunnable = this::finishPlayback;
        failSafeHandler.postDelayed(failSafeRunnable, MAX_DURATION_MS);
        playPrayerSequence(adhan);
    }

    private boolean requestPrayerFocus() {
        final SafePlaybackControls occurrence=safeControls;
        try {
            audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (audioManager == null) return occurrence==null||!occurrence.stopOnFocusLoss();
            focusListener=change->{
                if(occurrence==safeControls&&occurrence!=null)occurrence.focusChanged(change);
            };
            int granted;
            if (Build.VERSION.SDK_INT >= 26) {
                prayerFocus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setWillPauseWhenDucked(true)
                        .setOnAudioFocusChangeListener(focusListener,new Handler(Looper.getMainLooper())).build();
                granted=audioManager.requestAudioFocus(prayerFocus);
            } else {
                granted=audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_ALARM,
                        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
            if(occurrence!=safeControls)return false;
            return granted==AudioManager.AUDIOFOCUS_REQUEST_GRANTED||occurrence==null||!occurrence.stopOnFocusLoss();
        } catch (Exception ignored) {
            // Preserve the previous alarm behavior unless user opted into interruption handling.
            return occurrence==safeControls&&(occurrence==null||!occurrence.stopOnFocusLoss());
        }
    }

    private void releasePrayerFocus() {
        try {
            if (audioManager != null) {
                if (Build.VERSION.SDK_INT >= 26 && prayerFocus != null)
                    audioManager.abandonAudioFocusRequest(prayerFocus);
                else if(focusListener!=null) audioManager.abandonAudioFocus(focusListener);
            }
        } catch (Exception ignored) {}
        prayerFocus = null;focusListener=null;audioManager = null;
    }

    private void playPrayerSequence(Uri adhan) {
        int lead = AzanScheduler.announcementLeadMillis(activePrayerKey);
        Uri announcement = lead == 0 ? null : resolveUri("bundled", "adhan_" + activePrayerKey + "_now");
        long remaining = Math.max(0L, scheduledAtMillis - System.currentTimeMillis());
        if (announcement == null) {
            if (lead != 0 && remaining > 0L) {
                failSafeHandler.postDelayed(() -> startAdhan(adhan), remaining);
            } else {
                startAdhan(adhan);
            }
            return;
        }
        try {
            preparePlayer(announcement);
            mediaPlayer.setOnCompletionListener(player -> {
                if (player != mediaPlayer || failSafeHandler == null) return;
                failSafeHandler.postDelayed(() -> startAdhan(adhan), 2000L);
            });
            mediaPlayer.setOnErrorListener((player, what, extra) -> {
                if (player == mediaPlayer && failSafeHandler != null) {
                    failSafeHandler.postDelayed(() -> startAdhan(adhan),
                            Math.max(0L, scheduledAtMillis - System.currentTimeMillis()));
                }
                return true;
            });
            // Keep an independent transition if the decoder never reports completion.
            long announcementDuration = mediaPlayer.getDuration();
            failSafeHandler.postDelayed(() -> startAdhan(adhan),
                    announcementDuration > 0L ? announcementDuration + 2500L : remaining + 2500L);
            mediaPlayer.start();
        } catch (Exception error) {
            failSafeHandler.postDelayed(() -> startAdhan(adhan),
                    Math.max(0L, scheduledAtMillis - System.currentTimeMillis()));
        }
    }

    private void preparePlayer(Uri source) throws Exception {
        releaseLoudnessEnhancer();
        if (mediaPlayer != null) mediaPlayer.release();
        mediaPlayer = new MediaPlayer();
        mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
        mediaPlayer.setDataSource(getApplicationContext(), source);
        mediaPlayer.prepare();
        // Apply a small, controlled loudness lift to locally played prayer audio.
        // Device alarm/media volume remains under the user's control.
        mediaPlayer.setVolume(1.0f, 1.0f);
        try {
            loudnessEnhancer = new LoudnessEnhancer(mediaPlayer.getAudioSessionId());
            loudnessEnhancer.setTargetGain(600); // +6 dB, without changing the source file.
            loudnessEnhancer.setEnabled(true);
        } catch (Exception audioEffectError) {
            releaseLoudnessEnhancer();
            Log.w("AzanPlayback", "Loudness enhancement unavailable on this device", audioEffectError);
        }
    }

    private void releaseLoudnessEnhancer() {
        LoudnessEnhancer enhancer = loudnessEnhancer;
        loudnessEnhancer = null;
        if (enhancer != null) {
            try { enhancer.setEnabled(false); } catch (Exception ignore) {}
            try { enhancer.release(); } catch (Exception ignore) {}
        }
    }

    private void startAdhan(Uri source) {
        if (adhanStarted || failSafeHandler == null) return;
        adhanStarted = true;
        playAdhan(source);
    }

    private void playAdhan(Uri source) {
        try {
            preparePlayer(source);
            mediaPlayer.setOnCompletionListener(player -> {
                if (player == mediaPlayer && !tryStartFajrFollowup(player)) startPostAdhanDua();
            });
            mediaPlayer.setOnErrorListener((player, what, extra) -> {
                if (player == mediaPlayer) recoverAdhanPlayback(source);
                return true;
            });
            mediaPlayer.start();
        } catch (Exception error) {
            recoverAdhanPlayback(source);
        }
    }

    private void recoverAdhanPlayback(Uri failedSource) {
        Uri alternate = fallbackAdhan;
        fallbackAdhan = null;
        if (alternate != null && !alternate.equals(failedSource)) {
            Log.w("AzanPlayback", "Selected adhan could not play; using bundled recording");
            playAdhan(alternate);
            return;
        }
        Log.w("AzanPlayback", "No playable local adhan recording");
        finishPlayback();
    }

    /**
     * Plays the Fajr phrase once after the complete Fajr adhan and before
     * the actual iqama, only if the user supplied a real iqama interval.
     * Missing local audio means no follow-up; never starts a network stream.
     */
    private boolean tryStartFajrFollowup(MediaPlayer player) {
        if (fajrFollowupStarted || !"fajr".equals(activePrayerKey)
                || scheduledAtMillis <= 0L) return false;
        int rawId = getResources().getIdentifier(
                "fajr_khayr_min_al_nawm", "raw", getPackageName());
        if (rawId == 0) return false;
        android.content.SharedPreferences preferences =
                getSharedPreferences("deeni_fajr_followup_v1", Context.MODE_PRIVATE);
        int iqamaMinutes = preferences.getInt("iqamaMinutes", 0);
        if (iqamaMinutes < 1 || iqamaMinutes > 180) return false;
        long now = System.currentTimeMillis();
        // Allow the bundled 33.4-second clip to finish before iqama.
        long deadline = scheduledAtMillis + iqamaMinutes * 60000L;
        if (now < scheduledAtMillis) return false;
        if (now + 95000L >= deadline && now + 35000L >= deadline) return false;
        java.text.SimpleDateFormat formatter = new java.text.SimpleDateFormat(
                "yyyy-MM-dd", java.util.Locale.ROOT);
        String date = formatter.format(new java.util.Date(scheduledAtMillis));
        if (date.equals(preferences.getString("lastPlayedDay", ""))) return false;
        try {
            fajrFollowupStarted = true;
            player.reset();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            player.setDataSource(getApplicationContext(), Uri.parse(
                    "android.resource://" + getPackageName() + "/" + rawId));
            player.setOnCompletionListener(mp -> startPostAdhanDua());
            player.setOnErrorListener((mp, what, extra) -> {
                startPostAdhanDua();
                return true;
            });
            player.prepare();
            if (System.currentTimeMillis() + player.getDuration() + 500L >= deadline
                    || !preferences.edit().putString("lastPlayedDay", date).commit()) {
                startPostAdhanDua();
                return true;
            }
            player.start();
            return true;
        } catch (Exception e) {
            startPostAdhanDua();
            return true;
        }
    }

    private void startPostAdhanDua() {
        if (!"fajr".equals(activePrayerKey) && !"dhuhr".equals(activePrayerKey)
                && !"asr".equals(activePrayerKey) && !"maghrib".equals(activePrayerKey)
                && !"isha".equals(activePrayerKey)) {
            finishPlayback();
            return;
        }
        Uri dua = resolveUri("bundled", "post_adhan_dua");
        if (dua == null) {
            finishPlayback();
            return;
        }
        try {
            preparePlayer(dua);
            mediaPlayer.setOnCompletionListener(player -> {
                if (player == mediaPlayer) finishPlayback();
            });
            mediaPlayer.setOnErrorListener((player, what, extra) -> {
                if (player == mediaPlayer) finishPlayback();
                return true;
            });
            failSafeHandler.removeCallbacks(failSafeRunnable);
            failSafeHandler.postDelayed(failSafeRunnable, mediaPlayer.getDuration() + 5000L);
            mediaPlayer.start();
        } catch (Exception error) {
            finishPlayback();
        }
    }

    private Uri resolveUri(String soundType, String source) {
        if (source == null || source.length() == 0) return null;
        // Previously scheduled alarms may still refer to the retired duplicate.
        if ("sheikh_mansour_zahrani".equals(source) && "bundled".equals(soundType)) source = "sheikh_nasser_qatami";
        try {
            if ("real".equals(soundType)) {
                // Never stream the adhan. Only a locally cached content URI is allowed.
                Uri local = Uri.parse(source);
                return "content".equalsIgnoreCase(local.getScheme()) ? local : null;
            }
            if (!"bundled".equals(soundType) || !source.matches("[a-z][a-z0-9_]*")) {
                return null;
            }
            // Fail clearly when a selected bundled voice was not packaged in res/raw.
            int rawId = getResources().getIdentifier(source, "raw", getPackageName());
            return rawId == 0 ? null : Uri.parse("android.resource://" + getPackageName() + "/" + rawId);
        } catch (Exception e) {
            return null;
        }
    }

    private void acquireWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "deeni:azan_playback");
                wakeLock.acquire(MAX_DURATION_MS + 5000);
            }
        } catch (Exception ignore) {}
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL_ID, PrayerLocale.playback(this)[8],
                        NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("إشعار مرافق أثناء تشغيل صوت الأذان الكامل — بدون صوت خاص به (الصوت الفعلي بيتشغّل بشكل مستقل عن الإشعار نفسه)");
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private String notificationTitle(String prayerName){
        boolean iqama=PrayerPlaybackStop.isIqama(activePrayerKey);
        String[] locale=PrayerLocale.playback(this);
        String name=PrayerLocale.prayerName(this,activePrayerKey,prayerName);
        return name!=null?((iqama?locale[1]:locale[0])+" "+name+" 🕌"):locale[7]+" 🕌";
    }

    static void refreshSafeControls(){
        AzanPlaybackService service=runningService;
        if(service==null||service.safeControls==null||service.activePrayerKey==null)return;
        service.safeControls.refreshPreferences();
        try{NotificationManager nm=service.getSystemService(NotificationManager.class);
            if(nm!=null)nm.notify(NOTIF_ID,service.buildNotification(service.activePrayerName));
        }catch(Exception ignored){}
    }

    private Notification buildNotification(String prayerName) {
        Intent stopIntent = new Intent(this, AzanAlarmReceiver.class);
        stopIntent.setAction(ACTION_STOP_OCCURRENCE);
        stopIntent.putExtra(EXTRA_STOP_KEY, activePrayerKey);
        stopIntent.putExtra(EXTRA_STOP_OCCURRENCE, scheduledAtMillis);
        // Distinct PendingIntent identity for each occurrence; stale tap cannot stop a later prayer.
        stopIntent.setData(Uri.parse("deeni://stop-prayer/" + activePrayerKey + "/" + scheduledAtMillis));
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent stopPending = PendingIntent.getBroadcast(this, 7802, stopIntent, piFlags);

        boolean iqama = PrayerPlaybackStop.isIqama(activePrayerKey);
        String[] locale=PrayerLocale.playback(this);
        String title=notificationTitle(prayerName);
        if(safeControls!=null&&safeControls.hasMedia()){
            Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL_ID):new Notification.Builder(this);
            return builder.setContentTitle(title).setContentText(locale[2]).setVisibility(Notification.VISIBILITY_PUBLIC)
                    .setSmallIcon(getApplicationInfo().icon).setOnlyAlertOnce(true).setOngoing(true)
                    .setContentIntent(stopPending).setPriority(Notification.PRIORITY_LOW)
                    .addAction(android.R.drawable.ic_media_pause,iqama?locale[4]:locale[3],stopPending)
                    .setStyle(safeControls.style()).build();
        }
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(title)
                .setOnlyAlertOnce(true)
                .setContentText(locale[2])
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSmallIcon(getApplicationInfo().icon)
                .setOngoing(true)
                .setContentIntent(stopPending)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .addAction(0, iqama ? locale[4] : locale[3], stopPending)
                .build();
    }

    private void releasePlaybackResources() {
        SafePlaybackControls old=safeControls;safeControls=null;
        if(old!=null)old.close();
        releasePrayerFocus();
        try {
            if (failSafeHandler != null && failSafeRunnable != null) {
                failSafeHandler.removeCallbacksAndMessages(null);
            }
        } catch (Exception ignore) {}
        failSafeRunnable = null;
        failSafeHandler = null;

        releaseLoudnessEnhancer();
        MediaPlayer player = mediaPlayer;
        mediaPlayer = null;
        if (player != null) {
            try {
                if (player.isPlaying()) player.stop();
            } catch (Exception ignore) {}
            try {
                player.release();
            } catch (Exception ignore) {}
        }

        PowerManager.WakeLock lock = wakeLock;
        wakeLock = null;
        if (lock != null) {
            try {
                if (lock.isHeld()) lock.release();
            } catch (Exception ignore) {}
        }
    }

    private void finishPlayback() {
        Intent next = queuedIqama;
        queuedIqama = null;
        if (next != null) {
            beginPlayback(next);
        } else {
            stopSelfSafely();
        }
    }

    private void stopSelfSafely() {
        queuedIqama = null;
        activePrayerKey = null;
        activePrayerName = null;
        scheduledAtMillis = 0L;
        releasePlaybackResources();
        try {
            stopForeground(true);
        } catch (Exception ignore) {}
        stopSelf();
    }


    /** Stop currently playing/queued audio without disturbing another prayer. */
    static void stopPrayer(Context context, String prayerKey) {
        requestStop(context, prayerKey);
    }

    /** Stop all playback when the user disables all prayer audio. */
    static void stopAll(Context context) {
        requestStop(context, null);
    }

    private static void requestStop(Context context, String prayerKey) {
        Runnable stop = () -> {
            AzanPlaybackService service = runningService;
            if (service == null) return;
            if (prayerKey == null) { service.stopSelfSafely(); return; }
            if (service.queuedIqama != null && prayerKey.equals(service.queuedIqama.getStringExtra("key")))
                service.queuedIqama = null;
            if (prayerKey.equals(service.activePrayerKey)) service.finishPlayback();
        };
        if (Looper.myLooper() == Looper.getMainLooper()) stop.run();
        else new Handler(Looper.getMainLooper()).post(stop);
    }

    // Main-looper only. One-time stop: does not touch AlarmManager or saved preferences.
    static boolean isPrayerPlaying() {
        return runningService != null && runningService.activePrayerKey != null;
    }

    static String currentIqamaKey() {
        AzanPlaybackService service = runningService;
        return service != null && PrayerPlaybackStop.isIqama(service.activePrayerKey)
                ? service.activePrayerKey : null;
    }

    static long currentOccurrence() {
        return runningService != null ? runningService.scheduledAtMillis : 0L;
    }

    static boolean stopOccurrence(String key, long occurrence) {
        AzanPlaybackService service = runningService;
        if (service == null || !PrayerPlaybackStop.matches(service.activePrayerKey,
                service.scheduledAtMillis, key, occurrence)) return false;
        if (PrayerPlaybackStop.isIqama(key)) service.finishPlayback();
        else service.stopSelfSafely(); // preserve the prior notification-stop behavior for adhan
        return true;
    }

    @Override
    public void onDestroy() {
        if (runningService == this) runningService = null;
        releasePlaybackResources();
        super.onDestroy();
    }
}

