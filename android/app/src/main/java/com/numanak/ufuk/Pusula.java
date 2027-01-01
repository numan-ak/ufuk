package com.numanak.ufuk;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import java.util.Locale;
import java.util.function.Consumer;

/**
 * Pusulayı telefonun sensöründen okur. Sayfanın kendi yön olayı bazı telefonlarda hiç gelmiyor.
 * Önce birleşik sensör denenir, yoksa ya da susarsa ivmeölçer ile manyetik sensörden hesaplanır.
 */
final class Pusula implements SensorEventListener {
    private static final long SUSTU = 1500, ARA = 50;
    private final SensorManager m;
    private final Consumer<String> js;
    private final Handler el = new Handler(Looper.getMainLooper());
    private final float[] r = new float[9], ivme = new float[3], alan = new float[3];
    private boolean istendi, onde = true, calisiyor, ham, geldi, ivmeVar, alanVar;
    private int guven = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private long son;

    Pusula(Context c, Consumer<String> js) { m = c.getSystemService(SensorManager.class); this.js = js; }

    /** Manyetik sensör yoksa kuzey bilinemez. */
    boolean var() { return m.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) != null; }
    void iste(boolean ac) { istendi = ac; bak(); }
    void onde(boolean v) { onde = v; bak(); }

    private void bak() {
        boolean olsun = istendi && onde && var();
        if (olsun == calisiyor) return;
        calisiyor = olsun;
        el.removeCallbacksAndMessages(null);
        m.unregisterListener(this);
        if (!olsun) return;
        ham = false; geldi = false; ivmeVar = false; alanVar = false;
        m.registerListener(this, m.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD), SensorManager.SENSOR_DELAY_GAME);
        Sensor s = m.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (s == null) s = m.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        if (s == null || !m.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME)) { hamOku(); return; }
        el.postDelayed(() -> { if (!geldi) hamOku(); }, SUSTU);
    }
    private void hamOku() { ham = true; m.registerListener(this, m.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), SensorManager.SENSOR_DELAY_GAME); }

    @Override public void onAccuracyChanged(Sensor s, int a) { if (s.getType() == Sensor.TYPE_MAGNETIC_FIELD) guven = a; }

    @Override public void onSensorChanged(SensorEvent e) {
        switch (e.sensor.getType()) {
            case Sensor.TYPE_ACCELEROMETER: suz(ivme, e.values, ivmeVar); ivmeVar = true; break;
            case Sensor.TYPE_MAGNETIC_FIELD: suz(alan, e.values, alanVar); alanVar = true; break;
            default:
                if (ham) return;
                geldi = true;
                try { SensorManager.getRotationMatrixFromVector(r, e.values); }
                catch (IllegalArgumentException x) { float[] v = new float[4]; System.arraycopy(e.values, 0, v, 0, 4); SensorManager.getRotationMatrixFromVector(r, v); } // bazı telefonlar fazladan değer yollar
                ver();
                return;
        }
        if (ham && ivmeVar && alanVar && SensorManager.getRotationMatrix(r, null, ivme, alan)) ver();
    }
    private static void suz(float[] a, float[] y, boolean var) { for (int i = 0; i < 3; i++) a[i] = var ? a[i] + .15f * (y[i] - a[i]) : y[i]; }

    private void ver() {
        long an = SystemClock.elapsedRealtime();
        if (an - son < ARA) return;
        son = an;
        js.accept(String.format(Locale.ROOT, "window.ufukPusula&&ufukPusula(%.1f,%d)", yon(r), guven <= SensorManager.SENSOR_STATUS_UNRELIABLE ? -1 : guven == SensorManager.SENSOR_STATUS_ACCURACY_LOW ? 30 : 10));
    }

    /** Yatık telefonda üst kenarın, dik tutulanda arka yüzün baktığı yön (js/kible.js telefonYonu ile aynı). */
    static double yon(float[] r) {
        double t = Math.min(1, Math.max(0, (Math.abs(r[7]) - .6) / .3)), w = t * t * (3 - 2 * t);
        double x = r[1] * (1 - w) - r[2] * w, y = r[4] * (1 - w) - r[5] * w;
        return (Math.toDegrees(Math.atan2(x, y)) + 360) % 360;
    }
}
