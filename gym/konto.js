/* Vice Gym: Konto und Cloud (Firebase Firestore, dieselben Regeln wie bei WuzlkingZ).
   Aus Name und Passwort werden am Handy zwei Dinge berechnet: der Ort des Dokuments und der Schlüssel dazu.
   Das Passwort verlässt das Handy nie, und in der Cloud liegen die Daten nur verschlüsselt. */
const RUNDEN = 300000;
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const nameNorm = n => n.trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase();

async function kontoAbleiten(projekt, name, passwort) {
  const enc = new TextEncoder(), roh = await crypto.subtle.importKey('raw', enc.encode(passwort.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', iterations: RUNDEN, salt: enc.encode(`vicegym|1|${projekt}|${nameNorm(name)}`) }, roh, 512));
  return { doc: 'vicegym-' + [...bits.subarray(0, 20)].map(x => x.toString(16).padStart(2, '0')).join(''), schluessel: b64(bits.subarray(32, 64)) };
}
const strom = async (u8, s) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
const aes = (schluessel, wozu) => crypto.subtle.importKey('raw', unb64(schluessel), 'AES-GCM', false, [wozu]);
async function verschluesseln(daten, schluessel) {
  let klar = new TextEncoder().encode(JSON.stringify(daten)), z = 0;
  if (typeof CompressionStream !== 'undefined') { klar = await strom(klar, new CompressionStream('gzip')); z = 1; }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return JSON.stringify({ v: 1, z, iv: b64(iv), c: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(schluessel, 'encrypt'), klar))) });
}
async function entschluesseln(paket, schluessel) {
  const p = JSON.parse(paket);
  let klar = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p.iv) }, await aes(schluessel, 'decrypt'), unb64(p.c)));
  if (p.z) klar = await strom(klar, new DecompressionStream('gzip'));
  return JSON.parse(new TextDecoder().decode(klar));
}

/* Firestore: ein Dokument lesen und nur dann schreiben, wenn es seither niemand geändert hat */
const Ablage = {
  url(srv, doc) { const e = encodeURIComponent; return `https://firestore.googleapis.com/v1/projects/${e(srv.p)}/databases/(default)/documents/ligen/${e(doc)}?key=${e(srv.k)}`; },
  async lesen(srv, doc) {
    const r = await fetch(this.url(srv, doc), { cache: 'no-store' });
    if (r.status === 404) {
      const f = await fehlerVon(r); if (/database|project/i.test(f.message) && !/document/i.test(f.message)) throw f; // falsche Projekt-ID ist kein leeres Konto
      return { json: null, zeit: null };
    }
    if (!r.ok) throw await fehlerVon(r);
    const j = await r.json();
    return { json: j.fields && j.fields.json ? j.fields.json.stringValue : null, zeit: j.updateTime };
  },
  async schreiben(srv, doc, json, zeit) {
    const pre = zeit ? 'currentDocument.updateTime=' + encodeURIComponent(zeit) : 'currentDocument.exists=false';
    const r = await fetch(this.url(srv, doc) + '&' + pre, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { json: { stringValue: json }, updated: { stringValue: new Date().toISOString() } } }) });
    if (!r.ok) throw await fehlerVon(r);
  },
  /* Lesen, ändern, schreiben. Kommt jemand dazwischen, wird mit dem neuen Stand wiederholt. aendere() gibt null zurück, wenn nichts zu schreiben ist. */
  async aendern(srv, doc, aendere) {
    for (let i = 0; i < 6; i++) {
      const { json, zeit } = await this.lesen(srv, doc), neu = await aendere(json);
      if (neu == null) return;
      try { return await this.schreiben(srv, doc, neu, zeit); }
      catch (e) { if (!e.konflikt) throw e; await new Promise(r => setTimeout(r, 200 * (i + 1) + Math.random() * 200)); }
    }
    throw new Error('Gerade schreiben mehrere Geräte gleichzeitig. Es wird später noch einmal versucht.');
  },
};
async function fehlerVon(r) {
  let j = {}; try { j = await r.json(); } catch (e) { }
  const st = j.error && j.error.status || '', e = new Error(j.error && j.error.message || 'HTTP ' + r.status);
  e.konflikt = st === 'FAILED_PRECONDITION' || st === 'ALREADY_EXISTS' || r.status === 409;
  return e;
}
const zufallsCode = n => { const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), x => abc[x % abc.length]).join(''); };

/* Einladungslink: enthält die Cloud-Verbindung und auf Wunsch die Crew, nie ein Konto */
const linkBauen = (basis, o) => basis + '#einladung=' + encodeURIComponent(btoa(JSON.stringify(o)));
function linkLesen(t) {
  try {
    const o = JSON.parse(atob(decodeURIComponent(String(t).match(/#einladung=([^\s#&]+)/)[1])));
    if ([o.p, o.k].every(x => typeof x === 'string' && x && x.length < 200) && (o.c == null || /^vicecrew-[a-z0-9]{20}$/.test(o.c))) return { p: o.p, k: o.k, c: o.c || null };
  } catch (e) { }
  return null;
}
if (typeof module !== 'undefined') module.exports = { kontoAbleiten, verschluesseln, entschluesseln, Ablage, linkBauen, linkLesen, zufallsCode };
