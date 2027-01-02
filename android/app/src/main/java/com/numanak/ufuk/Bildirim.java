package com.numanak.ufuk;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import org.json.JSONObject;

import java.util.Locale;

/** Bildirimlerin görünüşü. Vakit bildirimleri birbirinin yerine geçer, sünnetler ayrı durur. */
final class Bildirim {
    static final int NO_VAKIT = 10, NO_SUNNET = 20, NO_SES = 30;

    private Bildirim() { }

    /** Uygulamanın dili telefonunkinden farklı olabilir. */
    static Context dilli(Context c) {
        String dil = Alarmlar.plan(c).optString("dil", "");
        if (dil.isEmpty()) return c;
        Configuration a = new Configuration(c.getResources().getConfiguration());
        a.setLocale(Locale.forLanguageTag(dil));
        return c.createConfigurationContext(a);
    }

    static NotificationManager yonetici(Context c) { return c.getSystemService(NotificationManager.class); }

    static void kanallar(Context c) {
        Context d = dilli(c);
        NotificationManager y = yonetici(c);
        // Ezanı servis okur, kanalın kendi sesi olmaz.
        NotificationChannel e = new NotificationChannel("ezan", d.getString(R.string.kanal_ezan), NotificationManager.IMPORTANCE_HIGH);
        e.setSound(null, null); e.enableVibration(true);
        y.createNotificationChannel(e);
        y.createNotificationChannel(new NotificationChannel("vakit", d.getString(R.string.kanal_vakit), NotificationManager.IMPORTANCE_HIGH));
        y.createNotificationChannel(new NotificationChannel("hatirlat", d.getString(R.string.kanal_hatirlat), NotificationManager.IMPORTANCE_DEFAULT));
        y.createNotificationChannel(new NotificationChannel("ses", d.getString(R.string.kanal_ses), NotificationManager.IMPORTANCE_LOW));
    }

    static PendingIntent ac(Context c, String sekme, boolean ezan) {
        Intent i = new Intent(c, AnaEkran.class).putExtra("sekme", sekme).putExtra("ezan", ezan).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, ezan ? 100 : Math.abs(sekme.hashCode() % 90), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Notification yap(Context c, JSONObject x, String kanal, boolean okunuyor) {
        Context d = dilli(c);
        String metin = x.optString("m");
        Notification.Builder b = new Notification.Builder(c, kanal).setSmallIcon(R.drawable.bildirim).setColor(0xFFB9772A)
                .setContentTitle(x.optString("b")).setContentText(metin).setStyle(new Notification.BigTextStyle().bigText(metin))
                .setCategory(okunuyor ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC)
                .setAutoCancel(true).setShowWhen(true)
                .setContentIntent(ac(c, x.optString("s", "vakit"), x.has("v") && !x.has("e") && x.has("n")));
        if (okunuyor) {
            PendingIntent sus = Alarmlar.yayin(c, Alarmlar.SUS, 3);
            b.addAction(new Notification.Action.Builder(null, d.getString(R.string.durdur), sus).build()).setDeleteIntent(sus);
            if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        if (x.has("n")) {
            Intent k = new Intent(c, AlarmAlici.class).setAction(Alarmlar.KILDI).putExtra("n", x.optString("n")).putExtra("g", x.optString("g"));
            b.addAction(new Notification.Action.Builder(null, d.getString(R.string.kildim), PendingIntent.getBroadcast(c, 4, k, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        }
        return b.build();
    }

    static boolean izinli(Context c) { return Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED; }

    static void ver(Context c, JSONObject x, boolean cal) {
        kanallar(c);
        if (!izinli(c) || !yonetici(c).areNotificationsEnabled()) return; // durdurma düğmesi görünmeyecekse ezan da okunmaz
        if (cal && yonetici(c).getNotificationChannel("ezan").getImportance() != NotificationManager.IMPORTANCE_NONE) {
            // Servis çalmaya başlayana kadar telefon uyumasın
            c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ufuk:ezan").acquire(10_000);
            try { c.startForegroundService(new Intent(c, EzanServisi.class).putExtra("x", x.toString())); return; }
            catch (IllegalStateException e) { Log.w("Ufuk", "ezan servisi başlatılamadı", e); }
        }
        boolean sunnet = "sunnet".equals(x.optString("s"));
        yonetici(c).notify(sunnet ? NO_SUNNET : NO_VAKIT, yap(c, x, x.has("v") ? "vakit" : "hatirlat", false));
    }

    /** 60 günlük plan bitti: uygulama açılınca yenisi hazırlanır. */
    static void uzat(Context c) {
        if (!izinli(c)) return;
        Context d = dilli(c);
        yonetici(c).notify(NO_SUNNET, new Notification.Builder(c, "hatirlat").setSmallIcon(R.drawable.bildirim).setColor(0xFFB9772A)
                .setContentTitle(d.getString(R.string.uzat)).setContentText(d.getString(R.string.uzat_metin)).setStyle(new Notification.BigTextStyle().bigText(d.getString(R.string.uzat_metin)))
                .setAutoCancel(true).setContentIntent(ac(c, "vakit", false)).build());
    }

    static void sil(Context c) { yonetici(c).cancel(NO_VAKIT); }
}
