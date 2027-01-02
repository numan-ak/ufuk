package com.numanak.ufuk;

import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/** Ezanı okur. Uygulama kapalıyken alarm başlatır, bitince kendini kapatır ve geriye sıradan bir bildirim bırakır. */
public class EzanServisi extends Service {
    private static final long TEKBIR = 16_800; // kayıtta ilk tekbirlerin bittiği an, milisaniye (js/app.js ile aynı)
    private static volatile EzanServisi calisan;

    private final Handler el = new Handler(Looper.getMainLooper());
    private MediaPlayer calar;
    private AudioFocusRequest odak;
    private JSONObject x;
    private boolean sil;

    static boolean caliyor() { return calisan != null; }
    static void sus() { EzanServisi s = calisan; if (s != null) s.el.post(s::bitir); }
    /** "Kıldım": susar, geriye bildirim bırakmaz. Ön plan bildirimini dışarıdan silmeye telefon izin vermez. */
    static void kildi() { EzanServisi s = calisan; if (s != null) s.el.post(() -> { s.sil = true; s.bitir(); }); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int bayrak, int no) {
        birak(); sil = false;
        try { x = new JSONObject(i.getStringExtra("x")); } catch (JSONException e) { x = new JSONObject(); }
        Bildirim.kanallar(this);
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(Bildirim.NO_VAKIT, Bildirim.yap(this, x, "ezan", true), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(Bildirim.NO_VAKIT, Bildirim.yap(this, x, "ezan", true));
        } catch (IllegalStateException e) { // Android 15 açılıştan hemen sonra izin vermeyebilir: ezan yerine bildirim
            Log.w("Ufuk", "ezan öne alınamadı", e);
            Bildirim.ver(this, x, false);
            stopSelf();
            return START_NOT_STICKY;
        }
        calisan = this;
        oku();
        return START_NOT_STICKY;
    }

    private void oku() {
        AudioAttributes tur = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        odak = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(tur)
                .setOnAudioFocusChangeListener(d -> { if (d == AudioManager.AUDIOFOCUS_LOSS || d == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) bitir(); }, el).build();
        if (getSystemService(AudioManager.class).requestAudioFocus(odak) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) { bitir(); return; }
        calar = new MediaPlayer();
        try (AssetFileDescriptor d = getAssets().openFd("www/ses/ezan.mp3")) {
            calar.setAudioAttributes(tur);
            calar.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            calar.setDataSource(d);
            calar.setOnCompletionListener(m -> bitir());
            calar.setOnErrorListener((m, a, b) -> { bitir(); return true; });
            calar.prepare();
            calar.start();
            if (x.optInt("e") == 1) el.postDelayed(this::bitir, TEKBIR);
        } catch (IOException | IllegalStateException e) { Log.e("Ufuk", "ezan okunamadı", e); bitir(); }
    }

    private void birak() {
        el.removeCallbacksAndMessages(null);
        if (calar != null) { calar.release(); calar = null; }
        if (odak != null) { getSystemService(AudioManager.class).abandonAudioFocusRequest(odak); odak = null; }
    }

    private void bitir() {
        if (calisan != this) return;
        calisan = null;
        birak();
        stopForeground(sil ? STOP_FOREGROUND_REMOVE : STOP_FOREGROUND_DETACH);
        if (sil) { Bildirim.sil(this); stopSelf(); return; }
        // Kaydırıp kapatılmadıysa düğmesiz hâli kalsın
        boolean duruyor = false;
        for (android.service.notification.StatusBarNotification b : Bildirim.yonetici(this).getActiveNotifications()) if (b.getId() == Bildirim.NO_VAKIT) duruyor = true;
        if (duruyor) {
            android.app.Notification b = Bildirim.yap(this, x, "ezan", false);
            b.flags |= android.app.Notification.FLAG_ONLY_ALERT_ONCE;
            Bildirim.yonetici(this).notify(Bildirim.NO_VAKIT, b);
        }
        stopSelf();
    }

    @Override public void onDestroy() { if (calisan == this) calisan = null; birak(); super.onDestroy(); }
}
