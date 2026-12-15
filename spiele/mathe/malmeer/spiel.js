/* Die Brücken von Malmeer – Einmaleins-Spiel für die 3. und 4. Klasse
   3D-Inselwelt (three.js), Brückenbau mit Einmaleins-Aufgaben, Hilfe am Punktfeld,
   Klassen-Code und Klassenübersicht für die Lehrperson. Kein Server, keine Namen im Netz. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const el = (t, a, h) => { const e = document.createElement(t); if (a) Object.assign(e, a); if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
const DOT = '·';

/* =================== Inseln und Wächter =================== */
const PLANKS = 12;
// Wächter: Tierart, Fellfarbe, Name. Reihe 1–10 = kleines, 11–20 = grosses Einmaleins.
const GUARD = [null,
  { t: 'igel', c: '#9a6b45', n: 'Ida Igel' }, { t: 'hase', c: '#e8dccb', n: 'Hoppel Hase' }, { t: 'baer', c: '#9b6a3c', n: 'Bruno Bär' },
  { t: 'fuchs', c: '#e8792f', n: 'Fina Fuchs' }, { t: 'frosch', c: '#5cbf4a', n: 'Fritz Frosch' }, { t: 'katze', c: '#8f8f9a', n: 'Kira Katze' },
  { t: 'maus', c: '#b9aea4', n: 'Mimi Maus' }, { t: 'eule', c: '#a77a4e', n: 'Uli Uhu' }, { t: 'pinguin', c: '#2b2f3a', n: 'Pina Pinguin' },
  { t: 'schwein', c: '#f4a7b9', n: 'Sämi Schwein' },
  { t: 'igel', c: '#6d5a8a', n: 'Ivo Igel' }, { t: 'hase', c: '#c49a6c', n: 'Hanna Hase' }, { t: 'baer', c: '#f2efe8', n: 'Bella Eisbär' },
  { t: 'fuchs', c: '#c9cfd6', n: 'Felix Polarfuchs' }, { t: 'frosch', c: '#4aa3ff', n: 'Frieda Frosch' }, { t: 'katze', c: '#f2a65a', n: 'Kasimir Kater' },
  { t: 'maus', c: '#7d6b5d', n: 'Max Maus' }, { t: 'eule', c: '#e9e4da', n: 'Ulla Schneeeule' }, { t: 'pinguin', c: '#1f4a6b', n: 'Paul Pinguin' },
  { t: 'schwein', c: '#d98c5f', n: 'Sina Schwein' }];
const ICON = { igel: '🦔', hase: '🐰', baer: '🐻', fuchs: '🦊', frosch: '🐸', katze: '🐱', maus: '🐭', eule: '🦉', pinguin: '🐧', schwein: '🐷' };
const ORDER = [2, 10, 5, 1, 4, 3, 6, 8, 9, 7, 11, 12, 15, 20, 14, 13, 16, 18, 19, 17];
const LOOKS = [
  { n: 'Matrose', shirt: '#2f6fd6', hat: '#ffffff', at: 0 }, { n: 'Koralle', shirt: '#ff7a59', hat: '#ffc93c', at: 3 },
  { n: 'Lagune', shirt: '#1fb5a8', hat: '#ff7a59', at: 6 }, { n: 'Sonne', shirt: '#ffc93c', hat: '#2f6fd6', at: 10 },
  { n: 'Seestern', shirt: '#b46be0', hat: '#ffc93c', at: 15 }, { n: 'Palme', shirt: '#3fa34d', hat: '#8a5a2b', at: 20 },
  { n: 'Kapitän', shirt: '#1d2f5c', hat: '#1d2f5c', at: 30, cap: true }, { n: 'Gold', shirt: '#e0a800', hat: '#fff1a8', at: 45, cap: true }];

/* =================== Speicher =================== */
const KEY = 'malmeer_v1', TKEY = 'malmeer_lehrer_v1';
const DEF = { mask: 0x3ff, fl: 'TL' };
let store = { name: '', look: 0, f: {}, br: {}, st: {}, rec: 0, intro: false, cls: null, ton: true, spar: null, seenBig: false };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') store = Object.assign(store, s); } catch (e) { }
let teach = { mask: DEF.mask, fl: DEF.fl, codes: {} };
try { const s = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (s && s.codes) teach = Object.assign(teach, s); } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
const saveT = () => { try { localStorage.setItem(TKEY, JSON.stringify(teach)); } catch (e) { } };
const cls = () => store.cls || DEF;
const active = n => !!(cls().mask & (1 << (n - 1)));
const flag = c => cls().fl.includes(c);

/* =================== Ton =================== */
let AC = null;
function tone(f, d, type, vol, delay) {
  if (!store.ton) return; try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .08, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .05);
  } catch (e) { }
}
const sOk = () => { tone(660, .12, 'triangle', .09); tone(990, .18, 'triangle', .08, .09); };
const sBad = () => tone(200, .22, 'sawtooth', .035);
const sWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .28, 'triangle', .08, i * .11));
const sClick = () => tone(880, .05, 'sine', .04);
const sPlank = () => { tone(180, .08, 'square', .05); tone(260, .1, 'triangle', .06, .05); };
const sPop = () => tone(1200, .09, 'sine', .07);

/* =================== Codes =================== */
function chk(s) { let h = 11; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2003; return (h % 36).toString(36); }
// Klassen-Code: EM-<Reihen-Maske base36>-<Optionen>-<Prüfzeichen>. Optionen: T Teilen, L Lücken, Z Zeit in der Meisterprüfung, R Teilen mit Rest (4. Klasse)
function makeCls(mask, fl) { const p = mask.toString(36) + '-' + (fl || '0'); return ('EM-' + p + '-' + chk(p.toUpperCase())).toUpperCase(); }
function readCls(code) {
  const m = String(code || '').trim().toUpperCase().replace(/\s+/g, '').match(/^EM-([0-9A-Z]+)-([TLZR0]+)-([0-9A-Z])$/);
  if (!m) return null; const p = m[1] + '-' + m[2]; if (chk(p) !== m[3].toLowerCase()) return null;
  const mask = parseInt(m[1], 36); if (!mask || mask >= (1 << 20)) return null;
  return { mask, fl: m[2] === '0' ? '' : m[2] };
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
// Punkte-Code des Kindes: EP1.<Daten>.<Prüfzeichen>, Daten = Name~Stand je Reihe (0–9)~Sterne je Reihe (0–7)~Blitz-Rekord~Wackelaufgaben
// Seit Dezember 2026 zusätzlich (ältere Lehrer-Ansichten lesen nur die ersten fünf Teile): ~Tempo-Bestzeiten (Reihe:Zehntelsekunden)~Teilen mit Rest (richtig/gerechnet)
function myCode() {
  let lv = '', st = '';
  for (let n = 1; n <= 20; n++) { lv += seenReihe(n) ? String(level(n)) : '-'; st += String(store.st[n] || 0); }
  const weak = Object.entries(store.f).filter(([, v]) => v[2] > 0 && v[0] < 3).sort((a, b) => (b[1][2] - b[1][0]) - (a[1][2] - a[1][0])).slice(0, 6).map(([k]) => { const [n, m] = k.split('_'); return m + 'x' + n; }).join(',');
  const tb = Object.entries(store.tb || {}).map(([k, v]) => k + ':' + v).join(','), dr = store.dr && store.dr[1] ? store.dr[0] + '/' + store.dr[1] : '';
  const parts = [store.name || '?', lv, st, store.rec || 0, weak]; if (tb || dr) parts.push(tb, dr);
  const d = parts.join('~'), p = b64e(d);
  return 'EP1.' + p + '.' + chk(p);
}
function readKid(code) {
  const m = String(code || '').trim().match(/^EP1\.([A-Za-z0-9_-]+)\.([0-9a-z])$/i); if (!m || chk(m[1]) !== m[2].toLowerCase()) return null;
  try {
    const [n, lv, st, rec, weak, tb, dr] = b64d(m[1]).split('~'); if (!n || !lv || lv.length !== 20) return null;
    const tbo = {}; for (const x of String(tb || '').split(',')) { const [k, v] = x.split(':'); if (k && +v > 0) tbo[k] = +v; }
    const drm = String(dr || '').match(/^(\d+)\/(\d+)$/);
    return { n, lv, st, rec: +rec || 0, weak: weak || '', tb: tbo, dr: drm ? [+drm[1], +drm[2]] : null, t: Date.now() };
  } catch (e) { return null; }
}

/* =================== Lernstand =================== */
// store.f["n_k"] = [Kiste 0–4, gesehen, falsch]; Aufgabe k · n gehört zur n-er-Reihe
const F = (n, k) => store.f[n + '_' + k];
const box = (n, k) => { const f = F(n, k); return f ? f[0] : -1; };
function record(n, k, ok, dt, helped) {
  const key = n + '_' + k, f = store.f[key] || (store.f[key] = [0, 0, 0]);
  f[1]++;
  if (!ok) { f[2]++; f[0] = 0; }
  else if (!helped) { const fast = dt < (n > 10 ? 14 : 7); f[0] = fast ? Math.min(4, f[0] + 1) : Math.max(1, f[0]); }
  save(); drawBoard();
}
const seenReihe = n => { for (let k = 1; k <= 10; k++) if (F(n, k)) return true; return false; };
function level(n) { let s = 0; for (let k = 1; k <= 10; k++) s += Math.max(0, box(n, k)); return Math.round(s / 40 * 9); }
const starsOf = n => { const s = store.st[n] || 0; return (s & 1 ? 1 : 0) + (s & 2 ? 1 : 0) + (s & 4 ? 1 : 0); };
function totalStars() { let t = 0; for (let n = 1; n <= 20; n++) t += starsOf(n); return t; }
const built = n => (store.br[n] || 0) >= PLANKS;
function addStar(n, bit, why) {
  if ((store.st[n] || 0) & bit) return false;
  store.st[n] = (store.st[n] || 0) | bit; save();
  const before = LOOKS.filter(l => l.at <= totalStars() - 1).length, after = LOOKS.filter(l => l.at <= totalStars()).length;
  sWin(); confetti(); hud();
  toast('⭐ ' + why + (after > before ? ' · Neue Kleidung im Menü!' : ''));
  if (W.isl[n]) { W.isl[n].dance = 2.5; updIsland(n); }
  return true;
}
// Begehbar: eigene Reihe aktiv und Brücke gebaut, oder Durchgang zu einer aktiven grossen Reihe
const open = n => (active(n) && built(n)) || (n <= 10 && !active(n) && active(n + 10));

/* =================== Aufgaben =================== */
function makeTask(n, k, type) {
  const c = n * k;
  if (type === 'teil') return { n, k, type, ans: k, parts: [c, ':', n, '=', '?'] };
  if (type === 'luecke') return { n, k, type, ans: k, parts: ['?', DOT, n, '=', c] };
  if (type === 'rest') { // Teilen mit Rest (4. Klasse): z. B. 38 : 7 = 5 Rest 3, nur im kleinen Einmaleins ab der 2er-Reihe
    if (n < 2 || n > 10) return makeTask(n, k, 'teil');
    const q = Math.min(k, 9), r = 1 + rnd(n - 1), d = n * q + r;
    return { n, k: q, type, ans: q, r, d, parts: [d, ':', n, '=', '?', 'Rest', '?r'] };
  }
  const swap = n <= 10 && k !== n && Math.random() < .3;
  return { n, k, type: 'mal', ans: c, parts: swap ? [n, DOT, k, '=', '?'] : [k, DOT, n, '=', '?'], swap };
}
// Teilen mit Rest: von der Lehrperson freigegeben (R) oder ohne Klassen-Code frei wählbar
const restOk = () => flag('R') || !store.cls;
function pickType(mix, n) {
  if (mix === false) return 'mal';
  const art = SES && SES.art;
  if (art === 'mal' || art === 'knack' || art === 'tempo') return 'mal';
  if (art === 'teil') return 'teil';
  if (art === 'rest') return n > 1 && n <= 10 ? 'rest' : 'teil';
  if (art === 'teilrest') return n > 1 && n <= 10 && Math.random() < .6 ? 'rest' : 'teil';
  const ts = ['mal', 'mal', 'mal']; if (flag('T')) ts.push('teil'); if (flag('L')) ts.push('luecke');
  if (flag('R') && SES && (SES.mode === 'ueben' || SES.mode === 'mix') && n > 1 && n <= 10) ts.push('rest');
  return pick(ts);
}
function pickK(n, avoid) {
  const W8 = [7, 4, 2.2, 1, .5]; let tot = 0; const ws = [];
  for (let k = 1; k <= 10; k++) { const b = box(n, k); let w = b < 0 ? 5 : W8[b]; if (avoid.includes(k)) w *= .05; if (k === 1 && b < 0 && Math.random() < .5) w *= .4; ws.push(w); tot += w; }
  let r = Math.random() * tot; for (let k = 1; k <= 10; k++) { r -= ws[k - 1]; if (r <= 0) return k; } return 10;
}

/* Hilfe: Kernaufgaben am Punktfeld */
function strat(n, k) {
  // liefert Text-Zeilen und Punktfeld-Aufteilung für k · n
  if (n > 10) { const m = n - 10; return { tip: `Rechne in zwei Teilen: ${k} ${DOT} 10 und ${k} ${DOT} ${m}.`, lines: [`<b>${k} ${DOT} 10 = ${k * 10}</b>`, `<em>${k} ${DOT} ${m} = ${k * m}</em>`, `${k * 10} + ${k * m} = <u>${k * n}</u>`], cols: [10, m], rows: [k] }; }
  const N = n, kk = k;
  const T = {
    1: { tip: `1 ${DOT} ${N}: Einmal ${N} ist einfach ${N}.`, lines: [`1 ${DOT} ${N} = <u>${N}</u>`], rows: [1] },
    2: { tip: `2 ${DOT} ${N} ist das Doppelte: ${N} + ${N}.`, lines: [`${N} + ${N} = <u>${2 * N}</u>`], rows: [1, 1] },
    3: { tip: `Rechne 2 ${DOT} ${N} und dann noch 1 ${DOT} ${N} dazu.`, lines: [`<b>2 ${DOT} ${N} = ${2 * N}</b>`, `<em>1 ${DOT} ${N} = ${N}</em>`, `${2 * N} + ${N} = <u>${3 * N}</u>`], rows: [2, 1] },
    4: { tip: `4 ${DOT} ${N} ist das Doppelte von 2 ${DOT} ${N}.`, lines: [`<b>2 ${DOT} ${N} = ${2 * N}</b>`, `<em>2 ${DOT} ${N} = ${2 * N}</em>`, `${2 * N} + ${2 * N} = <u>${4 * N}</u>`], rows: [2, 2] },
    5: { tip: `5 ${DOT} ${N} ist die Hälfte von 10 ${DOT} ${N} = ${10 * N}.`, lines: [`10 ${DOT} ${N} = ${10 * N}`, `Die Hälfte davon: ${10 * N} : 2 = <u>${5 * N}</u>`], rows: [5] },
    6: { tip: `Rechne 5 ${DOT} ${N} = ${5 * N} und dann noch 1 ${DOT} ${N} dazu.`, lines: [`<b>5 ${DOT} ${N} = ${5 * N}</b>`, `<em>1 ${DOT} ${N} = ${N}</em>`, `${5 * N} + ${N} = <u>${6 * N}</u>`], rows: [5, 1] },
    7: { tip: `Rechne 5 ${DOT} ${N} = ${5 * N} und dann noch 2 ${DOT} ${N} dazu.`, lines: [`<b>5 ${DOT} ${N} = ${5 * N}</b>`, `<em>2 ${DOT} ${N} = ${2 * N}</em>`, `${5 * N} + ${2 * N} = <u>${7 * N}</u>`], rows: [5, 2] },
    8: { tip: `Rechne 10 ${DOT} ${N} = ${10 * N} und nimm 2 ${DOT} ${N} weg.`, lines: [`<b>10 ${DOT} ${N} = ${10 * N}</b>`, `<em>2 ${DOT} ${N} = ${2 * N}</em> weg`, `${10 * N} − ${2 * N} = <u>${8 * N}</u>`], rows: [8], minus: 2 },
    9: { tip: `Rechne 10 ${DOT} ${N} = ${10 * N} und nimm 1 ${DOT} ${N} weg.`, lines: [`<b>10 ${DOT} ${N} = ${10 * N}</b>`, `<em>1 ${DOT} ${N} = ${N}</em> weg`, `${10 * N} − ${N} = <u>${9 * N}</u>`], rows: [9], minus: 1 },
    10: { tip: `10 ${DOT} ${N}: Hänge an ${N} eine Null an.`, lines: [`10 ${DOT} ${N} = <u>${10 * N}</u>`], rows: [10] }
  }[kk];
  T.cols = [N];
  if ([1, 2, 5, 10].includes(N) && ![1, 2, 5, 10].includes(kk)) T.swap = `Tauschaufgabe: ${kk} ${DOT} ${N} ist gleich viel wie ${N} ${DOT} ${kk}. Das ist leichter!`;
  return T;
}
function dotField(n, k, S) {
  // k Zeilen à n Punkte; Zeilen-Teile blau/orange, Spalten-Teile (grosses 1x1) blau/orange, minus = durchgestrichene Zusatzzeilen
  const rowsTot = k + (S.minus || 0), cols = n, gap = 4, r = n > 10 ? 6 : 8, d = r * 2 + gap, colGap = S.cols.length > 1 ? 10 : 0;
  const w = cols * d + colGap + 8, h = rowsTot * d + (S.rows.length > 1 ? 8 : 0) + 8;
  let out = `<svg class="dotf" viewBox="0 0 ${w} ${h}" width="${Math.min(w * 1.25, 520)}">`;
  let y = 4 + r;
  for (let i = 0; i < rowsTot; i++) {
    const minusRow = i >= k; let rowPart = 0, acc = 0; for (let p = 0; p < S.rows.length; p++) { acc += S.rows[p]; if (i < acc) { rowPart = p; break; } }
    if (S.rows.length > 1 && i === S.rows[0]) y += 8;
    let x = 4 + r;
    for (let j = 0; j < cols; j++) {
      if (S.cols.length > 1 && j === S.cols[0]) x += colGap;
      const part = S.cols.length > 1 ? (j < S.cols[0] ? 0 : 1) : rowPart;
      const fill = minusRow ? '#ffd2ad' : part ? '#ff9f43' : '#3b8fe8';
      out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
      x += d;
    }
    if (minusRow) out += `<line x1="2" y1="${y}" x2="${w - 2}" y2="${y}" stroke="#b9482c" stroke-width="3"/>`;
    y += d;
  }
  return out + '</svg>';
}
function helpHtml(t) {
  const { n, k } = t, S = strat(n, k), c = n * k;
  if (t.type === 'rest') {
    const rr = []; for (let j = 1; j <= 10; j++) rr.push(`<span class="${j * n <= t.d ? 'hl' : ''}">${j * n}</span>`);
    return `<div class="helpbox"><h4>So geht Teilen mit Rest</h4>${t.d} : ${n} heisst: <b>Wie oft passt ${n} ganz in ${t.d}?</b><br>Gehe in der ${n}er-Reihe so weit, wie es geht, ohne über ${t.d} zu kommen:<div class="reihe">${rr.join('')}</div><div class="eq"><b>${k} ${DOT} ${n} = ${c}</b> passt noch.</div><div class="eq"><em>${t.d} − ${c} = ${t.r}</em> bleibt übrig.</div><div class="eq">${t.d} : ${n} = <u>${k} Rest ${t.r}</u></div><div class="sm">Der Rest ist immer kleiner als ${n}. Tippe zuerst ${k}, dann OK, dann den Rest.</div></div>`;
  }
  if (t.type !== 'mal') {
    const rr = []; for (let j = 1; j <= 10; j++) rr.push(`<span class="${j * n <= c ? 'hl' : ''}">${j * n}</span>`);
    return `<div class="helpbox"><h4>So findest du es</h4>${t.type === 'teil' ? `${c} : ${n} heisst: <b>Wie oft passt ${n} in ${c}?</b>` : `Welche Zahl mal ${n} gibt ${c}?`}<br>Zähle in der ${n}er-Reihe bis ${c}:<div class="reihe">${rr.join('')}</div><div class="eq">${k} ${DOT} ${n} = ${c}, also ist die Lösung <u>${k}</u>.</div>Tippe jetzt die Lösung ein.</div>`;
  }
  return `<div class="helpbox"><h4>So geht's mit dem Punktfeld</h4>${t.swap ? `<div class="sm">${n} ${DOT} ${k} ist gleich viel wie ${k} ${DOT} ${n}.</div>` : ''}${dotField(n, k, S)}<div class="eqs">${S.lines.map(l => `<div class="eq">${l}</div>`).join('')}</div>${S.swap ? `<div class="sm">${S.swap}</div>` : ''}<div style="margin-top:4px">Tippe jetzt die Lösung ein.</div></div>`;
}
// Merkhilfen für einzelne harte Rechnungen
const MERK = { 56: 'Merktrick: 5, 6, 7, 8 – also 56 = 7 · 8.', 12: 'Merktrick: 1, 2, 3, 4 – also 12 = 3 · 4.', 49: '7 · 7 = 49: eine Quadratzahl. Merke: 7 · 7 = 49, eins weniger als 50.', 64: '8 · 8 = 64: Rechne 8 · 8 = 4 · 16 = 64.', 63: '9 · 7: Rechne 10 · 7 = 70 und nimm 7 weg: 63.', 54: '6 · 9: Rechne 6 · 10 = 60 und nimm 6 weg: 54.', 42: '6 · 7: Rechne 5 · 7 = 35 und noch einmal 7 dazu: 42.', 48: '6 · 8: Rechne 5 · 8 = 40 und noch einmal 8 dazu: 48.', 72: '8 · 9: Rechne 8 · 10 = 80 und nimm 8 weg: 72.' };
function tipText(t, v, v2) {
  const { n, k } = t, c = n * k;
  if (t.type === 'rest') {
    if (v === k && v2 >= n) return `Der Rest muss kleiner als ${n} sein. Prüfe nochmals.`;
    if (v === k) return `Das Ergebnis ${k} stimmt! Rechne den Rest: ${t.d} − ${k} ${DOT} ${n} = ?`;
    if (v * n > t.d) return `Zu gross: ${v} ${DOT} ${n} = ${v * n}. Das ist mehr als ${t.d}.`;
    return `Tipp: Welche Zahl der ${n}er-Reihe ist knapp unter ${t.d}? Dann rechne, was übrig bleibt.`;
  }
  if (t.type === 'mal' && MERK[c] && n <= 10 && k > 2 && n > 2) return (v === c + n || v === c - n ? 'Fast! ' : '') + MERK[c];
  if (t.type === 'mal') {
    if (v === c + n || v === c - n) return `Fast! Du bist eine Aufgabe daneben. ${strat(n, k).tip}`;
    return 'Tipp: ' + (t.swap && [1, 2, 5, 10].includes(n) ? `Tausche: ${k} ${DOT} ${n} ist gleich viel.` : strat(n, k).tip);
  }
  if (v === k + 1 || v === k - 1) return `Fast! Prüfe: ${v} ${DOT} ${n} = ${v * n}. Das ist nicht ${c}.`;
  return `Tipp: Welche Zahl mal ${n} gibt ${c}? Zähle in ${n}er-Schritten.`;
}

/* =================== 3D-Welt =================== */
const W = { scene: null, cam: null, ren: null, isl: {}, br: {}, water: null, t: 0 };
const GP = window.GRAFIK_PLUS;
// Grafik-Qualität: «auto» wählt nach Gerät; alte Einstellung «Einfache Grafik» (store.spar) wird übernommen
const gqPref = () => store.gq || (store.spar === true ? 'einfach' : 'auto');
const GQ = GP.einstellungen(GP.waehle(gqPref(), COARSE, store.spar));
if (gqPref() === 'auto' && store.gqDown) { if (store.gqDown >= 1) GQ.pr = 1; if (store.gqDown >= 2) GQ.schatten = Math.min(GQ.schatten, 512); }
const SPAR = GQ.stufe === 'einfach', SCHATTEN = GQ.schatten > 0;
const HUB_R = 9, R1 = 27, R2 = 47, ISL_R = 6, TOP = .55;
function iPos(n) { const i = (n - 1) % 10, R = n <= 10 ? R1 : R2, a = -Math.PI / 2 + i * Math.PI / 5; return { x: Math.cos(a) * R, z: Math.sin(a) * R, a }; }
function bSeg(n) {
  const to = iPos(n), from = n <= 10 ? { x: 0, z: 0 } : iPos(n - 10), fr = n <= 10 ? HUB_R : ISL_R;
  const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const A = { x: from.x + ux * (fr - .6), z: from.z + uz * (fr - .6) }, B = { x: to.x - ux * (ISL_R - .6), z: to.z - uz * (ISL_R - .6) };
  return { A, B, ux, uz, L: Math.hypot(B.x - A.x, B.z - A.z), yaw: Math.atan2(ux, uz) };
}
const ARCH = 1.1;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function label(text, o) {
  o = o || {};
  const t = canvasTex(512, 160, (g, w, h) => { g.font = `700 ${o.fs || 64}px Fredoka, Nunito, sans-serif`; const tw = g.measureText(text).width; const pw = Math.min(w - 8, tw + 60); g.fillStyle = o.bg || 'rgba(9,52,66,.86)'; rr(g, (w - pw) / 2, 24, pw, 112, 50); g.fill(); g.lineWidth = 6; g.strokeStyle = o.line || '#ffc93c'; g.stroke(); g.fillStyle = o.color || '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 84); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); const sc = o.scale || 1; s.scale.set(3.6 * sc, 1.125 * sc, 1); return s;
}
function numSprite(v, bg) {
  const t = canvasTex(128, 128, g => { g.fillStyle = bg || '#fff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#0b2a35'; g.font = `700 ${String(v).length > 2 ? 52 : 66}px Fredoka, Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 64, 68); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1.3, 1.3, 1); return s;
}
const MAT = {}; const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return MAT[k] || (MAT[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}))); };
function mesh(geo, color, x, y, z, o) { const m = new THREE.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color); m.position.set(x || 0, y || 0, z || 0); m.castShadow = SCHATTEN; m.receiveShadow = SCHATTEN; return m; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

function initWorld() {
  const ren = new THREE.WebGLRenderer({ antialias: GQ.aa, powerPreference: 'high-performance' });
  GP.renderer(ren, GQ, 1); ren.setSize(innerWidth, innerHeight);
  $('#game').appendChild(ren.domElement);
  const scene = new THREE.Scene();
  scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5ec8f2'); gr.addColorStop(.55, '#b6ecff'); gr.addColorStop(1, '#fff3d0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#c4ebfa', 80, 175);
  const SONNE = new THREE.Vector3(30, 50, 20).normalize();
  W.sky = GP.himmel({ oben: '#2f8fdc', horizont: '#c4ebfa', unten: '#c4ebfa', sonne: SONNE, radius: 300 }); scene.add(W.sky);
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 400);
  scene.add(new THREE.HemisphereLight('#d8f0ff', '#6f8f4f', .8));
  const sun = new THREE.DirectionalLight('#fff0d0', 1.45); sun.position.set(30, 50, 20); sun.castShadow = SCHATTEN;
  sun.shadow.mapSize.set(GQ.schatten || 512, GQ.schatten || 512); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 120 });
  scene.add(sun); scene.add(sun.target); W.sun = sun;
  Object.assign(W, { scene, cam, ren });
  // Meer
  const wg = new THREE.PlaneGeometry(420, 420, SPAR ? 1 : 70, SPAR ? 1 : 70); wg.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wg, GQ.wasser ? GP.wasser({ tief: '#0f7a96', flach: '#3cc9d9', himmel: '#c4ebfa', sonne: SONNE, alpha: .9 }) : new THREE.MeshPhongMaterial({ color: '#2fb3d1', shininess: 70, specular: '#bff3ff', transparent: true, opacity: .92 }));
  water.position.y = -.25; water.receiveShadow = false; scene.add(water); W.water = water; W.wbase = wg.attributes.position.array.slice();
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mat('#1a7f9a')); deep.position.y = -2.2; scene.add(deep);
  buildHub();
  for (let n = 1; n <= 20; n++) { buildIsland(n); buildBridge(n); }
  // Fernkulisse: kleine Felsen
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + Math.random() * .1, R = 62 + Math.random() * 30; const r = mesh(new THREE.DodecahedronGeometry(1 + Math.random() * 2.2, 0), '#8f9a8a', Math.cos(a) * R, -.4, Math.sin(a) * R); r.scale.y = .6; scene.add(r); }
  W.beacon = new THREE.Group();
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }));
  bm.position.y = 7; W.beacon.add(bm); scene.add(W.beacon);
}
/* Gras und Sand mit feiner Musterung statt einfarbig */
const FL = {};
const flTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * w, 2 + Math.random() * 3, 2 + Math.random() * 3); } for (let i = 0; i < 40; i++) { const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(Math.random() * w, Math.random() * w); g.fillStyle = r; g.fillRect(-30, -30, 60, 60); g.restore(); } });
flTex.wrapS = flTex.wrapT = THREE.RepeatWrapping;
function flaeche(c, rep) { const k = c + rep; if (FL[k]) return FL[k]; const t = flTex.clone(); t.needsUpdate = true; t.repeat.set(rep, rep); return (FL[k] = new THREE.MeshLambertMaterial({ color: c, map: t })); }
function sandIsland(x, z, r, grass) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(mesh(new THREE.CylinderGeometry(r + .6, r + 2.4, 3, 28), SPAR ? '#f1d29a' : flaeche('#f1d29a', 6), 0, -1.3, 0));
  g.add(mesh(new THREE.CylinderGeometry(r - .5, r + .2, .55, 28), SPAR ? (grass || '#7cc65a') : flaeche(grass || '#7cc65a', 3), 0, .28, 0));
  return g;
}
function palm(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, TOP, z); s = s || 1; g.scale.setScalar(s);
  let px = 0, py = 0; const lean = Math.random() * 2 * Math.PI, ln = .12;
  for (let i = 0; i < 5; i++) { const seg = mesh(new THREE.CylinderGeometry(.16 - i * .015, .2 - i * .015, .8, 7), '#9a6b3f', px, py + .4, 0); seg.rotation.z = -ln * i; g.add(seg); px += Math.sin(ln * i) * .8; py += Math.cos(ln * i) * .78; }
  const top = new THREE.Group(); top.position.set(px, py, 0); g.add(top);
  for (let i = 0; i < 7; i++) { const lf = mesh(new THREE.ConeGeometry(.35, 2.2, 4), i % 2 ? '#3fa34d' : '#2f8f3f'); lf.rotation.z = Math.PI / 2 - .5; lf.position.x = 1; const h = new THREE.Group(); h.rotation.y = i / 7 * Math.PI * 2; h.add(lf); top.add(h); }
  top.add(mesh(new THREE.SphereGeometry(.18, 6, 5), '#6b4a2b', .1, -.1, .1));
  g.rotation.y = lean; return g;
}
function flowers(g, r, n) { const cs = ['#ff7a59', '#ffc93c', '#ff8fc4', '#ffffff', '#b46be0']; for (let i = 0; i < n; i++) { const a = Math.random() * 7, d = 1.5 + Math.random() * (r - 2); const f = mesh(new THREE.SphereGeometry(.13, 6, 4), pick(cs), Math.cos(a) * d, TOP + .08, Math.sin(a) * d); f.castShadow = false; g.add(f); } }
const colliders = [];
function buildHub() {
  const g = sandIsland(0, 0, HUB_R, '#86cf62'); W.scene.add(g);
  // Leuchtturm
  const lt = new THREE.Group(); lt.position.set(-4.2, TOP, -3.2); g.add(lt);
  for (let i = 0; i < 5; i++) lt.add(mesh(new THREE.CylinderGeometry(1.05 - i * .1, 1.15 - i * .1, 1.2, 18), i % 2 ? '#ffffff' : '#e8553c', 0, .6 + i * 1.2, 0));
  lt.add(mesh(new THREE.CylinderGeometry(.75, .75, .9, 12), '#ffe680', 0, 6.45, 0, { emissive: '#ffcc33', emissiveIntensity: .6 }));
  lt.add(mesh(new THREE.ConeGeometry(1, .9, 12), '#e8553c', 0, 7.35, 0));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#fff2a0', transparent: true, depthWrite: false })); glow.scale.set(5, 5, 1); glow.position.y = 6.45; lt.add(glow);
  colliders.push({ x: -4.2, z: -3.2, r: 1.3 });
  const ll = label('⚡ Blitz-Turm', { scale: .9 }); ll.position.set(-4.2, 9, -3.2); W.scene.add(ll);
  W.light = { x: -4.2, z: -3.2 };
  // Tafel (zeigt den Lernstand)
  const tf = new THREE.Group(); tf.position.set(4.6, TOP, -2.6); tf.rotation.y = -.6; g.add(tf);
  for (const s of [-1, 1]) tf.add(mesh(new THREE.CylinderGeometry(.1, .1, 3.2, 6), '#8a5a2b', s * 1.7, 1.6, 0));
  W.boardCv = document.createElement('canvas'); W.boardCv.width = 512; W.boardCv.height = 384; W.boardTex = new THREE.CanvasTexture(W.boardCv);
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.7), new THREE.MeshBasicMaterial({ map: W.boardTex })); bd.position.set(0, 2.2, .06); tf.add(bd);
  tf.add(mesh(new THREE.BoxGeometry(3.8, 2.9, .1), '#6b4a2b', 0, 2.2, 0));
  colliders.push({ x: 4.6, z: -2.6, r: 1.6 });
  W.board = { x: 4.6, z: -2.6 };
  // Mira Möwe
  const m = gull(); m.g.position.set(1.8, TOP, -5.2); m.g.rotation.y = Math.PI * .1; g.add(m.g); W.mira = m; m.x = 1.8; m.z = -5.2;
  colliders.push({ x: 1.8, z: -5.2, r: .7 });
  const ml = label('Mira Möwe', { scale: .6, fs: 56 }); ml.position.set(1.8, 2.7, -5.2); W.scene.add(ml);
  for (const [x, z, s] of [[7, 0, 1], [2.2, 6.7, 1.1], [-5.7, 4.1, .9], [-7, 0, .8]]) { g.add(palm(x, z, s)); colliders.push({ x, z, r: .5 }); }
  flowers(g, HUB_R, 30);
  // Steg und Boot als Deko
  const boat = new THREE.Group(); boat.position.set(4, -.1, 10.6); boat.rotation.y = .4;
  boat.add(mesh(new THREE.BoxGeometry(1.4, .5, 3), '#c96a3b', 0, .1, 0)); boat.add(mesh(new THREE.CylinderGeometry(.06, .06, 2.6), '#8a5a2b', 0, 1.4, 0));
  const sail = mesh(new THREE.ConeGeometry(.9, 2, 3), '#fffaf0', .25, 1.6, 0); sail.scale.z = .1; boat.add(sail); W.scene.add(boat); W.boat = boat;
}
function gull() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(mesh(new THREE.SphereGeometry(.45, 14, 10), '#ffffff', 0, .85, 0).scale3(1, 1.15, 1.2));
  body.add(mesh(new THREE.SphereGeometry(.3, 12, 9), '#ffffff', 0, 1.55, .15));
  body.add(mesh(new THREE.ConeGeometry(.1, .4, 8), '#ffb020', 0, 1.5, .55).rotX(Math.PI / 2));
  for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(.05, 6, 5), '#111', s * .13, 1.62, .4)); const w = mesh(new THREE.SphereGeometry(.3, 8, 6), '#9aa7b4', s * .42, .9, -.05); w.scale.set(.35, .8, 1.1); body.add(w); body.add(mesh(new THREE.CylinderGeometry(.04, .04, .45), '#ffb020', s * .15, .22, 0)); }
  body.add(mesh(new THREE.CylinderGeometry(.33, .33, .06, 14), '#1d2f5c', 0, 1.8, .12)); body.add(mesh(new THREE.CylinderGeometry(.22, .25, .16, 12), '#1d2f5c', 0, 1.9, .12));
  return { g, body, t: 0 };
}
THREE.Object3D.prototype.scale3 = function (x, y, z) { this.scale.set(x, y, z); return this; };
THREE.Object3D.prototype.rotX = function (a) { this.rotation.x = a; return this; };

function critter(G) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const c = G.c, light = '#fff3e0', dark = '#2a1f1a', t = G.t;
  const bodyC = t === 'pinguin' ? '#2b2f3a' : c;
  body.add(mesh(new THREE.SphereGeometry(.6, 16, 12), bodyC, 0, .72, 0).scale3(1, 1.08, .95));
  body.add(mesh(new THREE.SphereGeometry(.42, 12, 10), t === 'frosch' ? '#d9f2b0' : light, 0, .66, .3).scale3(1, 1.1, .6));
  const head = new THREE.Group(); head.position.set(0, 1.45, .05); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(.45, 16, 12), bodyC).scale3(1, t === 'frosch' ? .8 : 1, 1));
  const eyeY = t === 'frosch' ? .32 : .1, eyeZ = t === 'frosch' ? .15 : .38;
  for (const s of [-1, 1]) {
    if (t === 'frosch') head.add(mesh(new THREE.SphereGeometry(.16, 10, 8), '#ffffff', s * .2, eyeY, eyeZ));
    if (t === 'eule') head.add(mesh(new THREE.CylinderGeometry(.17, .17, .04, 14), '#fff8e0', s * .17, eyeY, .4).rotX(Math.PI / 2));
    head.add(mesh(new THREE.SphereGeometry(.07, 8, 6), '#111', s * .17, eyeY + (t === 'frosch' ? .02 : 0), eyeZ + (t === 'frosch' ? .13 : t === 'eule' ? .05 : 0)));
    head.add(mesh(new THREE.SphereGeometry(.025, 5, 4), '#fff', s * .15, eyeY + .04, eyeZ + (t === 'frosch' ? .19 : t === 'eule' ? .11 : .06)));
    if (t === 'hase') { const e = mesh(new THREE.SphereGeometry(.13, 8, 6), c, s * .17, .62, -.05); e.scale.set(1, 3.2, .7); e.rotation.z = s * -.12; head.add(e); head.add(mesh(new THREE.SphereGeometry(.08, 6, 5), '#ffb3c6', s * .17, .62, .02).scale3(1, 3, .5)); }
    if (t === 'baer') head.add(mesh(new THREE.SphereGeometry(.14, 8, 6), c, s * .3, .36, -.05));
    if (t === 'maus') head.add(mesh(new THREE.CylinderGeometry(.24, .24, .05, 14), c, s * .36, .32, -.05).rotX(Math.PI / 2));
    if (t === 'fuchs' || t === 'katze') head.add(mesh(new THREE.ConeGeometry(.15, t === 'fuchs' ? .38 : .28, 4), c, s * .24, .46, 0));
    if (t === 'eule') head.add(mesh(new THREE.ConeGeometry(.08, .25, 4), c, s * .26, .42, 0));
    if (t === 'schwein') head.add(mesh(new THREE.ConeGeometry(.12, .22, 3), '#e8899f', s * .27, .38, 0).rotX(.4));
    if (t === 'pinguin' || t === 'eule') { const w = mesh(new THREE.SphereGeometry(.22, 8, 6), bodyC, s * .58, .8, -.05); w.scale.set(.35, 1.2, .8); body.add(w); }
    else body.add(mesh(new THREE.SphereGeometry(.13, 8, 6), bodyC, s * .5, .65, .25));
    body.add(mesh(new THREE.SphereGeometry(.16, 8, 6), t === 'pinguin' ? '#ffb020' : t === 'frosch' ? '#4aa33a' : bodyC, s * .25, .12, .2).scale3(1, .6, 1.3));
  }
  if (t === 'pinguin') { head.add(mesh(new THREE.SphereGeometry(.3, 10, 8), '#fff', 0, -.05, .22).scale3(1, .9, .6)); body.add(mesh(new THREE.SphereGeometry(.45, 12, 10), '#fff', 0, .7, .25).scale3(1, 1.1, .6)); }
  if (t === 'eule' || t === 'pinguin') head.add(mesh(new THREE.ConeGeometry(.07, .2, 6), '#ffb020', 0, -.02, .46).rotX(Math.PI / 2));
  if (t === 'fuchs') { head.add(mesh(new THREE.ConeGeometry(.17, .4, 8), light, 0, -.08, .48).rotX(Math.PI / 2)); head.add(mesh(new THREE.SphereGeometry(.05, 6, 5), dark, 0, -.08, .68)); body.add(mesh(new THREE.ConeGeometry(.22, .9, 8), c, 0, .5, -.7).rotX(-1.2)); }
  if (t === 'katze' || t === 'maus' || t === 'baer' || t === 'hase') { head.add(mesh(new THREE.SphereGeometry(.12, 8, 6), light, 0, -.08, .38).scale3(1.3, .8, 1)); head.add(mesh(new THREE.SphereGeometry(.05, 6, 5), t === 'maus' || t === 'hase' ? '#ff8fa8' : dark, 0, -.02, .48)); }
  if (t === 'schwein') { head.add(mesh(new THREE.CylinderGeometry(.13, .14, .14, 12), '#e8899f', 0, -.08, .45).rotX(Math.PI / 2)); for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(.03, 5, 4), '#a14a60', s * .05, -.08, .53)); }
  if (t === 'frosch') head.add(mesh(new THREE.TorusGeometry(.18, .025, 5, 12, Math.PI), '#2f6b22', 0, -.08, .35).rotX(Math.PI));
  if (t === 'igel') { for (let i = 0; i < 26; i++) { const a = (i % 9) / 9 * Math.PI * 1.6 - Math.PI * .8, b = Math.floor(i / 9) * .45 + .2; const sp = mesh(new THREE.ConeGeometry(.09, .42, 4), '#5a3d28'); sp.position.set(Math.sin(a) * .55, .7 + Math.cos(b) * .5 + Math.cos(a) * .1, -Math.abs(Math.cos(a)) * .3 - b * .35); sp.lookAt(0, 3, -4); sp.rotateX(Math.PI / 2); body.add(sp); } head.add(mesh(new THREE.ConeGeometry(.14, .35, 8), light, 0, -.08, .44).rotX(Math.PI / 2)); head.add(mesh(new THREE.SphereGeometry(.05, 6, 5), dark, 0, -.08, .62)); }
  if (t === 'maus' || t === 'katze') body.add(mesh(new THREE.TorusGeometry(.4, .04, 5, 14, Math.PI), c, 0, .4, -.55).rotX(Math.PI / 2));
  if (t === 'hase') body.add(mesh(new THREE.SphereGeometry(.18, 8, 6), '#fff', 0, .5, -.6));
  if (t === 'schwein') body.add(mesh(new THREE.TorusGeometry(.1, .03, 5, 10), '#e8899f', 0, .8, -.62));
  return { g, body, head, t: Math.random() * 6 };
}
function buildIsland(n) {
  const p = iPos(n), big = n > 10;
  const g = sandIsland(p.x, p.z, ISL_R, big ? '#9ad36a' : '#7cc65a'); W.scene.add(g);
  const o = { n, g, p, dance: 0 };
  const cr = critter(GUARD[n]); cr.g.position.set(0, TOP, 0); cr.g.rotation.y = Math.atan2(-p.x, -p.z); g.add(cr.g); o.cr = cr;
  colliders.push({ x: p.x, z: p.z, r: .8, isl: n });
  // Palmen und Blumen
  const k = 2 + (n % 2);
  for (let i = 0; i < k; i++) { const a = p.a + Math.PI + (i - (k - 1) / 2) * 1.2 + .6, d = 4.7 + (i % 2) * .5; const x = Math.cos(a) * d, z = Math.sin(a) * d; g.add(palm(x, z, .62 + (i % 2) * .12)); colliders.push({ x: p.x + x, z: p.z + z, r: .45, isl: n }); }
  flowers(g, ISL_R, 14);
  // Fahne mit Reihen-Nummer
  const pole = mesh(new THREE.CylinderGeometry(.07, .07, 4.6, 6), '#f2efe8', 0, TOP + 2.3, 0); const fa = p.a + Math.PI * .5; pole.position.x = Math.cos(fa) * 2.4; pole.position.z = Math.sin(fa) * 2.4; g.add(pole);
  o.flag = mesh(new THREE.BoxGeometry(1.3, .8, .05), '#ff7a59', pole.position.x + .66, TOP + 4.1, pole.position.z); g.add(o.flag);
  o.sign = label(n + 'er', { scale: 1.25, fs: 84, line: big ? '#ff9f43' : '#ffc93c' }); o.sign.position.set(p.x, 6.2, p.z); W.scene.add(o.sign);
  o.stars = label('☆☆☆', { scale: .8, fs: 70, bg: 'rgba(9,52,66,.7)', line: 'rgba(0,0,0,0)', color: '#ffc93c' }); o.stars.position.set(p.x, 5.1, p.z); W.scene.add(o.stars);
  o.fog = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#e6f4f7', transparent: true, opacity: .8, depthWrite: false })); o.fog.scale.set(16, 9, 1); o.fog.renderOrder = -1; o.fog.position.set(p.x, 2, p.z); W.scene.add(o.fog);
  W.isl[n] = o;
}
function buildBridge(n) {
  const S = bSeg(n), g = new THREE.Group(); W.scene.add(g);
  const o = { n, S, g, planks: [], shown: 0 };
  const pg = new THREE.BoxGeometry(1.9, .14, S.L / PLANKS * .86);
  for (let i = 0; i < PLANKS; i++) {
    const t = (i + .5) / PLANKS, x = lerp(S.A.x, S.B.x, t), z = lerp(S.A.z, S.B.z, t), y = TOP - .05 + Math.sin(Math.PI * t) * ARCH;
    const pl = mesh(pg, i % 3 ? '#c98a4b' : '#b77a3e', x, y, z); pl.rotation.y = S.yaw; pl.rotation.x = -Math.cos(Math.PI * t) * Math.PI * ARCH / S.L; pl.visible = false; pl.userData.y = y; g.add(pl); o.planks.push(pl);
  }
  // Pfosten an beiden Enden, Seile erst wenn fertig
  for (const P of [S.A, S.B]) for (const s of [-1, 1]) { const x = P.x + S.uz * s * 1.05, z = P.z - S.ux * s * 1.05; g.add(mesh(new THREE.CylinderGeometry(.1, .12, 1.6, 6), '#8a5a2b', x, TOP + .5, z)); }
  const pts = s => { const a = []; for (let i = 0; i <= 16; i++) { const t = i / 16; a.push(new THREE.Vector3(lerp(S.A.x, S.B.x, t) + S.uz * s * 1.05, TOP + .9 + Math.sin(Math.PI * t) * ARCH, lerp(S.A.z, S.B.z, t) - S.ux * s * 1.05)); } return a; };
  o.ropes = [-1, 1].map(s => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts(s)), new THREE.LineBasicMaterial({ color: '#6b4a2b' })); l.visible = false; g.add(l); return l; });
  // Bauplatz: Bretterstapel und Leuchtring
  o.head = new THREE.Group(); o.head.position.set(S.A.x - S.ux * 1.2, TOP, S.A.z - S.uz * 1.2); g.add(o.head);
  for (let i = 0; i < 3; i++) { const p = mesh(new THREE.BoxGeometry(1.2, .12, .35), '#c98a4b', 0, .07 + i * .13, (i - 1) * .05); p.rotation.y = S.yaw + Math.PI / 2 + (i - 1) * .15; o.head.add(p); }
  o.ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .8, depthWrite: false })); o.ring.position.y = .06; o.head.add(o.ring);
  o.hx = o.head.position.x; o.hz = o.head.position.z;
  o.sign = label(n + 'er-Brücke', { scale: .7, fs: 58 }); o.sign.position.set(o.hx, 2.6, o.hz); W.scene.add(o.sign);
  W.br[n] = o;
}
function updBridge(n, anim) {
  const o = W.br[n]; if (!o) return; const cnt = active(n) ? Math.min(PLANKS, store.br[n] || 0) : (open(n) ? PLANKS : 0);
  o.planks.forEach((p, i) => { const vis = i < cnt; if (vis && !p.visible && anim) { p.userData.drop = 1; } p.visible = vis; });
  o.ropes.forEach(r => r.visible = cnt >= PLANKS);
  const startOk = n <= 10 || open(n - 10);
  o.head.visible = active(n) && !built(n) && startOk; o.sign.visible = false;
}
function updIsland(n) {
  const o = W.isl[n]; if (!o) return; const reach = open(n), act = active(n);
  o.fog.visible = !reach; o.fog.material.opacity = act ? .45 : .85;
  o.sign.material.opacity = act ? 1 : .35; o.stars.visible = act;
  const s = starsOf(n); updLabel(o.stars, '★'.repeat(s) + '☆'.repeat(3 - s));
  o.flag.material = mat(s >= 3 ? '#ffc93c' : act ? '#ff7a59' : '#b0b8bf');
  o.cr.g.visible = true;
}
function updLabel(sp, text) {
  if (sp.userData.text === text) return; sp.userData.text = text;
  const g = sp.material.map.image.getContext('2d'), w = 512; g.clearRect(0, 0, w, 160); g.font = '700 70px Fredoka, Nunito, sans-serif'; g.fillStyle = 'rgba(9,52,66,.7)'; rr(g, 136, 24, 240, 112, 50); g.fill(); g.fillStyle = '#ffc93c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 86); sp.material.map.needsUpdate = true;
}
function updAll() { for (let n = 1; n <= 20; n++) { updBridge(n); updIsland(n); } drawBoard(); hud(); }
function drawBoard() {
  if (!W.boardCv) return; const g = W.boardCv.getContext('2d'), w = 512, h = 384;
  g.fillStyle = '#1f4f3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffaf0'; g.font = '700 30px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText((store.name ? store.name + 's ' : 'Meine ') + 'Einmaleins-Tafel', w / 2, 38);
  const cs = 28, ox = (w - cs * 10) / 2 - 60, oy = 64;
  for (let k = 1; k <= 10; k++) for (let n = 1; n <= 10; n++) { const b = box(n, k); g.fillStyle = b < 0 ? 'rgba(255,255,255,.12)' : ['#d9534f', '#e0a800', '#8bc34a', '#2ecc71', '#2ecc71'][b]; g.fillRect(ox + (n - 1) * cs + 2, oy + (k - 1) * cs + 2, cs - 4, cs - 4); }
  const ox2 = ox + cs * 10 + 20, cs2 = 12; g.font = '600 15px Fredoka, sans-serif'; g.fillStyle = '#ffc93c'; g.fillText('11–20', ox2 + cs2 * 5, oy - 6);
  for (let k = 1; k <= 10; k++) for (let n = 11; n <= 20; n++) { const b = box(n, k); g.fillStyle = b < 0 ? 'rgba(255,255,255,.12)' : ['#d9534f', '#e0a800', '#8bc34a', '#2ecc71', '#2ecc71'][b]; g.fillRect(ox2 + (n - 11) * cs2 + 1, oy + (k - 1) * cs2 + 1, cs2 - 2, cs2 - 2); }
  g.fillStyle = '#fffaf0'; g.font = '600 18px Fredoka, sans-serif'; g.textAlign = 'left'; g.fillText('⭐ ' + totalStars() + '   ⚡ Rekord ' + (store.rec || 0), ox2 - 6, oy + 150);
  if (W.boardTex) W.boardTex.needsUpdate = true;
}

/* Spielfigur */
function kid(L) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const legs = [], arms = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * .16, .72, 0); p.add(mesh(new THREE.BoxGeometry(.24, .7, .28), '#f2c9a0', 0, -.35, 0)); p.add(mesh(new THREE.BoxGeometry(.26, .3, .3), '#2c4a7a', 0, -.1, 0)); p.add(mesh(new THREE.BoxGeometry(.28, .14, .38), '#ffffff', 0, -.68, .04)); body.add(p); legs.push(p); }
  const shirt = mat(L.shirt);
  body.add(mesh(new THREE.BoxGeometry(.62, .68, .38), shirt, 0, 1.06, 0));
  body.add(mesh(new THREE.BoxGeometry(.64, .12, .4), '#ffffff', 0, 1.15, 0));
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * .42, 1.36, 0); p.add(mesh(new THREE.BoxGeometry(.18, .3, .2), shirt, 0, -.12, 0)); p.add(mesh(new THREE.BoxGeometry(.15, .34, .16), '#f2c9a0', 0, -.42, 0)); body.add(p); arms.push(p); }
  const head = new THREE.Group(); head.position.y = 1.72; body.add(head);
  head.add(mesh(new THREE.SphereGeometry(.3, 16, 12), '#f2c9a0'));
  head.add(mesh(new THREE.SphereGeometry(.315, 12, 8, 0, Math.PI * 2, 0, 1.25), '#6b3e22', 0, .03, -.03));
  for (const s of [-1, 1]) { head.add(mesh(new THREE.SphereGeometry(.045, 6, 5), '#1a1a1a', s * .11, .03, .27)); head.add(mesh(new THREE.SphereGeometry(.05, 6, 5), '#f2a0a0', s * .17, -.07, .24)); }
  const hatM = mat(L.hat);
  if (L.cap) { head.add(mesh(new THREE.CylinderGeometry(.34, .34, .18, 16), hatM, 0, .25, 0)); head.add(mesh(new THREE.BoxGeometry(.5, .04, .3), '#1a1a1a', 0, .18, .28)); head.add(mesh(new THREE.SphereGeometry(.07, 6, 5), '#ffc93c', 0, .3, .33)); }
  else { head.add(mesh(new THREE.SphereGeometry(.32, 12, 8, 0, Math.PI * 2, 0, 1.3), hatM, 0, .08, 0)); head.add(mesh(new THREE.CylinderGeometry(.36, .36, .06, 16), hatM, 0, .16, 0)); }
  body.add(mesh(new THREE.BoxGeometry(.4, .46, .2), '#ff7a59', 0, 1.08, -.28));
  return { g, body, legs, arms, t: 0 };
}
function animKid(f, sp, dt) { f.t += dt * (sp > .1 ? 10 : 2); const a = sp > .1 ? Math.sin(f.t) * .75 * Math.min(1, sp / 5) : 0; f.legs[0].rotation.x = a; f.legs[1].rotation.x = -a; f.arms[0].rotation.x = -a * .8; f.arms[1].rotation.x = a * .8; f.body.position.y = sp > .1 ? Math.abs(Math.sin(f.t)) * .07 : Math.sin(f.t) * .015; }
let player = null; const P = { x: 0, z: 5, y: TOP, rot: Math.PI, vy: 0 };
function makePlayer() { if (player) W.scene.remove(player.g); player = kid(LOOKS[store.look] || LOOKS[0]); W.scene.add(player.g); }

/* Begehbarkeit */
function groundAt(x, z) {
  let y = null;
  const d0 = Math.hypot(x, z); if (d0 < HUB_R + .5) y = TOP;
  for (let n = 1; n <= 20; n++) {
    if (!open(n)) continue; const p = iPos(n); if (Math.hypot(x - p.x, z - p.z) < ISL_R + .5) y = TOP;
    const S = W.br[n].S, vx = S.B.x - S.A.x, vz = S.B.z - S.A.z, L2 = vx * vx + vz * vz;
    const t = ((x - S.A.x) * vx + (z - S.A.z) * vz) / L2; if (t < -.05 || t > 1.05) continue;
    const px = S.A.x + vx * t - x, pz = S.A.z + vz * t - z; if (px * px + pz * pz < .95 * .95) { const yy = TOP + Math.sin(Math.PI * clamp(t, 0, 1)) * ARCH + .02; y = y == null ? yy : Math.max(y, yy); }
  }
  return y;
}
function blocked(x, z) {
  if (groundAt(x, z) == null) return true;
  for (const c of colliders) { if (c.isl && !open(c.isl)) continue; if (Math.hypot(c.x - x, c.z - z) < c.r + .35) return true; }
  return false;
}

/* =================== Steuerung =================== */
const keys = {}; let joy = { x: 0, y: 0, id: null }, camDrag = null;
let yaw = Math.PI, pitch = .5, camDist = 11;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (UI === 'task') { taskKey(e); return; } if (UI) return; keys[e.code] = true; if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); doAct(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function bindPointer() {
  const cv = W.ren.domElement;
  cv.addEventListener('mousedown', e => { camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mousemove', e => { if (!camDrag || camDrag.id != null) return; yaw -= (e.clientX - camDrag.x) * .006; pitch = clamp(pitch + (e.clientY - camDrag.y) * .004, .15, 1.15); camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', () => { if (camDrag && camDrag.id == null) camDrag = null; });
  cv.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .01, 6, 22); }, { passive: true });
  cv.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .5 && joy.id === null) { joy = { x: 0, y: 0, id: t.identifier, ox: t.clientX, oy: t.clientY }; for (const id of ['#joyb', '#joyk']) { const k = $(id); k.style.display = 'block'; k.style.left = t.clientX + 'px'; k.style.top = t.clientY + 'px'; } $('#touchhelp').style.display = 'none'; }
      else if (!camDrag) camDrag = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = -dy / m; $('#joyk').style.left = joy.ox + dx + 'px'; $('#joyk').style.top = joy.oy + dy + 'px'; }
      else if (camDrag && t.identifier === camDrag.id) { yaw -= (t.clientX - camDrag.x) * .008; pitch = clamp(pitch + (t.clientY - camDrag.y) * .005, .15, 1.15); camDrag.x = t.clientX; camDrag.y = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; $('#joyb').style.display = $('#joyk').style.display = 'none'; } if (camDrag && t.identifier === camDrag.id) camDrag = null; } };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  addEventListener('resize', () => { W.cam.aspect = innerWidth / innerHeight; W.cam.updateProjectionMatrix(); W.ren.setSize(innerWidth, innerHeight); });
}

/* =================== HUD und Nähe =================== */
let toastT = 0;
function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms || 2800); }
function hud() {
  $('#hStars').textContent = totalStars();
  let pl = 0; for (let n = 1; n <= 20; n++) pl += Math.min(PLANKS, store.br[n] || 0); $('#hPl').textContent = pl;
  updGoal();
}
let target = null;
function nextReihe() {
  for (const n of ORDER) { if (!active(n)) continue; const startOk = n <= 10 || open(n - 10); if (startOk && !built(n)) return n; }
  return 0;
}
function updGoal() {
  const g = $('#goal');
  if (LAUF) { g.innerHTML = `<div>Sammle die <b>${LAUF.n}er-Reihe</b> der Reihe nach</div><div class="big">${LAUF.got.map(v => v).join(', ')}${LAUF.got.length ? ', ' : ''}<b>?</b></div>`; target = null; return; }
  const n = nextReihe();
  if (n) { const part = store.br[n] || 0; g.innerHTML = part ? `Baue die <b>${n}er-Brücke</b> fertig (${part}/${PLANKS} Bretter)` : `Nächstes Ziel: Baue die <b>${n}er-Brücke</b>`; const o = W.br[n]; target = { x: o.hx, z: o.hz }; return; }
  // Alles gebaut: offene Sterne
  for (const m of ORDER) if (active(m) && starsOf(m) < 3) { g.innerHTML = `Hol dir die Sterne auf der <b>${m}er-Insel</b> bei ${GUARD[m].n}`; const p = iPos(m); target = { x: p.x, z: p.z }; return; }
  g.innerHTML = `Alle Inseln sind verbunden! ⚡ Schlage deinen Rekord im <b>Blitz-Turm</b>`; target = { x: W.light.x, z: W.light.z };
}
let near = null, UI = null;
function findNear() {
  let best = null, bd = 1e9; const consider = (d, r, o) => { if (d < r && d < bd) { bd = d; best = o; } };
  if (LAUF) return null;
  consider(Math.hypot(P.x - W.mira.x, P.z - W.mira.z), 2.4, { k: 'mira', txt: '💬 Mira fragen' });
  consider(Math.hypot(P.x - W.light.x, P.z - W.light.z), 2.8, { k: 'blitz', txt: '⚡ Blitz-Runde' });
  consider(Math.hypot(P.x - W.board.x, P.z - W.board.z), 2.8, { k: 'tafel', txt: '🧮 Tafel ansehen' });
  for (let n = 1; n <= 20; n++) {
    const b = W.br[n]; if (b.head.visible) consider(Math.hypot(P.x - b.hx, P.z - b.hz), 2.2, { k: 'bau', n, txt: `🪵 ${n}er-Brücke bauen` });
    if (open(n) && active(n)) { const p = iPos(n); consider(Math.hypot(P.x - p.x, P.z - p.z), 2.6, { k: 'tier', n, txt: `💬 ${GUARD[n].n}` }); }
  }
  return best;
}
function doAct() {
  if (UI || !near) return; sClick();
  if (near.k === 'bau') startBau(near.n);
  else if (near.k === 'tier') talkGuard(near.n);
  else if (near.k === 'mira') talkMira();
  else if (near.k === 'blitz') blitzIntro();
  else if (near.k === 'tafel') openTafel();
}
$('#act').onclick = () => doAct();

/* =================== Dialoge =================== */
function showScr(id, on) { document.getElementById(id).classList.toggle('on', on); }
function say(who, face, html, btns) {
  UI = 'dlg'; $('#dlgWho').textContent = who; $('#dlgFace').textContent = face; $('#dlgTxt').innerHTML = html; const b = $('#dlgBtns'); b.innerHTML = '';
  for (const [t, fn, cl] of btns) { const e = el('button', { className: cl || '' }, t); e.onclick = () => { sClick(); showScr('dlg', false); UI = null; fn && fn(); }; b.appendChild(e); }
  showScr('dlg', true); if (!COARSE) setTimeout(() => b.firstChild && b.firstChild.focus(), 30);
}
function chain(who, face, parts, end) { const [first, ...rest] = parts; say(who, face, first, [[rest.length ? 'Weiter' : 'Los!', () => rest.length ? chain(who, face, rest, end) : end && end()]]); }
function intro() {
  chain('Mira Möwe', '🐦', [
    `Ahoi${store.name ? ', ' + esc(store.name) : ''}! Willkommen in <b>Malmeer</b>. Ich bin Mira, die Hafenmeisterin.`,
    'Heute Nacht hat ein Sturm alle Brücken weggeweht. Jetzt kommen die Inseltiere nicht mehr zueinander. 😢',
    'Jede Insel gehört zu einer <b>Einmaleins-Reihe</b>. Für jede richtige Rechnung bekommst du ein Brett. Mit 12 Brettern steht die Brücke!',
    `Lauf zum leuchtenden Ring am Ufer. ${COARSE ? 'Wische links zum Gehen, rechts zum Umschauen.' : 'Gehen mit den Pfeiltasten oder WASD, umschauen mit der Maus.'} Viel Glück!`
  ], () => { store.intro = true; save(); });
}
function talkMira() {
  const n = nextReihe(), tot = totalStars();
  const tip = n ? `Als Nächstes würde ich die <b>${n}er-Brücke</b> bauen. Der Ring dort leuchtet.` : 'Du hast alle Brücken gebaut! Besuche die Tiere für ihre Sterne oder probiere den Blitz-Turm.';
  say('Mira Möwe', '🐦', `${tip}<br><br>Du hast schon <b>${tot} ⭐</b>. ${tot < 3 ? 'Mit 3 Sternen gibt es neue Kleider im Menü.' : ''}`, [['Danke!'], ['🎯 Üben', () => openMix(), 'sec'], ['Wie geht das Spiel?', helpGame, 'sec']]);
}
function helpGame() {
  chain('Mira Möwe', '🐦', [
    '<b>Brücke bauen:</b> Stell dich in den leuchtenden Ring. Jede richtige Rechnung legt ein Brett. Falsch ist nicht schlimm: Ich zeige dir dann einen Trick.',
    '<b>Auf der Insel:</b> Das Tier hat zwei Sterne für dich. Beim <b>Reihen-Lauf</b> sammelst du die Zahlen der Reihe der Reihe nach. Bei der <b>Meister-Probe</b> rechnest du 10 Aufgaben ohne Hilfe.',
    '<b>Üben:</b> Tippe oben auf 🎯. Bei <b>Reihen</b> kreuzt du mehrere Reihen an und übst sie durcheinander. Bei <b>🔥 Knacknüsse</b> kommen nur die harten Rechnungen, zum Beispiel aus der 7er- und 8er-Reihe.',
    '<b>⏱️ Tempo:</b> 10 Rechnungen so schnell wie möglich. Du misst dich mit dir selbst und jagst deinen eigenen Rekord. <b>➗ Teilen:</b> Dort übst du Teilen, auch mit Rest.',
    '<b>Die Tafel</b> zeigt, welche Rechnungen du schon sicher kannst: grün ist sicher, gelb wird besser, rot üben wir noch.'
  ]);
}
function talkGuard(n) {
  const G = GUARD[n], s = store.st[n] || 0, face = ICON[G.t];
  const opts = [];
  opts.push([(s & 2 ? '✓ ' : '⭐ ') + 'Reihen-Lauf', () => startLauf(n)]);
  opts.push([(s & 4 ? '✓ ' : '⭐ ') + 'Meister-Probe', () => startSession(n, 'meister')]);
  opts.push(['Üben', () => startSession(n, 'ueben'), 'sec']);
  opts.push(['⏱️ Tempo-Runde', () => startTempo(n), 'sec']);
  opts.push(['Trick zeigen', () => trick(n), 'sec']);
  opts.push(['Tschüss', null, 'sec']);
  const lines = s === 7 ? `Du bist ein echter ${n}er-Profi! Willst du nochmals üben?` : n > 10 ? `Danke für die Brücke! Die ${n}er-Reihe ist gross. Aber du kannst sie: ${n} ist 10 + ${n - 10}.` : `Danke für die Brücke! Ich liebe die ${n}er-Reihe. Hol dir meine Sterne!`;
  say(G.n, face, lines, opts);
}
function trick(n) {
  const G = GUARD[n], face = ICON[G.t]; let t;
  if (n > 10) t = `Bei der ${n}er-Reihe rechnest du zuerst mit 10 und dann mit ${n - 10}.<br><b>Beispiel:</b> 6 ${DOT} ${n} = 6 ${DOT} 10 + 6 ${DOT} ${n - 10} = ${60} + ${6 * (n - 10)} = ${6 * n}.`;
  else t = {
    1: 'Mal 1 bleibt die Zahl gleich: 7 · 1 = 7.', 2: 'Mal 2 heisst verdoppeln: 2 · 8 = 8 + 8 = 16.', 3: 'Die 3er-Reihe: 2 · 3 und noch einmal 3 dazu. Beispiel: 7 · 3 = 5 · 3 + 2 · 3 = 15 + 6 = 21.',
    4: 'Mal 4 heisst zweimal verdoppeln: 6 · 4 → 6 + 6 = 12 → 12 + 12 = 24.', 5: 'Mal 5 ist die Hälfte von mal 10: 8 · 5 → 8 · 10 = 80, die Hälfte ist 40.', 6: 'Mal 6 ist mal 5 und noch einmal dazu: 7 · 6 = 7 · 5 + 7 = 35 + 7 = 42.',
    7: 'Bei der 7er-Reihe helfen die Kernaufgaben: 5 · 7 = 35, dann weiter: 6 · 7 = 35 + 7 = 42, 7 · 7 = 49.', 8: 'Mal 8 ist dreimal verdoppeln: 6 · 8 → 12 → 24 → 48. Oder: 10 · 8 − 2 · 8.',
    9: 'Mal 9 ist mal 10 minus einmal: 7 · 9 = 70 − 7 = 63.', 10: 'Mal 10: Hänge eine Null an. 7 · 10 = 70.'
  }[n];
  say(G.n, face, '<b>Mein Trick:</b><br>' + t, [['Super, danke!', () => talkGuard(n)]]);
}

/* =================== Aufgaben-Runden =================== */
let SES = null;
function startBau(n) { if (!store.seenBig && n > 10) { store.seenBig = true; save(); say(GUARD[n].n, ICON[GUARD[n].t], `Jetzt kommt das <b>grosse Einmaleins</b>! Keine Angst: ${n} ist 10 + ${n - 10}. Du rechnest zuerst mal 10 und dann mal ${n - 10}.`, [['Los!', () => startSession(n, 'bau')]]); return; } startSession(n, 'bau'); }
// Modi: bau, ueben, meister, blitz, mix (mehrere Reihen, auch Teilen), knack (Knacknüsse), tempo (10 Rechnungen auf Zeit)
function startSession(n, mode, o) {
  o = o || {};
  SES = { n, mode, per: {}, lastN: 0, idx: 0, ok: 0, done: 0, total: mode === 'bau' ? PLANKS : mode === 'blitz' ? 999 : 10, res: [], retry: [], last: [], t0: 0, wrong: 0, helped: false, art: o.art || '' };
  if (mode === 'bau') SES.idx = store.br[n] || 0;
  if (mode === 'blitz') { SES.end = performance.now() + 60000; SES.pool = blitzPool(); }
  if (mode === 'mix') { SES.pool = MIXPOOL.slice(); SES.total = MIXN; SES.art = MIXART; }
  if (mode === 'knack') { SES.facts = o.facts; SES.total = o.total || 10; SES.art = 'knack'; SES.cfg = o.cfg; }
  if (mode === 'tempo') { SES.key = o.key; SES.list = o.list; SES.total = o.list.length; SES.time = 0; SES.pen = 0; SES.art = 'tempo'; }
  UI = 'task'; showScr('task', true); buildPad(); nextTask();
}
function blitzPool() { const a = []; for (let n = 1; n <= 20; n++) if (active(n) && open(n)) a.push(n); if (!a.length) for (let n = 1; n <= 20; n++) if (active(n)) a.push(n); return a.length ? a : [2, 5, 10]; }
function blitzIntro() {
  const pool = blitzPool(), bh = store.bh || [];
  say('Blitz-Turm', '⚡', `In <b>60 Sekunden</b> so viele Rechnungen wie möglich! Es kommen die Reihen: ${pool.join(', ')}.<br>Dein Rekord: <b>${store.rec || 0}</b>${bh.length ? `<br><span class="sm">Deine letzten Runden: ${bh.slice().reverse().join(' → ')}</span>` : ''}<br><br>Oder miss dich in einer <b>Tempo-Runde</b>: 10 Rechnungen einer Reihe, so schnell du kannst.`, [['⚡ Blitz-Start!', () => startSession(0, 'blitz')], ['⏱️ Tempo-Runde', () => openMix('tempo'), 'sec'], ['Später', null, 'sec']]);
}
const fmtS = z => (z / 10).toFixed(1).replace('.', ',');
const tempoName = key => key === 'k' ? 'Kleines 1×1 gemischt' : key === 'g' ? 'Grosses 1×1 gemischt' : key + 'er-Reihe';
function headText() {
  const S = SES; if (S.mode === 'blitz') return `⚡ Blitz-Runde · ${S.ok} richtig`;
  if (S.mode === 'mix') return (/teil|rest/.test(S.art) ? '➗ Teilen üben · ' : '🎯 Gemischt üben · ') + S.pool.join(', ');
  if (S.mode === 'knack') return `🔥 Knacknüsse · ${S.done + 1 > S.total ? S.total : S.done + 1} von ${S.total}`;
  if (S.mode === 'tempo') return `⏱️ ${tempoName(S.key)} · ${fmtS(Math.round(tempoNow() * 10))} s`;
  const G = GUARD[S.n];
  return { bau: `🪵 ${S.n}er-Brücke`, meister: `⭐ Meister-Probe ${S.n}er`, ueben: `🎯 ${S.n}er üben` }[S.mode] + ` · ${ICON[G.t]}`;
}
function tempoNow() { const S = SES; return S.time + S.pen + (S.locked || !S.t0 ? 0 : (performance.now() - S.t0) / 1000); }
function drawPlanks() {
  const S = SES, e = $('#tPlanks'); if (S.mode === 'blitz') { e.innerHTML = ''; return; }
  let h = ''; for (let i = 0; i < S.total; i++) { if (S.mode === 'bau') h += `<i class="${i < S.idx ? 'on' : i === S.idx ? 'cur' : ''}"></i>`; else { const r = S.res[i]; h += `<i class="${r === true ? 'on' : r === false ? 'bad' : i === S.idx ? 'cur' : ''}"></i>`; } }
  e.innerHTML = h;
}
// Knacknüsse: harte Rechnungen nach Lernstand gewichten, zuletzt gestellte meiden
function pickFact(S) {
  const W8 = [7, 5, 2.5, 1, .4]; let tot = 0;
  const ws = S.facts.map(([n, k]) => { const b = box(n, k); let w = b < 0 ? 4 : W8[b]; if (S.last.includes(n + '_' + k)) w *= .03; tot += w; return w; });
  let r = Math.random() * tot; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return S.facts[i]; } return S.facts[S.facts.length - 1];
}
function nextTask() {
  const S = SES; S.helped = false; S.wrong = 0; S.input = ''; S.input2 = ''; S.slot = 0; S.locked = false;
  let n = S.n, k;
  if (S.mode === 'blitz') { n = pick(S.pool); k = pickK(n, S.last); }
  else if (S.mode === 'tempo') { [n, k] = S.list[S.done]; }
  else if (S.mode === 'mix' || S.mode === 'knack') {
    const due = S.retry.findIndex(r => r.due <= S.done);
    if (due >= 0) { n = S.retry[due].n; k = S.retry[due].k; S.retry.splice(due, 1); }
    else if (S.mode === 'knack') { [n, k] = pickFact(S); }
    else { n = pickN(S.pool, S.lastN); k = pickK(n, []); }
    S.lastN = n;
    if (S.mode === 'knack') S.last = [n + '_' + k].concat(S.last).slice(0, Math.min(4, S.facts.length - 1));
  }
  else {
    const due = S.retry.findIndex(r => r.due <= S.done);
    if (due >= 0 && S.mode !== 'meister') { k = S.retry[due].k; S.retry.splice(due, 1); }
    else if (S.mode === 'meister') { if (!S.ks) S.ks = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); k = S.ks[S.done % 10]; }
    else k = pickK(n, S.last);
  }
  if (S.mode !== 'mix' && S.mode !== 'knack') S.last = [k].concat(S.last).slice(0, 3);
  S.t = makeTask(n, k, pickType(S.mode === 'bau' && (store.br[n] || 0) < 3 ? false : undefined, n));
  S.t0 = performance.now();
  $('#tHead').textContent = headText(); drawPlanks(); $('#tFb').textContent = S.t.type === 'rest' && !S.restHint ? 'Tippe das Ergebnis, dann OK, dann den Rest.' : ''; $('#tFb').className = 'fb'; $('#tHelp').innerHTML = ''; $('#tBtns').innerHTML = '';
  if (S.t.type === 'rest') S.restHint = true;
  const tm = $('#tTimer'); const timed = S.mode === 'blitz' || (S.mode === 'meister' && flag('Z')); tm.style.display = timed ? 'block' : 'none';
  if (S.mode === 'meister' && flag('Z')) S.deadline = performance.now() + (n > 10 ? 20000 : 10000); else S.deadline = 0;
  renderQ();
}
function renderQ(state) {
  const S = SES, two = S.t.type === 'rest';
  const slot = (v, i) => `<span class="ans ${state || ''} ${two && !state && S.slot === i ? 'act' : ''}" data-slot="${i}">${v || '&nbsp;'}</span>`;
  const q = $('#tQ'); q.classList.toggle('long', two);
  q.innerHTML = S.t.parts.map(p => p === '?' ? slot(S.input, 0) : p === '?r' ? slot(S.input2, 1) : p === 'Rest' ? '<span class="rw">Rest</span>' : `<span>${p}</span>`).join(' ');
  const okB = $('#tPad .ok'); if (okB) okB.textContent = two && S.slot === 0 && !state ? 'Weiter ➜ Rest' : 'OK';
}
$('#tQ').addEventListener('click', e => { const s = e.target.closest('[data-slot]'); if (!s || !SES || SES.locked || SES.t.type !== 'rest') return; SES.slot = +s.dataset.slot; renderQ(); });
function buildPad() {
  const p = $('#tPad'); p.innerHTML = '';
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫', 'OK']) {
    const b = el('button', { className: k === 'OK' ? 'ok' : k === '⌫' ? 'del' : '' }, k); if (k === 'OK') b.style.gridColumn = 'span 4';
    b.onclick = () => padKey(k); p.appendChild(b);
  }
  // Reihenfolge: 1–5 / 6–0 / ⌫ OK
}
function padKey(k) {
  const S = SES; if (!S || S.locked) return; const two = S.t.type === 'rest';
  if (k === '⌫') { if (two && S.slot === 1) { if (S.input2) S.input2 = S.input2.slice(0, -1); else S.slot = 0; } else S.input = S.input.slice(0, -1); }
  else if (k === 'OK') {
    if (two) { if (!S.input) S.slot = 0; else if (!S.input2) S.slot = 1; else { submit(); return; } renderQ(); return; }
    if (S.input) submit(); return;
  }
  else if (two && S.slot === 1) { if (S.input2.length < 2) { S.input2 += k; tone(500 + 40 * +k, .04, 'sine', .03); } }
  else if (S.input.length < 3) { S.input += k; tone(500 + 40 * +k, .04, 'sine', .03); }
  renderQ();
}
function taskKey(e) {
  if (e.key >= '0' && e.key <= '9') { padKey(e.key); e.preventDefault(); }
  else if (e.key === 'Backspace') { padKey('⌫'); e.preventDefault(); }
  else if (e.key === 'Enter') { e.preventDefault(); const b = $('#tBtns button'); if (b && SES && SES.locked) b.click(); else padKey('OK'); }
  else if ((e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') && SES && SES.t.type === 'rest' && !SES.locked) { e.preventDefault(); SES.slot = e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? 1 : 1 - SES.slot; renderQ(); }
  else if (e.key === 'Escape') closeTask();
}
const praise = () => pick(['Richtig!', 'Super!', 'Genau!', 'Toll!', 'Stimmt!', 'Bravo!', 'Klasse!']);
// Teilen mit Rest zählt separat und verändert die Lernkisten der Malrechnungen nicht
function recTask(t, ok, dt, helped) { if (t.type === 'rest') { const d = store.dr || (store.dr = [0, 0]); d[1]++; if (ok) d[0]++; save(); } else record(t.n, t.k, ok, dt, helped); }
const solText = t => t.type === 'rest' ? `${t.ans} Rest ${t.r}` : String(t.ans);
function showSol(S, t) { S.input = String(t.ans); if (t.type === 'rest') S.input2 = String(t.r); renderQ('bad'); }
function submit(timeout) {
  const S = SES, t = S.t, v = timeout ? -1 : +S.input, v2 = +S.input2, ok = v === t.ans && (t.type !== 'rest' || v2 === t.r), dt = (performance.now() - S.t0) / 1000;
  if (S.mode === 'blitz') {
    recTask(t, ok, dt, false);
    if (ok) { S.ok++; sOk(); fb(true, praise()); renderQ('ok'); }
    else { sBad(); fb(false, `Lösung: ${solText(t)}`); showSol(S, t); }
    S.done++; S.locked = true; setTimeout(() => { if (SES === S) { if (performance.now() < S.end) nextTask(); else endSession(); } }, ok ? 450 : 1300);
    $('#tHead').textContent = headText();
    return;
  }
  if (S.mode === 'tempo') {
    S.time += dt; recTask(t, ok, dt, false); S.res[S.done] = ok;
    if (ok) { S.ok++; sOk(); fb(true, praise()); renderQ('ok'); }
    else { S.pen += 5; sBad(); fb(false, `Lösung: ${solText(t)} · +5 Sekunden`); showSol(S, t); }
    S.done++; S.idx = S.done; S.locked = true; drawPlanks(); $('#tHead').textContent = headText();
    setTimeout(() => { if (SES === S) { if (S.done >= S.total) endSession(); else nextTask(); } }, ok ? 350 : 1500);
    return;
  }
  if (S.mode === 'meister') {
    recTask(t, ok, dt, false); S.res[S.done] = ok; if (ok) S.ok++;
    if (ok) { sOk(); fb(true, praise()); renderQ('ok'); } else { sBad(); fb(false, timeout ? `Die Zeit ist um. Lösung: ${solText(t)}` : `Leider nicht. Lösung: ${solText(t)}`); showSol(S, t); }
    S.done++; S.idx = S.done; S.locked = true; drawPlanks();
    nextBtn(S.done >= S.total ? 'Fertig' : 'Weiter', () => S.done >= S.total ? endSession() : nextTask(), ok ? 700 : 0);
    return;
  }
  // bau / ueben / mix / knack: mit Hilfe-Stufen
  if (ok) {
    if (!S.helped && S.wrong === 0) recTask(t, true, dt, false);
    sOk(); renderQ('ok'); fb(true, S.helped ? 'Richtig! Diese Rechnung kommt gleich nochmals.' : S.wrong ? 'Jetzt stimmt es!' : praise());
    if (S.wrong || S.helped) S.retry.push({ n: t.n, k: t.k, due: S.done + 3 });
    if (S.mode === 'mix') { const r = S.per[t.n] || (S.per[t.n] = [0, 0]); r[1]++; if (!S.wrong && !S.helped) r[0]++; }
    if (S.mode === 'knack') { const key = t.n + '_' + t.k, r = S.per[key] || (S.per[key] = [0, 0]); r[1]++; if (!S.wrong && !S.helped) r[0]++; }
    S.res[S.done] = !S.wrong; S.done++; S.locked = true;
    if (S.mode === 'bau') { S.idx++; store.br[S.n] = S.idx; save(); sPlank(); updBridge(S.n, true); hud(); }
    else { S.idx = S.done; }
    drawPlanks();
    const fin = S.mode === 'bau' ? S.idx >= PLANKS : S.done >= S.total;
    nextBtn(fin ? 'Fertig!' : 'Weiter', () => fin ? endSession() : nextTask(), S.helped || S.wrong ? 0 : 650);
    return;
  }
  sBad(); S.wrong++;
  if (S.wrong === 1) { recTask(t, false, dt, false); fb(false, tipText(t, v, v2)); }
  else { S.helped = true; fb(false, `Schau, so geht es:`); $('#tHelp').innerHTML = helpHtml(t); }
  if (t.type === 'rest' && v === t.ans && S.wrong === 1) { S.input2 = ''; S.slot = 1; } else { S.input = ''; S.input2 = ''; S.slot = 0; }
  renderQ();
}
function fb(ok, txt) { const f = $('#tFb'); f.className = 'fb ' + (ok ? 'ok' : 'bad'); f.textContent = txt; }
function nextBtn(txt, fn, auto) {
  const S = SES; const b = el('button', null, txt); let done = false; const go = () => { if (done || SES !== S) return; done = true; sClick(); fn(); };
  b.onclick = go; $('#tBtns').innerHTML = ''; $('#tBtns').appendChild(b);
  if (auto) setTimeout(go, auto); else if (!COARSE) setTimeout(() => b.focus(), 30);
}
function endSession() {
  const S = SES; SES = null; showScr('task', false); UI = null;
  if (S.mode === 'bau') {
    if (built(S.n)) { updAll(); addStar(S.n, 1, `Die ${S.n}er-Brücke steht!`); const G = GUARD[S.n]; setTimeout(() => say(G.n, ICON[G.t], `Juhuu, danke! Komm über die Brücke zu mir. Ich habe noch <b>zwei Sterne</b> für dich.`, [['Ich komme!']]), 900); }
    return;
  }
  if (S.mode === 'meister') {
    const G = GUARD[S.n], face = ICON[G.t];
    if (S.ok >= 9) { addStar(S.n, 4, `Meister-Probe geschafft: ${S.ok} von 10!`); say(G.n, face, `Wow, <b>${S.ok} von 10</b> richtig! Du bist ${S.n}er-Meisterin oder -Meister!`, [['Juhuu!']]); }
    else say(G.n, face, `Du hast <b>${S.ok} von 10</b> richtig. Für den Stern brauchst du 9. Übe noch ein bisschen, dann klappt es bestimmt!`, [['Üben', () => startSession(S.n, 'ueben')], ['Nochmals probieren', () => startSession(S.n, 'meister'), 'sec'], ['Später', null, 'sec']]);
    return;
  }
  if (S.mode === 'mix') {
    const first = S.res.filter(x => x).length, rows = Object.keys(S.per).map(Number).sort((a, b) => a - b).map(n => `<li>${n}er-Reihe: ${S.per[n][0]} von ${S.per[n][1]} gleich richtig</li>`).join('');
    if (first === S.total) { sWin(); confetti(); }
    const teil = /teil|rest/.test(S.art);
    say('Mira Möwe', '🐦', `${first === S.total ? 'Perfekt! ' : 'Gut geübt! '}<b>${first} von ${S.total}</b> hast du gleich beim ersten Mal richtig gemacht.<ul style="margin:6px 0 0 18px;padding:0">${rows}</ul>`, [['Nochmals', () => startMixAgain(teil)], ['Andere Reihen', () => openMix(teil ? 'teilen' : 'mix'), 'sec'], ['Fertig', null, 'sec']]);
    return;
  }
  if (S.mode === 'knack') {
    const first = S.res.filter(x => x).length, keys = Object.keys(S.per);
    const nm = key => { const [n, k] = key.split('_'); return `${k} ${DOT} ${n}`; };
    const good = keys.filter(x => S.per[x][0] === S.per[x][1]).map(nm), hard = keys.filter(x => S.per[x][0] < S.per[x][1]).map(nm);
    if (first === S.total) { sWin(); confetti(); }
    say('Mira Möwe', '🐦', `${first === S.total ? 'Alle Knacknüsse geknackt! ' : 'Stark gekämpft! '}<b>${first} von ${S.total}</b> gleich beim ersten Mal richtig.${good.length ? `<br>✅ Geknackt: ${good.join(', ')}` : ''}${hard.length ? `<br>🔥 Noch hart: <b>${hard.join(', ')}</b>. Die kommen beim nächsten Mal öfter.` : ''}`, [['Nochmals', () => startKnack(S.cfg)], ['Andere Reihen', () => openMix('knack'), 'sec'], ['Fertig', null, 'sec']]);
    return;
  }
  if (S.mode === 'tempo') {
    const T = Math.max(1, Math.round((S.time + S.pen) * 10)), key = S.key;
    store.tb = store.tb || {}; store.th = store.th || {};
    const old = store.tb[key], rec = !old || T < old, hist = [T].concat(store.th[key] || []).slice(0, 5);
    store.th[key] = hist; if (rec) store.tb[key] = T; save();
    if (rec && old) { sWin(); confetti(); }
    const errs = S.res.filter(x => x === false).length;
    const msg = !old ? `Das ist deine erste Zeit für die ${tempoName(key)}. Schaffst du es noch schneller?`
      : rec ? `🎉 <b>Neuer Rekord!</b> ${fmtS(old - T)} Sekunden schneller als dein alter Rekord (${fmtS(old)} s).`
        : `Dein Rekord: <b>${fmtS(old)} s</b>. Es fehlen noch ${fmtS(T - old)} Sekunden.`;
    const trend = hist.length > 1 ? `<br><span class="sm">Deine letzten Zeiten: ${hist.slice().reverse().map(fmtS).join(' s → ')} s</span>` : '';
    say('Tempo-Runde', '⏱️', `<b>${fmtS(T)} Sekunden</b> für ${S.total} Rechnungen${errs ? ` (${errs} Fehler, je +5 s)` : ', ohne Fehler'}.<br>${msg}${trend}`, [['Nochmals!', () => startTempo(key)], ['Andere Reihe', () => openMix('tempo'), 'sec'], ['Fertig', null, 'sec']]);
    return;
  }
  if (S.mode === 'ueben') { const G = GUARD[S.n]; say(G.n, ICON[G.t], `Gut geübt! ${S.res.filter(x => x).length} von ${S.total} hast du gleich beim ersten Mal richtig gemacht.`, [['Danke!'], ['Meister-Probe', () => startSession(S.n, 'meister'), 'sec']]); return; }
  if (S.mode === 'blitz') {
    const rec = S.ok > (store.rec || 0); if (rec) { store.rec = S.ok; drawBoard(); sWin(); confetti(); }
    const prev = (store.bh || [])[0]; store.bh = [S.ok].concat(store.bh || []).slice(0, 5); save();
    const cmp = !rec && prev != null ? (S.ok > prev ? `<br>${S.ok - prev} mehr als beim letzten Mal!` : S.ok === prev ? '<br>Gleich viele wie beim letzten Mal.' : '') : '';
    say('Blitz-Turm', '⚡', `<b>${S.ok}</b> richtige Rechnungen in 60 Sekunden!${rec ? '<br>🎉 <b>Neuer Rekord!</b>' : `<br>Dein Rekord: ${store.rec}`}${cmp}`, [['Nochmals!', () => startSession(0, 'blitz')], ['⏱️ Tempo-Runde', () => openMix('tempo'), 'sec'], ['Fertig', null, 'sec']]);
  }
}
function closeTask() {
  const S = SES; if (!S) return; SES = null; showScr('task', false); UI = null;
  if (S.mode === 'bau' && !built(S.n)) toast(`Die Bretter bleiben liegen. Du kannst später weiterbauen.`);
}
$('#tClose').onclick = () => { sClick(); closeTask(); };
let tempoShown = '';
function tickTask() {
  const S = SES; if (!S) return; const now = performance.now(), bar = $('#tTimer i');
  if (S.mode === 'blitz') { const left = Math.max(0, S.end - now); bar.style.width = (left / 600) + '%'; if (left <= 0 && !S.locked) { S.locked = true; endSession(); } }
  else if (S.mode === 'tempo') { const h = headText(); if (h !== tempoShown) { tempoShown = h; $('#tHead').textContent = h; } }
  else if (S.deadline) { const tot = S.n > 10 ? 20000 : 10000, left = Math.max(0, S.deadline - now); bar.style.width = (left / tot * 100) + '%'; if (left <= 0 && !S.locked) submit(true); }
}


/* =================== Üben: Reihen, Knacknüsse, Tempo, Teilen =================== */
let MIXPOOL = [], MIXN = 10, MIXART = '';
function startMixAgain(teil) {
  const m = teil ? store.teil : store.mix;
  if (m) { MIXPOOL = m.r.filter(n => active(n)); MIXN = m.c; MIXART = teil ? (m.a === 'teil' || restOk() ? m.a : 'teil') : (m.a || ''); }
  if (!MIXPOOL.length) return openMix(teil ? 'teilen' : 'mix'); startSession(0, 'mix');
}
function pickN(pool, lastN) {
  let tot = 0; const ws = pool.map(n => { let w = 1 + (9 - level(n)) / 3; if (n === lastN && pool.length > 1) w *= .3; tot += w; return w; });
  let r = Math.random() * tot; for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; } return pool[pool.length - 1];
}
const HARD = [3, 4, 6, 7, 8, 9];
function knackFacts(cfg) {
  const seen = new Set(), out = [], add = (n, k) => { const key = n + '_' + k; if (!seen.has(key)) { seen.add(key); out.push([n, k]); } };
  for (const n of cfg.r) for (let k = 3; k <= 9; k++) add(n, k);
  if (cfg.weak) for (const [key, v] of Object.entries(store.f)) { const [n, k] = key.split('_').map(Number); if (v[2] > 0 && v[0] < 3 && active(n)) add(n, k); }
  return out;
}
function startKnack(cfg) { const facts = knackFacts(cfg); if (!facts.length) return openMix('knack'); startSession(0, 'knack', { facts, total: cfg.c, cfg }); }
function startTempo(key) {
  let list = [];
  if (typeof key === 'number' || /^\d+$/.test(key)) { key = +key; list = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).map(k => [key, k]); }
  else { const ns = []; for (let n = key === 'g' ? 11 : 2; n <= (key === 'g' ? 20 : 9); n++) if (active(n)) ns.push(n); if (!ns.length) ns.push(2, 5, 10); for (let i = 0; i < 10; i++) list.push([pick(ns), 2 + rnd(8)]); }
  startSession(0, 'tempo', { key: String(key), list });
}
function cellsHtml(n, ks) { const C = ['#7a3328', '#8a6a12', '#4f7d24', '#1f8a4a', '#1f8a4a']; return ks.map(k => { const b = box(n, k); return `<span class="cell" title="${k} ${DOT} ${n}" style="background:${b < 0 ? '#0f4a57' : C[b]}">${k}</span>`; }).join(''); }
function openMix(tab) {
  sClick(); tab = tab || 'mix';
  const act = []; for (let n = 1; n <= 20; n++) if (active(n)) act.push(n);
  const tabs = [['mix', '🎯 Reihen'], ['knack', '🔥 Knacknüsse'], ['tempo', '⏱️ Tempo'], ['teilen', '➗ Teilen']];
  let h = `<button class="sec x">✕</button><h2>Üben</h2><div class="row tabs" style="margin:10px 0">${tabs.map(([k, t]) => `<button class="${k === tab ? 'co' : 'sec'}" data-tab="${k}">${t}</button>`).join('')}</div>`;
  const cntRow = (cnt, list) => `<div class="unitH">Wie viele Rechnungen?</div><div class="row">${(list || [10, 20, 30]).map(c => `<button class="${c === cnt ? 'co' : 'sec'}" data-c="${c}">${c}</button>`).join('')}</div>`;
  const chk = (n, on) => `<label class="chk"><input type="checkbox" data-m="${n}" ${on ? 'checked' : ''}>${ICON[GUARD[n].t]} ${n}er</label>`;
  const go = `<div class="row" style="margin-top:14px"><button id="mixGo" style="flex:1">Los geht's!</button></div><div class="fb bad" id="mixFb"></div>`;
  let cnt = 10, art = '';
  if (tab === 'mix') {
    const sel = new Set((store.mix && store.mix.r ? store.mix.r : act.filter(n => built(n))).filter(n => active(n)));
    cnt = store.mix && store.mix.c || 10;
    const small = act.filter(n => n <= 10), big = act.filter(n => n > 10);
    h += `<p class="mut sm">Kreuze die Reihen an, die du zusammen üben willst. Die Rechnungen kommen gemischt. Wenn du Mühe hast, hilft dir das Punktfeld.</p>
    <div class="row" style="margin:6px 0"><button class="sec" data-q="all">Alle</button>${small.length && big.length ? '<button class="sec" data-q="small">Kleines 1×1</button><button class="sec" data-q="big">Grosses 1×1</button>' : ''}<button class="sec" data-q="hard">7er und 8er</button><button class="sec" data-q="weak">Meine wackligen</button><button class="sec" data-q="none">Keine</button></div>`;
    if (small.length) h += `<div class="unitH">Kleines Einmaleins</div><div class="chks">${small.map(n => chk(n, sel.has(n))).join('')}</div>`;
    if (big.length) h += `<div class="unitH">Grosses Einmaleins</div><div class="chks">${big.map(n => chk(n, sel.has(n))).join('')}</div>`;
    h += cntRow(cnt) + go;
  } else if (tab === 'knack') {
    const avail = HARD.filter(n => active(n));
    const prev = store.knack && store.knack.r ? store.knack.r.filter(n => avail.includes(n)) : [];
    const sel = new Set(prev.length ? prev : avail.filter(n => n === 7 || n === 8).length ? avail.filter(n => n === 7 || n === 8) : avail.slice(0, 2));
    cnt = store.knack && store.knack.c || 10;
    h += `<p class="mut sm">Hier kommen nur die <b>harten Rechnungen</b>, zum Beispiel 7 ${DOT} 8 oder 6 ${DOT} 9. Was du schon sicher kannst, kommt selten. Was noch wackelt, kommt öfter, bis du es geknackt hast.</p>`;
    if (avail.length) {
      h += `<div class="unitH">Welche schwierigen Reihen?</div><div class="chks">${avail.map(n => chk(n, sel.has(n))).join('')}</div>`;
      h += `<div class="unitH">Dein Stand bei den harten Rechnungen</div><div class="col" style="gap:4px">${avail.map(n => `<div class="row" style="gap:4px"><b style="width:44px">${n}er</b>${cellsHtml(n, [3, 4, 5, 6, 7, 8, 9])}</div>`).join('')}</div><div class="sm mut" style="margin-top:4px">grün sicher · gelb wird besser · rot noch üben · dunkel noch nicht gerechnet</div>`;
    } else h += `<p>Deine Lehrperson hat im Moment keine der schwierigen Reihen (3, 4, 6, 7, 8, 9) freigegeben. Du kannst aber deine wackligen Rechnungen üben.</p>`;
    h += `<label class="chk" style="margin-top:10px"><input type="checkbox" id="kWeak" ${!store.knack || store.knack.weak !== false ? 'checked' : ''}> Meine wackligen Rechnungen aus allen Reihen dazunehmen</label>`;
    h += cntRow(cnt) + go;
  } else if (tab === 'tempo') {
    const tb = store.tb || {}, small = act.filter(n => n <= 10), big = act.filter(n => n > 10);
    const tbtn = key => `<button data-t="${key}"><span class="n">${typeof key === 'number' ? ICON[GUARD[key].t] + ' ' + key + 'er' : key === 'k' ? '🎲 Kleines 1×1' : '🎲 Grosses 1×1'}</span><span class="sm">${tb[key] ? '🏆 ' + fmtS(tb[key]) + ' s' : 'noch keine Zeit'}</span></button>`;
    h += `<p class="mut sm">10 Rechnungen, so schnell du kannst. Jeder Fehler gibt 5 Sekunden dazu. Du misst dich nur mit dir selbst: Schlägst du deinen eigenen Rekord?</p>`;
    if (small.length) h += `<div class="unitH">Kleines Einmaleins</div><div class="isl">${small.map(tbtn).join('')}${small.length > 1 ? tbtn('k') : ''}</div>`;
    if (big.length) h += `<div class="unitH">Grosses Einmaleins</div><div class="isl">${big.map(tbtn).join('')}${big.length > 1 ? tbtn('g') : ''}</div>`;
  } else {
    const avail = act.filter(n => n >= 2 && n <= 10), big = act.filter(n => n > 10);
    const prev = store.teil && store.teil.r ? store.teil.r.filter(n => act.includes(n)) : [];
    const sel = new Set(prev.length ? prev : avail.filter(n => built(n)).length ? avail.filter(n => built(n)) : avail.slice(0, 3));
    cnt = store.teil && store.teil.c || 10; art = store.teil && store.teil.a || 'teil'; if (!restOk()) art = 'teil';
    h += `<p class="mut sm">Teilen ist die Umkehrung vom Malrechnen: 42 : 7 = 6, weil 6 ${DOT} 7 = 42.${restOk() ? ' Beim <b>Teilen mit Rest</b> geht es nicht ganz auf: 38 : 7 = 5 Rest 3, weil 5 ' + DOT + ' 7 = 35 und noch 3 übrig bleiben.' : ''}</p>`;
    h += `<div class="unitH">Was willst du üben?</div><div class="row">${[['teil', 'Teilen (geht auf)'], ['rest', 'Teilen mit Rest'], ['teilrest', 'Beides gemischt']].map(([a, t]) => `<button class="${a === art ? 'co' : 'sec'}" data-a="${a}" ${a !== 'teil' && !restOk() ? 'disabled' : ''}>${t}</button>`).join('')}</div>${restOk() ? '' : '<p class="sm mut">Teilen mit Rest gibt es ab der 4. Klasse. Deine Lehrperson kann es freischalten.</p>'}`;
    h += `<div class="unitH">Welche Reihen?</div><div class="chks">${avail.concat(big).map(n => chk(n, sel.has(n))).join('')}</div><p class="sm mut">Beim grossen Einmaleins gibt es nur Teilen ohne Rest.</p>`;
    h += cntRow(cnt, [10, 20]) + go;
  }
  panel(h);
  const P = $('#pCard'), boxes = () => [...P.querySelectorAll('[data-m]')];
  P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openMix(b.dataset.tab));
  let c = cnt;
  P.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { sClick(); c = +b.dataset.c; P.querySelectorAll('[data-c]').forEach(x => x.className = +x.dataset.c === c ? 'co' : 'sec'); });
  P.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sClick(); art = b.dataset.a; P.querySelectorAll('[data-a]').forEach(x => x.className = x.dataset.a === art ? 'co' : 'sec'); });
  P.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    sClick(); const q = b.dataset.q; const weak = q === 'weak' ? act.slice().sort((a, b2) => level(a) - level(b2)).slice(0, 3) : [];
    boxes().forEach(x => { const n = +x.dataset.m; x.checked = q === 'all' || (q === 'small' && n <= 10) || (q === 'big' && n > 10) || (q === 'hard' && (n === 7 || n === 8)) || weak.includes(n); });
  });
  P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sClick(); const k = b.dataset.t; showScr('panel', false); UI = null; startTempo(/^\d+$/.test(k) ? +k : k); });
  const goB = $('#mixGo'); if (!goB) return;
  goB.onclick = () => {
    const r = boxes().filter(x => x.checked).map(x => +x.dataset.m);
    if (tab === 'knack') {
      const cfg = { r, c, weak: $('#kWeak').checked };
      if (!knackFacts(cfg).length) { $('#mixFb').textContent = r.length ? 'Keine Rechnungen gefunden.' : 'Kreuze eine Reihe an oder nimm deine wackligen Rechnungen dazu.'; return; }
      store.knack = cfg; save(); showScr('panel', false); UI = null; startKnack(cfg); return;
    }
    if (!r.length) { $('#mixFb').textContent = 'Kreuze mindestens eine Reihe an.'; return; }
    if (tab === 'teilen') { store.teil = { r, c, a: art }; save(); MIXART = art; }
    else { store.mix = { r, c }; save(); MIXART = ''; }
    MIXPOOL = r; MIXN = c; showScr('panel', false); UI = null; startSession(0, 'mix');
  };
}

/* =================== Reihen-Lauf =================== */
let LAUF = null;
function startLauf(n) {
  const p = iPos(n), vals = []; for (let j = 1; j <= 10; j++) vals.push(j * n);
  const dis = new Set(); let guard = 0;
  while (dis.size < 5 && guard++ < 200) { const v = n * (1 + rnd(10)) + pick([-1, 1, 2, -2, n > 4 ? 3 : 1]) * (n > 10 ? pick([1, 2, 10]) : 1); if (v > 0 && v % n !== 0) dis.add(v); }
  const all = vals.concat([...dis]); shuffle(all);
  const bubbles = []; const used = [];
  all.forEach((v, i) => {
    let x, z, tries = 0; do { const a = Math.random() * Math.PI * 2, d = 2 + Math.random() * 3.3; x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; tries++; } while (tries < 60 && (used.some(u => Math.hypot(u.x - x, u.z - z) < 1.5) || colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .9)));
    used.push({ x, z });
    const g = new THREE.Group(); g.position.set(x, TOP + 1, z);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#fff3a0', transparent: true, opacity: .55, depthWrite: false })); gl.scale.set(2.1, 2.1, 1); gl.renderOrder = 1; g.add(gl);
    const sp = numSprite(v, pick(['#ffd166', '#9be7ff', '#ffadc6', '#b9f6a8', '#e0c3ff'])); sp.renderOrder = 2; g.add(sp);
    W.scene.add(g); bubbles.push({ v, g, x, z, ph: Math.random() * 6, shake: 0, alive: true });
  });
  LAUF = { n, bubbles, got: [], next: n, t0: performance.now(), errs: 0, cool: 0 };
  hud(); toast(`Lauf durch die Zahlen der ${n}er-Reihe: zuerst ${n}, dann ${2 * n} …`);
}
function tickLauf(dt) {
  const L = LAUF; if (!L || UI) return; const p = iPos(L.n);
  L.cool = Math.max(0, L.cool - dt);
  for (const b of L.bubbles) {
    if (!b.alive) { b.g.scale.multiplyScalar(.85); b.g.position.y += dt * 3; if (b.g.scale.x < .05) { W.scene.remove(b.g); b.gone = true; } continue; }
    b.ph += dt * 2; b.g.position.y = TOP + 1 + Math.sin(b.ph) * .15; if (b.shake > 0) { b.shake -= dt; b.g.position.x = b.x + Math.sin(b.shake * 50) * .15; } else b.g.position.x = b.x;
    if (L.cool <= 0 && !UI && Math.hypot(P.x - b.x, P.z - b.z) < 1) {
      if (b.v === L.next) { b.alive = false; L.got.push(b.v); L.next += L.n; sPop(); if (L.got.length === 10) { finishLauf(); return; } hud(); }
      else { b.shake = .5; L.cool = .9; L.errs++; sBad(); toast(b.v % L.n ? `${b.v} gehört nicht zur ${L.n}er-Reihe.` : (L.got.length ? `${b.v} kommt später. Was kommt nach ${L.got[L.got.length - 1]}?` : `${b.v} kommt später. Beginne mit ${L.n}.`)); }
    }
  }
  if (Math.hypot(P.x - p.x, P.z - p.z) > ISL_R + 2.5) { endLauf(); toast('Der Reihen-Lauf ist abgebrochen. Sprich nochmals mit dem Tier.'); }
}
function endLauf() { if (!LAUF) return; for (const b of LAUF.bubbles) if (!b.gone) W.scene.remove(b.g); LAUF = null; hud(); }
function finishLauf() {
  const L = LAUF, secs = Math.round((performance.now() - L.t0) / 1000); endLauf();
  const G = GUARD[L.n];
  const got = addStar(L.n, 2, `Reihen-Lauf geschafft!`);
  say(G.n, ICON[G.t], `Super! Du hast die ganze <b>${L.n}er-Reihe</b> gesammelt: ${Array.from({ length: 10 }, (_, i) => (i + 1) * L.n).join(', ')}.<br>Zeit: ${secs} Sekunden${L.errs ? `, ${L.errs} Mal daneben` : ', ohne Fehler'}.${got ? '' : ' (Den Stern hast du schon.)'}`, [['Weiter']]);
}

/* =================== Konfetti =================== */
const CF = { parts: [], cv: $('#confetti') };
function confetti() {
  const cv = CF.cv; cv.width = innerWidth; cv.height = innerHeight; const cols = ['#ffc93c', '#ff7a59', '#4aa3ff', '#7be08f', '#b46be0'];
  for (let i = 0; i < 120; i++) CF.parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, c: pick(cols), r: Math.random() * 6, life: 2.2 });
}
function tickConfetti(dt) {
  if (!CF.parts.length) return; const g = CF.cv.getContext('2d'); g.clearRect(0, 0, CF.cv.width, CF.cv.height);
  CF.parts = CF.parts.filter(p => (p.life -= dt) > 0);
  for (const p of CF.parts) { p.vy += 25 * dt; p.x += p.vx * dt * 30; p.y += p.vy * dt * 30; p.r += dt * 8; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-5, -3, 10, 6); g.restore(); }
}

/* =================== Hauptschleife =================== */
let last = performance.now(), inGame = false;
/* Ruckelt es bei «automatisch»: zuerst weniger Bildpunkte, dann kleinere Schatten (wird gespeichert) */
const gfxWatch = GP.waechter(() => {
  if (gqPref() !== 'auto') return false;
  if (W.ren.getPixelRatio() > 1) { W.ren.setPixelRatio(1); W.ren.setSize(innerWidth, innerHeight); store.gqDown = 1; save(); return true; }
  if (W.sun.castShadow && W.sun.shadow.mapSize.x > 512) { W.sun.shadow.mapSize.set(512, 512); if (W.sun.shadow.map) { W.sun.shadow.map.dispose(); W.sun.shadow.map = null; } store.gqDown = 2; save(); return true; }
  return false;
});
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now; W.t += dt;
  if (inGame) {
    let ix = 0, iz = 0;
    if (!UI) { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (joy.id !== null) { ix += joy.x; iz += joy.y; } }
    const il = Math.hypot(ix, iz); let sp = 0;
    if (il > .08) {
      const m = Math.min(1, il), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
      const dx = (fx * iz + rx * ix) / il * m, dz = (fz * iz + rz * ix) / il * m; sp = 6.5 * m;
      const nx = P.x + dx * sp * dt, nz = P.z + dz * sp * dt;
      if (!blocked(nx, nz)) { P.x = nx; P.z = nz; }
      else { let moved = false; for (const a of [.35, -.35, .7, -.7, 1.1, -1.1]) { const c = Math.cos(a), s2 = Math.sin(a), k = sp * dt * c, mx = P.x + (dx * c - dz * s2) * k, mz = P.z + (dx * s2 + dz * c) * k; if (!blocked(mx, mz)) { P.x = mx; P.z = mz; moved = true; break; } } if (!moved) sp = 0; }
      const want = Math.atan2(dx, dz); let d = want - P.rot; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; P.rot += d * Math.min(1, dt * 12);
      if (keys.KeyA || keys.ArrowLeft || keys.KeyD || keys.ArrowRight) { if (!(keys.KeyW || keys.ArrowUp || keys.KeyS || keys.ArrowDown)) { } }
    }
    const gy = groundAt(P.x, P.z); if (gy != null) P.y = lerp(P.y, gy, Math.min(1, dt * 14));
    player.g.position.set(P.x, P.y, P.z); player.g.rotation.y = P.rot; animKid(player, sp, dt);
    // Kamera folgt sanft hinter der Figur, wenn man läuft und nicht selbst dreht
    if (sp > .5 && !camDrag && joy.id !== null) { let d = (P.rot + Math.PI) - yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; yaw += d * Math.min(1, dt * .9); }
    const cx = P.x + Math.sin(yaw) * Math.cos(pitch) * camDist, cz = P.z + Math.cos(yaw) * Math.cos(pitch) * camDist, cy = P.y + 1.4 + Math.sin(pitch) * camDist;
    W.cam.position.set(cx, Math.max(cy, .8), cz); W.cam.lookAt(P.x, P.y + 1.3, P.z);
    W.sun.position.set(P.x + 30, 50, P.z + 20); W.sun.target.position.set(P.x, 0, P.z);
    near = UI ? null : findNear(); const a = $('#act'); if (near) { a.textContent = near.txt; a.classList.add('on'); } else a.classList.remove('on');
    tickLauf(dt); tickTask();
  } else {
    const a = W.t * .08; W.cam.position.set(Math.sin(a) * 52, 30, Math.cos(a) * 52); W.cam.lookAt(0, 0, 0);
  }
  // Belebung
  for (let n = 1; n <= 20; n++) {
    const o = W.isl[n]; o.cr.t += dt; const c = o.cr;
    if (o.dance > 0) { o.dance -= dt; c.g.rotation.y += dt * 8; c.body.position.y = Math.abs(Math.sin(c.t * 9)) * .5; }
    else { c.body.position.y = Math.abs(Math.sin(c.t * 2.2)) * (open(n) ? .12 : .03); c.head.rotation.z = Math.sin(c.t * 1.3) * .12; if (inGame && open(n)) { const d = Math.hypot(P.x - o.p.x, P.z - o.p.z); if (d < 9) { const want = Math.atan2(P.x - o.p.x, P.z - o.p.z); let dd = want - c.g.rotation.y; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; c.g.rotation.y += dd * Math.min(1, dt * 3); } } }
    o.flag.rotation.y = Math.sin(W.t * 3 + n) * .2;
    const b = W.br[n]; b.sign.visible = b.head.visible && inGame && (Math.hypot(P.x - b.hx, P.z - b.hz) < 4 || (target && target.x === b.hx && target.z === b.hz)); if (b.head.visible) { b.ring.material.opacity = .5 + Math.sin(W.t * 4) * .3; b.ring.scale.setScalar(1 + Math.sin(W.t * 4) * .06); }
    for (const pl of b.planks) if (pl.userData.drop > 0) { pl.userData.drop = Math.max(0, pl.userData.drop - dt * 2.5); pl.position.y = pl.userData.y + pl.userData.drop * pl.userData.drop * 4; }
  }
  W.mira.t += dt; W.mira.body.rotation.z = Math.sin(W.mira.t * 1.6) * .06;
  if (W.boat) { W.boat.position.y = -.1 + Math.sin(W.t * 1.3) * .08; W.boat.rotation.z = Math.sin(W.t) * .05; }
  if (target && inGame) { W.beacon.visible = true; W.beacon.position.set(target.x, 0, target.z); W.beacon.children[0].material.opacity = .18 + Math.sin(W.t * 3) * .08; } else W.beacon.visible = false;
  if (W.water && W.water.material.userData.update) W.water.material.userData.update(W.t);
  W.sky.userData.update(W.cam, W.t); gfxWatch(dt);
  if (!SPAR && W.water && !GQ.wasser) { const pos = W.water.geometry.attributes.position, a = pos.array, b0 = W.wbase; for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(b0[i] * .15 + W.t * 1.2) * .12 + Math.cos(b0[i + 2] * .12 + W.t) * .1; pos.needsUpdate = true; }
  tickConfetti(dt);
  W.ren.render(W.scene, W.cam);
}

/* =================== Panels =================== */
function panel(html) { UI = 'panel'; $('#pCard').innerHTML = html; showScr('panel', true); const x = $('#pCard .x'); if (x) x.onclick = () => { sClick(); closePanel(); }; }
function closePanel() { showScr('panel', false); UI = null; if (!inGame) showScr('title', true); }
function stars(n) { const s = starsOf(n); return '★'.repeat(s) + '☆'.repeat(3 - s); }
function openMap() {
  sClick(); let h = `<button class="sec x">✕</button><h2>🗺️ Karte von Malmeer</h2><p class="mut sm">Tippe auf eine Insel, um hinzugehen. Graue Inseln sind noch nicht erreichbar.</p>
  <div class="row"><button id="mHub">⚓ Zum Hafen</button><button class="sec" id="mLight">⚡ Zum Blitz-Turm</button></div>`;
  for (const [t, a, b] of [['Kleines Einmaleins', 1, 10], ['Grosses Einmaleins', 11, 20]]) {
    const list = []; for (let n = a; n <= b; n++) if (active(n)) list.push(n); if (!list.length) continue;
    h += `<div class="unitH">${t}</div><div class="isl">` + list.map(n => { const can = open(n) || W.br[n].head.visible; return `<button data-n="${n}" class="${can ? '' : 'off'}"><span class="n">${ICON[GUARD[n].t]} ${n}er</span><span class="sm">${open(n) ? GUARD[n].n : built(n) ? '' : (store.br[n] || 0) + '/' + PLANKS + ' Bretter'}</span><span class="st">${stars(n)}</span></button>`; }).join('') + '</div>';
  }
  panel(h);
  const go = (x, z) => { P.x = x; P.z = z; P.y = groundAt(x, z) || TOP; closePanel(); endLauf(); };
  $('#mHub').onclick = () => go(0, 2); $('#mLight').onclick = () => go(W.light.x + 2, W.light.z + 2);
  $('#pCard').querySelectorAll('.isl button').forEach(b => b.onclick = () => {
    const n = +b.dataset.n; sClick();
    if (open(n)) { const p = iPos(n), S = W.br[n].S; go(p.x - S.ux * 3, p.z - S.uz * 3); yaw = Math.atan2(-S.ux, -S.uz); }
    else if (W.br[n].head.visible) { const o = W.br[n], S = o.S; go(o.hx - S.ux * 1.6, o.hz - S.uz * 1.6); yaw = Math.atan2(-S.ux, -S.uz); }
    else toast(n > 10 && !open(n - 10) ? `Baue zuerst die ${n - 10}er-Brücke.` : 'Diese Insel ist noch nicht erreichbar.');
  });
}
function openTafel() {
  sClick();
  const grid = (a, b) => { let h = `<div class="tafel"><div class="h">${DOT}</div>`; for (let n = a; n <= b; n++) h += `<div class="h">${n}</div>`; for (let k = 1; k <= 10; k++) { h += `<div class="h">${k}</div>`; for (let n = a; n <= b; n++) { const bx = box(n, k); h += `<div class="${bx < 0 ? '' : 'b' + bx}" title="${k} ${DOT} ${n} = ${k * n}">${bx >= 3 ? k * n : ''}</div>`; } } return h + '</div>'; };
  let h = `<button class="sec x">✕</button><h2>🧮 Meine Einmaleins-Tafel</h2><div class="legend"><span><i style="background:#1f8a4a"></i>sicher</span><span><i style="background:#4f7d24"></i>gut</span><span><i style="background:#8a6a12"></i>wird besser</span><span><i style="background:#7a3328"></i>noch üben</span><span><i style="background:#0f4a57"></i>noch nicht gerechnet</span></div>
  <p class="sm mut">Jede Zeile ist «mal 1» bis «mal 10», jede Spalte eine Reihe. Sichere Felder zeigen das Ergebnis.</p>`;
  h += '<div class="unitH">Kleines Einmaleins</div>' + grid(1, 10);
  let anyBig = false; for (let n = 11; n <= 20; n++) if (active(n) || seenReihe(n)) anyBig = true;
  if (anyBig) h += '<div class="unitH">Grosses Einmaleins</div>' + grid(11, 20);
  h += `<p>⭐ Sterne: <b>${totalStars()}</b> · ⚡ Blitz-Rekord: <b>${store.rec || 0}</b>${store.dr && store.dr[1] ? ` · ➗ Teilen mit Rest: <b>${store.dr[0]} von ${store.dr[1]}</b> richtig` : ''}</p>`;
  const tb = Object.entries(store.tb || {}).sort((a, b) => (+a[0] || 99) - (+b[0] || 99));
  if (tb.length) h += `<div class="unitH">⏱️ Meine Tempo-Rekorde</div><div class="row" style="gap:6px">${tb.map(([k, v]) => `<span class="pill">${tempoName(k)}: <b>${fmtS(v)} s</b></span>`).join('')}</div>`;
  h += `<div class="row" style="margin-top:12px"><button class="sec" id="tfKnack">🔥 Knacknüsse üben</button><button class="sec" id="tfTempo">⏱️ Tempo-Runde</button></div>`;
  panel(h);
  $('#tfKnack').onclick = () => openMix('knack'); $('#tfTempo').onclick = () => openMix('tempo');
}
function qrSvg(t) { if (typeof qrcode !== 'function' || !t) return ''; try { const q = qrcode(0, t.length > 300 ? 'L' : 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { return ''; } }
function openMenu(tab) {
  sClick(); tab = tab || 'ich';
  const tabs = [['ich', '🙂 Ich'], ['code', '📤 Code für die Lehrperson'], ['klasse', '🔑 Klassen-Code'], ['opt', '⚙️ Einstellungen']];
  let h = `<button class="sec x">✕</button><h2>Menü</h2><div class="row" style="margin:10px 0">${tabs.map(([k, t]) => `<button class="${k === tab ? 'co' : 'sec'}" data-tab="${k}">${t}</button>`).join('')}</div>`;
  if (tab === 'ich') {
    const ts = totalStars();
    h += `<div class="col"><label>Name<input id="mName" maxlength="20" value="${esc(store.name)}"></label><div>Kleidung (neue Kleider gibt es für Sterne):</div><div class="looks">` +
      LOOKS.map((L, i) => `<button data-look="${i}" class="${i === store.look ? 'cur' : ''}" ${ts >= L.at ? '' : 'disabled'} style="background:${L.shirt};color:${L.shirt === '#ffc93c' || L.shirt === '#e0a800' ? '#3a2600' : '#fff'}">${ts >= L.at ? L.n : '🔒 ' + L.at + '⭐'}</button>`).join('') + `</div><p>⭐ ${ts} Sterne · 🪵 ${$('#hPl').textContent} Bretter · ⚡ Rekord ${store.rec || 0}</p><button class="sec" id="mHelp">Wie geht das Spiel?</button></div>`;
  } else if (tab === 'code') {
    const c = myCode(); h += `<p>Zeige diesen Code deiner Lehrperson. Sie sieht dann, welche Reihen du schon gut kannst.</p><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(c)}</div><div style="flex:1;min-width:200px"><div class="code" id="mCode">${esc(c)}</div><div class="row" style="margin-top:8px"><button id="mCopy">Kopieren</button></div></div></div>`;
  } else if (tab === 'klasse') {
    const c = cls(); const list = []; for (let n = 1; n <= 20; n++) if (c.mask & (1 << (n - 1))) list.push(n);
    h += `<p>Im Moment offen: <b>${list.join(', ')}</b>${c.fl.includes('T') ? ' · mit Teilen' : ''}${c.fl.includes('L') ? ' · mit Lücken' : ''}${c.fl.includes('Z') ? ' · Meister-Probe mit Zeit' : ''}${c.fl.includes('R') ? ' · Teilen mit Rest' : ''}</p><p>Hat dir deine Lehrperson einen Klassen-Code gegeben? Tippe ihn hier ein:</p><div class="row"><input id="mCls" placeholder="EM-…" style="flex:1;min-width:160px"><button id="mClsOk">Übernehmen</button></div><div class="fb" id="mClsFb"></div>`;
  } else {
    h += `<div class="col"><label class="chk"><input type="checkbox" id="oTon" ${store.ton ? 'checked' : ''}> Töne</label><label class="chk">Grafik: <select id="oGq" style="font:inherit;padding:6px 10px;border-radius:10px;margin-left:8px">${[['auto', 'Automatisch (empfohlen)'], ['hoch', 'Hoch'], ['mittel', 'Mittel (für Tablet und Handy)'], ['einfach', 'Einfach (für langsame Geräte)']].map(([v, t]) => `<option value="${v}" ${gqPref() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="sm mut">Im Moment: ${GQ.stufe}. Eine Änderung lädt das Spiel neu, dein Spielstand bleibt.</span><button class="co" id="oReset">Spielstand löschen und neu beginnen</button></div>`;
  }
  panel(h);
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openMenu(b.dataset.tab));
  if (tab === 'ich') {
    $('#mName').oninput = e => { store.name = e.target.value.trim().slice(0, 20); save(); drawBoard(); };
    $('#pCard').querySelectorAll('[data-look]').forEach(b => b.onclick = () => { store.look = +b.dataset.look; save(); makePlayer(); openMenu('ich'); });
    $('#mHelp').onclick = () => { closePanel(); helpGame(); };
  }
  if (tab === 'code') $('#mCopy').onclick = () => { copy($('#mCode').textContent); toast('Kopiert!'); };
  if (tab === 'klasse') $('#mClsOk').onclick = () => { const r = readCls($('#mCls').value); if (!r) { $('#mClsFb').className = 'fb bad'; $('#mClsFb').textContent = 'Dieser Code stimmt nicht. Prüfe ihn nochmals.'; return; } applyCls(r); $('#mClsFb').className = 'fb ok'; $('#mClsFb').textContent = 'Übernommen!'; setTimeout(() => openMenu('klasse'), 700); };
  if (tab === 'opt') {
    $('#oTon').onchange = e => { store.ton = e.target.checked; save(); };
    $('#oGq').onchange = e => { store.gq = e.target.value; store.spar = null; store.gqDown = 0; save(); location.reload(); };
    $('#oReset').onclick = () => say('Neu beginnen?', '⚠️', 'Alle Bretter, Sterne und dein Lernstand werden gelöscht. Der Klassen-Code bleibt.', [['Ja, löschen', () => { const c = store.cls; localStorage.removeItem(KEY); store = { name: '', look: 0, f: {}, br: {}, st: {}, rec: 0, intro: false, cls: c, ton: true, spar: store.spar, gq: store.gq, seenBig: false, tb: {}, th: {}, bh: [], dr: [0, 0] }; save(); location.reload(); }, 'co'], ['Abbrechen', null, 'sec']]);
  }
}
function copy(t) { try { navigator.clipboard.writeText(t); } catch (e) { } }
function applyCls(r) { store.cls = r; save(); if (W.scene) updAll(); titleInfo(); }

/* =================== Lehrperson =================== */
function openTeacher(tab) {
  sClick(); tab = tab || 'set'; showScr('title', false);
  let h = `<button class="sec x">✕</button><h2>👩‍🏫 Für die Lehrperson</h2><div class="row" style="margin:10px 0"><button class="${tab === 'set' ? 'co' : 'sec'}" data-tab="set">Reihen freigeben</button><button class="${tab === 'cls' ? 'co' : 'sec'}" data-tab="cls">Klassenübersicht</button><button class="${tab === 'info' ? 'co' : 'sec'}" data-tab="info">So funktioniert es</button></div>`;
  if (tab === 'set') {
    const box = n => `<label class="chk"><input type="checkbox" data-r="${n}" ${teach.mask & (1 << (n - 1)) ? 'checked' : ''}>${n}er</label>`;
    h += `<p class="sm mut">Wähle die Reihen, die die Kinder üben sollen. Daraus entsteht ein Link, ein QR-Code und ein Klassen-Code. Die Kinder öffnen den Link einmal (oder tippen den Code im Menü ein).</p>
    <div class="unitH">Kleines Einmaleins <button class="sec" data-all="1" style="min-height:34px;padding:4px 10px;font-size:14px">alle</button> <button class="sec" data-none="1" style="min-height:34px;padding:4px 10px;font-size:14px">keine</button></div><div class="chks">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(box).join('')}</div>
    <div class="unitH">Grosses Einmaleins <button class="sec" data-all="11" style="min-height:34px;padding:4px 10px;font-size:14px">alle</button> <button class="sec" data-none="11" style="min-height:34px;padding:4px 10px;font-size:14px">keine</button></div><div class="chks">${[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(box).join('')}</div>
    <p class="sm mut">Zum grossen Einmaleins: Die Insel der 13er-Reihe liegt hinter der 3er-Insel (13 = 10 + 3). Ist die 3er-Reihe nicht freigegeben, steht dorthin ein fertiger Steg.</p>
    <div class="unitH">Aufgabenarten</div>
    <label class="chk"><input type="checkbox" id="fT" ${teach.fl.includes('T') ? 'checked' : ''}> Umkehraufgaben mit Teilen (z. B. 42 : 7 = ?)</label>
    <label class="chk"><input type="checkbox" id="fL" ${teach.fl.includes('L') ? 'checked' : ''}> Lückenaufgaben (z. B. ? ${DOT} 7 = 42)</label>
    <label class="chk"><input type="checkbox" id="fZ" ${teach.fl.includes('Z') ? 'checked' : ''}> Meister-Probe mit Zeitlimit (10 s pro Aufgabe, grosses 1×1: 20 s)</label>
    <label class="chk"><input type="checkbox" id="fR" ${teach.fl.includes('R') ? 'checked' : ''}> Teilen mit Rest, Erweiterung 4. Klasse (z. B. 38 : 7 = 5 Rest 3). Kommt beim Üben dazu und im Bereich «➗ Teilen».</label>
    <div id="tOut"></div>`;
  } else if (tab === 'cls') {
    h += `<p class="sm mut">Die Kinder zeigen im Menü unter «Code für die Lehrperson» ihren Punkte-Code (EP1.…). Füge die Codes hier ein, einen pro Zeile, scanne den QR-Code oder lies Screenshots ein (Knopf «Screenshot einfügen», Bild hierher ziehen oder mit Ctrl+V / Cmd+V einfügen). Die Übersicht bleibt auf diesem Gerät gespeichert. Neuere Codes desselben Kindes ersetzen ältere.</p>
    <textarea id="tCodes" rows="3" placeholder="EP1.…"></textarea><div class="row" style="margin-top:8px"><button id="tAdd">Einlesen</button><button class="sec" id="tScan">📷 QR scannen</button><button class="sec" id="tBild">🖼️ Screenshot einfügen</button><button class="sec" id="tClear">Übersicht leeren</button></div><div class="fb" id="tFb2"></div><video id="scVid" playsinline muted></video><div class="tscroll" id="tTable"></div>`;
  } else {
    h += `<div class="col" style="font-weight:600">
    <p><b>Ziel:</b> Die Kinder automatisieren das kleine Einmaleins (1–10) und, wenn freigegeben, das grosse Einmaleins (11–20 mal 1–10), inklusive Umkehr- und Lückenaufgaben.</p>
    <p><b>Ablauf:</b> Jede Reihe ist eine Insel. Für die Brücke braucht es 12 richtige Rechnungen (1. Stern). Auf der Insel folgen der Reihen-Lauf (Vielfache der Reihe nach einsammeln, 2. Stern) und die Meister-Probe (10 Aufgaben ohne Hilfe, mindestens 9 richtig, 3. Stern). Im Blitz-Turm rechnen die Kinder 60 Sekunden gemischt.</p>
    <p><b>Üben (🎯):</b> Neben dem gemischten Üben mehrerer Reihen gibt es drei Bereiche. <b>🔥 Knacknüsse</b> übt gezielt die harten Rechnungen (mal 3 bis mal 9 der 3er-, 4er-, 6er-, 7er-, 8er- und 9er-Reihe, voreingestellt 7er und 8er) und auf Wunsch die wackligen Rechnungen des Kindes. Was sicher sitzt, kommt selten. <b>⏱️ Tempo-Runden</b>: 10 Rechnungen einer Reihe auf Zeit, jeder Fehler gibt 5 Sekunden dazu. Jedes Kind misst sich nur mit seiner eigenen Bestzeit, es gibt keine Rangliste. <b>➗ Teilen</b>: Teilen ohne Rest und, wenn freigegeben, Teilen mit Rest (4. Klasse). Teilen mit Rest wird separat gezählt und verändert den Lernstand der Malrechnungen nicht.</p>
    <p><b>Hilfe bei Fehlern:</b> Beim ersten Fehler kommt ein kurzer Tipp (Kernaufgabe, Tauschaufgabe, Nachbaraufgabe). Beim zweiten Fehler erklärt das Spiel die Aufgabe am Punktfeld (z. B. 7 ${DOT} 8 = 5 ${DOT} 8 + 2 ${DOT} 8; beim grossen 1×1: 6 ${DOT} 14 = 6 ${DOT} 10 + 6 ${DOT} 4). Diese Aufgabe kommt drei Rechnungen später nochmals.</p>
    <p><b>Lernstand:</b> Jede Rechnung hat eine Kiste von 0 bis 4. Schnell und richtig ohne Hilfe bringt sie eine Kiste weiter, ein Fehler zurück auf 0. Schwache Rechnungen kommen öfter. Die Tafel zeigt dem Kind, was sicher ist.</p>
    <p><b>Datenschutz:</b> Alles bleibt im Browser des Kindes. Es gibt keinen Server und keine Anmeldung. Die Lehrperson sieht den Stand nur über den Punkte-Code, den das Kind zeigt.</p></div>`;
  }
  panel(h);
  $('#pCard').querySelector('.x').onclick = () => { sClick(); closePanel(); };
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { stopScan(); openTeacher(b.dataset.tab); });
  if (tab === 'set') {
    const out = () => {
      let m = 0; $('#pCard').querySelectorAll('[data-r]').forEach(c => { if (c.checked) m |= 1 << (+c.dataset.r - 1); });
      const fl = ($('#fT').checked ? 'T' : '') + ($('#fL').checked ? 'L' : '') + ($('#fZ').checked ? 'Z' : '') + ($('#fR').checked ? 'R' : '');
      teach.mask = m; teach.fl = fl; saveT();
      if (!m) { $('#tOut').innerHTML = '<p class="fb bad">Wähle mindestens eine Reihe.</p>'; return; }
      const code = makeCls(m, fl), link = location.href.split('?')[0].split('#')[0] + '?k=' + code;
      $('#tOut').innerHTML = `<div class="unitH">Für die Kinder</div><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(link)}</div><div class="col" style="flex:1;min-width:220px"><div>Link:</div><div class="code" id="tLink">${esc(link)}</div><div>Klassen-Code:</div><div class="code" id="tCode">${code}</div><div class="row"><button id="tCopyL">Link kopieren</button><button class="sec" id="tMine">Auf diesem Gerät verwenden</button></div></div></div>`;
      $('#tCopyL').onclick = () => { copy(link); toast('Link kopiert'); };
      $('#tMine').onclick = () => { applyCls({ mask: m, fl }); toast('Auf diesem Gerät übernommen'); };
    };
    $('#pCard').querySelectorAll('input[type=checkbox]').forEach(c => c.onchange = out);
    $('#pCard').querySelectorAll('[data-all],[data-none]').forEach(b => b.onclick = () => { const a = +(b.dataset.all || b.dataset.none), on = !!b.dataset.all; for (let n = a; n < a + 10; n++) $(`[data-r="${n}"]`).checked = on; out(); });
    out();
  }
  if (tab === 'cls') {
    renderClass();
    $('#tAdd').onclick = () => { const r = addCodes($('#tCodes').value); $('#tFb2').className = 'fb ' + (r.bad ? 'bad' : 'ok'); $('#tFb2').textContent = `${r.ok} Code(s) eingelesen` + (r.bad ? `, ${r.bad} ungültig` : ''); $('#tCodes').value = ''; renderClass(); };
    $('#tClear').onclick = () => say('Übersicht leeren?', '⚠️', 'Alle eingelesenen Codes auf diesem Gerät werden gelöscht.', [['Ja, leeren', () => { teach.codes = {}; saveT(); openTeacher('cls'); }, 'co'], ['Abbrechen', () => openTeacher('cls'), 'sec']]);
    $('#tScan').onclick = startScan;
    if (window.BildImport) BildImport.binden({
      knopf: $('#tBild'), bereich: $('#tCodes').parentNode,
      melden: (t, gut) => { $('#tFb2').className = 'fb ' + (gut ? 'ok' : 'bad'); $('#tFb2').textContent = t; },
      einlesen: texte => { const namen = []; let falsch = 0; texte.forEach(t => { const k = readKid(t.trim()); if (k && addCodes(t.trim()).ok) namen.push(k.n); else falsch++; }); renderClass(); return { namen, falsch }; }
    });
  }
}
function addCodes(txt) { let ok = 0, bad = 0; for (const line of String(txt).split(/\s+/)) { if (!line.trim()) continue; const k = readKid(line); if (k) { teach.codes[k.n.toLowerCase()] = k; ok++; } else bad++; } saveT(); return { ok, bad }; }
function renderClass() {
  const list = Object.values(teach.codes).sort((a, b) => a.n.localeCompare(b.n)); const e = $('#tTable'); if (!e) return;
  if (!list.length) { e.innerHTML = '<p class="mut">Noch keine Codes eingelesen.</p>'; return; }
  const cols = []; for (let n = 1; n <= 20; n++) if ((teach.mask & (1 << (n - 1))) || list.some(o => o.lv[n - 1] !== '-')) cols.push(n);
  const col = v => v === '-' ? '#0f4a57' : +v >= 7 ? '#1f8a4a' : +v >= 5 ? '#4f7d24' : +v >= 3 ? '#8a6a12' : '#7a3328';
  const anyTb = list.some(o => o.tb && Object.keys(o.tb).length), anyDr = list.some(o => o.dr);
  const tbTxt = o => Object.entries(o.tb || {}).sort((a, b) => (+a[0] || 99) - (+b[0] || 99)).map(([k, v]) => `${k === 'k' ? 'klein' : k === 'g' ? 'gross' : k + 'er'} ${fmtS(v)}`).join(', ');
  let h = `<table class="t"><thead><tr><th>Name</th>${cols.map(n => `<th>${n}</th>`).join('')}<th>⭐</th><th>⚡</th>${anyTb ? '<th title="Tempo-Bestzeiten in Sekunden für 10 Rechnungen">⏱️</th>' : ''}${anyDr ? '<th title="Teilen mit Rest: richtig von gerechnet">➗ R</th>' : ''}<th style="text-align:left">Wackelt noch</th></tr></thead><tbody>`;
  for (const o of list) {
    let st = 0; for (const c of o.st) st += [0, 1, 1, 2, 1, 2, 2, 3][+c] || 0;
    h += `<tr><td><b>${esc(o.n)}</b></td>${cols.map(n => { const v = o.lv[n - 1], s = +o.st[n - 1] || 0; return `<td title="${n}er-Reihe: ${v === '-' ? 'noch nicht geübt' : 'Stand ' + v + ' von 9'}, Brücke ${s & 1 ? 'gebaut' : 'offen'}${s & 4 ? ', Meister' : ''}"><span class="cell" style="background:${col(v)}">${s & 4 ? '★' : s & 1 ? '•' : ''}</span></td>`; }).join('')}<td>${st}</td><td>${o.rec}</td>${anyTb ? `<td class="sm" style="white-space:nowrap">${tbTxt(o)}</td>` : ''}${anyDr ? `<td>${o.dr ? o.dr[0] + '/' + o.dr[1] : ''}</td>` : ''}<td style="text-align:left">${esc(o.weak.split(',').filter(Boolean).map(w => w.replace('x', ' · ')).join(', '))}</td></tr>`;
  }
  h += `</tbody></table><p class="sm mut">Farbe: Lernstand der Reihe (grün sicher, hellgrün gut, gelb wird besser, rot üben, dunkel noch nicht geübt). • Brücke gebaut, ★ Meister-Probe bestanden. «Wackelt noch» sind die Rechnungen mit den meisten Fehlern.${anyTb ? ' ⏱️ Tempo-Bestzeiten in Sekunden (10 Rechnungen, klein/gross = gemischt).' : ''}${anyDr ? ' ➗ R: Teilen mit Rest, richtig von gerechnet.' : ''}</p>`;
  e.innerHTML = h;
}
let SCAN = null;
function loadJsQR() { return window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'jsqr.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
async function startScan() {
  const v = $('#scVid'); stopScan();
  try {
    await loadJsQR(); const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    SCAN = { st, last: '' }; v.srcObject = st; v.style.display = 'block'; await v.play(); const cv = document.createElement('canvas');
    SCAN.timer = setInterval(() => { if (!v.videoWidth || !SCAN) return; const k = Math.min(1, 720 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; const g = cv.getContext('2d'); g.drawImage(v, 0, 0, cv.width, cv.height); const r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); if (r && r.data && r.data !== SCAN.last) { SCAN.last = r.data; const a = addCodes(r.data); tone(880, .08); $('#tFb2').className = 'fb ' + (a.ok ? 'ok' : 'bad'); $('#tFb2').textContent = a.ok ? 'Eingelesen: ' + readKid(r.data).n : 'Das ist kein Punkte-Code.'; renderClass(); } }, 300);
  } catch (e) { $('#tFb2').className = 'fb bad'; $('#tFb2').textContent = 'Die Kamera ist hier nicht verfügbar. Kopiere die Codes stattdessen.'; }
}
function stopScan() { if (!SCAN) return; clearInterval(SCAN.timer); SCAN.st.getTracks().forEach(t => t.stop()); SCAN = null; const v = $('#scVid'); if (v) { v.srcObject = null; v.style.display = 'none'; } }

/* =================== Start =================== */
function titleInfo() {
  const c = cls(), list = []; for (let n = 1; n <= 20; n++) if (c.mask & (1 << (n - 1))) list.push(n);
  $('#tInfo').innerHTML = `Offene Reihen: ${list.join(', ')}` + (store.name ? `<br>Spielstand von <b>${esc(store.name)}</b>: ${totalStars()} ⭐` : '');
  $('#bPlay').textContent = store.name ? 'Weiterspielen' : "Los geht's!";
  if (store.name && !$('#tName').value) $('#tName').value = store.name;
}
function startGame() {
  const nm = $('#tName').value.trim().slice(0, 20);
  if (!nm) { $('#tName').focus(); $('#tName').placeholder = 'Bitte zuerst deinen Vornamen eintippen'; $('#tName').style.borderColor = '#ff7a59'; return; }
  store.name = nm; save(); showScr('title', false); $('#hud').classList.add('on'); inGame = true;
  makePlayer(); P.x = 0; P.z = 2; P.y = TOP; P.rot = Math.PI; yaw = 0; updAll();
  if (!store.intro) setTimeout(intro, 500);
}
$('#bPlay').onclick = () => { sClick(); startGame(); };
$('#tName').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
$('#bTeach').onclick = () => LehrerCode.pruefen(() => openTeacher('set'));
$('#bCode').onclick = () => { showScr('title', false); openMenu('klasse'); };
$('#bMap').onclick = () => { if (!UI) openMap(); };
$('#bMix').onclick = () => { if (!UI) openMix(); };
$('#bTafel').onclick = () => { if (!UI) openTafel(); };
$('#bMenu').onclick = () => { if (!UI) openMenu(); };
$('#panel').addEventListener('click', e => { if (e.target.id === 'panel') { stopScan(); closePanel(); } });

// Klassen-Code aus dem Link übernehmen
(function () {
  const q = new URLSearchParams(location.search).get('k'); if (!q) return; const r = readCls(q);
  if (r) { store.cls = r; save(); }
  history.replaceState(null, '', location.pathname);
})();
document.body.appendChild($('#toast')); $('#toast').style.position = 'fixed';
initWorld(); bindPointer(); updAll(); titleInfo(); requestAnimationFrame(loop);
window.MALMEER = { store: () => store, P, startSession, startLauf, startTempo, startKnack, openMix, makeTask, open, makeCls, readCls, myCode, readKid, W, SES: () => SES, LAUF: () => LAUF, groundAt, padKey };
})();
