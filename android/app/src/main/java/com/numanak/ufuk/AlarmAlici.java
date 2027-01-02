package com.numanak.ufuk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONException;
import org.json.JSONObject;

/** Alarmlar ve bildirim düğmeleri buraya gelir. Dışarıya kapalıdır. */
public class AlarmAlici extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String is = String.valueOf(i.getAction());
        switch (is) {
            case Alarmlar.VAKIT: Alarmlar.vaktiGeldi(c); VakitWidget.yenile(c, goAsync()); break;
            case Alarmlar.TAZELE: Alarmlar.siradakiniKur(c); break;
            case Alarmlar.DENEME:
                Context d = Bildirim.dilli(c);
                try { Bildirim.ver(c, new JSONObject().put("b", d.getString(R.string.deneme)).put("m", d.getString(R.string.deneme_metin)).put("s", "vakit").put("v", 1).put("e", 2), Alarmlar.sesliMi(c)); }
                catch (JSONException e) { throw new IllegalStateException(e); }
                break;
            case Alarmlar.SUS: EzanServisi.sus(); break;
            case Alarmlar.SES_SUS: AnaEkran.sesSus(); break;
            case Alarmlar.KILDI:
                EzanServisi.kildi();
                Bildirim.sil(c);
                Alarmlar.kildi(c, i.getStringExtra("n"), i.getStringExtra("g"));
                VakitWidget.yenile(c, goAsync());
                break;
            default:
        }
    }
}
