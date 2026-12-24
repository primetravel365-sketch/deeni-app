package com.deeni.app;

import android.os.Bundle;
import android.view.KeyEvent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private int capturedVolumeKey = -1;
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        int key=event.getKeyCode();
        if (key==KeyEvent.KEYCODE_VOLUME_UP || key==KeyEvent.KEYCODE_VOLUME_DOWN || key==KeyEvent.KEYCODE_VOLUME_MUTE) {
            if (event.getAction()==KeyEvent.ACTION_UP && key==capturedVolumeKey) {
                capturedVolumeKey=-1; return true;
            }
            if (event.getAction()==KeyEvent.ACTION_DOWN) {
                if (capturedVolumeKey==key) return true;
                boolean prayer=AzanPlaybackService.isPrayerPlaying();
                boolean web=PrayerExtrasPlugin.webAudioActive;
                if (PrayerExtras.quick(this) && (prayer || web)) {
                    capturedVolumeKey=key;
                    if (prayer) AzanPlaybackService.stopAll(this);
                    if (web && getBridge()!=null && getBridge().getWebView()!=null) {
                        PrayerExtrasPlugin.webAudioActive=false;
                        getBridge().getWebView().evaluateJavascript("window.IslApproved?.stopWebSound()",null);
                    }
                    return true; // consume key; do not alter system volume
                }
            }
        }
        return super.dispatchKeyEvent(event);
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
    }
}
