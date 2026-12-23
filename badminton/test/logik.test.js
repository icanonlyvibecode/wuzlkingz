// Start: node --test badminton/test/logik.test.js
const { test } = require('node:test'), A = require('node:assert');
const L = require('../logik.js');
const T0 = '2026-01-01T10:00:00Z';
function start(n, mode) {
  const d = L.leer(), ids = [];
  for (let i = 0; i < n; i++) { ids.push('p' + i); L.anwenden(d, { t: 'spielerNeu', p: { id: 'p' + i, name: 'S' + i } }); }
  L.anwenden(d, { t: 'jetzt', mode, ids, at: T0 }); return d;
}
test('Anzahl der Spiele', () => {
  A.deepEqual([4, 5, 6, 7, 8].map(n => L.spielplan(2, n).length), [3, 15, 45, 105, 210]);
  A.deepEqual([2, 4, 5, 6].map(n => L.spielplan(1, n).length), [1, 6, 10, 15]);
});
test('jede Begegnung genau einmal, alle gleich oft, kurze Pausen', () => {
  for (const [m, ns] of [[2, [4, 5, 6, 7, 8]], [1, [2, 3, 4, 5, 6]]]) for (const n of ns) {
    const p = L.spielplan(m, n), key = g => [g.a, g.b].map(t => [...t].sort().join('+')).sort().join('|');
    A.equal(new Set(p.map(key)).size, p.length);
    const c = Array(n).fill(0), pause = Array(n).fill(0); let maxP = 0, maxD = 0;
    for (const g of p) { for (let i = 0; i < n; i++) if ([...g.a, ...g.b].includes(i)) { c[i]++; pause[i] = 0; } else maxP = Math.max(maxP, ++pause[i]); maxD = Math.max(maxD, Math.max(...c) - Math.min(...c)); }
    A.equal(new Set(c).size, 1);
    console.log(`Modus ${m}, ${n} Spieler: ${p.length} Spiele, längste Pause ${maxP}, größter Unterschied ${maxD}`);
    if (m === 2 && n <= 6) { A.ok(maxP <= 2, 'Pause ' + maxP); A.ok(maxD <= 2); }
  }
});
test('5 Spieler: nach 5 Spielen hat jeder mit jedem gespielt', () => {
  const s = new Set(L.spielplan(2, 5).slice(0, 5).flatMap(g => [g.a, g.b].map(t => [...t].sort().join())));
  A.equal(s.size, 10);
});
test('Punkteregeln', () => {
  for (const s of [[21, 19], [21, 0], [22, 20], [25, 23]]) A.ok(L.gueltig(21, s), s.join());
  for (const s of [[21, 20], [22, 19], [20, 18], [21, 21]]) A.ok(!L.gueltig(21, s), s.join());
  for (const s of [[7, 5], [6, 8], [9, 7]]) A.ok(L.gueltig(7, s), s.join());
  for (const s of [[7, 6], [8, 5], [21, 10]]) A.ok(!L.gueltig(7, s), s.join());
});
test('nach dem letzten Spiel startet die nächste Runde, Löschen nimmt sie zurück', () => {
  const d = start(4, 2), r = L.aktuelleRunde(d);
  for (let i = 0; i < 3; i++) L.anwenden(d, { t: 'ergebnis', rid: r.id, i, s: [21, 10], at: T0 });
  A.equal(L.aktuelleRunde(d).n, 2);
  L.anwenden(d, { t: 'ergebnisWeg', rid: r.id, i: 2 });
  A.equal(L.aktuelleRunde(d).n, 1); A.equal(d.rounds.length, 1);
});
test('fehlt jemand, bleibt die alte Runde erhalten', () => {
  const d = start(6, 2), r = L.aktuelleRunde(d);
  L.anwenden(d, { t: 'ergebnis', rid: r.id, i: 0, s: [21, 10], at: T0 });
  L.anwenden(d, { t: 'jetzt', mode: 2, ids: ['p0', 'p1', 'p2', 'p3', 'p4'], at: T0 });
  A.equal(L.aktuelleRunde(d).games.length, 15);
  L.anwenden(d, { t: 'jetzt', mode: 2, ids: ['p5', 'p1', 'p2', 'p3', 'p4', 'p0'], at: T0 });
  A.equal(L.aktuelleRunde(d).id, r.id); A.equal(L.spiele(d).length, 1);
});
test('zwei Handys tragen dasselbe Spiel ein', () => {
  const d = start(4, 2), rid = L.aktuelleRunde(d).id, op = s => ({ t: 'ergebnis', rid, i: 0, s, at: T0 });
  L.anwenden(d, op([21, 10])); L.anwenden(d, op([21, 10]));
  A.throws(() => L.anwenden(d, op([10, 21])), /schon eingetragen/);
  L.anwenden(d, { ...op([10, 21]), alt: [21, 10] }); A.deepEqual(d.rounds[0].games[0].s, [10, 21]);
});
test('Tabelle', () => {
  const d = start(4, 2), rid = L.aktuelleRunde(d).id;
  L.anwenden(d, { t: 'ergebnis', rid, i: 0, s: [21, 15], at: T0 });
  const t = L.tabelle(L.spiele(d), d.now.ids);
  A.equal(t.length, 4); A.deepEqual([t[0].w, t[0].d, t[3].w, t[3].d], [1, 6, 0, -6]); A.deepEqual([t[0].p, t[0].c, t[3].p, t[3].c], [21, 15, 15, 21]);
  A.equal(L.tabelle(L.spiele(d), [], true).length, 2);
  L.pruefen(JSON.parse(JSON.stringify(d)));
});
test('Punktzahl einstellbar, alte Ergebnisse bleiben gültig', () => {
  const d = start(4, 2), ids = d.now.ids, rid = L.aktuelleRunde(d).id;
  L.anwenden(d, { t: 'ergebnis', rid, i: 0, s: [21, 10], at: T0 });
  L.anwenden(d, { t: 'jetzt', mode: 2, ids, ziel: 11, at: T0 });
  A.equal(L.aktuelleRunde(d).id, rid); A.equal(L.zielVon(d, 2), 11); A.equal(L.zielVon(d, 1), 7);
  L.anwenden(d, { t: 'ergebnis', rid, i: 1, s: [11, 9], z: 11, at: T0 });
  A.throws(() => L.anwenden(d, { t: 'ergebnis', rid, i: 2, s: [11, 10], z: 11, at: T0 }), /nicht möglich/);
  A.throws(() => L.anwenden(d, { t: 'jetzt', mode: 2, ids, ziel: 0, at: T0 }), /Punktzahl/);
  L.pruefen(JSON.parse(JSON.stringify(d)));
});
test('abbrechen: Ergebnisse bleiben, danach neue Runde, Abbruch zurücknehmbar', () => {
  const d = start(3, 1), ids = d.now.ids, rid = L.aktuelleRunde(d).id;
  A.equal(L.aktuelleRunde(d).games.length, 3);
  L.anwenden(d, { t: 'ergebnis', rid, i: 0, s: [7, 3], z: 7, at: T0 });
  L.anwenden(d, { t: 'abbrechen', rid, at: T0 });
  A.equal(L.aktuelleRunde(d), null); A.equal(L.spiele(d).length, 1);
  L.anwenden(d, { t: 'weiter', rid }); A.equal(L.aktuelleRunde(d).id, rid);
  L.anwenden(d, { t: 'abbrechen', rid, at: T0 });
  L.anwenden(d, { t: 'ergebnis', rid, i: 0, s: [7, 2], z: 7, alt: [7, 3], at: T0 }); A.equal(d.rounds.length, 1);
  L.anwenden(d, { t: 'jetzt', mode: 1, ids, at: T0 }); A.equal(L.aktuelleRunde(d).n, 2);
  L.anwenden(d, { t: 'abbrechen', rid: L.aktuelleRunde(d).id, at: T0 }); A.equal(d.rounds.length, 1);
});
test('Filter nach Spieltag', () => {
  const d = start(4, 2), rid = L.aktuelleRunde(d).id;
  ['2026-01-05T18:00:00', '2026-01-12T18:00:00', '2026-01-12T19:00:00'].forEach((t, i) => L.anwenden(d, { t: 'ergebnis', rid, i, s: [21, 15], at: new Date(t).toISOString() }));
  A.equal(L.spiele(d, { tag: '2026-01-05' }).length, 1); A.equal(L.spiele(d, { mode: 2, tag: '2026-01-12' }).length, 2);
  A.equal(L.spiele(d, { mode: 1, tag: '2026-01-12' }).length, 0);
});
const satz = (d, rid, i, k, satz, alt) => L.anwenden(d, { t: 'satz', rid, i, k, satz, alt, z: 21, at: T0 });
test('2 Gewinnsätze', () => {
  const d = start(4, 2), rid = L.aktuelleRunde(d).id, g = () => d.rounds[0].games[0], ok = () => L.pruefen(JSON.parse(JSON.stringify(d)));
  L.anwenden(d, { t: 'jetzt', mode: 2, ids: d.now.ids, saetze: 2, at: T0 }); A.equal(L.saetzeVon(d, 2), 2); A.equal(L.saetzeVon(d, 1), 1);
  satz(d, rid, 0, 0, [21, 5]); A.equal(g().s, undefined); A.equal(L.spiele(d).length, 0); ok();
  A.throws(() => L.anwenden(d, { t: 'ergebnis', rid, i: 0, s: [21, 5], z: 21, at: T0 }), /Sätzen/);
  satz(d, rid, 0, 1, [19, 21]); A.equal(g().s, undefined);
  satz(d, rid, 0, 2, [20, 22]); A.deepEqual(g().s, [1, 2]); ok();
  A.throws(() => satz(d, rid, 0, 3, [21, 5]), /entschieden/); A.throws(() => satz(d, rid, 0, 0, [21, 7]), /schon eingetragen/);
  const t = L.tabelle(L.spiele(d), d.now.ids); // Sieger mit weniger Punkten
  A.deepEqual([t[0].g, t[0].w, t[0].p, t[0].c], [1, 1, 48, 60]);
  satz(d, rid, 0, 1, [21, 19], [19, 21]); A.deepEqual([g().sets.length, g().s], [2, [2, 0]]); ok(); // 3. Satz entfällt
  satz(d, rid, 0, 0, [5, 21], [21, 5]); A.equal(g().s, undefined); ok(); // wieder offen
});
test('2 Gewinnsätze: Rundenwechsel, Satz löschen, Abbruch', () => {
  const d = start(4, 2), rid = L.aktuelleRunde(d).id;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) satz(d, rid, i, k, [21, 9]);
  A.equal(L.aktuelleRunde(d).n, 2);
  L.anwenden(d, { t: 'satzWeg', rid, i: 2, k: 1, at: T0 }); A.equal(L.aktuelleRunde(d).id, rid); A.equal(d.rounds.length, 1);
  L.anwenden(d, { t: 'satzWeg', rid, i: 2, k: 0, at: T0 }); A.equal(d.rounds[0].games[2].sets, undefined); L.pruefen(d);
  L.anwenden(d, { t: 'abbrechen', rid, at: T0 }); L.anwenden(d, { t: 'weiter', rid }); A.equal(L.aktuelleRunde(d).id, rid);
});
