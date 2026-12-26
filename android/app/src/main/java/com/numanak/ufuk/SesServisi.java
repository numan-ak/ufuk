package com.numanak.ufuk;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/** Kıraat ya da huzur sesi çalarken uygulamayı ayakta tutar. Sesi web tarafı çalar. */
public class SesServisi extends Service {
    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int bayrak, int no) {
        Bildirim.kanallar(this);
        Context d = Bildirim.dilli(this);
        PendingIntent dur = PendingIntent.getActivity(this, 101, new Intent(this, AnaEkran.class).putExtra("sus", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification b = new Notification.Builder(this, "ses").setSmallIcon(R.drawable.bildirim).setColor(0xFFB9772A).setContentTitle(d.getString(R.string.caliyor))
                .setContentIntent(PendingIntent.getActivity(this, 102, new Intent(this, AnaEkran.class), PendingIntent.FLAG_IMMUTABLE))
                .addAction(new Notification.Action.Builder(null, d.getString(R.string.durdur), dur).build()).setOngoing(true).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(Bildirim.NO_SES, b, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(Bildirim.NO_SES, b);
        return START_NOT_STICKY;
    }

    @Override public void onTaskRemoved(Intent i) { stopSelf(); }
}
