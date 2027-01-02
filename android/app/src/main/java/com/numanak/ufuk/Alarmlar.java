package com.numanak.ufuk;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/**
 * Web tarafının hazırladığı 60 günlük bildirim planını saklar ve sıradaki an için telefonun alarmını kurar.
 * Plan satırı: an, b (başlık), m (metin), s (sekme), n ve g (namaz, gün), u (vakti çıkıyor uyarısı), v (vakit girdi), e (1 tekbir, 2 ezanın tamamı).
 */
final class Alarmlar {
    static final String VAKIT = "com.numanak.ufuk.VAKIT", DENEME = "com.numanak.ufuk.DENEME", SUS = "com.numanak.ufuk.SUS", SES_SUS = "com.numanak.ufuk.SES_SUS", KILDI = "com.numanak.ufuk.KILDI", TAZELE = "com.numanak.ufuk.TAZELE";
    private static final long GEC = 30 * 60_000L;

    private Alarmlar() { }

    /** Telefon yeniden başlayıp kilidi açılmadan da okunabilen depo: sabah ezanı o zaman da okunur. Yalnızca bildirim planı ve ayarlar durur. */
    private static Context depo(Context c) { return c.createDeviceProtectedStorageContext(); }
    static SharedPreferences ayar(Context c) { return depo(c).getSharedPreferences("ufuk", Context.MODE_PRIVATE); }
    private static AtomicFile dosya(Context c) { return new AtomicFile(new File(depo(c).getFilesDir(), "plan.json")); }

    static JSONObject plan(Context c) {
        try { return new JSONObject(new String(dosya(c).readFully(), StandardCharsets.UTF_8)); }
        catch (IOException | JSONException e) { return new JSONObject(); }
    }

    private static void yaz(Context c, String json) {
        AtomicFile d = dosya(c);
        FileOutputStream o = null;
        try { o = d.startWrite(); o.write(json.getBytes(StandardCharsets.UTF_8)); d.finishWrite(o); }
        catch (IOException e) { if (o != null) d.failWrite(o); Log.e("Ufuk", "plan yazılamadı", e); }
    }

    static synchronized void kur(Context c, String json) { yaz(c, json); siradakiniKur(c); }

    static synchronized void kapat(Context c) {
        dosya(c).delete();
        c.getSystemService(AlarmManager.class).cancel(yayin(c, VAKIT, 1));
        c.getSystemService(AlarmManager.class).cancel(yayin(c, TAZELE, 6));
    }

    static boolean kesin(Context c) { return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms(); }

    /** Telefon saati geri alınmışsa "son" ileride kalmasın. */
    private static long son(Context c) { return Math.min(ayar(c).getLong("son", 0), System.currentTimeMillis()); }

    /** İleri alınıp düzeltilen saat, "son"u ileride bırakırsa bildirimler atlanmasın. */
    static synchronized void saatDegisti(Context c) { ayar(c).edit().putLong("son", son(c)).apply(); }

    static synchronized void siradakiniKur(Context c) {
        JSONArray l = plan(c).optJSONArray("liste");
        if (l == null) return;
        long son = Math.max(son(c), System.currentTimeMillis() - GEC), an = Long.MAX_VALUE;
        for (int i = 0; i < l.length(); i++) { long x = l.optJSONObject(i).optLong("an"); if (x > son && x < an) an = x; }
        if (an != Long.MAX_VALUE) alarm(c, an, yayin(c, VAKIT, 1));
        // Alarm izni kapatılınca telefon kesin alarmı haber vermeden siler: yarım günde bir yeniden kurulur.
        c.getSystemService(AlarmManager.class).set(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 12 * 3600_000L, yayin(c, TAZELE, 6));
    }

    private static void alarm(Context c, long an, PendingIntent p) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        try { if (kesin(c)) { a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, an, p); return; } }
        catch (SecurityException e) { /* izin tam o anda kapandı */ }
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, an, p);
    }

    static PendingIntent yayin(Context c, String is, int no) {
        return PendingIntent.getBroadcast(c, no, new Intent(c, AlarmAlici.class).setAction(is), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void dene(Context c) { alarm(c, System.currentTimeMillis() + 10_000, yayin(c, DENEME, 2)); }

    /** Vakti gelenleri verir, sonra sıradakini kurar. */
    static synchronized void vaktiGeldi(Context c) {
        long simdi = System.currentTimeMillis(), son = Math.max(son(c), simdi - GEC), enSon = 0;
        JSONObject p = plan(c);
        JSONArray l = p.optJSONArray("liste");
        if (l == null) return;
        for (int i = 0; i < l.length(); i++) {
            JSONObject x = l.optJSONObject(i);
            long an = x.optLong("an");
            enSon = Math.max(enSon, an);
            if (an <= son || an > simdi + 1000) continue;
            boolean cal = x.has("e") && simdi - an < 3 * 60_000 && sesliMi(c);
            Bildirim.ver(c, x, cal);
        }
        ayar(c).edit().putLong("son", simdi + 1000).apply();
        if (l.length() > 0 && enSon <= simdi + 1000) Bildirim.uzat(c);
        siradakiniKur(c);
    }

    /** Telefon sessizde, rahatsız etme kipinde ya da görüşmedeyse ezan okunmaz, bildirim gelir. */
    static boolean sesliMi(Context c) {
        AudioManager s = c.getSystemService(AudioManager.class);
        if (s.getMode() != AudioManager.MODE_NORMAL) return false;
        if (ayar(c).getBoolean("sessizde", false)) return true;
        int f = c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        return s.getRingerMode() == AudioManager.RINGER_MODE_NORMAL && (f == NotificationManager.INTERRUPTION_FILTER_ALL || f == NotificationManager.INTERRUPTION_FILTER_UNKNOWN);
    }

    /** Bildirimdeki "Kıldım": web tarafı açılınca alır, o namazın "vakti çıkıyor" uyarısı plandan düşer. */
    static synchronized void kildi(Context c, String namaz, String gun) {
        try {
            JSONArray k = new JSONArray(ayar(c).getString("kildi", "[]"));
            k.put(new JSONObject().put("namaz", namaz).put("gun", gun));
            ayar(c).edit().putString("kildi", k.toString()).apply();
            JSONObject p = plan(c);
            JSONArray l = p.optJSONArray("liste"), yeni = new JSONArray();
            if (l == null) return;
            for (int i = 0; i < l.length(); i++) { JSONObject x = l.getJSONObject(i); if (!(x.has("u") && namaz.equals(x.optString("n")) && gun.equals(x.optString("g")))) yeni.put(x); }
            kur(c, p.put("liste", yeni).toString());
        } catch (JSONException e) { Log.e("Ufuk", "kıldım yazılamadı", e); }
    }

    /** Web tarafının henüz almadığı işaretler: widget onları da göstersin. */
    static synchronized Set<String> kildiBak(Context c, String gun) {
        Set<String> s = new HashSet<>();
        try {
            JSONArray k = new JSONArray(ayar(c).getString("kildi", "[]"));
            for (int i = 0; i < k.length(); i++) if (gun.equals(k.getJSONObject(i).optString("gun"))) s.add(k.getJSONObject(i).optString("namaz"));
        } catch (JSONException e) { Log.e("Ufuk", "kıldım okunamadı", e); }
        return s;
    }

    static synchronized String kildiAl(Context c) {
        String k = ayar(c).getString("kildi", "[]");
        ayar(c).edit().remove("kildi").apply();
        return k;
    }
}
