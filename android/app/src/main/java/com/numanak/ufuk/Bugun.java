package com.numanak.ufuk;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** "Bugün" widget'ının verisi: metinleri ve ağacın resmini web tarafı hazırlar (iPhone karşılığı ios/Ortak/Bugun.swift). */
final class Bugun {
    static final List<String> SIRA = Arrays.asList("imsak", "ogle", "ikindi", "aksam", "yatsi");
    private final JSONObject o;
    final String baslik, sunnetBaslik;

    Bugun(String json) throws JSONException {
        o = new JSONObject(json);
        baslik = o.getString("baslik"); sunnetBaslik = o.getString("sunnetBaslik");
        o.getString("gun"); o.getJSONArray("kilinan"); o.getJSONObject("sunnet");
        for (String k : new String[]{"ad", "dugme", "bitti"}) for (String n : SIRA) o.getJSONObject(k).getString(n);
    }

    String metin(String tur, String namaz) { return o.optJSONObject(tur).optString(namaz); }
    String sunnet(String gun) { return o.optJSONObject("sunnet").optString(gun); }
    Bitmap agac() {
        byte[] b = Base64.decode(o.optString("agac"), Base64.DEFAULT);
        return BitmapFactory.decodeByteArray(b, 0, b.length);
    }

    /** Uygulamada işaretlenenler ve bildirimden ya da widget'tan yeni gelenler */
    Set<String> kilinan(Context c, String gun) {
        Set<String> s = new HashSet<>();
        JSONArray l = o.optJSONArray("kilinan");
        if (gun.equals(o.optString("gun"))) for (int i = 0; i < l.length(); i++) s.add(l.optString(i));
        s.addAll(Alarmlar.kildiBak(c, gun));
        s.retainAll(SIRA);
        return s;
    }
}
