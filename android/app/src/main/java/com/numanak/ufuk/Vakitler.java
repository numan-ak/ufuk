package com.numanak.ufuk;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.DateTimeException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/** Web tarafının hesapladığı 40 günlük vakitler. Uygulama yazar, widget okur (iPhone karşılığı ios/Ortak/Vakitler.swift). */
final class Vakitler {
    static final List<String> ADLAR = Arrays.asList("imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi");
    private static final DateTimeFormatter SAAT = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT);

    static final class Vakit {
        final long an; final String id, ad, kalan;
        Vakit(JSONObject x) throws JSONException {
            an = x.getLong("an"); id = x.getString("id"); ad = x.getString("ad"); kalan = x.getString("kalan");
            if (an <= 0 || !ADLAR.contains(id)) throw new JSONException("geçersiz vakit: " + x);
        }
    }

    final String yer, dil;
    final List<Vakit> liste = new ArrayList<>();
    private final ZoneId tz;

    /** Eksik ya da bozuk veri hata verir: yanlış vakit göstermektense hiç göstermemek iyidir. */
    Vakitler(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        yer = o.getString("yer"); dil = o.getString("dil");
        try { tz = ZoneId.of(o.getString("tz")); } catch (DateTimeException e) { throw new JSONException("geçersiz saat dilimi: " + e.getMessage()); }
        JSONArray l = o.getJSONArray("liste");
        for (int i = 0; i < l.length(); i++) liste.add(new Vakit(l.getJSONObject(i)));
        if (liste.isEmpty()) throw new JSONException("liste boş");
        liste.sort((a, b) -> Long.compare(a.an, b.an));
    }

    /** Sıradaki vaktin yeri, kalmadıysa -1 */
    int sonraki(long an) {
        for (int i = 0; i < liste.size(); i++) if (liste.get(i).an > an) return i;
        return -1;
    }

    /** Sıradaki vaktin gününe ait altı vakit */
    List<Vakit> gun(int i) {
        int bas = i;
        while (bas > 0 && !liste.get(bas).id.equals("imsak")) bas--;
        if (!liste.get(bas).id.equals("imsak")) bas = i;
        return liste.subList(bas, Math.min(bas + 6, liste.size()));
    }

    /** Gündüz güneşin, gece ayın ufuktan ufuğa aldığı yol (0..1), bilinmiyorsa -1 */
    float yol(long an) {
        Vakit once = null;
        for (Vakit v : liste) {
            if (!v.id.equals("gunes") && !v.id.equals("aksam")) continue;
            if (v.an > an) return once == null ? -1 : (an - once.an) / (float) (v.an - once.an);
            once = v;
        }
        return -1;
    }

    /** Takibin günü imsakta başlar: gece yarısından sonra kılınan yatsı bir önceki güne yazılır. */
    String takipGunu(long an) {
        long b = an;
        for (Vakit v : liste) { if (v.an > an) break; if (v.id.equals("imsak")) b = v.an; }
        return DateTimeFormatter.ISO_LOCAL_DATE.format(Instant.ofEpochMilli(b).atZone(tz));
    }

    /** Son girmiş namaz. Güneş doğduktan öğleye kadar sabahtır. Bilinmiyorsa null */
    String sonNamaz(long an) {
        String s = null;
        for (Vakit v : liste) { if (v.an > an) break; if (Bugun.SIRA.contains(v.id)) s = v.id; }
        return s;
    }

    /** Telefonun değil, yerin saatiyle */
    String saat(Vakit v) { return SAAT.format(Instant.ofEpochMilli(v.an).atZone(tz)); }
}
