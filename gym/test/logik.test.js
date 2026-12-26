// Start: node --test gym/test/*.test.js
const { test } = require('node:test'), A = require('node:assert');
const L = require('../logik.js');
let n = 0;
const e = (d, k, tag, o = {}) => { const id = o.id || 'e' + n++; d.items[id] = { id, k, u: tag, tag, min: 45, ...(k === 'train' ? { ex: [] } : {}), ...o }; return id; };
const start = (ab, ziel = {}) => { const d = L.leer(); d.items.profil = { id: 'profil', k: 'profil', u: ab, name: 'Test', seit: ab }; d.items.z = { id: 'z', k: 'ziel', u: ab, ab: L.montag(ab), ...L.STANDARD_ZIEL, ...ziel }; return d; };
const MO = '2026-01-05';
const volleWoche = (d, w) => { e(d, 'train', w); e(d, 'train', L.tagPlus(w, 2)); e(d, 'cardio', L.tagPlus(w, 3)); [0, 1, 4].forEach(i => e(d, 'med', L.tagPlus(w, i), { min: 10 })); };

test('Datum über Zeitumstellung, Schaltjahr und Jahreswechsel', () => {
  A.equal(L.tagPlus('2026-03-28', 2), '2026-03-30'); A.equal(L.tagPlus('2026-10-24', 2), '2026-10-26');
  A.equal(L.tagPlus('2028-02-28', 1), '2028-02-29'); A.equal(L.montag('2027-01-01'), '2026-12-28'); A.equal(L.montag(MO), MO); A.equal(L.montag('2026-01-11'), MO);
  A.ok(!L.tagOk('2026-02-30')); A.ok(!L.tagOk('x'));
});
test('Jede Übung in den Plänen gibt es, Kennungen sind eindeutig', () => {
  const ids = L.UEBUNGEN.map(u => u.id); A.equal(new Set(ids).size, ids.length);
  L.PLAENE.forEach(p => p.ex.forEach(([i]) => A.ok(ids.includes(i), i)));
});
test('Variable Ziele: 2 bis 3 Trainings', () => {
  const d = start(MO); e(d, 'train', MO);
  let r = L.auswerten(d, '2026-01-07'); A.equal(r.woche.ok, false); A.equal(r.naechste.fehlt > 0, true);
  volleWoche(d, MO); // insgesamt 3 Trainings: Ziel und Bonus
  r = L.auswerten(d, '2026-01-10'); A.equal(r.woche.ok, true); A.equal(r.woche.an.train, 3); A.equal(r.serie, 1); A.equal(r.sterne, 0); A.equal(r.naechste, null);
});
test('Neue Ziele ändern alte Wochen nicht', () => {
  const d = start(MO); volleWoche(d, MO);
  d.items.z2 = { id: 'z2', k: 'ziel', u: 'x', ab: '2026-01-12', train: [5, 5], cardio: [0, 0], med: [0, 0] };
  const r = L.auswerten(d, '2026-01-14'); A.equal(r.wochen[0].ok, true); A.deepEqual(r.woche.z.train, [5, 5]); A.equal(r.serie, 1);
});
test('Serie: laufende Woche bricht nicht, verpasste schon, Pause ist neutral', () => {
  const d = start(MO); volleWoche(d, MO); volleWoche(d, '2026-01-12');
  A.equal(L.auswerten(d, '2026-01-20').serie, 2);
  A.equal(L.auswerten(d, '2026-01-27').serie, 0); A.equal(L.auswerten(d, '2026-01-27').besteSerie, 2);
  d.items.p = { id: 'p', k: 'pause', u: 'x', von: '2026-01-19', bis: '2026-01-25' };
  A.equal(L.auswerten(d, '2026-01-27').serie, 2);
});
test('Werte steigen durch Aktivität, sinken nach der Schonfrist, nicht in der Pause', () => {
  const d = start(MO); for (let i = 0; i < 6; i++) e(d, 'train', L.tagPlus(MO, i * 3));
  const letzt = L.tagPlus(MO, 15), w = t => L.auswerten(d, t).werte.train, oben = w(letzt);
  A.ok(oben > 30); A.equal(w(L.tagPlus(letzt, L.schonfrist(2))), oben);
  const spaeter = w(L.tagPlus(letzt, 20)); A.ok(spaeter < oben); A.ok(w(L.tagPlus(letzt, 900)) >= 5);
  d.items.p = { id: 'p', k: 'pause', u: 'x', von: L.tagPlus(letzt, 1), bis: null }; A.equal(w(L.tagPlus(letzt, 20)), oben); A.equal(L.auswerten(d, L.tagPlus(letzt, 20)).sterne, 0);
});
test('Werte bleiben zwischen 0 und 100', () => {
  const d = start(MO); for (let i = 0; i < 400; i++) { e(d, 'train', L.tagPlus(MO, i), { min: 200 }); e(d, 'med', L.tagPlus(MO, i), { min: 200 }); }
  const r = L.auswerten(d, L.tagPlus(MO, 399)); A.ok(r.werte.train <= 100 && r.werte.train > 90); A.ok(r.level > 20);
});
test('Rekorde: erst ab dem zweiten Mal, nur bei Verbesserung', () => {
  const d = start(MO), b = (tag, s) => e(d, 'train', tag, { ex: [{ e: 'bankdruecken', s }, { e: 'plank', s: [[0, 60]] }] });
  const a1 = b(MO, [[60, 8], [60, 8]]), a2 = b('2026-01-07', [[62.5, 8]]), a3 = b('2026-01-09', [[60, 8]]);
  const r = L.auswerten(d, '2026-01-10'); A.equal(r.rekorde[a1], undefined); A.equal(r.rekorde[a2].length, 1); A.deepEqual(r.rekorde[a2][0].satz, [62.5, 8]); A.equal(r.rekorde[a3], undefined);
  A.equal(r.verlauf.bankdruecken.eintraege.length, 3); A.ok(L.satzWert('b', [0, 11]) > L.satzWert('b', [0, 10])); A.ok(L.satzWert('b', [10, 10]) > L.satzWert('b', [0, 10]));
});
test('Sterne steigen, je länger nichts passiert', () => {
  const d = start(MO); A.equal(L.auswerten(d, MO).sterne <= 1, true); A.equal(L.auswerten(d, '2026-01-11').sterne, 5);
  A.ok(L.auswerten(d, '2026-01-08').sterne > L.auswerten(d, MO).sterne);
});
test('Level und XP-Schwellen passen zusammen', () => {
  for (let l = 1; l < 60; l++) { A.equal(L.levelVon(L.xpFuer(l)), l); if (l > 1) A.equal(L.levelVon(L.xpFuer(l) - 1), l - 1); }
});
test('Der dritte Eintrag derselben Art am Tag bringt keine XP mehr', () => {
  const d = start(MO); const ids = [1, 2, 3].map(() => e(d, 'med', MO, { min: 5 })); const r = L.auswerten(d, MO);
  A.equal(r.xpJe[ids[0]], 60); A.equal(r.xpJe[ids[2]], 0);
});
test('Missionen: drei pro Woche, gleichbleibend, ohne abgewählte Arten', () => {
  const z = { train: [2, 2], cardio: [0, 0], med: [0, 0] };
  for (let i = 0; i < 60; i++) { const w = L.tagPlus(MO, i * 7), m = L.missionenFuer(w, z); A.equal(m.length, 3); A.deepEqual(m, L.missionenFuer(w, z)); A.ok(m.every(x => !['cardio', 'med'].includes(x.br))); }
  A.ok(new Set(Array.from({ length: 30 }, (_, i) => L.missionenFuer(L.tagPlus(MO, i * 7), L.STANDARD_ZIEL).map(x => x.id).join())).size > 15);
});
test('Zusammenführen: neuer Stand gewinnt, Reihenfolge egal, Gelöschtes bleibt gelöscht', () => {
  const a = L.leer(), b = L.leer(); a.items.x = { id: 'x', k: 'kg', u: '1', tag: MO, kg: 80 }; b.items.x = { id: 'x', k: 'kg', u: '2', x: 1 }; b.items.y = { id: 'y', k: 'kg', u: '1', tag: MO, kg: 81 };
  const m = L.mischen(a, b); A.equal(m.items.x.x, 1); A.ok(m.items.y); A.ok(L.gleich(m, L.mischen(b, a))); A.ok(!L.gleich(a, m)); A.ok(L.gleich(m, L.mischen(m, a)));
});
test('Prüfung weist kaputte und fremde Daten ab', () => {
  const d = start(MO); e(d, 'train', MO, { ex: [{ e: 'plank', s: [[0, 30]] }] }); L.pruefen(JSON.parse(JSON.stringify(d)));
  A.throws(() => L.pruefen({ players: [] })); A.throws(() => L.pruefen(null));
  A.ok(!L.eintragOk({ id: 'a"><b', k: 'kg', u: '1', tag: MO, kg: 80 })); A.ok(!L.eintragOk({ id: 'a', k: 'kg', u: '1', tag: MO, kg: '80' })); A.ok(!L.eintragOk({ id: 'a', k: 'med', u: '1', tag: '<img>', min: 3 }));
});
test('Nachgetragenes vor dem Start zählt, Zukunft nicht', () => {
  const d = start('2026-01-14'); e(d, 'train', MO); e(d, 'train', '2026-02-01');
  const r = L.auswerten(d, '2026-01-14'); A.equal(r.beginn, MO); A.equal(r.alle.length, 1);
});
test('Leere Daten stürzen nicht ab', () => { const r = L.auswerten(L.leer(), MO); A.equal(r.level, 1); A.equal(r.wochen.length, 1); });
test('Gewicht: 7-Tage-Mittel', () => {
  const d = L.leer(); e(d, 'kg', MO, { kg: 80 }); e(d, 'kg', '2026-01-06', { kg: 82 }); e(d, 'kg', '2026-01-20', { kg: 79 });
  A.deepEqual(L.gewichtKurve(d).map(x => x.mittel), [80, 81, 79]);
});
test('Kalender: erster Termin auf dem richtigen Tag, auch über Mitternacht', () => {
  const s = L.kalender([{ a: 'train', titel: 'Training', tage: [4, 1], zeit: '23:30', min: 60 }, { a: 'med', titel: 'x', tage: [], zeit: '07:00', min: 10 }], MO);
  A.match(s, /DTSTART:20260106T233000/); A.match(s, /DTEND:20260107T003000/); A.match(s, /BYDAY=TU,FR/); A.equal(s.match(/BEGIN:VEVENT/g).length, 1);
});
test('Drei Jahre Daten bleiben schnell', () => {
  const d = start('2024-01-01'); for (let w = 0; w < 156; w++) volleWoche(d, L.tagPlus('2024-01-01', w * 7));
  const t = Date.now(); const r = L.auswerten(d, '2026-12-27'); A.ok(Date.now() - t < 400, 'zu langsam: ' + (Date.now() - t)); A.equal(r.besteSerie, 156);
});
test('Wer mitten in der Woche neu anfängt, wird nicht sofort gesucht', () => {
  A.equal(L.auswerten(start('2026-01-10'), '2026-01-10').sterne, 0); A.ok(L.auswerten(start('2026-01-10'), '2026-01-17').sterne >= 3);
});
