package com.numanak.ufuk;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.SystemClock;
import android.os.UserManager;
import android.text.SpannableString;
import android.text.style.StyleSpan;
import android.util.AtomicFile;
import android.util.Log;
import android.widget.RemoteViews;

import org.json.JSONException;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Ana ekran widget'larının ortak yanı. Geri sayımı ekran kendisi işletir, uygulama yalnızca her vakit girişinde uyanır.
 * Alt sınıfların adı değişmemeli: değişirse ekrana eklenmiş widget'lar silinir.
 */
abstract class VakitWidget extends AppWidgetProvider {
    private static final String YENILE = "com.numanak.ufuk.WIDGET";
    private static final Class<?>[] TURLER = {WidgetKucuk.class, WidgetGenis.class, WidgetSerit.class};
    private static final int[] DUZEN = {R.layout.widget_kucuk, R.layout.widget_genis, R.layout.widget_serit};
    private static final Manzara.Tur[] ZEMIN = {Manzara.Tur.KUCUK, Manzara.Tur.GENIS, Manzara.Tur.SERIT};
    private static final int[] AD = {R.id.ad0, R.id.ad1, R.id.ad2, R.id.ad3, R.id.ad4, R.id.ad5}, SAAT = {R.id.saat0, R.id.saat1, R.id.saat2, R.id.saat3, R.id.saat4, R.id.saat5};
    private static final int BEYAZ = 0xFFFFFFFF, GECMIS = 0xB8FFFFFF, SIRADAKI = 0xFFFFD58F;
    private static final ExecutorService SIRA = Executors.newSingleThreadExecutor();

    /** Ekleme, silme, boyut, sistemin aralıklı çağrısı ve kendi alarmımız: hepsinde baştan çizilir. */
    @Override public void onReceive(Context c, Intent i) { yenile(c, goAsync()); }

    static void yenile(Context c, PendingResult p) { arkada(c, p, null); }
    static void yaz(Context c, String json) { arkada(c, null, json); }

    private static void arkada(Context c, PendingResult p, String json) {
        Context u = c.getApplicationContext();
        SIRA.execute(() -> {
            try { if (json != null) sakla(u, json); ciz(u); }
            catch (RuntimeException e) { Log.e("Ufuk", "widget çizilemedi", e); }
            finally { if (p != null) p.finish(); }
        });
    }

    private static AtomicFile dosya(Context c) { return new AtomicFile(new File(c.getFilesDir(), "vakitler.json")); }

    /** Bozuk veri gelirse eldeki kalır. */
    private static void sakla(Context c, String json) {
        AtomicFile d = dosya(c);
        FileOutputStream o = null;
        try { new Vakitler(json); o = d.startWrite(); o.write(json.getBytes(StandardCharsets.UTF_8)); d.finishWrite(o); }
        catch (IOException | JSONException e) { if (o != null) d.failWrite(o); Log.e("Ufuk", "vakitler yazılamadı", e); }
    }

    private static Vakitler oku(Context c) {
        try { return new Vakitler(new String(dosya(c).readFully(), StandardCharsets.UTF_8)); }
        catch (IOException | JSONException e) { return null; }
    }

    private static void ciz(Context c) {
        if (!c.getSystemService(UserManager.class).isUserUnlocked()) return; // açılıştan sonra kilit açılana kadar veri okunamaz
        AppWidgetManager y = c.getSystemService(AppWidgetManager.class);
        if (y == null) return; // widget desteklemeyen cihaz
        Vakitler v = oku(c);
        int i = v == null ? -1 : v.sonraki(System.currentTimeMillis() + 1000); // bir saniyeden az kaldıysa girmiş say, sayaç eksiye düşmesin
        boolean var = false;
        for (int t = 0; t < TURLER.length; t++) {
            int[] no = y.getAppWidgetIds(new ComponentName(c, TURLER[t]));
            if (no.length == 0) continue;
            var = true;
            for (int n : no) y.updateAppWidget(n, zemin(c, i < 0 ? bos(c, v) : dolu(c, v, i, DUZEN[t]), y.getAppWidgetOptions(n), ZEMIN[t], v, i));
        }
        alarm(c, var && i >= 0 ? v.liste.get(i).an : 0);
    }

    /**
     * Sayaç sıfırlandığı an yeniden çizmek için. "WhileIdle" kullanılmaz: o hak sayılıdır, ezan alarmına kalsın.
     * Kesin alarm izni yoksa pencere verilir, öbür türlü sistem saatlerce geciktirebilir.
     */
    private static void alarm(Context c, long an) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 5, new Intent(c, WidgetKucuk.class).setAction(YENILE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        a.cancel(p);
        if (an == 0) return;
        try { if (Alarmlar.kesin(c)) { a.setExact(AlarmManager.RTC_WAKEUP, an, p); return; } }
        catch (SecurityException e) { /* izin tam o anda kapandı */ }
        a.setWindow(AlarmManager.RTC_WAKEUP, an, 10 * 60_000L, p);
    }

    /** Gökyüzü widget'ın gerçek boyunda çizilir. Resim belleği sınırlı olduğundan bir dp en çok iki piksel. */
    private static RemoteViews zemin(Context c, RemoteViews g, Bundle o, Manzara.Tur t, Vakitler v, int i) {
        int en = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), boy = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        if (en <= 0) en = t == Manzara.Tur.KUCUK ? 160 : 338;
        if (boy <= 0) boy = t == Manzara.Tur.SERIT ? 72 : 160;
        float d = c.getResources().getDisplayMetrics().density;
        int vakit = i > 0 ? Vakitler.ADLAR.indexOf(v.liste.get(i - 1).id) : 5;
        g.setImageViewBitmap(R.id.gok, Manzara.ciz(t, vakit, i < 0 ? -1 : v.yol(System.currentTimeMillis()), Math.min(en, 480), Math.min(boy, 480), Math.min(2, d), c.getResources().getDimension(R.dimen.widget_kose) / d));
        return g;
    }

    private static RemoteViews dolu(Context c, Vakitler v, int i, int duzen) {
        Vakitler.Vakit s = v.liste.get(i);
        RemoteViews g = kok(c, duzen);
        g.setTextViewText(R.id.vakit, s.ad);
        g.setTextViewText(R.id.saat, v.saat(s));
        g.setChronometerCountDown(R.id.sayac, true);
        g.setChronometer(R.id.sayac, SystemClock.elapsedRealtime() + s.an - System.currentTimeMillis(), null, true);
        g.setTextViewText(R.id.yer, v.yer);
        StringBuilder oku = new StringBuilder(dilli(c, v.dil).getString(R.string.widget_oku, s.ad, v.saat(s), v.yer));
        if (duzen == R.layout.widget_genis) {
            List<Vakitler.Vakit> l = v.gun(i);
            for (int k = 0; k < AD.length; k++) {
                Vakitler.Vakit x = k < l.size() ? l.get(k) : null;
                satir(g, AD[k], x == null ? "" : x.ad, x == s, x != null && x.an < s.an);
                satir(g, SAAT[k], x == null ? "" : v.saat(x), x == s, x != null && x.an < s.an);
                if (x != null) oku.append(k == 0 ? " " : ", ").append(x.ad).append(' ').append(v.saat(x));
            }
        }
        g.setContentDescription(android.R.id.background, oku);
        return g;
    }

    private static void satir(RemoteViews g, int id, String metin, boolean siradaki, boolean gecmis) {
        SpannableString m = new SpannableString(metin);
        if (siradaki) m.setSpan(new StyleSpan(Typeface.BOLD), 0, m.length(), 0);
        g.setTextViewText(id, m);
        g.setTextColor(id, siradaki ? SIRADAKI : gecmis ? GECMIS : BEYAZ);
    }

    /** Veri hiç gelmedi ya da 40 gün doldu */
    private static RemoteViews bos(Context c, Vakitler v) {
        RemoteViews g = kok(c, R.layout.widget_bos);
        g.setTextViewText(R.id.ac, (v == null ? Bildirim.dilli(c) : dilli(c, v.dil)).getString(R.string.widget_ac));
        return g;
    }

    private static RemoteViews kok(Context c, int duzen) {
        RemoteViews g = new RemoteViews(c.getPackageName(), duzen);
        g.setOnClickPendingIntent(android.R.id.background, Bildirim.ac(c, "vakit", false));
        return g;
    }

    private static Context dilli(Context c, String dil) {
        Configuration a = new Configuration(c.getResources().getConfiguration());
        a.setLocale(Locale.forLanguageTag(dil));
        return c.createConfigurationContext(a);
    }

    /* "Ana ekrana widget ekle": telefonun kendi onay penceresi açılır */
    static boolean eklenir(Context c) { AppWidgetManager y = c.getSystemService(AppWidgetManager.class); return y != null && y.isRequestPinAppWidgetSupported(); }
    static void ekle(Context c) { if (eklenir(c)) c.getSystemService(AppWidgetManager.class).requestPinAppWidget(new ComponentName(c, WidgetGenis.class), null, null); }
}
