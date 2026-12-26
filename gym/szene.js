/* Vice Gym: die gezeichnete Szene mit deiner Figur. Kraft macht breiter, Ausdauer schlanker, Fokus lässt sie leuchten. */
const HAUT = ['#f3c9a5', '#dda577', '#b97a4c', '#8a5433', '#5c3622'];
const HAAR = ['#1d1420', '#5a3320', '#c98d3f', '#c9c3cc', '#d8456f'];
const FRISUREN = ['Kurz', 'Lang', 'Dutt', 'Locken', 'Glatze'];
const SHIRTS = ['#ff4f8b', '#22a7b8', '#f6f0e4', '#201733', '#ffb03a', '#7c4dff'];
/* Freischaltbares: [Kennung, Name, ab Level] */
const EXTRAS = [['', 'Nichts', 1], ['brille', 'Sonnenbrille', 2], ['stirnband', 'Stirnband', 4], ['kappe', 'Kappe', 7], ['kette', 'Goldkette', 11], ['krone', 'Krone', 20]];
const ORTE = [['abend', 'Abendrot', 1], ['nacht', 'Mitternacht', 3], ['tag', 'Türkise Bucht', 6], ['sturm', 'Violetter Sturm', 10]];
const HIMMEL = {
  abend: { h: ['#2b1055', '#8e2a7e', '#ff5c7a', '#ffb457'], s: ['#fff0a8', '#ff7a5c'], m: ['#7a2f86', '#2a1452'], b: '#2a1246', f: '#43204f', w: '#ffcf8a' },
  nacht: { h: ['#070a24', '#151447', '#3a1f74', '#7a2f8f'], s: ['#fdf6ff', '#c9b8ff'], m: ['#1e1b5c', '#0a0a2c'], b: '#0e0c30', f: '#1e1743', w: '#c9b8ff' },
  tag: { h: ['#1b7fb8', '#3fb4cf', '#93dcd6', '#ffe9bf'], s: ['#fffbe0', '#ffd98a'], m: ['#1aa3ad', '#0b5f7d'], b: '#17506f', f: '#c98f62', w: '#ffffff' },
  sturm: { h: ['#130b2b', '#35205e', '#6b3a86', '#d1688f'], s: ['#ffd3e0', '#b45a9a'], m: ['#3b2a6b', '#160f38'], b: '#170f36', f: '#2c1f4a', w: '#ff9fc0' },
};
function palme(x, y, h, neig, farbe, s = 1) {
  const kx = x + neig, ky = y - h, W = [[-172, 62], [-150, 74], [-122, 66], [-88, 58], [-54, 66], [-26, 74], [-4, 62], [160, 50], [22, 50]];
  const blatt = ([g, l]) => {
    const a = g * Math.PI / 180, L = l * s, ex = kx + Math.cos(a) * L, ey = ky + Math.sin(a) * L * .72 + L * .42, mx = kx + Math.cos(a) * L * .5, my = ky + Math.sin(a) * L * .72 - L * .1;
    return `M${kx} ${ky}Q${mx} ${my} ${ex} ${ey}Q${mx + 2} ${my + 15 * s} ${kx} ${ky + 5 * s}Z`;
  };
  return `<g fill="${farbe}"><path d="M${x - 6 * s} ${y}Q${x + neig * .2 - 3 * s} ${y - h * .55} ${kx - 2.5 * s} ${ky}h${5 * s}Q${x + neig * .2 + 5 * s} ${y - h * .5} ${x + 7 * s} ${y}Z"/><path d="${W.map(blatt).join('')}"/><circle cx="${kx - 5 * s}" cy="${ky + 6 * s}" r="${4 * s}"/><circle cx="${kx + 5 * s}" cy="${ky + 7 * s}" r="${4 * s}"/></g>`;
}
function hotel(x, y, b, h, P, neon, t) {
  const st = Math.max(2, Math.floor(b / 15)), et = Math.floor((h - 26) / 15); let f = '';
  for (let i = 0; i < et; i++) for (let j = 0; j < st; j++) if ((i * 7 + j * 5 + Math.round(x)) % 3) f += `M${(x + (j + .5) * b / st - 2.5).toFixed(1)} ${y - h + 24 + i * 15}h5v7h-5z`;
  return `<path d="M${x} ${y}V${y - h + 12}h${b * .18}v-7h${b * .18}v-7h${b * .28}v7h${b * .18}v7h${b * .18}V${y}Z" fill="${P.b}"/><path d="${f}" fill="${P.w}" opacity=".5"/><path d="M${x + 2} ${y - h + 17}H${x + b - 2}" stroke="${neon}" stroke-width="2.5" stroke-linecap="round" class="neon"/>${t ? `<g font-family="Big Shoulders Display" font-weight="800" font-size="13" fill="${neon}" class="neon" text-anchor="middle">${[...t].map((c, i) => `<text x="${x + b + 7}" y="${y - h + 34 + i * 13}">${c}</text>`).join('')}</g>` : ''}`;
}

/* w: { kraft, ausdauer, fokus } 0-100, stil: { haut, haar, frisur, shirt, extra }, pose: stand | stark | muede */
function figur(w, stil, pose, rim) {
  const m = Math.min(1, Math.max(0, (w.kraft - 5) / 85)), a = Math.min(1, Math.max(0, (w.ausdauer - 5) / 85)), mued = pose === 'muede';
  const H = HAUT[stil.haut] || HAUT[1], hd = `color-mix(in srgb,${H} 74%,#4a1440)`, haar = HAAR[stil.haar] || HAAR[0], sh = SHIRTS[stil.shirt] || SHIRTS[0], shd = `color-mix(in srgb,${sh} 72%,#1d0f33)`;
  const sy = mued ? 194 : 186, sw = 33 + 19 * m, ww = 27 + 5 * m - 5 * a, ow = 15 + 14 * m, uw = 12 + 8 * m, bw = 25 + 9 * m, wd = 17 + 7 * m;
  const seite = r => { // r = -1 links, 1 rechts
    const X = v => (200 + r * v).toFixed(1);
    const E = pose === 'stark' ? [sw + 37, sy + 1] : mued ? [sw + 7, 246] : [sw + 15 + 6 * m, 240], K = pose === 'stark' ? [sw + 25 - 4 * m, 134] : mued ? [sw + 2, 297] : [sw + 11, 288];
    const S = [sw - 4, sy + 4], arm = `M${X(S[0])} ${S[1]}L${X(E[0])} ${E[1]}`, unter = `M${X(E[0])} ${E[1]}L${X(K[0])} ${K[1]}`;
    const bizeps = pose === 'stark' ? `<ellipse cx="${X(sw + 16)}" cy="${sy - 5 - 5 * m}" rx="${11 + 4 * m}" ry="${7 + 8 * m}" fill="${H}"/><path d="M${X(sw + 7)} ${sy + 3}q${r * 10} ${5 + 2 * m} ${r * 20} 0" stroke="${hd}" stroke-width="2.5" fill="none" stroke-linecap="round"/>` : '';
    return `<path d="${arm}" stroke="${rim}" stroke-width="${ow + 4}"/><path d="${unter}" stroke="${rim}" stroke-width="${uw + 4}"/><path d="${arm}" stroke="${H}" stroke-width="${ow}"/><path d="${unter}" stroke="${H}" stroke-width="${uw}"/>${bizeps}<circle cx="${X(K[0])}" cy="${K[1]}" r="${uw * .56 + 2}" fill="${H}"/><circle cx="${X(sw - 3)}" cy="${sy + 5}" r="${ow * .62}" fill="${H}"/>
    ${pose === 'stand' ? `<path d="M${X(sw + 8 + 5 * m)} ${sy + 22}q${r * (4 + 3 * m)} 14 ${r * 2} 25" stroke="${hd}" stroke-width="2.5" fill="none"/>` : ''}`;
  };
  const bein = r => { const X = v => (200 + r * v).toFixed(1); return `<path d="M${X(15)} 300L${X(20 + 3 * m)} 356" stroke="${rim}" stroke-width="${bw + 4}"/><path d="M${X(20 + 3 * m)} 356L${X(21 + 3 * m)} 402" stroke="${rim}" stroke-width="${wd + 4}"/><path d="M${X(15)} 300L${X(20 + 3 * m)} 356" stroke="${H}" stroke-width="${bw}"/><path d="M${X(20 + 3 * m)} 356L${X(21 + 3 * m)} 402" stroke="${H}" stroke-width="${wd}"/>
    <path d="M${X(12)} 405h${r * 25}q${r * 9} 3 ${r * 8} 13H${X(11)}Z" fill="#fff6ea"/><path d="M${X(10)} 418h${r * 36}" stroke="${sh}" stroke-width="4"/><path d="M${X(13)} 392h${r * 17}" stroke="#fff6ea" stroke-width="7" stroke-linecap="butt"/>`; };
  const rumpf = k => `M${200 - 11} ${sy - 9}Q${200 - sw * .6} ${sy - 7 - 5 * m} ${200 - sw + 1} ${sy + 2}Q${200 - sw + 1 - k} ${sy + 38} ${200 - ww} 270L${200 - ww - 1} 300H${200 + ww + 1}L${200 + ww} 270Q${200 + sw - 1 + k} ${sy + 38} ${200 + sw - 1} ${sy + 2}Q${200 + sw * .6} ${sy - 7 - 5 * m} ${200 + 11} ${sy - 9}Z`;
  const ky = mued ? 154 : 142, lang = stil.frisur === 1, hut = stil.extra === 'kappe';
  const haare = { 0: `<path d="M177 ${ky - 2}Q174 ${ky - 30} 200 ${ky - 31}Q226 ${ky - 30} 223 ${ky - 2}Q221 ${ky - 13} 213 ${ky - 16}Q199 ${ky - 11} 185 ${ky - 16}Q179 ${ky - 12} 177 ${ky - 2}Z"/>`, 1: `<path d="M176 ${ky + 6}Q172 ${ky - 32} 200 ${ky - 32}Q228 ${ky - 32} 224 ${ky + 6}Q222 ${ky - 14} 204 ${ky - 19}Q184 ${ky - 14} 176 ${ky + 6}Z"/>`, 2: `<circle cx="200" cy="${ky - 36}" r="11"/><path d="M177 ${ky - 2}Q174 ${ky - 30} 200 ${ky - 30}Q226 ${ky - 30} 223 ${ky - 2}Q218 ${ky - 18} 200 ${ky - 19}Q182 ${ky - 18} 177 ${ky - 2}Z"/>`, 3: `<g>${[[-20, -8], [-19, -20], [-9, -28], [4, -30], [15, -24], [21, -13], [20, -3]].map(([x, y]) => `<circle cx="${200 + x}" cy="${ky + y}" r="9"/>`).join('')}<path d="M181 ${ky - 12}h38v-12h-38z"/></g>`, 4: '' }[stil.frisur] || '';
  const extra = {
    stirnband: `<path d="M178 ${ky - 12}Q200 ${ky - 18} 222 ${ky - 12}V${ky - 5}Q200 ${ky - 11} 178 ${ky - 5}Z" fill="${sh}"/>`,
    kappe: `<path d="M175 ${ky - 9}Q174 ${ky - 33} 200 ${ky - 33}Q226 ${ky - 33} 225 ${ky - 9}Z" fill="${sh}"/><path d="M173 ${ky - 8}Q200 ${ky - 17} 227 ${ky - 8}Q200 ${ky - 1} 173 ${ky - 8}Z" fill="${shd}"/>`,
    krone: `<path d="M179 ${ky - 20}L176 ${ky - 42}L189 ${ky - 31}L200 ${ky - 47}L211 ${ky - 31}L224 ${ky - 42}L221 ${ky - 20}Z" fill="#ffc83a" stroke="#c98500" stroke-width="1.5"/>`,
  }[stil.extra] || '';
  const augen = stil.extra === 'brille' ? `<path d="M179 ${ky - 7}H221V${ky - 3}Q220 ${ky + 6} 211 ${ky + 6}Q203 ${ky + 6} 202 ${ky - 2}H198Q197 ${ky + 6} 189 ${ky + 6}Q180 ${ky + 6} 179 ${ky - 3}Z" fill="#140c22"/><path d="M184 ${ky - 4}l6 0M206 ${ky - 4}l6 0" stroke="#ff9ec4" stroke-width="2"/>`
    : mued ? `<path d="M186 ${ky}q4 3 8 0M206 ${ky}q4 3 8 0" stroke="#33162a" stroke-width="2.2" fill="none"/>` : `<path d="M190 ${ky - 3}v4M210 ${ky - 3}v4" stroke="#2a1220" stroke-width="4"/><path d="M185 ${ky - 9}l9 1M215 ${ky - 9}l-9 1" stroke="${stil.frisur === 4 ? '#3a2030' : haar}" stroke-width="2.4"/>`;
  const mund = mued ? `<path d="M195 ${ky + 14}q5 -3 10 0" stroke="#7a3040" stroke-width="2.2" fill="none"/>` : `<path d="M193 ${ky + 12}q7 6 14 0" stroke="#7a3040" stroke-width="2.4" fill="none"/>`;
  return `<g stroke-linecap="round" stroke-linejoin="round" fill="none" class="figur ${pose}">
    ${lang ? `<path d="M176 ${ky - 6}Q168 ${ky + 34} 180 ${ky + 48}H220Q232 ${ky + 34} 224 ${ky - 6}Z" fill="${haar}"/>` : ''}
    ${bein(-1)}${bein(1)}
    <path d="M${200 - ww - 3} 290H${200 + ww + 3}L${200 + 36 + 6 * m} 344H203L200 318L197 344H${200 - 36 - 6 * m}Z" fill="#241a3d"/><path d="M${200 - ww - 5} 300L${200 - 35 - 6 * m} 342M${200 + ww + 5} 300L${200 + 35 + 6 * m} 342" stroke="${sh}" stroke-width="3"/>
    ${pose === 'stark' ? '' : seite(-1) + seite(1)}
    <path d="M200 ${ky + 14}V${sy + 2}" stroke="${hd}" stroke-width="${19 + 9 * m}" stroke-linecap="butt"/>
    <path d="${rumpf(6 * m)}" fill="${H}" stroke="${rim}" stroke-width="2"/>
    <path d="M${200 - sw * .52} ${sy - 7 - 3 * m}L${200 - sw * .4} ${sy + 12}Q200 ${sy + 34} ${200 + sw * .4} ${sy + 12}L${200 + sw * .52} ${sy - 7 - 3 * m}L${200 + sw * .74} ${sy - 4}L${200 + sw * .78} ${sy + 22}Q${200 + sw * .92 + 3 * m} ${sy + 36} ${200 + ww + (sw - ww) * .4} ${sy + 62}L${200 + ww + 2} 303H${200 - ww - 2}L${200 - ww - (sw - ww) * .4} ${sy + 62}Q${200 - sw * .92 - 3 * m} ${sy + 36} ${200 - sw * .78} ${sy + 22}L${200 - sw * .74} ${sy - 4}Z" fill="${sh}"/>
    <path d="M${200 - sw * .66} ${sy + 34 + 4 * m}Q${200 - sw * .3} ${sy + 42 + 8 * m} 200 ${sy + 36 + 3 * m}Q${200 + sw * .3} ${sy + 42 + 8 * m} ${200 + sw * .66} ${sy + 34 + 4 * m}M200 ${sy + 38 + 4 * m}V288" stroke="${shd}" stroke-width="${1.6 + 1.8 * m}"/>
    ${a > .45 ? `<path d="M${200 - ww * .55} 254q9 4 ${ww * .5} 0M${200 + ww * .05} 254q9 4 ${ww * .5} 0M${200 - ww * .5} 272q8 4 ${ww * .45} 0M${200 + ww * .05} 272q8 4 ${ww * .45} 0" stroke="${shd}" stroke-width="2"/>` : ''}
    ${pose === 'stark' ? seite(-1) + seite(1) : ''}
    ${stil.extra === 'kette' ? `<path d="M${200 - 14} ${sy - 6}Q200 ${sy + 34} ${200 + 14} ${sy - 6}" stroke="#ffc83a" stroke-width="3.5"/><circle cx="200" cy="${sy + 16}" r="6" fill="#ffc83a"/>` : ''}
    <g ${mued ? `transform="rotate(7 200 ${ky + 20})"` : ''}><circle cx="177" cy="${ky}" r="5" fill="${hd}"/><circle cx="223" cy="${ky}" r="5" fill="${hd}"/><path d="M178 ${ky - 6}Q178 ${ky - 27} 200 ${ky - 27}Q222 ${ky - 27} 222 ${ky - 6}V${ky + 4}Q221 ${ky + 25} 200 ${ky + 26}Q179 ${ky + 25} 178 ${ky + 4}Z" fill="${H}"/>
    <g fill="${haar}">${hut && [2, 3].includes(stil.frisur) ? '' : haare}</g>${augen}${mund}${extra}</g>
  </g>`;
}
/* ganz: true = Figur im Rahmen, 'buehne' = Startseite, sonst füllt die Szene die Fläche und wird beschnitten */
function szene(w, stil, pose, ganz) {
  const P = HIMMEL[stil.ort] || HIMMEL.abend, id = 'z' + Math.random().toString(36).slice(2, 7), hz = 300, fokus = Math.max(0, (w.fokus - 20) / 80), nacht = stil.ort === 'nacht', dunkel = `color-mix(in srgb,${P.b} 62%,#05020d)`;
  const streifen = nacht ? '' : [196, 214, 231, 247, 262, 276, 289].map((y, i) => `<rect x="80" y="${y}" width="240" height="${2 + i * 1.7}" fill="url(#${id}h)"/>`).join('');
  return `<svg viewBox="${ganz === true ? '0 82 400 348' : '0 0 400 440'}" preserveAspectRatio="xMidYMax ${ganz ? 'meet' : 'slice'}" aria-hidden="true" class="szene"><defs>
    <linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${hz}">${P.h.map((c, i) => `<stop offset="${[0, .38, .76, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${P.s[0]}"/><stop offset="1" stop-color="${P.s[1]}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${P.m[0]}"/><stop offset="1" stop-color="${P.m[1]}"/></linearGradient>
    <radialGradient id="${id}f"><stop stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffb03a" stop-opacity=".35"/><stop offset="1" stop-color="#ffb03a" stop-opacity="0"/></radialGradient></defs>
    <rect x="-300" y="-300" width="1000" height="${hz + 302}" fill="url(#${id}h)"/>
    ${nacht ? `<path d="${[[40, 40], [90, 90], [130, 30], [170, 70], [250, 44], [300, 84], [350, 30], [372, 120], [20, 130], [225, 110], [-60, 60], [470, 70]].map(([x, y]) => `M${x} ${y}h1.8v1.8h-1.8z`).join('')}" fill="#fff"/>` : ''}
    <circle cx="200" cy="${nacht ? 150 : 205}" r="${nacht ? 58 : 98}" fill="url(#${id}s)"/>${streifen}
    ${stil.ort === 'sturm' ? '<path d="M322 70L296 128L314 124L292 186L342 112L322 118L340 70Z" fill="#ffe3f0" opacity=".85"/>' : ''}
    ${hotel(-6, hz, 46, 112, P, '#4fe3ee')}${hotel(54, hz, 34, 78, P, '#ff7fae')}${hotel(306, hz, 34, 100, P, '#ffd166', 'GYM')}${hotel(352, hz, 54, 128, P, '#4fe3ee')}
    <path d="M-300 ${hz}H700V352H-300Z" fill="url(#${id}m)"/><path d="M150 308H250M136 317H264M160 326H240M146 336H254" stroke="${P.s[0]}" stroke-width="2.5" opacity=".55" stroke-linecap="round"/>
    <path d="M-300 350H700V480H-300Z" fill="${P.f}"/><path d="M-300 352H700" stroke="${P.s[1]}" stroke-width="3" opacity=".7"/><path d="M200 352L60 480M200 352L340 480M200 352L-140 480M200 352L540 480M200 352L200 480" stroke="#000" opacity=".16" stroke-width="2"/>
    ${palme(24, 420, 262, 26, dunkel, 1.15)}${palme(388, 410, 246, -8, dunkel, 1)}
    <g transform="translate(296 396)"><path d="M0 0H70" stroke="#cfc6e4" stroke-width="5" stroke-linecap="round"/><g fill="#140d2a"><rect x="4" y="-17" width="8" height="34" rx="3"/><rect x="14" y="-12" width="6" height="24" rx="3"/><rect x="58" y="-17" width="8" height="34" rx="3"/><rect x="50" y="-12" width="6" height="24" rx="3"/></g></g>
    <ellipse cx="200" cy="420" rx="66" ry="8" fill="#000" opacity=".35"/>
    ${fokus > 0 ? `<circle cx="200" cy="${pose === 'muede' ? 154 : 140}" r="${62 + 28 * fokus}" fill="url(#${id}f)" opacity="${(.25 + .6 * fokus).toFixed(2)}" class="aura"/>` : ''}
    ${figur(w, stil, pose, P.s[1])}
    ${pose === 'muede' ? '<g class="zzz" fill="#fff" font-family="Big Shoulders Display" font-weight="800"><text x="236" y="128" font-size="22">Z</text><text x="252" y="108" font-size="17">z</text><text x="264" y="94" font-size="13">z</text></g>' : ''}
  </svg>`;
}
if (typeof module !== 'undefined') module.exports = { szene, EXTRAS, ORTE };
