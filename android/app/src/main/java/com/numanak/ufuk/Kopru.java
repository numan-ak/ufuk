package com.numanak.ufuk;

import android.webkit.JavascriptInterface;

/** public/js/android.js bu yöntemleri çağırır. Yalnızca uygulamanın kendi sayfası yüklenebildiği için dış sayfalar ulaşamaz. */
@SuppressWarnings("unused")
final class Kopru {
    private final AnaEkran e;
    Kopru(AnaEkran e) { this.e = e; }

    @JavascriptInterface public void hazir() { e.runOnUiThread(e::hazir); }
    @JavascriptInterface public void cubuk(boolean aydin) { e.runOnUiThread(() -> e.cubuk(aydin)); }
    @JavascriptInterface public void ekranAcik(boolean acik) { e.runOnUiThread(() -> e.ekranAcik(acik)); }
    @JavascriptInterface public void arkada(boolean ses) { e.runOnUiThread(() -> e.arkada(ses)); }

    @JavascriptInterface public void pusula(boolean ac) { e.runOnUiThread(() -> e.pusula.iste(ac)); }
    @JavascriptInterface public boolean pusulaVar() { return e.pusula.var(); }

    @JavascriptInterface public void konum() { e.runOnUiThread(e::konumBul); }
    @JavascriptInterface public boolean konumIzni() { return e.konumIzni(); }

    @JavascriptInterface public void paylas(String baslik, String metin) { e.runOnUiThread(() -> e.paylas(baslik, metin)); }
    @JavascriptInterface public void paylasDosya(String ad, String tur, String veri) { e.paylasDosya(ad, tur, veri); }
    @JavascriptInterface public void kaydet(String ad, String tur, String veri) { e.runOnUiThread(() -> e.kaydet(ad, tur, veri)); }

    @JavascriptInterface public String izin() { return e.izin(); }
    @JavascriptInterface public void izinIste() { e.runOnUiThread(e::izinIste); }
    @JavascriptInterface public void ayarlar() { e.runOnUiThread(e::ayarlar); }
    @JavascriptInterface public boolean kesin() { return Alarmlar.kesin(e); }
    @JavascriptInterface public void kesinIste() { e.runOnUiThread(e::kesinIste); }

    @JavascriptInterface public void pil() { e.runOnUiThread(e::pil); }

    @JavascriptInterface public void kur(String plan) { Alarmlar.kur(e.getApplicationContext(), plan); }
    @JavascriptInterface public void kapat() { Alarmlar.kapat(e.getApplicationContext()); }
    /** Ezan sesli mi okunacak, yoksa telefon sessizde mi? */
    @JavascriptInterface public boolean dene() { Alarmlar.dene(e.getApplicationContext()); return Alarmlar.sesliMi(e); }
    @JavascriptInterface public void sus() { EzanServisi.sus(); }
    @JavascriptInterface public boolean caliyor() { return EzanServisi.caliyor(); }
    @JavascriptInterface public String kildiAl() { return Alarmlar.kildiAl(e); }
    @JavascriptInterface public boolean sessizde() { return Alarmlar.ayar(e).getBoolean("sessizde", false); }
    @JavascriptInterface public void sessizde(boolean v) { Alarmlar.ayar(e).edit().putBoolean("sessizde", v).apply(); }

    /** Ana ekran widget'ının verisi: {yer, tz, dil, liste:[{an, id, ad, kalan}]} */
    @JavascriptInterface public void widget(String json) { VakitWidget.yaz(e, json); }
    /** "Bugün" widget'ının verisi: kılınanlar, günün sünneti, ağacın resmi */
    @JavascriptInterface public void bugun(String json) { VakitWidget.bugunYaz(e, json); }
    /** Telefon uygulama içinden widget eklemeye izin veriyor mu? */
    @JavascriptInterface public boolean widgetVar() { return VakitWidget.eklenir(e); }
    @JavascriptInterface public void widgetEkle(boolean bugun) { e.runOnUiThread(() -> VakitWidget.ekle(e, bugun)); }
}
