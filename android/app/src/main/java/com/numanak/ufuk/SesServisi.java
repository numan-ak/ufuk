package com.numanak.ufuk;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

/** Kıraat ya da huzur sesi çalarken uygulamayı ayakta tutar. Sesi web tarafı çalar. */
public class SesServisi extends Service {
    private static boolean calisiyor, istendi;

    static void ac(Context c) { istendi = true; c.startForegroundService(new Intent(c, SesServisi.class)); calisiyor = false; }
    /** Başlatılıp daha öne geçmemiş servis durdurulursa telefon uygulamayı çökertir: o zaman öne geçince kendisi durur. */
    static void kapat(Context c) { istendi = false; if (calisiyor) c.stopService(new Intent(c, SesServisi.class)); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int bayrak, int no) {
        Bildirim.kanallar(this);
        Context d = Bildirim.dilli(this);
        PendingIntent dur = Alarmlar.yayin(this, Alarmlar.SES_SUS, 7);
        Notification b = new Notification.Builder(this, "ses").setSmallIcon(R.drawable.bildirim).setColor(0xFFB9772A).setContentTitle(d.getString(R.string.caliyor))
                .setContentIntent(PendingIntent.getActivity(this, 102, new Intent(this, AnaEkran.class), PendingIntent.FLAG_IMMUTABLE))
                .addAction(new Notification.Action.Builder(null, d.getString(R.string.durdur), dur).build()).setOngoing(true).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(Bildirim.NO_SES, b, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(Bildirim.NO_SES, b);
            calisiyor = true;
        } catch (IllegalStateException e) { Log.w("Ufuk", "arka plan sesi", e); istendi = false; }
        if (!istendi) stopSelf();
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() { calisiyor = false; super.onDestroy(); }
    @Override public void onTaskRemoved(Intent i) { stopSelf(); }
}
