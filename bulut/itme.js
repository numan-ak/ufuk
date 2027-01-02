// Web Push: içerik şifreleme (RFC 8291) ve gönderen kimliği (RFC 8292), yalnızca WebCrypto ile.
const K = crypto.subtle, yazi = new TextEncoder();
const EC = { name: 'ECDH', namedCurve: 'P-256' }, IMZA = { name: 'ECDSA', namedCurve: 'P-256' };
export const kodla = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const coz = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), k => k.charCodeAt(0));
const birles = (...p) => new Uint8Array(p.flatMap(x => [...x]));

export async function anahtarUret() {
  const c = await K.generateKey(IMZA, true, ['sign', 'verify']);
  return { acik: kodla(await K.exportKey('raw', c.publicKey)), gizli: await K.exportKey('jwk', c.privateKey) };
}

async function hkdf(tuz, girdi, bilgi, uzunluk) {
  const k = await K.importKey('raw', girdi, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await K.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: tuz, info: bilgi }, k, uzunluk * 8));
}

export async function sifrele(metin, { p256dh, auth }) {
  const alici = coz(p256dh), tuz = crypto.getRandomValues(new Uint8Array(16));
  const c = await K.generateKey(EC, true, ['deriveBits']);
  const acik = new Uint8Array(await K.exportKey('raw', c.publicKey));
  const ortak = new Uint8Array(await K.deriveBits({ name: 'ECDH', public: await K.importKey('raw', alici, EC, false, []) }, c.privateKey, 256));
  const ikm = await hkdf(coz(auth), ortak, birles(yazi.encode('WebPush: info\0'), alici, acik), 32);
  const cek = await hkdf(tuz, ikm, yazi.encode('Content-Encoding: aes128gcm\0'), 16);
  const iv = await hkdf(tuz, ikm, yazi.encode('Content-Encoding: nonce\0'), 12);
  const k = await K.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const govde = new Uint8Array(await K.encrypt({ name: 'AES-GCM', iv }, k, birles(yazi.encode(metin), [2])));
  return birles(tuz, [0, 0, 16, 0, acik.length], acik, govde);
}

export async function kimlikBasligi(adres, konu, anahtar) {
  const k = await K.importKey('jwk', anahtar.gizli, IMZA, false, ['sign']);
  const p = o => kodla(yazi.encode(JSON.stringify(o)));
  const ilk = p({ typ: 'JWT', alg: 'ES256' }) + '.' + p({ aud: new URL(adres).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: konu });
  return `vapid t=${ilk}.${kodla(await K.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, yazi.encode(ilk)))}, k=${anahtar.acik}`;
}

/** Bildirimi gönderir, itme servisinin durum kodunu döndürür (ulaşılamazsa 0). */
export async function it(abonelik, icerik, konu, anahtar) {
  let body;
  try { body = await sifrele(JSON.stringify(icerik), abonelik.keys); } catch { return 400; } // alıcının anahtarı bozuk: kayıt sonunda silinsin
  const headers = { Authorization: await kimlikBasligi(abonelik.endpoint, konu, anahtar), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '600', Urgency: 'high' };
  try {
    const r = await fetch(abonelik.endpoint, { method: 'POST', headers, body, redirect: 'manual', signal: AbortSignal.timeout(10000) });
    await r.body?.cancel();
    return r.status;
  } catch { return 0; }
}
