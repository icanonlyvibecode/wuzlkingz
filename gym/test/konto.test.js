const { test } = require('node:test'), A = require('node:assert');
const K = require('../konto.js');
test('Konto: gleiche Angaben führen zum selben Ort, andere nicht', async () => {
  const a = await K.kontoAbleiten('p', 'Alex  M', 'geheim123'), b = await K.kontoAbleiten('p', ' alex m', 'geheim123'), c = await K.kontoAbleiten('p', 'alex m', 'geheim124');
  A.deepEqual(a, b); A.notEqual(a.doc, c.doc); A.notEqual(a.schluessel, c.schluessel); A.match(a.doc, /^vicegym-[0-9a-f]{40}$/);
  const d = { v: 1, items: { ä: '💪' } }, p = await K.verschluesseln(d, a.schluessel);
  A.ok(!p.includes('💪')); A.deepEqual(await K.entschluesseln(p, a.schluessel), d); await A.rejects(K.entschluesseln(p, c.schluessel));
});
test('Einladungslink', () => {
  const o = { p: 'proj-1', k: 'AIzaX', c: 'vicecrew-' + K.zufallsCode(20) }, l = K.linkBauen('https://x.at/gym/', o);
  A.deepEqual(K.linkLesen('Komm dazu: ' + l + ' bis bald'), o); A.equal(K.linkLesen('https://x.at'), null); A.equal(K.linkLesen('#einladung=abc'), null);
});
