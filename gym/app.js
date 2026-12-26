/* Vice Gym: Oberfläche, Speicherung und Abgleich. Regeln stehen in logik.js, Konto und Verschlüsselung in konto.js, die Zeichnung in szene.js. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const klon = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + '-' + zufallsCode(6);
const lies = (k, def = null) => { try { const v = localStorage.getItem('vg-' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
const merke = (k, v) => { try { v == null ? localStorage.removeItem('vg-' + k) : localStorage.setItem('vg-' + k, JSON.stringify(v)); } catch (e) { toast('Der Speicher am Handy ist voll. Bitte sichere deine Daten unter Profil.', true); } };
const heute = () => tagVon(new Date());
const uhr = () => { const d = new Date(); return zwei(d.getHours()) + ':' + zwei(d.getMinutes()); };
const zahl = (n, k = 1) => Number(n).toLocaleString('de-AT', { maximumFractionDigits: k, useGrouping: Math.abs(n) >= 10000 });
const ausText = s => { const n = parseFloat(String(s).trim().replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };
const mehr = (n, e, m) => zahl(n) + ' ' + (n === 1 ? e : m);
const tagText = (t, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(t + 'T12:00:00').toLocaleDateString('de-AT', o);
const tagKurz = t => t === heute() ? 'Heute' : t === tagPlus(heute(), -1) ? 'Gestern' : tagText(t, { weekday: 'short', day: 'numeric', month: 'short', ...(t.slice(0, 4) === heute().slice(0, 4) ? {} : { year: 'numeric' }) });
const dauer = s => Math.floor(s / 60) + ':' + zwei(Math.floor(s % 60));
const NAME = { train: 'Training', cardio: 'Cardio', med: 'Meditation', kg: 'Gewicht' }, WERT = { train: 'Kraft', cardio: 'Ausdauer', med: 'Fokus' };

const ic = (d, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  train: '<path d="M7 12h10M7 6v12M17 6v12M3.5 9v6M20.5 9v6"/>', cardio: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>', med: '<circle cx="12" cy="5" r="2.2"/><path d="M12 9.5c-2.5 0-3.5 2-4 5l-4 2.500M12 9.500c2.500 0 3.500 2 4 5l4 2.500M5 20c3 0 5-.8 7-2.500 2 1.700 4 2.500 7 2.500"/>', kg: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 9.500a5 5 0 0 1 7 0M12 11l1.200-2.200"/>',
  start: '<path d="M4 20V11l8-7 8 7v9h-5v-6H9v6z"/>', verlauf: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', fort: '<path d="M4 20h16M7 16v-4M12 16V6M17 16v-7"/>', profil: '<circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7"/>', vor: '<path d="M9 5l7 7-7 7"/>', zurueck: '<path d="M15 5l-7 7 7 7"/>', pokal: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.500c0 3 1.200 4.500 3.800 5M16 5h3.500c0 3-1.200 4.500-3.800 5M12 13v4M8.500 20h7M10 17h4"/>', stern: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.200L12 17.200 6.400 20.200l1.200-6.200L3 9.600l6.300-.8z"/>', ziel: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>',
};
const icon = k => ic(I[k]);

const S = { tab: 'start', d: leer(), konto: null, online: true, fehler: null, monat: null, tag: null, training: null, medi: null, offen: false };

/* ================= Speicherung ================= */
let bild = null; // zwischengespeicherte Auswertung
function A() { const h = heute(); if (!bild || bild.d !== S.d || bild.h !== h) bild = { d: S.d, h, r: auswerten(S.d, h) }; return bild.r; }
function uebernehmen(d) { const alt = lies('daten'); try { S.d = alt ? mischen(pruefen(alt), d) : d; } catch (e) { S.d = d; } merke('daten', S.d); }
const stempel = alt => { const j = new Date().toISOString(); return alt && alt.u >= j ? new Date(Date.parse(alt.u) + 1).toISOString() : j; };
function speichern(...liste) {
  const items = { ...S.d.items };
  for (const o of liste) { const e = { ...o, u: stempel(items[o.id]) }; if (!eintragOk(e)) { toast('Das konnte nicht gespeichert werden. Bitte prüfe deine Eingaben.', true); return false; } items[e.id] = e; }
  uebernehmen({ v: 1, items }); if (S.konto) merke('ungesichert', 1);
  zeichnen(); abgleichBald(); return true;
}
const loeschen = id => speichern({ id, k: S.d.items[id].k, x: 1 });
const profil = () => profilVon(S.d) || { id: 'profil', k: 'profil', name: '' };
const profilSetzen = o => speichern({ ...profil(), ...o });
const stil = () => ({ haut: 1, haar: 0, frisur: 0, shirt: 0, extra: '', ort: 'abend', ...(profil().stil || {}) });
/* Cloud-Verbindung: aus Einladung oder Eingabe, sonst Vorschlag aus WuzlkingZ oder Badminton auf demselben Handy */
function serverVorschlag() {
  const s = lies('server'); if (s && s.p && s.k) return s;
  for (const k of ['wk-cloud', 'bd-cloud']) try { const c = JSON.parse(localStorage.getItem(k)); if (c && c.project && c.key) return { p: c.project, k: c.key }; } catch (e) { }
  return null;
}

/* ================= Abgleich mit dem Konto ================= */
let laeuft = null, spaeter;
const abgleichBald = () => { clearTimeout(spaeter); spaeter = setTimeout(abgleich, 1200); };
async function paketLesen(json, schluessel) {
  const p = JSON.parse(json);
  if (p.umzug || p.geloescht) { const e = new Error(p.umzug ? 'Das Passwort wurde auf einem anderen Gerät geändert.' : 'Dieses Konto wurde gelöscht.'); e.konto = true; throw e; }
  return pruefen(await entschluesseln(json, schluessel));
}
function abgleich() {
  if (!S.konto) return Promise.resolve(false);
  return laeuft || (laeuft = (async () => {
    const k = S.konto; let neu = false, ok = false;
    try {
      await Ablage.aendern(k.srv, k.doc, async json => {
        const fern = json ? await paketLesen(json, k.schluessel) : leer(); if (S.konto !== k) return null;
        const m = mischen(S.d, fern);
        if (!gleich(m, S.d)) { uebernehmen(m); neu = true; }
        S.gesendet = S.d; return gleich(S.d, fern) ? null : verschluesseln(S.d, k.schluessel);
      });
      if (S.konto === k) { ok = true; S.online = true; S.fehler = null; if (S.gesendet === S.d) merke('ungesichert', null); else abgleichBald(); await crewMelden(); }
    } catch (e) {
      if (S.konto === k) { S.online = false; S.fehler = e.message;
        if (e.konto) { S.konto = null; merke('konto', null); toast(e.message + ' Bitte melde dich neu an. Deine Einträge sind auf diesem Handy noch da.', true); neu = true; } }
    }
    laeuft = null; if (neu || S.tab === 'profil') zeichnen(true); return ok;
  })());
}
const CREW_LEER = () => ({ v: 1, m: {} });
function crewLesen(json) {
  const roh = json ? JSON.parse(json) : CREW_LEER(), n = (x, max) => typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0, m = {};
  for (const [id, x] of Object.entries(roh.m || {}).slice(0, 60)) if (/^[\w-]{4,40}$/.test(id) && x && typeof x === 'object')
    m[id] = { n: String(x.n || '?').slice(0, 30), l: n(x.l, 999), xp: n(x.xp, 1e8), s: n(x.s, 9999), wo: tagOk(x.wo) ? x.wo : '', wxp: n(x.wxp, 1e6), z: ARTEN.map((_, i) => Array.isArray(x.z) && Array.isArray(x.z[i]) ? [n(x.z[i][0], 99), n(x.z[i][1], 14)] : [0, 0]) };
  return { v: 1, m };
}
const crewIch = () => { const r = A(); return { n: profil().name, l: r.level, xp: r.xp, s: r.serie, wo: r.woche.w, wxp: r.woche.xp + r.alle.filter(e => e.tag >= r.woche.w).reduce((s, e) => s + (r.xpJe[e.id] || 0), 0), z: ARTEN.map(a => [r.woche.an[a], r.woche.z[a][0]]) }; };
async function crewMelden(immer) {
  const p = profil(); if (!S.konto || !p.crew || !p.mid) return;
  const ich = crewIch(), j = JSON.stringify([p.crew, ich]); if (!immer && lies('crewgemeldet') === j) return;
  await Ablage.aendern(S.konto.srv, p.crew, json => { const c = crewLesen(json); S.crew = c; if (JSON.stringify(c.m[p.mid]) === JSON.stringify(ich)) return null; c.m[p.mid] = ich; return JSON.stringify(c); });
  merke('crewgemeldet', j);
}

/* ================= Bausteine ================= */
let toastT;
function toast(m, schlecht) {
  const t = $('toast'), dlg = [...document.querySelectorAll('dialog[open]')].pop(); (dlg || document.body).append(t);
  t.textContent = m; t.className = 'an' + (schlecht ? ' schlecht' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', schlecht ? 7000 : 2600);
}
function sheet(html, fokus) {
  const s = $('sheet'), neu = !s.open; rette(s); s.innerHTML = `<div class="blatt" tabindex="-1" autofocus>${html}</div>`; if (neu) s.showModal(); s.scrollTop = 0;
  const f = fokus && s.querySelector(fokus); if (f) f.focus();
}
const rette = d => ['toast', 'tipp'].forEach(i => d.contains($(i)) && document.body.append($(i)));
const zu = () => { rette($('sheet')); $('sheet').close(); };
function film(html) { const f = $('film'); rette(f); if ($('sheet').open) zu(); f.innerHTML = `<div class="fi" tabindex="-1" autofocus>${html}</div>`; if (!f.open) f.showModal(); f.scrollTop = 0; }
const filmZu = () => { rette($('film')); $('film').close(); $('film').innerHTML = ''; };
const kopf = (t, u = '') => `<header class="kopf"><h1>${t}</h1>${u}</header>`;
const chips = (name, l, an) => `<div class="chips" data-chips="${name}">${l.map(([k, t]) => `<button type="button" class="chip" data-act="chip" data-k="${esc(k)}" aria-pressed="${String(k) === String(an)}">${esc(t)}</button>`).join('')}</div>`;
const chipWert = n => { const b = document.querySelector(`dialog[open] [data-chips="${n}"] [aria-pressed=true]`); return b ? b.dataset.k : null; };
const balken = (a, v, alt) => `<div class="balken k-${a}" style="--v:${v.toFixed(1)}" ${alt != null ? `data-ziel="${v.toFixed(1)}"` : ''}><i style="--v:${(alt != null ? alt : v).toFixed(1)}"></i></div>`;
const wochenTitel = w => `${tagText(w, { day: 'numeric', month: 'numeric' })} bis ${tagText(tagPlus(w, 6), { day: 'numeric', month: 'numeric' })}`;
function satzText(t, [w, r]) {
  if (t === 't') return r >= 60 ? dauer(r) + ' min' : zahl(r) + ' s';
  return t === 'b' ? (w ? `+${zahl(w, 2)} kg × ${zahl(r)}` : mehr(r, 'Wdh.', 'Wdh.')) : `${zahl(w, 2)} kg × ${zahl(r)}`;
}
const saetzeText = (t, s) => t === 'w' && s.length > 1 && s.every(x => x[0] === s[0][0]) ? `${zahl(s[0][0], 2)} kg × ${s.map(x => zahl(x[1])).join(', ')}` : t === 'b' && s.every(x => !x[0]) ? `${s.map(x => zahl(x[1])).join(', ')} Wdh.` : s.map(x => satzText(t, x)).join(', ');
const uebName = id => (A().ueb[id] || { name: 'Gelöschte Übung' }).name;
const posen = (r, alle) => { const aktivHeute = r.alle.some(e => e.tag === r.heute); return aktivHeute || alle ? 'stark' : r.sterne >= 3 || r.alle.length > 0 && r.form < 12 && abstand(r.alle[r.alle.length - 1].tag, r.heute) > 4 ? 'muede' : 'stand'; };
const werteFigur = w => ({ kraft: w.train, ausdauer: w.cardio, fokus: w.med });

/* ================= Startseite ================= */
function wertStand(r, a) {
  const min = r.woche.z[a][0], v = r.werte[a], frist = min ? schonfrist(min) - r.ruhe[a] : null;
  return { a, v, sinkt: !(r.pause || !min || v <= BODEN + .5) && frist <= 0 };
}
function werteFenster(r) {
  const W = ARTEN.map(a => wertStand(r, a)), s = W.filter(w => w.sinkt).map(w => WERT[w.a]);
  return `<div class="werte">${W.map(({ a, v }) => `<div class="wert"><span>${WERT[a]}</span>${balken(a, v)}<b>${Math.round(v)}</b></div>`).join('')}${s.length ? `<p class="klein">${s.length > 1 ? s.slice(0, -1).join(', ') + ' und ' + s[s.length - 1] + ' sinken' : s[0] + ' sinkt'} gerade.</p>` : ''}</div>`;
}
const pips = (n, [min, max]) => `<span class="pips">${Array.from({ length: Math.max(max, n) }, (_, i) => `<i class="${i < n ? 'v' : ''}${i >= min ? ' bonus' : ''}">${i < n ? ic(I.ok, '') : ''}</i>`).join('')}</span>`;
const zielText = ([a, b]) => a === b ? `${a}×` : a === 0 ? `bis ${b}×` : `${a}–${b}×`;
const xpBalken = r => { const a = xpFuer(r.level), b = xpFuer(r.level + 1); return `<div class="xpb"><i style="width:${(100 * (r.xp - a) / (b - a)).toFixed(1)}%"></i></div>`; };
const sterne = n => `<div class="sterne${n >= 3 ? ' heiss' : ''}">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" class="${i > 5 - n ? 'an' : ''}" aria-hidden="true">${I.stern}</svg>`).join('')}</div>`;
function tabStart() {
  const r = A(), w = r.woche, n = r.naechste, rest = 7 - wochentag(r.heute), fehlt = ARTEN.reduce((s, a) => s + Math.max(0, w.z[a][0] - w.an[a]), 0);
  return `<div class="buehne">${szene(werteFigur(r.werte), stil(), posen(r), 'buehne')}
    <div class="hud"><div class="lvl"><b class="zahl">Level ${r.level}</b>${xpBalken(r)}<span>${r.rang}</span></div>
      <button class="ges" data-act="sterneInfo" aria-label="Fahndungslevel ${r.sterne} von 5. Erklärung öffnen">${sterne(r.sterne)}${r.pause ? 'Pause, alles ruhig' : r.sterne ? `Gesucht: noch ${fehlt}× diese Woche` : fehlt ? 'Du liegst gut im Plan' : 'Woche geschafft'}</button></div>
    ${werteFenster(r)}</div>
  <div class="seite">
    ${S.training ? `<div class="naechste k-train"><div><h2>Training läuft</h2><p class="leise">${esc(S.training.name)}, seit ${Math.max(0, Math.round((Date.now() - S.training.start) / 6e4))} Minuten</p></div><button class="btn haupt" data-act="trainWeiter">Weiter</button></div>`
    : r.pause ? `<div class="naechste"><div><h2>Pause${r.pause.grund ? ': ' + esc(r.pause.grund) : ''}</h2><p class="leise">${r.pause.bis ? `Bis ${tagText(r.pause.bis)}. ` : ''}Deine Werte und deine Serie bleiben, wie sie sind.</p></div><button class="btn haupt" data-act="pauseEnde">Beenden</button></div>`
    : n ? `<div class="naechste k-${n.a}"><div><h2>${n.geplant && !n.heute ? 'Heute geplant: ' : n.fehlt ? 'Als Nächstes: ' : 'Bonus: '}${NAME[n.a]}</h2><p class="leise">${n.fehlt ? `Noch ${n.fehlt}× für dein Wochenziel. ${rest === 1 ? 'Heute ist der letzte Tag.' : `Du hast noch ${rest} Tage.`}` : `Ziel erreicht. Noch ${n.bonus}× bringt ${XP_BONUS} XP extra.`}</p></div><button class="btn haupt" data-act="neu" data-k="${n.a}">Los</button></div>`
    : `<div class="naechste"><div><h2>Alles erledigt</h2><p class="leise">Alle Wochenziele sind geschafft. Am Montag geht es weiter.</p></div></div>`}
    <section><div class="zeile2"><h2>Diese Woche</h2><button class="link" data-act="zieleForm">Ziele ändern</button></div>
      <ul class="ziele">${ARTEN.filter(a => w.z[a][1] > 0 || w.an[a]).map(a => `<li class="k-${a}">${icon(a)}<b>${NAME[a]}</b>${pips(w.an[a], w.z[a])}<span class="leise">${zielText(w.z[a])}</span></li>`).join('')}</ul>
      <p class="klein">${r.serie ? `<b>${mehr(r.serie, 'Woche', 'Wochen')} in Serie.</b> ` : ''}${w.ok ? 'Diese Woche zählt schon.' : w.neutral && !r.pause ? 'Deine erste Woche ist zum Aufwärmen. Schaffst du die Ziele trotzdem, startet deine Serie schon jetzt.' : r.serie ? 'Schaff alle Ziele, dann wächst die Serie weiter.' : 'Schaff alle Ziele einer Woche, dann startet deine Serie.'}</p></section>
    <section><h2>Missionen der Woche</h2><ul>${w.mis.map(m => `<li class="mission${m.ok ? ' ok' : ''}">${icon(m.ok ? 'ok' : 'ziel')}<span>${m.t}</span><b>${m.ok ? `+${XP_MISSION} XP` : `${zahl(m.hat, 0)}/${m.soll}`}</b></li>`).join('')}</ul></section>
    ${S.konto ? '' : `<div class="hinweis"><p><b>Deine Daten liegen nur auf diesem Handy.</b> Mit einem Konto sind sie gesichert, und du kannst dich auf jedem Gerät anmelden.</p><button class="btn" data-act="kontoForm" data-k="neu">Konto anlegen</button></div>`}
  </div>`;
}

/* ================= Eintragen ================= */
const jetztFelder = o => `<div class="duo"><div class="feld"><label for="fTag">Tag</label><input type="date" id="fTag" max="${heute()}" value="${o.tag || heute()}" required></div><div class="feld"><label for="fZeit">Uhrzeit</label><input type="time" id="fZeit" value="${o.zeit || (o.tag && o.tag !== heute() ? '' : uhr())}"></div></div>`;
const gefuehl = f => `<div class="feld"><b>Wie war’s?</b><div class="gefuehl" data-chips="f">${['Zäh', 'Geht so', 'Okay', 'Gut', 'Stark'].map((t, i) => `<button type="button" data-act="chip" data-frei="1" data-k="${i + 1}" aria-pressed="${f === i + 1}"><b>${i + 1}</b>${t}</button>`).join('')}</div></div>`;
const notiz = o => `<div class="feld"><label for="fNote">Notiz (freiwillig)</label><textarea id="fNote" maxlength="1000">${esc(o.note)}</textarea></div>`;
const fussNeu = (o, t = 'Speichern') => `<div class="fuss"><button type="button" class="btn" data-act="zu">Abbrechen</button><button class="btn haupt">${t}</button></div>${o.id ? `<button type="button" class="link rot" data-act="weg" data-id="${o.id}">Eintrag löschen</button>` : ''}`;
const formBasis = () => { const f = chipWert('f'), n = $('fNote').value.trim(), z = $('fZeit').value; return { tag: $('fTag').value, ...(z ? { zeit: z } : {}), ...(f ? { f: +f } : {}), ...(n ? { note: n } : {}) }; };
const minFeld = (id, v) => `<div class="feld"><label for="${id}">Dauer in Minuten</label><input id="${id}" inputmode="decimal" autocomplete="off" value="${v || ''}" placeholder="z. B. 30" required></div>`;

function wahlNeu(tag) {
  S.tagNeu = tag || null;
  sheet(`<h2>${tag && tag !== heute() ? 'Nachtragen für ' + tagText(tag) : 'Was machst du?'}</h2><div class="wahl">${[['train', 'Sätze, Wiederholungen und Gewicht'], ['cardio', 'Laufen, Rad, Badminton und mehr'], ['med', 'Mit Timer oder nachtragen'], ['kg', 'Wie schwer bist du heute?']].map(([k, t]) => `<button class="k-${k}" data-act="neu" data-k="${k}">${icon(k)}<b>${k === 'kg' ? 'Körpergewicht' : NAME[k]}</b><span>${t}</span></button>`).join('')}</div><button class="btn" data-act="zu">Schließen</button>`);
}
const formen = {
  train() {
    if (S.training) return void (toast('Du hast noch ein offenes Training.'), S.offen = true, zu(), zeichnen());
    const letzte = [...A().alle].reverse().filter(e => e.k === 'train' && e.ex.length)[0], eig = liste(S.d, 'plan').sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const z = p => `<li><button data-act="trainStart" data-plan="${esc(p.id)}"><span><b>${esc(p.name)}</b><small>${p.ex.slice(0, 4).map(e => esc(uebName(e[0]))).join(', ')}${p.ex.length > 4 ? ' …' : ''}</small></span>${icon('vor')}</button></li>`;
    sheet(`<h2>Training starten</h2><div class="reihe"><button class="btn haupt" data-act="trainStart">Freies Training</button>${letzte ? `<button class="btn" data-act="trainStart" data-wie="${letzte.id}">Wie zuletzt</button>` : ''}</div>
      ${eig.length ? `<section><h3>Deine Pläne</h3><ul class="plist">${eig.map(z).join('')}</ul></section>` : ''}<section><h3>Fertige Pläne</h3><ul class="plist">${PLAENE.map(z).join('')}</ul></section>
      <button class="link" data-act="trainKurz">Nur die Dauer eintragen</button>`);
  },
  cardio(o = {}) {
    const zuletzt = [...A().alle].reverse().find(e => e.k === 'cardio');
    sheet(`<h2>Cardio</h2><form data-form="cardio" data-id="${o.id || ''}">${chips('art', CARDIO.map(a => [a, a]), o.art || (zuletzt ? zuletzt.art : 'Laufen'))}
      <div class="duo">${minFeld('fMin', o.min && zahl(o.min))}<div class="feld"><label for="fKm">Strecke in km</label><input id="fKm" inputmode="decimal" autocomplete="off" value="${o.km ? zahl(o.km, 2) : ''}" placeholder="freiwillig"></div></div>${jetztFelder(o.id ? o : { tag: S.tagNeu })}${gefuehl(o.f)}${notiz(o)}${fussNeu(o)}</form>`);
  },
  med(o = {}) {
    if (o.id || S.tagNeu && S.tagNeu !== heute()) return formen.medNach(o);
    if (S.medi) return mediZeigen();
    sheet(`<h2>Meditation</h2>${chips('art', MEDI.map(a => [a, a]), 'Stille')}<div class="feld"><b>Wie lange?</b>${chips('min', [3, 5, 10, 15, 20, 30].map(m => [m, m + ' min']), 10)}</div><p class="klein">Zu Beginn und am Ende klingt ein Gong. Lass den Bildschirm an, sonst hält das Handy den Ton zurück. Gezählt wird trotzdem.</p>
      <button class="btn haupt" data-act="mediStart">Timer starten</button><div class="fuss"><button class="btn" data-act="zu">Abbrechen</button><button class="btn" data-act="medNach">Nachtragen</button></div>`);
  },
  medNach(o = {}) { sheet(`<h2>Meditation eintragen</h2><form data-form="med" data-id="${o.id || ''}">${chips('art', MEDI.map(a => [a, a]), o.art || chipWert('art') || 'Stille')}${minFeld('fMin', o.min && zahl(o.min))}${jetztFelder(o.id ? o : { tag: S.tagNeu })}${gefuehl(o.f)}${notiz(o)}${fussNeu(o)}</form>`); },
  kg(o = {}) {
    const l = gewichtKurve(S.d), z = l[l.length - 1];
    sheet(`<h2>Körpergewicht</h2><form data-form="kg" data-id="${o.id || ''}"><div class="duo"><div class="feld"><label for="fKg">Gewicht in kg</label><input id="fKg" inputmode="decimal" autocomplete="off" value="${o.kg ? zahl(o.kg, 2) : ''}" placeholder="${z ? 'zuletzt ' + zahl(z.kg, 2) : 'z. B. 78,5'}" required></div><div class="feld"><label for="fTag">Tag</label><input type="date" id="fTag" max="${heute()}" value="${o.tag || S.tagNeu || heute()}" required></div></div><p class="klein">Am besten immer zur gleichen Tageszeit wiegen. Angezeigt wird auch das Mittel über 7 Tage, denn einzelne Tage schwanken.</p>${fussNeu(o)}</form>`, '#fKg');
  },
  trainKurz() { sheet(`<h2>Training eintragen</h2><form data-form="trainKurz"><div class="feld"><label for="fName">Was hast du trainiert?</label><input id="fName" maxlength="60" value="Training"></div>${minFeld('fMin')}${jetztFelder({ tag: S.tagNeu })}${gefuehl()}${notiz({})}${fussNeu({})}</form>`); },
};
/* Speichert eine Aktivität und zeigt, was sie gebracht hat */
function buchen(o, neu) {
  if (!tagOk(o.tag) || o.tag > heute()) return toast('Bitte wähle einen Tag, der nicht in der Zukunft liegt.', true), false;
  const vor = A(); if (!speichern(o)) return false;
  if (!neu) { zu(); toast('Geändert'); return true; }
  if (o.k === 'kg') { zu(); toast('Gewicht eingetragen'); return true; }
  erfolgZeigen(vor, A(), S.d.items[o.id]); return true;
}
function erfolgZeigen(v, n, e) {
  const plus = [], add = (i, b, s) => plus.push(`<li>${icon(i)}<div><b>${b}</b><span>${s}</span></div></li>`), wv = v.wochen.find(w => w.w === montag(e.tag)), wn = n.wochen.find(w => w.w === montag(e.tag));
  for (const k of n.rekorde[e.id] || []) { const u = n.ueb[k.e]; add('pokal', 'Rekord: ' + esc(u.name), `${satzText(u.t, k.satz)}, vorher ${satzText(u.t, k.vorher)}`); }
  if (wn) {
    const [min, max] = wn.z[e.k], a = wn.an[e.k];
    if (min && a === min) add('ok', `Wochenziel ${NAME[e.k]} erreicht`, max > min ? `Noch ${max - min}× für den Bonus.` : `+${XP_ZIEL} XP`); else if (max > min && a === max) add('stern', `Bonus bei ${NAME[e.k]} geholt`, `${a} von ${max}, +${XP_BONUS} XP`); else if (min > a) add('ziel', `${NAME[e.k]}: ${a} von ${min}`, `Noch ${min - a}× für dein Wochenziel.`);
    if (wn.ok && !(wv && wv.ok)) add('stern', 'Alle Wochenziele geschafft', `Serie: ${mehr(n.serie, 'Woche', 'Wochen')}`);
    wn.mis.filter((m, i) => m.ok && !(wv && wv.mis[i] && wv.mis[i].id === m.id && wv.mis[i].ok)).forEach(m => add('ziel', 'Mission: ' + m.t, `+${XP_MISSION} XP`));
  }
  n.erfolge.filter((x, i) => x.ok && !v.erfolge[i].ok).forEach(x => add('pokal', 'Erfolg: ' + x.n, x.t));
  [...EXTRAS, ...ORTE].filter(x => x[2] > v.level && x[2] <= n.level).forEach(x => add('profil', 'Freigeschaltet: ' + x[1], 'Unter Profil bei deiner Figur'));
  const xp = n.xp - v.xp;
  film(`<div class="spiegel">${szene(werteFigur(n.werte), stil(), 'stark', true)}</div><h1 class="titel schrift">Mission erfüllt</h1><p class="streif">${xp > 0 ? `Respekt +${zahl(xp)} XP` : NAME[e.k] + ' eingetragen'}</p>
    ${n.level > v.level ? `<p><b>Level ${n.level} erreicht.</b> ${n.rang !== v.rang ? 'Neuer Rang: ' + n.rang : ''}</p>` : ''}
    <div class="werte">${ARTEN.map(a => { const d = Math.round(n.werte[a]) - Math.round(v.werte[a]); return `<div class="wert"><span>${WERT[a]}</span>${balken(a, n.werte[a], v.werte[a])}<b>${Math.round(n.werte[a])}</b>${d > 0 ? `<small>+${d}</small>` : ''}</div>`; }).join('')}</div>
    ${plus.length ? `<ul class="plusse">${plus.join('')}</ul>` : ''}<button class="btn haupt breit" data-act="filmZu">Weiter</button>`);
  balkenLos(); ton([523, 659, 784, 1047], .11);
}
const balkenLos = () => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.balken[data-ziel]').forEach(b => b.firstElementChild.style.setProperty('--v', b.dataset.ziel))));

/* Beim ersten Öffnen am Tag: das Fenster, das zeigt, wie es um dich steht */
function statuscheck() {
  const r = A(), alt = lies('zuletzt'), h = heute(); merke('zuletzt', { tag: h, w: r.werte });
  if (!alt || alt.tag >= h || !r.alle.length || r.pause || S.medi || S.offen) return;
  const n = r.naechste, d = a => Math.round(r.werte[a]) - Math.round(alt.w[a]), minus = ARTEN.some(a => d(a) < 0), tage = abstand(alt.tag, h);
  if (!n || !n.fehlt) return;
  const titel = r.sterne >= 4 ? 'Du wirst gesucht' : minus ? 'Du baust ab' : 'Statuscheck';
  film(`<div class="spiegel">${szene(werteFigur(r.werte), stil(), posen(r), true)}</div><h1 class="titel schrift">${titel}</h1>${r.sterne ? sterne(r.sterne).replace('class="sterne', 'style="justify-content:center" class="sterne') : ''}
    <div class="werte">${ARTEN.map(a => `<div class="wert"><span>${WERT[a]}</span>${balken(a, r.werte[a], alt.w[a])}<b>${Math.round(r.werte[a])}</b>${d(a) ? `<small>${d(a) > 0 ? '+' : '−'}${Math.abs(d(a))} seit ${tage === 1 ? 'gestern' : `${tage} Tagen`}</small>` : ''}</div>`).join('')}</div>
    <p>${NAME[n.a]} fehlt diese Woche noch ${n.fehlt}×. ${minus ? 'Eine Einheit reicht, und der Wert steigt wieder.' : 'Heute wäre ein guter Tag dafür.'}</p><button class="btn haupt breit" data-act="neu" data-k="${n.a}">${NAME[n.a]} starten</button><button class="btn breit" data-act="filmZu">Später</button>`);
  balkenLos();
}

/* ================= Laufendes Training ================= */
const trainMerken = () => merke('training', S.training);
const letzteSaetze = (e, ohne) => { const v = A().verlauf[e]; if (!v) return null; const l = v.eintraege.filter(x => x.id !== ohne); return l[l.length - 1] || null; };
function exNeu(e, n = 3) { const l = letzteSaetze(e), v = l ? l.s : []; return { e, s: Array.from({ length: n }, (_, i) => { const x = v[i] || v[v.length - 1]; return x ? [x[0], x[1], 0] : [null, null, 0]; }) }; }
function trainStart(o) { S.training = { start: Date.now(), name: 'Training', ex: [], tag: S.tagNeu && S.tagNeu !== heute() ? S.tagNeu : null, ...o }; S.offen = true; trainMerken(); if ($('sheet').open) zu(); if ($('film').open) filmZu(); wach(true); zeichnen(); scrollTo(0, 0); }
function vollTraining() {
  const T = S.training, nachtrag = T.id || T.tag;
  return `<header class="tkopf"><div><h1>${esc(T.name)}</h1><span class="zahl" id="tUhr">${nachtrag ? tagKurz(T.tag || heute()) : dauer((Date.now() - T.start) / 1000)}</span></div><div class="reihe" style="flex-wrap:nowrap">${T.id ? '' : '<button class="btn" data-act="trainKlein" aria-label="Zur Startseite, Training läuft weiter">Zurück</button>'}<button class="btn haupt" data-act="trainFertig">Fertig</button></div></header>
  <div class="seite" style="gap:14px">${T.ex.map((x, i) => {
    const u = A().ueb[x.e] || { name: 'Gelöschte Übung', t: 'w' }, l = letzteSaetze(x.e, T.id), v = A().verlauf[x.e], feld = (j, k, lab) => `<input inputmode="decimal" autocomplete="off" aria-label="${lab}, Satz ${j + 1}" data-satz="${i},${j},${k}" value="${x.s[j][k] == null ? '' : zahl(x.s[j][k], 2)}" placeholder="–">`;
    const [a, b] = u.t === 'w' ? ['kg', 'Wdh.'] : u.t === 'b' ? ['+ kg', 'Wdh.'] : ['', 'Sekunden'];
    return `<section class="ueb"><header><div><h2>${esc(u.name)}</h2><p class="klein">${l ? `Letztes Mal: ${saetzeText(u.t, l.s)}` : 'Zum ersten Mal'}${v && v.best ? `<br>Rekord: ${satzText(u.t, v.best.satz)}` : ''}</p></div><button class="link rot" data-act="exWeg" data-i="${i}" aria-label="${esc(u.name)} entfernen">Entfernen</button></header>
      <div class="satz kopfz ${u.t}"><b></b>${a ? `<span style="text-align:center">${a}</span>` : ''}<span style="text-align:center">${b}</span><span></span></div>
      ${x.s.map((s, j) => `<div class="satz ${u.t}${s[2] ? ' fertig' : ''}"><b>${j + 1}</b>${a ? feld(j, 0, a) : ''}${feld(j, 1, b)}<button class="hak" data-act="satzOk" data-i="${i}" data-j="${j}" aria-pressed="${!!s[2]}" aria-label="Satz ${j + 1} geschafft">${ic(I.ok, '')}</button></div>`).join('')}
      <div class="reihe"><button class="link" data-act="satzPlus" data-i="${i}">Satz hinzufügen</button>${x.s.length > 1 ? `<button class="link" data-act="satzMinus" data-i="${i}" style="margin-left:auto">Letzten Satz weg</button>` : ''}</div></section>`;
  }).join('') || '<p class="leise">Füg deine erste Übung hinzu. Hak jeden Satz ab, wenn du ihn geschafft hast.</p>'}
    <button class="btn haupt" data-act="exWahl">Übung hinzufügen</button>${T.id ? '<button class="link" data-act="trainVerwerfen">Änderungen verwerfen</button>' : '<button class="link rot" data-act="trainVerwerfen">Training verwerfen</button>'}<div style="height:70px"></div></div>`;
}
function uebungWahl(q = '', m = null) {
  S.wahlM = m; const oft = A().verlauf, l = uebungenVon(S.d).filter(u => m == null || u.m === m).sort((a, b) => (oft[b.id] ? oft[b.id].eintraege.length : 0) - (oft[a.id] ? oft[a.id].eintraege.length : 0));
  sheet(`<h2>Übung wählen</h2><div class="feld"><label for="uSuche">Suchen</label><input id="uSuche" type="search" autocomplete="off" value="${esc(q)}" placeholder="z. B. Bank"></div>
    <div class="chips"><button class="chip" data-act="uMus" aria-pressed="${m == null}">Alle</button>${MUSKELN.map((t, i) => `<button class="chip" data-act="uMus" data-m="${i}" aria-pressed="${m === i}">${t}</button>`).join('')}</div>
    <ul class="plist" id="uListe">${l.map(u => `<li data-such="${esc(u.name.toLowerCase())}"><button data-act="exPlus" data-id="${esc(u.id)}"><span><b>${esc(u.name)}</b><small>${MUSKELN[u.m]}</small></span>${icon('plus')}</button></li>`).join('')}</ul><button class="btn" data-act="uebNeu">Eigene Übung anlegen</button><button class="btn" data-act="zu">Schließen</button>`);
  filtern();
}
const filtern = () => { const q = $('uSuche').value.trim().toLowerCase(); $('uListe').querySelectorAll('li').forEach(li => li.hidden = !li.dataset.such.includes(q)); };
function trainFertig() {
  const T = S.training, ok = T.ex.reduce((s, x) => s + x.s.filter(y => y[2]).length, 0), offen = T.ex.reduce((s, x) => s + x.s.filter(y => !y[2] && y[1]).length, 0);
  const min = T.min || (T.tag ? '' : Math.max(1, Math.round((Date.now() - T.start) / 6e4)));
  sheet(`<h2>Training abschließen</h2><p>${mehr(ok, 'Satz', 'Sätze')} abgehakt.${offen ? ` ${mehr(offen, 'Satz ist', 'Sätze sind')} nicht abgehakt und ${offen === 1 ? 'wird' : 'werden'} nicht gespeichert.` : ''}</p>${offen ? '<button class="btn" data-act="alleOk">Alle Sätze abhaken</button>' : ''}
    <form data-form="train"><div class="feld"><label for="fName">Name</label><input id="fName" maxlength="60" value="${esc(T.name)}" required></div>${minFeld('fMin', min)}${jetztFelder(T.id ? T : { tag: T.tag })}${gefuehl(T.f)}${notiz(T)}
    ${ok && !T.id ? '<label class="haken"><input type="checkbox" id="fPlan">Als eigenen Plan speichern</label>' : ''}<div class="fuss"><button type="button" class="btn" data-act="zu">Weiter trainieren</button><button class="btn haupt">Speichern</button></div></form>`);
}
const trainWeg = () => { S.training = null; S.offen = false; trainMerken(); rastWeg(); wach(false); };

/* Pausentimer zwischen den Sätzen */
let rast = null;
function rastStart(s) { rast = { bis: Date.now() + s * 1000, ganz: s }; $('rast').hidden = false; $('rast').innerHTML = `<b class="zahl"></b><span>Pause</span><button class="btn" data-act="rastPlus">+15 s</button><button class="btn" data-act="rastWeg">Weiter</button><i></i>`; rastTick(); }
function rastTick() {
  if (!rast) return; const r = (rast.bis - Date.now()) / 1000;
  if (r <= 0) { if (r > -5) { ton([880, 880, 1175], .16); if (navigator.vibrate) navigator.vibrate([200, 90, 200]); } return rastWeg(); }
  $('rast').querySelector('.zahl').textContent = dauer(Math.ceil(r)); $('rast').querySelector('i').style.transform = `scaleX(${Math.min(1, r / rast.ganz)})`;
}
const rastWeg = () => { rast = null; $('rast').hidden = true; };

/* ================= Meditation mit Timer ================= */
const PHASEN = [['Einatmen', 4, 1.75], ['Halten', 2, 1.75], ['Ausatmen', 6, 1]];
function mediStart(art, min) { S.medi = { start: Date.now(), min, art }; merke('medi', S.medi); wach(true); gong(); mediZeigen(); }
function mediZeigen() {
  film(`<h1>${esc(S.medi.art)}</h1><div class="atem"><i class="hof"></i><i class="kern"></i><div><span id="mWort"></span><div class="zahl" id="mZeit"></div></div></div><p class="leise">${S.medi.art === 'Atemübung' ? '4 Sekunden ein, 2 halten, 6 aus.' : 'Lass den Atem kommen und gehen. Wenn Gedanken auftauchen, kehr einfach zum Atem zurück.'}</p><button class="btn" data-act="mediEnde">Beenden</button>`);
  S.phase = null; mediTick();
}
function mediTick() {
  const m = S.medi; if (!m || !$('mZeit')) return; const s = (Date.now() - m.start) / 1000, r = m.min * 60 - s;
  if (r <= 0) { gong(); if (navigator.vibrate) navigator.vibrate([300, 150, 300]); return mediFertig(m.min); }
  $('mZeit').textContent = dauer(Math.ceil(r));
  let t = s % 12, i = 0; while (t >= PHASEN[i][1]) t -= PHASEN[i++][1];
  if (S.phase !== i) { const erste = S.phase === null; S.phase = i; const [w, d, g] = PHASEN[i]; $('mWort').textContent = m.art === 'Atemübung' ? w : ''; document.querySelectorAll('.atem i').forEach((e, n) => { e.style.transitionDuration = (erste ? d - t : d) + 's'; e.style.transform = `scale(${g * (n ? 1 : 1.18)})`; }); }
}
function mediFertig(min) {
  const m = S.medi, d = new Date(m.start); S.medi = null; merke('medi', null); wach(false);
  buchen({ id: uid(), k: 'med', tag: tagVon(d), zeit: zwei(d.getHours()) + ':' + zwei(d.getMinutes()), min, art: m.art }, true);
}

/* Töne und Bildschirm */
let audio, sperre;
function klang(f, ab, lang, laut) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + ab; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + lang); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + lang + .05); }
const mitTon = f => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().catch(() => { }); if (profil().stumm) return; f(); } catch (e) { } };
const ton = (l, d) => mitTon(() => l.forEach((f, i) => klang(f, i * d, .28, .12)));
const gong = () => mitTon(() => [[196, 6, .3], [293.7, 5, .14], [392.5, 4, .12], [523, 3, .07], [789, 2, .04]].forEach(([f, l, v]) => klang(f, 0, l, v)));
async function wach(an) { try { if (an && !sperre && navigator.wakeLock) { sperre = await navigator.wakeLock.request('screen'); sperre.addEventListener('release', () => sperre = null); } else if (!an && sperre) { const s = sperre; sperre = null; await s.release(); } } catch (e) { } }

/* ================= Verlauf ================= */
function eintragZeile(e) {
  const r = A(), rk = (r.rekorde[e.id] || []).length;
  const t = e.k === 'kg' ? `${zahl(e.kg, 2)} kg` : e.k === 'train' ? e.name || 'Training' : e.art, d = e.k === 'kg' ? 'Körpergewicht' : [NAME[e.k], mehr(e.min, 'Minute', 'Minuten'), e.km ? zahl(e.km, 2) + ' km' : '', e.k === 'train' && saetze(e) ? mehr(saetze(e), 'Satz', 'Sätze') : ''].filter(Boolean).join(', ');
  return `<button class="eintrag k-${e.k}" data-act="oeffne" data-id="${e.id}">${icon(e.k)}<b>${esc(t)}</b><span class="${rk ? 'rk' : 'leise'}">${rk ? mehr(rk, 'Rekord', 'Rekorde') : e.zeit || ''}</span><small>${esc(d)}</small></button>`;
}
function tabVerlauf() {
  const r = A(), h = heute(), mo = S.monat || h.slice(0, 7), erster = mo + '-01', naechster = tagPlus(erster, 32).slice(0, 7), pausen = liste(S.d, 'pause'), kg = liste(S.d, 'kg');
  const T = {}; for (const e of [...r.alle, ...kg]) (T[e.tag] = T[e.tag] || []).push(e);
  let kal = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(t => `<span>${t}</span>`).join('') + '<span></span>';
  for (let w = montag(erster); w.slice(0, 7) < naechster; w = tagPlus(w, 7)) {
    for (let i = 0; i < 7; i++) { const t = tagPlus(w, i), l = T[t] || [], arten = ARTEN.filter(a => l.some(e => e.k === a)); kal += t.slice(0, 7) !== mo ? '<span></span>' : `<button data-act="tag" data-t="${t}" aria-pressed="${S.tag === t}" ${t > h ? 'disabled' : ''} class="${t === h ? 'heute' : ''}${pausiert(pausen, t) && t <= h ? ' ruh' : ''}" aria-label="${tagText(t)}: ${arten.map(a => NAME[a]).join(', ') || 'nichts eingetragen'}">${+t.slice(8)}<span class="pkt">${arten.map(a => `<i class="k-${a}"></i>`).join('')}</span></button>`; }
    const x = r.wochen.find(y => y.w === w); kal += `<span class="wst">${x && x.ok ? `<svg viewBox="0 0 24 24" role="img" aria-label="Woche geschafft">${I.stern}</svg>` : ''}</span>`;
  }
  const alle = Object.keys(T).sort().reverse().filter(t => S.tag ? t === S.tag : t.slice(0, 7) === mo);
  return `<div class="seite">${kopf('Verlauf')}<section><div class="zeile2" style="align-items:center"><button class="btn" data-act="monat" data-m="${tagPlus(erster, -1).slice(0, 7)}" aria-label="Voriger Monat">${icon('zurueck')}</button><h2>${tagText(erster, { month: 'long', year: 'numeric' })}</h2><button class="btn" data-act="monat" data-m="${naechster}" ${naechster > h.slice(0, 7) ? 'disabled' : ''} aria-label="Nächster Monat">${icon('vor')}</button></div>
    <div class="kal">${kal}</div><p class="legende">${ARTEN.map(a => `<span class="k-${a}"><i></i>${NAME[a]}</span>`).join('')}<span>★ Woche geschafft</span></p></section>
    ${S.tag ? `<div class="reihe"><button class="btn haupt" data-act="neuTag">Eintragen</button><button class="btn" data-act="tag" data-t="${S.tag}">Ganzer Monat</button></div>` : ''}
    ${alle.map(t => `<section style="gap:2px"><h3>${tagKurz(t)}</h3>${T[t].slice().reverse().map(eintragZeile).join('')}</section>`).join('') || `<p class="leise">${S.tag ? 'An diesem Tag ist nichts eingetragen.' : 'In diesem Monat ist noch nichts eingetragen.'}</p>`}</div>`;
}
function eintragOeffnen(id) {
  const o = S.d.items[id]; if (!o || o.x) return; if (o.k !== 'train') return formen[o.k](o);
  const r = A(), rk = r.rekorde[id] || [], to = tonnage(o, r.ueb);
  sheet(`<h2>${esc(o.name || 'Training')}</h2><p class="leise">${tagText(o.tag)}${o.zeit ? ', ' + o.zeit + ' Uhr' : ''}, ${mehr(o.min, 'Minute', 'Minuten')}${to ? `, ${zahl(to, 0)} kg bewegt` : ''}</p>
    ${o.ex.length ? `<ul class="plist">${o.ex.map(x => { const u = r.ueb[x.e] || { name: 'Gelöschte Übung', t: 'w' }; return `<li><div><span><b>${esc(u.name)}</b><small>${saetzeText(u.t, x.s)}</small></span>${rk.some(k => k.e === x.e) ? '<span style="color:var(--sonne)">Rekord</span>' : ''}</div></li>`; }).join('')}</ul>` : ''}${o.note ? `<p style="white-space:pre-wrap">${esc(o.note)}</p>` : ''}
    <div class="fuss"><button class="btn" data-act="zu">Schließen</button><button class="btn haupt" data-act="trainAendern" data-id="${id}">Bearbeiten</button></div><button class="link rot" data-act="weg" data-id="${id}">Eintrag löschen</button>`);
}

/* ================= Diagramme ================= */
const skala = max => { const s = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(x => max / x <= 4) || Math.ceil(max / 4); return { s, max: Math.max(s, Math.ceil(max / s) * s) }; };
function wochenDiagramm(r) {
  const W = r.wochen.slice(-12), B = 340, H = 150, U = 126, L = 20, { s, max } = skala(Math.max(4, ...W.map(w => ARTEN.reduce((n, a) => n + w.an[a], 0)))), bw = (B - L) / 12, y = v => U - v * (U - 10) / max, d = Math.min(20, bw - 8);
  const tipp = w => `Woche ${wochenTitel(w.w)}\n${ARTEN.map(a => `${NAME[a]}: ${w.an[a]}`).join('\n')}\n${zahl(w.min, 0)} Minuten${w.ok ? '\nWoche geschafft' : ''}`;
  let g = ''; for (let v = 0; v <= max; v += s) g += `<path class="gl" d="M${L} ${y(v)}H${B}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  W.forEach((w, i) => {
    const x = L + (12 - W.length + i) * bw + (bw - d) / 2; let n = 0; const da = ARTEN.filter(a => w.an[a]);
    da.forEach((a, j) => { const o = y(n + w.an[a]) + (j < da.length - 1 ? 2 : 0), u = y(n); n += w.an[a]; const R = j === da.length - 1 ? 4 : 0; g += `<path d="M${x} ${u}V${o + R}q0 ${-R} ${R} ${-R}h${d - 2 * R}q${R} 0 ${R} ${R}V${u}z" fill="var(--${a})"/>`; });
    if (i === W.length - 1 || (W.length - 1 - i) % 4 === 0) g += `<text x="${x + d / 2}" y="${H - 6}" text-anchor="middle">${i === W.length - 1 ? 'jetzt' : tagText(w.w, { day: 'numeric', month: 'numeric' })}</text>`;
    g += `<rect x="${x - (bw - d) / 2}" y="4" width="${bw}" height="${U - 4}" tabindex="0" role="img" data-tipp="${tipp(w)}" aria-label="${tipp(w)}"/>`;
  });
  return `<div class="diag"><svg viewBox="0 0 ${B} ${H}">${g}</svg></div><p class="legende">${ARTEN.map(a => `<span class="k-${a}"><i></i>${NAME[a]}</span>`).join('')}</p><details><summary>Als Tabelle</summary><table><tr><th>Woche ab</th>${ARTEN.map(a => `<th>${NAME[a]}</th>`).join('')}</tr>${[...W].reverse().map(w => `<tr><td>${tagText(w.w, { day: 'numeric', month: 'numeric' })}</td>${ARTEN.map(a => `<td>${w.an[a]}</td>`).join('')}</tr>`).join('')}</table></details>`;
}
/* Linie über die Zeit. P: [{ tag, v, p?: Einzelwert, tipp }] */
function linie(P, farbe, einheit) {
  const B = 340, H = 160, L = 36, U = 132, R = 44, alle = P.flatMap(p => p.p == null ? [p.v] : [p.v, p.p]); let lo = Math.min(...alle), hi = Math.max(...alle); const st = [.5, 1, 2, 5, 10, 20, 50, 100, 200].find(x => (hi - lo) / x <= 3) || 500; lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st; if (hi === lo) { hi += st; lo = Math.max(0, lo - st); }
  const t0 = P[0].tag, spanne = Math.max(1, abstand(t0, P[P.length - 1].tag)), x = p => P.length === 1 ? (L + B - R) / 2 : L + 6 + abstand(t0, p.tag) * (B - L - R - 6) / spanne, y = v => U - (v - lo) * (U - 12) / (hi - lo), z = P[P.length - 1];
  let g = ''; for (let v = lo; v <= hi + 1e-9; v += st) g += `<path class="gl" d="M${L} ${y(v)}H${B - R}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${zahl(v)}</text>`;
  if (z.p != null) g += P.map(p => `<circle cx="${x(p).toFixed(1)}" cy="${y(p.p).toFixed(1)}" r="2.5" fill="var(--leise)" opacity=".7"/>`).join('');
  g += `<path d="M${P.map(p => `${x(p).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L')}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(z)}" cy="${y(z.v)}" r="5" fill="${farbe}" stroke="var(--nacht)" stroke-width="2"/><text class="wt" x="${x(z) + 9}" y="${y(z.v) + 4}">${zahl(z.v)}</text>`;
  g += P.length > 1 ? `<text x="${L + 6}" y="${H - 8}">${tagText(t0, { day: 'numeric', month: 'short' })}</text><text x="${B - R}" y="${H - 8}" text-anchor="end">${tagText(z.tag, { day: 'numeric', month: 'short' })}</text>` : '';
  P.forEach((p, i) => { const a = i ? (x(P[i - 1]) + x(p)) / 2 : L, b = i < P.length - 1 ? (x(p) + x(P[i + 1])) / 2 : B; g += `<rect x="${a.toFixed(1)}" y="4" width="${Math.max(1, b - a).toFixed(1)}" height="${U - 4}" tabindex="${P.length > 40 ? -1 : 0}" role="img" data-tipp="${esc(p.tipp)}" aria-label="${esc(p.tipp)}"/>`; });
  return `<div class="diag"><svg viewBox="0 0 ${B} ${H}" aria-label="Verlauf in ${einheit}">${g}</svg></div>`;
}

/* ================= Fortschritt ================= */
function tabFort() {
  const r = A(), v = xpFuer(r.level + 1), G = gewichtKurve(S.d), ab = tagPlus(r.heute, -90), g = G.filter(x => x.tag >= ab), z = G[G.length - 1], alt = g[0], mu = MUSKELN.map(() => 0);
  r.alle.filter(e => e.k === 'train' && e.tag > tagPlus(r.heute, -28)).forEach(e => e.ex.forEach(x => { const u = r.ueb[x.e]; if (u) mu[u.m] += x.s.length; }));
  const mm = Math.max(...mu), ue = Object.entries(r.verlauf).filter(([id]) => r.ueb[id]).sort((a, b) => a[1].eintraege[a[1].eintraege.length - 1].tag < b[1].eintraege[b[1].eintraege.length - 1].tag ? 1 : -1), er = r.erfolge.filter(e => e.ok).length, dif = z && alt && z !== alt ? z.mittel - alt.mittel : 0;
  return `<div class="seite">${kopf('Fortschritt')}
    <section class="lvlk"><div class="zeile2"><b class="zahl">Level ${r.level}</b><span class="leise">${r.rang}</span></div>${xpBalken(r)}<p class="klein">${zahl(r.xp, 0)} XP. Noch ${zahl(v - r.xp, 0)} XP bis Level ${r.level + 1}.</p></section>
    <div class="zahlen"><div><b>${r.serie}</b><span>Wochen in Serie</span></div><div><b>${r.alle.length}</b><span>Einheiten</span></div><div><b>${zahl(r.alle.reduce((s, e) => s + e.min, 0) / 60, 0)}</b><span>Stunden gesamt</span></div></div>
    <section><h2>Einheiten pro Woche</h2>${wochenDiagramm(r)}</section>
    <section><div class="zeile2"><h2>Körpergewicht</h2><button class="link" data-act="neu" data-k="kg">Eintragen</button></div>${g.length ? `<p class="klein">In kg, letzte 90 Tage. Die Linie ist das Mittel über 7 Tage, die Punkte sind einzelne Messungen.${dif ? ` Veränderung: ${dif > 0 ? '+' : '−'}${zahl(Math.abs(dif))} kg.` : ''}</p>${linie(g.map(x => ({ tag: x.tag, v: x.mittel, p: x.kg, tipp: `${tagKurz(x.tag)}\n${zahl(x.kg, 2)} kg gemessen\n${zahl(x.mittel)} kg im Mittel` })), 'var(--sonne)', 'kg')}` : `<p class="leise">${z ? 'In den letzten 90 Tagen ist kein Gewicht eingetragen.' : 'Trag dein Gewicht ein, dann siehst du hier die Kurve.'}</p>`}</section>
    <section><h2>Übungen</h2>${ue.length ? `<ul class="plist">${(S.alleUe ? ue : ue.slice(0, 6)).map(([id, x]) => `<li><button data-act="uebInfo" data-id="${esc(id)}"><span><b>${esc(r.ueb[id].name)}</b><small>Rekord: ${satzText(r.ueb[id].t, x.best.satz)}</small></span>${icon('vor')}</button></li>`).join('')}</ul>${ue.length > 6 ? `<button class="link" data-act="alleUe">${S.alleUe ? 'Weniger zeigen' : `Alle ${ue.length} zeigen`}</button>` : ''}` : '<p class="leise">Sobald du ein Training mit Übungen einträgst, siehst du hier Rekorde und Kurven.</p>'}</section>
    ${mm ? `<section><h2>Sätze pro Muskelgruppe</h2><p class="klein">Letzte 4 Wochen</p><div class="mus">${MUSKELN.map((m, i) => `<span>${m}</span><i style="width:${100 * mu[i] / mm}%;${mu[i] ? '' : 'visibility:hidden'}"></i><b>${mu[i]}</b>`).join('')}</div></section>` : ''}
    <section><div class="zeile2"><h2>Erfolge</h2><span class="leise">${er} von ${r.erfolge.length}</span></div><ul class="erf">${[...r.erfolge].sort((a, b) => b.ok - a.ok || b.hat / b.soll - a.hat / a.soll).map(e => `<li class="${e.ok ? 'ok' : ''}"><h3>${e.n}</h3>${e.t}${e.ok ? '' : `<div class="xpb"><i style="width:${100 * e.hat / e.soll}%"></i></div>${e.hat}/${e.soll}`}</li>`).join('')}</ul></section></div>`;
}
function uebInfo(id) {
  const u = A().ueb[id], v = A().verlauf[id], wert = e => u.t === 'w' ? e.wert : u.t === 't' ? e.satz[1] : Math.max(...e.s.map(x => x[1])), text = u.t === 'w' ? 'Geschätztes Maximum für eine Wiederholung, in kg' : u.t === 't' ? 'Längster Satz in Sekunden' : 'Meiste Wiederholungen in einem Satz';
  sheet(`<h2>${esc(u.name)}</h2><p class="leise">${MUSKELN[u.m]}. Rekord: ${satzText(u.t, v.best.satz)} am ${tagText(v.best.tag, { day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="klein">${text}</p>${linie(v.eintraege.slice(-40).map(e => ({ tag: e.tag, v: wert(e), tipp: `${tagKurz(e.tag)}\n${saetzeText(u.t, e.s)}` })), 'var(--train)', 'Leistung')}
    <ul class="plist">${v.eintraege.slice(-12).reverse().map(e => `<li><div><span><b>${tagKurz(e.tag)}</b><small>${saetzeText(u.t, e.s)}</small></span></div></li>`).join('')}</ul><button class="btn" data-act="zu">Schließen</button>`);
}

/* ================= Profil ================= */
function tabProfil() {
  const p = profil(), r = A(), punkt = (act, t, u, k = '') => `<li><button data-act="${act}" data-k="${k}"><span>${t}</span><small>${u}</small>${icon('vor')}</button></li>`, z = r.woche.z, T = p.termine || {}, tm = ARTEN.filter(a => T[a] && T[a].tage && T[a].tage.length);
  return `<div class="seite">${kopf(esc(p.name || 'Profil'))}
    <div class="spiegel">${szene(werteFigur(r.werte), stil(), posen(r), true)}</div>
    <ul class="menue">${punkt('figur', 'Deine Figur', 'Aussehen, Kleidung und Ort')}${punkt('zieleForm', 'Wochenziele', ARTEN.filter(a => z[a][1]).map(a => `${zielText(z[a])} ${NAME[a]}`).join(', ') || 'Keine')}${punkt('termine', 'Erinnerungen', tm.length ? `Geplant: ${tm.map(a => NAME[a]).join(', ')}` : 'Feste Tage planen und in den Kalender legen')}${punkt('pauseForm', 'Urlaub oder krank', r.pause ? 'Pause läuft' : 'Werte und Serie einfrieren')}${punkt('verwalten', 'Pläne und eigene Übungen', `${mehr(liste(S.d, 'plan').length, 'Plan', 'Pläne')}, ${mehr(liste(S.d, 'uebung').length, 'Übung', 'Übungen')}`)}
      ${punkt('konto', 'Konto', S.konto ? S.online ? `Angemeldet als ${esc(S.konto.name)}, gesichert` : lies('ungesichert') ? 'Keine Verbindung, Änderungen warten' : 'Keine Verbindung' : 'Nur auf diesem Handy')}${punkt('crew', 'Crew', p.crew ? 'Rangliste ansehen, Freunde einladen' : 'Rangliste mit Freunden, freiwillig')}${punkt('sicherung', 'Einstellungen und Sicherung', 'Name, Töne, Pausenzeit, Daten speichern')}${punkt('regeln', 'So funktioniert’s', 'Werte, Sterne, XP und Serie')}</ul></div>`;
}
const zielZeilen = z => ARTEN.map(a => `<div class="stufen k-${a}" data-art="${a}">${icon(a)}<b>${NAME[a]}</b><div>${['mindestens', 'höchstens'].map((t, i) => `<div class="schritt"><button type="button" data-act="zielS" data-i="${i}" data-d="-1" aria-label="${NAME[a]} ${t} weniger">−</button><div><b data-n="${i}">${z[a][i]}</b><small>${t}</small></div><button type="button" data-act="zielS" data-i="${i}" data-d="1" aria-label="${NAME[a]} ${t} mehr">+</button></div>`).join('')}</div></div>`).join('');
const zieleLesen = () => Object.fromEntries([...document.querySelectorAll('[data-art]')].map(d => [d.dataset.art, [0, 1].map(i => +d.querySelector(`[data-n="${i}"]`).textContent)]));
const zielEintrag = z => { const w = montag(heute()); return { id: 'ziel-' + w, k: 'ziel', ab: w, ...z }; };
const srvFelder = s => `<div class="feld"><label for="sP">Firebase-Projekt-ID</label><input id="sP" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(s && s.p)}" placeholder="z. B. wuzlkingz-12345"></div><div class="feld"><label for="sK">Web-API-Key</label><input id="sK" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(s && s.k)}" placeholder="AIza…"></div>`;
function kontoForm(art) {
  const s = serverVorschlag(), neu = art === 'neu';
  sheet(`<h2>${neu ? 'Konto anlegen' : 'Anmelden'}</h2><form data-form="konto" data-k="${art}">
    ${s ? '' : `<div class="feld"><label for="sLink">Einladungslink</label><input id="sLink" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://…"><p class="klein">Den Link bekommst du von der Person, die dich eingeladen hat.</p></div>`}
    <details><summary>${s ? 'Cloud-Verbindung ist eingetragen' : 'Eigenes Firebase-Projekt verwenden'}</summary><div class="form" style="padding-top:8px">${srvFelder(s)}<p class="klein">Es sind dieselben Angaben wie bei WuzlkingZ unter „Mehr“.</p></div></details>
    <div class="feld"><label for="kName">Name</label><input id="kName" maxlength="30" autocomplete="username" autocapitalize="off" value="${esc(neu ? profil().name : '')}" required></div>
    <div class="feld"><label for="kPw">Passwort</label><input id="kPw" type="password" autocomplete="${neu ? 'new' : 'current'}-password" minlength="${neu ? 8 : 1}" required></div>
    ${neu ? `<div class="feld"><label for="kPw2">Passwort wiederholen</label><input id="kPw2" type="password" autocomplete="new-password" required></div><p class="klein">Mindestens 8 Zeichen. Schreib es dir auf: Deine Daten sind damit verschlüsselt, deshalb kann es niemand zurücksetzen.</p>` : ''}
    <div class="fuss"><button type="button" class="btn" data-act="zu">Abbrechen</button><button class="btn haupt">${neu ? 'Konto anlegen' : 'Anmelden'}</button></div></form><button class="link" data-act="kontoForm" data-k="${neu ? 'login' : 'neu'}">${neu ? 'Ich habe schon ein Konto' : 'Neues Konto anlegen'}</button>`);
}
const crewSicht = () => {
  const p = profil(), w = montag(heute()), l = Object.entries(S.crew ? S.crew.m : {}).map(([id, m]) => ({ id, ...m, wxp: m.wo === w ? m.wxp : 0, z: m.wo === w ? m.z : m.z.map(([, b]) => [0, b]) })).sort((a, b) => b.wxp - a.wxp || b.xp - a.xp);
  sheet(`<h2>Crew</h2><p class="klein">Sortiert nach XP in dieser Woche. Andere sehen nur Name, Level, Serie und Wochenziele, keine Gewichte, Übungen oder Notizen.</p>
    ${l.length ? `<ol class="rang">${l.map((m, i) => `<li class="${m.id === p.mid ? 'ich' : ''}"><span class="zahl">${i + 1}</span><b>${esc(m.n)}</b><b>${zahl(m.wxp)} XP</b><small>Level ${m.l}, ${mehr(m.s, 'Woche', 'Wochen')} in Serie. ${ARTEN.map((a, j) => m.z[j][1] ? `${NAME[a]} ${m.z[j][0]}/${m.z[j][1]}` : '').filter(Boolean).join(', ')}</small></li>`).join('')}</ol>` : `<p class="leise">${S.crewFehler ? 'Die Rangliste ist gerade nicht erreichbar: ' + esc(S.crewFehler) : 'Rangliste wird geladen …'}</p>`}
    <button class="btn haupt" data-act="einladen">Freunde einladen</button><div class="fuss"><button class="btn" data-act="zu">Schließen</button><button class="btn rot" data-act="crewRaus">Crew verlassen</button></div>`);
};
const PH = [60, 90, 120, 180];

/* ================= Zeichnen ================= */
const seiten = { start: tabStart, verlauf: tabVerlauf, fort: tabFort, profil: tabProfil };
function einstieg() {
  return `<div class="einstieg">${szene({ kraft: 80, ausdauer: 80, fokus: 60 }, { haut: 1, haar: 0, frisur: 0, shirt: 0, extra: 'brille', ort: 'abend' }, 'stark')}<div class="logo"><span class="schrift">Vice</span><b class="anzeige">GYM</b></div>
    <div><h2>Deine Form ist deine Spielfigur</h2><p>Training, Cardio und Meditation machen sie stärker. Lässt du nach, baut sie ab.</p><button class="btn haupt breit" data-act="losgehts">Neu starten</button><button class="btn breit" data-act="kontoForm" data-k="login">Anmelden</button></div></div>`;
}
let letztesBild = '';
function zeichnen(sanft) {
  const voll = S.training && S.offen, da = !!profilVon(S.d), app = $('app');
  if (sanft && voll) return; // beim Trainieren nichts unter den Fingern wegziehen
  const html = !da ? einstieg() : voll ? vollTraining() : seiten[S.tab](), roh = html.replace(/z[a-z0-9]{5}(?=[hsmf]["\)])/g, '');
  if (sanft && roh === letztesBild) return; letztesBild = roh;
  document.body.classList.toggle('voll', !da || !!voll); app.innerHTML = html;
  $('nav').innerHTML = da && !voll ? [['start', 'Start'], ['verlauf', 'Verlauf'], null, ['fort', 'Fortschritt'], ['profil', 'Profil']].map(t => t ? `<button data-act="tab" data-k="${t[0]}" ${S.tab === t[0] ? 'aria-current="page"' : ''}>${ic(I[t[0]], '')}${t[1]}</button>` : `<button class="plus" data-act="plus" aria-label="Aktivität eintragen">${ic(I.plus, '')}</button>`).join('') : '';
}

/* ================= Aktionen ================= */
const sicher = (b, t = 'Wirklich? Noch einmal tippen') => { if (b.dataset.sicher) return true; b.dataset.sicher = 1; b.textContent = t; return false; };
const aktionen = {
  tab(b) { S.tab = b.dataset.k; S.tag = null; S.monat = null; zeichnen(); scrollTo(0, 0); },
  plus() { wahlNeu(); }, neuTag() { wahlNeu(S.tag); }, zu, filmZu,
  neu(b) { if ($('film').open) filmZu(); if (!$('sheet').open) S.tagNeu = null; formen[b.dataset.k](); },
  chip(b) { const war = b.getAttribute('aria-pressed') === 'true'; [...b.parentNode.children].forEach(c => c.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!(war && b.dataset.frei))); },
  weg(b) { if (!sicher(b)) return; if (loeschen(b.dataset.id)) { zu(); toast('Gelöscht'); } },
  oeffne(b) { eintragOeffnen(b.dataset.id); }, tag(b) { S.tag = S.tag === b.dataset.t ? null : b.dataset.t; zeichnen(); }, monat(b) { S.monat = b.dataset.m; S.tag = null; zeichnen(); },
  alleUe() { S.alleUe = !S.alleUe; zeichnen(); }, uebInfo(b) { uebInfo(b.dataset.id); },
  /* Training */
  trainKurz() { formen.trainKurz(); }, trainWeiter() { S.offen = true; wach(true); zeichnen(); scrollTo(0, 0); }, trainKlein() { S.offen = false; zeichnen(); scrollTo(0, 0); },
  trainStart(b) {
    const w = b.dataset.wie && S.d.items[b.dataset.wie], p = b.dataset.plan && (PLAENE.find(x => x.id === b.dataset.plan) || S.d.items[b.dataset.plan]);
    trainStart(w ? { name: w.name || 'Training', ex: w.ex.map(x => exNeu(x.e, x.s.length)) } : p ? { name: p.name, ex: p.ex.map(([e, n]) => exNeu(e, n)) } : {});
  },
  trainAendern(b) { const o = S.d.items[b.dataset.id]; if (S.training) return toast('Schließ zuerst das laufende Training ab.', true); trainStart({ ...klon(o), start: Date.now(), ex: o.ex.map(x => ({ e: x.e, s: x.s.map(s => [...s, 1]) })) }); },
  trainVerwerfen(b) { if (!sicher(b)) return; trainWeg(); zeichnen(); scrollTo(0, 0); }, trainFertig, exWahl() { uebungWahl(); },
  uMus(b) { uebungWahl($('uSuche').value, b.dataset.m == null ? null : +b.dataset.m); },
  exPlus(b) { S.training.ex.push(exNeu(b.dataset.id)); trainMerken(); zu(); zeichnen(); const l = document.querySelectorAll('.ueb'); l[l.length - 1].scrollIntoView({ block: 'center' }); },
  exWeg(b) { if (!sicher(b, 'Sicher?')) return; S.training.ex.splice(+b.dataset.i, 1); trainMerken(); zeichnen(); },
  satzPlus(b) { const s = S.training.ex[+b.dataset.i].s, l = s[s.length - 1]; s.push(l ? [l[0], l[1], 0] : [null, null, 0]); trainMerken(); zeichnen(); },
  satzMinus(b) { S.training.ex[+b.dataset.i].s.pop(); trainMerken(); zeichnen(); },
  satzOk(b) {
    const i = +b.dataset.i, j = +b.dataset.j, x = S.training.ex[i], s = x.s[j]; if (!s[2] && !s[1]) return toast((A().ueb[x.e] || {}).t === 't' ? 'Trag zuerst die Sekunden ein.' : 'Trag zuerst die Wiederholungen ein.', true);
    s[2] = s[2] ? 0 : 1; trainMerken(); zeichnen();
    if (s[2] && !S.training.id && !S.training.tag) { const v = A().verlauf[x.e], u = A().ueb[x.e]; if (v && v.best && u && satzWert(u.t, [s[0] || 0, s[1]]) > v.best.wert + 1e-6 && !x.s.some((y, n) => n !== j && y[2] && satzWert(u.t, [y[0] || 0, y[1]]) >= satzWert(u.t, [s[0] || 0, s[1]]))) toast('Neuer Rekord: ' + satzText(u.t, [s[0] || 0, s[1]])); rastStart(profil().rast || 90); }
  },
  alleOk() { S.training.ex.forEach(x => x.s.forEach(s => { if (s[1]) s[2] = 1; })); trainMerken(); zeichnen(); trainFertig(); },
  rastPlus() { rast.bis += 15000; rast.ganz += 15; rastTick(); }, rastWeg,
  uebNeu() { sheet(`<h2>Eigene Übung</h2><form data-form="uebung"><div class="feld"><label for="uName">Name</label><input id="uName" maxlength="60" required value="${esc($('uSuche') ? $('uSuche').value : '')}"></div><div class="feld"><b>Muskelgruppe</b>${chips('m', MUSKELN.map((m, i) => [i, m]), S.wahlM || 0)}</div><div class="feld"><b>Was zählst du?</b>${chips('t', [['w', 'Gewicht und Wiederholungen'], ['b', 'Wiederholungen ohne Gerät'], ['t', 'Sekunden']], 'w')}</div>${fussNeu({}, 'Anlegen')}</form>`, '#uName'); },
  /* Meditation */
  mediStart() { mediStart(chipWert('art') || 'Stille', +(chipWert('min') || 10)); }, medNach() { formen.medNach(); },
  mediEnde(b) { const min = Math.floor((Date.now() - S.medi.start) / 6e4); if (min >= 1) { if (sicher(b, `Beenden und ${mehr(min, 'Minute', 'Minuten')} speichern`)) mediFertig(min); } else if (sicher(b, 'Abbrechen, ohne zu speichern')) { S.medi = null; merke('medi', null); wach(false); filmZu(); } },
  /* Ziele, Pause, Erinnerung */
  zieleForm() { sheet(`<h2>Wochenziele</h2><p class="klein">Beim Mindestwert ist die Woche geschafft, bis zum Höchstwert gibt es Bonus-XP. Neue Ziele gelten ab dieser Woche. 0 heißt: zählt nicht mit.</p><form data-form="ziele">${zielZeilen(A().woche.z)}${fussNeu({})}</form>`); },
  zielS(b) { const d = b.closest('[data-art]'), i = +b.dataset.i, n = [0, 1].map(k => d.querySelector(`[data-n="${k}"]`)), v = n.map(x => +x.textContent); v[i] = Math.max(0, Math.min(14, v[i] + +b.dataset.d)); if (v[0] > v[1]) v[1 - i] = v[i]; n.forEach((x, k) => x.textContent = v[k]); },
  pauseForm() { const p = A().pause; if (p) return sheet(`<h2>Pause läuft</h2><p>Seit ${tagText(p.von)}${p.bis ? `, bis ${tagText(p.bis)}` : ''}. Deine Werte und deine Serie bleiben, wie sie sind.</p><div class="fuss"><button class="btn" data-act="zu">Schließen</button><button class="btn haupt" data-act="pauseEnde">Pause beenden</button></div>`);
    sheet(`<h2>Pause machen</h2><p class="klein">Deine Werte sinken nicht, und eine Woche mit mindestens 3 Pausentagen bricht deine Serie nicht. Eintragen kannst du trotzdem.</p><form data-form="pause">${chips('grund', ['Urlaub', 'Krank', 'Verletzt', 'Anderes'].map(g => [g, g]), 'Urlaub')}<div class="duo"><div class="feld"><label for="pVon">Von</label><input type="date" id="pVon" value="${heute()}" max="${heute()}" required></div><div class="feld"><label for="pBis">Bis (freiwillig)</label><input type="date" id="pBis" min="${heute()}"></div></div>${fussNeu({}, 'Pause starten')}</form>`); },
  pauseEnde() { const p = A().pause; if (p) p.von >= heute() ? loeschen(p.id) : speichern({ ...p, bis: tagPlus(heute(), -1) }); if ($('sheet').open) zu(); toast('Willkommen zurück'); },
  termine() {
    const T = profil().termine || {}, std = { train: '18:00', cardio: '18:00', med: '07:30' };
    sheet(`<h2>Erinnerungen</h2><p class="klein">Wähl feste Tage. Die App zeigt sie dir auf der Startseite. Mit „In den Kalender“ bekommst du eine Datei mit Terminen, die dein Handy 15 Minuten vorher meldet, auch wenn die App zu ist.</p><form data-form="termine">${ARTEN.map(a => { const t = T[a] || {}, tage = Array.isArray(t.tage) ? t.tage : []; return `<fieldset class="form" data-termin="${a}" style="gap:8px"><legend style="margin-bottom:8px">${NAME[a]}</legend><div class="chips">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => `<button type="button" class="chip" style="padding:6px 0;flex:1 1 38px;text-align:center" data-act="tagAn" data-i="${i}" aria-pressed="${tage.includes(i)}">${d}</button>`).join('')}</div><input type="time" aria-label="Uhrzeit ${NAME[a]}" value="${esc(t.zeit || std[a])}" required></fieldset>`; }).join('')}<div class="fuss"><button class="btn" name="nur">Nur speichern</button><button class="btn haupt" name="ics">In den Kalender</button></div></form><button class="link" data-act="zu">Abbrechen</button>`);
  },
  tagAn(b) { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); },
  /* Figur */
  figur() {
    const s = stil(), l = A().level, wahl = (k, L) => `<div class="chips">${L.map(([id, n, ab]) => `<button class="chip" data-act="stil" data-k="${k}" data-v="${id}" aria-pressed="${s[k] === id}" ${ab > l ? 'disabled' : ''}>${n}${ab > l ? ` (Level ${ab})` : ''}</button>`).join('')}</div>`, farb = (k, L, n) => `<div class="farben">${L.map((c, i) => `<button data-act="stil" data-k="${k}" data-v="${i}" data-n="1" style="--c:${c}" aria-label="${n} ${i + 1}" aria-pressed="${s[k] === i}"></button>`).join('')}</div>`;
    const oben = $('sheet').open ? $('sheet').scrollTop : 0;
    sheet(`<h2>Deine Figur</h2><div class="spiegel">${szene(werteFigur(A().werte), s, 'stand', true)}</div><div class="feld"><b>Hautton</b>${farb('haut', HAUT, 'Hautton')}</div><div class="feld"><b>Frisur</b>${`<div class="chips">${FRISUREN.map((f, i) => `<button class="chip" data-act="stil" data-k="frisur" data-v="${i}" data-n="1" aria-pressed="${s.frisur === i}">${f}</button>`).join('')}</div>`}</div><div class="feld"><b>Haarfarbe</b>${farb('haar', HAAR, 'Haarfarbe')}</div><div class="feld"><b>Shirt</b>${farb('shirt', SHIRTS, 'Shirtfarbe')}</div><div class="feld"><b>Extra</b>${wahl('extra', EXTRAS)}</div><div class="feld"><b>Ort</b>${wahl('ort', ORTE)}</div><button class="btn haupt" data-act="zu">Fertig</button>`);
    $('sheet').scrollTop = oben;
  },
  stil(b) { profilSetzen({ stil: { ...stil(), [b.dataset.k]: b.dataset.n ? +b.dataset.v : b.dataset.v } }); aktionen.figur(); },
  /* Pläne und Übungen */
  verwalten() {
    const P = liste(S.d, 'plan'), U = liste(S.d, 'uebung'), z = (o, t) => `<li><div><span><b>${esc(o.name)}</b><small>${t}</small></span><button class="link rot" data-act="itemWeg" data-id="${o.id}">Löschen</button></div></li>`;
    sheet(`<h2>Pläne und Übungen</h2><section><h3>Deine Pläne</h3>${P.length ? `<ul class="plist">${P.map(p => z(p, p.ex.map(e => esc(uebName(e[0]))).join(', '))).join('')}</ul>` : '<p class="leise">Noch keine. Hak beim Abschließen eines Trainings „Als eigenen Plan speichern“ an.</p>'}</section><section><h3>Eigene Übungen</h3>${U.length ? `<ul class="plist">${U.map(u => z(u, MUSKELN[u.m])).join('')}</ul>` : '<p class="leise">Noch keine. Beim Auswählen einer Übung kannst du eigene anlegen.</p>'}</section><button class="btn" data-act="zu">Schließen</button>`);
  },
  itemWeg(b) { if (!sicher(b, 'Sicher?')) return; loeschen(b.dataset.id); aktionen.verwalten(); },
  /* Konto */
  losgehts() { sheet(`<h2>Neu starten</h2><form data-form="neustart"><div class="feld"><label for="nName">Wie heißt du?</label><input id="nName" maxlength="30" autocomplete="nickname" required></div><div><b>Was nimmst du dir pro Woche vor?</b><p class="klein">Beim Mindestwert ist das Ziel geschafft, bis zum Höchstwert gibt es Bonus. Du kannst es jederzeit ändern.</p></div>${zielZeilen(STANDARD_ZIEL)}<button class="btn haupt">Los geht’s</button></form>`); },
  kontoForm(b) { kontoForm(b.dataset.k); },
  konto() {
    if (!S.konto) return kontoForm('neu');
    sheet(`<h2>Konto</h2><p>Angemeldet als <b>${esc(S.konto.name)}</b>. ${S.online ? lies('ungesichert') ? 'Änderungen werden gerade hochgeladen.' : 'Alles ist gesichert.' : `Gerade keine Verbindung (${esc(S.fehler)}). Deine Einträge bleiben am Handy und werden später hochgeladen.`}</p><p class="klein">In der Cloud liegen deine Daten nur verschlüsselt. Lesen kann sie nur, wer deinen Namen und dein Passwort kennt.</p>
      <button class="btn" data-act="syncJetzt">Jetzt abgleichen</button><button class="btn" data-act="pwForm">Passwort ändern</button><button class="btn" data-act="abmelden">Abmelden</button><button class="btn" data-act="zu">Schließen</button><button class="link rot" data-act="kontoWeg">Konto und Daten löschen</button>`);
  },
  async syncJetzt() { toast('Gleiche ab …'); toast(await abgleich() ? 'Alles ist gesichert' : 'Keine Verbindung: ' + S.fehler, !S.online); if ($('sheet').open) aktionen.konto(); },
  pwForm() { sheet(`<h2>Passwort ändern</h2><form data-form="passwort"><input type="text" autocomplete="username" value="${esc(S.konto.name)}" hidden><div class="feld"><label for="pAlt">Bisheriges Passwort</label><input id="pAlt" type="password" autocomplete="current-password" required></div><div class="feld"><label for="kPw">Neues Passwort</label><input id="kPw" type="password" autocomplete="new-password" minlength="8" required></div><div class="feld"><label for="kPw2">Neues Passwort wiederholen</label><input id="kPw2" type="password" autocomplete="new-password" required></div><p class="klein">Auf anderen Geräten musst du dich danach neu anmelden.</p>${fussNeu({}, 'Ändern')}</form>`); },
  async abmelden(b) {
    b.disabled = true; const ok = await abgleich(); b.disabled = false; if (!ok && !b.dataset.sicher) { toast('Nicht alles ist hochgeladen. Wenn du dich jetzt abmeldest, können Einträge verloren gehen.', true); return void sicher(b, 'Trotzdem abmelden'); }
    allesWeg(); toast('Abgemeldet');
  },
  async kontoWeg(b) {
    if (!sicher(b, 'Endgültig löschen? Noch einmal tippen')) return; const k = S.konto, p = profil();
    try { if (laeuft) await laeuft; if (p.crew) await Ablage.aendern(k.srv, p.crew, j => { const c = crewLesen(j); delete c.m[p.mid]; return JSON.stringify(c); }); await Ablage.aendern(k.srv, k.doc, () => '{"geloescht":1}'); allesWeg(); toast('Konto gelöscht'); }
    catch (e) { toast('Löschen hat nicht geklappt: ' + e.message, true); }
  },
  /* Crew */
  async crew() {
    const p = profil();
    if (!S.konto) return sheet('<h2>Crew</h2><p>Mit einer Crew siehst du eine Rangliste mit deinen Freunden. Dafür brauchst du ein Konto.</p><button class="btn haupt" data-act="kontoForm" data-k="neu">Konto anlegen</button><button class="btn" data-act="zu">Schließen</button>');
    if (!p.crew) return sheet(`<h2>Crew</h2><p>Eine Crew ist eine Rangliste mit Freunden. Andere sehen nur Name, Level, Serie und Wochenziele, keine Gewichte, Übungen oder Notizen.</p><button class="btn haupt" data-act="crewNeu">Neue Crew gründen</button><form data-form="crewLink"><div class="feld"><label for="cLink">Oder Einladungslink einfügen</label><input id="cLink" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://…" required></div><button class="btn">Beitreten</button></form><button class="btn" data-act="zu">Schließen</button>`);
    S.crewFehler = null; crewSicht(); try { await crewMelden(true); } catch (e) { S.crewFehler = e.message; } if ($('sheet').open && $('sheet').querySelector('[data-act=einladen]')) crewSicht();
  },
  crewNeu() { crewBeitreten('vicecrew-' + zufallsCode(20)); },
  async einladen() {
    const link = linkBauen(location.origin + location.pathname, { p: S.konto.srv.p, k: S.konto.srv.k, c: profil().crew });
    if (navigator.share) try { return await navigator.share({ title: 'Vice Gym', text: 'Komm in meine Vice-Gym-Crew:', url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Link kopiert'); } catch (e) { sheet(`<h2>Einladungslink</h2><p class="lk">${esc(link)}</p><button class="btn" data-act="zu">Schließen</button>`); }
  },
  async crewRaus(b) { if (!sicher(b, 'Sicher?')) return; const p = profil(); try { await Ablage.aendern(S.konto.srv, p.crew, j => { const c = crewLesen(j); delete c.m[p.mid]; return JSON.stringify(c); }); profilSetzen({ crew: null }); S.crew = null; merke('crewgemeldet', null); zu(); toast('Crew verlassen'); } catch (e) { toast('Das hat nicht geklappt: ' + e.message, true); } },
  crewJa() { const c = S.einladung.c; S.einladung = null; crewBeitreten(c); },
  /* Einstellungen */
  sicherung() { const p = profil(); sheet(`<h2>Einstellungen</h2><form data-form="einst"><div class="feld"><label for="eName">Name</label><input id="eName" maxlength="30" value="${esc(p.name)}" required></div><div class="feld"><b>Pause zwischen Sätzen</b>${chips('rast', PH.map(s => [s, s < 60 ? s + ' s' : dauer(s) + ' min']), p.rast || 90)}</div><label class="haken"><input type="checkbox" id="eTon" ${p.stumm ? '' : 'checked'}>Töne und Gong</label>${fussNeu({})}</form><h3>Sicherung</h3><p class="klein">Die Datei enthält alle deine Einträge. Beim Laden kommen sie zu den vorhandenen dazu.</p><div class="reihe"><button class="btn" data-act="export">Daten speichern</button><button class="btn" data-act="import">Daten laden</button></div>`); },
  export() { datei(JSON.stringify(S.d), `vice-gym-${heute()}.json`, 'application/json'); }, import() { $('datei').click(); },
  importJa() { uebernehmen(mischen(S.d, S.imp)); S.imp = null; if (S.konto) merke('ungesichert', 1); zu(); zeichnen(); abgleichBald(); toast('Daten geladen'); },
  sterneInfo() { aktionen.regeln(); },
  regeln() { sheet(`<h2>So funktioniert’s</h2><section><h3>Werte</h3><p>Training bringt Kraft, Cardio Ausdauer, Meditation Fokus. Je höher ein Wert, desto langsamer steigt er. Machst du länger nichts, sinkt er: Wie viele Tage frei sind, richtet sich nach deinem Ziel. Bei 2× pro Woche sind es ${schonfrist(2)} Tage, bei 3× ${schonfrist(3)}.</p></section><section><h3>Fahndungssterne</h3><p>Je knapper es für dein Wochenziel wird, desto mehr Sterne leuchten. Trainieren lässt sie verschwinden.</p></section><section><h3>XP und Level</h3><p>Jede Einheit bringt XP. Dazu kommen ${XP_ZIEL} pro erreichtem Wochenziel, ${XP_BONUS} für den Bonus, ${XP_WOCHE}, wenn alle Ziele einer Woche geschafft sind, und ${XP_MISSION} pro Mission. Pro Tag zählen höchstens zwei Einheiten derselben Art für XP. Mit neuen Leveln schaltest du Orte und Extras für deine Figur frei.</p></section><section><h3>Serie</h3><p>Jede Woche von Montag bis Sonntag, in der du alle Mindestziele schaffst, verlängert die Serie. Urlaub und Krankheit unterbrechen sie nicht, wenn du unter Profil eine Pause einträgst.</p></section><button class="btn haupt" data-act="zu">Alles klar</button>`); },
};
function datei(inhalt, name, typ) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function allesWeg() { clearTimeout(spaeter); S.konto = null; S.crew = null; S.d = leer(); S.training = null; S.offen = false; S.tab = 'start'; ['konto', 'daten', 'training', 'ungesichert', 'crewgemeldet', 'zuletzt'].forEach(k => merke(k, null)); rastWeg(); if ($('sheet').open) zu(); zeichnen(); }
async function crewBeitreten(code) {
  const p = profil(); if (!S.konto || p.crew === code) return void ($('sheet').open && zu());
  if (p.crew) try { await Ablage.aendern(S.konto.srv, p.crew, j => { const c = crewLesen(j); delete c.m[p.mid]; return JSON.stringify(c); }); } catch (e) { return toast('Das hat nicht geklappt: ' + e.message, true); }
  S.crew = null; profilSetzen({ crew: code, mid: p.mid || uid() }); aktionen.crew();
}

/* ================= Formulare ================= */
const minuten = () => { const m = ausText($('fMin').value); if (!m || m > 1440) { toast('Bitte trag die Dauer in Minuten ein.', true); $('fMin').focus(); return null; } return m; };
async function kontoLos(srv, name, pw) { const k = await kontoAbleiten(srv.p, name, pw); return { ...k, srv, name: name.trim().replace(/\s+/g, ' ') }; }
function kontoSetzen(k) { S.konto = k; merke('konto', k); merke('server', k.srv); S.online = true; S.fehler = null; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); }
const formulare = {
  cardio(f) { const min = minuten(); if (!min) return; const kmT = $('fKm').value.trim(), km = kmT ? ausText(kmT) : null; if (kmT && !km) return toast('Die Strecke muss eine Zahl sein, z. B. 5,2.', true); buchen({ id: f.dataset.id || uid(), k: 'cardio', min, art: chipWert('art') || 'Anderes', ...(km ? { km } : {}), ...formBasis() }, !f.dataset.id); },
  med(f) { const min = minuten(); if (min) buchen({ id: f.dataset.id || uid(), k: 'med', min, art: chipWert('art') || 'Stille', ...formBasis() }, !f.dataset.id); },
  kg(f) { const kg = ausText($('fKg').value); if (!kg || kg < 20 || kg > 400) return toast('Bitte trag dein Gewicht in kg ein, z. B. 78,5.', true); buchen({ id: f.dataset.id || uid(), k: 'kg', kg, tag: $('fTag').value }, !f.dataset.id); },
  trainKurz() { const min = minuten(); if (min) buchen({ id: uid(), k: 'train', min, name: $('fName').value.trim() || 'Training', ex: [], ...formBasis() }, true); },
  train() {
    const min = minuten(); if (!min) return; const T = S.training, ex = T.ex.map(x => ({ e: x.e, s: x.s.filter(s => s[2] && s[1]).map(s => [s[0] || 0, s[1]]) })).filter(x => x.s.length), name = $('fName').value.trim() || 'Training', plan = $('fPlan') && $('fPlan').checked, o = { id: T.id || uid(), k: 'train', min, name, ex, ...formBasis() };
    if (!tagOk(o.tag) || o.tag > heute()) return toast('Bitte wähle einen Tag, der nicht in der Zukunft liegt.', true);
    if (!eintragOk({ ...o, u: 'x' })) return toast('Bitte prüfe die Zahlen bei deinen Sätzen.', true);
    const neu = !T.id; if (plan) speichern({ id: uid(), k: 'plan', name, ex: ex.map(x => [x.e, x.s.length]) }); trainWeg(); buchen(o, neu); scrollTo(0, 0);
  },
  uebung() { const name = $('uName').value.trim(); if (!name) return; const id = uid(); if (!speichern({ id, k: 'uebung', name, m: +(chipWert('m') || 0), t: chipWert('t') || 'w' })) return; if (S.training) { S.training.ex.push(exNeu(id)); trainMerken(); } zu(); zeichnen(); },
  ziele() { if (speichern(zielEintrag(zieleLesen()))) { zu(); toast('Ziele gespeichert'); } },
  pause() { const von = $('pVon').value, bis = $('pBis').value; if (bis && bis < von) return toast('Das Ende liegt vor dem Anfang.', true); if (speichern({ id: uid(), k: 'pause', von, bis: bis || null, grund: chipWert('grund') || '' })) { zu(); toast('Pause eingetragen'); } },
  termine(f, art) {
    const T = {}; f.querySelectorAll('[data-termin]').forEach(d => T[d.dataset.termin] = { tage: [...d.querySelectorAll('[aria-pressed=true]')].map(b => +b.dataset.i), zeit: d.querySelector('input').value });
    if (art === 'ics' && !ARTEN.some(a => T[a].tage.length)) return toast('Wähl zuerst mindestens einen Tag.', true);
    if (!profilSetzen({ termine: T })) return; zu();
    if (art === 'ics') { datei(kalender(ARTEN.map(a => ({ a, titel: 'Vice Gym: ' + NAME[a], min: { train: 60, cardio: 40, med: 15 }[a], ...T[a] })), heute()), 'vice-gym.ics', 'text/calendar'); toast('Öffne die Datei, um die Termine zu übernehmen.'); } else toast('Gespeichert');
  },
  neustart() {
    const name = $('nName').value.trim().replace(/\s+/g, ' '); if (!name) return;
    if (speichern({ id: 'profil', k: 'profil', name, seit: heute(), mid: uid() }, zielEintrag(zieleLesen()))) { zu(); merke('zuletzt', { tag: heute(), w: A().werte }); scrollTo(0, 0); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); if (lies('server')) kontoForm('neu'); }
  },
  einst() { const n = $('eName').value.trim(); if (n && profilSetzen({ name: n, rast: +(chipWert('rast') || 90), stumm: !$('eTon').checked })) { zu(); toast('Gespeichert'); } },
  crewLink() { const l = linkLesen($('cLink').value); if (!l || !l.c) return toast('Das ist kein vollständiger Crew-Link. Bitte den ganzen Link kopieren.', true); if (l.p !== S.konto.srv.p) return toast('Diese Crew liegt in einem anderen Firebase-Projekt als dein Konto.', true); crewBeitreten(l.c); },
  async konto(f) {
    const neu = f.dataset.k === 'neu', name = $('kName').value, pw = $('kPw').value; let srv = null;
    if ($('sLink') && $('sLink').value.trim()) { srv = linkLesen($('sLink').value); if (!srv) return toast('Der Einladungslink ist nicht vollständig.', true); if (srv.c) S.einladung = srv; srv = { p: srv.p, k: srv.k }; }
    if (!srv) srv = { p: $('sP').value.trim(), k: $('sK').value.trim() }; if (!srv.p || !srv.k) return toast('Es fehlt der Einladungslink oder die Firebase-Verbindung.', true);
    if (!name.trim()) return; if (neu && pw !== $('kPw2').value) return toast('Die beiden Passwörter sind nicht gleich.', true); if (neu && pw.length < 8) return toast('Das Passwort braucht mindestens 8 Zeichen.', true);
    const b = f.querySelector('.haupt'), t = b.textContent; b.disabled = true; b.textContent = 'Einen Moment …';
    try {
      const k = await kontoLos(srv, name, pw), { json } = await Ablage.lesen(srv, k.doc), weg = json && JSON.parse(json).geloescht;
      if (neu) {
        if (json && !weg) throw new Error('Dieses Konto gibt es schon. Melde dich damit an oder nimm einen anderen Namen.');
        if (!profilVon(S.d)) uebernehmen({ v: 1, items: { ...S.d.items, profil: { id: 'profil', k: 'profil', u: stempel(), name: k.name, seit: heute(), mid: uid() }, ...(liste(S.d, 'ziel').length ? {} : (z => ({ [z.id]: { ...z, u: stempel() } }))(zielEintrag(STANDARD_ZIEL))) } });
        const paket = await verschluesseln(S.d, k.schluessel); await Ablage.aendern(srv, k.doc, () => paket);
      } else {
        if (!json || weg || JSON.parse(json).umzug) throw new Error('Name oder Passwort stimmt nicht.');
        const fern = await paketLesen(json, k.schluessel), hier = Object.values(S.d.items).filter(o => !o.x && [...ARTEN, 'kg'].includes(o.k)).length;
        if (hier) { S.anmelden = { k, fern }; return sheet(`<h2>Einträge mitnehmen?</h2><p>Auf diesem Handy ${hier === 1 ? 'ist' : 'sind'} schon ${mehr(hier, 'Eintrag', 'Einträge')} ohne Konto. Sollen sie in dein Konto übernommen werden?</p><div class="fuss"><button class="btn" data-act="anmeldeNein">Nein, verwerfen</button><button class="btn haupt" data-act="anmeldeJa">Ja, übernehmen</button></div>`); }
        merke('daten', null); S.d = leer(); uebernehmen(fern);
      }
      kontoSetzen(k); if ($('sheet').open) zu(); zeichnen(); scrollTo(0, 0); toast(neu ? 'Konto angelegt. Deine Daten sind gesichert.' : 'Willkommen zurück, ' + profil().name); abgleich(); crewFrage();
    } catch (e) { b.disabled = false; b.textContent = t; toast(e.message === 'Failed to fetch' || e.message === 'Load failed' ? 'Keine Verbindung. Bist du online?' : e.message, true); }
  },
  async passwort(f) {
    const pw = $('kPw').value; if (pw !== $('kPw2').value) return toast('Die beiden Passwörter sind nicht gleich.', true); const b = f.querySelector('.haupt'); b.disabled = true;
    try {
      const alt = S.konto; if ((await kontoAbleiten(alt.srv.p, alt.name, $('pAlt').value)).doc !== alt.doc) throw new Error('Das bisherige Passwort stimmt nicht.');
      if (!await abgleich()) throw new Error('Keine Verbindung. Versuch es später noch einmal.');
      const k = await kontoLos(alt.srv, alt.name, pw); if (k.doc === alt.doc) throw new Error('Das ist dasselbe Passwort wie bisher.');
      const paket = await verschluesseln(S.d, k.schluessel); await Ablage.aendern(k.srv, k.doc, () => paket); kontoSetzen(k); await Ablage.aendern(alt.srv, alt.doc, () => '{"umzug":1}'); zu(); toast('Passwort geändert');
    } catch (e) { b.disabled = false; toast(e.message, true); }
  },
};
aktionen.anmeldeJa = () => anmelden(true); aktionen.anmeldeNein = b => { if (sicher(b, 'Sicher? Dann sind sie weg')) anmelden(false); };
function anmelden(mit) {
  const { k, fern } = S.anmelden, hier = S.d; S.anmelden = null; merke('daten', null); S.d = leer();
  if (mit) { const items = { ...hier.items }; delete items.profil; Object.values(items).forEach(o => { if (o.k === 'ziel') delete items[o.id]; }); uebernehmen(mischen(fern, { v: 1, items })); merke('ungesichert', 1); } else uebernehmen(fern);
  kontoSetzen(k); zu(); zeichnen(); toast('Willkommen zurück, ' + profil().name); abgleich(); crewFrage();
}
/* Einladung: Verbindung merken und nach der Anmeldung fragen, ob man der Crew beitreten will */
function crewFrage() { const c = S.einladung && S.einladung.c; if (!c || !S.konto || $('film').open) return; if (profil().crew === c || S.einladung.p !== S.konto.srv.p) { S.einladung = null; return; } sheet(`<h2>Crew beitreten?</h2><p>Du wurdest in eine Crew eingeladen. In der Rangliste sehen die anderen deinen Namen, dein Level, deine Serie und deine Wochenziele, sonst nichts.</p><div class="fuss"><button class="btn" data-act="zu">Nein danke</button><button class="btn haupt" data-act="crewJa">Beitreten</button></div>`); }
function einladung() {
  if (!location.hash.startsWith('#einladung=')) return; const l = linkLesen(location.hash); history.replaceState(null, '', location.pathname); if (!l) return toast('Der Einladungslink ist nicht vollständig.', true);
  S.einladung = l; if (S.konto) return crewFrage(); merke('server', { p: l.p, k: l.k }); if (profilVon(S.d)) kontoForm('neu'); else toast('Einladung erkannt. Starte neu oder melde dich an.');
}

/* ================= Ereignisse ================= */
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) aktionen[b.dataset.act](b); else if (e.target === $('sheet') && !$('sheet').querySelector('form')) zu(); });
document.addEventListener('submit', e => { e.preventDefault(); formulare[e.target.dataset.form](e.target, e.submitter && e.submitter.name); });
document.addEventListener('input', e => {
  if (e.target.id === 'uSuche') return filtern(); const k = e.target.dataset.satz; if (!k || !S.training) return;
  const [i, j, n] = k.split(',').map(Number), s = S.training.ex[i].s[j], v = e.target.value.trim() ? ausText(e.target.value) : null; s[n] = v == null ? null : Math.min(v, n ? 36000 : 2000); trainMerken();
});
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.satz) e.target.select(); tippZeigen(e); });
$('film').addEventListener('cancel', e => { e.preventDefault(); if (!S.medi) filmZu(); });
$('sheet').addEventListener('close', () => rette($('sheet')));
function tippZeigen(e) {
  const m = e.target.closest && e.target.closest('[data-tipp]'), t = $('tipp'); if (!m) { t.className = ''; return; }
  const dlg = m.closest('dialog'); (dlg || document.body).append(t); t.textContent = m.dataset.tipp; t.className = 'an'; const r = m.getBoundingClientRect(), b = t.getBoundingClientRect();
  t.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) + 'px'; t.style.top = Math.max(8, r.top - b.height - 6) + 'px';
}
document.addEventListener('pointerover', tippZeigen); document.addEventListener('scroll', () => $('tipp').className = '', { passive: true, capture: true });
$('datei').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { S.imp = pruefen(JSON.parse(await f.text())); const n = Object.values(S.imp.items).filter(o => !o.x && [...ARTEN, 'kg'].includes(o.k)).length; sheet(`<h2>Daten laden?</h2><p>Die Sicherung enthält ${mehr(n, 'Eintrag', 'Einträge')}. Sie kommen zu deinen vorhandenen dazu. Gibt es einen Eintrag schon, bleibt der neuere.</p><div class="fuss"><button class="btn" data-act="zu">Abbrechen</button><button class="btn haupt" data-act="importJa">Laden</button></div>`); }
  catch (err) { toast('Laden hat nicht geklappt: ' + (err instanceof SyntaxError ? 'Das ist keine Vice-Gym-Sicherung.' : err.message), true); }
});

/* ================= Start ================= */
try { S.d = pruefen(lies('daten') || leer()); } catch (e) { merke('kaputt', lies('daten')); }
S.konto = lies('konto'); S.training = lies('training'); S.medi = lies('medi'); S.offen = !!S.training;
zeichnen();
if (S.medi && profilVon(S.d)) { if (Date.now() - S.medi.start >= S.medi.min * 6e4) mediFertig(S.medi.min); else { mediZeigen(); wach(true); } }
einladung(); addEventListener('hashchange', einladung);
let tagAkt = heute();
if (profilVon(S.d) && !$('sheet').open && !$('film').open) statuscheck();
abgleich();
setInterval(() => { rastTick(); mediTick(); const u = $('tUhr'); if (u && S.training && !S.training.id && !S.training.tag) u.textContent = dauer((Date.now() - S.training.start) / 1000); }, 500);
setInterval(() => { if (!document.hidden) abgleich(); }, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return void (S.konto && lies('ungesichert') && abgleich());
  if (S.offen && S.training || S.medi) wach(true);
  if (tagAkt !== heute()) { tagAkt = heute(); zeichnen(true); if (profilVon(S.d) && !$('sheet').open && !$('film').open) statuscheck(); }
  abgleich();
});
addEventListener('online', abgleich);
addEventListener('storage', e => { if (e.key === 'vg-daten' && e.newValue) try { S.d = mischen(S.d, pruefen(JSON.parse(e.newValue))); zeichnen(true); } catch (x) { } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
