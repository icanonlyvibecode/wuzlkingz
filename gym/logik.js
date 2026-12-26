/* Vice Gym: Regeln ohne Oberfläche. Werte, XP, Wochenziele, Rekorde, Missionen, Erfolge.
   Alles wird aus den Einträgen berechnet, gespeichert werden nur die Einträge selbst.
   Läuft im Browser und in Node (siehe test/logik.test.js). */

/* ================= Datum ================= */
/* Tage sind Texte wie '2026-12-27' in Ortszeit. Gerechnet wird in UTC, damit die Zeitumstellung keinen Tag verschluckt. */
const TAG_MS = 864e5;
const zwei = n => String(n).padStart(2, '0');
const tagVon = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const zahlVon = tag => Date.parse(tag + 'T00:00:00Z') / TAG_MS;
const tagPlus = (tag, n) => new Date((zahlVon(tag) + n) * TAG_MS).toISOString().slice(0, 10);
const abstand = (a, b) => zahlVon(b) - zahlVon(a);
const wochentag = tag => (new Date(zahlVon(tag) * TAG_MS).getUTCDay() + 6) % 7; // 0 = Montag
const montag = tag => tagPlus(tag, -wochentag(tag));
const tagOk = t => typeof t === 'string' && /^\d{4}-\d\d-\d\d$/.test(t) && !isNaN(zahlVon(t)) && tagPlus(t, 0) === t;

/* ================= Übungen ================= */
/* t: w = Gewicht x Wiederholungen, b = Körpergewicht (Zusatzgewicht möglich), t = Sekunden halten */
const MUSKELN = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Beine', 'Rumpf'];
const UEBUNGEN = [
  ['bankdruecken', 'Bankdrücken', 0, 'w'], ['schraegbank', 'Schrägbankdrücken', 0, 'w'], ['kh-bank', 'Kurzhantel-Bankdrücken', 0, 'w'], ['brustpresse', 'Brustpresse', 0, 'w'], ['fliegende', 'Fliegende / Butterfly', 0, 'w'], ['liegestuetz', 'Liegestütze', 0, 'b'], ['dips', 'Dips', 0, 'b'],
  ['klimmzug', 'Klimmzüge', 1, 'b'], ['latzug', 'Latzug', 1, 'w'], ['lh-rudern', 'Langhantelrudern', 1, 'w'], ['kh-rudern', 'Kurzhantelrudern', 1, 'w'], ['kabelrudern', 'Rudern am Kabel', 1, 'w'], ['kreuzheben', 'Kreuzheben', 1, 'w'], ['rueckenstrecker', 'Rückenstrecker', 1, 'b'],
  ['schulterdruecken', 'Schulterdrücken', 2, 'w'], ['seitheben', 'Seitheben', 2, 'w'], ['face-pulls', 'Face Pulls', 2, 'w'], ['reverse-fly', 'Reverse Butterfly', 2, 'w'], ['pike', 'Pike-Liegestütze', 2, 'b'],
  ['bizeps-curls', 'Bizeps-Curls', 3, 'w'], ['hammer-curls', 'Hammer-Curls', 3, 'w'], ['trizeps-kabel', 'Trizepsdrücken am Kabel', 3, 'w'], ['trizeps-ueberkopf', 'Trizeps über Kopf', 3, 'w'], ['enge-liegestuetz', 'Enge Liegestütze', 3, 'b'],
  ['kniebeuge', 'Kniebeugen', 4, 'w'], ['beinpresse', 'Beinpresse', 4, 'w'], ['rdl', 'Rumänisches Kreuzheben', 4, 'w'], ['beinbeuger', 'Beinbeuger', 4, 'w'], ['beinstrecker', 'Beinstrecker', 4, 'w'], ['hip-thrust', 'Hip Thrust', 4, 'w'], ['wadenheben', 'Wadenheben', 4, 'w'], ['ausfallschritte', 'Ausfallschritte', 4, 'b'], ['bw-kniebeuge', 'Kniebeugen ohne Gewicht', 4, 'b'], ['bulgarisch', 'Bulgarische Kniebeugen', 4, 'b'],
  ['plank', 'Unterarmstütz (Plank)', 5, 't'], ['seitstuetz', 'Seitstütz', 5, 't'], ['crunches', 'Crunches', 5, 'b'], ['beinheben', 'Beinheben', 5, 'b'], ['kabel-crunch', 'Crunches am Kabel', 5, 'w'], ['russian-twist', 'Russian Twist', 5, 'b'], ['ab-wheel', 'Ab Wheel', 5, 'b'],
].map(([id, name, m, t]) => ({ id, name, m, t }));
const PLAENE = [
  { id: 'std-gk-a', name: 'Ganzkörper A', ex: [['kniebeuge', 3], ['bankdruecken', 3], ['lh-rudern', 3], ['schulterdruecken', 2], ['plank', 3]] },
  { id: 'std-gk-b', name: 'Ganzkörper B', ex: [['kreuzheben', 3], ['schraegbank', 3], ['latzug', 3], ['ausfallschritte', 2], ['bizeps-curls', 2]] },
  { id: 'std-ok', name: 'Oberkörper', ex: [['bankdruecken', 3], ['kabelrudern', 3], ['schulterdruecken', 3], ['latzug', 3], ['bizeps-curls', 2], ['trizeps-kabel', 2]] },
  { id: 'std-uk', name: 'Unterkörper', ex: [['kniebeuge', 3], ['rdl', 3], ['beinpresse', 3], ['beinbeuger', 2], ['wadenheben', 3]] },
  { id: 'std-zuhause', name: 'Zuhause ohne Geräte', ex: [['liegestuetz', 3], ['bw-kniebeuge', 3], ['pike', 3], ['ausfallschritte', 3], ['plank', 3], ['crunches', 3]] },
];
const CARDIO = ['Laufen', 'Radfahren', 'Gehen', 'Schwimmen', 'Crosstrainer', 'Rudern', 'Badminton', 'Fußball', 'Wandern', 'Seilspringen', 'Anderes'];
const MEDI = ['Stille', 'Atemübung', 'Geführt', 'Body-Scan', 'Gehmeditation', 'Yoga'];

/* ================= Daten ================= */
/* d.items: id -> Eintrag { id, k: Art, u: zuletzt geändert, x: 1 wenn gelöscht, ... }.
   Zusammenführen heißt: je Eintrag gewinnt der neuere Stand. So gehen Einträge von zwei Geräten nie verloren. */
const ARTEN = ['train', 'cardio', 'med'];
const leer = () => ({ v: 1, items: {} });
const STANDARD_ZIEL = { train: [2, 3], cardio: [1, 1], med: [3, 3] };
function mischen(a, b) {
  const items = { ...a.items };
  for (const [id, y] of Object.entries(b.items)) {
    const x = items[id];
    if (!x || y.u > x.u || y.u === x.u && JSON.stringify(y) > JSON.stringify(x)) items[id] = y;
  }
  return { v: 1, items };
}
function gleich(a, b) {
  const A = Object.keys(a.items), B = Object.keys(b.items);
  return A.length === B.length && A.every(id => b.items[id] && (a.items[id] === b.items[id] || a.items[id].u === b.items[id].u && JSON.stringify(a.items[id]) === JSON.stringify(b.items[id])));
}
const num = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi;
const text = (x, max) => x == null || typeof x === 'string' && x.length <= max;
const zielOk = z => Array.isArray(z) && z.length === 2 && z.every(n => Number.isInteger(n) && num(n, 0, 14)) && z[0] <= z[1];
const exOk = ex => Array.isArray(ex) && ex.length <= 60 && ex.every(e => e && typeof e.e === 'string' && Array.isArray(e.s) && e.s.length <= 60 && e.s.every(s => Array.isArray(s) && s.length === 2 && num(s[0], 0, 2000) && num(s[1], 0, 36000)));
function eintragOk(o) {
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[\w-]{1,60}$/.test(o.id) || typeof o.k !== 'string' || typeof o.u !== 'string') return false;
  if (o.x) return true;
  const zeit = tagOk(o.tag) && (o.zeit == null || /^\d\d:\d\d$/.test(o.zeit)) && text(o.note, 2000) && (o.f == null || num(o.f, 1, 5));
  switch (o.k) {
    case 'train': return zeit && num(o.min, 0, 1440) && text(o.name, 60) && exOk(o.ex);
    case 'cardio': return zeit && num(o.min, 0, 1440) && text(o.art, 40) && (o.km == null || num(o.km, 0, 2000));
    case 'med': return zeit && num(o.min, 0, 1440) && text(o.art, 40);
    case 'kg': return tagOk(o.tag) && num(o.kg, 20, 400);
    case 'pause': return tagOk(o.von) && (o.bis == null || tagOk(o.bis)) && text(o.grund, 60);
    case 'ziel': return tagOk(o.ab) && ARTEN.every(a => zielOk(o[a]));
    case 'uebung': return typeof o.name === 'string' && text(o.name, 60) && num(o.m, 0, 5) && Number.isInteger(o.m) && ['w', 'b', 't'].includes(o.t);
    case 'plan': return typeof o.name === 'string' && text(o.name, 60) && Array.isArray(o.ex) && o.ex.length <= 40 && o.ex.every(e => Array.isArray(e) && typeof e[0] === 'string' && num(e[1], 1, 20));
    case 'profil': return typeof o.name === 'string' && o.name.length <= 30;
  }
  return true; // Arten aus einer neueren App-Version bleiben unangetastet
}
/* Prüft Daten aus Datei oder Cloud. Kaputte Einträge machen die Sicherung ungültig, statt still zu verschwinden. */
function pruefen(d) {
  if (!d || d.v !== 1 || !d.items || typeof d.items !== 'object' || Array.isArray(d.items)) throw new Error('Das ist keine Vice-Gym-Sicherung.');
  for (const [id, o] of Object.entries(d.items)) if (!eintragOk(o) || o.id !== id) throw new Error('Die Daten sind beschädigt (Eintrag ' + String(id).slice(0, 30) + ').');
  return { v: 1, items: d.items };
}
const liste = (d, k) => Object.values(d.items).filter(o => o.k === k && !o.x);
const profilVon = d => { const p = d.items.profil; return p && !p.x ? p : null; };
const reihenfolge = (a, b) => a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : (a.zeit || '') < (b.zeit || '') ? -1 : (a.zeit || '') > (b.zeit || '') ? 1 : a.id < b.id ? -1 : 1;
const aktivitaeten = d => Object.values(d.items).filter(o => !o.x && ARTEN.includes(o.k)).sort(reihenfolge);
/* Ziele gelten ab ihrer Woche. Frühere Wochen behalten ihre damaligen Ziele. */
function zielFuer(ziele, woche) {
  let z = null;
  for (const o of ziele) if (o.ab <= woche && (!z || o.ab > z.ab)) z = o;
  return z || [...ziele].sort((a, b) => a.ab < b.ab ? -1 : 1)[0] || STANDARD_ZIEL;
}
const pausiert = (pausen, tag) => pausen.some(p => p.von <= tag && (!p.bis || p.bis >= tag));
const uebungenVon = d => [...UEBUNGEN, ...liste(d, 'uebung').sort((a, b) => a.name.localeCompare(b.name, 'de'))];

/* ================= Rekorde ================= */
/* Vergleichswert eines Satzes. Mit Gewicht: geschätztes Maximum nach Epley (über 12 Wiederholungen wird die Schätzung ungenau). */
function satzWert(t, [w, r]) {
  if (r <= 0) return 0;
  if (t === 't') return r;
  if (t === 'b') return (70 + w) * (1 + r / 30);
  return r === 1 ? w : w * (1 + Math.min(r, 12) / 30);
}
const besterSatz = (t, s) => s.reduce((b, x) => satzWert(t, x) > (b ? satzWert(t, b) : 0) ? x : b, null);

/* ================= Level ================= */
const xpFuer = l => 250 * (l - 1) + 50 * (l - 1) * (l - 2);
const levelVon = xp => { let l = 1; while (xpFuer(l + 1) <= xp) l++; return l; };
const RAENGE = [[1, 'Neu in der Stadt'], [3, 'Auf dem Radar'], [6, 'Gesicht am Strand'], [10, 'Eiserne Routine'], [15, 'Neon-Maschine'], [20, 'Stadtgespräch'], [27, 'Chefsache'], [35, 'Legende'], [50, 'Unantastbar']];
const rangVon = l => RAENGE.filter(r => r[0] <= l).pop()[1];

/* ================= Missionen ================= */
const verschiedene = (l, f) => new Set(l.map(f)).size;
const MISSIONEN = [
  { id: 'doppel', t: 'Zwei verschiedene Aktivitäten an einem Tag', br: null, f: l => [Math.max(0, ...[...new Set(l.map(e => e.tag))].map(t => verschiedene(l.filter(e => e.tag === t), e => e.k))), 2] },
  { id: 'tage', t: 'An 4 verschiedenen Tagen aktiv sein', br: null, f: l => [verschiedene(l, e => e.tag), 4] },
  { id: 'minuten', t: 'Insgesamt 120 Minuten sammeln', br: null, f: l => [Math.round(l.reduce((s, e) => s + e.min, 0)), 120] },
  { id: 'frueh', t: 'Einmal vor 9 Uhr aktiv sein', br: null, f: l => [l.filter(e => e.zeit && e.zeit < '09:00').length, 1] },
  { id: 'wochenende', t: 'Am Wochenende aktiv sein', br: null, f: l => [l.filter(e => wochentag(e.tag) > 4).length, 1] },
  { id: 'rekord', t: 'Bei einer Übung einen Rekord brechen', br: 'train', f: (l, x) => [l.reduce((s, e) => s + (x.rekorde[e.id] || []).length, 0), 1] },
  { id: 'abwechslung', t: 'Eine Übung machen, die 4 Wochen Pause hatte oder neu ist', br: 'train', f: (l, x) => [l.reduce((s, e) => s + (x.frisch[e.id] || 0), 0), 1] },
  { id: 'saetze', t: '30 Sätze schaffen', br: 'train', f: l => [l.reduce((s, e) => s + saetze(e), 0), 30] },
  { id: 'muskeln', t: 'Fünf Muskelgruppen trainieren', br: 'train', f: (l, x) => [new Set(l.flatMap(e => (e.ex || []).filter(q => q.s.length).map(q => (x.ueb[q.e] || {}).m))).size, 5] },
  { id: 'cardio40', t: 'Einmal 40 Minuten Cardio am Stück', br: 'cardio', f: l => [Math.max(0, ...l.filter(e => e.k === 'cardio').map(e => e.min)), 40] },
  { id: 'med15', t: 'Einmal 15 Minuten am Stück meditieren', br: 'med', f: l => [Math.max(0, ...l.filter(e => e.k === 'med').map(e => e.min)), 15] },
  { id: 'medfolge', t: 'An zwei Tagen hintereinander meditieren', br: 'med', f: l => { const T = new Set(l.filter(e => e.k === 'med').map(e => e.tag)); return [T.size ? [...T].some(t => T.has(tagPlus(t, 1))) ? 2 : 1 : 0, 2]; } },
];
const saetze = e => (e.ex || []).reduce((s, x) => s + x.s.length, 0);
/* Jede Woche drei Missionen. Die Auswahl hängt nur an der Woche, alle haben also dieselben. */
function missionenFuer(woche, ziel) {
  let h = 2166136261; const zufall = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  for (const c of woche) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return MISSIONEN.map(m => [zufall(), m]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(m => !m.br || ziel[m.br][1] > 0).slice(0, 3);
}

/* ================= Auswertung ================= */
const START_WERT = 10, BODEN = 5;
const klemm = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const ZUWACHS = {
  train: e => 6 * Math.max(klemm(e.min / 45, .5, 1.3), klemm(saetze(e) / 15, .5, 1.3)),
  cardio: e => 8 * klemm(e.min / 30, .4, 1.5),
  med: e => 5 * klemm(e.min / 10, .4, 1.5),
};
/* So viele Tage ohne Aktivität sind frei, bevor ein Wert sinkt. Hängt am eigenen Ziel. */
const schonfrist = min => Math.ceil(7 / min) + 1;
const XP = {
  train: (e, rek) => 100 + Math.min(50, saetze(e) * 2) + 25 * Math.min(3, rek),
  cardio: e => 80 + Math.min(60, Math.round(e.min)),
  med: e => 50 + Math.min(40, Math.round(e.min * 2)),
};
const XP_ZIEL = 100, XP_BONUS = 50, XP_WOCHE = 200, XP_MISSION = 75;

function auswerten(d, heute) {
  const alle = aktivitaeten(d).filter(e => e.tag <= heute), ziele = liste(d, 'ziel'), pausen = liste(d, 'pause');
  const ueb = Object.fromEntries(uebungenVon(d).map(u => [u.id, u]));
  const x = { ueb, rekorde: {}, frisch: {}, verlauf: {}, xpJe: {} };
  const werte = { train: START_WERT, cardio: START_WERT, med: START_WERT }, ruhe = { train: 0, cardio: 0, med: 0 };
  const kurve = [], wochen = []; let xp = 0;
  const p = profilVon(d), seit = p && tagOk(p.seit) && p.seit <= heute ? p.seit : heute;
  const beginn = alle.length && alle[0].tag < seit ? alle[0].tag : seit;
  const jeTag = {}; for (const e of alle) (jeTag[e.tag] = jeTag[e.tag] || []).push(e);

  for (let t = beginn; t <= heute; t = tagPlus(t, 1)) {
    const heuteDa = { train: 0, cardio: 0, med: 0 }, z = zielFuer(ziele, montag(t));
    for (const e of jeTag[t] || []) {
      if (e.k === 'train') rekordeSuchen(e, x);
      const n = ++heuteDa[e.k], v = werte[e.k];
      werte[e.k] = Math.min(100, v + ZUWACHS[e.k](e) * (n > 1 ? .5 : 1) * (1 - v / 100));
      const plus = n > 2 ? 0 : XP[e.k](e, (x.rekorde[e.id] || []).length); // ab dem dritten Eintrag derselben Art am Tag zählt er nur noch fürs Ziel
      xp += plus; x.xpJe[e.id] = plus;
    }
    const pause = pausiert(pausen, t);
    for (const a of ARTEN) {
      if (heuteDa[a]) ruhe[a] = 0;
      else if (t < heute && !pause) { // der heutige Tag ist noch nicht vorbei
        ruhe[a]++;
        if (z[a][0] > 0 && ruhe[a] > schonfrist(z[a][0])) werte[a] = Math.max(Math.min(BODEN, werte[a]), werte[a] - Math.max(.6, werte[a] * .02));
      }
    }
    kurve.push([t, werte.train, werte.cardio, werte.med]);
  }

  const dieseWoche = montag(heute); let serie = 0, besteSerie = 0;
  for (let w = montag(beginn); w <= dieseWoche; w = tagPlus(w, 7)) {
    const l = alle.filter(e => e.tag >= w && e.tag < tagPlus(w, 7)), z = zielFuer(ziele, w), an = Object.fromEntries(ARTEN.map(a => [a, l.filter(e => e.k === a).length]));
    const aktiv = ARTEN.filter(a => z[a][0] > 0), ok = aktiv.length > 0 && aktiv.every(a => an[a] >= z[a][0]);
    const pTage = [0, 1, 2, 3, 4, 5, 6].filter(i => pausiert(pausen, tagPlus(w, i))).length;
    const neutral = pTage >= 3 || w < beginn, laeuft = w === dieseWoche;
    const mis = missionenFuer(w, z).map(m => { const [hat, soll] = m.f(l, x); return { id: m.id, t: m.t, hat: Math.min(hat, soll), soll, ok: hat >= soll }; });
    let plus = 0;
    for (const a of aktiv) { if (an[a] >= z[a][0]) plus += XP_ZIEL; if (z[a][1] > z[a][0] && an[a] >= z[a][1]) plus += XP_BONUS; }
    if (ok) plus += XP_WOCHE;
    plus += mis.filter(m => m.ok).length * XP_MISSION; xp += plus;
    if (ok) serie++; else if (!neutral && !laeuft) serie = 0;
    besteSerie = Math.max(besteSerie, serie);
    wochen.push({ w, an, z, ok, neutral, laeuft, mis, xp: plus, min: l.reduce((s, e) => s + e.min, 0) });
  }

  const woche = wochen[wochen.length - 1], level = levelVon(xp), mitZiel = ARTEN.filter(a => woche.z[a][0] > 0);
  const r = { ...x, alle, werte, ruhe, kurve, wochen, woche, xp, level, rang: rangVon(level), serie, besteSerie, beginn, heute, termine: p && p.termine,
    form: mitZiel.length ? mitZiel.reduce((s, a) => s + werte[a], 0) / mitZiel.length : 0, pause: pausen.find(q => pausiert([q], heute)) || null };
  r.erfolge = ERFOLGE.map(e => { const [hat, soll] = e.f(r); return { id: e.id, n: e.n, t: e.t, hat: Math.min(hat, soll), soll, ok: hat >= soll }; });
  r.sterne = sterneVon(r); r.naechste = naechsteVon(r);
  return r;
}
function rekordeSuchen(e, x) {
  for (const q of e.ex || []) {
    const u = x.ueb[q.e], b = u && besterSatz(u.t, q.s); if (!b) continue;
    const v = x.verlauf[q.e] || (x.verlauf[q.e] = { best: null, eintraege: [] }), wert = satzWert(u.t, b), letzte = v.eintraege[v.eintraege.length - 1];
    if (!letzte || abstand(letzte.tag, e.tag) >= 28) x.frisch[e.id] = (x.frisch[e.id] || 0) + 1;
    if (v.best && wert > v.best.wert + 1e-6) (x.rekorde[e.id] = x.rekorde[e.id] || []).push({ e: q.e, satz: b, vorher: v.best.satz });
    if (!v.best || wert > v.best.wert + 1e-6) v.best = { wert, satz: b, tag: e.tag };
    v.eintraege.push({ tag: e.tag, wert, satz: b, s: q.s, id: e.id });
  }
}

/* Fahndungssterne: Je dringender das Wochenziel, desto mehr. 0 = alles im Griff. */
function sterneVon(r) {
  const rest = 7 - wochentag(r.heute), fehlt = ARTEN.map(a => Math.max(0, r.woche.z[a][0] - r.woche.an[a])), max = Math.max(...fehlt);
  if (r.pause || !max || r.beginn > r.woche.w && !r.alle.some(e => e.tag < r.woche.w)) return 0; // angebrochene erste Woche: niemand wird gleich gesucht
  const druck = max / rest, letzte = r.alle.length ? r.alle[r.alle.length - 1].tag : r.beginn, her = abstand(letzte, r.heute);
  return Math.min(5, (druck >= 1 ? 3 : druck >= .6 ? 2 : druck >= .4 ? 1 : 0) + (her >= 6 ? 2 : her >= 3 ? 1 : 0));
}
/* Was als Nächstes dran ist: was am dringendsten fehlt, sonst was für den Bonus offen ist. */
function naechsteVon(r) {
  const heuteDa = new Set(r.alle.filter(e => e.tag === r.heute).map(e => e.k)), plan = a => !!(r.termine && r.termine[a] && Array.isArray(r.termine[a].tage) && r.termine[a].tage.includes(wochentag(r.heute)));
  const L = ARTEN.map(a => { const [min, max] = r.woche.z[a], n = r.woche.an[a]; return { a, fehlt: Math.max(0, min - n), bonus: Math.max(0, max - Math.max(n, min)), heute: heuteDa.has(a), geplant: plan(a), druck: min ? Math.max(0, min - n) / min + r.ruhe[a] / (schonfrist(min) * 4) : 0 }; });
  return L.filter(x => x.fehlt).sort((p, q) => p.heute - q.heute || q.geplant - p.geplant || q.druck - p.druck)[0] || L.filter(x => x.bonus)[0] || null;
}

const anzahl = (r, k) => r.alle.filter(e => e.k === k).length;
const ERFOLGE = [
  { id: 'erster', n: 'Erster Auftrag', t: 'Trag deine erste Aktivität ein', f: r => [r.alle.length, 1] },
  { id: 'dreiklang', n: 'Dreiklang', t: 'Mach Training, Cardio und Meditation je einmal', f: r => [verschiedene(r.alle, e => e.k), 3] },
  { id: 'woche', n: 'Saubere Woche', t: 'Schaff alle Ziele einer Woche', f: r => [r.wochen.filter(w => w.ok).length, 1] },
  { id: 'serie4', n: 'Ein Monat am Stück', t: 'Schaff 4 Wochen in Serie', f: r => [r.besteSerie, 4] },
  { id: 'serie12', n: 'Drei Monate am Stück', t: 'Schaff 12 Wochen in Serie', f: r => [r.besteSerie, 12] },
  { id: 'serie26', n: 'Halbes Jahr am Stück', t: 'Schaff 26 Wochen in Serie', f: r => [r.besteSerie, 26] },
  { id: 'train10', n: 'Stammgast', t: 'Trainiere 10 Mal', f: r => [anzahl(r, 'train'), 10] },
  { id: 'train50', n: 'Eigener Spind', t: 'Trainiere 50 Mal', f: r => [anzahl(r, 'train'), 50] },
  { id: 'train150', n: 'Dir gehört der Laden', t: 'Trainiere 150 Mal', f: r => [anzahl(r, 'train'), 150] },
  { id: 'cardio10', n: 'Warmgelaufen', t: 'Mach 10 Mal Cardio', f: r => [anzahl(r, 'cardio'), 10] },
  { id: 'km100', n: 'Küstenstraße', t: 'Leg beim Cardio 100 km zurück', f: r => [Math.floor(r.alle.reduce((s, e) => s + (e.km || 0), 0)), 100] },
  { id: 'med20', n: 'Ruhepuls', t: 'Meditiere 20 Mal', f: r => [anzahl(r, 'med'), 20] },
  { id: 'med500', n: 'Stille Wasser', t: 'Sammle 500 Minuten Meditation', f: r => [Math.round(r.alle.reduce((s, e) => s + (e.k === 'med' ? e.min : 0), 0)), 500] },
  { id: 'rekord10', n: 'Schwere Geschütze', t: 'Brich 10 Übungsrekorde', f: r => [Object.values(r.rekorde).reduce((s, l) => s + l.length, 0), 10] },
  { id: 'tonnen50', n: 'Schwertransport', t: 'Beweg insgesamt 50 Tonnen', f: r => [Math.floor(r.alle.reduce((s, e) => s + tonnage(e, r.ueb), 0) / 1000), 50] },
  { id: 'comeback', n: 'Comeback', t: 'Trag nach 14 Tagen Pause wieder etwas ein', f: r => [r.alle.some((e, i) => i && abstand(r.alle[i - 1].tag, e.tag) >= 14) ? 1 : 0, 1] },
  { id: 'form75', n: 'Topform', t: 'Bring deine Form auf 75', f: r => [Math.round(r.form), 75] },
];
const tonnage = (e, ueb) => (e.ex || []).reduce((s, q) => s + ((ueb[q.e] || {}).t === 't' ? 0 : q.s.reduce((a, [w, n]) => a + w * n, 0)), 0);

/* Geglättetes Körpergewicht: Mittel der letzten 7 Tage, damit Tagesschwankungen nicht täuschen. */
function gewichtKurve(d) {
  const l = liste(d, 'kg').sort(reihenfolge);
  return l.map(o => { const f = l.filter(q => q.tag <= o.tag && abstand(q.tag, o.tag) < 7); return { id: o.id, tag: o.tag, kg: o.kg, mittel: f.reduce((s, q) => s + q.kg, 0) / f.length }; });
}

/* Kalendertermine (.ics) als Erinnerung, die auch bei geschlossener App kommt */
function kalender(termine, abTag, jetzt = new Date()) {
  const T = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], stempel = jetzt.toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = termine.filter(t => t.tage.length).map(t => {
    let s = abTag; while (!t.tage.includes(wochentag(s))) s = tagPlus(s, 1);
    const [h, m] = t.zeit.split(':').map(Number), ende = h * 60 + m + t.min, eTag = ende >= 1440 ? tagPlus(s, 1) : s, e = ende % 1440;
    return ['BEGIN:VEVENT', `UID:vicegym-${t.a}@vice-gym`, `DTSTAMP:${stempel}`, `DTSTART:${s.replace(/-/g, '')}T${zwei(h)}${zwei(m)}00`, `DTEND:${eTag.replace(/-/g, '')}T${zwei(Math.floor(e / 60))}${zwei(e % 60)}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${[...t.tage].sort().map(i => T[i]).join(',')}`, `SUMMARY:${t.titel}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t.titel}`, 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vice Gym//DE', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { tagVon, tagPlus, abstand, wochentag, montag, tagOk, MUSKELN, UEBUNGEN, PLAENE, ARTEN, STANDARD_ZIEL, leer, mischen, gleich, pruefen, eintragOk, liste, aktivitaeten, zielFuer, pausiert, satzWert, besterSatz, xpFuer, levelVon, rangVon, MISSIONEN, missionenFuer, auswerten, schonfrist, gewichtKurve, kalender, tonnage, saetze };
