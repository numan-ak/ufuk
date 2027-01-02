package com.numanak.ufuk;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

/** Widget'ların zemini: vaktin göğü, güneş ya da ay gerçekten olduğu yerde, kıyıda cami, altında deniz. iPhone karşılığı ios/Ortak/VakitGorunum.swift, renkler aynı. */
final class Manzara {
    private Manzara() { }

    // Sıra Vakitler.ADLAR ile aynı. Dört gök rengi, denizin üstü, denizin dibi
    private static final int[][] RENK = {
        {0xFF0B1034, 0xFF2C2B66, 0xFF7C5480, 0xFFE09A78, 0xFF1A1C48, 0xFF080C24},
        {0xFF2A5F9A, 0xFF6C9FC6, 0xFFB9CBD0, 0xFFF6D6A0, 0xFF2B5F86, 0xFF123553},
        {0xFF164F8C, 0xFF2F77AE, 0xFF69A6CB, 0xFFB4D8E4, 0xFF1B5A86, 0xFF0B3454},
        {0xFF24558C, 0xFF5D8AB0, 0xFFB5B3A8, 0xFFF4C481, 0xFF28517A, 0xFF112F4E},
        {0xFF1A2358, 0xFF54497F, 0xFFB06F83, 0xFFF7A468, 0xFF2A2654, 0xFF0D1030},
        {0xFF04071A, 0xFF0B1132, 0xFF182150, 0xFF323C74, 0xFF0D1334, 0xFF040717}
    };

    /** Widget türüne göre yerleşim: ufkun yüksekliği, caminin eni (dp), gök cisminin gezdiği aralık ve tepesi. Yazının arkasına denk gelmez. */
    enum Tur {
        KUCUK(.76f, 92, .64f, .94f, .3f), GENIS(.63f, 132, .5f, .94f, .56f), SERIT(.74f, 92, .36f, .62f, .44f);
        final float ufuk, cami, sol, sag, tepe;
        Tur(float ufuk, float cami, float sol, float sag, float tepe) { this.ufuk = ufuk; this.cami = cami; this.sol = sol; this.sag = sag; this.tepe = tepe; }
    }

    /** en, boy dp. o: bir dp'nin kaç piksel çizileceği. yol: güneşin ya da ayın aldığı yol (0..1), bilinmiyorsa eksi. */
    static Bitmap ciz(Tur t, int vakit, float yol, int en, int boy, float o, float kose) {
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(en * o)), Math.max(1, Math.round(boy * o)), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        c.scale(o, o);
        Path kirp = new Path();
        kirp.addRoundRect(new RectF(0, 0, en, boy), kose, kose, Path.Direction.CW);
        int[] r = RENK[vakit];
        boolean gece = vakit == 0 || vakit >= 4;
        float u = boy * t.ufuk;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        c.save(); c.clipRect(0, 0, en, u);
        p.setShader(new LinearGradient(0, 0, 0, u, new int[]{r[0], r[1], r[2], r[3]}, null, Shader.TileMode.CLAMP));
        c.drawPath(kirp, p);
        p.setShader(null);
        if (gece) yildizlar(c, p, en, u * .8f, vakit == 5 ? .9f : .45f);
        if (yol >= 0) {
            float x = en * (t.sol + (t.sag - t.sol) * yol), y = u - (float) Math.sin(Math.PI * yol) * u * t.tepe - 3, k = gece ? 9 : 11;
            int renk = gece ? 0xF6E3BD : 0xFFF3D0;
            p.setShader(new RadialGradient(x, y, k * 5, new int[]{(gece ? 0x4D : 0x99) << 24 | renk, renk}, new float[]{.12f, 1}, Shader.TileMode.CLAMP));
            c.drawCircle(x, y, k * 5, p);
            p.setShader(null); p.setColor(0xFF000000 | renk);
            Path cisim = new Path();
            cisim.addCircle(x, y, k, Path.Direction.CW);
            if (gece) { Path golge = new Path(); golge.addCircle(x + k * .72f, y - k * .3f, k, Path.Direction.CW); cisim.op(golge, Path.Op.DIFFERENCE); }
            c.drawPath(cisim, p);
        }
        Path cami = cami();
        Matrix m = new Matrix();
        float ce = Math.min(t.cami, en * .55f), ol = ce / 600;
        m.setScale(ol, ol); m.postTranslate(t == Tur.SERIT ? (en - ce) / 2 : en - ce - 10, u - 150 * ol + .5f);
        cami.transform(m);
        p.setColor(r[4]);
        c.drawPath(cami, p);
        c.restore();
        c.save(); c.clipRect(0, u, en, boy);
        p.setShader(new LinearGradient(0, u, 0, boy, r[4], r[5], Shader.TileMode.CLAMP));
        c.drawPath(kirp, p);
        p.setShader(new LinearGradient(0, u, 0, u + (boy - u) / 2, 0x57000000 | r[3] & 0xFFFFFF, r[3] & 0xFFFFFF, Shader.TileMode.CLAMP));
        c.drawPath(kirp, p);
        c.restore();
        return b;
    }

    /** "Bugün" widget'ının gece göğü */
    static Bitmap gece(int en, int boy, float o, float kose) {
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(en * o)), Math.max(1, Math.round(boy * o)), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        c.scale(o, o);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new LinearGradient(0, 0, 0, boy, new int[]{0xFF0A1030, 0xFF17234F, 0xFF2A3A6B}, null, Shader.TileMode.CLAMP));
        c.drawRoundRect(new RectF(0, 0, en, boy), kose, kose, p);
        p.setShader(null);
        yildizlar(c, p, en, boy, .35f);
        return b;
    }

    private static void yildizlar(Canvas c, Paint p, float en, float boy, float guc) {
        long s = 11;
        for (int i = (int) (en * boy / 620); i > 0; i--) {
            float[] r = new float[4];
            for (int k = 0; k < 4; k++) { s = s * 48271 % 2147483647; r[k] = s / 2147483647f; }
            p.setColor((int) (255 * guc * (.25f + r[3] * .6f)) << 24 | 0xFFFFFF);
            c.drawCircle(r[0] * en, r[1] * boy, (.6f + r[2] * 1.1f) / 2, p);
        }
    }

    /** Paylaşma görselindeki caminin aynısı, 600 x 150'lik kutuda. Alt yarılar denizin arkasında kalır. */
    private static Path cami() {
        Path p = new Path();
        for (float[] x : new float[][]{{118, 14, 4.5f}, {482, 14, 4.5f}, {186, 38, 4}, {414, 38, 4}}) {
            float boy = 150 - x[1], omuz = x[1] + boy * .14f, serefe = x[1] + boy * .45f, k = x[2];
            p.moveTo(x[0], x[1]); p.lineTo(x[0] + k, omuz); p.lineTo(x[0] - k, omuz); p.close();
            p.addRect(x[0] - k, omuz, x[0] + k, 150, Path.Direction.CW);
            p.addRect(x[0] - k * 1.85f, serefe, x[0] + k * 1.85f, serefe + 4.5f, Path.Direction.CW);
        }
        for (float[] x : new float[][]{{300, 74, 50, 43}, {300, 104, 84, 72}, {222, 112, 26, 22}, {378, 112, 26, 22}, {210, 126, 20, 17}, {390, 126, 20, 17}, {162, 125, 12, 10}, {186, 125, 12, 10}, {414, 125, 12, 10}, {438, 125, 12, 10}})
            p.addOval(x[0] - x[2], x[1] - x[3], x[0] + x[2], x[1] + x[3], Path.Direction.CW);
        p.addRect(250, 73, 350, 85, Path.Direction.CW); p.addRect(196, 103, 404, 153, Path.Direction.CW); p.addRect(150, 124, 450, 154, Path.Direction.CW); p.addRect(298.5f, 16, 301.5f, 34, Path.Direction.CW);
        return p;
    }
}
