package com.numanak.ufuk;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.location.LocationManagerCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Web sürümünü uygulamanın içindeki dosyalardan açar. Site adresi korunur ki paylaşılan bağlantılar doğru olsun, ama sayfa internetten yüklenmez. */
public class AnaEkran extends Activity {
    private static final String SITE = "numanak.com", YOL = "/ufuk/", ADRES = "https://" + SITE + YOL;
    private static final int IZIN_BILDIRIM = 1, IZIN_KONUM = 2, DOSYA_SEC = 3, DOSYA_YAZ = 4;

    /** Bildirimdeki "Durdur" için: ekran kilitliyken de, uygulamayı öne getirmeden susturur. */
    @SuppressLint("StaticFieldLeak") private static AnaEkran acik; // onDestroy bırakır
    static void sesSus() { if (acik != null) acik.js("window.ufukSus && ufukSus()"); }

    private WebView web;
    private boolean sayfaHazir;
    private int ust, alt;
    private ValueCallback<Uri[]> secim;
    private boolean konumBekliyor;
    private byte[] yazilacak;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        acik = this;
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        cubuk(false);
        FrameLayout kok = new FrameLayout(this);
        kok.setBackgroundColor(getColor(R.color.gece));
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        kok.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(kok);
        ViewCompat.setOnApplyWindowInsetsListener(kok, (v, i) -> {
            Insets c = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()), k = i.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(c.left, 0, c.right, k.bottom);
            float y = getResources().getDisplayMetrics().density;
            ust = Math.round(c.top / y); alt = k.bottom > 0 ? 0 : Math.round(c.bottom / y);
            pay();
            return WindowInsetsCompat.CONSUMED;
        });
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::geri);

        WebSettings a = web.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);
        a.setGeolocationEnabled(false); // konumu aşağıdaki konumBul verir
        a.setMediaPlaybackRequiresUserGesture(false);
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(false);
        a.setTextZoom(100); // yazı boyu uygulamanın kendi ayarından değişir
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        pusula = new Pusula(this, this::js);
        web.addJavascriptInterface(new Kopru(this), "UfukAndroid");
        web.setWebViewClient(new Istemci());
        web.setWebChromeClient(new Pencere());
        web.setHapticFeedbackEnabled(false);

        Intent i = getIntent();
        String sekme = i.getStringExtra("sekme");
        web.loadUrl(ADRES + (i.getBooleanExtra("ezan", false) ? "#ezan" : sekme != null && !sekme.equals("vakit") ? "#" + Uri.encode(sekme) : ""));
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String sekme = i.getStringExtra("sekme");
        if (sekme != null && sayfaHazir) js("window.ufukGit && ufukGit('" + sekme.replaceAll("[^a-z]", "") + "'," + i.getBooleanExtra("ezan", false) + ")");
    }

    @Override protected void onDestroy() {
        if (acik == this) { acik = null; arkada(false); }
        if (web != null) { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    Pusula pusula;
    @Override protected void onResume() { super.onResume(); pusula.onde(true); }
    @Override protected void onPause() { pusula.onde(false); super.onPause(); }

    private void js(String s) { if (web != null) web.evaluateJavascript(s, null); }
    private void pay() { if (sayfaHazir) js("window.ufukPay && ufukPay(" + ust + "," + alt + ")"); }
    void hazir() { sayfaHazir = true; pay(); }
    void cubuk(boolean aydin) { WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightNavigationBars(aydin); }
    void ekranAcik(boolean acik) { if (acik) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }

    void arkada(boolean ses) {
        if (!ses) { SesServisi.kapat(this); return; }
        try { SesServisi.ac(this); } catch (IllegalStateException e) { Log.w("Ufuk", "arka plan sesi", e); }
    }

    private void geri() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.ufukGeri ? ufukGeri() : false", d -> { if (!"true".equals(d)) moveTaskToBack(true); });
    }
    // Android 13 ve sonrası yukarıdaki geri çağrısını kullanır, bu yalnızca eskiler için
    @SuppressWarnings("deprecation") @SuppressLint("GestureBackNavigation") @Override public void onBackPressed() { geri(); }

    /* Paylaşma ve dosya */
    private void ac(Intent i) { try { startActivity(i); } catch (ActivityNotFoundException e) { Toast.makeText(this, Bildirim.dilli(this).getString(R.string.uygulama_yok), Toast.LENGTH_SHORT).show(); } }

    void paylas(String baslik, String metin) { ac(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin).putExtra(Intent.EXTRA_TITLE, baslik), null)); }

    void paylasDosya(String ad, String tur, String veri) {
        File k = new File(getCacheDir(), "paylas"), d = new File(k, ad.replaceAll("[^A-Za-z0-9._-]", "-"));
        k.mkdirs();
        try (FileOutputStream o = new FileOutputStream(d)) { o.write(Base64.decode(veri, Base64.DEFAULT)); } catch (IOException e) { Log.e("Ufuk", "paylaş", e); return; }
        Uri u = FileProvider.getUriForFile(this, getPackageName() + ".dosya", d);
        Intent i = new Intent(Intent.ACTION_SEND).setType(tur).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(null, u));
        runOnUiThread(() -> ac(Intent.createChooser(i, null)));
    }

    void kaydet(String ad, String tur, String veri) {
        yazilacak = Base64.decode(veri, Base64.DEFAULT);
        try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tur).putExtra(Intent.EXTRA_TITLE, ad), DOSYA_YAZ); }
        catch (ActivityNotFoundException e) { paylasDosya(ad, tur, veri); }
    }

    @Override protected void onActivityResult(int is, int sonuc, Intent veri) {
        super.onActivityResult(is, sonuc, veri);
        Uri u = sonuc == RESULT_OK && veri != null ? veri.getData() : null;
        if (is == DOSYA_SEC && secim != null) { secim.onReceiveValue(u == null ? null : new Uri[]{u}); secim = null; }
        if (is == DOSYA_YAZ && u != null && yazilacak != null) {
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(yazilacak); Toast.makeText(this, Bildirim.dilli(this).getString(R.string.kaydedildi), Toast.LENGTH_SHORT).show(); }
            catch (IOException e) { Log.e("Ufuk", "kaydet", e); }
            yazilacak = null;
        }
    }

    /* İzinler */
    String izin() {
        if (Bildirim.yonetici(this).areNotificationsEnabled()) return "granted";
        if (Build.VERSION.SDK_INT < 33 || Bildirim.izinli(this)) return "denied"; // telefon ayarından kapatılmış
        return !Alarmlar.ayar(this).getBoolean("soruldu", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? "default" : "denied";
    }
    void izinIste() {
        if (Build.VERSION.SDK_INT < 33 || Bildirim.izinli(this)) { izinSonuc(); return; }
        Alarmlar.ayar(this).edit().putBoolean("soruldu", true).apply();
        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, IZIN_BILDIRIM);
    }
    private void izinSonuc() { js("window.ufukIzin && ufukIzin('" + izin() + "')"); }
    void ayarlar() { ac(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
    void kesinIste() { if (Build.VERSION.SDK_INT >= 31) ac(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))); }

    /** Bazı üreticiler uygulamayı arkada durdurur: pil kısıtlaması listesi açılır, orada Ufuk "kısıtlama yok" yapılır. */
    void pil() { ac(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); }

    @Override public void onRequestPermissionsResult(int is, String[] izinler, int[] sonuc) {
        super.onRequestPermissionsResult(is, izinler, sonuc);
        if (is == IZIN_BILDIRIM) izinSonuc();
        if (is == IZIN_KONUM) { if (konumIzni()) konumAra(); else konumVer(null, 1); }
    }

    /* Konum: yaklaşık konum yeter. Sonuç sayfaya ufukKonum(enlem, boylam, hata) ile döner; hata 1 izin yok, 2 bulunamadı. */
    boolean konumIzni() { return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED; }

    void konumBul() {
        konumBekliyor = true;
        if (konumIzni()) konumAra(); else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, IZIN_KONUM);
    }

    private void konumVer(Location k, int hata) {
        if (!konumBekliyor) return;
        konumBekliyor = false;
        js(k == null ? "window.ufukKonum && ufukKonum(0,0," + hata + ")" : "window.ufukKonum && ufukKonum(" + k.getLatitude() + "," + k.getLongitude() + ")");
    }

    @SuppressLint("MissingPermission") private void konumAra() {
        LocationManager m = getSystemService(LocationManager.class);
        Location eski = null;
        String kaynak = null;
        for (String p : new String[]{"fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER, LocationManager.PASSIVE_PROVIDER}) try {
            if (!m.getAllProviders().contains(p)) continue;
            Location l = m.getLastKnownLocation(p);
            if (l != null && (eski == null || l.getTime() > eski.getTime())) eski = l;
            if (kaynak == null && !p.equals(LocationManager.PASSIVE_PROVIDER) && m.isProviderEnabled(p)) kaynak = p;
        } catch (SecurityException e) { /* eski Android'de bu kaynak kesin konum izni ister */ }
        if (eski != null && System.currentTimeMillis() - eski.getTime() < 600000) { konumVer(eski, 0); return; }
        if (kaynak == null) { konumVer(eski, 2); return; }
        Location yedek = eski;
        CancellationSignal dur = new CancellationSignal();
        new Handler(Looper.getMainLooper()).postDelayed(() -> { dur.cancel(); konumVer(yedek, 2); }, 12000);
        try { LocationManagerCompat.getCurrentLocation(m, kaynak, dur, anaIs(), l -> konumVer(l != null ? l : yedek, 2)); }
        catch (SecurityException e) { konumVer(yedek, 2); }
    }
    private java.util.concurrent.Executor anaIs() { Handler h = new Handler(Looper.getMainLooper()); return h::post; }

    private class Pencere extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> c, FileChooserParams p) {
            if (secim != null) secim.onReceiveValue(null);
            secim = c;
            String[] t = p.getAcceptTypes();
            boolean resim = t.length > 0 && t[0].startsWith("image/");
            try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(resim ? "image/*" : "*/*"), DOSYA_SEC); return true; }
            catch (ActivityNotFoundException e) { secim = null; return false; }
        }
    }

    private class Istemci extends WebViewClient {
        private boolean bizim(Uri u) { return SITE.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(YOL); }

        @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (bizim(u) && YOL.equals(u.getPath())) return false;
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) ac(new Intent(Intent.ACTION_VIEW, u));
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!bizim(u)) return null;
            String yol = u.getPath().substring(YOL.length());
            if (yol.isEmpty()) yol = "index.html";
            Map<String, String> baslik = new HashMap<>();
            baslik.put("Cache-Control", "no-cache");
            try (InputStream g = getAssets().open("www/" + yol)) {
                byte[] veri = oku(g);
                String tur = tur(yol), aralik = null;
                for (Map.Entry<String, String> h : r.getRequestHeaders().entrySet()) if (h.getKey().equalsIgnoreCase("Range")) aralik = h.getValue();
                baslik.put("Accept-Ranges", "bytes");
                if (aralik != null && aralik.startsWith("bytes=")) {
                    String[] p = aralik.substring(6).split("-", 2);
                    int bas = p[0].isEmpty() ? 0 : Integer.parseInt(p[0]), son = p.length < 2 || p[1].isEmpty() ? veri.length - 1 : Math.min(veri.length - 1, Integer.parseInt(p[1]));
                    if (bas <= son) {
                        baslik.put("Content-Range", String.format(Locale.ROOT, "bytes %d-%d/%d", bas, son, veri.length));
                        baslik.put("Content-Length", String.valueOf(son - bas + 1));
                        return new WebResourceResponse(tur, null, 206, "Partial Content", baslik, new ByteArrayInputStream(veri, bas, son - bas + 1));
                    }
                }
                baslik.put("Content-Length", String.valueOf(veri.length));
                return new WebResourceResponse(tur, metin(tur) ? "utf-8" : null, 200, "OK", baslik, new ByteArrayInputStream(veri));
            } catch (FileNotFoundException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", baslik, new ByteArrayInputStream(new byte[0]));
            } catch (IOException | NumberFormatException e) {
                Log.e("Ufuk", yol, e);
                return new WebResourceResponse("text/plain", "utf-8", 500, "Error", baslik, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
            sayfaHazir = false;
            ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null;
            recreate();
            return true;
        }
    }

    private static byte[] oku(InputStream g) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(Math.max(1024, g.available()));
        byte[] t = new byte[16384];
        for (int n; (n = g.read(t)) > 0; ) o.write(t, 0, n);
        return o.toByteArray();
    }
    private static boolean metin(String t) { return t.startsWith("text/") || t.contains("json") || t.contains("svg"); }
    private static String tur(String y) {
        switch (y.substring(y.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": case "webmanifest": return "application/json";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "woff2": return "font/woff2";
            case "mp3": return "audio/mpeg";
            default: return "application/octet-stream";
        }
    }
}
