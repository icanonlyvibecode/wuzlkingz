/* Spiellogik ohne Oberfläche: Paarungen, Reihenfolge, Punkteregeln, Auswertung.
   Läuft im Browser und in Node (siehe test/logik.test.js). */
const REGELN = {
  2: { ziel: 21, min: 4, max: 8, name: '2 gegen 2' },
  1: { ziel: 7, min: 2, max: 8, name: '1 gegen 1' },
};

/* Man spielt bis zum Ziel mit 2 Punkten Abstand. Aus den Punkten des Verlierers
   folgen deshalb immer die Punkte des Siegers (17 -> 21, 20 -> 22, 23 -> 25). */
const siegerPunkte = (ziel, verlierer) => Math.max(ziel, verlierer + 2);
const ZIEL_MIN = 3, ZIEL_MAX = 50;
const zielOk = z => Number.isInteger(z) && z >= ZIEL_MIN && z <= ZIEL_MAX;
/* Eingestellte Punktzahl der Gruppe, sonst der Standard */
const zielVon = (d, modus) => d.ziel && zielOk(d.ziel[modus]) ? d.ziel[modus] : REGELN[modus].ziel;
/* Jedes Ergebnis merkt sich in g.z, bis wohin gespielt wurde. Ältere Ergebnisse ohne z: Standard. */
const zielSpiel = (r, g) => g.z || REGELN[r.mode].ziel;
function gueltig(ziel, s) {
  if (!Array.isArray(s) || s.length !== 2 || !s.every(x => Number.isInteger(x) && x >= 0)) return false;
  const lo = Math.min(...s), hi = Math.max(...s);
  return hi === siegerPunkte(ziel, lo);
}

/* Auf 2 Gewinnsätze: g.sets = Punkte je Satz, g.s = gewonnene Sätze (erst wenn das Spiel entschieden ist). */
const saetzeVon = (d, modus) => d.saetze && d.saetze[modus] === 2 ? 2 : 1;
const satzStand = sets => sets.reduce((t, [a, b]) => a > b ? [t[0] + 1, t[1]] : [t[0], t[1] + 1], [0, 0]);
const entschieden = sets => Math.max(...satzStand(sets)) >= 2;
const saetzeOk = (ziel, sets) => Array.isArray(sets) && sets.length > 0 && sets.every(x => gueltig(ziel, x)) && !entschieden(sets.slice(0, -1));
const begonnen = g => !!(g.s || g.sets);
const spielOk = (r, g) => {
  if (!begonnen(g)) return true;
  if (g.z !== undefined && !zielOk(g.z)) return false;
  if (!g.sets) return gueltig(zielSpiel(r, g), g.s);
  return saetzeOk(zielSpiel(r, g), g.sets) && (entschieden(g.sets) ? String(g.s) === String(satzStand(g.sets)) : !g.s);
};

/* Alle Begegnungen für n Spieler (Zahlen = Platz in der Spielerliste der Runde). */
function begegnungen(modus, n) {
  const out = [];
  if (modus === 1) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push({ a: [i], b: [j] });
    return out;
  }
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++)
    out.push({ a: [a, b], b: [c, d] }, { a: [a, c], b: [b, d] }, { a: [a, d], b: [b, c] });
  return out;
}

/* Faire Reihenfolge: wer am wenigsten gespielt hat, ist dran; danach neue Partner, dann neue Gegner. */
function spielplan(modus, n) {
  const rest = begegnungen(modus, n), plan = [];
  const gespielt = Array(n).fill(0), zuletzt = Array(n).fill(-1), mit = {}, gegen = {};
  const k = (x, y) => x < y ? x + '-' + y : y + '-' + x;
  while (rest.length) {
    let best = 0, bestK = Infinity;
    rest.forEach((g, i) => {
      const alle = [...g.a, ...g.b];
      let c = 0;
      for (const p of alle) c += 1000 * gespielt[p] + (zuletzt[p] === plan.length - 1 ? 3 : 0);
      if (modus === 2) c += 100 * ((mit[k(...g.a)] || 0) + (mit[k(...g.b)] || 0));
      for (const x of g.a) for (const y of g.b) c += 10 * (gegen[k(x, y)] || 0);
      if (c < bestK) { bestK = c; best = i; }
    });
    const g = rest.splice(best, 1)[0];
    for (const p of [...g.a, ...g.b]) { gespielt[p]++; zuletzt[p] = plan.length; }
    if (modus === 2) for (const t of [g.a, g.b]) mit[k(...t)] = (mit[k(...t)] || 0) + 1;
    for (const x of g.a) for (const y of g.b) gegen[k(x, y)] = (gegen[k(x, y)] || 0) + 1;
    plan.push(plan.length % 2 ? { a: g.b, b: g.a } : g);
  }
  return plan;
}

/* ---------- Daten ---------- */
function leer() { return { app: 'badminton', version: 1, rev: 0, updated: null, players: [], rounds: [], now: null }; }
function pruefen(d) {
  if (!d || d.app !== 'badminton' || !Array.isArray(d.players) || !Array.isArray(d.rounds)) throw new Error('Das sind keine Badminton-Daten.');
  const ids = new Set(d.players.map(p => p.id));
  for (const r of d.rounds) {
    const n = (r.players || []).length;
    if (!REGELN[r.mode] || !r.players.every(id => ids.has(id)) || !Array.isArray(r.games) ||
      !r.games.every(g => [g.a, g.b].every(t => Array.isArray(t) && t.length === r.mode && t.every(i => Number.isInteger(i) && i >= 0 && i < n)) && spielOk(r, g)))
      throw new Error('Die Daten sind beschädigt.');
  }
  d.rev = d.rev || 0;
  return d;
}
const gruppe = (mode, ids) => mode + ':' + [...ids].sort().join('.');
const offen = r => !r.ende && r.games.some(g => !g.s); // ende: vorzeitig abgebrochen
const rundenVon = (d, mode, ids) => d.rounds.filter(r => r.group === gruppe(mode, ids)).sort((x, y) => x.n - y.n);
/* Jede Spielergruppe hat ihre eigene Runde. Fehlt heute jemand, läuft eine andere Runde,
   und die alte geht weiter, sobald dieselben Leute wieder da sind. */
function aktuelleRunde(d) { return d.now ? rundenVon(d, d.now.mode, d.now.ids).find(offen) || null : null; }
function rundeSichern(d, mode, ids, at) {
  const alte = rundenVon(d, mode, ids);
  if (alte.some(offen)) return;
  const n = alte.length ? alte[alte.length - 1].n + 1 : 1, s = [...ids].sort(), dreh = (n - 1) % s.length;
  const players = [...s.slice(dreh), ...s.slice(0, dreh)];
  d.rounds.push({ id: gruppe(mode, ids) + ':' + n, group: gruppe(mode, ids), n, mode, players, start: at, games: spielplan(mode, s.length) });
}

/* Runde ist wieder offen: später automatisch gestartete, noch leere Runden entfernen */
function leereWeg(d, r) { d.rounds = d.rounds.filter(x => !(x.group === r.group && x.n > r.n && !x.games.some(begonnen))); }
function satzFolge(d, r, g, at) {
  if (g.sets && entschieden(g.sets)) { g.s = satzStand(g.sets); g.at = g.at || at; if (!r.ende) rundeSichern(d, r.mode, r.players, at); }
  else { delete g.s; delete g.at; leereWeg(d, r); }
}

/* Jede Änderung ist ein kleines Paket: geht offline, wird später auf den Cloud-Stand angewendet. */
function anwenden(d, op) {
  const P = id => d.players.find(p => p.id === id);
  const belegt = (name, ausser) => d.players.some(p => p.id !== ausser && p.name.toLowerCase() === name.toLowerCase());
  const spiel = () => {
    const r = d.rounds.find(x => x.id === op.rid), g = r && r.games[op.i];
    if (!g) throw new Error('Dieses Spiel gibt es nicht mehr.');
    return [r, g];
  };
  switch (op.t) {
    case 'spielerNeu':
      if (P(op.p.id)) return;
      if (belegt(op.p.name)) throw new Error(`„${op.p.name}“ gibt es schon.`);
      d.players.push({ ...op.p }); return;
    case 'spielerName': {
      const p = P(op.id); if (!p) throw new Error('Spieler nicht gefunden.');
      if (belegt(op.name, op.id)) throw new Error(`„${op.name}“ gibt es schon.`);
      p.name = op.name; return;
    }
    case 'spielerWeg': {
      if (d.now && d.now.ids.includes(op.id)) throw new Error('Spielt gerade mit. Bitte zuerst bei „Wer spielt?“ abwählen.');
      const hat = d.rounds.some(r => r.players.includes(op.id) && r.games.some(begonnen));
      if (hat) { const p = P(op.id); if (p) p.off = true; return; }
      d.rounds = d.rounds.filter(r => !r.players.includes(op.id));
      d.players = d.players.filter(p => p.id !== op.id); return;
    }
    case 'spielerZurueck': { const p = P(op.id); if (p) delete p.off; return; }
    case 'jetzt': {
      const R = REGELN[op.mode], ids = [...new Set(op.ids)];
      if (!ids.every(P)) throw new Error('Ein Spieler wurde inzwischen gelöscht.');
      if (ids.length < R.min || ids.length > R.max) throw new Error(`${R.name} geht mit ${R.min} bis ${R.max} Spielern.`);
      if (op.ziel !== undefined) {
        if (!zielOk(op.ziel)) throw new Error(`Die Punktzahl muss zwischen ${ZIEL_MIN} und ${ZIEL_MAX} liegen.`);
        d.ziel = { ...d.ziel, [op.mode]: op.ziel };
      }
      if (op.saetze !== undefined) {
        if (op.saetze !== 1 && op.saetze !== 2) throw new Error('Diese Satzzahl gibt es nicht.');
        d.saetze = { ...d.saetze, [op.mode]: op.saetze };
      }
      d.now = { mode: op.mode, ids: ids.sort() };
      rundeSichern(d, op.mode, ids, op.at); return;
    }
    case 'abbrechen': {
      const r = d.rounds.find(x => x.id === op.rid);
      if (!r || !offen(r)) return;
      if (r.games.some(begonnen)) r.ende = op.at; else d.rounds = d.rounds.filter(x => x !== r);
      if (d.now && gruppe(d.now.mode, d.now.ids) === r.group) d.now = null;
      return;
    }
    case 'weiter': { // Abbruch zurücknehmen
      const r = d.rounds.find(x => x.id === op.rid);
      if (!r) throw new Error('Diese Runde gibt es nicht mehr.');
      delete r.ende; d.now = { mode: r.mode, ids: [...r.players].sort() }; return;
    }
    case 'ergebnis': {
      const [r, g] = spiel(), z = op.z === undefined ? REGELN[r.mode].ziel : op.z;
      if (!zielOk(z) || !gueltig(z, op.s)) throw new Error('Dieses Ergebnis ist nicht möglich.');
      if (g.sets) throw new Error('Dieses Spiel wurde schon mit Sätzen begonnen.');
      if (String(g.s || '') !== String(op.alt || '') && String(g.s) !== String(op.s))
        throw new Error('Jemand anderes hat dieses Spiel schon eingetragen.');
      if (!g.s) g.at = op.at;
      g.s = [...op.s]; g.z = z;
      if (!r.ende) rundeSichern(d, r.mode, r.players, op.at); return;
    }
    case 'satz': { // Satz k eintragen oder ändern
      const [r, g] = spiel(), alt = g.sets || [], z = alt.length ? zielSpiel(r, g) : op.z, vorher = alt[op.k];
      if (g.s && !g.sets || op.k > alt.length || vorher && String(vorher) !== String(op.satz) && String(vorher) !== String(op.alt || ''))
        throw new Error('Jemand anderes hat dieses Spiel schon eingetragen.');
      if (!zielOk(z) || !gueltig(z, op.satz)) throw new Error('Dieses Ergebnis ist nicht möglich.');
      if (!vorher && g.s) throw new Error('Das Spiel ist schon entschieden.');
      let sets = alt.map(x => [...x]); sets[op.k] = [...op.satz];
      for (let n = 1; n < sets.length; n++) if (entschieden(sets.slice(0, n))) { sets = sets.slice(0, n); break; } // spätere Sätze entfallen
      g.sets = sets; g.z = z; satzFolge(d, r, g, op.at); return;
    }
    case 'satzWeg': { // nur der letzte Satz
      const [r, g] = spiel();
      if (!g.sets || g.sets.length !== op.k + 1) throw new Error('Diesen Satz gibt es nicht mehr.');
      g.sets.pop(); if (!g.sets.length) { delete g.sets; delete g.z; }
      satzFolge(d, r, g, op.at); return;
    }
    case 'ergebnisWeg': {
      const [r, g] = spiel();
      delete g.s; delete g.at; delete g.z; delete g.sets;
      leereWeg(d, r); return;
    }
    case 'alles': { const neu = pruefen(JSON.parse(JSON.stringify(op.d))); d.players = neu.players; d.rounds = neu.rounds; d.now = neu.now || null; d.ziel = neu.ziel; d.saetze = neu.saetze; return; }
  }
}

/* ---------- Auswertung ---------- */
/* Spieltag = Kalendertag am Handy, z. B. 2026-01-31 */
const tagVon = at => { const d = new Date(at), z = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
function spiele(d, f = {}) {
  const out = [];
  for (const r of d.rounds) {
    if (f.mode && r.mode !== f.mode || f.rid && r.id !== f.rid) continue;
    r.games.forEach((g, i) => { if (g.s) out.push({ rid: r.id, i, n: r.n, mode: r.mode, a: g.a.map(x => r.players[x]), b: g.b.map(x => r.players[x]), s: g.s, sets: g.sets, p: g.sets ? [0, 1].map(k => g.sets.reduce((t, x) => t + x[k], 0)) : g.s, at: g.at || r.start }); });
  }
  return (f.tag ? out.filter(g => tagVon(g.at) === f.tag) : out).sort((x, y) => x.at < y.at ? 1 : x.at > y.at ? -1 : y.i - x.i);
}
const rang = (x, y) => !x.g - !y.g || y.w / (y.g || 1) - x.w / (x.g || 1) || y.d / (y.g || 1) - x.d / (x.g || 1) || y.g - x.g;
function tabelle(liste, ids = [], paare = false) {
  const T = {}; const z = k => T[k.join('+')] || (T[k.join('+')] = { ids: k, g: 0, w: 0, d: 0, p: 0, c: 0 });
  ids.forEach(id => z([id]));
  for (const g of liste) for (const [t, x, y, sieg] of [[g.a, g.p[0], g.p[1], g.s[0] > g.s[1]], [g.b, g.p[1], g.p[0], g.s[1] > g.s[0]]])
    for (const k of paare ? [[...t].sort()] : t.map(id => [id])) { const e = z(k); e.g++; e.d += x - y; e.p += x; e.c += y; if (sieg) e.w++; }
  return Object.values(T).sort(rang);
}
/* Wie oft haben zwei Spieler in dieser Runde schon zusammen (2:2) bzw. gegeneinander (1:1) gespielt? */
function paarStand(r) {
  const M = {};
  for (const g of r.games) for (const t of r.mode === 2 ? [g.a, g.b] : [[g.a[0], g.b[0]]]) {
    const k = [...t].sort((x, y) => x - y).join('-'), e = M[k] || (M[k] = [0, 0]); e[1]++; if (g.s) e[0]++;
  }
  return M;
}
if (typeof module !== 'undefined') module.exports = { REGELN, zielVon, saetzeVon, satzStand, tagVon, siegerPunkte, gueltig, begegnungen, spielplan, leer, pruefen, gruppe, aktuelleRunde, anwenden, spiele, tabelle, paarStand };
