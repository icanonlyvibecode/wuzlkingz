/* Badminton-Runde: Oberfläche, Speicherung und Cloud-Abgleich. Die Spiellogik steht in logik.js. */
{
const $ = id => document.getElementById(id), H = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const jetzt = () => new Date().toISOString();
const plus = x => x > 0 ? '+' + x : String(x).replace('-', '−');
const mehr = (n, e, m) => n + ' ' + (n === 1 ? e : m);
const ENTWURF = H.hasAttribute('data-entwurf'); // Vorschau: Beispieldaten, nichts wird gespeichert
const speicher = {};
const lies = (k, def = null) => { try { const v = ENTWURF ? speicher[k] : localStorage.getItem('bd-' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
const merke = (k, v) => { const t = JSON.stringify(v); if (ENTWURF) speicher[k] = t; else localStorage.setItem('bd-' + k, t); };
const DESIGNS = [['feld', 'Spielfeld'], ['tafel', 'Anzeigetafel'], ['plan', 'Spielplan']];

const S = { tab: 'spiel', art: 'lokal', daten: null, fern: null, online: true, fehler: null, pick: null, filter: { mode: 2, runde: false }, wahl: null, eingabe: null };

/* ================= Speicherung und Cloud (Firebase Firestore wie bei WuzlkingZ) ================= */
const Cloud = {
  cfg: null, // { project, key, code }
  url() { const e = encodeURIComponent, c = this.cfg; return `https://firestore.googleapis.com/v1/projects/${e(c.project)}/databases/(default)/documents/ligen/${e(c.code)}?key=${e(c.key)}`; },
  async get() {
    const r = await fetch(this.url(), { cache: 'no-store' });
    if (r.status === 404) return { data: leer(), da: false };
    if (!r.ok) throw await httpFehler(r);
    const j = await r.json(), t = j.fields && j.fields.json && j.fields.json.stringValue;
    return { data: t ? pruefen(JSON.parse(t)) : leer(), da: true, zeit: j.updateTime };
  },
  // Schreibt nur, wenn seit dem Lesen niemand anderes geschrieben hat
  async put(d, zeit) {
    const pre = zeit ? 'currentDocument.updateTime=' + encodeURIComponent(zeit) : 'currentDocument.exists=false';
    const r = await fetch(this.url() + '&' + pre, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(d) }, updated: { stringValue: d.updated || '' } } }) });
    if (!r.ok) throw await httpFehler(r);
  },
};
async function httpFehler(r) {
  let j = {}; try { j = await r.json(); } catch (e) { }
  const st = j.error && j.error.status || '', e = new Error(j.error && j.error.message || 'HTTP ' + r.status);
  e.konflikt = st === 'FAILED_PRECONDITION' || st === 'ALREADY_EXISTS' || r.status === 409;
  return e;
}
const wartend = () => lies('wartend', []);
function ansicht() {
  if (S.art === 'lokal') return S.daten || leer();
  const d = clone(S.fern || leer());
  for (const op of wartend()) try { anwenden(d, op); } catch (e) { }
  return d;
}
let bild = '';
function auffrischen(immer = true) {
  S.daten = ansicht();
  const neu = JSON.stringify([S.daten, S.online, wartend().length]);
  if (!immer && (neu === bild || $('app').contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) return;
  bild = neu; zeichnen();
}
let laeuft = false, nochmal = false;
async function abgleich() {
  if (S.art !== 'cloud') return;
  if (laeuft) { nochmal = true; return; }
  laeuft = true; let geaendert = false;
  try {
    for (let i = 0; i < 6; i++) {
      const { data, da, zeit } = await Cloud.get(), ops = wartend();
      if (!ops.length) { S.fern = data; break; }
      const pannen = [];
      for (const op of ops) try { anwenden(data, op); } catch (e) { pannen.push(e.message); }
      data.rev++; data.updated = jetzt();
      try { await Cloud.put(data, da ? zeit : null); }
      catch (e) { if (e.konflikt) { await new Promise(r => setTimeout(r, 250 * (i + 1))); continue; } throw e; }
      const weg = new Set(ops.map(o => o.opId));
      merke('wartend', wartend().filter(o => !weg.has(o.opId)));
      S.fern = data; geaendert = true;
      pannen.forEach(m => toast('Nicht übernommen: ' + m, true));
      if (!wartend().length) break;
    }
    merke('kopie', S.fern); S.online = true; S.fehler = null;
  } catch (e) { S.online = false; S.fehler = e.message; }
  laeuft = false; auffrischen(geaendert && !$('app').contains(document.activeElement));
  if (nochmal) { nochmal = false; setTimeout(abgleich, 50); }
}
function aendern(op, ok) {
  op.opId = uid(); op.at = op.at || jetzt();
  try {
    const d = clone(S.daten); anwenden(d, op);
    if (S.art === 'lokal') { d.rev++; d.updated = op.at; merke('lokal', d); S.daten = d; }
    else merke('wartend', [...wartend(), op]);
  } catch (e) { toast(e.message, true); return false; }
  auffrischen(); if (ok) toast(ok);
  abgleich(); return true;
}
async function verbinden(cfg, fragen) {
  const vorher = Cloud.cfg; Cloud.cfg = cfg; toast('Verbinde …');
  try {
    let { data, da } = await Cloud.get();
    if (!da) { // neue Gruppe: vorhandene Daten dieses Handys mitnehmen
      if (!fragen) throw new Error('Diese Gruppe gibt es nicht. Bitte einen neuen Einladungslink schicken lassen.');
      data = clone(lies('lokal') || leer()); data.rev++; data.updated = jetzt(); await Cloud.put(data, null);
    }
    merke('cloud', cfg); merke('art', 'cloud'); merke('wartend', []); merke('kopie', data);
    S.art = 'cloud'; S.fern = data; S.online = true; S.fehler = null; auffrischen(); toast('Verbunden. Alle sehen jetzt denselben Stand.');
  } catch (e) { Cloud.cfg = vorher; toast('Verbinden hat nicht geklappt: ' + e.message, true); }
}

/* ================= Bausteine ================= */
let toastT;
function toast(m, schlecht) {
  const t = $('toast'); t.textContent = m; t.className = 'an' + (schlecht ? ' schlecht' : '');
  if ($('sheet').open) $('sheet').append(t); else document.body.append(t);
  clearTimeout(toastT); toastT = setTimeout(() => t.className = '', schlecht ? 7000 : 2600);
}
const name = id => (S.daten.players.find(p => p.id === id) || { name: '?' }).name;
const team = ids => ids.map(i => esc(name(i))).join(' & ');
const farbe = id => S.daten.players.findIndex(p => p.id === id) % 8;
const punkt = id => `<i class="punkt f${farbe(id)}" aria-hidden="true">${esc([...name(id)].slice(0, 2).join(''))}</i>`;
const ball = `<svg class="ball" viewBox="0 0 60 78" aria-hidden="true"><path class="fd" d="M22 54 4 8q7-7 13-3 5-6 13-3 8-3 13 3 6-4 13 3L38 54z"/><path class="fs" d="M30 54V3Q38 0 43 5q6-4 13 3L38 54z"/><path class="fl" d="M25 52 14 6M30 52V4M35 52 46 6M12 28q18 7 36 0M17 41q13 5 26 0"/><path class="kb" d="M20 52h20v7q0 15-10 15T20 59z"/><path class="kr" d="M20 52h20v6H20z"/></svg>`;
const seg = (act, liste, an) => `<div class="seg">${liste.map(([k, l]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${k === an}">${l}</button>`).join('')}</div>`;
function sheet(html) { $('sheet').innerHTML = `<div class="blatt">${html}</div>`; if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; }
const zu = () => { S.eingabe = null; $('sheet').contains($('toast')) && document.body.append($('toast')); $('sheet').close(); };
const kopf = (t, u = '') => `<header class="kopf"><h1>${t}</h1>${u}</header>`;

/* Das Spiel, das gerade dran ist */
function dran() {
  const r = aktuelleRunde(S.daten); if (!r) return null;
  let i = S.pick && S.pick.rid === r.id && !r.games[S.pick.i].s ? S.pick.i : r.games.findIndex(g => !g.s);
  const g = r.games[i], ids = t => t.map(x => r.players[x]);
  return { r, i, a: ids(g.a), b: ids(g.b), fertig: r.games.filter(x => x.s).length, pause: r.players.filter((_, x) => ![...g.a, ...g.b].includes(x)) };
}
const zeile = (r, i, akt) => {
  const g = r.games[i], t = x => x.map(y => r.players[y]), s = g.s;
  const T = (ids, w) => `<span class="t${s ? w ? ' sieg' : ' nied' : ''}">${H.dataset.design === 'plan' ? ids.map(punkt).join('') : ''}<b>${team(ids)}</b></span>`;
  return `<li><button class="zeile${i === akt ? ' akt' : ''}" data-act="${s ? 'aendereSpiel' : 'waehle'}" data-rid="${esc(r.id)}" data-i="${i}">${T(t(g.a), s && s[0] > s[1])}<span class="erg">${s ? s[0] + ':' + s[1] : 'gegen'}</span>${T(t(g.b), s && s[1] > s[0])}</button></li>`;
};
function planListe(x) {
  const off = x.r.games.map((g, i) => i).filter(i => !x.r.games[i].s && i !== x.i), alle = S.allePlan ? off : off.slice(0, 5);
  const letzte = x.r.games.map((g, i) => i).filter(i => x.r.games[i].s).sort((p, q) => x.r.games[p].at < x.r.games[q].at ? 1 : -1).slice(0, 3);
  return `<section class="plan">${off.length ? `<h2>Danach</h2><ol class="liste">${alle.map(i => zeile(x.r, i)).join('')}</ol>` : '<h2>Letztes Spiel der Runde</h2><p>Danach beginnt automatisch eine neue Runde.</p>'}
    ${off.length > 5 ? `<button class="link" data-act="allePlan">${S.allePlan ? 'Weniger zeigen' : `Alle ${off.length} offenen Spiele zeigen`}</button>` : ''}
    ${letzte.length ? `<h2>Zuletzt gespielt</h2><ol class="liste">${letzte.map(i => zeile(x.r, i)).join('')}</ol>` : ''}</section>`;
}
function matrix(r) {
  const M = paarStand(r), n = r.players.length;
  return `<section class="mat"><h2>${r.mode === 2 ? 'Wer schon mit wem gespielt hat' : 'Wer schon gegen wen gespielt hat'}</h2><div class="gitter" style="--n:${n}"><span></span>${r.players.map(p => `<span class="ko">${punkt(p)}</span>`).join('')}
    ${r.players.map((p, i) => `<span class="ze">${punkt(p)}<b>${esc(name(p))}</b></span>` + r.players.map((q, j) => { if (i === j) return '<span class="leer"></span>'; const [f, g] = M[Math.min(i, j) + '-' + Math.max(i, j)]; return `<span class="ka${f === g ? ' voll' : ''}" style="--v:${Math.round(100 * f / g)}%">${f}/${g}</span>`; }).join('')).join('')}</div></section>`;
}

/* ================= Startseite, drei Entwürfe ================= */
const seite = (x, w) => `data-act="sieger" data-w="${w}" aria-label="${team(x[w])} hat gewonnen"`;
const leiste = x => `<div class="leiste">${seg('modus', [[2, '2 gegen 2'], [1, '1 gegen 1']], x.r.mode)}<button class="btn" data-act="wer">Wer spielt?</button></div>`;
const stand = x => `<div class="stand"><p><b>Runde ${x.r.n}</b><span>Spiel ${x.fertig + 1} von ${x.r.games.length}</span></p><div class="balken"><i style="width:${100 * x.fertig / x.r.games.length}%"></i></div></div>`;
const pause = x => x.pause.length ? `<p class="pause"><span>Pause</span> ${x.pause.map(p => `<b>${esc(name(p))}</b>`).join(' ')}</p>` : '';
const HEIM = {
  feld: x => `<div class="buehne">${leiste(x)}${stand(x)}
    <div class="court"><svg viewBox="0 0 610 1340" preserveAspectRatio="none" aria-hidden="true"><path d="M4 4H606V1336H4zM46 4V1336M564 4V1336M4 76H606M4 1264H606M4 472H606M4 868H606M305 4V472M305 868V1336"/></svg>
      ${['a', 'b'].map(w => `<button class="haelfte ${w} m${x.r.mode}" ${seite(x, w)}>${x[w].map(p => `<b>${esc(name(p))}</b>`).join('')}</button>`).join(`<div class="netz">${ball}<span>Tippe auf die Sieger</span></div>`)}</div>
    ${pause(x)}</div>${planListe(x)}`,
  tafel: x => `<div class="buehne">${leiste(x)}
    <div class="tafel">${['a', 'b'].map(w => `<button class="panel ${w}" ${seite(x, w)}><span class="namen">${x[w].map(p => `<b>${esc(name(p))}</b>`).join('')}</span><span class="klapp" aria-hidden="true"><i>0</i></span><span class="knopf">Gewonnen</span></button>`).join('')}</div>
    <div class="unter">${stand(x)}${pause(x)}</div></div>${planListe(x)}`,
  plan: x => `<div class="buehne">${kopf('Wer hat gewonnen?', ball)}${stand(x)}
    <div class="duell">${['a', 'b'].map(w => `<button class="wer" ${seite(x, w)}><span class="pkt">${x[w].map(punkt).join('')}</span><b>${team(x[w])}</b></button>`).join('<span class="oder">gegen</span>')}</div>
    ${pause(x)}${leiste(x)}</div><div>${planListe(x)}${matrix(x.r)}</div>`,
};
function tabSpiel() {
  const x = dran();
  if (!x) return `<div class="start">${kopf('Wer spielt heute?', ball)}${werForm()}${S.art === 'lokal' ? '<p class="klein">Schon eine Gruppe? Öffne einfach den Einladungslink, den du bekommen hast.</p>' : ''}</div>`;
  return `<div class="heim">${HEIM[H.dataset.design](x)}</div>`;
}
/* Auswahl der Mitspieler */
function werForm() {
  const w = S.wahl || (S.wahl = S.daten.now ? clone(S.daten.now) : { mode: 2, ids: S.daten.players.filter(p => !p.off).map(p => p.id) });
  const R = REGELN[w.mode], n = w.ids.length, geht = n >= R.min && n <= R.max;
  return `<div class="wer-form">${seg('wModus', [[2, '2 gegen 2'], [1, '1 gegen 1']], w.mode)}
    <div class="chips">${S.daten.players.filter(p => !p.off).map(p => `<button class="chip" data-act="wSpieler" data-id="${esc(p.id)}" aria-pressed="${w.ids.includes(p.id)}">${esc(p.name)}</button>`).join('')}</div>
    <form class="neu" data-form="spielerNeu"><label for="neuName">Spieler hinzufügen</label><div><input id="neuName" maxlength="16" autocomplete="off" enterkeyhint="done" placeholder="Name"><button class="btn">Hinzufügen</button></div></form>
    <p class="info">${geht ? `${n} Spieler, ${mehr(begegnungen(w.mode, n).length, 'Spiel', 'Spiele')} pro Runde. Gespielt wird bis ${R.ziel}, mit 2 Punkten Abstand.` : n < R.min ? `Noch ${R.min - n} Spieler auswählen (mindestens ${R.min}).` : `Höchstens ${R.max} Spieler.`}</p>
    <button class="btn haupt" data-act="wStart" ${geht ? '' : 'disabled'}>Los geht’s</button></div>`;
}
const werNeu = () => { if ($('sheet').open) sheet(`<h2>Wer spielt?</h2>${werForm()}<p class="klein">Jede Zusammensetzung hat ihre eigene Runde. Fehlt heute jemand, geht die alte Runde weiter, wenn wieder alle da sind.</p>`); else zeichnen(); };

/* ================= Ergebnis eintragen ================= */
function zeigeEingabe() {
  const e = S.eingabe, r = S.daten.rounds.find(x => x.id === e.rid), g = r.games[e.i], ids = { a: g.a.map(x => r.players[x]), b: g.b.map(x => r.players[x]) };
  const v = e.w === 'a' ? 'b' : 'a', Z = REGELN[r.mode].ziel, knopf = n => `<button data-act="punkte" data-n="${n}" aria-pressed="${e.n === n}">${n}</button>`;
  const lang = e.lang || (e.n >= Z - 1), von = (a, b) => Array.from({ length: b - a }, (_, i) => knopf(a + i)).join(''), ok = e.n != null, sp = ok ? siegerPunkte(r.mode, e.n) : Z;
  const zahl = w => w === e.w ? sp : ok ? e.n : '?';
  sheet(`<div class="erg-tafel">${['a', 'b'].map(w => `<div class="${w}${w === e.w ? ' gew' : ''}"><span>${team(ids[w])}</span><strong>${zahl(w)}</strong><small>${w === e.w ? 'Sieger' : '&nbsp;'}</small></div>`).join('')}</div>
    <button class="link" data-act="tausch">Sieger tauschen</button>
    <h2>Punkte von ${team(ids[v])}</h2><div class="zahlen">${von(0, Z - 1)}</div>
    ${lang ? `<h3>Verlängerung</h3><div class="zahlen">${von(Z - 1, Z + 9)}</div>` : `<button class="link" data-act="lang">Verlängerung (ab ${Z - 1}:${Z - 1})</button>`}
    <div class="fuss"><button class="btn" data-act="zu">Abbrechen</button><button class="btn haupt" data-act="speichern" ${ok ? '' : 'disabled'}>Speichern</button></div>
    ${g.s ? `<button class="link rot" data-act="loeschen">${e.sicher ? 'Wirklich löschen? Noch einmal tippen' : 'Ergebnis löschen'}</button>` : ''}`);
}

/* ================= Tabelle, Verlauf, Mehr ================= */
function tabTabelle() {
  const f = S.filter, r = S.daten.now && rundenVon(S.daten, f.mode, S.daten.now.ids).find(offen);
  const L = spiele(S.daten, { mode: f.mode, rid: f.runde && r ? r.id : null }), nurR = f.runde && r;
  if (f.runde && !r) L.length = 0;
  const T = tabelle(L, nurR ? r.players : []), D = f.mode === 2 ? tabelle(L, [], true) : [];
  const tab = (liste, k) => `<table><thead><tr><th>${k}</th><th>Spiele</th><th>Siege</th><th>Quote</th><th>Punkte</th></tr></thead><tbody>${liste.map((e, i) => `<tr><td><span class="pl">${i + 1}</span>${e.ids.map(x => esc(name(x))).join(' & ')}</td><td>${e.g}</td><td>${e.w}</td><td><b>${e.g ? Math.round(100 * e.w / e.g) + ' %' : '–'}</b></td><td>${plus(e.d)}</td></tr>`).join('')}</tbody></table>`;
  return `<div class="seite">${kopf('Tabelle')}<div class="filter">${seg('fModus', [[2, '2 gegen 2'], [1, '1 gegen 1']], f.mode)}${seg('fRunde', [['alle', 'Gesamt'], ['runde', 'Diese Runde']], f.runde ? 'runde' : 'alle')}</div>
    ${T.length && L.length ? `<div class="zwei"><section>${tab(T, 'Spieler')}<p class="klein">Sortiert nach Siegquote, dann nach Punktedifferenz pro Spiel.</p></section>${D.length ? `<section><h2>Beste Duos</h2>${tab(D.slice(0, 15), 'Duo')}</section>` : ''}</div>` : '<p class="nix">Hier steht die Tabelle, sobald das erste Ergebnis eingetragen ist.</p>'}
    ${r && H.dataset.design !== 'plan' ? matrix(r) : ''}</div>`;
}
function tabVerlauf() {
  const L = spiele(S.daten), T = {}, max = S.mehrV || 60;
  L.slice(0, max).forEach(g => (T[new Date(g.at).toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })] = T[new Date(g.at).toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })] || []).push(g));
  return `<div class="seite">${kopf('Verlauf')}${L.length ? '<p class="klein">Tippe auf ein Spiel, um es zu ändern oder zu löschen.</p>' : '<p class="nix">Noch keine Spiele eingetragen.</p>'}
    ${Object.entries(T).map(([t, l]) => `<section class="tag"><h2>${esc(t)}</h2><p class="klein">${mehr(l.length, 'Spiel', 'Spiele')}</p><ol class="liste">${l.map(g => zeile(S.daten.rounds.find(r => r.id === g.rid), g.i)).join('')}</ol></section>`).join('')}
    ${L.length > max ? '<button class="btn" data-act="mehrV">Ältere Spiele zeigen</button>' : ''}</div>`;
}
function tabMehr() {
  const c = Cloud.cfg || {}, wk = (() => { try { return JSON.parse(localStorage.getItem('wk-cloud')) || {}; } catch (e) { return {}; } })(); // Projekt aus WuzlkingZ vorschlagen, falls auf diesem Handy vorhanden
  const feld = (id, l, v, p) => `<label for="${id}">${l}</label><input id="${id}" value="${esc(v || '')}" placeholder="${p}" autocapitalize="off" autocomplete="off" spellcheck="false">`;
  return `<div class="seite">${kopf('Mehr')}<div class="zwei"><section><h2>Spieler</h2><ul class="spieler">${S.daten.players.map(p => S.umb === p.id
    ? `<li><form data-form="umbenennen" data-id="${esc(p.id)}"><input id="umbName" aria-label="Neuer Name" maxlength="16" value="${esc(p.name)}"><button class="btn">Speichern</button></form></li>`
    : `<li class="${p.off ? 'aus' : ''}"><b>${esc(p.name)}</b>${p.off ? `<button class="link" data-act="zurueck" data-id="${esc(p.id)}">Wieder aufnehmen</button>` : `<button class="link" data-act="umb" data-id="${esc(p.id)}">Umbenennen</button><button class="link rot" data-act="weg" data-id="${esc(p.id)}">${S.weg === p.id ? 'Sicher?' : 'Entfernen'}</button>`}</li>`).join('')}</ul>
    <form class="neu" data-form="spielerNeu"><label for="neuName">Spieler hinzufügen</label><div><input id="neuName" maxlength="16" autocomplete="off" placeholder="Name"><button class="btn">Hinzufügen</button></div></form></section>
  <section><h2>Gemeinsam nutzen</h2>${ENTWURF ? '<p>In der fertigen App schickst du hier einen Einladungslink an alle Mitspieler. In dieser Vorschau ist die Verbindung ausgeschaltet.</p>' : S.art === 'cloud'
    ? `<p>${S.online ? 'Verbunden. Alle mit dem Einladungslink sehen denselben Stand.' : `Gerade keine Verbindung (${esc(S.fehler || '')}).`} ${wartend().length ? mehr(wartend().length, 'Änderung wartet', 'Änderungen warten') + ' auf Upload.' : ''}</p><div class="reihe"><button class="btn haupt" data-act="teilen">Einladungslink teilen</button><button class="btn" data-act="sync">Aktualisieren</button></div>`
    : `<p>Die Spiele liegen bisher nur auf diesem Handy. Verbinde sie mit deinem Firebase-Projekt, damit alle denselben Stand sehen. Die Mitspieler brauchen danach nur den Einladungslink.</p>
      <form data-form="cloud" class="cloud">${feld('cProjekt', 'Projekt-ID', c.project || wk.project, 'z. B. wuzlkingz-12345')}${feld('cKey', 'Web-API-Key', c.key || wk.key, 'AIza…')}<button class="btn haupt">Gruppe anlegen und verbinden</button></form>`}
    ${ENTWURF ? '' : `<h2>Aussehen</h2>${seg('design', DESIGNS, H.dataset.design)}`}
    ${ENTWURF ? '' : '<h2>Sicherung</h2><div class="reihe"><button class="btn" data-act="export">Daten speichern</button><button class="btn" data-act="import">Daten laden</button></div>'}</section></div></div>`;
}

/* ================= Zeichnen ================= */
const TABS = [['spiel', 'Spiel', tabSpiel], ['tabelle', 'Tabelle', tabTabelle], ['verlauf', 'Verlauf', tabVerlauf], ['mehr', 'Mehr', tabMehr]];
function zeichnen() {
  $('app').className = 't-' + S.tab;
  $('app').innerHTML = (S.art === 'cloud' && (!S.online || wartend().length) ? `<p class="hinweis">${S.online ? 'Wird übertragen …' : 'Offline. Einträge werden später übertragen.'}</p>` : '') + TABS.find(t => t[0] === S.tab)[2]();
  $('nav').innerHTML = TABS.map(([k, l]) => `<button data-act="tab" data-k="${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${l}</button>`).join('');
  if (ENTWURF) { $('entwurf').hidden = false; $('entwurf').innerHTML = `<span>Entwurf mit Beispieldaten</span>${seg('design', DESIGNS, H.dataset.design)}`; }
}
const eingabe = (rid, i, w, n) => { S.eingabe = { rid, i, w, n }; zeigeEingabe(); };
const aktionen = {
  tab(b) { S.tab = b.dataset.k; S.umb = S.weg = null; zeichnen(); scrollTo(0, 0); },
  design(b) { H.dataset.design = b.dataset.k; merke('design', b.dataset.k); zeichnen(); },
  modus(b) { const m = +b.dataset.k, n = S.daten.now; if (m === n.mode) return; S.pick = null; S.allePlan = false;
    const R = REGELN[m]; if (n.ids.length < R.min) { S.wahl = { mode: m, ids: [...n.ids] }; return sheet(''), werNeu(); }
    if (aendern({ t: 'jetzt', mode: m, ids: n.ids })) S.filter.mode = m; },
  wer() { S.wahl = null; sheet(''); werNeu(); },
  wModus(b) { S.wahl.mode = +b.dataset.k; werNeu(); },
  wSpieler(b) { const w = S.wahl, i = w.ids.indexOf(b.dataset.id); i < 0 ? w.ids.push(b.dataset.id) : w.ids.splice(i, 1); werNeu(); },
  wStart() { const w = S.wahl; if (aendern({ t: 'jetzt', mode: w.mode, ids: w.ids })) { S.filter.mode = w.mode; S.wahl = S.pick = null; S.allePlan = false; if ($('sheet').open) zu(); zeichnen(); scrollTo(0, 0); } },
  allePlan() { S.allePlan = !S.allePlan; zeichnen(); },
  waehle(b) { S.pick = { rid: b.dataset.rid, i: +b.dataset.i }; zeichnen(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  sieger(b) { const x = dran(); eingabe(x.r.id, x.i, b.dataset.w, null); },
  aendereSpiel(b) { const g = S.daten.rounds.find(r => r.id === b.dataset.rid).games[+b.dataset.i]; eingabe(b.dataset.rid, +b.dataset.i, g.s[0] > g.s[1] ? 'a' : 'b', Math.min(...g.s)); S.eingabe.alt = g.s; },
  punkte(b) { S.eingabe.n = +b.dataset.n; const y = $('sheet').scrollTop; zeigeEingabe(); $('sheet').scrollTop = y; },
  lang() { S.eingabe.lang = true; zeigeEingabe(); },
  tausch() { S.eingabe.w = S.eingabe.w === 'a' ? 'b' : 'a'; zeigeEingabe(); },
  speichern() {
    const e = S.eingabe, r = S.daten.rounds.find(x => x.id === e.rid), sp = siegerPunkte(r.mode, e.n), vorher = offen(r);
    if (!aendern({ t: 'ergebnis', rid: e.rid, i: e.i, s: e.w === 'a' ? [sp, e.n] : [e.n, sp], alt: e.alt })) return;
    S.pick = null; const neu = S.daten.rounds.find(x => x.id === e.rid);
    if (vorher && !offen(neu)) { // Runde fertig
      const T = tabelle(spiele(S.daten, { rid: r.id }), r.players), top = T.filter(t => t.w === T[0].w && t.d === T[0].d); S.eingabe = null; S.allePlan = false;
      return sheet(`<div class="fertig">${ball}<h2>Runde ${r.n} ist fertig</h2><p>${team(top.map(t => t.ids[0]))} ${top.length > 1 ? 'liegen' : 'liegt'} vorne.</p><ol>${T.map(t => `<li><b>${esc(name(t.ids[0]))}</b><span>${mehr(t.w, 'Sieg', 'Siege')}, ${plus(t.d)}</span></li>`).join('')}</ol><button class="btn haupt" data-act="zu">Runde ${r.n + 1} starten</button></div>`);
    }
    zu(); toast('Gespeichert'); if (S.tab === 'spiel') scrollTo(0, 0);
  },
  loeschen() { const e = S.eingabe; if (!e.sicher) { e.sicher = true; return zeigeEingabe(); } if (aendern({ t: 'ergebnisWeg', rid: e.rid, i: e.i }, 'Ergebnis gelöscht')) zu(); },
  zu,
  fModus(b) { S.filter.mode = +b.dataset.k; zeichnen(); }, fRunde(b) { S.filter.runde = b.dataset.k === 'runde'; zeichnen(); },
  mehrV() { S.mehrV = (S.mehrV || 60) + 100; zeichnen(); },
  umb(b) { S.umb = b.dataset.id; zeichnen(); $('umbName').focus(); },
  weg(b) { if (S.weg !== b.dataset.id) { S.weg = b.dataset.id; return zeichnen(); } S.weg = null; aendern({ t: 'spielerWeg', id: b.dataset.id }, 'Entfernt. Gespielte Spiele bleiben erhalten.') || zeichnen(); },
  zurueck(b) { aendern({ t: 'spielerZurueck', id: b.dataset.id }); },
  sync: abgleich,
  async teilen() {
    const link = location.origin + location.pathname + '#gruppe=' + encodeURIComponent(btoa(JSON.stringify(Cloud.cfg)));
    if (navigator.share) try { return await navigator.share({ title: 'Badminton-Runde', text: 'Unsere Badminton-Runde:', url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Link kopiert'); } catch (e) { sheet(`<h2>Einladungslink</h2><p class="lk">${esc(link)}</p><button class="btn" data-act="zu">Schließen</button>`); }
  },
  export() { const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.daten)], { type: 'application/json' })); a.download = `badminton-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  import() { $('datei').click(); },
  importJa() { if (aendern({ t: 'alles', d: S.imp }, 'Daten geladen')) zu(); },
};
const formulare = {
  spielerNeu() {
    const n = $('sheet').open ? $('sheet').querySelector('#neuName') : $('neuName'), v = n.value.trim().replace(/\s+/g, ' '); if (!v) return;
    const id = uid(), wahl = S.wahl, imSheet = $('sheet').open;
    if (!aendern({ t: 'spielerNeu', p: { id, name: v } })) return;
    if (wahl && (imSheet || S.tab === 'spiel')) { S.wahl = wahl; if (!wahl.ids.includes(id)) wahl.ids.push(id); werNeu(); }
    const f = imSheet ? $('sheet').querySelector('#neuName') : $('neuName'); if (f) { f.value = ''; f.focus(); }
  },
  umbenennen(f) { const v = $('umbName').value.trim().replace(/\s+/g, ' '); if (v && aendern({ t: 'spielerName', id: f.dataset.id, name: v })) { S.umb = null; zeichnen(); } },
  cloud() {
    const project = $('cProjekt').value.trim(), key = $('cKey').value.trim(); if (!project || !key) return toast('Bitte Projekt-ID und API-Key eintragen', true);
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789', code = 'badminton-' + Array.from(crypto.getRandomValues(new Uint8Array(20)), x => abc[x % abc.length]).join('');
    verbinden({ project, key, code }, true);
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) aktionen[b.dataset.act](b); else if (e.target === $('sheet')) zu(); });
document.addEventListener('submit', e => { e.preventDefault(); formulare[e.target.dataset.form](e.target); });
$('datei').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { S.imp = pruefen(JSON.parse(await f.text())); sheet(`<h2>Daten laden?</h2><p>Die Sicherung enthält ${S.imp.players.length} Spieler und ${mehr(spiele(S.imp).length, 'Spiel', 'Spiele')}. Sie ersetzt alles, was jetzt ${S.art === 'cloud' ? 'in der gemeinsamen Gruppe' : 'auf diesem Handy'} gespeichert ist.</p><div class="fuss"><button class="btn" data-act="zu">Abbrechen</button><button class="btn haupt" data-act="importJa">Ersetzen</button></div>`); }
  catch (err) { toast('Laden hat nicht geklappt: ' + err.message, true); }
});

/* ================= Start ================= */
function beispiel() {
  const d = leer(), N = ['Sabine', 'Karin', 'Peter', 'Thomas', 'Monika', 'Georg'], tag = 864e5, t = Date.now(), z = ms => new Date(t - ms).toISOString();
  N.forEach((n, i) => anwenden(d, { t: 'spielerNeu', p: { id: 'p' + i, name: n } }));
  let k = 7; const zuf = n => (k = (k * 137 + 41) % 997) % n;
  const spiele = (mode, ids, n, vor) => { anwenden(d, { t: 'jetzt', mode, ids, at: z(vor) }); for (let j = 0; j < n; j++) { const r = aktuelleRunde(d), i = r.games.findIndex(g => !g.s), v = zuf(9) + (mode === 2 ? 12 : 0) - (mode === 2 ? 0 : 2), lo = Math.max(0, v), hi = siegerPunkte(mode, lo); anwenden(d, { t: 'ergebnis', rid: r.id, i, s: zuf(5) < 3 ? [hi, lo] : [lo, hi], at: z(vor - (j + 1) * 9e5) }); } };
  const alle = d.players.map(p => p.id), fuenf = alle.slice(0, 5);
  spiele(2, alle, 9, 14 * tag); spiele(1, fuenf, 6, 7 * tag); spiele(2, fuenf, 6, 6 * 9e5 + 3e5);
  return d;
}
S.daten = ENTWURF ? beispiel() : lies('lokal') || leer();
Cloud.cfg = lies('cloud');
if (lies('art') === 'cloud' && Cloud.cfg) { S.art = 'cloud'; S.fern = lies('kopie') || leer(); }
if (S.daten.now) S.filter.mode = S.daten.now.mode;
auffrischen();
if (!ENTWURF) {
  const einladung = () => {
    const m = location.hash.match(/^#gruppe=(.+)$/); if (!m) return;
    try { const c = JSON.parse(atob(decodeURIComponent(m[1]))); history.replaceState(null, '', location.pathname); if (!Cloud.cfg || S.art !== 'cloud' || Cloud.cfg.code !== c.code) verbinden({ project: String(c.project), key: String(c.key), code: String(c.code) }, false); }
    catch (e) { toast('Der Einladungslink ist unvollständig.', true); }
  };
  einladung(); addEventListener('hashchange', einladung); abgleich();
  setInterval(() => { if (!document.hidden) abgleich(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) abgleich(); });
  addEventListener('online', abgleich);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
}
