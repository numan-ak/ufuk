// Deniz sesi: ses/deniz.mp3 varsa onu, yoksa tarayıcıda üretilen dalgaları çalar.
export function denizKur() {
  let k = null, cikis = null, sayac = null, acik = false, kayit;
  function uret() {
    const s = k.createBuffer(2, k.sampleRate * 9, k.sampleRate);
    for (let c = 0; c < 2; c++) {
      const v = s.getChannelData(c); let a = 0;
      for (let i = 0; i < v.length; i++) { a = a * .985 + (Math.random() * 2 - 1) * .015; v[i] = a * 6; }
      const n = k.sampleRate; // başı sona yedirerek dikişsiz döngü
      for (let i = 0; i < n; i++) { const t = i / n; v[v.length - n + i] = v[v.length - n + i] * (1 - t) + v[i] * t; }
    }
    [[420, .5, 9.5, 0], [900, .2, 7.3, 3], [2400, .05, 11.7, 5]].forEach(([f, g, sn, faz]) => {
      const b = k.createBufferSource(), z = k.createBiquadFilter(), y = k.createGain(), o = k.createOscillator(), m = k.createGain();
      b.buffer = s; b.loop = true; b.loopStart = 1; b.playbackRate.value = .8 + Math.random() * .3;
      z.type = 'lowpass'; z.frequency.value = f; y.gain.value = g * .55; o.frequency.value = 1 / sn; m.gain.value = g * .45;
      o.connect(m).connect(y.gain); b.connect(z).connect(y).connect(cikis); b.start(0, faz); o.start();
    });
  }
  function dondur(buf) {
    const gec = Math.min(4, buf.duration / 4);
    const cal = t => {
      const b = k.createBufferSource(), g = k.createGain(); b.buffer = buf;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + gec);
      g.gain.setValueAtTime(1, t + buf.duration - gec); g.gain.linearRampToValueAtTime(0, t + buf.duration);
      b.connect(g).connect(cikis); b.start(t);
      sayac = setTimeout(() => cal(t + buf.duration - gec), Math.max(0, (t + buf.duration - gec - k.currentTime - 1) * 1000));
    };
    cal(k.currentTime + .05);
  }
  return {
    get acik() { return acik; },
    async degistir() {
      acik = !acik;
      if (!k) {
        k = new (window.AudioContext || window.webkitAudioContext)();
        cikis = k.createGain(); cikis.gain.value = 0; cikis.connect(k.destination);
        kayit = await fetch('ses/deniz.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).then(b => b && k.decodeAudioData(b)).catch(() => null);
        kayit ? dondur(kayit) : uret();
      }
      await k.resume();
      cikis.gain.cancelScheduledValues(k.currentTime);
      cikis.gain.setTargetAtTime(acik ? .5 : 0, k.currentTime, acik ? .8 : .25);
      if (!acik) setTimeout(() => { if (!acik) k.suspend(); }, 1500);
      return acik;
    }
  };
}
