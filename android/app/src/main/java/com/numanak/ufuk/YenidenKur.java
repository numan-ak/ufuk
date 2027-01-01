package com.numanak.ufuk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Telefon yeniden başlayınca, uygulama güncellenince ya da saat değişince alarmlar silinir, yeniden kurulur. Widget da baştan çizilir. */
public class YenidenKur extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Alarmlar.saatDegisti(c); Alarmlar.siradakiniKur(c); VakitWidget.yenile(c, goAsync()); }
}
