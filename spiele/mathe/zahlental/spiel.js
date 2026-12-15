/* Die Chroniken von Zahlental – Spiel (3D-Welt, Rätselduelle, Erzähl-Leiter, Lehrer-Ansicht) */
(function () {
'use strict';
const Z = window.ZT, SK = Z.SK, UNITS = Z.UNITS, CHAPTERS = Z.CHAPTERS;
const $ = s => document.querySelector(s);
const el = (t, a, h) => { const e = document.createElement(t); if (a) Object.assign(e, a); if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* Touch-Erkennung: Safari auf dem iPad meldet sich als Mac und mit Tastatur/Trackpad nicht als «coarse».
   Darum mehrere Merkmale prüfen und zusätzlich bei der ersten Berührung umschalten (Laptop mit Touchscreen). */
const mq = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const IPAD = navigator.maxTouchPoints > 0 && /Macintosh/.test(navigator.userAgent);
let COARSE = IPAD || mq('(pointer:coarse)') || mq('(hover:none) and (any-pointer:coarse)') || ((navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && !mq('(pointer:fine)'));
const setTouch = on => { COARSE = !!on; document.body.classList.toggle('is-touch', COARSE); };
setTouch(COARSE);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (!COARSE) setTouch(true); } else if (e.pointerType === 'mouse' && COARSE && !IPAD && !mq('(any-pointer:coarse)') && !mq('(pointer:coarse)')) setTouch(false); }, { capture: true, passive: true });
addEventListener('touchstart', () => { if (!COARSE) setTouch(true); }, { capture: true, passive: true });
{ const jb = document.getElementById('joyb'); if (jb) new MutationObserver(() => document.body.classList.toggle('joyOn', jb.style.display === 'block')).observe(jb, { attributes: true, attributeFilter: ['style'] }); }

/* =================== Speicher =================== */
const KEY = 'zahlental_v1', TKEY = 'zahlental_lehrer_v1';
const DEF_MASK = 1 << UNITS.find(u => u.id === '6.5.1').i;
let store = { name: '', look: 0, xp: 0, sk: {}, q: {}, boss: false, wisps: 0, intro: false, unl: { mask: DEF_MASK, cur: UNITS.find(u => u.id === '6.5.1').i }, seenUnl: DEF_MASK, spar: null, ton: true, pos: null, news: [], bossDone: {}, reg: '6.5' };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') store = Object.assign(store, s); } catch (e) { }
if (!store.bossDone || typeof store.bossDone !== 'object') store.bossDone = {};
if (store.boss === true) { store.bossDone['6.5'] = 1; store.boss = false; }
if (!store.reg) store.reg = '6.5';
let teach = { codes: {} };
try { const s = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (s && s.codes) teach = s; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
const saveT = () => { try { localStorage.setItem(TKEY, JSON.stringify(teach)); } catch (e) { } };

/* =================== Ton =================== */
let AC = null;
function tone(f, d, type, vol, delay) {
  if (!store.ton) return; try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .08, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .05);
  } catch (e) { }
}
const sOk = () => { tone(660, .12, 'triangle', .09); tone(990, .18, 'triangle', .08, .09); };
const sBad = () => { tone(220, .22, 'square', .04); };
const sWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .08, i * .11));
const sClick = () => tone(880, .05, 'sine', .04);

/* =================== Freischalt-Code =================== */
// Format: ZT-<Maske base36>-<aktuelles Teilkapitel base36>-<Prüfzeichen>
function chk(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1679; return (h % 36).toString(36); }
function makeUnl(mask, cur) { const p = mask.toString(36) + '-' + cur.toString(36); return ('ZT-' + p + '-' + chk(p)).toUpperCase(); }
function readUnl(code) {
  const m = String(code || '').trim().toLowerCase().match(/zt-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z])/);
  if (!m || chk(m[1] + '-' + m[2]) !== m[3]) return null;
  const mask = parseInt(m[1], 36), cur = parseInt(m[2], 36); if (!(mask > 0) || !(cur >= 0 && cur < UNITS.length)) return null;
  return { mask, cur };
}
const isUnl = (unitId, mask) => { const u = UNITS.find(x => x.id === unitId); return !!u && !!((mask == null ? store.unl.mask : mask) & (1 << u.i)); };
const curUnit = () => UNITS[store.unl.cur];
function applyUnl(u) {
  const before = store.unl.mask; store.unl = { mask: u.mask, cur: u.cur };
  const neu = UNITS.filter(x => (u.mask & (1 << x.i)) && !(before & (1 << x.i)) && x.ready).map(x => x.id);
  if (neu.length) store.news = Array.from(new Set((store.news || []).concat(neu)));
  save(); return neu;
}
(function urlCode() {
  let k = new URLSearchParams(location.search).get('k'); const h = /^#(zt-[0-9a-z]+-[0-9a-z]+-[0-9a-z])$/i.exec(location.hash || '');
  if (!k && h) k = h[1]; if (!k) return;
  const u = readUnl(k); if (u) applyUnl(u);
  try { history.replaceState(null, '', location.pathname); } catch (e) { }
})();

/* =================== Lernmodell =================== */
const PREREQ = { mal10: 'mal', teil10: 'teil', klammer: 'mal', mehr: 'add', punkt: 'add', ueber: 'mal' };
for (const id in SK) if (SK[id].pre) PREREQ[id] = SK[id].pre;
const chOf = unitId => unitId.split('.').slice(0, 2).join('.');
function S(id) { return store.sk[id] || (store.sk[id] = { m: .3, sup: false, ok: 0, n: 0, st: 0 }); }
const level = id => { const m = S(id).m; return m < .38 ? 1 : m < .72 ? 2 : 3; };
function status(id) { const s = store.sk[id]; if (!s || !s.n) return 'neu'; if (s.sup) return 'unsicher'; if (s.m >= .75) return 'sicher'; if (s.m >= .45 || s.ok === s.n) return 'wird'; return 'unsicher'; }
const STAT = { neu: ['b-neu', 'noch nicht geübt'], unsicher: ['b-uns', 'unsicher'], wird: ['b-wird', 'wird sicherer'], sicher: ['b-sich', 'sicher'] };
const today = () => Math.floor(Date.now() / 864e5);
function record(id, out) {
  const s = S(id); s.n++; s.d = today();
  // Für die Fehleranalyse der Lehrperson: t = gelöste Aufgaben, e = davon nicht auf Anhieb richtig, h = Erklärungen von Tikka
  if (['first', 'second', 'guided', 'solo', 'soloFail', 'exam', 'examBad'].includes(out)) { s.t = (s.t || 0) + 1; if (!['first', 'solo', 'exam'].includes(out)) s.e = (s.e || 0) + 1; }
  if (out === 'support') s.h = (s.h || 0) + 1;
  if (out === 'first') { s.m += (1 - s.m) * .28; s.ok++; s.st++; addXp(10); if (s.sup && s.st >= 2) { s.sup = false; toast('⭐ ' + SK[id].name + ': jetzt sicher!'); } }
  else if (out === 'second') { s.m += (1 - s.m) * .08; s.ok++; s.st = 0; addXp(6); }
  else if (out === 'miss') { s.m -= s.m * .22; s.st = 0; }
  else if (out === 'support') { s.sup = true; s.st = 0; }
  else if (out === 'guided') { addXp(3); }
  else if (out === 'solo') { s.m += (1 - s.m) * .14; s.ok++; s.st = 1; addXp(6); }
  else if (out === 'soloFail') { s.m -= s.m * .15; s.sup = true; s.st = 0; }
  else if (out === 'exam') { s.m += (1 - s.m) * .25; s.ok++; addXp(12); }
  else if (out === 'examBad') { s.m -= s.m * .2; s.sup = true; s.st = 0; }
  s.m = clamp(s.m, .02, .99); save();
}
const stufe = xp => 1 + Math.floor(Math.sqrt(xp / 40));
const stufeXp = n => 40 * (n - 1) * (n - 1);
function addXp(n) { const b = stufe(store.xp); store.xp += n; const a = stufe(store.xp); if (a > b) { toast('🎉 Stufe ' + a + '! ' + (LOOKS[a - 1] ? 'Neue Farbe für deinen Hut im Logbuch.' : '')); sWin(); } hudStats(); }

/* Erzähl-Leiter: welche Lernziele kommen als Nächstes? */
function availSkills() {
  return Object.keys(SK).filter(id => isUnl(SK[id].unit) && UNITS.find(u => u.id === SK[id].unit).ready).filter(id => {
    if (!SK[id].ext) return true; const core = Object.keys(SK).filter(k => SK[k].unit === SK[id].unit && !SK[k].ext);
    const avg = core.reduce((a, k) => a + S(k).m, 0) / core.length; return avg > .6 || Math.random() < .2;
  });
}
let wantCh = null;
function weight(id) {
  const s = S(id); let w = 1 + (1 - s.m) * 2;
  if (SK[id].unit === curUnit().id) w *= 3;
  if (wantCh && chOf(SK[id].unit) === wantCh) w *= 2.5;
  if (s.sup) w *= 4; if (!s.n) w += 1.5; return w;
}
function pickSkills(k, ch) {
  wantCh = ch || null; let av = availSkills(); if (!av.length) return [];
  const out = [];
  for (let i = 0; i < k; i++) {
    const pool = av.filter(x => !out.includes(x)).length ? av.filter(x => !out.includes(x)) : av;
    let tot = pool.reduce((a, x) => a + weight(x), 0), r = Math.random() * tot, sel = pool[0];
    for (const x of pool) { r -= weight(x); if (r <= 0) { sel = x; break; } }
    const pre = PREREQ[sel]; if (S(sel).sup && pre && isUnl(SK[pre].unit) && S(pre).m < .5 && !out.includes(pre)) sel = pre; // Vorwissen zuerst
    out.push(sel);
  }
  return out;
}
/* Wiederholungsmodus: mischt Lernziele aus früheren Kapiteln (nicht das aktuelle Teilkapitel).
   Vorrang haben Lernziele, die wackeln oder lange nicht mehr geübt wurden. Pro Kapitel höchstens zwei. */
function repeatPool() {
  const all = Object.keys(SK).filter(id => isUnl(SK[id].unit) && UNITS.find(u => u.id === SK[id].unit).ready && !SK[id].ext);
  const old = all.filter(id => SK[id].unit !== curUnit().id);
  return old.length >= 3 ? old : all;
}
function repeatList(n) {
  const pool = repeatPool(); if (!pool.length) return [];
  const w = id => { const s = S(id); const ago = s.d ? today() - s.d : 30; return 1 + (1 - s.m) * 3 + Math.min(ago, 30) / 6 + (s.sup ? 3 : 0) + (s.n ? 0 : 1); };
  const out = [], perCh = {};
  for (let k = 0; k < n; k++) {
    let cand = pool.filter(id => !out.includes(id) && (perCh[chOf(SK[id].unit)] || 0) < 2);
    if (!cand.length) cand = pool.filter(id => !out.includes(id)); if (!cand.length) cand = pool;
    let tot = cand.reduce((a, id) => a + w(id), 0), r = Math.random() * tot, sel = cand[0];
    for (const id of cand) { r -= w(id); if (r <= 0) { sel = id; break; } }
    out.push(sel); const c = chOf(SK[sel].unit); perCh[c] = (perCh[c] || 0) + 1;
  }
  return Z.shuffle(out);
}
function startRepeat() { const l = repeatList(6); if (!l.length) return toast('Noch keine Kapitel offen.'); startDuel({ kind: 'repeat', who: 'Meisterin Tikka', list: l }); }
const supSkills = () => availSkills().filter(id => S(id).sup && !SK[id].ext).concat(availSkills().filter(id => S(id).sup && SK[id].ext));

/* =================== Aufträge =================== */
const QUESTS = [
  { id: 'q1', unit: '6.5.1', ch: '6.5', npc: 'mahlstein', title: 'Die Mehlwaage', skills: () => ['add', 'sub', Z.pick(['add', 'sub', 'punkt'])],
    hello: 'Grüezi! Gut, dass du kommst. Seit der Nebel da ist, zeigt meine Mehlwaage nur noch Unsinn. Kannst du für mich nachrechnen? Denk dran: Punkt unter Punkt!',
    done: 'Super gerechnet! Und schau, was im Mehlsack lag: das erste Zahnrad der Mühle. Nimm es mit!' },
  { id: 'q2', unit: '6.5.2', ch: '6.5', npc: 'broesmeli', title: 'Brot für das ganze Dorf', skills: () => ['mal', Z.pick(['mal10', 'mal']), Z.pick(['teil', 'teil10'])],
    hello: 'Ich muss für das ganze Dorf backen, aber mein Rezeptbuch ist im Nebel verschwunden. Hilfst du mir beim Malnehmen und Teilen?',
    done: 'Danke vielmal! Beim Kneten habe ich etwas Hartes im Teig gefunden: das zweite Zahnrad. Es gehört dir.' },
  { id: 'q3', unit: '6.5.3', ch: '6.5', npc: 'schaetzli', title: 'Die Schätzbrücke', skills: () => ['ueber', 'geschickt', Z.pick(['trick', 'ueber'])],
    hello: 'Halt! Über meine Schätzbrücke kommt nur, wer zuerst ungefähr und dann genau rechnet. Bist du bereit?',
    done: 'Ein echter Schätzprofi! Das dritte Zahnrad hat unter der Brücke geglänzt. Bring es zur Mühle.' }
];
/* Gebiete der Kapitel: Aussehen, Figuren, Aufträge, Endgegner */
const REGIONS = {
  '6.5': { boss: 'Mühlengeist', item: ['⚙️', 'Zahnrad', 'Zahnräder'], lmName: 'dem Mühlrad', leader: 'mahlstein' },
  '6.1': { boss: 'Waldgeist', bc: '#9fd18a', item: ['🌰', 'goldene Eichel', 'goldenen Eicheln'], tree: 'laub', grass: [.25, .5, .25], sky: '#cfe6d4', lm: 'stumpf', lmName: 'dem grossen Baumstrunk', seed: 1.3, amp: 1.2,
    intro: 'Der Bruchwald! Hier teilen die Eichhörnchen jeden Vorrat gerecht auf. Doch der Nebel hat ihre Brüche durcheinandergebracht.',
    q: [['6.1.1', 'eichli', 'Försterin Eichli', { coat: '#4a7a3a', hatC: '#6b4628', hair: '#b5651d' }, 'Der Nussvorrat', 'Grüezi! Meine Eichhörnchen streiten, wer welchen Teil vom Nussvorrat bekommt. Hilfst du mir, die Brüche richtig zu lesen und zu rechnen?', 'Jetzt ist alles gerecht verteilt! Als Dank bekommst du eine goldene Eichel.'],
      ['6.1.2', 'pochli', 'Waldhüter Pochli', { coat: '#8b5e34', hat: 'muetze', hatC: '#c0392b', beard: '#5a3a22' }, 'Das Klopfrätsel', 'Tock, tock! Der Specht und die Eule rufen in verschiedenen Takten. Findest du die Teiler und Vielfachen dahinter?', 'Du hörst den Takt des Waldes! Hier, noch eine goldene Eichel.'],
      ['6.1.3', 'morchel', 'Pilzsammlerin Morchel', { coat: '#9b2c2c', hat: 'muetze', hatC: '#f2e6c8', hair: '#f0ece4', glasses: true }, 'Gleich viel, anders geteilt', 'Meine Pilzkuchen sind in verschieden viele Stücke geschnitten. Welche sind gleich viel? Hilf mir beim Erweitern und Kürzen!', 'Wunderbar gekürzt! Diese goldene Eichel lag unter einem Pilz.']] },
  '6.2': { boss: 'Kartengeist', bc: '#8fc7ff', item: ['🗺️', 'Kartenstück', 'Kartenstücke'], tree: 'tanne', grass: [.3, .38, .3], sky: '#cfe0ee', lm: 'karte', lmName: 'dem Kartenturm', seed: 2.1, amp: 1.6,
    intro: 'Der Kartenturm! Von hier aus wird das ganze Land vermessen. Ohne Koordinaten findet niemand mehr den Weg.',
    q: [['6.2.1', 'gitta', 'Kartografin Gitta', { coat: '#2b6cb0', hatC: '#f2b632', hair: '#3a2a18', glasses: true, pack: '#8b5e34' }, 'Die verschwundene Karte', 'Der Nebel hat meine Karte verwischt! Ich weiss nur noch die Koordinaten. Kannst du Punkte im Raster finden und mit dem Massstab rechnen?', 'Die Karte ist wieder vollständig! Dieses Kartenstück zeigt den Weg zum Kartengeist.']] },
  '6.3': { boss: 'Hafengeist', bc: '#7fd8e8', item: ['🐚', 'Muschel', 'Muscheln'], tree: 'palme', grass: [.2, .45, .36], sky: '#c9e9f5', lm: 'hafen', lmName: 'dem Leuchtturm', seed: .7, amp: .8, water: 'meer',
    intro: 'Der Kommahafen! Hier werden Waren gewogen und gezählt, und jedes Komma muss am richtigen Platz stehen.',
    q: [['6.3.1', 'komma', 'Hafenmeister Komma', { coat: '#1a365d', hat: 'muetze', hatC: '#1a365d', beard: '#d9d4cc' }, 'Der Wasserstand', 'Ahoi! Meine Anzeigen für den Wasserstand spinnen. Hilfst du mir mit Stellenwerten und Zählschritten?', 'Alle Anzeigen stimmen wieder! Hier, diese Muschel bringt Glück.'],
      ['6.3.2', 'flossi', 'Fischerin Flossi', { coat: '#2c7a7b', hatC: '#f6e05e', hair: '#c05621' }, 'Netze und Brüche', 'Die Händler schreiben Brüche, die Fischer Dezimalzahlen. Jetzt versteht keiner mehr den anderen! Kannst du übersetzen?', 'Jetzt verstehen sich alle wieder. Diese Muschel war in meinem Netz.'],
      ['6.3.3', 'ordnig', 'Lagerist Ordnig', { coat: '#975a16', hatC: '#4a5568', apron: '#c8743a' }, 'Die Kistenordnung', 'Im Lagerhaus ist alles durcheinander. Die Kisten müssen nach Gewicht geordnet werden. Was ist grösser, was kleiner?', 'Endlich Ordnung! Zwischen den Kisten lag diese Muschel.']] },
  '6.4': { boss: 'Waagengeist', bc: '#f6c870', item: ['🪙', 'Goldmünze', 'Goldmünzen'], tree: 'laub', grass: [.22, .42, .3], sky: '#f1e3c4', lm: 'strasse', lmName: 'der grossen Waage', seed: 3.3, amp: .9,
    intro: 'Die Händlerstrasse! Hier wird gekauft und verkauft. Wer gerecht handeln will, muss proportional denken.',
    q: [['6.4.1', 'waage', 'Händlerin Waage', { coat: '#b7791f', hatC: '#9b2c2c', apron: '#f6e7c8', hair: '#2d3748' }, 'Faire Preise', 'Meine Preistafel ist verwischt. Wenn 3 kg so viel kosten, was kosten dann 5 kg? Hilf mir rechnen!', 'Jetzt stimmen alle Preise! Diese Goldmünze ist für dich.'],
      ['6.4.2', 'roesseler', 'Fuhrmann Rösseler', { coat: '#553c9a', hatC: '#3a2a18', beard: '#975a16' }, 'Mehr Pferde, weniger Tage', 'Mehr Pferde fressen den Vorrat schneller weg, mehr Helfer bauen schneller auf. Rechnest du umgekehrt proportional mit mir?', 'Gut gerechnet! Die Pferde danken es dir. Hier, eine Goldmünze.'],
      ['6.4.3', 'tabelli', 'Schreiber Tabelli', { coat: '#2d3748', hat: 'zylinder', hatC: '#1a202c', glasses: true, hair: '#a0aec0' }, 'Die Preistabelle', 'Meine Tabellen haben Löcher bekommen! Ist das proportional, umgekehrt oder keines von beiden?', 'Die Tabellen sind wieder ganz. Diese Goldmünze lag im Tintenfass.']] },
  '6.6': { boss: 'Felsgeist', bc: '#c3b6ff', item: ['💎', 'Kristall', 'Kristalle'], tree: 'tanne', grass: [.17, .2, .4], sky: '#dcd8ec', lm: 'formen', lmName: 'dem Dreiecksbogen', seed: 4.4, amp: 2.2, rocks: 90,
    intro: 'Der Formenfels! Die Felsen hier sind Dreiecke, Vierecke und Prismen. Wer ihre Eigenschaften kennt, findet die Kristalle.',
    q: [['6.6.1', 'kante', 'Steinmetzin Kante', { coat: '#718096', hatC: '#c05621', apron: '#a0aec0', hair: '#2d3748' }, 'Formen im Fels', 'Ich meissle Formen in den Fels. Aber welche hat vier gleich lange Seiten und keinen rechten Winkel? Und wie gross ist der letzte Winkel?', 'Du kennst deine Formen! Dieser Kristall steckte im Fels.'],
      ['6.6.2', 'bogen', 'Zirkelmeister Bogen', { coat: '#2c5282', hat: 'zylinder', hatC: '#2a4365', beard: '#e2e8f0', glasses: true }, 'Die Konstruktion', 'Mit Zirkel und Geodreieck baue ich exakte Figuren. Hilfst du mir bei der Mittelsenkrechten und beim Zwölfeck?', 'Genau konstruiert! Dafür bekommst du diesen Kristall.']] },
  '6.7': { boss: 'Baugeist', bc: '#ffb07a', item: ['🧱', 'Goldziegel', 'Goldziegel'], tree: 'laub', grass: [.24, .45, .3], sky: '#e6e3d4', lm: 'bau', lmName: 'dem Baukran', seed: 5.2, amp: 1,
    intro: 'Das Baumeisterdorf! Hier wird gemessen, geplant und gebaut. Flächen und Volumen müssen genau stimmen.',
    q: [['6.7.1', 'beet', 'Gärtnerin Beet', { coat: '#38a169', hatC: '#f6e05e', apron: '#975a16', hair: '#744210' }, 'Der neue Garten', 'Ich plane neue Gartenbeete. Wie gross ist die Fläche, wie lang der Zaun? Und wie viele cm² sind ein m²?', 'Der Garten ist geplant! Dieser Goldziegel gehört dir.'],
      ['6.7.2', 'klotz', 'Maurer Klotz', { coat: '#c05621', hat: 'muetze', hatC: '#f6e05e', beard: '#4a5568', pants: '#2d3748' }, 'Kisten und Becken', 'Wie viel passt in diese Kiste? Wie viele Liter in das Becken? Volumen rechnen ist mein Handwerk, aber heute brauche ich Hilfe.', 'Alles passt genau hinein! Hier, ein Goldziegel.'],
      ['6.7.3', 'plan', 'Bauleiterin Plan', { coat: '#2b6cb0', hatC: '#f6ad55', hat: 'muetze', glasses: true, hair: '#1a202c' }, 'Knifflige Baupläne', 'Auf der Baustelle gibt es viele Textaufgaben. Was ist gegeben, was ist gesucht? Rechnest du mit mir?', 'Klar gelöst, mit Antwort und Einheit! Dieser Goldziegel ist für dich.']] },
  '6.8': { boss: 'Marktgeist', bc: '#ffd36e', item: ['🏷️', 'Glücksmarke', 'Glücksmarken'], tree: 'laub', grass: [.23, .48, .3], sky: '#f4e6cf', lm: 'markt', lmName: 'dem Brunnen', seed: 6.1, amp: .7,
    intro: 'Der Marktplatz! Kirschen, Käse und Rabatte: Hier geht es um Anteile, Brüche und Prozente.',
    q: [['6.8.1', 'chriesi', 'Bäuerin Chriesi', { coat: '#c53030', hatC: '#f6e05e', apron: '#fff5f5', hair: '#744210' }, 'Ein Teil vom Ganzen', 'Ich habe einen Teil meiner Kirschen verkauft. Wie viel ist das? Und wie viel war es am Anfang?', 'Genau ausgerechnet! Diese Glücksmarke ist für dich.'],
      ['6.8.2', 'bruchli', 'Käser Bruchli', { coat: '#f6e7c8', hat: 'baecker', apron: '#ffffff', beard: '#975a16' }, 'Käse in Stücken', 'Ich schneide Käselaibe in Brüche. Zusammenzählen, abziehen, malnehmen, teilen: Hilfst du mir?', 'Der Käse ist gerecht verteilt! Hier, eine Glücksmarke.'],
      ['6.8.3', 'prozenta', 'Ausruferin Prozenta', { coat: '#d53f8c', hat: 'zylinder', hatC: '#702459', hair: '#1a202c' }, 'Rabatt-Tag', 'Heute ist Rabatt-Tag! 25 Prozent hier, 10 Prozent da. Wie viel spart man wirklich?', 'Du bist ein Prozent-Profi! Diese Glücksmarke ist für dich.'],
      ['6.8.4', 'primus', 'Gelehrter Primus', { coat: '#44337a', hatC: '#d69e2e', beard: '#e2e8f0', glasses: true }, 'Riesige Zahlen', 'Ich zähle die Sterne über dem Markt und zerlege Zahlen in Primfaktoren. Kannst du mit grossen Zahlen umgehen?', 'Grossartig! Diese Glücksmarke hat die Nummer einer Primzahl.']] },
  '6.9': { boss: 'Brückengeist', bc: '#a0e7a8', item: ['🪨', 'Brückenstein', 'Brückensteine'], tree: 'tanne', grass: [.28, .4, .28], sky: '#d0e3e9', lm: 'raetsel', lmName: 'der Rätselbrücke', seed: 7.7, amp: 1.4, water: 'schlucht',
    intro: 'Die Rätselbrücke! Über die Schlucht kommt nur, wer Terme und Gleichungen lösen kann.',
    q: [['6.9.1', 'klammer', 'Brückenwärterin Klammer', { coat: '#2f855a', hatC: '#22543d', hair: '#975a16' }, 'Reihenfolge zählt', 'Zuerst Klammern, dann Punkt, dann Strich! Wer das vergisst, landet in der Schlucht. Zeigst du es mir?', 'Richtig gerechnet! Dieser Brückenstein trägt dich.'],
      ['6.9.2', 'ix', 'Rätselmeister Ix', { coat: '#1a202c', hat: 'zylinder', hatC: '#553c9a', beard: '#a0aec0', glasses: true }, 'Das Unbekannte x', 'Ich denke mir eine Zahl … Findest du heraus, welche? Mit Umkehraufgaben gelingt es dir!', 'Du hast mein x gefunden! Hier, ein Brückenstein.'],
      ['6.9.3', 'saeuli', 'Bibliothekar Säuli', { coat: '#744210', hatC: '#2d3748', glasses: true, hair: '#cbd5e0' }, 'Bücherstatistik', 'Ich zähle, wie viele Bücher jeden Tag gelesen werden. Was zeigen die Säulen wirklich, und was ist nur geraten?', 'Genau gelesen! Dieser Brückenstein lag zwischen den Büchern.']] },
  '6.10': { boss: 'Würfelgeist', bc: '#ffa3c4', item: ['🎲', 'Goldwürfel', 'Goldwürfel'], tree: 'laub', grass: [.26, .42, .3], sky: '#e9dcd2', lm: 'wuerfel', lmName: 'dem Riesenwürfel', seed: 8.3, amp: 1.1,
    intro: 'Die Würfelwerkstatt! Hier wird gekippt, gedreht, gefaltet und gebaut.',
    q: [['6.10.1', 'wuerfeli', 'Schreinerin Würfeli', { coat: '#9c4221', hatC: '#2c7a7b', apron: '#f6e7c8', hair: '#1a202c' }, 'Der rollende Würfel', 'Mein Holzwürfel rollt über den Tisch. Welche Zahl ist danach oben? Und welche Flächen liegen sich im Netz gegenüber?', 'Du siehst Würfel im Kopf! Dieser Goldwürfel ist für dich.'],
      ['6.10.2', 'kloetzli', 'Architekt Klötzli', { coat: '#2a4365', hat: 'zylinder', hatC: '#1a202c', beard: '#718096', glasses: true }, 'Türme aus Würfeln', 'Ich baue Türme nach Bauplänen. Wie viele Würfel sind es, und wie sieht das Gebäude von vorne aus?', 'Perfekte Baupläne! Hier, ein Goldwürfel.']] },
  '6.11': { boss: 'Glücksgeist', bc: '#ff9fdc', item: ['🎟️', 'Goldlos', 'Goldlose'], tree: 'laub', grass: [.27, .55, .32], sky: '#f6dde8', lm: 'jahrmarkt', lmName: 'dem Riesenrad', seed: 9.9, amp: .8,
    intro: 'Der Glücksjahrmarkt! Riesenrad, Karussell und Glücksrad. Ist alles nur Glück, oder kann man rechnen?',
    q: [['6.11.1', 'kombi', 'Losverkäufer Kombi', { coat: '#dd6b20', hat: 'zylinder', hatC: '#9b2c2c', beard: '#2d3748' }, 'Codes und Kombis', 'Wie viele Zahlencodes gibt es? Wie viele Glace-Kombinationen? Zähl mit mir alle Möglichkeiten!', 'Keine Möglichkeit vergessen! Dieses Goldlos ist für dich.'],
      ['6.11.2', 'torte', 'Ansagerin Torte', { coat: '#805ad5', hatC: '#f6e05e', hair: '#c05621' }, 'Die Umfrage', 'Ich habe gefragt, welche Bahn die Kinder am liebsten mögen. Kannst du mein Kreisdiagramm lesen?', 'Du liest Diagramme wie ein Profi! Hier, ein Goldlos.'],
      ['6.11.3', 'zufalla', 'Wahrsagerin Zufalla', { coat: '#553c9a', hat: 'muetze', hatC: '#d53f8c', hair: '#1a202c', glasses: true }, 'Glück oder Rechnung?', 'Ich sage die Zukunft voraus … oder rechne ich nur Wahrscheinlichkeiten? Hilf mir, es herauszufinden!', 'Du weisst jetzt: Der Würfel hat kein Gedächtnis! Dieses Goldlos gehört dir.']] }
};
const SPOTS = [[-13, 4], [13, 4], [-15, -11], [15, -11]];
for (const ch in REGIONS) { const R = REGIONS[ch]; if (!R.q) continue; R.leader = R.q[0][1];
  R.q.forEach(([unit, npc, name, o, title, hello, done], i) => {
    const core = Object.keys(SK).filter(k => SK[k].unit === unit && !SK[k].ext), all = Object.keys(SK).filter(k => SK[k].unit === unit);
    QUESTS.push({ id: 'q' + unit, unit, ch, npc, name, o, spot: SPOTS[i], title, hello, done, skills: () => { const s = Z.shuffle(core); return [s[0], s[1 % s.length], Z.pick(all)]; } });
  });
}
const qOf = ch => QUESTS.filter(q => q.ch === ch);
const items = ch => qOf(ch).filter(q => store.q[q.id]).length;
const allItems = () => QUESTS.filter(q => store.q[q.id]).length;
const bossCount = () => Object.keys(store.bossDone).length;
const chOpen = ch => CHAPTERS.find(c => c.id === ch).units.some(u => isUnl(u.id));
const bossReady = ch => !store.bossDone[ch] && qOf(ch).every(q => isUnl(q.unit) && store.q[q.id]);

/* =================== 3D-Welt =================== */
const W = { scene: null, cam: null, ren: null, sun: null, world: null, fog: [], portals: [] };
const GP = window.GRAFIK_PLUS;
// Grafik-Qualität: «auto» wählt nach Gerät (kleines Handy = einfach); alter Sparmodus (store.spar) wird übernommen
const gqPref = () => store.gq || (store.spar === true ? 'einfach' : 'auto');
const GQ = GP.einstellungen(gqPref() === 'auto' && COARSE && Math.min(screen.width, screen.height) < 500 ? 'einfach' : GP.waehle(gqPref(), COARSE, store.spar));
if (gqPref() === 'auto' && store.gqDown) { if (store.gqDown >= 1) GQ.pr = 1; if (store.gqDown >= 2) GQ.schatten = Math.min(GQ.schatten, 1024); }
const SPAR = GQ.stufe === 'einfach', SCHATTEN = GQ.schatten > 0;
const RIVER = z => 13 + 4 * Math.sin(z * .06);
const CEN = { x: 0, z: -5 };
function Hval(x, z) {
  const r = Math.hypot(x - CEN.x, z - CEN.z);
  let h = .6 * Math.sin(x * .09) * Math.cos(z * .08) + .35 * Math.sin(x * .21 + 1) * Math.sin(z * .17);
  const ch = Math.hypot(x, z + 42); h += 5.5 * smooth(0, 1, 1 - ch / 17);
  const m = smooth(50, 95, r); h += m * m * 40 + m * (6 * Math.sin(x * .13) + 5 * Math.cos(z * .11));
  const rd = Math.abs(x - RIVER(z)); if (rd < 5.5) h -= Math.pow(1 - rd / 5.5, 1.4) * 2.4 * (1 - m);
  return h;
}
let REG = null; // aktuelles Gebiet
function H(x, z) { return REG.H(x, z); }
const WATER_Y = -.75;
const BRIDGE = { axis: 'x', c: 10, a0: RIVER(10) - 5.5, a1: RIVER(10) + 5.5, y: .55, w: 1.7 };
function onBridge(x, z) { const B = REG && REG.bridge; if (!B) return false; const a = B.axis === 'x' ? x : z, c = B.axis === 'x' ? z : x; return Math.abs(c - B.c) < B.w && a > B.a0 - .5 && a < B.a1 + .5; }
function groundY(x, z) { if (onBridge(x, z)) { const B = REG.bridge, a = B.axis === 'x' ? x : z; return Math.max(H(x, z), B.y + .12 * Math.sin(Math.PI * clamp((a - B.a0) / (B.a1 - B.a0), 0, 1)) * 4); } return H(x, z); }
const VALLEY_PATHS = [[[0, 24], [-3, 12]], [[-3, 12], [-18, 3]], [[-18, 3], [-26, -6]], [[-3, 12], [2, -10]], [[2, -10], [0, -32]], [[-3, 12], [BRIDGE.a0, 10]], [[BRIDGE.a1, 10], [38, 6]], [[-18, 3], [-46, 4]], [[0, 24], [2, 46]]];
let PATHS = VALLEY_PATHS;
function pathDist(x, z) { let d = 1e9; for (const [[ax, az], [bx, bz]] of PATHS) { const vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; }
const colliders = [];
const MILL = { x: RIVER(-10) - 6.2, z: -10 };
const TOWER = { x: 0, z: -42 };
const VALLEY = { id: '6.5', H: Hval, bridge: BRIDGE, rad: 49, home: CEN, lm: TOWER, bossPos: { x: RIVER(-15) + .5, z: -15 },
  blocked: (x, z) => Math.hypot(x - CEN.x, z - CEN.z) > 49 || (Math.abs(x - RIVER(z)) < 3.4 && !onBridge(x, z)) };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
function label(text, color, scale) {
  const t = canvasTex(512, 128, (g, w, h) => { g.font = '700 56px Fredoka, Nunito, sans-serif'; const tw = g.measureText(text).width; g.fillStyle = 'rgba(20,38,29,.82)'; const pw = Math.min(w - 8, tw + 50); g.beginPath(); g.roundRect ? g.roundRect((w - pw) / 2, 18, pw, 88, 40) : g.rect((w - pw) / 2, 18, pw, 88); g.fill(); g.fillStyle = color || '#fff8e8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 64); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true, toneMapped: false })); s.scale.set(4 * (scale || 1), 1 * (scale || 1), 1); return s;
}
function markerSprite(ch, bg) {
  const t = canvasTex(128, 128, (g) => { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#5a3d07'; g.stroke(); g.fillStyle = '#2a1a05'; g.font = '900 84px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false })); s.scale.set(1.1, 1.1, 1); return s;
}
const MAT = {}; const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return MAT[k] || (MAT[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
function mesh(geo, color, x, y, z, o) { const m = new THREE.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color); m.position.set(x || 0, y || 0, z || 0); m.castShadow = SCHATTEN; m.receiveShadow = !SPAR; return m; }
const stripeTex = (a, b, n) => { const t = canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 8, 0, w / 8, h); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(n || 1, 1); return t; };
const texMat = t => new THREE.MeshLambertMaterial({ map: t });

function initRenderer() {
  const ren = new THREE.WebGLRenderer({ antialias: GQ.aa, powerPreference: 'high-performance' });
  GP.renderer(ren, GQ, 1); ren.setSize(innerWidth, innerHeight);
  $('#game').appendChild(ren.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe1f2'); scene.fog = new THREE.Fog('#d4e8ee', 70, SPAR ? 150 : 210);
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 500);
  W.ren = ren; W.scene = scene; W.cam = cam;
  scene.add(new THREE.HemisphereLight('#dff1ff', '#5e7f3b', .8));
  const sun = new THREE.DirectionalLight('#fff0d2', 1.45); sun.position.set(-30, 50, 25); sun.castShadow = SCHATTEN;
  W.sonne = new THREE.Vector3(-30, 50, 25).normalize();
  sun.shadow.mapSize.set(GQ.schatten || 512, GQ.schatten || 512); sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 }); sun.shadow.bias = -.0006;
  scene.add(sun); scene.add(sun.target); W.sun = sun;
  // Himmel mit Sonne und Wolkenschleiern (Farben je Gebiet über setSky)
  const sky = W.sky = GP.himmel({ oben: '#73b8ee', horizont: '#f8e4bd', unten: '#f8e4bd', sonne: W.sonne, radius: 400, wolken: .4 });
  W.skyU = { a: sky.material.uniforms.horiz, b: sky.material.uniforms.oben, u: sky.material.uniforms.unten };
  scene.add(sky);
  W.clouds = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const s = 4 + Math.random() * 5; const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mat('#ffffff', { emissive: '#7d8a96' })); m.position.set(j * 5 - 10, Math.random() * 2, Math.random() * 4); m.scale.y = .55; g.add(m); } g.position.set((Math.random() - .5) * 300, 55 + Math.random() * 20, (Math.random() - .5) * 300); scene.add(g); W.clouds.push(g); }
  W.mark = new THREE.Mesh(new THREE.ConeGeometry(.45, .9, 4), new THREE.MeshLambertMaterial({ color: '#f2b632', emissive: '#7a4f00' })); W.mark.rotation.x = Math.PI; scene.add(W.mark);
  W.world = new THREE.Group(); scene.add(W.world);
  const f = el('div', { id: 'fade' }); document.body.appendChild(f);
}
function clearWorld() {
  W.scene.remove(W.world); W.world.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  W.world = new THREE.Group(); W.scene.add(W.world);
  colliders.length = 0; for (const k in NPC) delete NPC[k]; wisps.length = 0; boss = null;
  W.fog = []; W.portals = []; W.mill = null; W.tower = null; W.lmAnim = null; W.water = null; W.signs = [];
}
function setSky(top, bottom, fog) { W.skyU.b.value.set(top); W.skyU.a.value.set(bottom); W.skyU.u.value.set(bottom); W.scene.background.set(top); W.scene.fog.color.set(fog); }
/* feine Musterung für Wiese und Wege (nur ab Stufe mittel) */
let BODEN = null;
function bodenTex(size) {
  if (!BODEN) BODEN = canvasTex(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 3000; i++) { const v = 195 + Math.random() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 2 + Math.random() * 4); } });
  const t = BODEN.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 6, size / 6); return t;
}
function makeGround(size, N, colorAt) {
  const G = new THREE.PlaneGeometry(size, size, N, N); G.rotateX(-Math.PI / 2);
  const pos = G.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = H(x, z); pos.setY(i, y); colorAt(c, x, y, z); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals();
  const ground = new THREE.Mesh(G, new THREE.MeshLambertMaterial(SPAR ? { vertexColors: true } : { vertexColors: true, map: bodenTex(size) })); ground.receiveShadow = !SPAR; W.world.add(ground);
}
const PATHC = new THREE.Color('#b99464'), SANDC = new THREE.Color('#d8c48f'), ROCKC = new THREE.Color('#7d7f78'), SNOWC = new THREE.Color('#f4f7fb');
function bridgeMesh(B) {
  const br = new THREE.Group(); const len = B.a1 - B.a0;
  for (let i = 0; i < 12; i++) { const t = (i + .5) / 12, x = -len / 2 + len * t; const pl = mesh(new THREE.BoxGeometry(len / 12 + .05, .18, B.w * 2), '#8b5e34', x, B.y + Math.sin(Math.PI * t) * .48, 0); pl.rotation.z = Math.cos(Math.PI * t) * .12; br.add(pl); }
  for (const s of [-1, 1]) for (let i = 0; i <= 6; i++) { const t = i / 6, x = -len / 2 + len * t; br.add(mesh(new THREE.BoxGeometry(.16, 1.1, .16), '#6b4423', x, B.y + Math.sin(Math.PI * t) * .48 + .55, s * (B.w - .1))); }
  for (const s of [-1, 1]) br.add(mesh(new THREE.BoxGeometry(len, .12, .12), '#6b4423', 0, B.y + 1.25, s * (B.w - .1)));
  const mid = (B.a0 + B.a1) / 2; if (B.axis === 'x') br.position.set(mid, 0, B.c); else { br.position.set(B.c, 0, mid); br.rotation.y = -Math.PI / 2; }
  W.world.add(br);
}
function gate(col, text) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(.7, 4.2, .7), '#8f918a', s * 1.9, 2.1, 0)); g.add(mesh(new THREE.SphereGeometry(.45, 8, 6), col, s * 1.9, 4.9, 0, { emissive: col })); }
  g.add(mesh(new THREE.BoxGeometry(4.6, .6, .9), '#7d7f78', 0, 4.35, 0));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.9), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); glow.position.y = 2.05; g.add(glow);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: .7, depthWrite: false })); sp.position.y = 2.1; sp.scale.set(5.5, 5.5, 1); g.add(sp);
  const lb = label(text, '#ffe39a', 1.05); lb.position.y = 5.9; g.add(lb);
  return { g, glow, sp };
}
function treesMeshes(trees, type, cols) {
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const parts = type === 'palme' ? [[new THREE.CylinderGeometry(.18, .28, 4.4, 6), '#8b6a43', 2.2], [new THREE.ConeGeometry(2.3, .9, 7), cols[0], 4.5], [new THREE.ConeGeometry(1.5, .9, 7), cols[1], 4.9]]
    : type === 'laub' ? [[new THREE.CylinderGeometry(.22, .32, 2, 6), '#6b4628', 1], [new THREE.IcosahedronGeometry(1.7, 0), cols[0], 2.9], [new THREE.IcosahedronGeometry(1.2, 0), cols[1], 3.9]]
    : [[new THREE.CylinderGeometry(.22, .3, 1.6, 6), '#6b4628', .8], [new THREE.ConeGeometry(1.7, 3.2, 7), cols[0], 2.8], [new THREE.ConeGeometry(1.25, 2.6, 7), cols[1], 4.3]];
  const ims = parts.map(([geo, c]) => new THREE.InstancedMesh(geo, mat(c), trees.length));
  trees.forEach(([x, y, z, s], i) => { Q.setFromAxisAngle(up, Math.random() * 6); parts.forEach(([, , yy], k) => { M4.compose(V.set(x, y + yy * s, z), Q, new THREE.Vector3(s, s, s)); ims[k].setMatrixAt(i, M4); }); });
  for (const im of ims) { im.castShadow = !SPAR; im.receiveShadow = false; W.world.add(im); }
}

function buildValley() {
  clearWorld(); REG = VALLEY; PATHS = VALLEY_PATHS; setSky('#73b8ed', '#f7e3bd', '#d4e8ee');
  const scene = W.world;
  makeGround(260, SPAR ? 110 : 170, (c, x, y, z) => {
    const n = Math.sin(x * .7) * Math.cos(z * .6) * .5 + Math.sin(x * 2.1 + z * 1.3) * .5;
    c.setHSL(.26 + n * .02, .48, .27 + n * .035);
    const pd = pathDist(x, z); if (pd < 1.6) c.lerp(PATHC, smooth(1.6, .8, pd));
    const rd = Math.abs(x - RIVER(z)); if (rd < 4.5 && y < .2) c.lerp(new THREE.Color('#9c8e72'), .6);
    if (y > 6) c.lerp(ROCKC, smooth(6, 14, y));
    if (y > 22) c.lerp(SNOWC, smooth(22, 28, y + n * 3));
  });
  // Fluss
  const wp = [], wi = []; let k = 0;
  for (let z = -75; z <= 75; z += 2) { const x = RIVER(z); wp.push(x - 4.2, WATER_Y, z, x + 4.2, WATER_Y, z); if (k) wi.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); k++; }
  const WG = new THREE.BufferGeometry(); WG.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); WG.setIndex(wi); WG.computeVertexNormals();
  W.water = new THREE.Mesh(WG, GQ.wasser ? GP.wasser({ tief: '#1d6f9e', flach: '#4fb4e0', himmel: '#cfe9f5', sonne: W.sonne, wellen: .35, alpha: .88 }) : new THREE.MeshLambertMaterial({ color: '#4aa6dc', transparent: true, opacity: .86, emissive: '#0d3550' })); scene.add(W.water);
  bridgeMesh(BRIDGE);
  // Gebäude
  W.mill = buildMill(); scene.add(W.mill.g);
  const HOUSES = [[-15, -9, .3], [-25, -3, .9], [-21, 9, 2.4, 'Bäckerei'], [-31, 9, 1.6], [-11, 3, -.6], [-30, -15, .4], [-8, -19, .2], [-36, -3, 1.4], [26, -16, -1.2], [28, 22, -2.2]];
  W.houses = HOUSES.map(([x, z, r, sign]) => { const h = chalet(x, z, r, sign); scene.add(h); colliders.push({ x, z, r: 4.1 }); return h; });
  W.tower = buildTower(); scene.add(W.tower.g); colliders.push({ x: TOWER.x, z: TOWER.z, r: 3.6 });
  colliders.push({ x: MILL.x, z: MILL.z, r: 4.6 });
  buildWorkshop();
  // Tore in die anderen Gebiete
  const others = CHAPTERS.filter(ch => ch.id !== '6.5'); const ANG = [];
  for (let a = 0; a < 360; a += 360 / 14) { const r = a * Math.PI / 180, x = CEN.x + Math.sin(r) * 47, z = CEN.z + Math.cos(r) * 47; if (Math.abs(x - RIVER(z)) < 9 || Math.hypot(x - TOWER.x, z - TOWER.z) < 12) continue; ANG.push(r); }
  const fogMat = new THREE.SpriteMaterial({ map: glowTex, color: '#f3f6f8', transparent: true, opacity: .62, depthWrite: false, fog: false });
  others.forEach((ch, i) => {
    const r = ANG[Math.round(i * ANG.length / others.length) % ANG.length]; const x = CEN.x + Math.sin(r) * 46, z = CEN.z + Math.cos(r) * 46; const y = H(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.lookAt(CEN.x, y, CEN.z); scene.add(g);
    const gt = gate(REGIONS[ch.id].bc, ch.gebiet); gt.g.position.z = -.3; g.add(gt.g);
    const sg = new THREE.Group(); sg.position.set(3.4, 0, 1.2); g.add(sg);
    sg.add(mesh(new THREE.CylinderGeometry(.12, .14, 2.6, 6), '#6b4628', 0, 1.3, 0));
    const tex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#8b5e34'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5d3a1c'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = '#fff3d6'; c.textAlign = 'center'; c.font = '700 60px Fredoka, sans-serif'; c.fillText(ch.gebiet, w / 2, 100); c.font = '700 36px Nunito, sans-serif'; c.fillText('Kapitel ' + ch.id, w / 2, 160); c.font = '700 30px Nunito, sans-serif'; c.fillStyle = '#ffd98a'; c.fillText(ch.name.length > 24 ? ch.name.slice(0, 23) + '…' : ch.name, w / 2, 214); });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, .12), [mat('#8b5e34'), mat('#8b5e34'), mat('#8b5e34'), mat('#8b5e34'), new THREE.MeshLambertMaterial({ map: tex }), new THREE.MeshLambertMaterial({ map: tex })]);
    board.position.y = 2.3; sg.add(board);
    const fogs = []; for (let j = 0; j < (SPAR ? 4 : 7); j++) { const s = new THREE.Sprite(fogMat); const d = .5 + j * 1.6, sp = (Math.random() - .5) * 6; s.position.set(x + Math.sin(r) * d + Math.cos(r) * sp, y + 1.6 + Math.random() * 3, z + Math.cos(r) * d - Math.sin(r) * sp); s.scale.set(9, 7, 1); scene.add(s); const f = { s, b: s.position.clone(), p: Math.random() * 6 }; W.fog.push(f); fogs.push(s); }
    W.portals.push({ x: x - Math.sin(r) * 1.5, z: z - Math.cos(r) * 1.5, ch: ch.id, gate: gt, fogs, out: { x: x - Math.sin(r) * 15, z: z - Math.cos(r) * 15 } });
  });
  for (let a = 0; a < 360; a += SPAR ? 14 : 8) { const r = a * Math.PI / 180, R = 58 + Math.random() * 6, x = CEN.x + Math.sin(r) * R, z = CEN.z + Math.cos(r) * R; const s = new THREE.Sprite(fogMat); s.position.set(x, H(x, z) * .5 + 3 + Math.random() * 4, z); s.scale.set(22, 12, 1); scene.add(s); W.fog.push({ s, b: s.position.clone(), p: Math.random() * 6 }); }
  refreshPortals();
  // Bäume
  const trees = []; let tries = 0;
  while (trees.length < (SPAR ? 160 : 320) && tries++ < 8000) {
    const x = (Math.random() - .5) * 230, z = (Math.random() - .5) * 230, r = Math.hypot(x - CEN.x, z - CEN.z);
    if (r < 20 || pathDist(x, z) < 5 || Math.hypot(x, z - 24) < 12 || Math.abs(x - RIVER(z)) < 6.5) continue;
    if (colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2.5)) continue;
    if (W.portals.some(p => Math.hypot(p.x - x, p.z - z) < 8)) continue;
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < 9) continue;
    const y = H(x, z); if (y > 24) continue;
    if (r < 46 && Math.random() < .35) continue;
    trees.push([x, y, z, .7 + Math.random() * .8]);
  }
  trees.forEach(([x, , z, s]) => { if (Math.hypot(x - CEN.x, z - CEN.z) < 52) colliders.push({ x, z, r: .55 * s }); });
  treesMeshes(trees, 'tanne', ['#2f6b3d', '#3a7d47']);
  // Steine
  for (let i = 0; i < (SPAR ? 25 : 60); i++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 30, x = CEN.x + Math.cos(a) * r, z = CEN.z + Math.sin(a) * r; if (Math.abs(x - RIVER(z)) < 5 || pathDist(x, z) < 2.5 || W.portals.some(p => Math.hypot(p.x - x, p.z - z) < 5)) continue; const s = .4 + Math.random() * 1.1; const m = mesh(new THREE.DodecahedronGeometry(s, 0), '#8f918a', x, H(x, z) + s * .3, z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m); }
  // Blumen
  if (!SPAR) { const M4 = new THREE.Matrix4(); const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 5, 4), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 500); let n = 0; const cc = ['#ffd84d', '#ff7aa8', '#ffffff', '#b28dff', '#ff9f43'].map(x => new THREE.Color(x)); for (let i = 0; i < 1500 && n < 500; i++) { const x = (Math.random() - .5) * 100, z = (Math.random() - .5) * 100; if (Math.hypot(x - CEN.x, z - CEN.z) > 48 || Math.abs(x - RIVER(z)) < 5 || pathDist(x, z) < 1.4 || colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r)) continue; M4.makeTranslation(x, H(x, z) + .12, z); fl.setMatrixAt(n, M4); fl.setColorAt(n, cc[n % 5]); n++; } fl.count = n; scene.add(fl); }
  makeNPCs();
}
function refreshPortals() { for (const p of W.portals) { if (p.home) continue; const o = chOpen(p.ch); p.gate.g.visible = o; p.fogs.forEach(s => { s.visible = !o; }); } }

function roofGeo(w, d, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
function chalet(x, z, rot, sign) {
  const g = new THREE.Group(); const y = H(x, z) - .2;
  g.add(mesh(new THREE.BoxGeometry(6, 2.8, 5), '#f1e7d2', 0, 1.4, 0));
  g.add(mesh(new THREE.BoxGeometry(6.1, 2.2, 5.1), '#8a5a33', 0, 3.9, 0));
  const rf = mesh(roofGeo(7.6, 6.6, 2.5), '#6e3b24', 0, 5, 0); rf.rotation.y = Math.PI / 2; g.add(rf);
  const gable = mesh(roofGeo(5.4, 5.6, 1.9), '#9a6a3e', 0, 5, 0); gable.rotation.y = Math.PI / 2; g.add(gable);
  g.add(mesh(new THREE.BoxGeometry(1.1, 2, .2), '#5b3520', 0, 1, 2.55));
  for (const sx of [-1.9, 1.9]) for (const yy of [1.6, 3.9]) { g.add(mesh(new THREE.BoxGeometry(.9, .9, .1), '#3a5068', sx, yy, 2.56)); for (const o of [-.62, .62]) g.add(mesh(new THREE.BoxGeometry(.3, .95, .1), '#b8382b', sx + o, yy, 2.58)); if (yy > 3) g.add(mesh(new THREE.BoxGeometry(1.2, .25, .3), '#c0392b', sx, yy - .58, 2.65)); }
  for (const sz of [-1.3, 1.3]) for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.1, .8, .8), '#3a5068', sx * 3.03, 3.9, sz));
  if (sign) {
    const t = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#fff3d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a3e12'; c.font = '700 84px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🥨 ' + sign, w / 2, h / 2 + 4); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1), new THREE.MeshLambertMaterial({ map: t })); b.position.set(0, 2.55, 2.62); g.add(b);
  }
  g.position.set(x, y, z); g.rotation.y = rot; return g;
}
function buildMill() {
  const g = new THREE.Group(); const y = H(MILL.x, MILL.z) - .3;
  g.add(mesh(new THREE.BoxGeometry(7, 4, 6.5), '#a29a8c', 0, 2, 0));
  g.add(mesh(new THREE.BoxGeometry(7.1, 3, 6.6), '#94643a', 0, 5.4, 0));
  const rf = mesh(roofGeo(8.4, 8.2, 3), '#5f3422', 0, 6.9, 0); g.add(rf);
  g.add(mesh(new THREE.BoxGeometry(.2, 2.3, 1.4), '#5b3520', -3.55, 1.15, 0));
  for (const sz of [-1.8, 1.8]) g.add(mesh(new THREE.BoxGeometry(.12, 1, 1), '#3a5068', -3.56, 5.3, sz));
  const t = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#fff3d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#5d3a1c'; c.font = '700 78px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Rechenmühle', w / 2, h / 2 + 4); });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), new THREE.MeshLambertMaterial({ map: t })); b.position.set(-3.58, 3.4, 0); b.rotation.y = -Math.PI / 2; g.add(b);
  const wheel = new THREE.Group(), spin = new THREE.Group(); wheel.add(spin);
  for (const zz of [-.6, .6]) { const ri = mesh(new THREE.TorusGeometry(2.7, .14, 6, 28), '#6b4423', 0, 0, zz); spin.add(ri); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const p = mesh(new THREE.BoxGeometry(1.1, .12, 1.4), '#7d5230', Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0); p.rotation.z = a; spin.add(p); const sp = mesh(new THREE.BoxGeometry(2.6, .1, .1), '#6b4423', Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0); sp.rotation.z = a; if (i % 2 === 0) spin.add(sp); }
  spin.add(mesh(new THREE.CylinderGeometry(.3, .3, 1.8, 10), '#4d3320', 0, 0, 0).rotateX(Math.PI / 2));
  wheel.rotation.y = Math.PI / 2; wheel.position.set(4.6, 2.2, 0); g.add(wheel);
  g.position.set(MILL.x, y, MILL.z);
  return { g, spin };
}
function buildTower() {
  const g = new THREE.Group(); const y = H(TOWER.x, TOWER.z) - .3;
  g.add(mesh(new THREE.BoxGeometry(5, 3, 5), '#a39c8e', 0, 1.5, 0));
  g.add(mesh(new THREE.BoxGeometry(4.2, 13, 4.2), '#e2d8c6', 0, 8, 0));
  g.add(mesh(new THREE.BoxGeometry(4.6, .4, 4.6), '#a39c8e', 0, 14.6, 0));
  const rf = mesh(new THREE.ConeGeometry(3.6, 5, 4), '#4f8f7a', 0, 17.3, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
  const face = canvasTex(256, 256, (c, w) => { c.fillStyle = '#fff8e8'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#c8743a'; c.stroke(); c.fillStyle = '#3a2a18'; c.font = '700 30px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(i, 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); } });
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshLambertMaterial({ map: face })); const a = i * Math.PI / 2; f.position.set(Math.sin(a) * 2.13, 12.3, Math.cos(a) * 2.13); f.rotation.y = a; g.add(f); }
  const hands = new THREE.Group(); hands.position.set(0, 12.3, 2.17);
  const hh = new THREE.Group(), mh = new THREE.Group(); hh.add(mesh(new THREE.BoxGeometry(.16, .9, .06), '#3a2a18', 0, .4, 0)); mh.add(mesh(new THREE.BoxGeometry(.1, 1.35, .06), '#3a2a18', 0, .62, .03)); hands.add(hh, mh); g.add(hands);
  g.add(mesh(new THREE.CylinderGeometry(.18, .18, .1, 12), '#c8743a', 0, 12.3, 2.2).rotateX(Math.PI / 2));
  const wisps = new THREE.Group(); g.add(wisps);
  g.position.set(TOWER.x, y, TOWER.z);
  return { g, hh, mh, wisps };
}
function buildWorkshop() {
  const x = -5.5, z = 11.5, y = H(x, z);
  const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(2.6, .15, 1.2), '#8b5e34', 0, 1, 0));
  for (const sx of [-1.1, 1.1]) for (const sz of [-.45, .45]) g.add(mesh(new THREE.BoxGeometry(.12, 1, .12), '#6b4423', sx, .5, sz));
  g.add(mesh(new THREE.CylinderGeometry(.35, .35, .12, 16), '#f2b632', -.6, 1.15, 0).rotateX(Math.PI / 2 - .3));
  g.add(mesh(new THREE.CylinderGeometry(.22, .22, .1, 12), '#c8743a', .3, 1.12, .2));
  const um = new THREE.Group(); for (let i = 0; i < 2; i++) { um.add(mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 5), '#4d3320', 0, 1.3, 0)); }
  const can = mesh(new THREE.ConeGeometry(1.6, .8, 8), '#c0392b', 0, 2.7, 0); um.add(can); um.position.set(1.2, 0, -.6); g.add(um);
  g.position.set(x, y, z); g.rotation.y = .4; W.world.add(g); colliders.push({ x, z, r: 1.4 });
}

/* =================== Gebiete der anderen Kapitel =================== */
function regH(R) {
  const sd = R.seed, amp = R.amp;
  return (x, z) => {
    const r = Math.hypot(x, z);
    let h = amp * (.7 * Math.sin(x * .09 + sd) * Math.cos(z * .08 + sd * .7) + .4 * Math.sin(x * .21 + 1 + sd) * Math.sin(z * .17 - sd));
    h *= smooth(7, 16, Math.hypot(x, z + 20)) * (.35 + .65 * smooth(2, 8, Math.abs(x)));
    const m = smooth(42, 82, r); h += m * m * 38 + m * (6 * Math.sin(x * .13 + sd) + 5 * Math.cos(z * .11 - sd));
    if (R.water) h += .6;
    if (R.water === 'meer') h -= 3.6 * smooth(15, 23, x) * (1 - m);
    if (R.water === 'schlucht') h -= 3.4 * smooth(4.6, 2.2, Math.abs(z + 3.5)) * (1 - m * .8);
    return h;
  };
}
function dieTex(n) {
  const P = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] }[n];
  return canvasTex(128, 128, (g, w) => { g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c9b79c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, w - 6); g.fillStyle = n === 1 ? '#c0392b' : '#2a1a05'; for (const [a, b] of P) { g.beginPath(); g.arc(a * 32, b * 32, n === 1 ? 16 : 11, 0, 7); g.fill(); } });
}
let DIE_MATS = null;
const dieMats = () => DIE_MATS || (DIE_MATS = [3, 4, 1, 6, 2, 5].map(n => texMat(dieTex(n))));
function signTex(t, bg, fg, w) { return canvasTex(w || 256, 128, (g, W2, h) => { g.fillStyle = bg; g.fillRect(0, 0, W2, h); g.fillStyle = fg; g.font = '700 84px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W2 / 2, h / 2 + 4); }); }
function stall(x, z, rot, c1, c2) {
  const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(3, .9, 1.4), '#8b5e34', 0, .45, 0));
  for (const sx of [-1.4, 1.4]) for (const sz of [-.6, .6]) g.add(mesh(new THREE.BoxGeometry(.12, 2.6, .12), '#6b4423', sx, 1.3, sz));
  const aw = new THREE.Mesh(new THREE.BoxGeometry(3.4, .15, 1.9), texMat(stripeTex(c1, c2, 2))); aw.position.y = 2.65; aw.rotation.x = -.12; aw.castShadow = !SPAR; g.add(aw);
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(.17, 6, 5), Z.pick(['#e53e3e', '#f6e05e', '#68d391', '#f6ad55', '#9f7aea']), -1.1 + i * .55, 1.05, .2));
  g.position.set(x, H(x, z), z); g.rotation.y = rot; W.world.add(g); colliders.push({ x, z, r: 1.8 });
}
function tent(x, z, c1, c2) { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(3, 4.5, 16, 1, true), new THREE.MeshLambertMaterial({ map: stripeTex(c1, c2, 3), side: THREE.DoubleSide })); c.position.y = 2.25; c.castShadow = !SPAR; g.add(c); g.add(mesh(new THREE.SphereGeometry(.25, 8, 6), '#f6e05e', 0, 4.6, 0)); g.position.set(x, H(x, z), z); W.world.add(g); colliders.push({ x, z, r: 2.8 }); }
/* Wahrzeichen: werden am Platz (0, -22) gebaut und bekommen eine Animation */
const LM = {
  stumpf(g) {
    g.add(mesh(new THREE.CylinderGeometry(4.2, 4.8, 2.4, 24), '#7a5230', 0, 1.2, 0));
    const top = new THREE.Group(); top.position.y = 2.4; g.add(top); const cols = ['#f2b632', '#e8833a', '#c0392b', '#8e44ad', '#2980b9', '#27ae60', '#f1c40f', '#d35400'];
    for (let i = 0; i < 8; i++) top.add(mesh(new THREE.CylinderGeometry(4, 4, .35, 10, 1, false, i * Math.PI / 4 + .03, Math.PI / 4 - .06), cols[i], 0, .18, 0));
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; const r = mesh(new THREE.BoxGeometry(2.6, .6, .8), '#6b4628', Math.cos(a) * 4.8, .25, Math.sin(a) * 4.8); r.rotation.y = -a; g.add(r); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + .4; g.add(mesh(new THREE.SphereGeometry(.5, 8, 6), '#c0392b', Math.cos(a) * 6.5, .3, Math.sin(a) * 6.5 + 2)); }
    colliders.push({ x: 0, z: -22, r: 5.4 });
    return (dt, T, done) => top.children.forEach((s, i) => { s.position.y = .18 + (done ? Math.max(0, Math.sin(T * 2 + i * .8)) * .6 : 0); });
  },
  karte(g) {
    g.add(mesh(new THREE.BoxGeometry(5.5, 3, 5.5), '#a39c8e', 0, 1.5, 0)); g.add(mesh(new THREE.BoxGeometry(4.2, 12, 4.2), '#d9cbb0', 0, 9, 0));
    g.add(mesh(new THREE.BoxGeometry(5.2, .5, 5.2), '#a39c8e', 0, 15.2, 0)); const rf = mesh(new THREE.ConeGeometry(3.7, 5, 4), '#2b6cb0', 0, 17.9, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
    g.add(mesh(new THREE.CylinderGeometry(.06, .06, 3, 5), '#4a5568', 0, 21.5, 0)); const flag = mesh(new THREE.BoxGeometry(1.6, 1, .05), '#f2b632', .8, 22.4, 0); g.add(flag);
    for (let i = 0; i < 4; i++) { const w = mesh(new THREE.BoxGeometry(.9, 1.4, .1), '#3a5068', Math.sin(i * Math.PI / 2) * 2.12, 11, Math.cos(i * Math.PI / 2) * 2.12); w.rotation.y = i * Math.PI / 2; g.add(w); }
    const gt = canvasTex(512, 512, (c, w) => { c.fillStyle = '#efe2c4'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(90,61,7,.35)'; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(40 + i * 44, 20); c.lineTo(40 + i * 44, 480); c.stroke(); c.beginPath(); c.moveTo(40, 480 - i * 44 - 20 + 20); c.lineTo(480, 480 - i * 44); c.stroke(); } c.strokeStyle = '#5a3d07'; c.lineWidth = 7; c.beginPath(); c.moveTo(40, 10); c.lineTo(40, 480); c.lineTo(500, 480); c.stroke(); c.fillStyle = '#5a3d07'; c.font = '700 26px Fredoka,sans-serif'; c.textAlign = 'center'; for (let i = 0; i <= 10; i += 2) { c.fillText(i, 40 + i * 44, 506); if (i) c.fillText(i, 20, 488 - i * 44); } c.fillStyle = '#c0392b'; c.beginPath(); c.arc(40 + 6 * 44, 480 - 4 * 44, 12, 0, 7); c.fill(); c.fillText('P(6|4)', 40 + 6 * 44 + 50, 480 - 4 * 44 - 18); });
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), texMat(gt)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, .06, 10); plaza.receiveShadow = true; g.add(plaza);
    colliders.push({ x: 0, z: -22, r: 3.8 });
    return (dt, T, done) => { flag.rotation.y = Math.sin(T * 3) * .3; rf.material = done ? mat('#f2b632', { emissive: '#5a3d07' }) : mat('#2b6cb0'); };
  },
  hafen(g) {
    g.add(mesh(new THREE.BoxGeometry(9, 4, 6), '#a0522d', 0, 2, 0)); const rf = mesh(roofGeo(10, 7, 2.6), '#6e3b24', 0, 4, 0); g.add(rf);
    g.add(mesh(new THREE.BoxGeometry(2.4, 2.8, .2), '#5b3520', 0, 1.4, 3.05)); const sg = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), texMat(signTex('Lagerhaus', '#fff3d6', '#5d3a1c', 512))); sg.position.set(0, 3.4, 3.06); g.add(sg);
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), i % 2 ? '#b7791f' : '#975a16', 5.5 + (i % 3) * 1.25, .6 + Math.floor(i / 3) * 1.2, 1.5));
    colliders.push({ x: 0, z: -22, r: 5.5 }, { x: 6.8, z: -20.5, r: 2 });
    const lx = 21, lz = -15, ly = REG.waterY; const lh = new THREE.Group(); lh.position.set(lx, ly, lz); W.world.add(lh);
    lh.add(mesh(new THREE.CylinderGeometry(3, 3.4, 1.6, 16), '#8f918a', 0, .8, 0));
    for (let i = 0; i < 5; i++) lh.add(mesh(new THREE.CylinderGeometry(1.5 - i * .12, 1.6 - i * .12, 2, 16), i % 2 ? '#c0392b' : '#fff8e8', 0, 2.6 + i * 2, 0));
    const lamp = mesh(new THREE.SphereGeometry(.8, 12, 10), '#fff3a0', 0, 12.6, 0, { emissive: '#5a4a10' }); lh.add(lamp); lh.add(mesh(new THREE.ConeGeometry(1.3, 1.4, 12), '#2d3748', 0, 13.9, 0));
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 12, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide })); beam.rotation.z = Math.PI / 2; beam.position.x = 6; const bg = new THREE.Group(); bg.position.y = 12.6; bg.add(beam); lh.add(bg);
    const pier = new THREE.Group(); pier.position.set(0, REG.waterY + .9, 3); W.world.add(pier);
    for (let i = 0; i < 14; i++) pier.add(mesh(new THREE.BoxGeometry(1, .15, 2.4), '#8b5e34', 14 + i, 0, 0)); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) pier.add(mesh(new THREE.CylinderGeometry(.12, .12, 2.4, 6), '#6b4423', 14 + i * 2, -.9, s * 1.1));
    const boats = [[25, 7, .3, '#c0392b'], [27, -3, -.4, '#2b6cb0'], [30, 12, 1, '#f2b632']].map(([x, z, r, c]) => { const b = new THREE.Group(); b.add(mesh(new THREE.BoxGeometry(3.6, .8, 1.5), c, 0, 0, 0)); b.add(mesh(new THREE.BoxGeometry(3.4, .2, 1.3), '#8b5e34', 0, .35, 0)); b.add(mesh(new THREE.CylinderGeometry(.06, .06, 3, 5), '#6b4423', 0, 1.8, 0)); const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2), mat('#fff8e8', { side: THREE.DoubleSide })); sail.position.set(.65, 2, 0); b.add(sail); b.position.set(x, REG.waterY + .25, z); b.rotation.y = r; W.world.add(b); return b; });
    return (dt, T, done) => { boats.forEach((b, i) => { b.position.y = REG.waterY + .25 + Math.sin(T * 1.5 + i) * .12; b.rotation.z = Math.sin(T + i) * .06; }); bg.visible = done; if (done) bg.rotation.y = T * .8; lamp.material = done ? mat('#fff3a0', { emissive: '#e6c200' }) : mat('#fff3a0', { emissive: '#5a4a10' }); };
  },
  strasse(g) {
    [[-15, 0, 0], [-9, 0, 0], [-3.2, 0, 0], [3.2, 0, 0], [9, 0, 0], [15, 0, 0]].forEach(([x, z], i) => stall(x, -22 + z + (i % 2) * 1.5, 0, ['#c0392b', '#2b6cb0', '#2f855a', '#d69e2e', '#805ad5', '#dd6b20'][i], '#fff8e8'));
    const sc = new THREE.Group(); sc.position.set(0, 0, 9); g.add(sc);
    sc.add(mesh(new THREE.CylinderGeometry(.9, 1.2, .5, 12), '#7d7f78', 0, .25, 0)); sc.add(mesh(new THREE.CylinderGeometry(.18, .22, 4, 8), '#b7791f', 0, 2.2, 0));
    const beam = new THREE.Group(); beam.position.y = 4.2; sc.add(beam); beam.add(mesh(new THREE.BoxGeometry(5.6, .22, .22), '#d69e2e', 0, 0, 0));
    const pans = [-1, 1].map(s => { const p = new THREE.Group(); p.position.x = s * 2.7; beam.add(p); for (const a of [0, 2.1, 4.2]) { const c = mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 4), '#4a5568', Math.cos(a) * .35, -.8, Math.sin(a) * .35); p.add(c); } p.add(mesh(new THREE.CylinderGeometry(.75, .5, .2, 14), '#d69e2e', 0, -1.6, 0)); p.add(mesh(new THREE.BoxGeometry(.5, .4, .5), s < 0 ? '#c0392b' : '#f2b632', 0, -1.3, 0)); return p; });
    colliders.push({ x: 0, z: -13, r: 1.4 });
    return (dt, T, done) => { beam.rotation.z = done ? 0 : Math.sin(T * .9) * .22; pans.forEach(p => { p.rotation.z = -beam.rotation.z; }); };
  },
  formen(g) {
    const arch = mesh(roofGeo(9, 1.8, 8), '#9aa0a6', 0, 0, 0); g.add(arch); const hole = mesh(roofGeo(4.5, 1.9, 4), '#4a5568', 0, 0, .05); g.add(hole);
    const shapes = [[new THREE.ConeGeometry(2.6, 4, 4), -9, 2, '#a0a4ab'], [new THREE.BoxGeometry(3, 3, 3), 9, 1.5, '#8f939a'], [new THREE.CylinderGeometry(1.4, 1.4, 4.5, 6), -12, 2.25, '#b1b5bb'], [new THREE.OctahedronGeometry(1.8, 0), 12, 2.6, '#9aa0a6'], [new THREE.DodecahedronGeometry(1.6, 0), 5, 1.4, '#8f939a']];
    shapes.forEach(([geo, x, y, c]) => { const m = mesh(geo, c, x, y, 3); m.rotation.y = Math.random() * 3; g.add(m); colliders.push({ x, z: -19, r: 2.4 }); });
    const crys = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const c = mesh(new THREE.OctahedronGeometry(.6, 0), '#b28dff', Math.cos(a) * 15, 1.2, Math.sin(a) * 6 + 6, { emissive: '#3c1e78' }); c.scale.y = 1.8; g.add(c); crys.push(c); }
    colliders.push({ x: -3.2, z: -22, r: 1.6 }, { x: 3.2, z: -22, r: 1.6 });
    return (dt, T, done) => crys.forEach((c, i) => { c.rotation.y = T * (done ? 2 : .4) + i; c.position.y = 1.2 + (done ? Math.sin(T * 2 + i) * .4 : 0); });
  },
  bau(g) {
    const crane = new THREE.Group(); crane.position.set(7, 0, -2); g.add(crane);
    crane.add(mesh(new THREE.BoxGeometry(2, .6, 2), '#4a5568', 0, .3, 0)); for (let i = 0; i < 7; i++) crane.add(mesh(new THREE.BoxGeometry(.7, 2, .7), '#f6ad55', 0, 1.6 + i * 2, 0));
    const jib = new THREE.Group(); jib.position.y = 15; crane.add(jib); jib.add(mesh(new THREE.BoxGeometry(14, .5, .5), '#f6ad55', 3, 0, 0)); jib.add(mesh(new THREE.BoxGeometry(2, 1.2, 1.2), '#4a5568', -3.5, -.3, 0));
    const hook = new THREE.Group(); hook.position.x = 8; jib.add(hook); const rope = mesh(new THREE.CylinderGeometry(.03, .03, 6, 4), '#2d3748', 0, -3, 0); hook.add(rope); hook.add(mesh(new THREE.BoxGeometry(1.4, 1, 1.4), '#c0392b', 0, -6.4, 0));
    const blocks = [['#c0392b', 3, 1, 2], ['#2b6cb0', 2, 2, 2], ['#2f855a', 2, 1, 3], ['#d69e2e', 1, 3, 1]]; let bx = -10;
    blocks.forEach(([c, w, h2, d]) => { g.add(mesh(new THREE.BoxGeometry(w, h2, d), c, bx, h2 / 2, 4)); bx += w + 1; });
    const fr = new THREE.Group(); fr.position.set(-5, 0, -3); g.add(fr); fr.add(mesh(new THREE.BoxGeometry(6, 2.4, 4.5), '#d9cbb0', 0, 1.2, 0));
    for (const sx of [-3, 3]) for (const sz of [-2.2, 2.2]) fr.add(mesh(new THREE.BoxGeometry(.15, 5.5, .15), '#8b5e34', sx, 2.75, sz)); for (const yy of [2.6, 4.5]) fr.add(mesh(new THREE.BoxGeometry(6.3, .12, 4.6), '#8b5e34', 0, yy, 0));
    colliders.push({ x: 7, z: -24, r: 1.6 }, { x: -5, z: -25, r: 3.6 }, { x: -7, z: -18, r: 2 }, { x: -3, z: -18, r: 1.6 });
    return (dt, T, done) => { jib.rotation.y = T * (done ? .5 : .12); hook.position.y = Math.sin(T * .8) * .8; };
  },
  markt(g) {
    const f = new THREE.Group(); f.position.z = 8; g.add(f);
    f.add(mesh(new THREE.CylinderGeometry(3.2, 3.4, .8, 24), '#a39c8e', 0, .4, 0)); const wat = mesh(new THREE.CylinderGeometry(2.9, 2.9, .1, 24), '#4aa6dc', 0, .75, 0, { emissive: '#0d3550' }); f.add(wat);
    f.add(mesh(new THREE.CylinderGeometry(.35, .5, 2.6, 10), '#a39c8e', 0, 1.6, 0)); f.add(mesh(new THREE.CylinderGeometry(1.2, .5, .45, 14), '#a39c8e', 0, 2.9, 0));
    const jet = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#9fdcff', transparent: true, opacity: .8, depthWrite: false })); jet.position.y = 3.6; jet.scale.set(2, 2.4, 1); f.add(jet);
    [[-12, -2, .4, '#c53030'], [12, -2, -.4, '#2f855a'], [-15, 6, 1.2, '#d69e2e'], [15, 6, -1.2, '#805ad5'], [-6, -4, 0, '#2b6cb0'], [6, -4, 0, '#dd6b20']].forEach(([x, z, r, c]) => stall(x, -22 + z, r, c, '#fff8e8'));
    const flags = []; for (const sx of [-4, 4]) { g.add(mesh(new THREE.CylinderGeometry(.08, .08, 6, 5), '#4a5568', sx, 3, 8)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshLambertMaterial({ map: signTex('%', '#f2b632', '#5d3a1c'), side: THREE.DoubleSide })); fl.position.set(sx + .9, 5.3, 8); g.add(fl); flags.push(fl); colliders.push({ x: sx, z: -14, r: .4 }); }
    colliders.push({ x: 0, z: -14, r: 3.5 });
    return (dt, T, done) => { jet.scale.y = 2.4 + Math.sin(T * 6) * .3 + (done ? 1.6 : 0); jet.position.y = 3.6 + (done ? .8 : 0); flags.forEach((fl, i) => { fl.rotation.y = Math.sin(T * 2 + i) * .3; }); };
  },
  raetsel(g) {
    g.add(mesh(new THREE.CylinderGeometry(3.2, 3.6, 10, 12), '#c9b79c', 0, 5, 0)); g.add(mesh(new THREE.ConeGeometry(4, 4, 12), '#553c9a', 0, 12, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const w = mesh(new THREE.BoxGeometry(.9, 1.4, .1), '#3a5068', Math.sin(a) * 3.25, 6.5, Math.cos(a) * 3.25); w.rotation.y = a; g.add(w); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), texMat(signTex('Bibliothek', '#fff3d6', '#553c9a', 512))); sg.position.set(0, 3, 3.62); g.add(sg); g.add(mesh(new THREE.BoxGeometry(1.6, 2.4, .2), '#5b3520', 0, 1.2, 3.55));
    const plates = []; [['+', -2.6, 3.3], ['−', 2.6, 3.3], ['·', -2.6, -10.5], [':', 2.6, -10.5]].forEach(([t, x, z]) => { const p = new THREE.Group(); p.position.set(x, H(x, z), z); p.add(mesh(new THREE.CylinderGeometry(.12, .12, 2.2, 6), '#6b4423', 0, 1.1, 0)); const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, .12), [mat('#8b5e34'), mat('#8b5e34'), mat('#8b5e34'), mat('#8b5e34'), texMat(signTex(t, '#fff3d6', '#553c9a', 128)), texMat(signTex(t, '#fff3d6', '#553c9a', 128))]); b.position.y = 2.6; p.add(b); W.world.add(p); plates.push(b); colliders.push({ x, z, r: .4 }); });
    colliders.push({ x: 0, z: -22, r: 3.8 });
    return (dt, T, done) => plates.forEach((b, i) => { b.rotation.y = done ? T * 2 + i : Math.sin(T + i) * .3; });
  },
  wuerfel(g) {
    const big = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), dieMats()); big.castShadow = !SPAR; big.position.y = 2.5; g.add(big);
    const small = []; [[-8, 3, 1.4], [8, 2, 1.8], [-11, -4, 1.2], [11, -5, 1.6], [4, 7, 1]].forEach(([x, z, s]) => { const d = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), dieMats()); d.position.set(x, s / 2, z); d.rotation.y = Math.random() * 3; d.castShadow = !SPAR; g.add(d); small.push(d); colliders.push({ x, z: -22 + z, r: s * .8 }); });
    const plan = [[3, 1, 2], [2, 0, 1], [1, 2, 1]]; const tw = new THREE.Group(); tw.position.set(-7, 0, 9); g.add(tw);
    plan.forEach((row, r) => row.forEach((n, c) => { for (let k = 0; k < n; k++) tw.add(mesh(new THREE.BoxGeometry(.95, .95, .95), ['#f2b632', '#5fc9ff', '#ff7aa8'][(r + c + k) % 3], c * 1, .5 + k, r * 1 - 1)); }));
    colliders.push({ x: -6, z: -13, r: 2.2 }, { x: 0, z: -22, r: 3.8 });
    const sh = new THREE.Group(); sh.position.set(8, 0, 9); g.add(sh); sh.add(mesh(new THREE.BoxGeometry(5, 3, 4), '#c9a26b', 0, 1.5, 0)); const rf = mesh(roofGeo(5.6, 4.6, 1.6), '#9c4221', 0, 3, 0); rf.rotation.y = Math.PI / 2; sh.add(rf); colliders.push({ x: 8, z: -13, r: 3 });
    return (dt, T, done) => { big.rotation.y = T * (done ? .9 : .15); big.position.y = 2.5 + (done ? Math.abs(Math.sin(T * 2)) * .8 : 0); };
  },
  jahrmarkt(g) {
    for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(.4, 9.5, .4), '#4a5568', 0, 4.6, s * 1.4); l.rotation.x = s * .12; g.add(l); }
    const wheel = new THREE.Group(); wheel.position.y = 9; g.add(wheel); wheel.add(mesh(new THREE.TorusGeometry(6.5, .18, 6, 40), '#e53e3e', 0, 0, 0)); wheel.add(mesh(new THREE.TorusGeometry(2, .15, 6, 20), '#f6e05e', 0, 0, 0));
    const gond = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; const sp = mesh(new THREE.BoxGeometry(6.5, .1, .1), '#cbd5e0', Math.cos(a) * 3.25, Math.sin(a) * 3.25, 0); sp.rotation.z = a; wheel.add(sp); const gd = new THREE.Group(); gd.position.set(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0); gd.add(mesh(new THREE.BoxGeometry(1.1, 1, 1.1), ['#f2b632', '#5fc9ff', '#ff7aa8', '#6ee08f', '#b28dff'][i % 5], 0, -.7, 0)); wheel.add(gd); gond.push(gd); }
    const car = new THREE.Group(); car.position.set(12, 0, 6); g.add(car); car.add(mesh(new THREE.CylinderGeometry(4, 4, .5, 24), '#c53030', 0, .25, 0)); car.add(mesh(new THREE.CylinderGeometry(.3, .3, 4, 8), '#f6e05e', 0, 2.3, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2, 24), texMat(stripeTex('#c53030', '#fff8e8', 6))); roof.position.y = 5; car.add(roof);
    const rot = new THREE.Group(); car.add(rot); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; rot.add(mesh(new THREE.CylinderGeometry(.05, .05, 3.8, 4), '#f6e05e', Math.cos(a) * 3, 2.3, Math.sin(a) * 3)); rot.add(mesh(new THREE.BoxGeometry(.4, .6, 1.2), ['#fff8e8', '#2b6cb0', '#f6ad55'][i % 3], Math.cos(a) * 3, 1.6, Math.sin(a) * 3).rotateY(-a)); }
    tent(-12, -16, '#805ad5', '#fff8e8'); tent(-17, -24, '#2f855a', '#f6e05e');
    colliders.push({ x: 0, z: -22, r: 2.4 }, { x: 12, z: -16, r: 4.3 });
    return (dt, T, done) => { wheel.rotation.z += dt * (done ? .5 : .12); gond.forEach(gd => { gd.rotation.z = -wheel.rotation.z; }); rot.rotation.y += dt * (done ? 1.4 : .4); roof.rotation.y = rot.rotation.y; };
  }
};
function buildRegion(ch) {
  clearWorld(); const R = REGIONS[ch];
  REG = { id: ch, R, H: regH(R), rad: 41, home: { x: 0, z: 0 }, lm: { x: 0, z: -22 }, bossPos: { x: 0, z: -10 }, waterY: R.water ? -1.4 : null,
    bridge: R.water === 'schlucht' ? { axis: 'z', c: 0, a0: -9, a1: 2, y: .45, w: 1.7 } : null };
  REG.blocked = (x, z) => (Math.hypot(x, z) > 41.5 && !(Math.abs(x) < 2.5 && z > 0 && z < 41)) || (REG.waterY != null && H(x, z) < REG.waterY + .25 && !onBridge(x, z));
  PATHS = [[[0, 37], [0, 0]], [[0, 0], [0, -15]], ...qOf(ch).map(q => [[0, 0], q.spot]), [[0, 26], [5, 22]]];
  const sky = new THREE.Color(R.sky); setSky(new THREE.Color(R.sky).lerp(new THREE.Color('#5aa9e6'), .55).getStyle(), R.sky, R.sky);
  const [gh, gs, gl] = R.grass;
  makeGround(220, SPAR ? 110 : 160, (c, x, y, z) => {
    const n = Math.sin(x * .7 + R.seed) * Math.cos(z * .6) * .5 + Math.sin(x * 2.1 + z * 1.3) * .5;
    c.setHSL(gh + n * .02, gs, gl + n * .035);
    const pd = pathDist(x, z); if (pd < 1.7) c.lerp(PATHC, smooth(1.7, .8, pd));
    if (REG.waterY != null && y < REG.waterY + 1.1) c.lerp(SANDC, smooth(REG.waterY + 1.1, REG.waterY + .4, y));
    if (y > 6) c.lerp(ROCKC, smooth(6, 14, y));
    if (y > 22) c.lerp(SNOWC, smooth(22, 28, y + n * 3));
  });
  if (REG.waterY != null) { W.water = new THREE.Mesh(new THREE.PlaneGeometry(220, 220, GQ.wasser ? 60 : 1, GQ.wasser ? 60 : 1).rotateX(-Math.PI / 2), GQ.wasser ? GP.wasser({ tief: '#1a6a98', flach: '#45a9da', himmel: '#cfe9f5', sonne: W.sonne, wellen: .6, alpha: .88 }) : new THREE.MeshLambertMaterial({ color: '#3d9bd6', transparent: true, opacity: .85, emissive: '#0d3550' })); W.water.position.y = REG.waterY; W.world.add(W.water); }
  if (REG.bridge) bridgeMesh(REG.bridge);
  // Wahrzeichen
  const lg = new THREE.Group(); lg.position.set(0, H(0, -22) - .1, -22); W.world.add(lg); W.lmAnim = LM[R.lm](lg);
  // Tor zurück ins Tal
  const hg = gate('#f2b632', 'Zurück ins Tal'); hg.g.position.set(0, H(0, 40), 40); W.world.add(hg.g);
  W.portals.push({ x: 0, z: 39, ch: '6.5', home: true, gate: hg, fogs: [] });
  // Bäume
  const trees = []; let tries = 0; const want = SPAR ? 130 : 260;
  while (trees.length < want && tries++ < 9000) {
    const x = (Math.random() - .5) * 200, z = (Math.random() - .5) * 200, r = Math.hypot(x, z);
    if (r < 24 && Math.random() < .85) continue; if (r < 17 || pathDist(x, z) < 4.5 || Math.hypot(x, z + 22) < 14 || Math.hypot(x, z - 38) < 7) continue;
    const y = H(x, z); if (y > 22 || (REG.waterY != null && y < REG.waterY + (R.tree === 'palme' ? .7 : 1.4))) continue;
    if (colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2)) continue;
    if (R.tree === 'palme' && REG.waterY != null && y > REG.waterY + 3.5 && Math.random() < .6) continue;
    trees.push([x, y, z, .7 + Math.random() * .8]);
  }
  trees.forEach(([x, , z, s]) => { if (Math.hypot(x, z) < 44) colliders.push({ x, z, r: .55 * s }); });
  const TC = { '6.1': ['#c46a2b', '#d9a22b'], '6.11': ['#3fae5a', '#6cc070'], '6.4': ['#4b8a3a', '#6aa84f'] }[ch] || (R.tree === 'palme' ? ['#3c9a4a', '#58b35e'] : R.tree === 'laub' ? ['#3f8a46', '#5aa152'] : ['#2f6b3d', '#3a7d47']);
  treesMeshes(trees, R.tree, TC);
  // Steine
  for (let i = 0; i < (SPAR ? 25 : (R.rocks || 45)); i++) { const a = Math.random() * 6.28, r = 18 + Math.random() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r; if (pathDist(x, z) < 2.5 || Math.hypot(x, z + 22) < 9 || Math.hypot(x, z - 38) < 5 || (REG.waterY != null && H(x, z) < REG.waterY + .6)) continue; const s = .4 + Math.random() * (R.rocks ? 1.6 : 1.1); const m = mesh(R.rocks && i % 3 === 0 ? new THREE.ConeGeometry(s, s * 2, 4) : new THREE.DodecahedronGeometry(s, 0), '#8f918a', x, H(x, z) + s * .3, z); m.rotation.set(Math.random() * .4, Math.random() * 3, 0); W.world.add(m); if (s > 1) colliders.push({ x, z, r: s * .8 }); }
  makeNPCs();
}
function buildRegionFor(ch) { if (ch === '6.5') buildValley(); else buildRegion(ch); }

/* =================== Figuren =================== */
const LOOKS = [['#2b6cb0', '#c8743a'], ['#2f855a', '#f2b632'], ['#9b2c2c', '#2b6cb0'], ['#6b46c1', '#f6ad55'], ['#d53f8c', '#2c7a7b'], ['#1a202c', '#e53e3e'], ['#dd6b20', '#2f855a'], ['#319795', '#9b2c2c']];
function figure(o) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs = [], arms = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * .17, .85, 0); p.add(mesh(new THREE.BoxGeometry(.26, .85, .3), o.pants || '#3b4a5a', 0, -.42, 0)); p.add(mesh(new THREE.BoxGeometry(.3, .16, .4), '#3a2616', 0, -.8, .05)); body.add(p); legs.push(p); }
  body.add(mesh(new THREE.BoxGeometry(.72, .85, .44), o.coat, 0, 1.28, 0));
  if (o.apron) body.add(mesh(new THREE.BoxGeometry(.6, .9, .05), o.apron, 0, 1.15, .24));
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * .48, 1.66, 0); p.add(mesh(new THREE.BoxGeometry(.2, .72, .22), o.coat, 0, -.34, 0)); p.add(mesh(new THREE.SphereGeometry(.12, 8, 6), o.skin || '#f2c9a0', 0, -.74, 0)); body.add(p); arms.push(p); }
  const head = new THREE.Group(); head.position.y = 2.0; body.add(head);
  head.add(mesh(new THREE.SphereGeometry(.31, 16, 12), o.skin || '#f2c9a0'));
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(.045, 6, 5), '#1a1a1a', s * .11, .04, .28));
  head.add(mesh(new THREE.SphereGeometry(.05, 6, 5), o.skin2 || '#e8a87c', 0, -.04, .31));
  if (o.hair) head.add(mesh(new THREE.SphereGeometry(.33, 12, 8, 0, Math.PI * 2, 0, 1.3), o.hair, 0, .03, -.03));
  if (o.beard) head.add(mesh(new THREE.BoxGeometry(.42, .26, .14), o.beard, 0, -.2, .22));
  if (o.glasses) for (const s of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(.08, .018, 5, 12), '#c8743a', s * .11, .04, .3));
  const hat = o.hat || 'hut';
  if (hat === 'hut') { head.add(mesh(new THREE.CylinderGeometry(.48, .48, .05, 18), o.hatC, 0, .24, 0)); head.add(mesh(new THREE.CylinderGeometry(.25, .3, .3, 14), o.hatC, 0, .4, 0)); head.add(mesh(new THREE.CylinderGeometry(.305, .305, .07, 14), '#f2b632', 0, .3, 0)); }
  if (hat === 'baecker') { head.add(mesh(new THREE.CylinderGeometry(.32, .28, .5, 14), '#ffffff', 0, .45, 0)); }
  if (hat === 'muetze') { head.add(mesh(new THREE.SphereGeometry(.33, 12, 8, 0, Math.PI * 2, 0, 1.6), o.hatC, 0, .06, 0)); head.add(mesh(new THREE.SphereGeometry(.1, 8, 6), '#ffffff', 0, .4, 0)); }
  if (hat === 'zylinder') { head.add(mesh(new THREE.CylinderGeometry(.42, .42, .04, 16), o.hatC, 0, .24, 0)); head.add(mesh(new THREE.CylinderGeometry(.24, .24, .55, 14), o.hatC, 0, .52, 0)); }
  if (o.pack) { body.add(mesh(new THREE.BoxGeometry(.52, .62, .28), o.pack, 0, 1.33, -.36)); body.add(mesh(new THREE.CylinderGeometry(.12, .12, .5, 8), '#3a7d47', 0, 1.74, -.36).rotateZ(Math.PI / 2)); }
  return { g, body, legs, arms, head, t: 0 };
}
function animFig(f, speed, dt) { f.t += dt * (speed > .1 ? 9 : 2); const a = speed > .1 ? Math.sin(f.t) * .7 * Math.min(1, speed / 6) : 0; f.legs[0].rotation.x = a; f.legs[1].rotation.x = -a; f.arms[0].rotation.x = -a * .8; f.arms[1].rotation.x = a * .8; f.body.position.y = speed > .1 ? Math.abs(Math.sin(f.t)) * .06 : Math.sin(f.t) * .015; }

let player = null; const P = { x: 0, z: 24, y: 0, rot: Math.PI, vx: 0, vz: 0 };
const NPC = {};
function makePlayer() {
  const L = LOOKS[store.look] || LOOKS[0];
  if (player) W.scene.remove(player.g);
  player = figure({ coat: L[0], hatC: L[1], pack: '#8b5e34', hair: '#5a3a22' }); W.scene.add(player.g);
}
const TIKKA = { coat: '#6b46c1', hatC: '#3a2a18', hat: 'zylinder', glasses: true, hair: '#d9d4cc', apron: '#c8743a' };
function makeNPCs() {
  let defs;
  if (REG.id === '6.5') defs = {
    tikka: { name: 'Meisterin Tikka', x: -4.6, z: 13.3, o: TIKKA },
    mahlstein: { name: 'Müller Mahlstein', x: MILL.x - 5.2, z: MILL.z + 1.5, o: { coat: '#e8e2d4', hatC: '#9a8b6e', beard: '#f0ece4', pants: '#7a5a3a' } },
    broesmeli: { name: 'Bäckerin Brösmeli', x: -19.2, z: 13.7, o: { coat: '#f6e7c8', hat: 'baecker', apron: '#ffffff', hair: '#8a3b12', pants: '#c0392b' } },
    schaetzli: { name: 'Brückenwart Schätzli', x: RIVER(10), z: 10.9, o: { coat: '#2c7a7b', hat: 'muetze', hatC: '#c0392b', beard: '#7a5a3a' } }
  };
  else { defs = { tikka: { name: 'Meisterin Tikka', x: 5, z: 22, o: TIKKA } }; for (const q of qOf(REG.id)) defs[q.npc] = { name: q.name, x: q.spot[0], z: q.spot[1], o: q.o }; }
  for (const id in defs) {
    const d = defs[id]; const f = figure(d.o); f.g.position.set(d.x, groundY(d.x, d.z), d.z); W.world.add(f.g);
    if (REG.id !== '6.5') { f.g.rotation.y = Math.atan2(-d.x, -d.z + 6); f.g.userData.r0 = f.g.rotation.y; }
    const lb = label(d.name, '#ffe39a', .85); lb.position.y = 3.15; f.g.add(lb);
    const mk = markerSprite('!', '#f2b632'); mk.position.y = 3.9; f.g.add(mk);
    NPC[id] = { id, name: d.name, x: d.x, z: d.z, f, mk, lb };
    colliders.push({ x: d.x, z: d.z, r: .7 });
  }
}
/* Nebelwesen */
const wisps = []; let wispTimer = 0;
const WCOL = ['#ff7aa8', '#ffd84d', '#6ee08f', '#5fc9ff', '#b28dff', '#ff9f43'];
function wispSpot() {
  const C = REG.home;
  for (let i = 0; i < 200; i++) {
    const a = Math.random() * 6.28, r = 10 + Math.random() * (REG.id === '6.5' ? 34 : 30), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (REG.blocked(x, z) || (REG.id === '6.5' && Math.abs(x - RIVER(z)) < 6) || colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2) || Math.hypot(x - P.x, z - P.z) < 12) continue;
    if (Object.values(NPC).some(n => Math.hypot(n.x - x, n.z - z) < 7)) continue; return { x, z };
  }
  return { x: C.x + 8, z: C.z };
}
function makeWisp(boss) {
  const g = new THREE.Group(); const sc = boss ? 2.3 : 1;
  const core = new THREE.Mesh(new THREE.SphereGeometry(.7, 18, 14), new THREE.MeshLambertMaterial({ color: '#b8c2ca', emissive: '#4c5660', transparent: true, opacity: .92 }));
  g.add(core);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), mat('#1d2430')); e.position.set(s * .24, .12, .6); g.add(e); const hl = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), mat('#ffffff', { emissive: '#ffffff' })); hl.position.set(s * .24 + .04, .17, .7); g.add(hl); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.12, .03, 5, 10, Math.PI), mat('#1d2430')); mouth.position.set(0, -.12, .64); mouth.rotation.z = boss ? 0 : Math.PI; g.add(mouth);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#cfd6db', transparent: true, opacity: .75, depthWrite: false })); halo.scale.set(3.4, 3.4, 1); g.add(halo);
  g.scale.setScalar(sc);
  const sp = boss ? REG.bossPos : wispSpot();
  const w = { g, core, halo, mouth, x: sp.x, z: sp.z, hx: sp.x, hz: sp.z, tx: sp.x, tz: sp.z, t: Math.random() * 6, boss: !!boss, free: 0, dir: Math.random() * 6 };
  g.position.set(w.x, groundY(w.x, w.z) + 1.4 * sc, w.z); W.world.add(g); return w;
}
function freeWisp(w) {
  w.free = .001; const c = new THREE.Color(Z.pick(WCOL)); w.core.material = w.core.material.clone(); w.core.material.color = c; w.core.material.emissive = c.clone().multiplyScalar(.6); w.halo.material = w.halo.material.clone(); w.halo.material.color = c; w.mouth.rotation.z = 0;
  store.wisps++; save(); hudStats();
}
let boss = null;

/* =================== Eingabe & Kamera =================== */
const keys = {}; let joy = { x: 0, y: 0, id: null }, camDrag = null;
let yaw = 0, pitch = .42, camDist = 10.5;
const ZMIN = 5, ZMAX = 45, pitchMax = () => 1.0 + .35 * clamp((camDist - 14) / 20, 0, 1);
let pinch = null; const camTouches = new Map();
function zoomBy(f) { camDist = clamp(camDist * f, ZMIN, ZMAX); pitch = clamp(pitch, .18, pitchMax()); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; keys[e.code] = true; if (UI === null && (e.key === '+' || e.code === 'NumpadAdd' || e.code === 'PageUp')) zoomBy(1 / 1.15); if (UI === null && (e.key === '-' || e.code === 'NumpadSubtract' || e.code === 'PageDown')) zoomBy(1.15); if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && UI === null) { e.preventDefault(); doAct(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function bindPointer() {
  const cv = W.ren.domElement;
  cv.addEventListener('mousedown', e => { camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mousemove', e => { if (!camDrag) return; yaw -= (e.clientX - camDrag.x) * .006; pitch = clamp(pitch + (e.clientY - camDrag.y) * .004, .18, pitchMax()); camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', () => { camDrag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  cv.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .5 && joy.id === null) { joy = { x: 0, y: 0, id: t.identifier, ox: t.clientX, oy: t.clientY }; for (const id of ['#joyb', '#joyk']) { const k = $(id); k.style.display = 'block'; k.style.left = t.clientX + 'px'; k.style.top = t.clientY + 'px'; } }
      else { camTouches.set(t.identifier, { x: t.clientX, y: t.clientY }); if (!camDrag) camDrag = { id: t.identifier, x: t.clientX, y: t.clientY }; }
    }
    if (camTouches.size >= 2) { const [a, b] = [...camTouches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: camDist }; camDrag = null; }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = -dy / m; $('#joyk').style.left = joy.ox + dx + 'px'; $('#joyk').style.top = joy.oy + dy + 'px'; }
      else if (camTouches.has(t.identifier)) { camTouches.set(t.identifier, { x: t.clientX, y: t.clientY }); if (!pinch && camDrag && t.identifier === camDrag.id) { yaw -= (t.clientX - camDrag.x) * .008; pitch = clamp(pitch + (t.clientY - camDrag.y) * .005, .18, pitchMax()); camDrag.x = t.clientX; camDrag.y = t.clientY; } }
    }
    if (pinch && camTouches.size >= 2) { const [a, b] = [...camTouches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 10) { camDist = clamp(pinch.z * pinch.d / d, ZMIN, ZMAX); pitch = clamp(pitch, .18, pitchMax()); } }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; $('#joyb').style.display = $('#joyk').style.display = 'none'; } if (camDrag && t.identifier === camDrag.id) camDrag = null; camTouches.delete(t.identifier); } if (camTouches.size < 2) pinch = null; };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  $('#zIn').onclick = () => zoomBy(1 / 1.3); $('#zOut').onclick = () => zoomBy(1.3);
  addEventListener('resize', () => { W.cam.aspect = innerWidth / innerHeight; W.cam.updateProjectionMatrix(); W.ren.setSize(innerWidth, innerHeight); });
}
function blocked(x, z) {
  if (REG.blocked(x, z)) return true;
  for (const c of colliders) if (Math.hypot(c.x - x, c.z - z) < c.r + .45) return true;
  return false;
}

/* =================== HUD =================== */
let toastT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
function hudStats() {
  $('#hName').textContent = store.name || 'Wanderer'; const s = stufe(store.xp), a = stufeXp(s), b = stufeXp(s + 1);
  $('#hLvl').textContent = 'Stufe ' + s + ' · ' + store.xp + ' EP'; $('#hXp').style.width = Math.round((store.xp - a) / (b - a) * 100) + '%';
  const rc = REG ? REG.id : '6.5'; $('#hItemI').textContent = REGIONS[rc].item[0]; $('#hGears').textContent = items(rc) + '/' + qOf(rc).length + (store.bossDone[rc] ? ' ✓' : ''); $('#hWisp').textContent = store.wisps;
}
let target = null;
/* Wohin führt der Weg? Liegt das Ziel in einem anderen Gebiet, zeigt die Marke auf das Tor. */
function portalTo(ch) { if (REG.id === ch) return null; if (REG.id === '6.5') return W.portals.find(p => p.ch === ch) || null; return W.portals.find(p => p.home) || null; }
function via(ch, obj) { return REG.id === ch ? obj : portalTo(ch); }
function gebiet(ch) { return CHAPTERS.find(c => c.id === ch).gebiet; }
function updateQuest() {
  const cu = curUnit(); let t1 = '', t2 = '', tg = null; const here = REG.id;
  const open = QUESTS.filter(q => isUnl(q.unit) && !store.q[q.id]);
  const curQ = open.find(q => q.unit === cu.id);
  const readyB = Object.keys(REGIONS).filter(ch => bossReady(ch));
  const tikka = NPC.tikka || portalTo('6.5');
  if (!store.intro) { t1 = 'Sprich mit <b>Meisterin Tikka</b>'; tg = tikka; }
  else if (store.news && store.news.length) { t1 = '<b>Neues Kapitel!</b> Meisterin Tikka hat Neuigkeiten'; tg = tikka; }
  else if (curQ || open.length) {
    const q = curQ || open.find(q => q.ch === here) || open[0];
    t1 = (q.unit === cu.id ? '<b>Neu ' + q.unit + ':</b> ' : '<b>' + q.unit + ':</b> ') + q.title + ' · ' + (q.name || ({ mahlstein: 'Müller Mahlstein', broesmeli: 'Bäckerin Brösmeli', schaetzli: 'Brückenwart Schätzli' })[q.npc]);
    if (q.ch !== here) t2 = 'Der Weg führt ' + (here === '6.5' ? 'durch das Tor zum ' + gebiet(q.ch) : 'zurück ins Tal und dann zum ' + gebiet(q.ch)) + '.';
    tg = via(q.ch, NPC[q.npc]);
  }
  else if (readyB.length) { const ch = readyB.includes(here) ? here : readyB.includes(chOf(cu.id)) ? chOf(cu.id) : readyB[0]; t1 = '<b>Meisterprüfung:</b> Fordere den ' + REGIONS[ch].boss + ' heraus'; if (ch !== here) t2 = 'Er wartet im Gebiet ' + gebiet(ch) + '.'; tg = via(ch, boss ? { x: boss.x, z: boss.z, isBoss: true } : NPC[REGIONS[ch].leader]); }
  else { const nxt = UNITS.find(u => !isUnl(u.id) && chOf(u.id) === chOf(cu.id)); t1 = 'Befreie Nebelwesen ✨'; t2 = nxt ? 'Teil ' + nxt.id + ' öffnet deine Lehrperson bald.' : (store.bossDone[chOf(cu.id)] ? 'Kapitel ' + chOf(cu.id) + ' geschafft! Neue Wege öffnen sich mit den nächsten Kapiteln.' : ''); tg = nearestWisp(); }
  const sup = supSkills(); if (store.intro && sup.length && !t2) t2 = 'Meisterin Tikka übt mit dir: ' + SK[sup[0]].name;
  $('#qT').innerHTML = t1; $('#qT2').textContent = t2; target = tg;
  for (const id in NPC) { const n = NPC[id]; let show = false, ch = '!';
    if (id === 'tikka') { show = !store.intro || (store.news && store.news.length) || sup.length > 0; ch = sup.length && store.intro && !(store.news && store.news.length) ? '?' : '!'; }
    else { const q = QUESTS.find(q => q.npc === id); show = q && isUnl(q.unit) && !store.q[q.id]; if (id === REGIONS[here].leader && bossReady(here)) show = true; }
    n.mk.visible = !!show; if (show && n.mk.userData.ch !== ch) { n.f.g.remove(n.mk); n.mk = markerSprite(ch, ch === '?' ? '#8fd3ff' : '#f2b632'); n.mk.position.y = 3.9; n.mk.userData.ch = ch; n.f.g.add(n.mk); }
  }
  hudStats();
}
function nearestWisp() { let b = null, d = 1e9; for (const w of wisps) { if (w.free) continue; const dd = Math.hypot(w.x - P.x, w.z - P.z); if (dd < d) { d = dd; b = w; } } return b; }

/* =================== Interaktion =================== */
let near = null, UI = null;
function findNear() {
  let best = null, bd = 3.3;
  for (const id in NPC) { const n = NPC[id], d = Math.hypot(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; best = { kind: 'npc', n, label: 'Sprechen mit ' + n.name.split(' ').pop() }; } }
  if (boss && !boss.free && !store.bossDone[REG.id]) { const d = Math.hypot(boss.x - P.x, boss.z - P.z); if (d < 6) best = { kind: 'boss', label: REGIONS[REG.id].boss + ' herausfordern' }; }
  for (const p of W.portals) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 4 && (!best || d < bd)) { bd = d; const o = p.home || chOpen(p.ch); best = { kind: 'portal', p, label: o ? (p.home ? 'Zurück ins Tal' : 'Reise: ' + gebiet(p.ch)) : 'Schild lesen' }; } }
  near = best; const a = $('#act'); if (best && UI === null) { a.textContent = best.label; a.classList.add('on'); } else a.classList.remove('on');
}
$('#act').onclick = () => doAct();
function doAct() {
  if (!near || UI !== null) return; sClick();
  if (near.kind === 'npc') talk(near.n.id);
  else if (near.kind === 'boss') bossIntro();
  else if (near.kind === 'portal') { const p = near.p, ch = CHAPTERS.find(c => c.id === p.ch);
    if (p.home) return travel('6.5');
    if (!chOpen(p.ch)) return say('Wegweiser', `<b>${ch.gebiet}</b> (Kapitel ${ch.id}: ${ch.name})<br>Dieser Weg liegt noch im Nebel. Er öffnet sich, wenn deine Lehrperson das Kapitel freischaltet.`, [['Okay']]);
    travel(p.ch); }
}
/* Reisen zwischen den Gebieten */
let traveling = false;
function travel(ch) {
  if (traveling) return; traveling = true; UI = 'travel'; $('#act').classList.remove('on');
  const f = $('#fade'); f.textContent = ch === '6.5' ? 'Rechenmühle' : gebiet(ch); f.classList.add('on');
  setTimeout(() => {
    const from = REG.id; buildRegionFor(ch); store.reg = ch;
    if (ch === '6.5') { const p = W.portals.find(q => q.ch === from); if (p) { P.x = p.out.x; P.z = p.out.z; } else { P.x = 0; P.z = 24; } yaw = Math.atan2(p ? p.x - P.x : 0, p ? p.z - P.z : 1); }
    else { P.x = 0; P.z = 25; yaw = 0; }
    P.rot = yaw + Math.PI; P.y = groundY(P.x, P.z); camPos.set(P.x + Math.sin(yaw) * 9, P.y + 5, P.z + Math.cos(yaw) * 9); camLook.set(P.x, P.y + 1.8, P.z);
    store.pos = [P.x, P.z]; save(); spawnWisps(); updateQuest();
    setTimeout(() => { f.classList.remove('on'); traveling = false; UI = null; cooldown = 2;
      if (ch !== '6.5' && !(store.seenReg || {})[ch]) { store.seenReg = Object.assign(store.seenReg || {}, { [ch]: 1 }); save(); say('Meisterin Tikka', REGIONS[ch].intro + ' Ich warte hier beim Eingang, falls du Hilfe brauchst.'); } }, 250);
  }, 380);
}
function spawnWisps() { for (let i = 0; i < 7; i++) wisps.push(makeWisp(false)); ensureBoss(); }

/* =================== Dialoge =================== */
function showScr(id, on) { document.getElementById(id).classList.toggle('on', on); }
function say(who, html, btns, cb) {
  UI = 'dlg'; $('#dlgWho').textContent = who; $('#dlgTxt').innerHTML = html; const b = $('#dlgBtns'); b.innerHTML = '';
  (btns || [['Weiter']]).forEach(([t, fn, cls], i) => { const x = el('button', { className: cls || (i ? 'sec' : '') }, esc(t)); x.onclick = () => { sClick(); showScr('dlg', false); UI = null; (fn || cb || (() => { }))(); }; b.appendChild(x); });
  showScr('dlg', true); $('#act').classList.remove('on'); setTimeout(() => { const f = b.querySelector('button'); if (f && !COARSE) f.focus(); }, 50);
}
function chain(who, parts, end) { const [first, ...rest] = parts; say(who, first, [[rest.length ? 'Weiter' : 'Los!', () => rest.length ? chain(who, rest, end) : end && end()]]); }
function talk(id) {
  if (id === 'tikka') return talkTikka();
  const q = QUESTS.find(q => q.npc === id); const n = NPC[id], ch = q.ch, RG = REGIONS[ch];
  if (id === RG.leader && bossReady(ch)) return say(n.name, ch === '6.5' ? 'Du hast alle drei Zahnräder! Ich setze sie gleich ein … Aber schau ins Mühlrad: Dort sitzt der grosse <b>Mühlengeist</b>. Er lässt das Rad erst los, wenn du seine Meisterprüfung bestehst. Acht Aufgaben aus allem, was du hier gelernt hast.'
    : `Du hast alle ${RG.item[2]} beisammen! ${RG.item[0]} Jetzt wartet nur noch der <b>${RG.boss}</b> bei ${RG.lmName}. Er will dich in einer Meisterprüfung testen: acht Aufgaben aus Kapitel ${ch}.`, [['Zum ' + RG.boss, () => { }], ['Später', null, 'sec']]);
  if (store.bossDone[ch] && store.q[q.id]) return say(n.name, Z.pick(ch === '6.5' ? ['Die Mühle dreht sich wieder, herrlich! Danke dir.', 'Seit die Rechenuhr ein Stück weitergetickt hat, ist das ganze Dorf fröhlich.', 'Komm bald wieder, die Nebelwesen freuen sich über jede Rechnung.'] : ['Seit der ' + RG.boss + ' fort ist, scheint hier wieder die Sonne. Danke!', 'Die Rechenuhr im Tal hat deinetwegen weitergetickt!', 'Komm bald wieder, die Nebelwesen freuen sich über jede Rechnung.']));
  if (!isUnl(q.unit)) return say(n.name, `Bei mir geht es um <b>${q.unit} ${esc(UNITS.find(u => u.id === q.unit).name)}</b>. Das habt ihr in der Schule noch nicht begonnen. Komm wieder, wenn deine Lehrperson es freischaltet!`);
  if (store.q[q.id]) return say(n.name, 'Danke nochmals für deine Hilfe! Die Nebelwesen draussen freuen sich auch über deine Rechnungen.');
  say(n.name, q.hello, [['Ich helfe dir', () => startDuel({ kind: 'quest', who: n.name, quest: q, list: q.skills(), sach: true })], ['Später', null, 'sec']]);
}
function talkTikka() {
  if (!store.intro) return chain('Meisterin Tikka', [
    `Grüezi, ${esc(store.name)}! Ich bin Meisterin Tikka, die Uhrmacherin von Zahlental. Seit der grosse Nebel kam, steht unsere <b>Rechenuhr</b> oben auf dem Hügel still.`,
    'Der Nebel hat die Zahlen durcheinandergebracht. Die <b>Nebelwesen</b> sind nicht böse, nur verwirrt. Löst du ihre Rechnungen, lichtet sich ihr Nebel und sie werden wieder fröhlich.',
    'Die <b>Rechenmühle</b> dreht sich kaum noch, weil drei Zahnräder fehlen. Hilf den Leuten im Dorf, dann findest du sie.',
    'Und keine Angst vor Fehlern: Wenn du nicht weiterweisst, komme ich und rechne Schritt für Schritt mit dir. Wo die goldene Spitze schwebt, geht es weiter!'
  ], () => { store.intro = true; save(); updateQuest(); });
  if (store.news && store.news.length) {
    const names = store.news.map(id => { const u = UNITS.find(x => x.id === id); return `<b>${u.id} ${u.name}</b>`; }).join(', ');
    const q = QUESTS.find(q => store.news.includes(q.unit) && !store.q[q.id]);
    store.news = []; save(); refreshPortals(); updateQuest();
    return say('Meisterin Tikka', `Hörst du das? Der Nebel hat sich ein Stück gelichtet! Neu offen: ${names}.` + (q ? ` Geh zu <b>${q.name || NPC[q.npc].name}</b>` + (q.ch !== REG.id ? ` im Gebiet <b>${gebiet(q.ch)}</b>. Folge der goldenen Spitze zum Tor.` : ', dort geht die Geschichte weiter.') : ''));
  }
  const sup = supSkills();
  if (sup.length) { const id = sup[0]; return say('Meisterin Tikka', `Ich habe gesehen, dass <b>${SK[id].name}</b> noch knifflig ist. Komm, wir schauen es zusammen an: zuerst erkläre ich es, dann rechnen wir gemeinsam, dann probierst du allein.`, [['Ja, zeig es mir', () => startLernweg(id)], ['Später', null, 'sec']]); }
  const rp = store.rep || {}; const oldOpen = repeatPool().some(id => SK[id].unit !== curUnit().id);
  if (oldOpen && Object.keys(store.sk).length >= 4 && rp.d !== today() && Math.random() < .7) return say('Meisterin Tikka', 'Weisst du noch, was du früher gelernt hast? Wer ab und zu wiederholt, vergisst nichts. Willst du eine <b>Wiederholungsrunde</b> mit 6 gemischten Aufgaben aus früheren Kapiteln machen?', [['Ja, los!', () => startRepeat()], ['Später', null, 'sec']]);
  say('Meisterin Tikka', Z.pick(['Du machst das prima! Jede gelöste Rechnung bringt etwas Licht zurück.', 'Im Logbuch siehst du, welche Lernziele du schon sicher kannst.', 'Wusstest du? Ein Überschlag zeigt dir sofort, ob der Punkt am richtigen Ort ist.']));
}
function bossIntro() {
  const RG = REGIONS[REG.id];
  say(RG.boss, `Huuuu … Ich bin der ${RG.boss}. Ich halte diesen Ort im Nebel, bis jemand mir zeigt, dass er wirklich rechnen kann. <b>Acht Aufgaben</b> aus Kapitel ${REG.id}, keine Hilfe. Löst du mindestens <b>sechs</b>, lasse ich los.`, [['Ich bin bereit', () => startDuel({ kind: 'boss', who: RG.boss, ch: REG.id, list: bossList(REG.id) })], ['Noch üben', null, 'sec']]);
}
function bossList(ch) {
  const core = availSkills().filter(id => !SK[id].ext && chOf(SK[id].unit) === ch); const l = Z.shuffle(core).slice(0, 8);
  while (l.length < 8) l.push(Z.pick(core.slice().sort((a, b) => S(a).m - S(b).m).slice(0, 3)));
  return Z.shuffle(l);
}

/* =================== Rätselduelle mit Hilfe-Stufen =================== */
let D = null;
function startDuel(o) {
  D = Object.assign({ idx: 0, res: [], sach: false }, o); D.n = D.list.length; UI = 'duel'; showScr('duel', true); $('#act').classList.remove('on'); nextTask();
}
function startLernweg(id) { startDuel({ kind: 'lernweg', who: 'Meisterin Tikka', list: [id, id, id] }); }
function nextTask() {
  if (D.idx >= D.n) return endDuel();
  const id = D.list[D.idx]; const L = D.kind === 'boss' ? Math.max(2, level(id)) : D.kind === 'lernweg' ? Math.max(1, level(id) - (D.idx === 0 ? 1 : 0)) : level(id);
  D.t = Z.task(id, L, D.sach); D.tries = 0; D.helped = false;
  D.stage = D.kind === 'boss' ? 'exam' : (D.kind === 'lernweg' && D.idx === 0) ? 'explain' : 'ask';
  render();
}
function dots() { $('#dDots').innerHTML = ''; for (let i = 0; i < D.n; i++) { const r = D.res[i]; $('#dDots').appendChild(el('i', { className: r === true ? 'ok' : r === false ? 'bad' : i === D.idx ? 'cur' : '' })); } }
function render() {
  const t = D.t, sk = SK[t.skill]; dots();
  $('#dWho').textContent = D.who + (D.kind === 'boss' ? ' · Meisterprüfung' : D.kind === 'quest' ? ' · ' + D.quest.title : D.kind === 'repeat' ? ' · 🔁 Wiederholung' : '');
  $('#dLz').textContent = sk.unit + ' · ' + sk.name;
  const st = $('#dStory'); if (t.story && D.stage !== 'guided') { st.style.display = ''; st.textContent = t.story; } else st.style.display = 'none';
  $('#dFb').textContent = ''; $('#dFb').className = 'fb'; $('#dHelp').innerHTML = ''; $('#dBtns').innerHTML = '';
  const pc = $('#dPic'); if (t.pic && D.stage !== 'explain') { pc.style.display = ''; pc.innerHTML = t.pic; } else { pc.style.display = 'none'; pc.innerHTML = ''; }
  if (D.stage === 'explain') return renderExplain();
  if (D.stage === 'guided') return renderGuided();
  setQ(t.q);
  if (D.stage === 'solo') $('#dHelp').innerHTML = '<div class="hint">Jetzt du allein, du schaffst das!</div>';
  if (D.stage === 'ask2') $('#dHelp').innerHTML = `<div class="hint">💡 ${esc(t.hint)}</div>`;
  answerArea(t.kind, t.opts, v => submit(v));
  if (D.kind !== 'boss' && D.stage === 'ask') { const hb = el('button', { className: 'sec' }, '💡 Tipp'); hb.onclick = () => { D.helped = true; D.stage = 'ask2'; render(); }; $('#dBtns').appendChild(hb); }
}
function setQ(q) { const e = $('#dQ'); e.textContent = q; e.classList.toggle('long', q.length > 34); }
function answerArea(kind, opts, cb) {
  const box = $('#dAns'); box.innerHTML = '';
  if (kind === 'choice') {
    const g = el('div', { className: 'choices' }); opts.forEach((o, i) => { const b = el('button', null, esc(o)); b.onclick = () => cb(i, b); g.appendChild(b); }); box.appendChild(g); return;
  }
  const row = el('div', { className: 'ansrow' }); const inp = el('input', { id: 'dIn', inputMode: kind === 'frac' ? 'text' : 'decimal', autocomplete: 'off', placeholder: kind === 'frac' ? 'z. B. 3/4' : '?' }); if (COARSE) inp.readOnly = true;
  const ok = el('button', null, 'OK'); ok.onclick = () => { if (inp.value.trim()) cb(inp.value); };
  inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); cb(inp.value); } };
  row.append(inp, ok); box.appendChild(row);
  if (COARSE) { const pad = el('div', { className: 'pad' }); ['7', '8', '9', '⌫', '4', '5', '6', kind === 'frac' ? '/' : '.', '1', '2', '3', '0'].forEach(k => { const b = el('button', null, k); b.onclick = () => { sClick(); inp.value = k === '⌫' ? inp.value.slice(0, -1) : (inp.value + k).slice(0, 14); }; pad.appendChild(b); }); box.appendChild(pad); }
  else setTimeout(() => inp.focus(), 30);
}
function fb(ok, txt) { const f = $('#dFb'); f.className = 'fb ' + (ok ? 'ok' : 'bad'); f.textContent = txt; }
function lockAnswers() { $('#dAns').querySelectorAll('button,input').forEach(b => b.disabled = true); }
function markChoice(i) { const bs = $('#dAns').querySelectorAll('.choices button'); bs.forEach((b, j) => { if (j === D.t.ok) b.classList.add('ok'); else if (j === i) b.classList.add('bad'); }); }
function nextBtn(txt, fn) { const b = el('button', null, txt || 'Weiter'); b.onclick = () => { sClick(); fn(); }; $('#dBtns').innerHTML = ''; $('#dBtns').appendChild(b); if (!COARSE) setTimeout(() => b.focus(), 30); }
const praise = () => Z.pick(['Richtig!', 'Genau!', 'Super!', 'Stimmt!', 'Perfekt!', 'Bravo!']);
function submit(v) {
  const t = D.t, ok = Z.check(t, v);
  if (t.kind === 'choice') markChoice(v);
  if (D.stage === 'exam') {
    lockAnswers(); D.res[D.idx] = ok; record(t.skill, ok ? 'exam' : 'examBad');
    if (ok) { sOk(); fb(true, praise()); } else { sBad(); fb(false, 'Nicht ganz. Lösung: ' + Z.ansText(t)); $('#dHelp').innerHTML = `<div class="hint">${esc(t.sol)}</div>`; }
    dots(); return nextBtn('Weiter', () => { D.idx++; nextTask(); });
  }
  if (ok) {
    sOk(); lockAnswers();
    const out = D.stage === 'solo' ? 'solo' : (D.tries === 0 && !D.helped) ? 'first' : 'second';
    record(t.skill, out); D.res[D.idx] = true; dots();
    fb(true, praise() + (out === 'first' ? ' +10 EP' : ' +6 EP'));
    $('#dHelp').innerHTML = `<div class="hint">${esc(t.sol)}</div>`;
    return nextBtn('Weiter', () => { D.idx++; nextTask(); });
  }
  sBad(); D.tries++;
  if (D.stage === 'solo') {
    record(t.skill, 'soloFail'); lockAnswers(); D.res[D.idx] = false; dots();
    fb(false, 'Noch nicht. Die Lösung: ' + Z.ansText(t));
    $('#dHelp').innerHTML = `<div class="tikka"><h4>Meisterin Tikka</h4>${esc(t.sol)}<br>Das üben wir bald nochmals zusammen. Fehler gehören zum Lernen!</div>`;
    return nextBtn('Weiter', () => { D.idx++; nextTask(); });
  }
  if (D.stage === 'ask') { record(t.skill, 'miss'); D.stage = 'ask2'; render(); fb(false, 'Noch nicht. Lies den Tipp und versuche es nochmals.'); return; }
  // Fehler nach dem Tipp: Meisterin Tikka erklärt, dann gemeinsam lösen
  if (D.helped && D.tries === 1) record(t.skill, 'miss');
  record(t.skill, 'support'); D.stage = 'explain'; render();
}
function renderExplain() {
  const t = D.t, sk = SK[t.skill], ex = Z.example(t.skill, t.L);
  setQ(D.kind === 'lernweg' ? sk.name : t.q); $('#dAns').innerHTML = '';
  $('#dHelp').innerHTML = `<div class="tikka"><h4>🕰️ Meisterin Tikka erklärt</h4>${D.kind === 'lernweg' ? '' : 'Kein Problem, wir schauen es zusammen an.'}<ul>${sk.merk.map(m => '<li>' + esc(m) + '</li>').join('')}</ul>
    <div class="ex"><b>Beispiel:</b> ${ex.pic ? '<div class="picw">' + ex.pic + '</div>' : ''}${esc(ex.q)}<br>${ex.steps.map((s, i) => (i + 1) + '. ' + esc(s)).join('<br>')}</div></div>`;
  nextBtn('Gemeinsam lösen', () => { D.stage = 'guided'; D.si = 0; D.stries = 0; render(); });
}
function renderGuided() {
  const t = D.t, steps = t.steps;
  if (D.si >= steps.length) {
    record(t.skill, 'guided');
    if (t.kind === 'choice') { setQ(t.q); $('#dHelp').innerHTML = stepList(); answerArea('choice', t.opts, (i) => { markChoice(i); lockAnswers(); if (i === t.ok) { sOk(); fb(true, 'Genau! Gemeinsam geschafft. +3 EP'); } else fb(false, 'Die richtige Wahl ist grün markiert.'); afterGuided(); }); return; }
    setQ(t.q.includes('?') ? t.q.replace('?', Z.ansText(t)) : t.q + ' → ' + Z.ansText(t)); $('#dAns').innerHTML = ''; fb(true, 'Gemeinsam geschafft! +3 EP'); $('#dHelp').innerHTML = stepList() + `<div class="hint">${esc(t.sol)}</div>`; return afterGuided();
  }
  const s = steps[D.si]; setQ(s.q.length > 60 ? 'Schritt ' + (D.si + 1) + ' von ' + steps.length : s.q);
  $('#dHelp').innerHTML = stepList();
  answerArea('num', null, v => {
    if (Z.checkStep(s, v)) { sOk(); D.si++; D.stries = 0; render(); return; }
    sBad(); D.stries++;
    if (D.stries >= 2) { fb(false, 'Hier ist es: ' + Z.fmtNum(s.a) + '. Schau es dir an, dann geht es weiter.'); lockAnswers(); nextBtn('Weiter', () => { D.si++; D.stries = 0; render(); }); }
    else fb(false, 'Fast! Rechne diesen Schritt nochmals genau.');
  });
}
function stepList() { const st = D.t.steps; return '<div class="steps">' + st.map((s, i) => `<div class="st ${i < D.si ? 'done' : i === D.si ? 'cur' : ''}">${i < D.si ? '✓ ' : (i + 1) + '. '}${esc(i <= D.si ? (i < D.si ? s.q.replace(/\?\s*$/, '') + ' ' + Z.fmtNum(s.a) : s.q) : '…')}</div>`).join('') + '</div>'; }
function afterGuided() {
  nextBtn('Jetzt allein probieren', () => { D.t = Z.task(D.t.skill, Math.max(1, D.t.L - (D.t.L > 1 ? 1 : 0)), D.sach); D.stage = 'solo'; D.tries = 0; render(); });
}
function endDuel() {
  const ok = D.res.filter(x => x).length, d = D; D = null; showScr('duel', false); UI = null;
  if (d.kind === 'wisp') { freeWisp(d.wisp); sWin(); toast('✨ Das Nebelwesen ist wieder fröhlich!'); }
  if (d.kind === 'quest') { const q = d.quest, RG = REGIONS[q.ch]; store.q[q.id] = 1; save(); sWin(); hudStats(); updateQuest(); const n = items(q.ch), all = qOf(q.ch).length;
    say(NPC[q.npc].name, q.done + `<br><br>${RG.item[0]} <b>${RG.item[1]} ${n} von ${all}</b>` + (n === all ? `<br>Alle ${RG.item[2]} gefunden! Jetzt wartet der <b>${RG.boss}</b>.` : ''), [['Danke!']], () => { ensureBoss(); updateQuest(); }); }
  if (d.kind === 'boss') { const ch = d.ch, RG = REGIONS[ch];
    if (ok >= 6) { store.bossDone[ch] = 1; save(); sWin(); setTimeout(sWin, 500); hudStats(); updateQuest(); if (boss) freeWisp(boss); const nb = bossCount();
      const last = nb >= Object.keys(REGIONS).length ? ' Alle Kapitel sind geschafft, die Rechenuhr läuft wieder ganz! Du bist eine echte Rechenmeisterin oder ein echter Rechenmeister. 🏆' : '';
      chain('Meisterin Tikka', ch === '6.5' ? [`Du hast ${ok} von 8 Aufgaben gelöst! Der Mühlengeist lässt los, und hörst du das? Die Mühle dreht sich wieder!`, `Und oben auf dem Hügel hat die <b>Rechenuhr</b> ein Stück weitergetickt (${nb} von 11). Kapitel 6.5 ist geschafft. 🎉` + last, 'Durch die Tore am Rand des Tals kommst du in die Gebiete der anderen Kapitel, sobald deine Lehrperson sie freischaltet. Bis dahin kannst du weiter Nebelwesen befreien.']
        : [`Du hast ${ok} von 8 Aufgaben gelöst! Der ${RG.boss} löst sich in buntes Licht auf. Das ${gebiet(ch)} ist frei! 🎉`, `Im Tal hat die <b>Rechenuhr</b> ein Stück weitergetickt: ${nb} von 11 Kapiteln.` + last]); }
    else { say(RG.boss, `Huuu … ${ok} von 8. Das reicht noch nicht. Übe mit Meisterin Tikka die Lernziele, die noch wackeln, dann komm wieder!`); updateQuest(); }
  }
  if (d.kind === 'repeat') { store.rep = { n: ((store.rep || {}).n || 0) + 1, d: today() }; if (ok >= 5) { addXp(15); sWin(); } save();
    const weak = [...new Set(d.list.filter((id, i) => d.res[i] === false || S(id).sup))];
    say('Meisterin Tikka', `Wiederholung geschafft: <b>${ok} von ${d.n}</b> richtig.` + (ok >= 5 ? ' Stark, Bonus +15 EP! Du hast nichts vergessen. 🎉' : '') + (weak.length ? `<br>Noch einmal anschauen lohnt sich: <b>${weak.map(id => esc(SK[id].name)).join('</b>, <b>')}</b>.` : ''),
      weak.length ? [['Mit Tikka üben', () => startLernweg(weak[0])], ['Noch eine Runde', () => startRepeat(), 'sec'], ['Fertig', null, 'sec']] : [['Noch eine Runde', () => startRepeat()], ['Fertig', null, 'sec']]); }
  if (d.kind === 'lernweg') { toast(ok >= 2 ? '🕰️ Gut geübt!' : 'Wir üben das bald nochmals.'); updateQuest(); }
  hudStats(); updateQuest(); cooldown = 2.5;
}
function ensureBoss() { if (!boss && REG && bossReady(REG.id)) { boss = makeWisp(true); if (REG.R) boss.halo.material = new THREE.SpriteMaterial({ map: glowTex, color: REG.R.bc, transparent: true, opacity: .8, depthWrite: false }); } }

/* =================== Logbuch =================== */
let bookTab = 'lz';
$('#bBook').onclick = () => openBook('lz');
$('#bBookX').onclick = () => { showScr('book', false); UI = null; };
$('#bTabs').onclick = e => { const t = e.target.dataset && e.target.dataset.t; if (t) openBook(t); };
function openBook(tab) {
  bookTab = tab; UI = 'book'; showScr('book', true); $('#act').classList.remove('on');
  $('#bTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); const B = $('#bBody'); B.innerHTML = '';
  if (tab === 'lz') {
    B.appendChild(el('p', { className: 'mut sm' }, 'Hier siehst du jedes Lernziel. Bei «Üben» rechnet Meisterin Tikka Schritt für Schritt mit dir.'));
    const rp = el('div', { className: 'lzrow', style: 'background:rgba(242,182,50,.14)' }); const rb = el('button', null, '🔁 Los');
    rp.innerHTML = `<div><b>Wiederholungsrunde</b><div class="sm mut">6 gemischte Aufgaben aus früheren Kapiteln. Was wackelt oder lange her ist, kommt öfter dran.${store.rep && store.rep.n ? ' Schon ' + store.rep.n + '-mal wiederholt.' : ''}</div></div>`;
    rb.onclick = () => { showScr('book', false); UI = null; startRepeat(); }; rp.appendChild(rb); B.appendChild(rp);
    CHAPTERS.forEach(ch => {
    if (!ch.ready) { B.appendChild(el('div', { className: 'unitH soon' }, `${ch.id} ${esc(ch.name)} · ${esc(ch.gebiet)} <span class="sm">öffnet sich später</span>`)); return; }
    B.appendChild(el('div', { className: 'unitH' }, `${ch.id} ${esc(ch.name)} · ${esc(ch.gebiet)}`));
    ch.units.forEach(u => {
      const on = isUnl(u.id); B.appendChild(el('div', { className: 'unitS' }, `${u.id} ${esc(u.name)}${on ? (u.id === curUnit().id ? ' · aktuell' : '') : ' · noch im Nebel'}`));
      Object.keys(SK).filter(id => SK[id].unit === u.id).forEach(id => {
        const st = STAT[status(id)]; const r = el('div', { className: 'lzrow' });
        r.innerHTML = `<div><b>${esc(SK[id].name)}</b>${SK[id].ext ? ' <span class="mut sm">(erweitert)</span>' : ''}<div class="sm mut">${esc(SK[id].lz)}</div><div class="sm merk" style="display:none;margin-top:4px">${SK[id].merk.map(esc).join('<br>')}</div></div>`;
        const right = el('div', { className: 'col', style: 'align-items:flex-end;gap:6px' }); right.appendChild(el('span', { className: 'badge ' + st[0] }, st[1]));
        if (on) { const bb = el('div', { className: 'row', style: 'gap:6px;justify-content:flex-end' }); const m = el('button', { className: 'sec', style: 'min-height:36px;padding:4px 10px;font-size:14px' }, 'Merkblatt'); m.onclick = () => { const x = r.querySelector('.merk'); x.style.display = x.style.display ? '' : 'none'; }; const u2 = el('button', { style: 'min-height:36px;padding:4px 10px;font-size:14px' }, 'Üben'); u2.onclick = () => { showScr('book', false); UI = null; startLernweg(id); }; bb.append(m, u2); right.appendChild(bb); }
        r.appendChild(right); if (!on) r.style.opacity = .5; B.appendChild(r);
      });
    });
    });
  }
  if (tab === 'save') {
    const c = makePoints();
    B.innerHTML = `<p>Zeig diesen QR-Code deiner Lehrperson oder kopiere den Code. So kommt dein Fortschritt in die Klassenübersicht.</p><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(c)}</div><div class="col" style="flex:1;min-width:220px"><div class="code" id="pCode">${esc(c)}</div><button class="sec" id="pCopy">Code kopieren</button><div class="fb" id="pFb"></div></div></div>`;
    $('#pCopy').onclick = () => copy(c, $('#pFb'));
  }
  if (tab === 'code') {
    const opened = UNITS.filter(u => isUnl(u.id)).map(u => u.id).join(', ');
    B.innerHTML = `<p>Offen: <b>${opened}</b> · aktuell: <b>${curUnit().id} ${esc(curUnit().name)}</b></p><input id="bUnl" placeholder="ZT-…" autocomplete="off"><div class="fb" id="bUfb"></div><div class="row"><button id="bUgo">Einlösen</button><button class="sec" id="bUscan">QR-Code scannen</button></div>`;
    $('#bUgo').onclick = () => redeem($('#bUnl').value, $('#bUfb'));
    $('#bUscan').onclick = () => openScan('Freischalt-Code scannen', t => { closeScan(); openBook('code'); $('#bUnl').value = codeFrom(t); redeem($('#bUnl').value, $('#bUfb')); return ''; }, null);
  }
  if (tab === 'set') {
    B.innerHTML = `<div class="col"><label class="chk">Grafik: <select id="sGq" style="font:inherit;padding:6px 10px;border-radius:10px;margin-left:8px">${[['auto', 'Automatisch (empfohlen)'], ['hoch', 'Hoch'], ['mittel', 'Mittel (für Tablet und Handy)'], ['einfach', 'Einfach (für ältere Geräte)']].map(([v, t]) => `<option value="${v}" ${gqPref() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><div class="sm mut">Im Moment: ${GQ.stufe}. Eine Änderung lädt das Spiel neu, dein Spielstand bleibt.</div><label class="chk"><input type="checkbox" id="sTon" ${store.ton ? 'checked' : ''}> Töne</label>
      <div class="sm mut">Farbe von Hut und Jacke (neue Farben mit jeder Stufe)</div><div class="row" id="sLooks"></div>
      <div class="gap"></div><button class="sec" id="sReset">Spielstand auf diesem Gerät löschen</button><div class="fb" id="sFb"></div></div>`;
    $('#sGq').onchange = e => { store.gq = e.target.value; store.spar = null; store.gqDown = 0; save(); location.reload(); };
    $('#sTon').onchange = e => { store.ton = e.target.checked; save(); };
    looksRow($('#sLooks'), stufe(store.xp), i => { store.look = i; save(); makePlayer(); openBook('set'); });
    let arm = false; $('#sReset').onclick = () => { if (!arm) { arm = true; $('#sFb').className = 'fb bad'; $('#sFb').textContent = 'Wirklich? Nochmals tippen, dann ist alles weg (Punkte-Code vorher sichern!).'; return; } localStorage.removeItem(KEY); location.reload(); };
  }
}
function looksRow(box, max, cb) { box.innerHTML = ''; LOOKS.forEach((L, i) => { const b = el('button', { className: 'sec', title: i < max ? 'Farbe ' + (i + 1) : 'ab Stufe ' + (i + 1), style: `min-height:44px;width:54px;padding:0;background:linear-gradient(135deg,${L[1]} 50%,${L[0]} 50%);${i === store.look ? 'outline:3px solid #fff' : ''}` }); if (i >= max) { b.disabled = true; b.textContent = '🔒'; } b.onclick = () => cb(i); box.appendChild(b); }); }
function codeFrom(t) { const m = String(t).match(/[?&#]k=([^&#\s]+)/) || String(t).match(/#(zt-[0-9a-z]+-[0-9a-z]+-[0-9a-z])/i); return m ? decodeURIComponent(m[1]) : t; }
function redeem(code, fbEl) {
  const u = readUnl(codeFrom(code)); if (!u) { fbEl.className = 'fb bad'; fbEl.textContent = 'Dieser Code stimmt nicht. Prüfe ihn nochmals.'; return false; }
  const neu = applyUnl(u); fbEl.className = 'fb ok'; fbEl.textContent = neu.length ? '✓ Neu offen: ' + neu.join(', ') : '✓ Code übernommen. Aktuell: ' + curUnit().id; refreshPortals(); if (inGame) updateQuest(); titleInfo(); return true;
}
function copy(t, fbEl) { const done = () => { fbEl.className = 'fb ok'; fbEl.textContent = '✓ Kopiert'; }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => { fbEl.textContent = 'Bitte von Hand markieren und kopieren.'; }); else fbEl.textContent = 'Bitte von Hand markieren und kopieren.'; }

/* Punkte-Code für die Klassenübersicht */
function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
function makePoints() {
  const s = {}; for (const id in store.sk) { const k = store.sk[id]; if (k.n) s[id] = [Math.round(k.m * 100), k.sup ? 1 : 0, k.ok, k.n, k.h || 0, k.t || 0, k.e || 0]; }
  const o = { n: store.name, x: store.xp, w: store.wisps, g: allItems(), b: bossCount(), bd: Object.keys(store.bossDone), s, d: Math.floor(Date.now() / 864e5) };
  const p = b64e(JSON.stringify(o)); return 'ZP1.' + p + '.' + chk(p);
}
function readPoints(t) {
  const out = []; String(t).split(/[\s,;]+/).forEach(x => { const m = x.match(/ZP1\.([A-Za-z0-9_-]+)\.([0-9a-z])/); if (!m || chk(m[1]) !== m[2]) return; try { const o = JSON.parse(b64d(m[1])); if (o && o.n) out.push(o); } catch (e) { } }); return out;
}

/* =================== Lehrer-Ansicht =================== */
let tTab = 'unl', tSel = null, tCh = chOf(UNITS[store.unl.cur].id);
$('#bTeacher').onclick = () => LehrerCode.pruefen(() => { showScr('title', false); showScr('sTeacher', true); openTeacher('unl'); });
$('#tBack').onclick = () => { showScr('sTeacher', false); showScr('title', true); titleInfo(); };
$('#tTabs').onclick = e => { const t = e.target.dataset && e.target.dataset.t; if (t) openTeacher(t); };
function openTeacher(tab) {
  tTab = tab; $('#tTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); const B = $('#tBody'); B.innerHTML = '';
  if (!tSel) tSel = { mask: store.unl.mask, cur: store.unl.cur };
  if (tab === 'unl') {
    B.innerHTML = `<p class="mut">Hake an, welche Teilkapitel offen sind, und wähle das <b>aktuelle</b> Teilkapitel. Das aktuelle hat in der Geschichte Vorrang. Den Link oder QR-Code gibst du den Kindern, sie öffnen ihn einmal.</p>
    <div class="row" style="align-items:flex-start;gap:18px"><div style="flex:1;min-width:280px" id="tUnits"></div>
    <div class="col" style="flex:1;min-width:260px;position:sticky;top:0"><div class="unitH">Freischalt-Code</div><div class="code" id="tCode"></div><div class="qr" id="tQr"></div><div class="code sm" id="tLink" style="font-size:13px"></div>
    <div class="row"><button id="tCopyL">Link kopieren</button><button class="sec" id="tCopyC">Code kopieren</button></div><button class="sec" id="tHere">Auf diesem Gerät übernehmen</button><div class="fb" id="tFb"></div></div></div>`;
    const U = $('#tUnits');
    const allRow = el('div', { className: 'row', style: 'gap:8px;margin-bottom:6px' }); const bA = el('button', { className: 'sec', style: 'min-height:36px;padding:4px 12px;font-size:14px' }, 'Alle anhaken'); const bN = el('button', { className: 'sec', style: 'min-height:36px;padding:4px 12px;font-size:14px' }, 'Keine');
    bA.onclick = () => { tSel.mask = UNITS.reduce((m, u) => m | (1 << u.i), 0); openTeacher('unl'); }; bN.onclick = () => { tSel.mask = 1 << tSel.cur; openTeacher('unl'); }; allRow.append(bA, bN); U.appendChild(allRow);
    CHAPTERS.forEach(ch => {
      const h = el('div', { className: 'unitH', style: 'display:flex;align-items:center;gap:8px' }, `<span style="flex:1">${ch.id} ${esc(ch.name)} · ${esc(ch.gebiet)}</span>`);
      const on = ch.units.every(u => tSel.mask & (1 << u.i)); const tb = el('button', { className: 'sec', style: 'min-height:30px;padding:2px 10px;font-size:13px' }, on ? 'keine' : 'alle');
      tb.onclick = () => { ch.units.forEach(u => { if (on && u.i !== tSel.cur) tSel.mask &= ~(1 << u.i); else if (!on) tSel.mask |= (1 << u.i); }); openTeacher('unl'); }; h.appendChild(tb); U.appendChild(h);
      ch.units.forEach(u => {
        const r = el('label', { className: 'chk' + (u.ready ? '' : ' off') });
        const cb = el('input', { type: 'checkbox', checked: !!(tSel.mask & (1 << u.i)), disabled: !u.ready }); const rd = el('input', { type: 'radio', name: 'tcur', checked: tSel.cur === u.i, disabled: !u.ready, title: 'aktuelles Teilkapitel' });
        cb.onchange = () => { if (cb.checked) tSel.mask |= (1 << u.i); else { tSel.mask &= ~(1 << u.i); if (tSel.cur === u.i) { const f = UNITS.find(x => tSel.mask & (1 << x.i)); tSel.cur = f ? f.i : u.i; } } openTeacher('unl'); };
        rd.onchange = () => { tSel.cur = u.i; tSel.mask |= (1 << u.i); openTeacher('unl'); };
        r.append(cb, el('span', { style: 'flex:1' }, `<b>${u.id}</b> ${esc(u.name)}`), rd, el('span', { className: 'sm mut' }, 'aktuell'));
        U.appendChild(r);
      });
    });
    if (!tSel.mask) { $('#tCode').textContent = 'Mindestens ein Teilkapitel anhaken.'; return; }
    const code = makeUnl(tSel.mask, tSel.cur), link = location.origin + location.pathname + '?k=' + code;
    $('#tCode').textContent = code; $('#tLink').textContent = link; $('#tQr').innerHTML = qrSvg(link);
    $('#tCopyL').onclick = () => copy(link, $('#tFb')); $('#tCopyC').onclick = () => copy(code, $('#tFb'));
    $('#tHere').onclick = () => { applyUnl(tSel); refreshPortals(); $('#tFb').className = 'fb ok'; $('#tFb').textContent = '✓ Auf diesem Gerät übernommen.'; };
  }
  if (tab === 'ana') {
    B.innerHTML = `<p class="mut">Hier siehst du, welche Lernziele der Klasse schwerfallen, ausgewertet aus allen eingelesenen Punkte-Codes. So findest du Themen für die Repetition und Kinder für eine Fördergruppe.</p>
    <div class="row" style="align-items:center;gap:8px"><span class="sm mut">Kapitel:</span><select id="tChA" style="min-height:36px;border-radius:10px;padding:4px 8px">${['alle'].concat(CHAPTERS.map(c => c.id)).map(c => `<option value="${c}" ${c === tCh ? 'selected' : ''}>${c === 'alle' ? 'Alle Kapitel' : 'Kapitel ' + c + ' ' + esc(CHAPTERS.find(x => x.id === c).name)}</option>`).join('')}</select><button class="sec" id="tAnaCopy">Zusammenfassung kopieren</button></div><div class="fb" id="tFb3"></div><div class="tscroll" id="tAna"></div>`;
    $('#tChA').onchange = e => { tCh = e.target.value; drawAnalyse(); };
    drawAnalyse();
  }
  if (tab === 'cls') {
    B.innerHTML = `<p class="mut">Die Kinder zeigen dir im Logbuch ihren <b>Punkte-Code</b>. Scanne ihn, füge Codes ein (mehrere gehen auf einmal) oder lies Screenshots ein (Knopf «Screenshot einfügen», Bild hierher ziehen oder mit Ctrl+V / Cmd+V einfügen). Alles bleibt nur auf diesem Gerät.</p>
    <textarea id="tIn" rows="3" placeholder="ZP1.…"></textarea><div class="row" style="margin-top:8px;align-items:center;gap:8px"><span class="sm mut">Spalten:</span><select id="tCh" style="min-height:36px;border-radius:10px;padding:4px 8px">${['alle'].concat(CHAPTERS.map(c => c.id)).map(c => `<option value="${c}" ${c === tCh ? 'selected' : ''}>${c === 'alle' ? 'Alle Kapitel' : 'Kapitel ' + c + ' ' + esc(CHAPTERS.find(x => x.id === c).name)}</option>`).join('')}</select></div><div class="row" style="margin-top:8px"><button id="tRead">Einlesen</button><button class="sec" id="tScan">Codes scannen</button><button class="sec" id="tBild">🖼️ Screenshot einfügen</button><button class="sec" id="tClear">Liste leeren</button></div><div class="fb" id="tFb2"></div><div class="tscroll" id="tTable"></div>`;
    $('#tRead').onclick = () => { const r = readPoints($('#tIn').value); r.forEach(o => { teach.codes[o.n.toLowerCase()] = o; }); saveT(); $('#tFb2').className = 'fb ' + (r.length ? 'ok' : 'bad'); $('#tFb2').textContent = r.length ? '✓ ' + r.length + ' Code(s) eingelesen' : 'Kein gültiger Punkte-Code gefunden.'; $('#tIn').value = ''; drawClass(); };
    $('#tScan').onclick = () => openScan('Punkte-Codes scannen', t => { const r = readPoints(t); if (!r.length) return /^ZT-/i.test(t) ? 'Das ist ein Freischalt-Code, kein Punkte-Code.' : 'Kein Punkte-Code erkannt.'; r.forEach(o => { teach.codes[o.n.toLowerCase()] = o; }); saveT(); return '✓ ' + r[0].n + ' eingelesen. Nächster Code …'; }, 'teacher');
    if (window.BildImport) BildImport.binden({
      knopf: $('#tBild'), bereich: B,
      melden: (t, gut) => { $('#tFb2').className = 'fb ' + (gut ? 'ok' : 'bad'); $('#tFb2').textContent = t; },
      einlesen: texte => { const namen = []; let falsch = 0; texte.forEach(t => { const r = readPoints(t); if (!r.length) falsch++; r.forEach(o => { teach.codes[o.n.toLowerCase()] = o; namen.push(o.n); }); }); saveT(); drawClass(); return { namen, falsch }; }
    });
    let arm = false; $('#tClear').onclick = () => { if (!arm) { arm = true; $('#tFb2').className = 'fb bad'; $('#tFb2').textContent = 'Nochmals tippen zum Leeren.'; return; } teach.codes = {}; saveT(); drawClass(); $('#tFb2').textContent = ''; };
    $('#tCh').onchange = e => { tCh = e.target.value; drawClass(); };
    drawClass();
  }
}
/* Fehleranalyse: Welche Lernziele fallen der Klasse schwer? (aus den eingelesenen Punkte-Codes) */
function analyse(ids) {
  const kids = Object.values(teach.codes);
  return ids.map(id => {
    const r = { id, k: 0, uns: 0, wird: 0, sich: 0, t: 0, e: 0, ok: 0, n: 0, h: 0, m: 0, namen: [] };
    kids.forEach(o => { const v = o.s && o.s[id]; if (!v) return; r.k++; r.m += v[0]; r.ok += v[2]; r.n += v[3]; r.h += v[4] || 0;
      if (v[5]) { r.t += v[5]; r.e += v[6] || 0; } else { r.t += v[3]; r.e += Math.max(0, v[3] - v[2]); }
      if (v[1] || v[0] < 45) { r.uns++; r.namen.push(o.n); } else if (v[0] < 75) r.wird++; else r.sich++; });
    r.fq = r.t ? r.e / r.t : 0; r.m = r.k ? r.m / r.k : 0; r.score = r.k ? .6 * r.uns / r.k + .4 * r.fq : -1; return r;
  });
}
function drawAnalyse() {
  const box = $('#tAna'), kids = Object.values(teach.codes);
  if (!kids.length) { box.innerHTML = '<p class="mut">Noch keine Punkte-Codes eingelesen. Lies sie zuerst unter «Klassenübersicht» ein, dann siehst du hier, welche Lernziele der Klasse schwerfallen.</p>'; return; }
  const ids = Object.keys(SK).filter(id => tCh === 'alle' || chOf(SK[id].unit) === tCh);
  const rows = analyse(ids), done = rows.filter(r => r.k).sort((a, b) => b.score - a.score), none = rows.filter(r => !r.k);
  const pc = x => Math.round(x * 100) + '%';
  let h = '';
  const top = done.filter(r => r.uns > 0 || r.fq >= .35).slice(0, 3);
  h += `<div class="ana-top"><div class="unitH">Am schwierigsten für die Klasse</div>` + (top.length ? top.map((r, i) => `<div class="ana-card"><b>${i + 1}. ${esc(SK[r.id].name)}</b> <span class="sm mut">${SK[r.id].unit}</span><div class="sm">${r.uns} von ${r.k} ${r.k === 1 ? 'Kind' : 'Kindern'} unsicher · ${pc(r.fq)} der Aufgaben nicht auf Anhieb richtig${r.h ? ' · ' + r.h + '× Erklärung von Tikka' : ''}</div><div class="sm mut">Merkblatt: ${esc(SK[r.id].merk[0])}</div></div>`).join('') : '<p class="mut sm">Keine auffälligen Lernziele. 🎉</p>') + '</div>';
  // Überblick je Kapitel
  const chs = CHAPTERS.filter(c => tCh === 'alle' || c.id === tCh).map(c => { const rr = done.filter(r => chOf(SK[r.id].unit) === c.id); const k = rr.reduce((a, r) => a + r.k, 0); return { c, k, uns: rr.reduce((a, r) => a + r.uns, 0), sich: rr.reduce((a, r) => a + r.sich, 0), fq: rr.reduce((a, r) => a + r.e, 0) / Math.max(1, rr.reduce((a, r) => a + r.t, 0)) }; }).filter(x => x.k);
  if (chs.length > 1) h += `<div class="unitH">Überblick je Kapitel</div><table class="t"><thead><tr><th>Kapitel</th><th>Einträge</th><th style="min-width:160px">sicher / wird / unsicher</th><th>nicht auf Anhieb richtig</th></tr></thead><tbody>${chs.map(x => `<tr><td>${x.c.id} ${esc(x.c.name)}</td><td>${x.k}</td><td>${bar(x.sich, x.k - x.sich - x.uns, x.uns)}</td><td>${pc(x.fq)}</td></tr>`).join('')}</tbody></table>`;
  h += `<div class="unitH">Alle geübten Lernziele, schwierigste zuerst</div><table class="t"><thead><tr><th>Lernziel</th><th>Kinder</th><th style="min-width:160px">sicher / wird / unsicher</th><th title="Anteil der Aufgaben, die nicht beim ersten Versuch ohne Hilfe stimmten">Fehlerquote</th><th title="Wie oft Meisterin Tikka erklären musste">Hilfen</th><th>Unsicher sind</th></tr></thead><tbody>`;
  h += done.map(r => `<tr><td><b>${esc(SK[r.id].name)}</b><div class="sm mut">${SK[r.id].unit}${SK[r.id].ext ? ' · erweitert' : ''}</div></td><td>${r.k}</td><td>${bar(r.sich, r.wird, r.uns)}</td><td><b style="color:${r.fq >= .5 ? '#ff8a7a' : r.fq >= .3 ? '#f2c94c' : '#7ee0a0'}">${pc(r.fq)}</b></td><td>${r.h}</td><td class="sm">${r.namen.map(esc).join(', ') || '–'}</td></tr>`).join('');
  h += '</tbody></table>';
  if (none.length) h += `<p class="sm mut">Noch von niemandem geübt: ${none.map(r => esc(SK[r.id].name)).join(', ')}.</p>`;
  h += '<p class="sm mut">Fehlerquote: Anteil der Aufgaben, die nicht beim ersten Versuch ohne Hilfe richtig waren. Codes aus älteren Spielständen werden geschätzt. Die Namen bleiben nur auf diesem Gerät.</p>';
  box.innerHTML = h;
  $('#tAnaCopy').onclick = () => copy(['Zahlental – schwierigste Lernziele (' + (tCh === 'alle' ? 'alle Kapitel' : 'Kapitel ' + tCh) + ', ' + kids.length + ' Kinder)'].concat(done.slice(0, 8).map((r, i) => `${i + 1}. ${SK[r.id].unit} ${SK[r.id].name}: ${r.uns}/${r.k} unsicher, Fehlerquote ${pc(r.fq)}` + (r.namen.length ? ' – ' + r.namen.join(', ') : ''))).join('\n'), $('#tFb3'));
}
function bar(a, b, c) { const t = Math.max(1, a + b + c), w = x => (x / t * 100).toFixed(1) + '%'; return `<div class="abar" title="sicher ${a} · wird sicherer ${b} · unsicher ${c}"><i style="width:${w(a)};background:#2f9e57"></i><i style="width:${w(b)};background:#d4a017"></i><i style="width:${w(c)};background:#c0392b"></i></div>`; }
function drawClass() {
  const list = Object.values(teach.codes).sort((a, b) => b.x - a.x); const ids = Object.keys(SK).filter(id => tCh === 'alle' || chOf(SK[id].unit) === tCh);
  if (!list.length) { $('#tTable').innerHTML = '<p class="mut">Noch keine Codes eingelesen.</p>'; return; }
  const col = v => !v ? '#2f5442' : v[1] ? '#c0392b' : v[0] >= 75 ? '#2f9e57' : v[0] >= 45 ? '#d4a017' : '#c0392b';
  const units = [...new Set(ids.map(id => SK[id].unit))];
  let h = `<table class="t"><thead><tr><th colspan="6"></th>${units.map(u => `<th colspan="${ids.filter(id => SK[id].unit === u).length}" style="text-align:center">${u}</th>`).join('')}<th></th></tr><tr><th>#</th><th>Name</th><th>Stufe</th><th>EP</th><th title="gefundene Schätze">Schätze</th><th title="geschaffte Kapitel">Kapitel</th>${ids.map(id => `<th title="${esc(SK[id].name)}">${esc(SK[id].short || SK[id].name)}</th>`).join('')}<th>Stand</th></tr></thead><tbody>`;
  list.forEach((o, i) => { h += `<tr><td>${i + 1}</td><td><b>${esc(o.n)}</b></td><td>${stufe(o.x)}</td><td>${o.x}</td><td>${o.g}</td><td title="${esc((o.bd || []).join(', '))}">${o.bd ? o.bd.length : (o.b ? 1 : 0)}</td>${ids.map(id => { const v = o.s && o.s[id]; return `<td title="${esc(SK[id].name)}: ${v ? v[0] + '%, ' + v[2] + '/' + v[3] + ' richtig' + (v[1] ? ', braucht Hilfe' : '') : 'noch nicht geübt'}"><span class="cell" style="background:${col(v)}"></span></td>`; }).join('')}<td class="sm mut">${new Date(o.d * 864e5).toLocaleDateString('de-CH')}</td></tr>`; });
  h += '</tbody></table><p class="sm mut">Grün: sicher · Gelb: wird sicherer · Rot: unsicher oder braucht Hilfe · Dunkel: noch nicht geübt. Fahre über ein Feld für Details.</p>';
  $('#tTable').innerHTML = h;
}

/* =================== QR =================== */
function qrSvg(t) { if (typeof qrcode !== 'function' || !t) return ''; try { const q = qrcode(0, t.length > 300 ? 'L' : 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { return ''; } }
let scan = null;
function loadJsQR() { return window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'jsqr.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
function decodeCanvas(cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); const r = window.jsQR(d.data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' }); return r && r.data; }
let scanBack = null;
function openScan(title, onText, back) {
  scanBack = back; scan = { onText, last: '', stream: null, timer: 0 };
  ['book', 'sTeacher', 'sCode'].forEach(s => showScr(s, false));
  $('#scTitle').textContent = title; $('#scFb').textContent = ''; $('#scInfo').textContent = 'Halte den QR-Code vor die Kamera oder nimm ein Foto davon auf.'; showScr('sScan', true);
  loadJsQR().then(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw 0;
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!scan) { st.getTracks().forEach(t => t.stop()); return; }
    scan.stream = st; const v = $('#scVid'); v.srcObject = st; v.style.display = 'block'; await v.play();
    const cv = document.createElement('canvas');
    scan.timer = setInterval(() => { if (!v.videoWidth) return; const k = Math.min(1, 720 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); const t = decodeCanvas(cv); if (t) scanGot(t); }, 300);
  }).catch(() => { $('#scVid').style.display = 'none'; $('#scInfo').textContent = 'Die Live-Kamera ist hier nicht verfügbar. Tippe auf «Foto aufnehmen» und fotografiere den QR-Code.'; });
}
function scanGot(t) { if (!scan || t === scan.last) return; scan.last = t; tone(880, .08); const m = scan.onText(t); if (m) $('#scFb').textContent = m; }
function closeScan() { if (!scan) return; clearInterval(scan.timer); if (scan.stream) scan.stream.getTracks().forEach(t => t.stop()); $('#scVid').srcObject = null; $('#scVid').style.display = 'none'; scan = null; showScr('sScan', false); }
$('#scPhoto').onclick = () => $('#scFile').click();
$('#scFile').onchange = async () => {
  const f = $('#scFile').files[0]; $('#scFile').value = ''; if (!f) return; $('#scFb').textContent = 'Ich suche den QR-Code …';
  try { await loadJsQR(); const img = await createImageBitmap(f); const cv = document.createElement('canvas'); let t = null; for (const mx of [1400, 900, 2000]) { const k = Math.min(1, mx / Math.max(img.width, img.height)); cv.width = img.width * k; cv.height = img.height * k; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); t = decodeCanvas(cv); if (t) break; } if (t) { if (scan) scan.last = ''; scanGot(t); } else $('#scFb').textContent = 'Kein QR-Code gefunden. Fotografiere ihn näher und gerade von vorn.'; } catch (e) { $('#scFb').textContent = 'Das Foto konnte nicht gelesen werden.'; }
};
$('#scBack').onclick = () => { const b = scanBack; closeScan(); if (b === 'teacher') { showScr('sTeacher', true); openTeacher('cls'); } else if (b === 'sCode') showScr('sCode', true); else if (inGame) openBook(bookTab); else showScr('title', true); };

/* =================== Titel & Start =================== */
let inGame = false, cooldown = 0;
function titleInfo() {
  const opened = UNITS.filter(u => isUnl(u.id)).map(u => u.id);
  $('#tInfo').innerHTML = `Offen: ${opened.join(', ')} · aktuell: <b>${curUnit().id} ${esc(curUnit().name)}</b>` + (store.name ? `<br>Spielstand von <b>${esc(store.name)}</b>: Stufe ${stufe(store.xp)}, ${allItems()} Schätze, ${bossCount()} von 11 Kapiteln geschafft` : '');
  $('#bPlay').textContent = store.name ? 'Weiterspielen' : 'Spielen';
}
$('#bPlay').onclick = () => { sClick(); if (!store.name) { showScr('title', false); showScr('sName', true); const pickLook = i => { store.look = i; looksRow($('#looks'), 3, pickLook); }; pickLook(store.look || 0); setTimeout(() => !COARSE && $('#iName').focus(), 50); } else startGame(); };
$('#bNameBack').onclick = () => { showScr('sName', false); showScr('title', true); };
$('#bNameGo').onclick = () => { const n = $('#iName').value.trim().replace(/\s+/g, ' ').slice(0, 20); if (!n) { $('#iName').focus(); return; } store.name = n; save(); showScr('sName', false); startGame(); };
$('#iName').onkeydown = e => { if (e.key === 'Enter') $('#bNameGo').click(); };
$('#bCode').onclick = () => { showScr('title', false); showScr('sCode', true); $('#uFb').textContent = ''; };
$('#bUnlBack').onclick = () => { showScr('sCode', false); showScr('title', true); titleInfo(); };
$('#bUnlGo').onclick = () => redeem($('#iUnl').value, $('#uFb'));
$('#bUnlScan').onclick = () => openScan('Freischalt-Code scannen', t => { closeScan(); showScr('sCode', true); $('#iUnl').value = codeFrom(t); redeem($('#iUnl').value, $('#uFb')); return ''; }, 'sCode');

function startGame() {
  showScr('title', false); $('#hud').classList.add('on'); inGame = true;
  makePlayer(); if (!REGIONS[store.reg] || !chOpen(store.reg)) { store.reg = '6.5'; store.pos = null; }
  if (store.reg !== REG.id) buildRegionFor(store.reg);
  if (store.pos && !blocked(store.pos[0], store.pos[1])) { P.x = store.pos[0]; P.z = store.pos[1]; } else if (store.reg !== '6.5') { P.x = 0; P.z = 25; }
  P.y = groundY(P.x, P.z); camPos.set(P.x, P.y + 6, P.z + 10);
  spawnWisps(); hudStats(); updateQuest();
  if (!store.intro) setTimeout(() => talkTikka(), 600);
  else if (store.news && store.news.length) setTimeout(() => toast('Neues Kapitel! Sprich mit Meisterin Tikka.'), 800);
}

/* =================== Hauptschleife =================== */
/* Ruckelt es bei «automatisch»: zuerst weniger Bildpunkte, dann kleinere Schatten (wird gespeichert) */
const gfxWatch = GP.waechter(() => {
  if (gqPref() !== 'auto') return false;
  if (W.ren.getPixelRatio() > 1) { W.ren.setPixelRatio(1); W.ren.setSize(innerWidth, innerHeight); store.gqDown = 1; save(); return true; }
  if (W.sun.castShadow && W.sun.shadow.mapSize.x > 1024) { W.sun.shadow.mapSize.set(1024, 1024); if (W.sun.shadow.map) { W.sun.shadow.map.dispose(); W.sun.shadow.map = null; } store.gqDown = 2; save(); return true; }
  return false;
});
const clock = new THREE.Clock(); let qTimer = 0, saveTimer = 0, fpsAcc = 0, fpsN = 0, fpsCheck = 0;
const camPos = new THREE.Vector3(0, 10, 34), camLook = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, clock.getDelta()), T = clock.elapsedTime;
  if (inGame) {
    let ix = 0, iy = 0;
    if (UI === null) {
      if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
      ix += joy.x; iy += joy.y; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    }
    const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > .92;
    const sp = (run ? 10 : 6.5);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mx = (fx * iy + rx * ix) * sp, mz = (fz * iy + rz * ix) * sp; const speed = Math.hypot(mx, mz);
    if (speed > .01) {
      const nx = P.x + mx * dt, nz = P.z + mz * dt;
      if (!blocked(nx, nz)) { P.x = nx; P.z = nz; } else if (!blocked(nx, P.z)) P.x = nx; else if (!blocked(P.x, nz)) P.z = nz;
      const tr = Math.atan2(mx, mz); let d = tr - P.rot; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; P.rot += d * Math.min(1, dt * 12);
      if (!camDrag && Math.abs(ix) > .2 && iy > -.2) yaw += -ix * dt * .9 * (iy > .2 ? .5 : .3);
    }
    P.y = lerp(P.y, groundY(P.x, P.z), Math.min(1, dt * 15));
    player.g.position.set(P.x, P.y, P.z); player.g.rotation.y = P.rot; animFig(player, speed, dt);
    // Kamera
    let cd = camDist;
    for (let k = 2; k <= 10; k++) { const f = k / 10, qx = P.x + Math.sin(yaw) * Math.cos(pitch) * camDist * f, qz = P.z + Math.cos(yaw) * Math.cos(pitch) * camDist * f, qy = P.y + 1.6 + Math.sin(pitch) * camDist * f;
      if (colliders.some(c => c.r > 2 && qy < H(c.x, c.z) + 9 && camDist * f < 22 && Math.hypot(c.x - qx, c.z - qz) < c.r + .6)) { cd = Math.max(3, camDist * (f - .1)); break; } }
    const want = new THREE.Vector3(P.x + Math.sin(yaw) * Math.cos(pitch) * cd, P.y + 1.6 + Math.sin(pitch) * cd, P.z + Math.cos(yaw) * Math.cos(pitch) * cd);
    const gy = H(want.x, want.z) + 1.2; if (want.y < gy) want.y = gy;
    camPos.lerp(want, Math.min(1, dt * 6)); camLook.lerp(new THREE.Vector3(P.x, P.y + 1.8, P.z), Math.min(1, dt * 10));
    W.cam.position.copy(camPos); W.cam.lookAt(camLook);
    W.sun.position.set(P.x - 30, 50, P.z + 25); W.sun.target.position.set(P.x, 0, P.z);
    // NPCs
    for (const id in NPC) { const n = NPC[id]; const d = Math.hypot(P.x - n.x, P.z - n.z); const want2 = d < 7 ? Math.atan2(P.x - n.x, P.z - n.z) : (n.f.g.userData.r0 || 0); let dr = want2 - n.f.g.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2; n.f.g.rotation.y += dr * Math.min(1, dt * 4); animFig(n.f, 0, dt); n.mk.position.y = 3.9 + Math.sin(T * 3) * .15; }
    // Nebelwesen
    cooldown = Math.max(0, cooldown - dt);
    for (let i = wisps.length - 1; i >= 0; i--) {
      const w = wisps[i]; w.t += dt;
      if (w.free) { w.free += dt; w.g.position.y += dt * 2.2; w.g.position.x = lerp(w.g.position.x, REG.lm.x, dt * .25); w.g.position.z = lerp(w.g.position.z, REG.lm.z, dt * .25); w.g.scale.setScalar(Math.max(.01, 1 - w.free / 5)); if (w.free > 5) { W.world.remove(w.g); wisps.splice(i, 1); wispTimer = 0; } continue; }
      const dp = Math.hypot(P.x - w.x, P.z - w.z);
      if (dp < 8 && UI === null) { w.tx = P.x; w.tz = P.z; } else if (Math.hypot(w.tx - w.x, w.tz - w.z) < 1 || Math.random() < dt * .1) { const a = Math.random() * 6.28, r = Math.random() * 7; w.tx = w.hx + Math.cos(a) * r; w.tz = w.hz + Math.sin(a) * r; }
      const vx = w.tx - w.x, vz = w.tz - w.z, vl = Math.hypot(vx, vz) || 1, ws = dp < 8 ? 2.2 : 1.3;
      const nx = w.x + vx / vl * ws * dt, nz = w.z + vz / vl * ws * dt; if (!blocked(nx, nz) || dp < 8) { w.x = nx; w.z = nz; }
      w.g.position.set(w.x, groundY(w.x, w.z) + 1.3 + Math.sin(w.t * 2) * .25, w.z); w.g.lookAt(P.x, w.g.position.y, P.z);
      if (dp < 1.9 && UI === null && cooldown <= 0) { UI = 'duel'; tone(330, .2, 'sine', .06); tone(440, .25, 'sine', .06, .12); startDuel({ kind: 'wisp', who: 'Nebelwesen', wisp: w, list: pickSkills(3, REG.id), sach: Math.random() < .5 }); }
    }
    if (wisps.filter(w => !w.free).length < 7) { wispTimer += dt; if (wispTimer > 25) { wispTimer = 0; wisps.push(makeWisp(false)); } }
    if (boss) { boss.t += dt; if (!boss.free) { boss.g.position.y = groundY(boss.x, boss.z) + 3.2 + Math.sin(boss.t * 1.4) * .4; boss.g.lookAt(P.x, boss.g.position.y, P.z); } else { boss.free += dt; boss.g.position.y += dt * 2; boss.g.scale.setScalar(Math.max(.01, 2.3 * (1 - boss.free / 5))); if (boss.free > 5) { W.world.remove(boss.g); boss = null; } } }
    // Mühle & Uhr
    if (W.mill) { const b5 = !!store.bossDone['6.5'], nb = bossCount(); W.mill.spin.rotation.z -= dt * (b5 ? 2.2 : .15 + items('6.5') * .35);
      W.tower.mh.rotation.z = -(Math.PI * 2 * (.75 + (b5 ? 1 : items('6.5') * .25) * .1) + (nb ? T * .05 * nb : 0)); W.tower.hh.rotation.z = -(Math.PI * 2 * (.3 + nb / 12)); }
    if (W.lmAnim) W.lmAnim(dt, T, !!store.bossDone[REG.id]);
    // Zielmarke
    if (target) { const tx = target.x, tz = target.z; W.mark.visible = true; const ty = (target.isBoss || target === boss ? groundY(tx, tz) + 7 : target.gate ? groundY(tx, tz) + 7.2 : groundY(tx, tz) + (target.mk ? 4.9 : 3.4)); W.mark.position.set(tx, ty + Math.sin(T * 3) * .25, tz); W.mark.rotation.y = T * 2;
      const dx = tx - P.x, dz = tz - P.z, f = dx * fx + dz * fz, r = dx * rx + dz * rz; $('#arrow').style.transform = `rotate(${Math.atan2(r, f) * 180 / Math.PI}deg)`; $('#arrow').style.display = Math.hypot(dx, dz) < 4 ? 'none' : 'block';
    } else { W.mark.visible = false; $('#arrow').style.display = 'none'; }
    qTimer += dt; if (qTimer > .3) { qTimer = 0; findNear(); }
    saveTimer += dt; if (saveTimer > 5) { saveTimer = 0; store.pos = [Math.round(P.x * 10) / 10, Math.round(P.z * 10) / 10]; save(); }
  } else {
    const a = T * .05; W.cam.position.set(Math.sin(a) * 40, 18, Math.cos(a) * 40 - 5); W.cam.lookAt(0, 3, -8);
    if (W.mill) W.mill.spin.rotation.z -= dt * .3;
  }
  for (const f of W.fog) { f.s.position.x = f.b.x + Math.sin(T * .2 + f.p) * 1.5; f.s.position.y = f.b.y + Math.sin(T * .3 + f.p) * .5; }
  for (const c of W.clouds) { c.position.x += dt * 1.2; if (c.position.x > 170) c.position.x = -170; }
  W.sky.userData.update(W.cam, T); if (W.water && W.water.material.userData.update) W.water.material.userData.update(T);
  W.ren.render(W.scene, W.cam);
  if (inGame) gfxWatch(dt);
  // automatischer Sparmodus (früher); ersetzt durch den Grafik-Wächter
  if (false) { fpsAcc += dt; fpsN++; fpsCheck += dt; if (fpsCheck > 4) { if (fpsN / fpsAcc < 24) { store.spar = true; save(); toast('Sparmodus ist an (Logbuch › Einstellungen)'); W.ren.setPixelRatio(1); W.ren.shadowMap.enabled = false; } fpsAcc = fpsN = fpsCheck = 0; store.spar = store.spar == null ? null : store.spar; } }
}

/* =================== Start =================== */
initRenderer(); buildValley(); bindPointer(); titleInfo();
camPos.set(0, 18, 35);
loop();
// Für Tests
window.__zt = { store, S, record, pickSkills, startDuel, P, NPC, get D() { return D; }, get camDist() { return camDist; }, makeUnl, readUnl, makePoints, readPoints, talk, updateQuest, applyUnl, wisps, openBook, openTeacher, startLernweg, travel, get REG() { return REG; }, get boss() { return boss; }, QUESTS, REGIONS, endDuelNow: () => endDuel() };
})();
