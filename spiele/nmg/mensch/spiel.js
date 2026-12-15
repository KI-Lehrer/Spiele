/* Expedition Mensch – NMG-Spiel für die 5. und 6. Klasse
   3D-Hologramm eines Körpers (three.js): mit der Nano-Kapsel zu den Organen fliegen,
   Steckbriefe lesen, Quiz lösen, im Nano-Labor Missionen und Experimente (Puls, Atmung, Arm).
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
const TAU = Math.PI * 2;
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
/* Touch-Erkennung (gleich wie in den anderen Spielen): Safari auf dem iPad meldet sich als Mac.
   Darum mehrere Merkmale prüfen und zusätzlich bei der ersten Berührung umschalten. */
const mq = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const IPAD = navigator.maxTouchPoints > 0 && /Macintosh/.test(navigator.userAgent);
let COARSE = IPAD || mq('(pointer:coarse)') || mq('(hover:none) and (any-pointer:coarse)') || ((navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && !mq('(pointer:fine)'));
const setTouch = on => { COARSE = !!on; document.body.classList.toggle('is-touch', COARSE); };
setTouch(COARSE);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (!COARSE) setTouch(true); } else if (e.pointerType === 'mouse' && COARSE && !IPAD && !mq('(any-pointer:coarse)') && !mq('(pointer:coarse)')) setTouch(false); }, { capture: true, passive: true });
addEventListener('touchstart', () => { if (!COARSE) setTouch(true); }, { capture: true, passive: true });
{ const jb = document.getElementById('joyb'); if (jb) new MutationObserver(() => document.body.classList.toggle('joyOn', jb.style.display === 'block')).observe(jb, { attributes: true, attributeFilter: ['style'] }); }

/* =================== Inhalte =================== */
const D = window.MENSCH_DATEN, K = D.STATIONEN, FR = D.F, THEMEN = D.THEMEN, THEMEN2 = D.THEMEN2 || [];
const KB = {}; K.forEach((k, i) => { k.i = i; KB[k.id] = k; });
FR.forEach((q, i) => { q.i = i; });
const TB = {}; THEMEN.concat(THEMEN2).forEach(t => { TB[t.id] = t; });
const LABS = [{ id: 'puls', n: 'Herz und Puls', icon: '💓' }, { id: 'atmung', n: 'Atmen mit dem Zwerchfell', icon: '🌬️' }, { id: 'arm', n: 'Muskeln im Arm', icon: '💪' }];
const MISS = [
  { id: 'nahrung', n: 'Weg der Nahrung', icon: '🍎', t: 'Vom Mund bis zum Ausgang', start: '🍎 Essen', seq: ['Mund', 'Speiseröhre', 'Magen', 'Dünndarm', 'Dickdarm', 'Enddarm und After'], c: ['#ffe7d6', '#e98a6b', '#f4a259', '#f7b7a3', '#d98c7a', '#a86a5a'],
    intro: 'Wohin wandert ein Bissen Apfel? Tippe die Stationen in der richtigen Reihenfolge an.',
    end: 'Im <b>Mund</b> wird gekaut, die <b>Speiseröhre</b> schiebt den Bissen in den <b>Magen</b>. Im <b>Dünndarm</b> gehen die Nährstoffe ins Blut, der <b>Dickdarm</b> holt das Wasser zurück. Der Rest verlässt den Körper durch den <b>After</b>.' },
  { id: 'luft', n: 'Weg der Luft', icon: '🌬️', t: 'Von der Nase bis ins Blut', start: '🌬️ Luft', seq: ['Nase', 'Rachen', 'Luftröhre', 'Bronchien', 'Lungenbläschen', 'Blut'], c: ['#f0b48e', '#e57373', '#b0c4de', '#f28ca0', '#ffb3c6', '#c8102e'],
    intro: 'Du atmest ein. Welchen Weg nimmt der Sauerstoff? Tippe die Stationen der Reihe nach an.',
    end: 'Die Luft strömt durch <b>Nase</b> und <b>Rachen</b> in die <b>Luftröhre</b>. Sie teilt sich in die <b>Bronchien</b>. In den <b>Lungenbläschen</b> geht der Sauerstoff ins <b>Blut</b>.' },
  { id: 'kreislauf', n: 'Der Blutkreislauf', icon: '🔄', t: 'Einmal durch Herz und Lunge', start: '🩸 Blut aus dem Körper (wenig Sauerstoff)', seq: ['Rechte Herzhälfte', 'Lunge', 'Linke Herzhälfte', 'Hauptschlagader', 'Körperzellen'], c: ['#4a6fd6', '#f28ca0', '#e8384f', '#c8102e', '#ffc93c'],
    intro: 'Verbrauchtes Blut kommt aus dem Körper zurück zum Herzen. Wohin fliesst es dann? Tippe die Stationen der Reihe nach an.',
    end: 'Die <b>rechte Herzhälfte</b> pumpt das Blut zur <b>Lunge</b>. Dort holt es Sauerstoff. Die <b>linke Herzhälfte</b> pumpt es durch die <b>Hauptschlagader</b> (Aorta) zu allen <b>Körperzellen</b>. Dann beginnt die Runde von vorn. Eine Runde dauert etwa eine Minute.' },
  { id: 'systeme', n: 'Organe sortieren', icon: '🧺', t: 'Welches Organsystem?' }
];
// Erweiterung (Dezember 2026): nur hinten anhängen, sonst verschieben sich die Bits alter Codes
const LABS2 = [{ id: 'auge', n: 'Das Auge stellt scharf', icon: '👁️' }, { id: 'reaktion', n: 'Reaktion: Sinne und Nerven', icon: '⚡' }];
const MISS2 = [
  { id: 'gelpaar', n: 'Gelenk-Paare', icon: '🔗', t: 'Körper ↔ Alltagsgegenstand' },
  { id: 'notfall', n: 'Nano-Notfall', icon: '🚑', t: 'Verletzungen und Krankheiten erkennen' },
  { id: 'verdau', n: 'Was passiert wo?', icon: '🧭', t: 'Verdauung im Detail' }
];
const LABS_A = LABS.concat(LABS2), MISS_A = MISS.concat(MISS2), THEMEN_A = THEMEN.concat(THEMEN2);
const EXTRA = LABS.concat(MISS, THEMEN, LABS2, MISS2, THEMEN2); // Bits 15 bis 24 (alt) und 25 bis 33 (neu) im Klassen-Code
const NB = K.length, NBIT = NB + EXTRA.length, ALL = 2 ** NBIT - 1, OLDBITS = 25;
// Bits ohne 32-Bit-Grenze (die Maske hat mehr als 31 Bits)
const hasBit = (m, b) => Math.floor(m / 2 ** b) % 2 === 1;
const NEWMASK = (() => { let m = 0; for (let b = OLDBITS; b < NBIT; b++) m += 2 ** b; return m; })();
// Alte Klassen-Codes (ME-…) kennen die neuen Inhalte nicht: diese sind dann offen
const upCls = c => (!c || c.v === 2) ? c : { mask: c.mask % 2 ** OLDBITS + NEWMASK, fl: c.fl || '', v: 2 };
const ORDER = ['herz', 'blut', 'lunge', 'mund', 'magen', 'darm', 'leber', 'nieren', 'gehirn', 'auge', 'ohr', 'nase', 'haut', 'skelett', 'muskeln'];
const GRUPPEN = [['k', 'Herz, Blut und Atmung'], ['v', 'Verdauung und Ausscheidung'], ['n', 'Nerven und Sinne'], ['b', 'Bewegung']];
const CAPS = [{ n: 'Türkis', c: '#3fe0c5', at: 0 }, { n: 'Sonne', c: '#ffd166', at: 2 }, { n: 'Koralle', c: '#ff6b6b', at: 4 }, { n: 'Himmel', c: '#6cb8ff', at: 7 }, { n: 'Lila', c: '#c77dff', at: 11 }, { n: 'Gold', c: '#e0a800', at: 16 }]; // Farben werden mit Sternen freigespielt
const QN = 5, PASS = 4;
const U = 1.5; // Massstab: Körper-Einheiten → Welt

/* =================== Speicher =================== */
const KEY = 'mensch_v1', TKEY = 'mensch_lehrer_v1';
const DEF = { mask: ALL, fl: '', v: 2 };
const fresh = () => ({ name: '', cap: 0, b: {}, q: {}, m: {}, rec: 0, intro: false, cls: null, ton: true });
let store = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') store = Object.assign(store, s); } catch (e) { }
let teach = { mask: DEF.mask, fl: DEF.fl, codes: {} };
try { const s = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (s && s.codes) teach = Object.assign(teach, s); } catch (e) { }
if (store.cls && store.cls.v !== 2) store.cls = upCls(store.cls);
if (teach.v !== 2) { teach.mask = upCls({ mask: teach.mask, fl: teach.fl }).mask; teach.v = 2; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
const saveT = () => { try { localStorage.setItem(TKEY, JSON.stringify(teach)); } catch (e) { } };
const cls = () => store.cls || DEF;
const bitOf = id => KB[id] ? KB[id].i : NB + EXTRA.findIndex(x => x.id === id);
const on = id => hasBit(cls().mask, bitOf(id));
const expert = () => cls().fl.includes('E');
const B = id => store.b[id];
const passed = id => !!(B(id) && B(id).best >= PASS);
const doneX = id => !!store.m[id];
function totalStars() { let t = 0; for (const k of K) if (passed(k.id)) t++; for (const x of EXTRA) if (doneX(x.id)) t++; return t; }
const logCount = () => K.filter(k => B(k.id)).length;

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
const sScan = () => [400, 600, 800].forEach((f, i) => tone(f, .1, 'sine', .05, i * .07));
const sBeat = () => { tone(70, .12, 'sine', .12); tone(60, .14, 'sine', .1, .16); };

/* =================== Codes =================== */
function chk(s) { let h = 11; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2003; return (h % 36).toString(36); }
// Klassen-Code: ME2-<Freigabe-Maske base36>-<E oder 0>-<Prüfzeichen>. E = Expertenfragen.
// Alte Codes ME-… (vor Dezember 2026) gelten weiter: die neuen Inhalte sind dann offen.
function makeCls(mask, fl) { const p = mask.toString(36) + '-' + (String(fl || '').includes('E') ? 'E' : '0'); return ('ME2-' + p + '-' + chk(p.toUpperCase())).toUpperCase(); }
function readCls(code) {
  const m = String(code || '').trim().toUpperCase().replace(/\s+/g, '').match(/^ME(2?)-([0-9A-Z]+)-([E0])-([0-9A-Z])$/);
  if (!m) return null; const p = m[2] + '-' + m[3]; if (chk(p) !== m[4].toLowerCase()) return null;
  const mask = parseInt(m[2], 36), fl = m[3] === 'E' ? 'E' : '';
  if (m[1]) { if (!mask || mask > ALL) return null; return { mask, fl, v: 2 }; }
  if (!mask || mask >= 2 ** OLDBITS) return null; return upCls({ mask, fl });
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function weakBodies() {
  const w = {}; for (const [i, v] of Object.entries(store.q)) { const q = FR[+i]; if (q && v[2] > 0) w[q.b] = (w[q.b] || 0) + v[2] - v[0] * .5; }
  return Object.entries(w).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
}
// Punkte-Code des Kindes: MK1.<Daten>.<Prüfzeichen>, Daten = Name~Bestwert je Station (- oder 0–5)~Labor/Missionen/Posten (Bits)~Puls-Quiz-Rekord~schwierige Themen
function myCode() {
  const bs = K.map(k => B(k.id) ? String(clamp(B(k.id).best || 0, 0, 5)) : '-').join('');
  let mb = 0; EXTRA.forEach((x, i) => { if (doneX(x.id)) mb += 2 ** i; });
  const d = [store.name || '?', bs, mb.toString(36), store.rec || 0, weakBodies().join(',')].join('~'), p = b64e(d);
  return 'MK1.' + p + '.' + chk(p);
}
function readKid(code) {
  const m = String(code || '').trim().match(/^MK1\.([A-Za-z0-9_-]+)\.([0-9a-z])$/i); if (!m || chk(m[1]) !== m[2].toLowerCase()) return null;
  try { const [n, bs, mb, rec, weak] = b64d(m[1]).split('~'); if (!n || !bs || bs.length !== NB) return null; return { n, bs, mb: parseInt(mb, 36) || 0, rec: +rec || 0, weak: weak || '', t: Date.now() }; } catch (e) { return null; }
}

/* =================== 3D-Welt =================== */
const W = { t: 0, st: {}, anims: [] };
const GP = window.GRAFIK_PLUS;
const gqPref = () => store.gq || 'auto';
const GQ = GP.einstellungen(GP.waehle(gqPref(), COARSE));
if (gqPref() === 'auto' && store.gqDown) GQ.pr = 1;
const SPAR = GQ.stufe === 'einfach', SEG = SPAR ? 14 : GQ.stufe === 'mittel' ? 22 : 30;
const LABOR = { x: 42, z: -36 };
const FLY_Y = 15; // die Kapsel schwebt über dem Hologramm, die Organe liegen darunter
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.userData = { cv: c }; return t; }
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function drawLabel(g, w, text, line) {
  g.clearRect(0, 0, w, 160); g.font = '700 60px Fredoka, Nunito, sans-serif'; const tw = g.measureText(text).width, pw = Math.min(w - 8, tw + 60);
  g.fillStyle = 'rgba(6,26,42,.86)'; rr(g, (w - pw) / 2, 24, pw, 112, 50); g.fill(); g.lineWidth = 6; g.strokeStyle = line; g.stroke();
  g.fillStyle = '#f2fbff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 84);
}
function label(text, line, sc) {
  const t = canvasTex(512, 160, (g, w) => drawLabel(g, w, text, line || '#ffd166'));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(3.6 * sc, 1.125 * sc, 1); s.renderOrder = 20; s.userData.text = text; return s;
}
const MAT = {};
const mat = (c, o) => { // gemeinsame Materialien
  const k = c + JSON.stringify(o || {}); if (MAT[k]) return MAT[k];
  const p = Object.assign({ color: c }, o || {});
  if (!SPAR) { if (p.roughness == null) p.roughness = .55; if (p.metalness == null) p.metalness = .05; return (MAT[k] = new THREE.MeshStandardMaterial(p)); }
  delete p.roughness; delete p.metalness; return (MAT[k] = new THREE.MeshLambertMaterial(p));
};
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
let SEED = 7; const sr = () => { SEED = (SEED * 16807) % 2147483647; return SEED / 2147483647; };
// Oberflächen werden gezeichnet (keine Bilddateien nötig)
const TEX = {};
function texOf(kind) {
  if (TEX[kind]) return TEX[kind];
  SEED = 3 + kind.length * 31;
  return (TEX[kind] = canvasTex(256, 256, (g, w, h) => {
    if (kind === 'hirn') { g.fillStyle = '#f2a7c3'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,50,90,.55)'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { let x = sr() * w, y = sr() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (sr() - .5) * 40; y += (sr() - .5) * 40; g.lineTo(x, y); } g.stroke(); } }
    else if (kind === 'lunge') { g.fillStyle = '#f09aac'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = sr() < .5 ? 'rgba(255,210,220,.5)' : 'rgba(190,80,110,.35)'; g.beginPath(); g.arc(sr() * w, sr() * h, 2 + sr() * 5, 0, TAU); g.fill(); } }
    else if (kind === 'muskel') { g.fillStyle = '#c63c4b'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 5) { g.fillStyle = (x / 5) % 2 ? 'rgba(255,150,160,.35)' : 'rgba(110,10,25,.35)'; g.fillRect(x, 0, 3, h); } }
    else if (kind === 'leber') { g.fillStyle = '#8f342b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = sr() < .5 ? 'rgba(190,90,70,.35)' : 'rgba(60,10,10,.3)'; g.fillRect(sr() * w, sr() * h, 3 + sr() * 8, 3 + sr() * 8); } }
    else if (kind === 'herz') { g.fillStyle = '#c9283e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,220,120,.7)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { let x = sr() * w, y = 0; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (sr() - .5) * 30; y += 34; g.lineTo(x, y); } g.stroke(); } }
    else if (kind === 'boden') { g.fillStyle = '#061a2c'; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(60,200,255,.28)'); r.addColorStop(1, 'rgba(60,200,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
  }));
}
/* Bausteine: Ellipsoid, Rohr entlang Punkten, Zylinder zwischen zwei Punkten */
const UP = V(0, 1, 0);
function blob(grp, rx, ry, rz, m, x, y, z, rot) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, SEG, Math.round(SEG * .7)), m); o.scale.set(rx, ry, rz); o.position.set(x, y, z); if (rot) o.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); grp.add(o); return o; }
function tube(grp, pts, r, m, closed, n) { const c = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(p[0], p[1], p[2]) : p), !!closed); const o = new THREE.Mesh(new THREE.TubeGeometry(c, n || Math.max(12, pts.length * 8), r, SPAR ? 5 : 8, !!closed), m); grp.add(o); o.userData.curve = c; return o; }
function limb(grp, a, b, r1, r2, m) {
  const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A), L = d.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2 == null ? r1 : r2, r1, L, SPAR ? 8 : 14, 1), m);
  o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); grp.add(o); return o;
}
const mirror = (f) => { f(1); f(-1); };

/* Hologramm-Material: leuchtender Rand (Fresnel) und eine Scan-Linie, die über den Körper wandert */
function holoMat(col, k, ax) {
  const A = ax || 'z';
  return new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(col) }, k: { value: k }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform vec3 c; uniform float k, t; varying vec3 vN; varying vec3 vP; void main(){ vec3 v = normalize(cameraPosition - vP); float f = 1.0 - abs(dot(normalize(vN), v)); f = pow(f, 2.4); float s = mod(vP.' + A + ' - t * 22.0, 190.0) - 95.0; float scan = smoothstep(3.0, 0.0, abs(s)); float lin = 0.05 * smoothstep(0.92, 1.0, fract(vP.' + A + ' * 0.35)); vec3 col = c * (f * k + scan * 0.25 + lin + 0.012); gl_FragColor = vec4(pow(col, vec3(0.4545)), 1.0); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  });
}

/* ---------- Körperhülle (Hologramm) ---------- */
function buildHullAlt() {
  const g = new THREE.Group(), m = holoMat('#38d6ff', .6); W.holo = m;
  blob(g, 8, 7.5, 9.5, m, 0, .5, -42);
  limb(g, [0, 0, -35], [0, 0, -28], 3.6, 3.9, m);
  blob(g, 11.5, 6.5, 15, m, 0, 0, -16);
  blob(g, 10, 6, 7, m, 0, 0, 0);
  mirror(s => {
    blob(g, 4, 4, 4, m, s * 11.5, 0, -27);
    limb(g, [s * 12.5, 0, -27], [s * 15.5, 0, -12], 3, 2.5, m); blob(g, 2.5, 2.5, 2.5, m, s * 15.5, 0, -12);
    limb(g, [s * 15.5, 0, -12], [s * 16.8, 0, 2], 2.5, 1.8, m);
    blob(g, 2.4, 1.2, 3.2, m, s * 17.3, 0, 5.4);
    for (let f = 0; f < 4; f++) limb(g, [s * (15.9 + f * .95), 0, 7.6], [s * (15.7 + f * 1.1), 0, 11 + (f === 1 || f === 2 ? .6 : 0)], .55, .45, m);
    limb(g, [s * 15, 0, 4.5], [s * 13.6, .3, 7.5], .65, .5, m);
    limb(g, [s * 5.5, 0, 2], [s * 6, 0, 24], 4.6, 3.4, m); blob(g, 3.3, 3.3, 3.3, m, s * 6, 0, 24);
    limb(g, [s * 6, 0, 24], [s * 6, 0, 43], 3.3, 2.1, m);
    blob(g, 2.3, 4, 2.2, m, s * 6.3, 2.2, 45.2);
  });
  g.traverse(o => { if (o.isMesh) o.renderOrder = 5; });
  return g;
}
/* ---------- Skelett ---------- */
function buildSkelett(anims) {
  const g = new THREE.Group(), bone = mat('#efe6d2', { roughness: .7 }), boneT = mat('#e6eef5', { transparent: true, opacity: .22, depthWrite: false, roughness: .7 });
  blob(g, 7, 6.4, 8.4, boneT, 0, 0, -42.5);
  for (let z = -34; z <= -1; z += 1.65) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.15), bone); b.position.set(0, -4, z); g.add(b); }
  for (let i = 0; i < 12; i++) { // 12 Rippenpaare
    const z = -30.5 + i * 1.55, rx = 7.2 + Math.sin(i / 11 * Math.PI) * 3.2, ry = 4.6 + Math.sin(i / 11 * Math.PI) * 1, gap = i > 6 ? (i - 6) * .14 : 0, pts = [];
    for (let j = 0; j <= 24; j++) { const a = -Math.PI / 2 + gap + j / 24 * (TAU - 2 * gap); pts.push(V(Math.cos(a) * rx, .3 + Math.sin(a) * ry, z + (Math.sin(a) + 1) * .9)); }
    tube(g, pts, .22, boneT, false, 40);
  }
  const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, .6, 10), boneT); st.position.set(0, 5.5, -23); g.add(st);
  const becken = new THREE.Mesh(new THREE.TorusGeometry(5.4, 1.1, 8, SEG), bone); becken.position.set(0, -.5, 1.5); becken.scale.set(1.25, .75, 1); g.add(becken);
  mirror(s => {
    limb(g, [s * 1.5, 3, -29.5], [s * 11, 2, -28.5], .5, .45, bone);
    limb(g, [s * 12.5, 0, -27], [s * 15.4, 0, -12.5], .6, .5, bone); blob(g, 1, 1, 1, bone, s * 12.4, 0, -27);
    limb(g, [s * 15.3, .4, -11.6], [s * 16.6, .4, 2.6], .35, .3, bone); limb(g, [s * 15.8, -.4, -11.6], [s * 17, -.4, 2.6], .35, .3, bone);
    blob(g, 1.5, 1.4, 1.4, bone, s * 5.3, 0, 3.2);
    limb(g, [s * 5.5, 0, 3.5], [s * 6, 0, 23.3], .95, .8, bone); blob(g, 1.4, 1.2, 1.2, bone, s * 6, 0, 23.6);
    blob(g, .9, .5, .9, bone, s * 6, 1.6, 24);
    limb(g, [s * 6, 0, 24.6], [s * 6, 0, 42.6], .8, .6, bone); limb(g, [s * 7.2, -.3, 25], [s * 7, -.3, 42], .3, .3, bone);
  });
  return g;
}
/* ---------- Blutgefässe mit fliessenden Blutkörperchen ---------- */
function buildBlut(anims) {
  const g = new THREE.Group(), art = mat('#d62839', { emissive: '#4a0710' }), ven = mat('#3f63d8', { emissive: '#0c1a52' });
  const A = [], Vn = [];
  const leg = s => [[1, -1.5, -8], [.8, -1.5, 1], [s * 3.5, -.5, 3.5], [s * 5.8, .6, 10], [s * 6.4, .6, 24], [s * 6.2, .8, 42]];
  const arm = s => [[s * 2, 2.2, -25], [s * 6, 1.5, -27.5], [s * 11.5, 1, -27.5], [s * 14.6, 1, -18], [s * 15.6, 1, -12], [s * 16.6, 1, 2]];
  const head = s => [[1, 2.2, -24], [s * 1.6, 1, -29], [s * 2, .6, -35], [s * 2.6, .5, -40]];
  A.push(tube(g, [[1.5, 3.5, -21], [.8, 5, -24.5], [-.4, 3, -25], [1, -1.5, -20], [1, -1.5, -8]], .65, art).userData.curve);
  mirror(s => { A.push(tube(g, leg(s), .5, art).userData.curve); A.push(tube(g, arm(s), .38, art).userData.curve); A.push(tube(g, head(s), .4, art).userData.curve); });
  const off = (pts, dx, dy) => pts.map(p => [p[0] + (p[0] >= 0 ? dx : -dx), p[1] + dy, p[2]]);
  Vn.push(tube(g, [[-1.6, 1, -7], [-1.6, 1.5, -18], [-.5, 2.5, -21]], .7, ven).userData.curve);
  mirror(s => { Vn.push(tube(g, off(leg(s), 1, .4).reverse(), .5, ven).userData.curve); Vn.push(tube(g, off(arm(s), .9, -.4).reverse(), .38, ven).userData.curve); Vn.push(tube(g, off(head(s), .9, -.5).reverse(), .38, ven).userData.curve); });
  // Blutkörperchen: rot in den Arterien (vom Herzen weg), blau in den Venen (zum Herzen hin)
  const n = SPAR ? 90 : 220, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), P = [];
  for (let i = 0; i < n; i++) { const ven2 = i % 2 === 1, list = ven2 ? Vn : A; P.push({ c: list[i % list.length], u: Math.random(), sp: .05 + Math.random() * .05 }); const cc = new THREE.Color(ven2 ? '#8fb0ff' : '#ff5a6a'); col.set([cc.r, cc.g, cc.b], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.1, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.renderOrder = 6; g.add(pts);
  const tmp = V(0, 0, 0);
  anims.push((t, dt) => { for (let i = 0; i < n; i++) { const p = P[i]; p.u = (p.u + p.sp * dt) % 1; p.c.getPointAt(p.u, tmp); pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z; } geo.attributes.position.needsUpdate = true; });
  return g;
}
/* ---------- Nerven (Dekoration, gehören zum Gehirn) ---------- */
function buildNerven(anims) {
  const g = new THREE.Group(), m = mat('#ffd84a', { emissive: '#6a5200' }), C = [];
  if (MOD) { // Rückenmark im Wirbelkanal, Armnerven und Ischiasnerv entlang der echten Knochen
    C.push(tube(g, [[.3, -2.6, -40.5], [0, -3.8, -37], [0, -4.8, -30], [0, -5.3, -22], [0, -5, -15], [0, -4.6, -10], [0, -4.6, -5]], .32, m).userData.curve);
    mirror(s => {
      C.push(tube(g, [[0, -3.9, -34], [s * 4, -2.2, -32.5], [s * 8.5, -1.2, -30], [s * 10.6, -.6, -22], [s * 13.2, .2, -12], [s * 15.2, .7, -4], [s * 15.9, 1.3, 3], [s * 16.6, 1.1, 8]], .17, m).userData.curve);
      C.push(tube(g, [[0, -4.6, -5], [s * 2.5, -5, -1], [s * 5, -4.5, 4], [s * 5.7, -3.1, 16], [s * 5, -2.6, 29], [s * 4.8, -2.5, 43], [s * 4.6, -2.1, 55], [s * 4.6, -.4, 60]], .2, m).userData.curve);
    });
  } else {
  C.push(tube(g, [[0, -1.5, -40], [0, -2.6, -34], [0, -2.6, -18], [0, -2.6, -2]], .35, m).userData.curve);
  mirror(s => {
    C.push(tube(g, [[0, -2.6, -27], [s * 6, -1.5, -28], [s * 12.5, -.8, -26], [s * 15.2, -.8, -12], [s * 16.4, -.6, 3]], .18, m).userData.curve);
    C.push(tube(g, [[0, -2.6, -2], [s * 3.5, -1.5, 3], [s * 5.4, -1.2, 12], [s * 5.6, -1.2, 24], [s * 5.8, -1, 42]], .22, m).userData.curve);
  });
  }
  const n = SPAR ? 20 : 45, pos = new Float32Array(n * 3), P = [];
  for (let i = 0; i < n; i++) P.push({ c: C[i % C.length], u: Math.random(), sp: .25 + Math.random() * .2 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.4, map: glowTex, color: '#fff3a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const tmp = V(0, 0, 0);
  anims.push((t, dt) => { for (let i = 0; i < n; i++) { const p = P[i]; p.u = (p.u + p.sp * dt) % 1; p.c.getPointAt(p.u, tmp); pos.set([tmp.x, tmp.y, tmp.z], i * 3); } geo.attributes.position.needsUpdate = true; });
  return g;
}
/* ---------- Organe (alle in Körper-Koordinaten: x links/rechts, y vorne, z Kopf → Füsse) ---------- */
function buildStationAlt(id, anims, one) {
  const g = new THREE.Group(), pair = f => one ? f(1) : mirror(f); // one: nur eine Seite (für das Bild im Steckbrief)
  if (id === 'herz') {
    const h = new THREE.Group(); h.position.set(2, 2.6, -20); g.add(h);
    const m = mat('#d7263d', { map: texOf('herz'), emissive: '#3a0410' });
    blob(h, 2.6, 2.4, 2.9, m, 0, 0, 0, [0, .5, 0]); blob(h, 1.9, 2, 2.2, m, -1.4, .2, -1.2);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.6, SEG), m); tip.position.set(1.2, -.2, 2.2); tip.rotation.set(Math.PI / 2 + .2, 0, -.55); h.add(tip);
    tube(h, [[-.4, 1, -2], [-.8, 2.2, -4.6], [-2.6, 2.2, -4.4], [-3, 1, -2.5], [-3, -.5, .8]], .7, mat('#c8102e'));
    tube(h, [[.6, 1.5, -1.6], [1.4, 2.6, -3.6], [3, 2.2, -4.2]], .6, mat('#3f63d8'));
    tube(h, [[-1.8, .8, -2.2], [-2.4, 1.2, -5.5], [-2.4, 1.2, -7]], .7, mat('#3f63d8'));
    anims.push(t => { const ph = (t * 1.4) % 1, b = ph < .12 ? Math.sin(ph / .12 * Math.PI) : ph > .2 && ph < .3 ? Math.sin((ph - .2) / .1 * Math.PI) * .6 : 0; h.scale.setScalar(1 + b * .07); });
  } else if (id === 'blut') g.add(buildBlut(anims));
  else if (id === 'lunge') {
    const m = mat('#f28ca0', { map: texOf('lunge'), emissive: '#2a0a12' }), lo = new THREE.Group(); g.add(lo);
    const R = blob(lo, 4.4, 3.8, 7.2, m, -6.3, 0, -23), L = blob(lo, 3.9, 3.8, 6.6, m, 6.6, 0, -23.6);
    const tm = mat('#c9d6e6');
    limb(g, [0, 1.4, -34.5], [0, 1, -28], .85, .85, tm);
    for (let z = -34; z < -28; z += .9) { const r = new THREE.Mesh(new THREE.TorusGeometry(.9, .14, 5, 14), tm); r.position.set(0, 1.2, z); g.add(r); }
    mirror(s => { tube(g, [[0, 1, -28], [s * 2, .7, -26.5], [s * 4, .5, -25], [s * 5.4, .2, -23]], .5, tm); tube(g, [[s * 3.5, .6, -25.5], [s * 4.6, .4, -28.5], [s * 5.4, .2, -30]], .3, tm); });
    anims.push(t => { const b = Math.sin(t * 1.3) * .5 + .5; R.scale.set(4.4 + b * .4, 3.8 + b * .3, 7.2 + b * .35); L.scale.set(3.9 + b * .4, 3.8 + b * .3, 6.6 + b * .35); });
  } else if (id === 'mund') {
    const zahn = mat('#fbf7ee', { roughness: .3 }), gum = mat('#e88a9a');
    for (const [y, sgn] of [[4.6, 1], [3.6, -1]]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, .32, 6, 20, Math.PI), gum); arch.rotation.x = Math.PI / 2; arch.position.set(0, y + sgn * .45, -35.4); arch.rotation.z = Math.PI; g.add(arch);
      for (let i = 0; i < 10; i++) { const a = Math.PI * (.05 + i / 9 * .9), r = 2.6, b = new THREE.Mesh(new THREE.BoxGeometry(i > 2 && i < 7 ? .45 : .7, .8, .55), zahn); b.position.set(Math.cos(a) * r, y, -35.4 + Math.sin(a) * r); b.rotation.y = -a; g.add(b); }
    }
    blob(g, 1.8, .7, 2.4, mat('#e06c7c'), 0, 4, -36.4);
  } else if (id === 'nase') {
    const nm = mat('#f0b48e');
    const n = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, SEG), nm); n.position.set(0, 8.2, -38.6); n.rotation.x = -.25; g.add(n);
    blob(g, .5, .4, .4, mat('#5a2e22'), .55, 6.9, -37.7); blob(g, .5, .4, .4, mat('#5a2e22'), -.55, 6.9, -37.7);
    blob(g, 1.1, .5, 2.4, mat('#f7a8b8', { emissive: '#3a0a14' }), 0, 4.8, -39.6);
    blob(g, .55, .4, 1.4, mat('#ffd84a', { emissive: '#5a4600' }), 0, 3.6, -42.2);
  } else if (id === 'auge') {
    const weiss = mat('#f8fbff', { roughness: .2 }), iris = mat('#4a90d9', { roughness: .3 }), pup = mat('#06080c', { roughness: .1 });
    mirror(s => {
      const e = new THREE.Group(); e.position.set(s * 3.3, 5.4, -40.8); g.add(e);
      blob(e, 1.35, 1.35, 1.35, weiss, 0, 0, 0);
      const ir = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, .12, SEG), iris); ir.position.y = 1.28; e.add(ir);
      const pu = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .14, SEG), pup); pu.position.y = 1.32; e.add(pu);
      tube(g, [[s * 3.3, 4.2, -41.4], [s * 2.6, 2.6, -42.6], [s * 1.2, 1.6, -43.2]], .25, mat('#ffd84a', { emissive: '#5a4600' }));
      anims.push(t => { const k = .75 + Math.sin(t * .7 + s) * .25; pu.scale.set(k, 1, k); });
    });
  } else if (id === 'ohr') {
    const haut = mat('#f2c6a0'), sch = mat('#f6d365', { emissive: '#4a3a00' });
    pair(s => {
      const o = new THREE.Mesh(new THREE.TorusGeometry(1.6, .5, 8, 22, Math.PI * 1.55), haut); o.position.set(s * 8.4, .6, -41.6); o.rotation.set(0, Math.PI / 2, -.9); o.scale.set(1, 1.35, 1); g.add(o);
      blob(g, .7, .9, 1, haut, s * 8.2, .4, -40.6);
      const sp = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 5, r = 1 - i / 40 * .75; sp.push(V(s * 6.4 + s * i / 40 * .3, .6 + Math.sin(a) * r, -41.2 + Math.cos(a) * r)); }
      tube(g, sp, .2, sch, false, 80);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(.55, .08, 5, 16), sch); b.position.set(s * 6.6, 1.6, -42.5); b.rotation.set(i === 0 ? Math.PI / 2 : 0, i === 1 ? Math.PI / 2 : 0, 0); g.add(b); }
    });
  } else if (id === 'gehirn') {
    const m = mat('#f5a3c7', { map: texOf('hirn'), emissive: '#2a0a1a' });
    mirror(s => blob(g, 3.4, 4.1, 5.4, m, s * 3.25, 1, -45.6));
    blob(g, 3, 1.9, 2.1, mat('#e78fb3', { map: texOf('hirn') }), 0, -2.6, -41.2);
    limb(g, [0, -1.4, -42], [0, -2.6, -36], .9, .7, mat('#e9a0bd'));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb3e0', transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 2, -45.6); glow.scale.set(16, 16, 1); g.add(glow);
    anims.push(t => { glow.material.opacity = .25 + Math.sin(t * 2.3) * .12; });
  } else if (id === 'magen') {
    const m = mat('#f4a259', { emissive: '#3a1a00' });
    blob(g, 3.6, 2.9, 4.6, m, 5.6, 1, -13.2, [0, .55, 0]); blob(g, 2, 1.8, 2.7, m, 3.1, 1, -9.8, [0, -.4, 0]);
    tube(g, [[0, 0, -34], [0, -1.2, -28], [.6, -.6, -20], [2.6, .4, -16.5], [4.2, 1, -15.5]], .55, mat('#e98a6b'));
  } else if (id === 'leber') {
    blob(g, 6.6, 2.8, 3.9, mat('#9c3b30', { map: texOf('leber') }), -4.6, 1.8, -14.3, [0, -.25, .1]);
    blob(g, 2.8, 2, 2.6, mat('#9c3b30', { map: texOf('leber') }), 1.2, 2, -14.8);
    blob(g, .9, .9, 1.5, mat('#5c9e31', { emissive: '#0e2a04' }), -3.2, .6, -11.2);
  } else if (id === 'darm') {
    tube(g, [[-1, 0, 4.2], [-6.3, 0, 3], [-7.1, 0, -2], [-6.6, .6, -8], [-2, 1.2, -9.2], [2, 1.2, -9.2], [6.6, .6, -8], [7.1, 0, -2], [6, 0, 2.8], [2.6, 0, 4.4], [.4, -.6, 6]], 1.25, mat('#d98c7a', { emissive: '#2a0a04' }), false, 120);
    SEED = 5; const p = [];
    for (let row = 0; row < 6; row++) { const z = -6.5 + row * 1.7; for (let i = 0; i < 5; i++) { const x = row % 2 ? 4.5 - i * 2.25 : -4.5 + i * 2.25; p.push(V(x, 1.4 + (sr() - .5) * 1.2, z + (sr() - .5) * .8)); } }
    tube(g, p, .72, mat('#f7b7a3', { emissive: '#2a0a08' }), false, 220);
  } else if (id === 'nieren') {
    const m = mat('#8c2f39', { emissive: '#200408' });
    mirror(s => { blob(g, 1.8, 1.5, 3, m, s * 7, -3.4, -7, [0, s * .2, 0]); blob(g, .6, .5, .8, mat('#c46a5a'), s * 5.8, -3, -6.8); tube(g, [[s * 5.8, -3, -6], [s * 4.8, -2, -1], [s * 1.6, -.2, 3.6]], .18, mat('#e9c46a')); });
    blob(g, 2, 1.8, 1.8, mat('#e9c46a', { emissive: '#3a2a00' }), 0, .6, 4.8);
  } else if (id === 'haut') {
    const blk = new THREE.Group(); blk.position.set(MOD ? -33 : -22.5, 1, MOD ? 4 : 7.5); g.add(blk);
    const lay = [['#f3c9a8', .5, 2.35], ['#e48f8f', 1.6, 1.3], ['#f6e27a', 1.4, -.2]];
    for (const [c, h, y] of lay) { const b = new THREE.Mesh(new THREE.BoxGeometry(5, h, 5), mat(c, { emissive: '#1a0a04' })); b.position.y = y; blk.add(b); }
    for (let i = 0; i < 5; i++) { const x = -1.8 + i * .9, z = (i % 2 ? .8 : -.6); limb(blk, [x, .9, z], [x + .5, 4.5, z + .2], .07, .05, mat('#3a2418')); blob(blk, .25, .35, .25, mat('#ffffff'), x, 1, z); }
    const sw = new THREE.Mesh(new THREE.TorusGeometry(.35, .12, 6, 12), mat('#7fd4ff')); sw.position.set(1.4, .2, 1.5); blk.add(sw);
    limb(blk, [1.4, .4, 1.5], [1.6, 2.6, 1.5], .07, .07, mat('#7fd4ff'));
    const tast = blob(blk, .3, .3, .3, mat('#ffd84a', { emissive: '#5a4600' }), -1, 1.6, 1.8);
    anims.push(t => { blk.rotation.y = Math.sin(t * .4) * .4; tast.scale.setScalar(.3 + Math.sin(t * 4) * .06); });
  } else if (id === 'skelett') g.add(buildSkelett(anims));
  else if (id === 'muskeln') {
    const m = mat('#c63c4b', { map: texOf('muskel'), emissive: '#2a0408' }), seh = mat('#f4f0e6');
    limb(g, [12.5, 0, -27], [15.4, 0, -12.5], .6, .5, mat('#efe6d2')); limb(g, [15.4, 0, -12.5], [16.6, 0, 1], .45, .35, mat('#efe6d2'));
    const a = V(12.5, 0, -27), b = V(15.4, 0, -12.5), d = b.clone().sub(a), mid = a.clone().addScaledVector(d, .5), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize());
    const arm = new THREE.Group(); arm.position.copy(mid); arm.quaternion.copy(q); g.add(arm);
    const bi = blob(arm, 1.5, 1.5, 5, m, 0, 1.5, .4), tri = blob(arm, 1.6, 1.4, 5.6, m, 0, -1.6, -.3);
    limb(arm, [0, 1.3, 5.6], [0, .9, 7.4], .3, .25, seh); limb(arm, [0, -1.4, 5.4], [0, -.9, 7.6], .3, .25, seh);
    blob(g, 1.6, 1.4, 3.8, m, 16, .6, -6, [0, -.08, 0]);
    anims.push(t => { const c = Math.sin(t * 1.5) * .5 + .5; bi.scale.set(1.5 + c * .5, 1.5 + c * .5, 5 - c * .8); tri.scale.set(1.6 - c * .3, 1.4 - c * .2, 5.6 + c * .4); });
  }
  return g;
}


/* ---------- Echte 3D-Modelle ----------
   Quelle: BodyParts3D (Database Center for Life Science, Japan), Lizenz CC BY 4.0, Details in modelle/QUELLEN.md.
   koerper.glb enthält pro Station Netze mit Namen «station__teil» in Körper-Koordinaten (wie oben).
   Fehlt die Datei oder kann sie nicht geladen werden, baut das Spiel die einfachen Formen von früher (…Alt). */
let MOD = null;
function modelFile() { return 'modelle/' + (SPAR ? 'koerper-leicht.glb' : 'koerper.glb') + '?v=6'; }
function floatGeo(o) { // quantisierte Daten (Int16/Int8) in normale Zahlen umrechnen und die Knoten-Matrix einrechnen
  const src = o.geometry, g = new THREE.BufferGeometry(), M = o.matrixWorld, NM = new THREE.Matrix3().getNormalMatrix(M);
  const conv = (a, isN) => {
    const arr = a.array, n = a.count, out = new Float32Array(n * 3), st = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, off = a.offset || 0;
    const k = !a.normalized ? 1 : arr instanceof Int16Array ? 1 / 32767 : arr instanceof Int8Array ? 1 / 127 : arr instanceof Uint16Array ? 1 / 65535 : arr instanceof Uint8Array ? 1 / 255 : 1;
    const v = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const j = i * st + off; v.set(Math.max(-1, arr[j] * k), Math.max(-1, arr[j + 1] * k), Math.max(-1, arr[j + 2] * k));
      if (isN) v.applyMatrix3(NM).normalize(); else v.applyMatrix4(M);
      out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
    }
    return new THREE.BufferAttribute(out, 3);
  };
  g.setAttribute('position', conv(src.attributes.position, false));
  if (src.attributes.normal) g.setAttribute('normal', conv(src.attributes.normal, true)); else g.computeVertexNormals();
  if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(), 1));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
function loadModels(onProg) {
  return new Promise(res => {
    if (!THREE.GLTFLoader || typeof MeshoptDecoder === 'undefined' || location.protocol === 'file:') return res(null);
    let fertig = false; const done = m => { if (fertig) return; fertig = true; clearTimeout(to); res(m); };
    const to = setTimeout(() => done(null), 30000);
    try {
      const L = new THREE.GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
      L.load(modelFile(), gl => {
        try {
          const m = {}; gl.scene.updateMatrixWorld(true);
          gl.scene.traverse(o => { if (!o.isMesh) return; const [st, k] = o.name.split('__'); if (!st || !k) return; (m[st] = m[st] || {})[k] = floatGeo(o); o.geometry.dispose(); });
          done(m.herz && m.huelle ? m : null);
        } catch (e) { console.warn(e); done(null); }
      }, e => { if (onProg && e.total) onProg(e.loaded / e.total); }, e => { console.warn('Modelle', e); done(null); });
    } catch (e) { console.warn(e); done(null); }
  });
}
// Farben der Körperteile
const MK = {
  herzwand: ['#c8283c', { emissive: '#3a0410' }], arterie: ['#d62839', { emissive: '#4a0710' }], vene: ['#3f63d8', { emissive: '#0c1a52' }],
  lunge: ['#f5a3b6', { emissive: '#2a0a12', transparent: true, opacity: .6, depthWrite: false }], luftroehre: ['#dfe7f0'], bronchien: ['#ffe3ea', { emissive: '#3a2026' }],
  zahn: ['#fbf7ee', { roughness: .3 }], zahnfleisch: ['#e88a9a'], zunge: ['#e06c7c'], lippe: ['#d9707c'], speicheldruese: ['#f3c86b', { emissive: '#3a2a00' }],
  magen: ['#f4a259', { emissive: '#3a1a00' }], speiseroehre: ['#e98a6b'], duenndarm: ['#e8907c', { emissive: '#2a0a08' }], dickdarm: ['#c9735e', { emissive: '#2a0a04' }],
  leber: ['#9c3b30', { emissive: '#1a0402' }], galle: ['#5c9e31', { emissive: '#0e2a04' }],
  niere: ['#8c2f39', { emissive: '#200408' }], harnleiter: ['#e9c46a'], blase: ['#e9c46a', { emissive: '#3a2a00' }], nebenniere: ['#d9a441'],
  grosshirn: ['#f5a3c7', { emissive: '#2a0a1a' }], kleinhirn: ['#e78fb3', { emissive: '#2a0a1a' }], hirnstamm: ['#e9a0bd'],
  sklera: ['#f8fbff', { roughness: .2 }], hornhaut: ['#bfe8ff', { transparent: true, opacity: .35, roughness: .05, depthWrite: false }], iris: ['#4a90d9', { roughness: .3 }], linse: ['#e8f6ff', { transparent: true, opacity: .6 }],
  sehnerv: ['#ffd84a', { emissive: '#5a4600' }], augenmuskel: ['#c63c4b'], traenendruese: ['#f3c86b'],
  ohrmuschel: ['#f2c6a0'], nasenknorpel: ['#d6e9f2', { roughness: .4 }], muschel: ['#f7a8b8', { emissive: '#3a0a14' }],
  knochen: ['#efe6d2', { roughness: .7 }], knochen_durch: ['#e6eef5', { transparent: true, opacity: .2, depthWrite: false, roughness: .7 }],
  muskel: ['#c63c4b', { emissive: '#2a0408' }]
};
// Puls-Welle: läuft in Arterien vom Herzen weg, in Venen zum Herzen hin (zeigt die Fliessrichtung)
const HERZ_P = V(1.8, 1.9, -24);
function pulseMat(base, glow, dir) {
  const m = mat(base[0], Object.assign({}, base[1])).clone();
  const u = { pt: { value: 0 } }; m.userData.pulse = u;
  m.onBeforeCompile = sh => {
    sh.uniforms.pt = u.pt;
    sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP = position;');
    sh.fragmentShader = 'uniform float pt; varying vec3 vBP;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float dd = distance(vBP, vec3(${HERZ_P.x.toFixed(1)}, ${HERZ_P.y.toFixed(1)}, ${HERZ_P.z.toFixed(1)}));
      float wv = fract(dd * 0.06 ${dir > 0 ? '-' : '+'} pt * 1.3);
      totalEmissiveRadiance += vec3(${glow}) * smoothstep(0.82, 1.0, wv) * 1.4;`);
  };
  m.customProgramCacheKey = () => 'puls' + dir;
  return m;
}
const PULS = [];
function modMesh(grp, st, k, mOverride) {
  const geo = MOD[st] && MOD[st][k]; if (!geo) return null;
  const key = k.replace(/_[lr]$/, ''), d = MK[key] || ['#cccccc'];
  const o = new THREE.Mesh(geo, mOverride || mat(d[0], d[1])); grp.add(o);
  if (o.material.transparent) o.renderOrder = 3;
  return o;
}
// Gruppe, deren Mittelpunkt im Netz liegt (zum Pulsieren und Atmen)
function pivot(grp, meshes) {
  const b = new THREE.Box3(); meshes.forEach(m => m && b.expandByObject(m)); const c = b.getCenter(V(0, 0, 0));
  const p = new THREE.Group(); p.position.copy(c); grp.add(p);
  meshes.forEach(m => { if (!m) return; grp.remove(m); m.position.sub(c); p.add(m); });
  return p;
}
function geoCenter(geo, f) { // Mittelpunkt der Punkte, die f erfüllen (z. B. nur die linke Körperhälfte)
  const a = geo.attributes.position, b = new THREE.Box3(), v = V(0, 0, 0);
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (!f || f(v)) b.expandByPoint(v); }
  return b.getCenter(V(0, 0, 0));
}
// Figur: Mann (BodyParts3D) oder Frau (MakeHuman, CC0) – innen dieselben Organe
const HULLS = [];
const hullGeo = () => MOD.huelle[store.fig === 'w' && MOD.huelle.haut_w ? 'haut_w' : 'haut'];
function setFig(f) { store.fig = f; save(); HULLS.forEach(o => o.geometry = hullGeo()); figBtn(); }
function figBtn() { const b = $('#vFig'); if (!b) return; b.style.display = MOD && MOD.huelle.haut_w ? '' : 'none'; b.innerHTML = store.fig === 'w' ? '♀ <span class="lbl">Frau</span>' : '♂ <span class="lbl">Mann</span>'; b.title = store.fig === 'w' ? 'Zur männlichen Figur wechseln' : 'Zur weiblichen Figur wechseln'; }
function buildHull() {
  if (!MOD) return buildHullAlt();
  const g = new THREE.Group(), m = holoMat('#38d6ff', .75); W.holo = m;
  const o = new THREE.Mesh(hullGeo(), m); o.renderOrder = 5; g.add(o); HULLS.push(o);
  return g;
}
function buildStation(id, anims, one) {
  if (!MOD || !MOD[id] && id !== 'haut') return buildStationAlt(id, anims, one);
  const g = new THREE.Group(), add = k => modMesh(g, id, k);
  if (id === 'herz') {
    const parts = ['herzwand', 'arterie', 'vene'].map(add), h = pivot(g, parts);
    anims.push(t => { const ph = (t * 1.4) % 1, b = ph < .12 ? Math.sin(ph / .12 * Math.PI) : ph > .2 && ph < .3 ? Math.sin((ph - .2) / .1 * Math.PI) * .6 : 0; h.scale.setScalar(1 + b * .06); });
  } else if (id === 'blut') {
    const a = modMesh(g, 'blut', 'arterie', pulseMat(MK.arterie, '1.0, 0.45, 0.5', 1)), v = modMesh(g, 'blut', 'vene', pulseMat(MK.vene, '0.45, 0.6, 1.0', -1));
    anims.push(t => { for (const o of [a, v]) if (o) o.material.userData.pulse.pt.value = t; });
  } else if (id === 'lunge') {
    add('luftroehre'); add('bronchien'); const l = add('lunge'), p = pivot(g, [l]);
    anims.push(t => { const b = Math.sin(t * 1.3) * .5 + .5; p.scale.set(1 + b * .05, 1 + b * .04, 1 + b * .035); });
  } else if (id === 'ohr') {
    add('ohrmuschel_l'); if (!one) add('ohrmuschel_r');
    // Innenohr (Schnecke und Gehörknöchelchen) als Schema: liegt tief im Schädel und fehlt im Datensatz
    const sch = mat('#f6d365', { emissive: '#4a3a00' }), c = geoCenter(MOD.ohr.ohrmuschel_l);
    const pair = f => one ? f(1) : mirror(f);
    pair(s => {
      const cx = s * (Math.abs(c.x) - 2.2), sp = [];
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 5, r = .75 - i / 40 * .55; sp.push(V(cx + s * i / 40 * .25, c.y + .3 + Math.sin(a) * r, c.z + .3 + Math.cos(a) * r)); }
      tube(g, sp, .14, sch, false, 80);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(.4, .06, 5, 16), sch); b.position.set(cx + s * .2, c.y + 1.1, c.z - .6); b.rotation.set(i === 0 ? Math.PI / 2 : 0, i === 1 ? Math.PI / 2 : 0, 0); g.add(b); }
    });
  } else if (id === 'auge') {
    ['sklera', 'iris', 'linse', 'hornhaut', 'sehnerv', 'augenmuskel', 'traenendruese'].forEach(add);
  } else if (id === 'gehirn') {
    ['grosshirn', 'kleinhirn', 'hirnstamm'].forEach(add);
    const c = geoCenter(MOD.gehirn.grosshirn);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb3e0', transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.copy(c); glow.scale.set(16, 16, 1); g.add(glow);
    anims.push(t => { glow.material.opacity = .22 + Math.sin(t * 2.3) * .1; });
  } else if (id === 'muskeln') {
    const m = add('muskel'), p = pivot(g, [m]);
    anims.push(t => { const c = Math.sin(t * 1.5) * .5 + .5; p.scale.set(1 + c * .04, 1 + c * .06, 1 - c * .015); });
  } else if (id === 'haut') return buildStationAlt(id, anims, one);
  else Object.keys(MOD[id]).forEach(add); // Mund, Nase, Magen, Darm, Leber, Nieren, Skelett
  return g;
}
// Stationen dorthin legen, wo die echten Organe liegen
function placeStations() {
  if (!MOD) return;
  const c = (st, k, f) => MOD[st] && MOD[st][k] ? geoCenter(MOD[st][k], f) : null, set = (id, v) => { if (v) KB[id].p = [+v.x.toFixed(1), +v.z.toFixed(1)]; };
  set('herz', c('herz', 'herzwand')); set('lunge', c('lunge', 'lunge', v => v.x < -1.5)); set('mund', c('mund', 'zahn'));
  set('magen', c('magen', 'magen')); set('darm', c('darm', 'duenndarm')); set('leber', c('leber', 'leber', v => v.x < 0));
  set('nieren', c('nieren', 'niere', v => v.x < 0)); set('gehirn', c('gehirn', 'grosshirn')); set('auge', c('auge', 'sklera', v => v.x > 0));
  set('ohr', c('ohr', 'ohrmuschel_l')); set('nase', c('nase', 'nasenknorpel')); set('muskeln', c('muskeln', 'muskel'));
  set('skelett', V(-5.9, 0, 16)); set('blut', V(5.9, 0, 12)); KB.haut.p = [-33, 4];
  // Kopf: Stationen liegen eng beieinander, darum die Schilder etwas auseinanderziehen
  KB.gehirn.p[1] -= 3; KB.mund.p[1] += 1.2; KB.ohr.p[0] += 1.5; KB.auge.p[0] += .4;
}

/* ---------- Nano-Kapsel ---------- */
function makeCapMesh(c) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hull = mat('#f2f6ff', { roughness: .3, metalness: .3 }), acc = mat(c, { roughness: .35, metalness: .2 }), glass = mat('#9ff6ff', { emissive: '#1a6a70', roughness: .05, metalness: .2, transparent: true, opacity: .85 }), dark = mat('#4a5670', { roughness: .5, metalness: .5 });
  const add = (geo, m, x, y, z, rx, ry, rz, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); body.add(o); return o; };
  const sph = r => new THREE.SphereGeometry(r, 20, 14);
  add(sph(1), hull, 0, 0, 0, 0, 0, 0, .78, .7, 1.45);
  add(new THREE.TorusGeometry(.78, .1, 8, 28), acc, 0, 0, .2, 0, 0, 0, 1, .9, 1);
  add(sph(.55), glass, 0, .32, .7, 0, 0, 0, 1, .8, 1.1);
  add(new THREE.CylinderGeometry(.35, .5, .5, 14), dark, 0, 0, -1.4, Math.PI / 2);
  for (const [x, y, rz] of [[.75, 0, 0], [-.75, 0, 0], [0, .65, Math.PI / 2]]) add(new THREE.BoxGeometry(.55, .07, .6), acc, x, y, -1, 0, 0, rz);
  const prop = new THREE.Group(); prop.position.z = -1.75; body.add(prop);
  for (let i = 0; i < 3; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, .05), acc); bl.rotation.z = i * TAU / 3; bl.position.set(Math.sin(i * TAU / 3) * .3, Math.cos(i * TAU / 3) * .3, 0); prop.add(bl); }
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#bff8ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lamp.position.set(0, 0, 1.55); lamp.scale.set(1.6, 1.6, 1); body.add(lamp);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.set(0, 0, -2); body.add(fl);
  return { g, body, prop, fl };
}
let cap = null; const S = { x: 0, z: 0, vx: 0, vz: 0, rot: Math.PI, bank: 0 };
function makeCap() { if (cap) W.scene.remove(cap.g); cap = makeCapMesh((CAPS[store.cap] || CAPS[0]).c); W.scene.add(cap.g); }

function initWorld() {
  const ren = new THREE.WebGLRenderer({ antialias: GQ.aa, powerPreference: 'high-performance' });
  GP.renderer(ren, { pr: GQ.pr, schatten: 0 }, false); ren.setSize(innerWidth, innerHeight);
  $('#game').appendChild(ren.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#04101f'); scene.fog = new THREE.Fog('#04101f', 140, 320);
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 900);
  Object.assign(W, { scene, cam, ren });
  scene.add(new THREE.HemisphereLight('#d8f0ff', '#28405a', SPAR ? 1.1 : .95));
  const sun = new THREE.DirectionalLight('#ffffff', SPAR ? .8 : 1.1); sun.position.set(30, 80, 20); scene.add(sun);
  const back = new THREE.DirectionalLight('#7fd4ff', .35); back.position.set(-40, 30, -60); scene.add(back);
  // Boden: Gitter und Leuchtfläche wie in einem Labor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 48), new THREE.MeshBasicMaterial({ map: texOf('boden') })); floor.rotation.x = -Math.PI / 2; floor.position.y = -14.2; scene.add(floor);
  const grid = new THREE.GridHelper(300, 60, '#2a9cc0', '#14425e'); grid.position.y = -14; grid.material.transparent = true; grid.material.opacity = .55; scene.add(grid);
  // schwebende Teilchen
  const n = SPAR ? 150 : 400, pp = [];
  for (let i = 0; i < n; i++) pp.push((Math.random() - .5) * 220, -12 + Math.random() * 40, (Math.random() - .5) * 260);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  W.dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.2, map: glowTex, color: '#5fd3ff', transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(W.dust);
  // Körper: Organe, Nerven, Hülle
  const body = new THREE.Group(); body.scale.setScalar(U); scene.add(body); W.body = body;
  for (const k of K) { const g = buildStation(k.id, W.anims); body.add(g); W.st[k.id] = { g, k }; }
  body.add(buildNerven(W.anims));
  body.add(buildHull());
  // Namensschilder
  for (const k of K) { const o = W.st[k.id]; o.p = { x: k.p[0] * U, z: k.p[1] * U }; o.lab = label(k.icon + ' ' + k.n, '#ffd166', 1.25); o.lab.position.set(o.p.x, 11.5, o.p.z); scene.add(o.lab); }
  // Nano-Labor
  const st = new THREE.Group(); st.position.set(LABOR.x, FLY_Y - 3.5, LABOR.z); scene.add(st); W.labor = st;
  st.add(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1, 32), mat('#e8f1ff', { metalness: .4, roughness: .3 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, .22, 8, 40), mat('#3fe0c5', { emissive: '#0d5a50' })); ring.rotation.x = Math.PI / 2; ring.position.y = .5; st.add(ring); W.labRing = ring;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 28, 16, 0, TAU, 0, Math.PI / 2), mat('#9ff6ff', { transparent: true, opacity: .35, roughness: .05, emissive: '#0d3a44', depthWrite: false })); dome.position.y = .5; st.add(dome);
  const mic = new THREE.Group(); mic.position.y = .5; st.add(mic);
  mic.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, .3, 1.2), mat('#4a5670'))); const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 2.2), mat('#dfe6ff')); arm2.position.set(-.5, 1.1, 0); arm2.rotation.z = .3; mic.add(arm2);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 1.3, 16), mat('#4a5670')); tub.position.set(.1, 1.4, 0); tub.rotation.z = -.5; mic.add(tub);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .9, 12), mat(['#ff6b6b', '#3fe0c5', '#ffd166'][i], { transparent: true, opacity: .8 })); f.position.set(1.8, .5, -1 + i); st.add(f); }
  W.labLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#3fe0c5', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); W.labLight.scale.set(6, 6, 1); W.labLight.position.y = 3.8; st.add(W.labLight);
  const sl = label('🔬 Nano-Labor', '#3fe0c5', 1.4); sl.position.y = 6.5; st.add(sl);
  // Zielmarke und Richtungspfeil
  W.beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe680', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(W.beacon);
  W.arrow = new THREE.Group(); const ar = new THREE.Mesh(new THREE.ConeGeometry(.32, 1, 12), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: .85 })); ar.rotation.x = Math.PI / 2; W.arrow.add(ar); scene.add(W.arrow);
}
function setGfxSize() { W.ren.setSize(innerWidth, innerHeight); }
const gfxWatch = GP.waechter(() => {
  if (gqPref() !== 'auto') return false;
  if (W.ren.getPixelRatio() > 1) { W.ren.setPixelRatio(1); setGfxSize(); store.gqDown = 1; save(); return true; }
  return false;
});
function updLabels() {
  for (const k of K) { const o = W.st[k.id], a = on(k.id), txt = (passed(k.id) ? '⭐ ' : k.icon + ' ') + k.n + (a ? '' : ' 🔒'); o.on = a; if (o.lab.userData.text !== txt) { o.lab.userData.text = txt; drawLabel(o.lab.material.map.userData.cv.getContext('2d'), 512, txt, passed(k.id) ? '#7be08f' : '#ffd166'); o.lab.material.map.needsUpdate = true; } }
}

/* =================== Steuerung =================== */
const keys = {}; let joy = { x: 0, y: 0, id: null }, camDrag = null, turbo = false;
let yaw = 0, pitch = .95, camDist = 22;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return; if (UI === 'task') { taskKey(e); return; } if (VW.open) { viewKey(e); return; } if (UI) return; keys[e.code] = true; if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); doAct(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function bindPointer() {
  const cv = W.ren.domElement;
  cv.addEventListener('mousedown', e => { camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mousemove', e => { if (!camDrag || camDrag.id != null) return; yaw -= (e.clientX - camDrag.x) * .006; pitch = clamp(pitch + (e.clientY - camDrag.y) * .004, .3, 1.45); camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', () => { if (camDrag && camDrag.id == null) camDrag = null; });
  cv.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .02, 8, 80); }, { passive: true });
  cv.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .5 && joy.id === null) { joy = { x: 0, y: 0, id: t.identifier, ox: t.clientX, oy: t.clientY }; for (const id of ['#joyb', '#joyk']) { const k = $(id); k.style.display = 'block'; k.style.left = t.clientX + 'px'; k.style.top = t.clientY + 'px'; } $('#touchhelp').style.display = 'none'; }
      else if (!camDrag) camDrag = { id: t.identifier, x: t.clientX, y: t.clientY };
      else if (camDrag.id != null && !camDrag.pinch) { camDrag.pinch = { id: t.identifier, x: t.clientX, y: t.clientY, d0: Math.hypot(t.clientX - camDrag.x, t.clientY - camDrag.y), c0: camDist }; }
    }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = -dy / m; $('#joyk').style.left = joy.ox + dx + 'px'; $('#joyk').style.top = joy.oy + dy + 'px'; }
      else if (camDrag && camDrag.pinch && t.identifier === camDrag.pinch.id) { const d = Math.hypot(t.clientX - camDrag.x, t.clientY - camDrag.y); camDist = clamp(camDrag.pinch.c0 * camDrag.pinch.d0 / Math.max(20, d), 8, 80); }
      else if (camDrag && t.identifier === camDrag.id) { if (!camDrag.pinch) { yaw -= (t.clientX - camDrag.x) * .008; pitch = clamp(pitch + (t.clientY - camDrag.y) * .005, .3, 1.45); } camDrag.x = t.clientX; camDrag.y = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; $('#joyb').style.display = $('#joyk').style.display = 'none'; } if (camDrag && camDrag.pinch && t.identifier === camDrag.pinch.id) camDrag.pinch = null; else if (camDrag && t.identifier === camDrag.id) camDrag = null; } };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  addEventListener('resize', () => { W.cam.aspect = innerWidth / innerHeight; W.cam.updateProjectionMatrix(); setGfxSize(); });
}
$('#speed').onclick = () => { turbo = !turbo; $('#speed').classList.toggle('on', turbo); sClick(); };

/* =================== HUD und Nähe =================== */
let toastT = 0;
function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms || 2800); }
function hud() { $('#hStars').textContent = totalStars(); $('#hLog').textContent = logCount(); updGoal(); }
let target = null;
function nextStation() { for (const id of ORDER) if (on(id) && !passed(id)) return id; return null; }
const openExtras = () => EXTRA.filter(x => on(x.id) && !doneX(x.id));
function updGoal() {
  const g = $('#goal'), id = nextStation(), ex = openExtras(), pc = K.filter(k => passed(k.id)).length;
  if (id && !(pc >= 2 && ex.length && pc % 3 === 2 && !W.skipLab)) {
    const k = KB[id]; g.innerHTML = B(id) ? `Bestehe das Quiz bei <b>${k.n}</b> (${PASS} von ${QN} richtig)` : `Nächstes Ziel: Erforsche <b>${k.icon} ${k.n}</b>`;
    target = { id }; return;
  }
  if (ex.length) { g.innerHTML = `Fliege zum <b>🔬 Nano-Labor</b>: ${ex.length} ${ex.length === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'}`; target = { lab: 1 }; return; }
  g.innerHTML = 'Alles erforscht! ⏱️ Schlage deinen Rekord im <b>Puls-Quiz</b> im Nano-Labor'; target = { lab: 1 };
}
function targetPos() { if (!target) return null; if (target.lab) return LABOR; return W.st[target.id].p; }
let near = null, UI = null;
const REACH = 3.6;
function findNear() {
  let best = null, bd = 1e9;
  const dl = Math.hypot(S.x - LABOR.x, S.z - LABOR.z); if (dl < 9) { best = { k: 'lab', txt: '🔬 Labor betreten' }; bd = dl - 4; }
  for (const k of K) {
    if (!on(k.id)) continue; const p = W.st[k.id].p, d = Math.hypot(S.x - p.x, S.z - p.z);
    const pref = target && target.id === k.id ? .8 : 0;
    if (d < REACH + pref && d - pref < bd) { bd = d - pref; best = { k: 'st', id: k.id, txt: `🔍 ${k.n} ${B(k.id) ? (passed(k.id) ? 'ansehen' : '· Quiz') : 'erforschen'}` }; }
  }
  return best;
}
function doAct() {
  if (UI || !near) return; sClick();
  if (near.k === 'lab') openLabor();
  else openSteck(near.id);
}
$('#act').onclick = () => doAct();

/* =================== Dialoge =================== */
function showScr(id, v) { document.getElementById(id).classList.toggle('on', v); }
function say(who, face, html, btns) {
  UI = 'dlg'; $('#dlgWho').textContent = who; $('#dlgFace').textContent = face; $('#dlgTxt').innerHTML = html; const b = $('#dlgBtns'); b.innerHTML = '';
  for (const [t, fn, cl] of btns) { const e = el('button', { className: cl || '' }, t); e.onclick = () => { sClick(); showScr('dlg', false); UI = null; fn && fn(); }; b.appendChild(e); }
  showScr('dlg', true); if (!COARSE) setTimeout(() => b.firstChild && b.firstChild.focus(), 30);
}
function chain(who, face, parts, end) { const [first, ...rest] = parts; say(who, face, first, [[rest.length ? 'Weiter' : 'Los!', () => rest.length ? chain(who, face, rest, end) : end && end()]]); }
const nano = (html, btns) => say('Nano', '🤖', html, btns || [['OK']]);
function intro() {
  chain('Nano', '🤖', [
    `Hallo${store.name ? ' ' + esc(store.name) : ''}! Ich bin <b>Nano</b>, der Forschungsroboter. 🤖 Willkommen im <b>Nano-Labor</b>!`,
    'Vor dir liegt ein riesiges <b>Hologramm eines menschlichen Körpers</b>. Deine Nano-Kapsel ist so winzig, dass sie mitten durch Haut, Muskeln und Organe fliegen kann.',
    'Fliege zu einem Organ und tippe auf <b>🔍 Erforschen</b>. Lies den Steckbrief gut. Danach kommt ein kurzes Quiz. Mit 4 von 5 richtigen Antworten bekommst du einen ⭐.',
    `${COARSE ? 'Wische links zum Fliegen, rechts zum Umschauen. Mit 🚀 Turbo geht es schneller.' : 'Fliegen mit den Pfeiltasten oder WASD, umschauen mit der Maus, Turbo mit Shift.'} Der gelbe Pfeil zeigt dir das Ziel. Fliege zuerst zum <b>❤️ Herz</b>!`
  ], () => { store.intro = true; save(); });
}
function helpGame() {
  chain('Nano', '🤖', [
    '<b>Erforschen:</b> Fliege zu einem Organ. Lies den Steckbrief und löse das Quiz. 4 von 5 richtig gibt einen ⭐. Alles, was du liest, steht danach im <b>📒 Forscherheft</b>.',
    '<b>Nano-Labor:</b> Dort warten Missionen (Wege durch den Körper ordnen, Gelenk-Paare finden, Notfälle lösen, Verdauung), Experimente zu Puls, Atmung, Muskeln, Auge und Reaktion und Wissensposten, zum Beispiel zu Verletzungen und Krankheiten. Jede geschaffte Aufgabe gibt einen ⭐.',
    '<b>Karte:</b> Mit 🗺️ bringt dich der Autopilot direkt zu einem Organ.',
    '<b>Farben im Körper:</b> Rot sind die Arterien, sie führen das Blut vom Herzen weg. Blau sind die Venen, sie führen es zurück. Helle Wellen zeigen, wohin das Blut fliesst. Gelb leuchten die Nerven. In Wirklichkeit ist Blut immer rot!' + (MOD ? '<br><b>Echte Formen:</b> Die Organe und Knochen stammen aus Messungen eines echten Menschen (Datenbank BodyParts3D).' : '')
  ]);
}

/* =================== Steckbrief mit 3D-Bild =================== */
let PV = null;
function previewRenderer() {
  if (PV) return PV;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(300, 300, false); r.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#405070', 1.1)); const dl = new THREE.DirectionalLight('#ffffff', .9); dl.position.set(3, 5, 6); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(32, 1, .1, 500);
    PV = { r, sc, cam, g: {}, anims: {} };
  } catch (e) { PV = { fail: true }; }
  return PV;
}
function previewOf(id) {
  const P = previewRenderer(); if (P.fail) return null;
  if (!P.g[id]) {
    const an = [], model = buildStation(id, an, true), turn = new THREE.Group(), spin = new THREE.Group();
    turn.rotation.x = id === 'haut' ? .25 : id === 'mund' ? 1.1 : Math.PI / 2; turn.add(model); spin.add(turn); // stehend: Kopf oben, Vorderseite zur Kamera
    spin.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(spin), c = box.getCenter(V(0, 0, 0)), s = box.getSize(V(0, 0, 0));
    turn.position.sub(c); P.g[id] = { spin, r: Math.max(s.x, s.y, s.z) * .5 }; P.anims[id] = an;
  }
  return P.g[id];
}
function spinPic(cv, id) {
  const pv = previewOf(id); if (!pv) { const g = cv.getContext('2d'); g.font = '160px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(KB[id].icon, 150, 160); return; }
  const P = PV; P.sc.add(pv.spin); const t0 = performance.now(); let last = t0;
  P.cam.position.set(0, pv.r * .35, pv.r * 3.8); P.cam.lookAt(0, 0, 0);
  const step = now => {
    if (!cv.isConnected) { P.sc.remove(pv.spin); return; }
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now; pv.spin.rotation.y = Math.sin(t * .5) * .9;
    for (const a of P.anims[id]) a(t, dt);
    P.r.render(P.sc, P.cam); const g = cv.getContext('2d'); g.clearRect(0, 0, 300, 300); g.drawImage(P.r.domElement, 0, 0); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function steckHtml(k) {
  return `<div class="steck"><canvas width="300" height="300" id="sPic"></canvas><table class="sb">${k.steck.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>${k.fakten.map(f => `<div class="fakt">${f}</div>`).join('')}`;
}
function openSteck(id, fromLog) {
  const k = KB[id], first = !B(id);
  if (first) { store.b[id] = { best: 0 }; save(); sScan(); hud(); updLabels(); }
  UI = 'task'; showScr('task', true);
  $('#tHead').textContent = `${k.icon} ${k.n} · ${k.art}`;
  const b = B(id);
  $('#tBody').innerHTML = `${first ? '<p class="mut sm" style="margin:0 0 6px">📒 Neu im Forscherheft! Lies alles gut durch. Danach kommt das Quiz.</p>' : ''}${steckHtml(k)}<div class="btns">${on(id) ? `<button id="sQuiz">${passed(id) ? '🔁 Quiz nochmals' : '🧠 Zum Quiz'}</button>` : ''}${id === 'muskeln' ? '<button class="te" id="sGel">🦴 Gelenke entdecken</button>' : ''}<button class="sec" id="sBack">${fromLog ? 'Zurück zum Forscherheft' : 'Später'}</button></div>${b && b.best ? `<p class="sm mut" style="text-align:center">Bisher bestes Quiz: ${b.best} von ${QN}${passed(id) ? ' ⭐' : ''}</p>` : ''}`;
  spinPic($('#sPic'), id);
  if ($('#sQuiz')) $('#sQuiz').onclick = () => { sClick(); startQuiz({ mode: 'body', id }); };
  $('#sBack').onclick = () => { sClick(); closeTask(); if (fromLog) openLog(); };
  if ($('#sGel')) $('#sGel').onclick = () => { closeTask(); openGelenke(null, 'steck'); };
  $('#task .card').scrollTop = 0;
}

/* =================== Quiz =================== */
let SES = null;
function qWeight(q) { const v = store.q[q.i]; if (!v) return 5; return [7, 4, 2, 1, .6][v[0]] || .6; }
function pickQs(pool, n) {
  const a = pool.slice(), out = [];
  while (out.length < n && a.length) { let tot = 0; for (const q of a) tot += qWeight(q); let r = Math.random() * tot, i = 0; for (; i < a.length - 1; i++) { r -= qWeight(a[i]); if (r <= 0) break; } out.push(a.splice(i, 1)[0]); }
  return out;
}
function bodyPool(id) {
  let pool = FR.filter(q => q.b === id && (!q.e || expert()));
  if (pool.length < QN) pool = pool.concat(FR.filter(q => q.b === id && q.e && !pool.includes(q)));
  return pool;
}
function record(q, ok) {
  if (q.i == null) return; const v = store.q[q.i] || (store.q[q.i] = [0, 0, 0]);
  v[1]++; if (ok) v[0] = Math.min(4, v[0] + 1); else { v[2]++; v[0] = 0; } save();
}
function startQuiz(o) {
  let qs;
  if (o.mode === 'body') { qs = pickQs(bodyPool(o.id), QN); if (qs.length < QN) qs = qs.concat(pickQs(FR.filter(q => q.b === 'all' && !q.e), QN - qs.length)); }
  else if (o.mode === 'blitz') qs = [];
  else qs = o.qs;
  SES = Object.assign({ qs, i: 0, ok: 0, res: [], tries: 0, locked: false }, o);
  if (o.mode === 'blitz') { SES.end = performance.now() + 60000; SES.pool = blitzPool(); }
  UI = 'task'; showScr('task', true); nextQ();
}
function blitzPool() {
  const ids = K.filter(k => on(k.id) && B(k.id)).map(k => k.id); const use = ids.length >= 2 ? ids : K.filter(k => on(k.id)).map(k => k.id);
  const th = THEMEN_A.filter(t => on(t.id) && doneX(t.id)).map(t => t.id);
  return FR.filter(q => (use.includes(q.b) || th.includes(q.b) || q.b === 'all') && (!q.e || expert()));
}
function headText() {
  const s = SES;
  if (s.mode === 'blitz') return `⏱️ Puls-Quiz · ${s.ok} richtig`;
  if (s.mode === 'body') return `🧠 Quiz: ${KB[s.id].icon} ${KB[s.id].n}`;
  return s.title || '🧠 Fragen';
}
function nextQ() {
  const s = SES; s.tries = 0; s.locked = false;
  if (s.mode === 'blitz') { let q; do { q = pick(s.pool); } while (s.pool.length > 3 && s.last && s.last.includes(q)); s.last = [q].concat(s.last || []).slice(0, 6); s.q = q; }
  else s.q = s.qs[s.i];
  const q = s.q; s.order = shuffle(q.a.map((t, j) => ({ t, ok: j === 0 })));
  $('#tHead').textContent = headText();
  const prog = s.mode === 'blitz' ? '<div id="tTimer"><i></i></div>' : `<div class="prog">${s.qs.map((_, j) => `<i class="${s.res[j] === true ? 'on' : s.res[j] === false ? 'bad' : j === s.i ? 'cur' : ''}"></i>`).join('')}</div>`;
  $('#tBody').innerHTML = `${prog}<div class="qq">${esc(q.q)}</div><div class="mc">${s.order.map((o, j) => `<button data-j="${j}">${COARSE ? '' : `<span class="mut">${j + 1}</span>&nbsp; `}${esc(o.t)}</button>`).join('')}</div><div class="fb" id="tFb"></div><div id="tHelp"></div><div class="btns" id="tBtns"></div>`;
  $('#tBody').querySelectorAll('.mc button').forEach(b => b.onclick = () => answer(+b.dataset.j));
}
const praise = () => pick(['Richtig!', 'Super!', 'Genau!', 'Stimmt!', 'Bravo!', 'Toll!']);
function answer(j) {
  const s = SES; if (!s || s.locked) return; const o = s.order[j], btn = $(`.mc button[data-j="${j}"]`), q = s.q;
  if (!btn || btn.disabled) return;
  const fb = $('#tFb');
  if (o.ok) {
    btn.classList.add('ok'); sOk();
    const first = s.tries === 0; record(q, first);
    if (s.mode === 'blitz') { s.ok++; fb.className = 'fb ok'; fb.textContent = praise(); s.locked = true; setTimeout(() => { if (SES === s) { if (performance.now() < s.end) nextQ(); else endQuiz(); } }, 550); $('#tHead').textContent = headText(); return; }
    s.res[s.i] = first; if (first) s.ok++;
    fb.className = 'fb ok'; fb.textContent = first ? praise() : 'Jetzt stimmt es!';
    $('#tHelp').innerHTML = `<div class="helpbox">${esc(q.w)}</div>`;
    s.locked = true; $('#tBody').querySelectorAll('.mc button').forEach(b => b.disabled = !b.classList.contains('ok'));
    nextBtn(s.i + 1 >= s.qs.length ? 'Fertig' : 'Weiter', () => { s.i++; if (s.i >= s.qs.length) endQuiz(); else nextQ(); });
    return;
  }
  sBad(); btn.classList.add('bad'); btn.disabled = true; s.tries++;
  if (s.mode === 'blitz') {
    record(q, false); s.locked = true; const okb = [...$('#tBody').querySelectorAll('.mc button')].find(b => s.order[+b.dataset.j].ok); okb.classList.add('ok');
    fb.className = 'fb bad'; fb.textContent = 'Leider nicht.'; setTimeout(() => { if (SES === s) { if (performance.now() < s.end) nextQ(); else endQuiz(); } }, 1600); return;
  }
  if (s.tries === 1) { fb.className = 'fb bad'; fb.textContent = 'Leider nicht. Versuch es nochmals!'; return; }
  record(q, false); s.res[s.i] = false; s.locked = true;
  const okb = [...$('#tBody').querySelectorAll('.mc button')].find(b => s.order[+b.dataset.j].ok); okb.classList.add('ok');
  fb.className = 'fb bad'; fb.textContent = 'Schau, das ist die richtige Antwort:';
  $('#tHelp').innerHTML = `<div class="helpbox">${esc(q.w)}</div>`;
  nextBtn(s.i + 1 >= s.qs.length ? 'Fertig' : 'Weiter', () => { s.i++; if (s.i >= s.qs.length) endQuiz(); else nextQ(); });
}
function nextBtn(txt, fn) {
  const s = SES; const b = el('button', null, txt); let done = false; const go = () => { if (done || SES !== s) return; done = true; sClick(); fn(); };
  b.onclick = go; $('#tBtns').innerHTML = ''; $('#tBtns').appendChild(b); if (!COARSE) setTimeout(() => b.focus(), 30);
}
function taskKey(e) {
  if (SES && !SES.locked && e.key >= '1' && e.key <= '4') { answer(+e.key - 1); e.preventDefault(); }
  else if (e.key === 'Enter') { const b = $('#tBtns button'); if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === 'Escape') closeTask();
}
function endQuiz() {
  const s = SES; SES = null; showScr('task', false); UI = null;
  if (s.mode === 'body') {
    const k = KB[s.id], b = store.b[s.id] || (store.b[s.id] = { best: 0 }), was = passed(s.id);
    b.best = Math.max(b.best || 0, s.ok); save(); hud(); updLabels();
    if (s.ok >= PASS && !was) { star(`${k.n} erforscht!`); const nx = nextStation(); nano(`Toll! <b>${s.ok} von ${QN}</b> richtig. Du bekommst den Forschungs-Stern für <b>${k.n}</b>. ⭐<br>${nx ? `Nächstes Ziel: <b>${KB[nx].icon} ${KB[nx].n}</b>. Folge dem gelben Pfeil.` : ''}`); }
    else if (s.ok >= PASS) nano(`<b>${s.ok} von ${QN}</b> richtig. Du kennst dich mit dem Thema ${k.n} wirklich aus!`);
    else nano(`Du hast <b>${s.ok} von ${QN}</b> richtig. Für den Stern brauchst du ${PASS}. Lies den Steckbrief nochmals und versuch es dann wieder!`, [['Steckbrief lesen', () => openSteck(s.id)], ['Später', null, 'sec']]);
    return;
  }
  if (s.mode === 'blitz') {
    const rec = s.ok > (store.rec || 0); if (rec) { store.rec = s.ok; save(); sWin(); confetti(); }
    say('Puls-Quiz', '⏱️', `<b>${s.ok}</b> richtige Antworten in 60 Sekunden!${rec ? '<br>🎉 <b>Neuer Rekord!</b>' : `<br>Dein Rekord: ${store.rec}`}`, [['Nochmals!', () => startQuiz({ mode: 'blitz' })], ['Fertig', null, 'sec']]);
    return;
  }
  if (s.done) s.done(s.ok, s.qs.length);
}
function closeTask() { const s = SES; SES = null; showScr('task', false); UI = null; if (s && s.mode === 'body') toast('Du kannst das Quiz später nochmals starten.'); }
$('#tClose').onclick = () => { sClick(); closeTask(); };
function tickTask() {
  const s = SES; if (!s || s.mode !== 'blitz') return; const left = Math.max(0, s.end - performance.now()), bar = $('#tTimer i');
  if (bar) bar.style.width = (left / 600) + '%'; if (left <= 0 && !s.locked) { s.locked = true; endQuiz(); }
}
function star(why) {
  const before = CAPS.filter(l => l.at <= totalStars() - 1).length, after = CAPS.filter(l => l.at <= totalStars()).length;
  sWin(); confetti(); hud(); updLabels(); toast('⭐ ' + why + (after > before ? ' · Neue Kapsel-Farbe! Wähle sie im Menü ☰ unter «Ich».' : ''));
}
function doneExtra(id, why) { if (doneX(id)) return false; store.m[id] = 1; save(); star(why); return true; }

/* =================== Nano-Labor =================== */
function openLabor() {
  sClick(); W.skipLab = false;
  const xs = (list, kind, sub) => list.filter(x => on(x.id)).map(x => `<button data-x="${x.id}" data-kind="${kind}"><span class="n">${x.icon} ${x.n}</span><span class="sm">${doneX(x.id) ? '⭐ geschafft' : sub(x)}</span></button>`).join('');
  const m = xs(MISS_A, 'm', x => x.t), l = xs(LABS_A, 'l', () => 'Experiment'), th = xs(THEMEN_A, 't', x => x.lv);
  let h = `<button class="sec x">✕</button><h2>🔬 Nano-Labor</h2><p class="mut sm">Hier planst du deine Forschung. Jede geschaffte Aufgabe gibt einen ⭐.</p>`;
  if (m) h += `<div class="unitH">🎯 Missionen</div><div class="grid">${m}</div>`;
  if (l) h += `<div class="unitH">🧪 Experimente</div><div class="grid">${l}</div>`;
  if (th) h += `<div class="unitH">📚 Wissensposten</div><div class="grid">${th}</div>`;
  h += `<div class="unitH">🦴 Gelenke</div><div class="grid"><button id="stGel"><span class="n">🦴 Gelenk-Werkstatt</span><span class="sm">6 Gelenkarten am Körper und im Alltag</span></button></div>`;
  h += `<div class="unitH">⏱️ Puls-Quiz</div><p class="sm mut" style="margin:0 0 6px">60 Sekunden, so viele richtige Antworten wie möglich. Rekord: <b>${store.rec || 0}</b></p><div class="row"><button class="te" id="stBlitz">⏱️ Start</button><button class="sec" id="stLog">📒 Forscherheft</button><button class="sec" id="stHelp">🤖 Wie geht das Spiel?</button></div>`;
  panel(h);
  $('#pCard').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { sClick(); const id = b.dataset.x, k = b.dataset.kind; if (k === 'm') openMission(id); else if (k === 't') openThema(id); else openLab(id); });
  $('#stGel').onclick = () => openGelenke(null, 'labor');
  $('#stBlitz').onclick = () => { closePanel(); startQuiz({ mode: 'blitz' }); };
  $('#stLog').onclick = () => openLog();
  $('#stHelp').onclick = () => { closePanel(); helpGame(); };
}

/* =================== Wissensposten =================== */
function openThema(id) {
  const T = TB[id];
  panel(`<button class="sec x">✕</button><h2>${T.icon} ${T.n}</h2><p class="mut sm">📚 ${T.lv}. Lies die Infokarte gut durch. Danach kommen ${QN} Fragen. Mit ${PASS} richtigen gibt es einen ⭐.</p><div class="col">${T.karte.map(f => `<div class="helpbox" style="margin:0">${f}</div>`).join('')}</div><div class="btns"><button id="thQ">${doneX(id) ? '🔁 Quiz nochmals' : '🧠 Zum Quiz'}</button><button class="sec" id="thBack">Zum Labor</button></div>`);
  $('#thBack').onclick = () => openLabor();
  $('#thQ').onclick = () => {
    sClick(); showScr('panel', false);
    startQuiz({ mode: 'thema', id, qs: pickQs(bodyPool(id), QN), title: `🧠 ${T.icon} ${T.n}`, done: ok => {
      if (ok >= PASS) { if (!doneExtra(id, `Wissensposten «${T.n}» geschafft!`)) toast(`${ok} von ${QN} richtig!`); nano(`<b>${ok} von ${QN}</b> richtig. Super geforscht! ⭐`, [['Zum Labor', () => openLabor()], ['Weiterfliegen', null, 'sec']]); }
      else nano(`Du hast <b>${ok} von ${QN}</b> richtig. Für den Stern brauchst du ${PASS}. Lies die Infokarte nochmals!`, [['Infokarte lesen', () => openThema(id)], ['Später', null, 'sec']]);
    } });
  };
}

/* =================== Gelenk-Werkstatt =================== */
// Jede Gelenkart: links das Gelenk am Körper, rechts ein Gegenstand aus dem Alltag, der sich gleich bewegt
const GEL = D.GELENKE || [], GEL_AUF = D.GELENK_AUFBAU || [];
const GC = { bone: '#efe6d2', boneD: '#b9ab8c', kn: '#8fd3ff', sk: '#ffe08a', ink: '#eaf6ff', mut: '#9fc3d8' };
function gBone(g, x1, y1, x2, y2, w) { g.lineCap = 'round'; g.strokeStyle = GC.boneD; g.lineWidth = w + 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = GC.bone; g.lineWidth = w; g.stroke(); }
function gCirc(g, x, y, r, fill, line, lw) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 3; g.stroke(); } }
function gTxt(g, s, x, y, size, col) { g.font = `800 ${size || 18}px Nunito, system-ui, sans-serif`; g.fillStyle = col || GC.mut; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function gRot(g, x, y, a, f) { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); }
function gRR(g, x, y, w, h, r, fill, line) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 3; g.stroke(); } }
const GDRAW = {
  kugel(g, t) {
    const a = Math.sin(t) * .8, f = .55 + .45 * Math.abs(Math.cos(t * .5)); // kreisen: Richtung und Verkürzung
    // Körper: Schulterpfanne und Oberarmkopf
    gRR(g, 40, 70, 70, 150, 18, GC.bone, GC.boneD);
    g.lineWidth = 10; g.strokeStyle = GC.kn; g.beginPath(); g.arc(150, 145, 33, Math.PI * .55, Math.PI * 1.45); g.stroke();
    gRot(g, 150, 145, a, () => gBone(g, 0, 0, 120 * f, 0, 26)); gCirc(g, 150, 145, 27, GC.bone, GC.kn, 5);
    // Alltag: Joystick
    gRR(g, 400, 205, 160, 40, 12, '#2a3d55', '#4f6d8f'); gCirc(g, 480, 200, 18, '#33485f', '#6f90b4', 3);
    const ex = 480 + Math.sin(a) * 85 * f, ey = 200 - Math.cos(a) * 85;
    g.lineCap = 'round'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 12; g.beginPath(); g.moveTo(480, 200); g.lineTo(ex, ey); g.stroke(); gCirc(g, ex, ey, 18, '#ff5a6a', '#fff8', 3);
  },
  scharnier(g, t) {
    const k = .5 + .5 * Math.sin(t), a = k * 2.1;
    gBone(g, 150, 25, 150, 135, 28); gRot(g, 150, 145, a, () => gBone(g, 0, 12, 0, 105, 24));
    g.lineWidth = 7; g.strokeStyle = GC.kn; g.beginPath(); g.arc(150, 143, 18, 0, Math.PI * 2); g.stroke();
    // Laptop von der Seite
    gRR(g, 400, 210, 160, 14, 5, '#9fb3c8', '#dfe9f3');
    gRot(g, 405, 210, -(.15 + k * 1.75), () => { gRR(g, 0, -12, 150, 12, 5, '#cfdbe7', '#fff'); g.fillStyle = '#3fa9f5'; g.fillRect(10, -9, 130, 5); });
    gCirc(g, 405, 210, 6, '#ffd166');
  },
  sattel(g, t) {
    const a = Math.sin(t) * .45, s = .75 + .25 * Math.cos(t * 1.3);
    // Daumen: Mittelhandknochen auf dem sattelförmigen Handwurzelknochen
    g.fillStyle = GC.bone; g.strokeStyle = GC.boneD; g.lineWidth = 3; g.beginPath(); g.moveTo(95, 230); g.lineTo(95, 175); g.quadraticCurveTo(150, 205, 205, 175); g.lineTo(205, 230); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = GC.kn; g.lineWidth = 6; g.beginPath(); g.moveTo(100, 177); g.quadraticCurveTo(150, 205, 200, 177); g.stroke();
    gRot(g, 150, 185, a, () => { g.scale(1, s); gBone(g, 0, -12, 0, -110, 26); gBone(g, 0, -122, 0, -160, 20); });
    // Reiter im Sattel
    g.fillStyle = '#8a5a3b'; g.beginPath(); g.ellipse(480, 235, 110, 35, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#5b3a24'; g.beginPath(); g.moveTo(420, 205); g.quadraticCurveTo(480, 235, 540, 205); g.lineTo(540, 215); g.quadraticCurveTo(480, 245, 420, 215); g.fill();
    gRot(g, 480, 210, a, () => { g.scale(1, s); g.strokeStyle = '#ffd166'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -80); g.stroke(); gCirc(g, 0, -100, 18, '#f0c8a0', '#fff8', 3); g.strokeStyle = '#ffd166'; g.lineWidth = 10; g.beginPath(); g.moveTo(-35, -55); g.lineTo(0, -65); g.lineTo(35, -55); g.stroke(); });
  },
  dreh(g, t) {
    const a = Math.sin(t) * 1.1;
    // Kopf von oben auf den Schultern
    g.fillStyle = '#2b5f80'; g.beginPath(); g.ellipse(150, 150, 110, 40, 0, 0, Math.PI * 2); g.fill();
    gRot(g, 150, 150, a, () => { gCirc(g, -48, 0, 12, '#f0c8a0'); gCirc(g, 48, 0, 12, '#f0c8a0'); gCirc(g, 0, 0, 48, '#f0c8a0', '#fff8', 3); g.fillStyle = '#e0a878'; g.beginPath(); g.moveTo(-10, -44); g.lineTo(0, -66); g.lineTo(10, -44); g.fill(); g.fillStyle = '#5a3a26'; g.beginPath(); g.arc(0, 0, 49, .2, Math.PI - .2); g.fill(); });
    // Bürostuhl von oben
    g.strokeStyle = '#4f6d8f'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const w = i * Math.PI * 2 / 5 + .3; g.beginPath(); g.moveTo(480, 150); g.lineTo(480 + Math.cos(w) * 95, 150 + Math.sin(w) * 95); g.stroke(); gCirc(g, 480 + Math.cos(w) * 95, 150 + Math.sin(w) * 95, 8, '#1a1a1a'); }
    gRot(g, 480, 150, t * .9, () => { gRR(g, -55, -50, 110, 100, 24, '#3fe0c5', '#fff8'); gRR(g, -60, -72, 120, 22, 10, '#1f9e88', '#fff8'); });
    gCirc(g, 480, 150, 9, '#ffd166');
  },
  ei(g, t) {
    const a = Math.sin(t) * .6, s = .8 + .2 * Math.cos(t * 1.4);
    // Unterarm (Elle und Speiche) und Hand
    gBone(g, 30, 135, 120, 135, 14); gBone(g, 30, 160, 120, 160, 14);
    g.strokeStyle = GC.kn; g.lineWidth = 6; g.beginPath(); g.ellipse(138, 148, 14, 30, 0, -Math.PI / 2, Math.PI / 2, true); g.stroke();
    gRot(g, 140, 148, a, () => { g.scale(1, s); g.fillStyle = GC.bone; g.strokeStyle = GC.boneD; g.lineWidth = 3; g.beginPath(); g.ellipse(14, 0, 16, 30, 0, 0, Math.PI * 2); g.fill(); g.stroke(); for (let i = -1.5; i <= 1.5; i++) gBone(g, 34, i * 16, 120 - Math.abs(i) * 12, i * 20, 10); });
    // Ei im Eierbecher
    g.fillStyle = '#ff8fa3'; g.beginPath(); g.moveTo(435, 175); g.quadraticCurveTo(480, 230, 525, 175); g.closePath(); g.fill(); g.fillRect(470, 200, 20, 30); gRR(g, 440, 228, 80, 14, 7, '#ff8fa3');
    gRot(g, 480, 185, a * .6, () => { g.scale(s, 1); g.fillStyle = '#fff3dc'; g.strokeStyle = '#e8d6b0'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -40, 36, 50, 0, 0, Math.PI * 2); g.fill(); g.stroke(); });
    g.fillStyle = '#ff8fa3'; g.beginPath(); g.moveTo(435, 175); g.quadraticCurveTo(480, 215, 525, 175); g.lineTo(520, 190); g.quadraticCurveTo(480, 222, 440, 190); g.fill();
  },
  gleit(g, t) {
    const d = Math.sin(t) * 16;
    gRR(g, 70, 150, 160, 60, 14, GC.bone, GC.boneD); g.fillStyle = GC.kn; g.fillRect(78, 144, 144, 8);
    gRR(g, 70 + d, 82, 160, 60, 14, GC.bone, GC.boneD);
    g.strokeStyle = GC.sk; g.lineWidth = 3; g.beginPath(); g.moveTo(100, 125); g.lineTo(80, 125); g.moveTo(200, 125); g.lineTo(220, 125); g.stroke();
    gTxt(g, '⟷', 150 + d, 112, 28, '#5a4a2a');
    // Schublade
    gRR(g, 400, 60, 160, 180, 10, '#7a5236', '#a8785a'); gRR(g, 412, 72, 136, 70, 6, '#5d3d27');
    const o = 50 * (.5 + .5 * Math.sin(t)); gRR(g, 412 - o, 155, 136, 70, 6, '#c08a5e', '#e2b38a'); gRR(g, 460 - o, 183, 40, 12, 6, '#ffd166');
  }
};
// weitere Alltagsbeispiele (rechte Bildhälfte, Mitte x 480)
const ALLD = {
  'Anhängerkupplung'(g, t) {
    const a = Math.sin(t) * .35, f = .8 + .2 * Math.cos(t * 1.3);
    gRR(g, 340, 120, 80, 70, 14, '#d64550', '#ff8a8a'); gCirc(g, 375, 195, 18, '#222', '#555', 4);
    g.strokeStyle = '#555'; g.lineWidth = 8; g.beginPath(); g.moveTo(420, 175); g.lineTo(445, 175); g.stroke(); gCirc(g, 450, 175, 10, '#c0c0c0', '#fff', 2);
    gRot(g, 450, 175, a, () => { g.scale(f, 1); g.strokeStyle = '#3b4b5c'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(60, 0); g.stroke(); gRR(g, 60, -50, 110, 70, 8, '#9fb3c8', '#dfe9f3'); gCirc(g, 115, 28, 16, '#222', '#555', 4); });
    gCirc(g, 450, 175, 10, '#c0c0c0', '#fff', 2);
  },
  'Kamera-Stativ'(g, t) {
    g.strokeStyle = '#4f6d8f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(480, 170); g.lineTo(430, 250); g.moveTo(480, 170); g.lineTo(530, 250); g.moveTo(480, 170); g.lineTo(480, 255); g.stroke();
    gCirc(g, 480, 160, 13, '#c0c0c0', '#fff', 2);
    gRot(g, 480, 160, Math.sin(t) * .5, () => { g.scale(.75 + .25 * Math.cos(t * .9), 1); gRR(g, -45, -78, 90, 55, 10, '#2a2a2a', '#666'); gCirc(g, 0, -50, 18, '#3fa9f5', '#9ad1ff', 3); gRR(g, -10, -24, 20, 14, 3, '#555'); });
  },
  'Türe'(g, t) {
    const k = .5 + .5 * Math.sin(t), w = 120 * Math.cos(k * 1.3);
    gRR(g, 410, 40, 140, 210, 4, null, '#a8785a'); g.fillStyle = '#2a1a10'; g.fillRect(414, 44, 132, 202);
    g.fillStyle = '#c08a5e'; g.beginPath(); g.moveTo(415, 45); g.lineTo(415 + w, 45 + 18 * k); g.lineTo(415 + w, 245 - 18 * k); g.lineTo(415, 245); g.closePath(); g.fill(); g.strokeStyle = '#e2b38a'; g.lineWidth = 3; g.stroke();
    gCirc(g, 415 + w * .85, 150, 6, '#ffd166'); g.fillStyle = '#ffd166'; g.fillRect(410, 70, 8, 22); g.fillRect(410, 200, 8, 22);
  },
  'Wäscheklammer'(g, t) {
    const a = (.5 + .5 * Math.sin(t)) * .45;
    gRot(g, 545, 150, -a, () => gRR(g, -150, -14, 175, 14, 5, '#e9c46a', '#fff3'));
    gRot(g, 545, 150, a, () => gRR(g, -150, 0, 175, 14, 5, '#e9c46a', '#fff3'));
    gCirc(g, 545, 150, 10, '#c0c0c0', '#fff', 2);
  },
  'Velofahrer'(g, t) {
    const a = Math.sin(t) * .3, s = .8 + .2 * Math.cos(t * 1.3);
    g.strokeStyle = '#4f6d8f'; g.lineWidth = 5; gCirc(g, 420, 230, 30, null, '#4f6d8f', 5); gCirc(g, 545, 230, 30, null, '#4f6d8f', 5);
    g.beginPath(); g.moveTo(420, 230); g.lineTo(470, 230); g.lineTo(480, 185); g.lineTo(530, 180); g.lineTo(545, 230); g.moveTo(470, 230); g.lineTo(530, 180); g.stroke();
    gRR(g, 465, 177, 32, 10, 5, '#222');
    gRot(g, 480, 177, a, () => { g.scale(1, s); g.strokeStyle = '#ffd166'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(18, -70); g.moveTo(16, -60); g.lineTo(50, -20); g.stroke(); gCirc(g, 22, -92, 16, '#f0c8a0', '#fff8', 3); });
  },
  'Kartoffelchip'(g, t) {
    gRot(g, 480, 150, Math.sin(t) * .25, () => { g.scale(1, .8 + .2 * Math.cos(t * 1.2));
      g.fillStyle = '#f2c14e'; g.strokeStyle = '#c9962b'; g.lineWidth = 4; g.beginPath(); g.moveTo(-90, -20); g.quadraticCurveTo(0, -95, 90, -20); g.quadraticCurveTo(70, 30, 90, 40); g.quadraticCurveTo(0, 0, -90, 40); g.quadraticCurveTo(-70, 30, -90, -20); g.fill(); g.stroke();
      g.strokeStyle = '#d9a63a'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-70, i * 12); g.quadraticCurveTo(0, i * 12 - 40 + Math.abs(i) * 6, 70, i * 12); g.stroke(); } });
  },
  'Türfalle'(g, t) {
    gRR(g, 420, 60, 120, 190, 8, '#c08a5e', '#e2b38a'); gCirc(g, 460, 140, 20, '#c0c0c0', '#fff', 3);
    gRot(g, 460, 140, (.5 + .5 * Math.sin(t)) * .8, () => gRR(g, -6, -9, 90, 18, 9, '#d9d9d9', '#fff'));
    gRR(g, 452, 175, 16, 26, 4, '#555');
  },
  'Schraubdeckel'(g, t) {
    gRR(g, 440, 120, 80, 130, 18, 'rgba(120,200,255,.35)', '#9ad1ff'); gRR(g, 455, 100, 50, 25, 6, 'rgba(120,200,255,.35)', '#9ad1ff');
    g.save(); g.beginPath(); g.rect(450, 70, 60, 34); g.clip(); gRR(g, 450, 70, 60, 34, 6, '#e8384f');
    g.strokeStyle = '#9b1c2c'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = 450 + ((i * 15 + t * 30) % 120) - 30; g.beginPath(); g.moveTo(x, 72); g.lineTo(x, 102); g.stroke(); } g.restore();
    gTxt(g, '↻', 545, 87, 34, '#ffd166');
  },
  'Autospiegel'(g, t) {
    gRR(g, 520, 120, 40, 90, 8, '#d64550', '#ff8a8a'); g.fillStyle = '#333'; g.fillRect(505, 155, 20, 16);
    gRot(g, 470, 163, Math.sin(t) * .3, () => { g.scale(.8 + .2 * Math.cos(t * 1.3), 1); g.fillStyle = '#d64550'; g.beginPath(); g.ellipse(0, 0, 55, 38, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#bfe3ff'; g.beginPath(); g.ellipse(0, 0, 45, 29, 0, 0, Math.PI * 2); g.fill(); });
  },
  'Schreibtischlampe'(g, t) {
    gRR(g, 420, 235, 110, 16, 8, '#4f6d8f'); g.strokeStyle = '#9fb3c8'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(475, 235); g.lineTo(440, 150); g.lineTo(500, 90); g.stroke(); gCirc(g, 500, 90, 8, '#ffd166');
    gRot(g, 500, 90, .6 + Math.sin(t) * .45, () => { g.scale(1, .8 + .2 * Math.cos(t * 1.3)); g.fillStyle = '#3fe0c5'; g.beginPath(); g.moveTo(0, 0); g.lineTo(55, -25); g.lineTo(75, 25); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,230,140,.35)'; g.beginPath(); g.moveTo(65, 0); g.lineTo(140, -30); g.lineTo(150, 60); g.closePath(); g.fill(); });
  },
  'Schiebetüre'(g, t) {
    g.fillStyle = '#2a3d55'; g.fillRect(380, 50, 200, 8); g.fillRect(380, 240, 200, 6); gRR(g, 470, 58, 90, 182, 4, '#5d3d27');
    const o = 80 * (.5 + .5 * Math.sin(t)); gRR(g, 390 + o, 58, 90, 182, 4, 'rgba(160,210,255,.6)', '#dfe9f3'); gRR(g, 465 + o, 140, 6, 30, 3, '#ffd166');
  },
  'Spielkarten'(g, t) {
    for (let i = 0; i < 5; i++) { const o = Math.sin(t + i * .5) * 8 * i; gRot(g, 470 + o, 160 - i * 6, -.1, () => { gRR(g, -45, -65, 90, 130, 10, '#fff', '#c9d6e3'); gTxt(g, ['♥', '♠', '♦', '♣', '★'][i], 0, 0, 34, i % 2 ? '#222' : '#e8384f'); }); }
  }
};
function gAufbau(g) {
  g.clearRect(0, 0, 640, 300);
  // Kapsel
  g.fillStyle = 'rgba(255,224,138,.18)'; g.strokeStyle = 'rgba(255,224,138,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(250, 150, 95, 62, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  // Knochen oben mit Gelenkkopf, unten mit Pfanne
  gBone(g, 250, 10, 250, 120, 60); gCirc(g, 250, 120, 42, GC.bone, null); g.strokeStyle = GC.kn; g.lineWidth = 8; g.beginPath(); g.arc(250, 120, 40, .15, Math.PI - .15); g.stroke();
  g.fillStyle = GC.bone; g.beginPath(); g.moveTo(195, 290); g.lineTo(195, 165); g.quadraticCurveTo(250, 215, 305, 165); g.lineTo(305, 290); g.closePath(); g.fill();
  g.strokeStyle = GC.kn; g.lineWidth = 8; g.beginPath(); g.moveTo(200, 168); g.quadraticCurveTo(250, 212, 300, 168); g.stroke();
  // Bänder
  g.strokeStyle = '#f7f7f7'; g.lineWidth = 6; g.beginPath(); g.moveTo(206, 95); g.lineTo(196, 205); g.moveTo(294, 95); g.lineTo(304, 205); g.stroke();
  const lab = (x1, y1, x2, y2, s, c) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.font = '800 17px Nunito, system-ui, sans-serif'; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, x2 + 6, y2); };
  lab(270, 70, 380, 40, 'Gelenkkopf', GC.ink); lab(290, 150, 380, 95, 'Knorpel', GC.kn); lab(255, 172, 380, 150, 'Gelenkschmiere', GC.sk); lab(330, 175, 380, 200, 'Gelenkkapsel', GC.sk); lab(285, 240, 380, 250, 'Gelenkpfanne', GC.ink); lab(198, 160, 100, 200, '', '#f7f7f7');
  g.font = '800 17px Nunito, system-ui, sans-serif'; g.fillStyle = '#f7f7f7'; g.textAlign = 'right'; g.fillText('Band', 95, 200);
  g.fillStyle = 'rgba(255,224,138,.7)'; g.beginPath(); g.ellipse(250, 168, 30, 5, 0, 0, Math.PI * 2); g.fill();
}
// 3D-Modelle der Gelenkarten (nach den Modellzeichnungen im Dossier): Knochen als Stäbe, Gelenkflächen genau geformt
const G3 = {};
function gelModel(id) {
  if (G3[id]) return G3[id];
  const mB = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .55 }), mK = new THREE.MeshStandardMaterial({ color: '#8fd3ff', roughness: .35, side: THREE.DoubleSide }), mM = new THREE.MeshStandardMaterial({ color: '#ff8fa3', roughness: .5 });
  const root = new THREE.Group(), mov = new THREE.Group(); root.add(mov);
  const rod = (len, y, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r || .32, r || .32, len, 28), mB); m.position.y = y; return m; };
  const mark = (y, r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, (r || .32) * 2.08), mM); m.position.y = y; return m; }; // Farbstreifen: so sieht man Drehungen
  let anim;
  if (id === 'scharnier') { // Rolle in einer Rinne: nur um eine Achse
    root.add(rod(2.2, -1.75)); const rin = new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, 1.7, 40, 1, true, Math.PI / 2, Math.PI), mK); rin.rotation.z = Math.PI / 2; rin.rotation.y = 0; root.add(rin);
    const sock = new THREE.Mesh(new THREE.BoxGeometry(1.7, .5, 1.6), mB); sock.position.y = -.85; root.add(sock);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, 1.6, 40), mB); roll.rotation.z = Math.PI / 2; mov.add(roll); mov.add(rod(2.2, 1.3)); mov.add(mark(1.2));
    anim = t => { mov.rotation.x = -(.5 + .5 * Math.sin(t)) * 1.3; };
  } else if (id === 'kugel') { // Kugel in einer Pfanne: alle Richtungen
    root.add(rod(2.2, -1.85)); const cup = new THREE.Mesh(new THREE.SphereGeometry(.82, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mK); root.add(cup);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.84, .5, .7, 40), mB); ring.position.y = -.95; root.add(ring);
    mov.add(new THREE.Mesh(new THREE.SphereGeometry(.72, 40, 24), mB)); mov.add(rod(2.2, 1.5)); mov.add(mark(1.3));
    anim = t => { mov.rotation.x = Math.sin(t) * .6; mov.rotation.z = Math.cos(t) * .6; mov.rotation.y = t * .3; };
  } else if (id === 'ei') { // ovaler Kopf in ovaler Pfanne: zwei Richtungen, kein Drehen
    root.add(rod(2.2, -1.85)); const cup = new THREE.Mesh(new THREE.SphereGeometry(.82, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mK); cup.scale.set(1.5, .8, .95); root.add(cup);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.84, .5, .6, 40), mB); ring.scale.set(1.5, 1, .95); ring.position.y = -.85; root.add(ring);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(.72, 40, 24), mB); egg.scale.set(1.5, .8, .95); mov.add(egg); mov.add(rod(2.2, 1.4)); mov.add(mark(1.3));
    anim = t => { mov.rotation.x = Math.sin(t) * .45; mov.rotation.z = Math.sin(t * 1.3 + 1) * .3; };
  } else if (id === 'sattel') { // zwei Sättel quer aufeinander: zwei Richtungen
    const sad = (top) => { const g = new THREE.BoxGeometry(1.6, 1, 1.6, 24, 2, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if ((top && y > 0) || (!top && y < 0)) p.setY(i, y + .55 * (x * x - z * z) * .5); } g.computeVertexNormals(); return g; };
    const lo = new THREE.Mesh(sad(true), mB); lo.position.y = -.5; root.add(lo); root.add(rod(2, -1.9));
    const knor = new THREE.Mesh(new THREE.BoxGeometry(1.62, .06, 1.62, 24, 1, 24), mK); { const p = knor.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + .55 * (x * x - z * z) * .5); } knor.geometry.computeVertexNormals(); } knor.position.y = .03; root.add(knor);
    const up = new THREE.Mesh(sad(false), mB); up.position.y = .56; mov.add(up); mov.add(rod(2, 2)); mov.add(mark(1.6));
    anim = t => { mov.rotation.z = Math.sin(t) * .28; mov.rotation.x = Math.sin(t * 1.3 + 1) * .28; };
  } else if (id === 'dreh') { // Zapfen dreht sich in einem Ring
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.18, 3.8, 1.2), mB); plate.position.set(-1.05, -.3, 0); root.add(plate);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.7, .3, .5), mB); arm.position.set(-.7, .2, 0); root.add(arm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .16, 16, 40), mK); ring.rotation.x = Math.PI / 2; ring.position.y = .2; root.add(ring);
    mov.add(rod(4.4, 0, .3)); mov.add(mark(1.3, .3)); mov.add(mark(-1.3, .3));
    anim = t => { mov.rotation.y = Math.sin(t) * 1.6; };
  } else { // flaches Gelenk: zwei Platten gleiten aufeinander
    const lo = new THREE.Mesh(new THREE.BoxGeometry(2, .7, 1.5), mB); lo.position.y = -.4; root.add(lo); const k = new THREE.Mesh(new THREE.BoxGeometry(2, .06, 1.5), mK); root.add(k);
    const up = new THREE.Mesh(new THREE.BoxGeometry(2, .7, 1.5), mB); up.position.y = .4; mov.add(up); mov.add(mark(.4, .78));
    anim = t => { mov.position.x = Math.sin(t) * .35; mov.position.z = Math.sin(t * .8 + 1) * .15; };
  }
  root.rotation.x = .28; root.rotation.y = -.5;
  return (G3[id] = { root, anim, dist: id === 'dreh' ? 10 : id === 'gleit' ? 6.8 : 9.6 });
}
// Echte Knochen je Gelenkart (BodyParts3D, CC BY 4.0, modelle/gelenke.json, Zehntelmillimeter um den Drehpunkt)
let GELJ = null, GELV = 'echt'; const G3E = {};
const GEL_ECHT = { kugel: 'Schulter', scharnier: 'Knie', sattel: 'Daumenwurzel', dreh: 'oberste Halswirbel', ei: 'Handgelenk', gleit: 'Handwurzel' };
function gelLoad() { if (!GELJ) GELJ = fetch('modelle/gelenke.json').then(r => r.ok ? r.json() : null).catch(() => null); return GELJ; }
function gelEcht(id, J) {
  if (G3E[id]) return G3E[id]; const d = J && J[id]; if (!d) return null;
  const mF = new THREE.MeshStandardMaterial({ color: '#e9dfc8', roughness: .6, side: THREE.DoubleSide }), mM = new THREE.MeshStandardMaterial({ color: '#ffcf8a', roughness: .5, emissive: '#3a2200', emissiveIntensity: .25, side: THREE.DoubleSide });
  const root = new THREE.Group(), body = new THREE.Group(), mov = new THREE.Group(); root.add(body); body.add(mov);
  const mesh = (q, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setIndex(q.i); g.computeVertexNormals(); return new THREE.Mesh(g, m); };
  d.fix.forEach(q => body.add(mesh(q, mF))); d.mov.forEach(q => mov.add(mesh(q, mM)));
  const box = new THREE.Box3().setFromObject(body), c = box.getCenter(V(0, 0, 0)), r = box.getSize(V(0, 0, 0)).length() / 2, k = 2.4 / r;
  body.scale.setScalar(k); body.position.copy(c).multiplyScalar(-k);
  const view = { kugel: [.1, .15], scharnier: [.1, -1.45], sattel: [.2, 2.6], dreh: [.75, 0], ei: [.1, -1.2], gleit: [.25, 2.9] }[id]; root.rotation.set(view[0], view[1], 0);
  const anim = {
    kugel: t => { mov.rotation.z = .35 + .45 * (.5 + .5 * Math.sin(t)); mov.rotation.x = -.45 * Math.cos(t); },
    scharnier: t => { mov.rotation.x = (.5 + .5 * Math.sin(t)) * 1.5; },
    sattel: t => { mov.rotation.x = .3 * Math.sin(t); mov.rotation.z = .3 * Math.sin(t * 1.3 + 1); },
    dreh: t => { mov.rotation.y = .6 * Math.sin(t); },
    ei: t => { mov.rotation.x = -.6 * Math.sin(t); mov.rotation.z = .25 * Math.sin(t * 1.3 + 1); },
    gleit: t => { mov.position.set(30 * Math.sin(t), 20 * Math.sin(t * .8 + 1), 0); }
  }[id];
  return (G3E[id] = { root, anim, dist: 9.2 });
}
let GELA = null;
function gelPick(my, k) { my.k = k; document.querySelectorAll('#gAll [data-k]').forEach(b => b.classList.toggle('sec', +b.dataset.k !== k)); }
function gelAnim(cv, id) {
  const my = GELA = { cv, id, t0: performance.now(), tk: performance.now(), k: GELA && GELA.id === id ? GELA.k : 0, pick: GELA && GELA.id === id && GELA.pick }, g = cv.getContext('2d'), G = GEL.find(x => x.id === id);
  gelPick(my, my.k);
  const P = previewRenderer(), echt = !P.fail && GELV === 'echt' && GELJ && GELJ.val ? gelEcht(id, GELJ.val) : null, M = P.fail ? null : echt || gelModel(id);
  if (M) { P.sc.add(M.root); P.cam.position.set(0, .8, M.dist); P.cam.lookAt(0, 0, 0); }
  const step = now => {
    if (GELA !== my || !cv.isConnected) { if (M) P.sc.remove(M.root); return; }
    const t = (now - my.t0) / 1000 * 1.6; g.clearRect(0, 0, 640, 300);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(320, 20, 2, 260);
    GDRAW[id](g, t);
    const ex = G.mehr && my.k ? G.mehr[my.k - 1] : null; if (ex) { g.clearRect(322, 0, 318, 268); ALLD[ex[0]](g, t); }
    if (!my.pick && now - my.tk > 6000) { my.tk = now; gelPick(my, ((my.k || 0) + 1) % ((G.mehr || []).length + 1)); }
    if (M) { M.anim(t * .8); P.r.render(P.sc, P.cam); g.clearRect(0, 0, 319, 268); g.drawImage(P.r.domElement, 25, -2, 270, 270); } gTxt(g, echt ? '🦴 Echte Knochen: ' + GEL_ECHT[id] : '🔧 Modell: ' + G.bild[0], 160, 282, 17, GC.ink); gTxt(g, '🏠 ' + (ex ? ex[0] : G.bild[1]), 480, 282, 17, GC.ink);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function openGelenke(sel, from) {
  sClick();
  const G = GEL.find(x => x.id === sel);
  let h = `<button class="sec x">✕</button><h2>🦴 Gelenk-Werkstatt</h2>`;
  if (!G) {
    h += `<p class="mut sm" style="margin:0 0 6px">In einem <b>Gelenk</b> treffen zwei Knochen beweglich aufeinander. Je nach Form bewegt es sich anders. Viele Gegenstände im Alltag funktionieren genau gleich!</p>
    <div class="lab gel"><canvas id="gAuf" width="640" height="300"></canvas></div><div class="col" style="margin-top:6px">${GEL_AUF.map(f => `<div class="helpbox" style="margin:0">${f}</div>`).join('')}</div>
    <div class="unitH">Gelenkarten: tippe eine an</div>`;
  } else {
    h += `<div class="unitH" style="margin-top:0">${G.icon} ${G.n}: bewegt sich ${G.bew}</div><div class="row" style="margin:0 0 6px"><button class="${GELV === 'echt' ? '' : 'sec'}" id="gEcht">🦴 Echte Knochen</button><button class="${GELV === 'modell' ? '' : 'sec'}" id="gMod">🔧 Modell</button></div><div class="lab gel"><canvas id="gCv" width="640" height="300"></canvas></div><div class="row" id="gAll" style="margin:6px 0 0;justify-content:center">${[G.bild[1]].concat((G.mehr || []).map(m => m[0])).map((n, k) => `<button class="${k ? 'sec' : ''}" data-k="${k}" style="min-height:36px;padding:4px 12px;font-size:15px">🏠 ${n}</button>`).join('')}</div>
    <div class="col" style="margin-top:6px"><div class="helpbox" style="margin:0">🔧 <b>So ist es gebaut:</b> ${G.bau}</div><div class="helpbox" style="margin:0">🧍 <b>Am Körper:</b> ${G.koerper}</div><div class="helpbox" style="margin:0">🏠 <b>Im Alltag:</b> ${G.alltag}</div>${(G.mehr || []).map(m => `<div class="helpbox" style="margin:0">🏠 <b>${m[0]}:</b> ${m[1]}</div>`).join('')}<div class="helpbox" style="margin:0">✋ <b>Probier es aus:</b> ${G.probier}</div></div>
    <div class="unitH">Weitere Gelenkarten</div>`;
  }
  h += `<div class="grid">${GEL.map(x => `<button data-g="${x.id}" class="${x.id === sel ? 'cur' : ''}"><span class="n">${x.icon} ${x.n}</span><span class="sm">${x.kurz}</span></button>`).join('')}</div>
  <div class="btns"><button id="gQuiz">🧠 Gelenk-Quiz</button>${on('gelpaar') ? '<button class="te" id="gPaar">🔗 Gelenk-Paare</button>' : ''}${G ? '<button class="sec" id="gHome">🔧 Aufbau eines Gelenks</button>' : ''}<button class="sec" id="gBack">${from === 'steck' ? 'Zurück zum Steckbrief' : 'Zum Labor'}</button></div>`;
  panel(h);
  if (G) {
    const go = () => { if ($('#gCv')) gelAnim($('#gCv'), G.id); };
    if (GELV === 'echt' && !(GELJ && GELJ.val)) { go(); gelLoad().then(v => { GELJ.val = v; if (v && GELA && GELA.id === G.id) go(); }); } else go();
    $('#pCard').querySelectorAll('#gAll [data-k]').forEach(b => b.onclick = () => { sClick(); if (GELA) { GELA.pick = true; gelPick(GELA, +b.dataset.k); } });
    $('#gEcht').onclick = () => { GELV = 'echt'; openGelenke(G.id, from); }; $('#gMod').onclick = () => { GELV = 'modell'; openGelenke(G.id, from); };
  } else { GELA = null; gAufbau($('#gAuf').getContext('2d')); }
  $('#pCard').querySelectorAll('[data-g]').forEach(b => b.onclick = () => openGelenke(b.dataset.g, from));
  if ($('#gHome')) $('#gHome').onclick = () => openGelenke(null, from);
  $('#gBack').onclick = () => { sClick(); GELA = null; if (from === 'steck') { closePanel(); openSteck('muskeln'); } else openLabor(); };
  if ($('#gPaar')) $('#gPaar').onclick = () => { sClick(); GELA = null; openGelPaar(); };
  $('#gQuiz').onclick = () => {
    sClick(); GELA = null; showScr('panel', false);
    startQuiz({ mode: 'thema', id: 'gelenke', qs: pickQs(bodyPool('gelenke'), QN), title: '🧠 🦴 Gelenk-Quiz', done: ok => nano(`<b>${ok} von ${QN}</b> richtig. ${ok >= PASS ? 'Du kennst dich mit Gelenken aus! 🦴' : 'Schau dir die Gelenkarten nochmals an.'}`, [['Zur Gelenk-Werkstatt', () => openGelenke(null, from)], ['Weiterfliegen', null, 'sec']]) });
  };
}

/* =================== Missionen =================== */
const dot = c => `<i style="background:radial-gradient(circle at 35% 35%,#fff8 0,${c} 45%,#0006 100%)"></i>`;
function openMission(id) {
  if (id === 'systeme') return openSysteme();
  if (id === 'gelpaar') return openGelPaar();
  if (id === 'notfall') return openNotfall();
  if (id === 'verdau') return openVerdau();
  const M = MISS.find(x => x.id === id), seq = M.seq, st = { step: 0, err: 0 };
  const chips = shuffle(seq.map((n, i) => i));
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>${M.intro}</p>
  <div class="slots" id="mSlots"><span class="sun">${M.start}</span></div>
  <div class="chips" id="mChips">${chips.map(i => `<button data-p="${i}">${dot(M.c[i])}${seq[i]}</button>`).join('')}</div><div class="fb" id="mFb"></div><div id="mEnd"></div>`);
  $('#pCard').querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const i = +b.dataset.p;
    if (i === st.step) {
      sOk(); b.classList.add('done'); $('#mSlots').insertAdjacentHTML('beforeend', `<span>➜</span><span>${dot(M.c[i])}${seq[i]}</span>`); st.step++; $('#mFb').textContent = '';
      if (st.step === seq.length) finish();
    } else {
      sBad(); st.err++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      $('#mFb').className = 'fb bad'; $('#mFb').textContent = st.step ? `Nicht ganz. Was kommt nach «${seq[st.step - 1]}»?` : 'Nicht ganz. Wo beginnt der Weg?';
    }
  });
  function finish() {
    const ok = st.err <= 2;
    $('#mFb').className = 'fb ' + (ok ? 'ok' : 'bad');
    $('#mFb').textContent = ok ? `Geschafft${st.err ? ` mit ${st.err} Fehler${st.err > 1 ? 'n' : ''}` : ' ohne Fehler'}!` : `Fertig, aber mit ${st.err} Fehlern. Für den Stern dürfen es höchstens 2 sein.`;
    $('#mEnd').innerHTML = `<div class="helpbox">${M.end}</div><div class="btns">${ok ? '' : '<button id="mAgain">Nochmals</button>'}<button class="sec" id="mBack">Zum Labor</button></div>`;
    if (ok) doneExtra(id, `Mission «${M.n}» geschafft!`);
    if ($('#mAgain')) $('#mAgain').onclick = () => { sClick(); openMission(id); };
    $('#mBack').onclick = () => openLabor();
  }
}
const SYS = { v: { n: 'Verdauung', icon: '🍎', cl: 'co' }, a: { n: 'Atmung', icon: '🌬️', cl: 'te' }, k: { n: 'Kreislauf', icon: '❤️', cl: 'co' }, b: { n: 'Bewegung', icon: '🦴', cl: '' }, s: { n: 'Nerven und Sinne', icon: '🧠', cl: 'te' } };
const SYS_ITEMS = [['Magen', 'v'], ['Dünndarm', 'v'], ['Leber', 'v'], ['Speiseröhre', 'v'], ['Lunge', 'a'], ['Luftröhre', 'a'], ['Bronchien', 'a'], ['Herz', 'k'], ['Arterie', 'k'], ['Vene', 'k'], ['Oberschenkelknochen', 'b'], ['Bizeps', 'b'], ['Kniegelenk', 'b'], ['Gehirn', 's'], ['Auge', 's'], ['Rückenmark', 's'], ['Ohr', 's']];
function openSysteme() {
  const M = MISS.find(x => x.id === 'systeme'), q = shuffle(SYS_ITEMS.slice()).slice(0, 10); let i = 0, err = 0;
  const draw = () => {
    if (i >= q.length) return finish();
    const [n] = q[i];
    $('#fArea').innerHTML = `<div class="chips"><button style="font-size:22px;pointer-events:none">${n}</button></div><div class="row" style="justify-content:center">${Object.entries(SYS).map(([k, f]) => `<button class="${f.cl}" data-f="${k}">${f.icon} ${f.n}</button>`).join('')}</div>`;
    $('#fArea').querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      const [nm, right] = q[i], ok = b.dataset.f === right;
      if (ok) { sOk(); $('#fFb').className = 'fb ok'; $('#fFb').textContent = `${praise()} ${nm}: ${SYS[right].n}.`; }
      else { sBad(); err++; $('#fFb').className = 'fb bad'; $('#fFb').textContent = `${nm} gehört zu «${SYS[right].n}».`; }
      $('#f' + right).insertAdjacentHTML('beforeend', `<span>${nm}</span>`);
      i++; draw();
    });
  };
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>Organe arbeiten in Teams zusammen, den <b>Organsystemen</b>. Zu welchem System gehört der Körperteil?</p>
  <div id="fArea"></div><div class="fb" id="fFb"></div>
  <div class="row" style="align-items:flex-start">${Object.entries(SYS).map(([k, f]) => `<div style="flex:1;min-width:130px"><div class="unitH">${f.icon} ${f.n}</div><div class="slots" id="f${k}"></div></div>`).join('')}</div><div id="fEnd"></div>`);
  draw();
  function finish() {
    const ok = err <= 2;
    $('#fArea').innerHTML = '<div class="helpbox">Kein Organsystem arbeitet allein: Die <b>Atmung</b> holt Sauerstoff, die <b>Verdauung</b> Nährstoffe. Der <b>Kreislauf</b> verteilt beides. <b>Nerven</b> steuern alles und mit <b>Knochen und Muskeln</b> bewegst du dich.</div>';
    $('#fEnd').innerHTML = `<div class="btns">${ok ? '' : '<button id="fAgain">Nochmals</button>'}<button class="sec" id="fBack">Zum Labor</button></div>`;
    if (ok) doneExtra('systeme', `Mission «${M.n}» geschafft!`); else { $('#fFb').className = 'fb bad'; $('#fFb').textContent = `${err} Fehler. Für den Stern dürfen es höchstens 2 sein.`; }
    if ($('#fAgain')) $('#fAgain').onclick = () => { sClick(); openSysteme(); };
    $('#fBack').onclick = () => openLabor();
  }
}

/* =================== Neue Missionen (Dezember 2026) =================== */
// Gelenk-Paare: Körperstelle und Alltagsgegenstand mit der gleichen Gelenkart verbinden
function openGelPaar() {
  const M = MISS2.find(x => x.id === 'gelpaar'), GK = D.GELENK_KOERPER || {}, AI = D.ALLTAG_ICON || {};
  const pools = GEL.map(g => ({ g, body: shuffle((GK[g.id] || [g.bild[0]]).slice()), obj: shuffle([g.bild[1]].concat((g.mehr || []).map(m => m[0]))) }));
  const RUNDEN = 2, st = { r: 0, err: 0, sel: null, left: 0 };
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>Welche Körperstelle bewegt sich gleich wie welcher Gegenstand? Tippe links eine Körperstelle an und dann rechts den passenden Gegenstand.</p>
  <div class="sm mut" id="gpR"></div><div class="pair"><div><div class="unitH">🧍 Am Körper</div><div class="col" id="gpL"></div></div><div><div class="unitH">🏠 Im Alltag</div><div class="col" id="gpO"></div></div></div>
  <div class="fb" id="gpFb"></div><div class="col" id="gpDone"></div><div id="gpEnd"></div>`);
  function runde() {
    const items = pools.map(p => ({ g: p.g, b: p.body[st.r % p.body.length], o: p.obj[st.r % p.obj.length] }));
    st.left = items.length; st.sel = null;
    $('#gpR').textContent = `Runde ${st.r + 1} von ${RUNDEN}`;
    $('#gpL').innerHTML = shuffle(items.slice()).map(it => `<button class="sec" data-gb="${it.g.id}">${esc(it.b)}</button>`).join('');
    $('#gpO').innerHTML = shuffle(items.slice()).map(it => `<button class="sec" data-go="${it.g.id}" data-name="${esc(it.o)}">${AI[it.o] || '🏠'} ${esc(it.o)}</button>`).join('');
    const all = $('#pCard').querySelectorAll('[data-gb],[data-go]');
    all.forEach(b => b.onclick = () => {
      if (b.disabled) return; sClick();
      if (!st.sel || (st.sel.dataset.gb !== undefined) === (b.dataset.gb !== undefined)) { if (st.sel) st.sel.classList.remove('sel'); st.sel = b; b.classList.add('sel'); return; }
      const a = st.sel, bb = a.dataset.gb !== undefined ? a : b, oo = a === bb ? b : a; a.classList.remove('sel'); st.sel = null;
      if (bb.dataset.gb === oo.dataset.go) {
        const G = GEL.find(g => g.id === bb.dataset.gb); sOk();
        [bb, oo].forEach(x => { x.disabled = true; x.classList.remove('sec'); x.style.background = G.farbe; x.style.color = '#0a1a28'; });
        $('#gpFb').className = 'fb ok'; $('#gpFb').textContent = `${praise()} Beides ist ein ${G.n}.`;
        $('#gpDone').insertAdjacentHTML('afterbegin', `<div class="helpbox" style="margin:0">${G.icon} <b>${esc(bb.textContent)} ↔ ${esc(oo.dataset.name)}</b>: ${G.n}, bewegt sich ${G.bew}.</div>`);
        if (--st.left === 0) { st.r++; if (st.r < RUNDEN) setTimeout(() => { if ($('#gpL')) { $('#gpDone').innerHTML = ''; runde(); } }, 1200); else finish(); }
      } else {
        sBad(); st.err++; [bb, oo].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); });
        const G = GEL.find(g => g.id === bb.dataset.gb);
        $('#gpFb').className = 'fb bad'; $('#gpFb').innerHTML = `Passt nicht. ${esc(bb.textContent)} ist ein <b>${G.n}</b>: Es bewegt sich ${G.bew}.`;
      }
    });
  }
  function finish() {
    const ok = st.err <= 3;
    $('#gpFb').className = 'fb ' + (ok ? 'ok' : 'bad');
    $('#gpFb').textContent = ok ? `Alle Paare gefunden${st.err ? ` mit ${st.err} Fehler${st.err > 1 ? 'n' : ''}` : ' ohne Fehler'}!` : `Fertig, aber mit ${st.err} Fehlern. Für den Stern dürfen es höchstens 3 sein.`;
    $('#gpEnd').innerHTML = `<div class="btns">${ok ? '' : '<button id="gpAgain">Nochmals</button>'}<button class="sec" id="gpGel">🦴 Gelenk-Werkstatt</button><button class="sec" id="gpBack">Zum Labor</button></div>`;
    if (ok) doneExtra('gelpaar', `Mission «${M.n}» geschafft!`);
    if ($('#gpAgain')) $('#gpAgain').onclick = () => { sClick(); openGelPaar(); };
    $('#gpGel').onclick = () => openGelenke(null, 'labor');
    $('#gpBack').onclick = () => openLabor();
  }
  runde();
}
// Nano-Notfall: Was ist passiert? Was hilft?
function openNotfall() {
  const M = MISS2.find(x => x.id === 'notfall'), NF = D.NOTFAELLE || [], N = 6;
  const cases = shuffle(NF.slice()).slice(0, N), st = { i: 0, step: 0, err: 0 };
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p class="sm">Nano hat Notrufe aus der Schule empfangen. Lies jeden Fall genau: Was ist wohl passiert und was hilft?</p>
  <div class="prog" id="nfProg"></div><div id="nfArea"></div><div class="fb" id="nfFb"></div><div id="nfHelp"></div><div class="btns" id="nfBtns"></div>`);
  const prog = () => { $('#nfProg').innerHTML = cases.map((_, j) => `<i class="${j < st.i ? 'on' : j === st.i ? 'cur' : ''}"></i>`).join(''); };
  function show() {
    const c = cases[st.i]; prog(); $('#nfFb').textContent = ''; $('#nfHelp').innerHTML = ''; $('#nfBtns').innerHTML = '';
    let opts, q;
    if (st.step === 0) { const other = shuffle(NF.filter(x => x.d !== c.d).map(x => x.d)).slice(0, 2); opts = shuffle([c.d].concat(other).map(t => ({ t, ok: t === c.d }))); q = '🩺 Was ist wohl passiert?'; }
    else { opts = shuffle(c.h.map((t, j) => ({ t, ok: j === 0 }))); q = `🩹 ${c.d}: Was hilft jetzt?`; }
    $('#nfArea').innerHTML = `<div class="helpbox" style="font-size:19px"><span style="font-size:30px">${c.icon}</span> ${esc(c.f)}</div><div class="qq">${q}</div><div class="mc">${opts.map((o, j) => `<button data-j="${j}">${esc(o.t)}</button>`).join('')}</div>`;
    let tries = 0;
    $('#nfArea').querySelectorAll('[data-j]').forEach(b => b.onclick = () => {
      const o = opts[+b.dataset.j]; if (b.disabled) return;
      if (o.ok) {
        sOk(); b.classList.add('ok'); $('#nfArea').querySelectorAll('[data-j]').forEach(x => { x.disabled = !x.classList.contains('ok'); });
        $('#nfFb').className = 'fb ok'; $('#nfFb').textContent = tries ? 'Jetzt stimmt es!' : praise();
        if (st.step === 1) $('#nfHelp').innerHTML = `<div class="helpbox">${esc(c.w)}</div>`;
        const last = st.step === 1 && st.i === cases.length - 1, b2 = el('button', null, last ? 'Fertig' : 'Weiter');
        b2.onclick = () => { sClick(); if (st.step === 0) st.step = 1; else { st.step = 0; st.i++; } if (st.i >= cases.length) finish(); else show(); };
        $('#nfBtns').appendChild(b2);
      } else {
        sBad(); b.classList.add('bad'); b.disabled = true; tries++; st.err++;
        $('#nfFb').className = 'fb bad'; $('#nfFb').textContent = st.step === 0 ? 'Lies den Fall nochmals genau. Was passt zu den Zeichen?' : 'Das hilft nicht. Versuch es nochmals!';
      }
    });
  }
  function finish() {
    const ok = st.err <= 3; prog(); $('#nfProg').innerHTML = cases.map(() => '<i class="on"></i>').join('');
    $('#nfArea').innerHTML = `<div class="helpbox">🚨 <b>Im Notfall:</b> Ruhe bewahren, eine erwachsene Person holen und die verletzte Person nicht allein lassen. Notrufnummern in der Schweiz: <b>144</b> Sanität, <b>117</b> Polizei, <b>118</b> Feuerwehr, <b>145</b> Vergiftungen (Tox Info Suisse).</div>`;
    $('#nfHelp').innerHTML = '';
    $('#nfFb').className = 'fb ' + (ok ? 'ok' : 'bad');
    $('#nfFb').textContent = ok ? `Alle ${cases.length} Notfälle gelöst${st.err ? ` mit ${st.err} Fehler${st.err > 1 ? 'n' : ''}` : ' ohne Fehler'}!` : `Fertig, aber mit ${st.err} Fehlern. Für den Stern dürfen es höchstens 3 sein.`;
    $('#nfBtns').innerHTML = `${ok ? '' : '<button id="nfAgain">Nochmals</button>'}<button class="sec" id="nfInfo">🩹 Wissensposten lesen</button><button class="sec" id="nfBack">Zum Labor</button>`;
    if (ok) doneExtra('notfall', `Mission «${M.n}» geschafft!`);
    if ($('#nfAgain')) $('#nfAgain').onclick = () => { sClick(); openNotfall(); };
    $('#nfInfo').onclick = () => openThema(on('verletzung') ? 'verletzung' : 'krankheit');
    $('#nfBack').onclick = () => openLabor();
  }
  show();
}
// Was passiert wo? Vorgänge der Verdauung dem richtigen Organ zuordnen
function openVerdau() {
  const M = MISS2.find(x => x.id === 'verdau'), O = D.VERDAU_ORTE || {}, q = shuffle((D.VERDAU_ITEMS || []).slice()).slice(0, 10); let i = 0, err = 0;
  const draw = () => {
    if (i >= q.length) return finish();
    $('#vdArea').innerHTML = `<div class="chips"><button style="font-size:20px;pointer-events:none">${esc(q[i][0])}</button></div><div class="row" style="justify-content:center">${Object.entries(O).map(([k, f]) => `<button class="sec" data-v="${k}">${f[1]} ${f[0]}</button>`).join('')}</div>`;
    $('#vdArea').querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      const [t, right] = q[i], ok = b.dataset.v === right;
      if (ok) { sOk(); $('#vdFb').className = 'fb ok'; $('#vdFb').textContent = `${praise()} ${O[right][0]}.`; }
      else { sBad(); err++; $('#vdFb').className = 'fb bad'; $('#vdFb').textContent = `«${t}» passiert in: ${O[right][0]}.`; }
      $('#vd' + right).insertAdjacentHTML('beforeend', `<span>${esc(t)}</span>`);
      i++; draw();
    });
  };
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>Auf dem Weg durch den Körper passiert mit dem Essen viel. Wo geschieht das? Tippe das richtige Organ an.</p>
  <div id="vdArea"></div><div class="fb" id="vdFb"></div>
  <div class="row" style="align-items:flex-start">${Object.entries(O).map(([k, f]) => `<div style="flex:1;min-width:140px"><div class="unitH">${f[1]} ${f[0]}</div><div class="slots sm" id="vd${k}"></div></div>`).join('')}</div><div id="vdEnd"></div>`);
  draw();
  function finish() {
    const ok = err <= 2;
    $('#vdArea').innerHTML = '<div class="helpbox">Im <b>Mund</b> wird zerkleinert, im <b>Magen</b> geknetet und desinfiziert. Im <b>Dünndarm</b> zerlegen Galle und Verdauungssäfte die Nährstoffe fertig, sie gehen ins Blut. Der <b>Dickdarm</b> holt das Wasser zurück. Die <b>Leber</b> bildet Galle und verarbeitet die Nährstoffe aus dem Blut.</div>';
    $('#vdEnd').innerHTML = `<div class="btns">${ok ? '' : '<button id="vdAgain">Nochmals</button>'}<button class="sec" id="vdBack">Zum Labor</button></div>`;
    if (ok) doneExtra('verdau', `Mission «${M.n}» geschafft!`); else { $('#vdFb').className = 'fb bad'; $('#vdFb').textContent = `${err} Fehler. Für den Stern dürfen es höchstens 2 sein.`; }
    if ($('#vdAgain')) $('#vdAgain').onclick = () => { sClick(); openVerdau(); };
    $('#vdBack').onclick = () => openLabor();
  }
}

/* =================== Experimente =================== */
const LW = 720, LH = 440;
const ACT = [{ n: 'Schlafen', icon: '😴', bpm: 65 }, { n: 'Sitzen', icon: '🪑', bpm: 85 }, { n: 'Gehen', icon: '🚶', bpm: 110 }, { n: 'Rennen', icon: '🏃', bpm: 160 }];
function labBg(g) { g.fillStyle = '#05182a'; g.fillRect(0, 0, LW, LH); g.strokeStyle = 'rgba(63,224,197,.08)'; g.lineWidth = 1; for (let x = 0; x < LW; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, LH); g.stroke(); } for (let y = 0; y < LH; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(LW, y); g.stroke(); } }
function txt(g, t, x, y, col, size, al) { g.fillStyle = col || '#f2fbff'; g.font = `700 ${size || 20}px Fredoka, Nunito, sans-serif`; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
function heartShape(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y + s * .1, x - s * 1.1, y - s * .9, x, y - s * .35); g.bezierCurveTo(x + s * 1.1, y - s * .9, x + s * 1.4, y + s * .1, x, y + s * .9); g.fill(); }
const LABDEF = {
  puls: {
    start: { a: 1, ph: 0, ecg: [] }, anim: true,
    intro: 'Hier siehst du ein Herz und eine Pulskurve wie im Spital. Wähle unten, was der Körper gerade macht: Ziehe am Regler oder tippe auf die Knöpfe.',
    draw(g, s, dt) {
      labBg(g); const A = ACT[s.a], f = A.bpm / 60;
      const prev = s.ph; s.ph = (s.ph + dt * f) % 1; if (s.ph < prev && s.snd) sBeat();
      const b = s.ph < .12 ? Math.sin(s.ph / .12 * Math.PI) : s.ph > .2 && s.ph < .3 ? Math.sin((s.ph - .2) / .1 * Math.PI) * .5 : 0;
      const gl = g.createRadialGradient(150, 175, 10, 150, 175, 140); gl.addColorStop(0, `rgba(255,80,100,${.15 + b * .35})`); gl.addColorStop(1, 'rgba(255,80,100,0)'); g.fillStyle = gl; g.fillRect(0, 30, 300, 300);
      heartShape(g, 150, 170, 70 * (1 + b * .12), '#e8384f'); heartShape(g, 135, 150, 22 * (1 + b * .12), 'rgba(255,255,255,.22)');
      // Pulskurve
      const v = s.ph < .04 ? -s.ph / .04 * 12 : s.ph < .08 ? -12 + (s.ph - .04) / .04 * 100 : s.ph < .12 ? 88 - (s.ph - .08) / .04 * 120 : s.ph < .16 ? -32 + (s.ph - .12) / .04 * 32 : s.ph > .3 && s.ph < .42 ? -Math.sin((s.ph - .3) / .12 * Math.PI) * 18 : 0;
      s.ecg.push(v); if (s.ecg.length > 300) s.ecg.shift();
      g.strokeStyle = '#3fe0c5'; g.lineWidth = 3; g.beginPath(); s.ecg.forEach((y, i) => { const x = 320 + i * 1.25, yy = 170 - y; if (i) g.lineTo(x, yy); else g.moveTo(x, yy); }); g.stroke();
      txt(g, `${A.icon} ${A.n}`, 320, 50, '#ffd166', 28); txt(g, `${A.bpm} Schläge pro Minute`, 320, 88, '#f2fbff', 24);
      // Regler
      g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, 80, 352, 560, 14, 7); g.fill();
      const grad = g.createLinearGradient(80, 0, 640, 0); grad.addColorStop(0, '#6cb8ff'); grad.addColorStop(1, '#ff6b6b'); g.fillStyle = grad; rr(g, 80, 352, 560 * s.a / 3, 14, 7); g.fill();
      ACT.forEach((a, i) => { const x = 80 + i * 560 / 3; g.fillStyle = i === s.a ? '#ffd166' : '#24496a'; g.beginPath(); g.arc(x, 359, i === s.a ? 18 : 11, 0, TAU); g.fill(); txt(g, a.icon + ' ' + a.n, x, 400, i === s.a ? '#ffd166' : '#b9d4e6', 18, 'center'); });
    },
    drag(s, x, y) { if (y > 300) s.a = clamp(Math.round((x - 80) / (560 / 3)), 0, 3); },
    btns: [['😴', s => { s.a = 0; }], ['🪑', s => { s.a = 1; }], ['🚶', s => { s.a = 2; }], ['🏃', s => { s.a = 3; }], ['🔊 Herzton', s => { s.snd = !s.snd; }]],
    info(s) { const A = ACT[s.a]; return `${A.icon} <b>${A.n}</b>: Das Herz schlägt etwa <b>${A.bpm}-mal</b> pro Minute. ${s.a === 3 ? 'Die Muskeln brauchen jetzt viel Sauerstoff.' : s.a === 0 ? 'Im Schlaf braucht der Körper wenig Sauerstoff.' : ''}`; },
    tasks: [
      { t: 'Dein Körper schläft. Stelle <b>Schlafen</b> ein und schau, wie schnell das Herz schlägt.', ok: s => s.a === 0, hint: () => 'Ziehe den Regler ganz nach links oder tippe auf 😴.' },
      { t: 'Jetzt rennst du um die Wette! Stelle <b>Rennen</b> ein.', ok: s => s.a === 3, hint: () => 'Ziehe den Regler ganz nach rechts oder tippe auf 🏃.' },
      { t: 'Bei welcher Tätigkeit schlägt das Herz etwa <b>110-mal</b> pro Minute? Stelle sie ein.', ok: s => s.a === 2, hint: s => s.a < 2 ? 'Das Herz muss noch schneller schlagen.' : 'Das ist zu schnell. Probiere etwas Ruhigeres.' }
    ],
    qs: () => [
      { q: 'Warum schlägt das Herz beim Rennen schneller?', a: ['Die Muskeln brauchen mehr Sauerstoff', 'Das Herz wird kleiner', 'Das Blut wird kälter', 'Das Herz will mitrennen'], w: 'Arbeitende Muskeln brauchen viel Sauerstoff. Das Herz pumpt darum mehr Blut pro Minute.' },
      { q: 'Wo kannst du deinen Puls gut fühlen?', a: ['Am Handgelenk oder am Hals', 'An der Nasenspitze', 'Am Fingernagel', 'An den Haaren'], w: 'Am Handgelenk (Daumenseite) und seitlich am Hals liegen Arterien nahe unter der Haut.' },
      { q: 'Du zählst in 15 Sekunden 20 Pulsschläge. Wie viele sind das pro Minute?', a: ['80', '20', '35', '60'], w: '4-mal 15 Sekunden sind eine Minute. 20 × 4 = 80 Schläge pro Minute.' }
    ]
  },
  atmung: {
    start: { d: .3, pd: .3, air: 0 }, anim: true,
    intro: 'Das ist ein Modell deines Brustkorbs von vorne. Unter der Lunge liegt das <b>Zwerchfell</b> (rote Linie). Ziehe es mit dem Finger oder der Maus nach unten und oben.',
    draw(g, s, dt) {
      labBg(g); const d = s.d, cx = 300, top = 50, dy = 330 + d * 55, curv = 60 * (1 - d) + 10, dome = dy - curv * .55;
      const v = (d - s.pd) / Math.max(dt, .001); s.pd = d; s.air = lerp(s.air, clamp(v * .6, -1, 1), Math.min(1, dt * 8));
      // Rippen
      g.strokeStyle = 'rgba(239,230,210,.3)'; g.lineWidth = 6; for (let i = 0; i < 7; i++) { const y = 140 + i * 30, w = 165 + i * 6 + d * 12; g.beginPath(); g.ellipse(cx, y, w, 28, 0, .15, Math.PI - .15); g.stroke(); }
      // Luftröhre
      g.fillStyle = '#c9d6e6'; g.fillRect(cx - 12, top, 24, 70); for (let y = top + 6; y < top + 70; y += 10) { g.fillStyle = '#9fb0c6'; g.fillRect(cx - 12, y, 24, 3); }
      g.strokeStyle = '#c9d6e6'; g.lineWidth = 14; g.beginPath(); g.moveTo(cx, top + 68); g.lineTo(cx - 55, top + 108); g.moveTo(cx, top + 68); g.lineTo(cx + 55, top + 108); g.stroke();
      // Lungenflügel: liegen auf dem Zwerchfell und werden mit ihm grösser
      const ly = (135 + dome - 4) / 2, ry = (dome - 4 - 135) / 2, rx = 68 + d * 16;
      for (const sx of [-1, 1]) { const lx = cx + sx * (88 + d * 8); g.fillStyle = '#f09aac'; g.beginPath(); g.ellipse(lx, ly, rx * (sx > 0 ? .9 : 1), ry, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,220,230,.35)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(lx + Math.cos(i * 2.4) * rx * .5, ly + Math.sin(i * 1.7) * ry * .6, 6, 0, TAU); g.fill(); } }
      // Herz
      heartShape(g, cx + 22, dome - 34, 28, '#d7263d');
      // Zwerchfell
      g.strokeStyle = '#ff6b6b'; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 200, dy + curv * .3); g.quadraticCurveTo(cx, dy - curv * 1.4, cx + 200, dy + curv * .3); g.stroke();
      txt(g, 'Zwerchfell', cx - 205, dy + curv * .3 + 24, '#ff6b6b', 18, 'left');
      // Luftpfeil
      if (Math.abs(s.air) > .08) { const up = s.air < 0; g.fillStyle = up ? '#b9d4e6' : '#3fe0c5'; g.globalAlpha = clamp(Math.abs(s.air) * 2, 0, 1); g.beginPath(); if (up) { g.moveTo(cx, 4); g.lineTo(cx - 16, 30); g.lineTo(cx + 16, 30); } else { g.moveTo(cx, 46); g.lineTo(cx - 16, 20); g.lineTo(cx + 16, 20); } g.fill(); g.globalAlpha = 1; txt(g, up ? 'Luft strömt hinaus' : 'Luft strömt hinein', cx + 30, 24, up ? '#b9d4e6' : '#3fe0c5', 18); }
      // Anzeige
      txt(g, 'Luft in der Lunge', 640, 110, '#b9d4e6', 17, 'center'); g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, 620, 130, 40, 220, 10); g.fill(); g.fillStyle = '#3fe0c5'; const lv = .25 + d * .75; rr(g, 620, 130 + 220 * (1 - lv), 40, 220 * lv, 10); g.fill();
    },
    drag(s, x, y) { s.d = clamp((y - 330) / 55, 0, 1); },
    btns: [['⬇️ Einatmen', s => { s.d = clamp(s.d + .25, 0, 1); }], ['⬆️ Ausatmen', s => { s.d = clamp(s.d - .25, 0, 1); }]],
    info(s) { return s.d > .65 ? 'Das Zwerchfell ist <b>flach und tief</b>. Der Brustraum ist gross, die Lunge füllt sich mit Luft.' : s.d < .25 ? 'Das Zwerchfell wölbt sich <b>nach oben</b>. Der Brustraum ist klein, die Luft wird hinausgedrückt.' : 'Das Zwerchfell ist in der <b>Mitte</b>. Die Lunge ist halb gefüllt.'; },
    tasks: [
      { t: 'Atme tief ein: Ziehe das <b>Zwerchfell</b> ganz nach unten.', ok: s => s.d > .85, hint: () => 'Ziehe die rote Linie unter der Lunge ganz nach unten.' },
      { t: 'Atme aus: Schiebe das Zwerchfell wieder ganz nach <b>oben</b>.', ok: s => s.d < .15, hint: () => 'Schiebe die rote Linie ganz nach oben.' },
      { t: 'Ein ruhiger Atemzug ist nicht ganz tief. Stelle das Zwerchfell auf die <b>Mitte</b>.', ok: s => s.d > .38 && s.d < .62, hint: s => s.d >= .62 ? 'Etwas weniger tief.' : 'Etwas tiefer.' }
    ],
    qs: () => [
      { q: 'Was macht das Zwerchfell beim Einatmen?', a: ['Es zieht sich zusammen und wird flacher', 'Es wölbt sich nach oben', 'Es bläst Luft in die Nase', 'Es macht gar nichts'], w: 'Das Zwerchfell ist ein Muskel. Zieht es sich zusammen, wird es flach und der Brustraum grösser.' },
      { q: 'Warum strömt beim Einatmen Luft in die Lunge?', a: ['Der Brustraum wird grösser', 'Die Lunge saugt mit eigenen Muskeln', 'Das Herz drückt die Luft hinein', 'Der Magen pumpt sie hinein'], w: 'Wird der Brustraum grösser, dehnt sich die Lunge mit und Luft strömt nach.' },
      { q: 'Was ist in der ausgeatmeten Luft mehr drin als in der eingeatmeten?', a: ['Kohlendioxid', 'Sauerstoff', 'Zucker', 'Staub aus der Lunge'], w: 'Die Zellen bilden Kohlendioxid. Es wird ausgeatmet. Dafür ist weniger Sauerstoff in der Luft.' }
    ]
  },
  arm: {
    start: { w: 20 }, anim: false,
    intro: 'Hier siehst du einen Arm von der Seite. Ziehe an der <b>Hand</b>, um den Arm zu beugen und zu strecken. Beobachte die beiden Muskeln.',
    draw(g, s) {
      labBg(g); const sx = 150, sy = 260, ex = 410, ey = 260, a = s.w * Math.PI / 180, L = 230, hx = ex + Math.cos(a) * L, hy = ey - Math.sin(a) * L;
      const k = s.w / 145;
      // Knochen
      g.strokeStyle = '#efe6d2'; g.lineCap = 'round'; g.lineWidth = 16; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
      g.lineWidth = 10; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke();
      const ox = Math.cos(a + Math.PI / 2) * 9, oy = -Math.sin(a + Math.PI / 2) * 9; g.beginPath(); g.moveTo(ex + ox, ey + oy); g.lineTo(hx + ox, hy + oy); g.stroke();
      g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(sx, sy, 22, 0, TAU); g.fill();
      // Bizeps (oben)
      const bx = ex + Math.cos(a) * 45, by = ey - Math.sin(a) * 45 - 8, th = 16 + 30 * k;
      g.fillStyle = k > .4 ? '#ef4b5f' : '#b9475a'; g.beginPath(); g.moveTo(sx + 20, sy - 22); g.quadraticCurveTo((sx + bx) / 2, Math.min(sy, by) - 22 - th * 2, bx, by); g.quadraticCurveTo((sx + bx) / 2, Math.min(sy, by) - 18, sx + 20, sy - 10); g.fill();
      // Trizeps (unten)
      const tth = 14 + 24 * (1 - k);
      g.fillStyle = k < .35 ? '#ef4b5f' : '#b9475a'; g.beginPath(); g.moveTo(sx + 20, sy + 12); g.quadraticCurveTo((sx + ex) / 2, sy + 24 + tth * 1.6, ex - 6, ey + 16); g.quadraticCurveTo((sx + ex) / 2, sy + 22, sx + 20, sy + 22); g.fill();
      // Sehnen
      g.strokeStyle = '#f4f0e6'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex + Math.cos(a) * 30, ey - Math.sin(a) * 30); g.stroke();
      // Gelenk und Hand
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(ex, ey, 14, 0, TAU); g.fill();
      g.fillStyle = '#e8b48f'; g.beginPath(); g.arc(hx, hy, 26, 0, TAU); g.fill(); txt(g, '✋', hx, hy + 2, '#000', 28, 'center');
      txt(g, 'Bizeps', (sx + ex) / 2 - 20, Math.min(sy, by) - 40 - th * 1.2, k > .4 ? '#ff8a9a' : '#b9d4e6', 20, 'center');
      txt(g, 'Trizeps', (sx + ex) / 2, sy + 60 + tth * .8, k < .35 ? '#ff8a9a' : '#b9d4e6', 20, 'center');
      txt(g, 'Ellbogen', ex + 20, ey + 40, '#ffd166', 18);
      txt(g, `${Math.round(s.w)}°`, 640, 50, '#3fe0c5', 34, 'center');
      // Winkelbogen
      g.strokeStyle = 'rgba(63,224,197,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(ex, ey, 60, -a, 0); g.stroke();
    },
    drag(s, x, y) { const a = Math.atan2(-(y - 260), x - 410) * 180 / Math.PI; s.w = clamp(a < -60 ? 145 : a, 0, 145); },
    btns: [['Beugen', s => { s.w = clamp(s.w + 15, 0, 145); }], ['Strecken', s => { s.w = clamp(s.w - 15, 0, 145); }]],
    info(s) { return s.w > 60 ? 'Der <b>Bizeps</b> ist kurz und dick: Er zieht und beugt den Arm. Der Trizeps ist lang und entspannt.' : s.w < 30 ? 'Der <b>Trizeps</b> hat gezogen und den Arm gestreckt. Der Bizeps ist lang und entspannt.' : 'Beide Muskeln sind halb gespannt.'; },
    tasks: [
      { t: 'Beuge den Arm ganz: Ziehe die <b>Hand</b> nach oben zur Schulter.', ok: s => s.w > 125, hint: () => 'Ziehe die Hand noch weiter nach oben und nach links.' },
      { t: 'Strecke den Arm wieder ganz.', ok: s => s.w < 8, hint: () => 'Ziehe die Hand ganz nach rechts, bis der Arm gerade ist.' },
      { t: 'Halte den Arm im <b>rechten Winkel</b> (90°), wie beim Tragen einer Tasche.', ok: s => s.w >= 80 && s.w <= 100, hint: s => `Im Moment sind es ${Math.round(s.w)}°. ${s.w < 80 ? 'Beuge etwas mehr.' : 'Strecke etwas.'}` }
    ],
    qs: () => [
      { q: 'Welcher Muskel zieht, wenn du den Arm streckst?', a: ['Der Trizeps', 'Der Bizeps', 'Der Herzmuskel', 'Kein Muskel'], w: 'Der Trizeps hinten am Oberarm streckt den Arm. Der Bizeps beugt ihn.' },
      { q: 'Warum braucht es zwei Muskeln für den Ellbogen?', a: ['Ein Muskel kann nur ziehen, nicht stossen', 'Damit es schöner aussieht', 'Einer ist nur Reserve', 'Damit der Arm wärmer ist'], w: 'Muskeln können nur ziehen. Darum gibt es Gegenspieler: einer beugt, der andere streckt.' },
      { q: 'Wie kann sich das Ellbogengelenk bewegen?', a: ['Beugen und strecken, wie eine Tür', 'In alle Richtungen wie eine Kugel', 'Gar nicht', 'Nur im Kreis drehen'], w: 'Der Ellbogen ist ein Scharniergelenk. Er bewegt sich wie eine Türangel.' }
    ]
  }
};
// ===== Neue Experimente (Dezember 2026) =====
const eyeWant = s => s.near ? .85 : .2, eyeSharp = s => Math.abs(s.k - eyeWant(s)) < .12;
LABDEF.auge = {
  start: { l: .5, near: false, k: .5 }, anim: false,
  intro: 'Hier siehst du ein Auge im Schnitt von der Seite. Mit den Reglern stellst du das <b>Licht</b> und die Dicke der <b>Linse</b> ein. Die gelben Linien zeigen, wie das Licht ins Auge fällt.',
  draw(g, s) {
    labBg(g); const cx = 440, cy = 170, R = 125, pup = 8 + (1 - s.l) * 34, lx = 352, lrx = 8 + s.k * 22, ret = cx + R - 8;
    // Licht
    g.fillStyle = `rgba(255,220,120,${s.l * .18})`; g.fillRect(0, 0, LW, 330); txt(g, s.l > .6 ? '☀️' : s.l < .3 ? '🌙' : '⛅', 30, 36, '#fff', 30);
    // Gegenstand
    const ox = s.near ? 200 : 70, oh = s.near ? 34 : 22; txt(g, s.near ? '📖' : '🌲', ox, cy - oh, '#fff', s.near ? 40 : 30, 'center'); txt(g, s.near ? 'nah' : 'fern', ox, cy + 26, '#b9d4e6', 16, 'center');
    // Augapfel
    g.fillStyle = '#f4f0ea'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.fillStyle = '#0d2236'; g.beginPath(); g.arc(cx, cy, R - 10, 0, TAU); g.fill();
    g.strokeStyle = '#e8384f'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, R - 14, -1.1, 1.1); g.stroke(); txt(g, 'Netzhaut', cx + R + 8, cy - 70, '#ff8a9a', 16);
    g.strokeStyle = '#ffd166'; g.lineWidth = 10; g.beginPath(); g.moveTo(cx + R - 6, cy + 6); g.lineTo(cx + R + 60, cy + 34); g.stroke(); txt(g, 'Sehnerv', cx + R + 20, cy + 62, '#ffd166', 16);
    g.strokeStyle = 'rgba(160,220,255,.8)'; g.lineWidth = 5; g.beginPath(); g.arc(cx - 40, cy, R - 20, Math.PI - .75, Math.PI + .75); g.stroke(); txt(g, 'Hornhaut', 300, cy + 96, '#a0dcff', 16, 'right');
    // Iris und Pupille
    g.fillStyle = '#4f8fd0'; g.fillRect(lx - 22, cy - 82, 10, 82 - pup); g.fillRect(lx - 22, cy + pup, 10, 82 - pup); txt(g, 'Iris', lx - 17, cy - 96, '#7fb6ea', 16, 'center');
    txt(g, `Pupille ${Math.round(pup / 42 * 8)} mm`, 300, cy + 118, '#f2fbff', 16, 'right');
    // Linse
    g.fillStyle = 'rgba(200,235,255,.85)'; g.beginPath(); g.ellipse(lx, cy, lrx, 56, 0, 0, TAU); g.fill(); txt(g, 'Linse', lx + 14, cy - 66, '#cfeaff', 16, 'left');
    // Lichtstrahlen von der Spitze des Gegenstands
    const sy = cy - oh, fx = Math.max(lx + 40, ret - (s.k - eyeWant(s)) * 520), fy = cy + oh * .7;
    g.strokeStyle = `rgba(255,209,102,${.35 + s.l * .6})`; g.lineWidth = 2.5;
    for (const dy of [-pup * .8, 0, pup * .8]) { const py = cy + dy; g.beginPath(); g.moveTo(ox + 14, sy); g.lineTo(lx, py); const t = (ret - lx) / Math.max(20, fx - lx); g.lineTo(ret, py + (fy - py) * t); g.stroke(); }
    if (fx < ret - 4) { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(fx, fy, 4, 0, TAU); g.fill(); }
    const sharp = eyeSharp(s); txt(g, sharp ? '✔ Bild scharf' : '✖ Bild unscharf', 600, 30, sharp ? '#7be08f' : '#ff8a9a', 22, 'center');
    // Regler
    const slider = (y, v, a, b, lab, c1, c2) => { g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, 160, y - 7, 480, 14, 7); g.fill(); const gr = g.createLinearGradient(160, 0, 640, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; rr(g, 160, y - 7, 480 * v, 14, 7); g.fill(); g.fillStyle = '#ffd166'; g.beginPath(); g.arc(160 + 480 * v, y, 15, 0, TAU); g.fill(); txt(g, lab, 20, y, '#f2fbff', 18); txt(g, a, 160, y + 24, '#b9d4e6', 14); txt(g, b, 640, y + 24, '#b9d4e6', 14, 'right'); };
    slider(352, s.l, 'dunkel', 'hell', '💡 Licht', '#24496a', '#ffd166'); slider(405, s.k, 'flach', 'dick', '🔍 Linse', '#6cb8ff', '#3fe0c5');
  },
  drag(s, x, y) { if (y < 320) return; const v = clamp((x - 160) / 480, 0, 1); if (y < 380) s.l = v; else s.k = v; },
  btns: [['🌲 Fern', s => { s.near = false; }], ['📖 Nah', s => { s.near = true; }], ['➖ Linse flacher', s => { s.k = clamp(s.k - .1, 0, 1); }], ['➕ Linse dicker', s => { s.k = clamp(s.k + .1, 0, 1); }]],
  info(s) { const p = s.l < .3 ? 'Es ist dunkel: Die <b>Pupille ist gross</b>, damit viel Licht hineinkommt.' : s.l > .7 ? 'Es ist hell: Die <b>Pupille ist klein</b> und schützt die Netzhaut vor zu viel Licht.' : 'Mittleres Licht: Die Pupille ist mittelgross.'; return p + ' ' + (eyeSharp(s) ? `Die Linse passt: Das Bild ist <b>scharf</b> auf der Netzhaut (und steht auf dem Kopf).` : s.k > eyeWant(s) ? 'Die Linse ist zu <b>dick</b>: Die Strahlen treffen sich schon vor der Netzhaut.' : 'Die Linse ist zu <b>flach</b>: Die Strahlen treffen sich erst hinter der Netzhaut.'); },
  tasks: [
    { t: 'Es wird Nacht. Stelle das <b>Licht ganz dunkel</b> und schau, was die Pupille macht.', ok: s => s.l < .15, hint: () => 'Ziehe den Licht-Regler ganz nach links.' },
    { t: 'Jetzt scheint die Sonne grell. Stelle das <b>Licht ganz hell</b>.', ok: s => s.l > .85, hint: () => 'Ziehe den Licht-Regler ganz nach rechts.' },
    { t: 'Du liest ein Buch nah vor den Augen. Tippe auf <b>📖 Nah</b> und stelle die <b>Linse</b> so ein, dass das Bild <b>scharf</b> ist.', ok: s => s.near && eyeSharp(s), hint: s => !s.near ? 'Tippe zuerst auf 📖 Nah.' : s.k < eyeWant(s) ? 'Noch unscharf. Mach die Linse dicker.' : 'Noch unscharf. Mach die Linse etwas flacher.' }
  ],
  qs: () => [
    { q: 'Was macht die Pupille im Dunkeln?', a: ['Sie wird gross, damit mehr Licht hineinkommt', 'Sie wird klein', 'Sie schliesst sich ganz', 'Sie wird rot'], w: 'Im Dunkeln öffnet die Iris die Pupille weit. So gelangt mehr Licht auf die Netzhaut.' },
    { q: 'Wie verändert sich die Linse, wenn du etwas Nahes anschaust?', a: ['Sie wird dicker', 'Sie wird flacher', 'Sie wird kleiner und dunkel', 'Gar nicht'], w: 'Ein kleiner Muskel lässt die Linse dicker werden. Sie bricht das Licht dann stärker.' },
    { q: 'Wie steht das Bild auf der Netzhaut?', a: ['Auf dem Kopf, das Gehirn dreht es um', 'Genau richtig herum', 'Seitlich gekippt', 'Es gibt kein Bild'], w: 'Die Linse dreht das Bild um. Das Gehirn zeigt es uns trotzdem richtig herum.' }
  ]
};
LABDEF.reaktion = {
  start: { ph: 'idle', n: 0, best: 0, last: 0, go: 0, shown: 0, sig: 0 }, anim: true,
  intro: 'Wie schnell reagierst du? Tippe auf das Feld, um zu starten. Sobald es <b>grün</b> wird, tippst du so schnell wie möglich nochmals. Dein Signal macht dabei einen weiten Weg durch den Körper.',
  tap(s) {
    const now = performance.now();
    if (s.ph === 'wait') { s.ph = 'early'; sBad(); return; }
    if (s.ph === 'go') { s.last = Math.round(now - s.shown); s.n++; s.best = s.best ? Math.min(s.best, s.last) : s.last; s.ph = 'res'; s.sig = now; sOk(); return; }
    s.ph = 'wait'; s.go = now + 1500 + Math.random() * 2500;
  },
  draw(g, s) {
    const now = performance.now(); if (s.ph === 'wait' && now >= s.go) { s.ph = 'go'; s.shown = now; }
    labBg(g);
    const col = { idle: '#1d4a6a', wait: '#8a3328', go: '#1f8a4a', res: '#1d4a6a', early: '#8a6a12' }[s.ph];
    g.fillStyle = col; rr(g, 20, 20, 400, 400, 26); g.fill();
    const big = { idle: 'Tippe hier zum Start', wait: 'Warte auf Grün …', go: 'JETZT tippen!', res: `${s.last} ms`, early: 'Zu früh! 😅' }[s.ph];
    txt(g, big, 220, 190, '#fff', s.ph === 'res' ? 56 : 30, 'center');
    if (s.ph === 'res' || s.ph === 'early') txt(g, 'Tippe für den nächsten Versuch', 220, 250, '#d8ecf7', 18, 'center');
    txt(g, `Versuche: ${s.n}`, 220, 330, '#d8ecf7', 18, 'center'); if (s.best) txt(g, `Bester Wert: ${s.best} ms`, 220, 360, '#ffd166', 20, 'center');
    // Weg des Signals
    const P = [[560, 50, '👁️ Auge'], [560, 120, '🧠 Gehirn'], [560, 200, '🦴 Rückenmark'], [560, 280, '⚡ Nerv im Arm'], [560, 360, '💪 Muskel im Finger']];
    g.strokeStyle = 'rgba(255,209,102,.35)'; g.lineWidth = 6; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x - 70, y) : g.moveTo(x - 70, y)); g.stroke();
    P.forEach(([x, y, t]) => { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x - 70, y, 9, 0, TAU); g.fill(); txt(g, t, x - 50, y, '#f2fbff', 17); });
    if (s.ph === 'res') { const k = Math.min(1, (now - s.sig) / 900), seg = k * (P.length - 1), i = Math.min(P.length - 2, Math.floor(seg)), f = seg - i; const y = P[i][1] + (P[i + 1][1] - P[i][1]) * f; g.fillStyle = '#fff'; g.shadowColor = '#ffd166'; g.shadowBlur = 18; g.beginPath(); g.arc(490, y, 10, 0, TAU); g.fill(); g.shadowBlur = 0; }
  },
  btns: [['👆 Tippen', s => LABDEF.reaktion.tap(s)]],
  info(s) { return s.ph === 'res' ? `<b>${s.last} ms</b> (Millisekunden, 1000 ms = 1 Sekunde). Das Auge sieht Grün, der Sehnerv meldet es dem <b>Gehirn</b>. Das Gehirn schickt den Befehl über das <b>Rückenmark</b> und die <b>Nerven</b> zum <b>Muskel</b> im Finger.` : s.ph === 'early' ? 'Du warst zu schnell! Warte, bis das Feld grün ist.' : 'Die meisten Menschen brauchen etwa 200 bis 350 Millisekunden.'; },
  tasks: [
    { t: 'Mache einen ersten <b>Reaktionstest</b>: Starte und tippe, sobald es grün wird.', ok: s => s.n >= 1, hint: () => 'Tippe auf das Feld, warte auf Grün und tippe dann sofort.' },
    { t: 'Mache insgesamt <b>3 gültige Versuche</b>. Wird dein Wert besser?', ok: s => s.n >= 3, hint: s => `Du hast ${s.n} von 3 Versuchen.` },
    { t: 'Schaffst du einmal <b>unter 400 Millisekunden</b>?', ok: s => s.best > 0 && s.best < 400, hint: s => s.best ? `Dein bester Wert: ${s.best} ms. Konzentrier dich und versuch es nochmals!` : 'Mache zuerst einen Versuch.' }
  ],
  qs: () => [
    { q: 'Welchen Weg nimmt das Signal, wenn du auf Grün reagierst?', a: ['Auge → Gehirn → Rückenmark → Nerv → Muskel', 'Muskel → Auge → Herz', 'Ohr → Magen → Finger', 'Das Signal bleibt im Auge'], w: 'Das Auge meldet dem Gehirn, das Gehirn schickt den Befehl über Rückenmark und Nerven zum Muskel.' },
    { q: 'Warum ist ein Reflex (Hand weg von der heissen Platte) schneller?', a: ['Das Rückenmark antwortet, ohne auf das Gehirn zu warten', 'Die Hand denkt selber', 'Das Herz schlägt schneller', 'Reflexe sind gar nicht schneller'], w: 'Beim Reflex schaltet das Rückenmark direkt um. Der Weg ist kürzer, das Gehirn erfährt es erst danach.' },
    { q: 'Was macht die Reaktion langsamer?', a: ['Müdigkeit und Ablenkung, zum Beispiel durch das Handy', 'Ausgeschlafen sein', 'Ruhige Konzentration', 'Ein Glas Wasser'], w: 'Wer müde oder abgelenkt ist, reagiert langsamer. Darum im Verkehr nie aufs Handy schauen!' }
  ]
};
let LAB = null;
function openLab(id) {
  const L = LABDEF[id], X = LABS_A.find(x => x.id === id);
  LAB = { id, L, s: JSON.parse(JSON.stringify(L.start)), step: 0, p: {} };
  panel(`<button class="sec x">✕</button><h2>🧪 Experiment: ${X.icon} ${X.n}</h2><p class="sm" style="margin:6px 0 10px">${L.intro}</p>
  <div class="lab two"><div><canvas id="lCv" width="${LW}" height="${LH}"></canvas></div>
  <div class="col"><div class="stepdots" id="lDots"></div><div class="task" id="lTask"></div><div class="info" id="lInfo"></div><div class="row">${(L.btns || []).map((b, i) => `<button class="sec" data-lb="${i}">${b[0]}</button>`).join('')}</div><div class="row"><button id="lCheck">✔ Prüfen</button></div><div class="fb" id="lFb"></div></div></div>`);
  const cv = $('#lCv');
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LW, (e.clientY - r.top) / r.height * LH]; };
  let down = false;
  cv.addEventListener('pointerdown', e => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { } const [x, y] = pos(e); if (L.tap) L.tap(LAB.s, x, y); else L.drag(LAB.s, x, y); labDraw(0); });
  cv.addEventListener('pointermove', e => { if (!down || !LAB || !L.drag) return; const [x, y] = pos(e); L.drag(LAB.s, x, y); if (!L.anim) labDraw(0); });
  const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#pCard').querySelectorAll('[data-lb]').forEach(b => b.onclick = () => { sClick(); L.btns[+b.dataset.lb][1](LAB.s); labDraw(0); });
  $('#lCheck').onclick = labCheck;
  labStep();
}
function labDraw(dt) {
  if (!LAB) return; const cv = $('#lCv'); if (!cv) return; LAB.L.draw(cv.getContext('2d'), LAB.s, dt || 0);
  const inf = LAB.L.info(LAB.s); if ($('#lInfo').innerHTML !== inf) $('#lInfo').innerHTML = inf;
}
function labStep() {
  const { L, step } = LAB; $('#lDots').innerHTML = L.tasks.map((_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('');
  $('#lTask').innerHTML = step < L.tasks.length ? `<b>Auftrag ${step + 1}:</b> ${L.tasks[step].t}` : '<b>Alle Aufträge erledigt!</b>';
  $('#lFb').textContent = ''; labDraw(0);
}
function labCheck() {
  const { L, s } = LAB, t = L.tasks[LAB.step]; if (!t) return;
  if (t.ok(s)) {
    sOk(); LAB.step++; $('#lFb').className = 'fb ok'; $('#lFb').textContent = praise();
    if (LAB.step >= L.tasks.length) {
      labStep(); $('#lFb').className = 'fb ok'; $('#lFb').textContent = 'Super! Jetzt noch drei Fragen.';
      $('#lCheck').textContent = '🧠 Zu den Fragen'; $('#lCheck').onclick = () => labQuiz();
    } else setTimeout(() => { if (LAB) { labStep(); $('#lFb').className = 'fb ok'; $('#lFb').textContent = praise(); } }, 500);
  } else { sBad(); $('#lFb').className = 'fb bad'; $('#lFb').textContent = t.hint(s); }
}
function labQuiz() {
  const id = LAB.id, X = LABS_A.find(x => x.id === id), qs = LAB.L.qs(); LAB = null; showScr('panel', false); UI = null;
  startQuiz({ mode: 'lab', qs, title: `🧪 ${X.n}: Fragen`, done: ok => {
    if (doneExtra(id, `Experiment «${X.n}» geschafft!`)) nano(`Starke Forschung! Du hast das Experiment <b>${X.n}</b> geschafft und ${ok} von ${qs.length} Fragen gleich richtig beantwortet. ⭐`, [['Zum Labor', openLabor], ['Weiterfliegen', null, 'sec']]);
    else nano(`${ok} von ${qs.length} Fragen gleich richtig. Gut geübt!`, [['Zum Labor', openLabor], ['Weiterfliegen', null, 'sec']]);
  } });
}

/* =================== Konfetti =================== */
const CF = { parts: [], cv: $('#confetti') };
function confetti() {
  const cv = CF.cv; cv.width = innerWidth; cv.height = innerHeight; const cols = ['#ffd166', '#ff6b6b', '#3fe0c5', '#7be08f', '#c77dff'];
  for (let i = 0; i < 120; i++) CF.parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, c: pick(cols), r: Math.random() * 6, life: 2.2 });
}
function tickConfetti(dt) {
  if (!CF.parts.length) return; const g = CF.cv.getContext('2d'); g.clearRect(0, 0, CF.cv.width, CF.cv.height);
  CF.parts = CF.parts.filter(p => (p.life -= dt) > 0);
  for (const p of CF.parts) { p.vy += 25 * dt; p.x += p.vx * dt * 30; p.y += p.vy * dt * 30; p.r += dt * 8; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-5, -3, 10, 6); g.restore(); }
}

/* =================== Hauptschleife =================== */
let last = performance.now(), inGame = false, edgeT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now; W.t += dt;
  if (VW.open) { viewTick(dt); return; }
  for (const a of W.anims) a(W.t, dt);
  if (W.holo) W.holo.uniforms.t.value = W.t;
  if (inGame) {
    let ix = 0, iz = 0;
    if (!UI) { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (joy.id !== null) { ix += joy.x; iz += joy.y; } }
    const il = Math.hypot(ix, iz), boost = turbo || keys.ShiftLeft || keys.ShiftRight, vmax = boost ? 30 : 11;
    let wx = 0, wz = 0;
    if (il > .08) { const m = Math.min(1, il), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx; wx = (fx * iz + rx * ix) / il * m * vmax; wz = (fz * iz + rz * ix) / il * m * vmax; }
    const acc = Math.min(1, dt * (il > .08 ? 2.6 : 2.2)); S.vx = lerp(S.vx, wx, acc); S.vz = lerp(S.vz, wz, acc);
    S.x += S.vx * dt; S.z += S.vz * dt;
    { const dx = S.x - LABOR.x, dz = S.z - LABOR.z, d = Math.hypot(dx, dz) || .01; if (d < 5.4) { S.x = LABOR.x + dx / d * 5.4; S.z = LABOR.z + dz / d * 5.4; } }
    { const ex = S.x / 75, ez = (S.z + 4) / 110, e = Math.hypot(ex, ez); if (e > 1) { S.x /= e; S.z = (S.z + 4) / e - 4; S.vx *= .5; S.vz *= .5; if (W.t > edgeT) { edgeT = W.t + 4; toast('Hier endet das Labor. Fliege zurück zum Körper!'); } } }
    const sp = Math.hypot(S.vx, S.vz);
    if (sp > .6) { const want = Math.atan2(S.vx, S.vz); const d = wrapA(want - S.rot); S.rot += d * Math.min(1, dt * 6); S.bank = lerp(S.bank, clamp(-d * 1.2, -.6, .6), Math.min(1, dt * 4)); } else S.bank = lerp(S.bank, 0, Math.min(1, dt * 3));
    cap.g.position.set(S.x, FLY_Y + Math.sin(W.t * 1.6) * .12, S.z); cap.g.rotation.y = S.rot; cap.body.rotation.z = S.bank; cap.prop.rotation.z += dt * (4 + sp * 1.5);
    const fs = .5 + sp / 30 * 1.4 + Math.random() * .15; cap.fl.scale.set(fs, fs, 1); cap.fl.material.opacity = sp > .5 ? .9 : .3;
    if (sp > 2 && !camDrag && joy.id !== null) { const d = wrapA((S.rot + Math.PI) - yaw); yaw += d * Math.min(1, dt * .9); }
    const cd = camDist * (1 + sp / 90);
    W.cam.position.set(S.x + Math.sin(yaw) * Math.cos(pitch) * cd, FLY_Y + .8 + Math.sin(pitch) * cd, S.z + Math.cos(yaw) * Math.cos(pitch) * cd); W.cam.lookAt(S.x, FLY_Y, S.z);
    near = UI ? null : findNear(); const a = $('#act'); if (near) { a.textContent = near.txt; a.classList.add('on'); } else a.classList.remove('on');
    const tp = targetPos();
    if (tp) {
      const dx = tp.x - S.x, dz = tp.z - S.z, d = Math.hypot(dx, dz);
      W.beacon.visible = true; const bs = (target.lab ? 12 : 7) * (1 + Math.sin(W.t * 3) * .1); W.beacon.scale.set(bs, bs, 1); W.beacon.position.set(tp.x, target.lab ? FLY_Y - 2 : 6, tp.z); W.beacon.material.opacity = .4;
      W.arrow.visible = d > 5; W.arrow.position.set(S.x + dx / d * 2.6, FLY_Y + 1, S.z + dz / d * 2.6); W.arrow.rotation.y = Math.atan2(dx, dz); W.arrow.children[0].material.opacity = .6 + Math.sin(W.t * 5) * .3;
    } else { W.beacon.visible = false; W.arrow.visible = false; }
    // Namensschilder: nahe deutlich, weit weg blass
    for (const k of K) { const o = W.st[k.id], d = Math.hypot(S.x - o.p.x, S.z - o.p.z), isT = target && target.id === k.id; o.lab.material.opacity = (o.on ? 1 : .45) * clamp(1.35 - d / 55, isT ? .7 : .22, 1); }
    tickTask();
  } else {
    const a = W.t * .06; W.cam.position.set(Math.sin(a) * 95, 70, Math.cos(a) * 95 - 5); W.cam.lookAt(0, 0, -8); W.beacon.visible = false; W.arrow.visible = false;
  }
  if (LAB && LAB.L.anim) labDraw(dt);
  W.labRing.rotation.z += dt * .5; W.labLight.material.opacity = .45 + Math.sin(W.t * 3) * .3; W.dust.rotation.y += dt * .005;
  tickConfetti(dt); gfxWatch(dt);
  W.ren.render(W.scene, W.cam);
}

/* =================== Panels =================== */
function panel(html) { UI = 'panel'; $('#pCard').innerHTML = html; showScr('panel', true); $('#pCard').scrollTop = 0; const x = $('#pCard .x'); if (x) x.onclick = () => { sClick(); closePanel(); }; }
function closePanel() { LAB = null; stopScan(); showScr('panel', false); UI = null; if (!inGame) showScr('title', true); }
function stState(k) { if (!on(k.id)) return '🔒 nicht freigegeben'; const b = B(k.id); if (!b) return 'noch nicht erforscht'; return passed(k.id) ? `⭐ Quiz ${b.best}/${QN}` : `📖 gelesen · Quiz ${b.best}/${QN}`; }
function openLog() {
  sClick();
  let h = `<button class="sec x">✕</button><h2>📒 Mein Forscherheft</h2><p class="mut sm">Hier steht alles, was du erforscht hast. Tippe auf einen Eintrag, um den Steckbrief nochmals zu lesen.</p>`;
  for (const [gid, gn] of GRUPPEN) h += `<div class="unitH">${gn}</div><div class="grid">${K.filter(k => k.gr === gid).map(k => `<button data-l="${k.id}" class="${B(k.id) ? '' : 'off'}"><span class="n">${k.icon} ${k.n}</span><span class="sm">${stState(k)}</span></button>`).join('')}</div>`;
  const xs = EXTRA.filter(x => on(x.id)); if (xs.length) h += `<div class="unitH">Nano-Labor</div><div class="grid">${xs.map(x => `<button class="${doneX(x.id) ? '' : 'off'}" style="pointer-events:none"><span class="n">${x.icon} ${x.n}</span><span class="sm">${doneX(x.id) ? '⭐ geschafft' : 'noch offen'}</span></button>`).join('')}</div>`;
  h += `<p>⭐ ${totalStars()} Sterne · 🔍 ${logCount()} von ${NB} erforscht · ⏱️ Rekord ${store.rec || 0}</p>`;
  panel(h);
  $('#pCard').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const id = b.dataset.l; if (!B(id)) { toast('Fliege zuerst hin und erforsche es!'); return; } showScr('panel', false); openSteck(id, true); });
}
function openMap() {
  sClick();
  let h = `<button class="sec x">✕</button><h2>🗺️ Körperkarte</h2><p class="mut sm">Tippe auf ein Ziel. Der Autopilot bringt dich hin.</p><div class="row"><button class="te" id="mSt">🔬 Zum Nano-Labor</button></div>`;
  for (const [gid, gn] of GRUPPEN) h += `<div class="unitH">${gn}</div><div class="grid">${K.filter(k => k.gr === gid).map(k => `<button data-g="${k.id}" class="${on(k.id) ? '' : 'off'}"><span class="n">${k.icon} ${k.n}</span><span class="sm">${stState(k)}</span></button>`).join('')}</div>`;
  h += '<p class="sm mut">Im Spiel ist der Körper ein riesiges Hologramm. Die Farben der Adern und Nerven helfen beim Unterscheiden.</p>';
  panel(h);
  $('#mSt').onclick = () => jump(LABOR.x - 2, LABOR.z + 9, LABOR);
  $('#pCard').querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    const k = KB[b.dataset.g]; if (!on(k.id)) { toast('Dieses Ziel hat deine Lehrperson noch nicht freigegeben.'); return; }
    const p = W.st[k.id].p; jump(p.x, p.z + 1.5, { x: p.x, z: p.z - 3 });
  });
}
function jump(x, z, look) { S.x = x; S.z = z; S.vx = S.vz = 0; yaw = Math.atan2(x - look.x, z - look.z); closePanel(); sScan(); }
function qrSvg(t) { if (typeof qrcode !== 'function' || !t) return ''; try { const q = qrcode(0, t.length > 300 ? 'L' : 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { return ''; } }
function openMenu(tab) {
  sClick(); tab = tab || 'ich';
  const tabs = [['ich', '🙂 Ich'], ['code', '📤 Code für die Lehrperson'], ['klasse', '🔑 Klassen-Code'], ['opt', '⚙️ Einstellungen']];
  let h = `<button class="sec x">✕</button><h2>Menü</h2><div class="row" style="margin:10px 0">${tabs.map(([k, t]) => `<button class="${k === tab ? 'co' : 'sec'}" data-tab="${k}">${t}</button>`).join('')}</div>`;
  if (tab === 'ich') {
    const ts = totalStars();
    h += `<div class="col"><label>Name<input id="mName" maxlength="20" value="${esc(store.name)}"></label><div><b>Farbe deiner Nano-Kapsel:</b> Tippe eine Farbe an.</div><div class="looks">` +
      CAPS.map((L, i) => `<button data-look="${i}" class="${i === store.cap ? 'cur' : ''}" ${ts >= L.at ? '' : 'disabled'} style="background:${L.c};color:#0a1a28">${ts >= L.at ? L.n : '🔒 ' + L.at + '⭐'}</button>`).join('') + `</div><p class="sm mut" style="margin:0">${(() => { const nx = CAPS.find(L => L.at > ts); return nx ? `Neue Farben verdienst du mit Sternen. Du hast ${ts} ⭐. Noch <b>${nx.at - ts} ⭐</b> bis zur Farbe «${nx.n}». Sterne gibt es für Quiz, Missionen, Experimente und Wissensposten.` : 'Du hast alle Farben freigespielt! 🎉'; })()}</p><p>⭐ ${ts} Sterne · 🔍 ${logCount()} erforscht · ⏱️ Rekord ${store.rec || 0}</p><button class="sec" id="mHelp">Wie geht das Spiel?</button></div>`;
  } else if (tab === 'code') {
    const c = myCode(); h += `<p>Zeige diesen Code deiner Lehrperson. Sie sieht dann, was du schon erforscht hast.</p><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(c)}</div><div style="flex:1;min-width:200px"><div class="code" id="mCode">${esc(c)}</div><div class="row" style="margin-top:8px"><button id="mCopy">Kopieren</button></div></div></div>`;
  } else if (tab === 'klasse') {
    const c = cls(), list = K.filter(k => hasBit(c.mask, k.i)).map(k => k.n).concat(EXTRA.filter(x => hasBit(c.mask, bitOf(x.id))).map(x => x.n));
    h += `<p>Im Moment offen: <b>${list.join(', ')}</b>${expert() ? ' · mit Expertenfragen' : ''}</p><p>Hat dir deine Lehrperson einen Klassen-Code gegeben? Tippe ihn hier ein:</p><div class="row"><input id="mCls" placeholder="ME-…" style="flex:1;min-width:160px"><button id="mClsOk">Übernehmen</button></div><div class="fb" id="mClsFb"></div>`;
  } else {
    h += `<div class="col"><label class="chk"><input type="checkbox" id="oTon" ${store.ton ? 'checked' : ''}> Töne</label><label class="chk">Grafik: <select id="oGq" style="font:inherit;padding:6px 10px;border-radius:10px;margin-left:8px">${[['auto', 'Automatisch (empfohlen)'], ['hoch', 'Hoch'], ['mittel', 'Mittel (für Tablet und Handy)'], ['einfach', 'Einfach (für langsame Geräte)']].map(([v, t]) => `<option value="${v}" ${gqPref() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="sm mut">Im Moment: ${GQ.stufe}. Eine Änderung lädt das Spiel neu, dein Spielstand bleibt.</span><button class="co" id="oReset">Spielstand löschen und neu beginnen</button></div>`;
  }
  panel(h);
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openMenu(b.dataset.tab));
  if (tab === 'ich') {
    $('#mName').oninput = e => { store.name = e.target.value.trim().slice(0, 20); save(); };
    $('#pCard').querySelectorAll('[data-look]').forEach(b => b.onclick = () => { store.cap = +b.dataset.look; save(); makeCap(); openMenu('ich'); });
    $('#mHelp').onclick = () => { closePanel(); helpGame(); };
  }
  if (tab === 'code') $('#mCopy').onclick = () => { copy($('#mCode').textContent); toast('Kopiert!'); };
  if (tab === 'klasse') $('#mClsOk').onclick = () => { const r = readCls($('#mCls').value); if (!r) { $('#mClsFb').className = 'fb bad'; $('#mClsFb').textContent = 'Dieser Code stimmt nicht. Prüfe ihn nochmals.'; return; } applyCls(r); $('#mClsFb').className = 'fb ok'; $('#mClsFb').textContent = 'Übernommen!'; setTimeout(() => openMenu('klasse'), 700); };
  if (tab === 'opt') {
    $('#oTon').onchange = e => { store.ton = e.target.checked; save(); };
    $('#oGq').onchange = e => { store.gq = e.target.value; store.gqDown = 0; save(); location.reload(); };
    $('#oReset').onclick = () => say('Neu beginnen?', '⚠️', 'Alle Sterne, das Forscherheft und dein Lernstand werden gelöscht. Der Klassen-Code bleibt.', [['Ja, löschen', () => { const c = store.cls, gq = store.gq; localStorage.removeItem(KEY); store = fresh(); store.cls = c; if (gq) store.gq = gq; save(); location.reload(); }, 'co'], ['Abbrechen', null, 'sec']]);
  }
}
function copy(t) { try { navigator.clipboard.writeText(t); } catch (e) { } }
function applyCls(r) { store.cls = r; save(); if (W.scene) { updLabels(); hud(); } titleInfo(); }

/* =================== Lehrperson =================== */
function openTeacher(tab) {
  sClick(); tab = tab || 'set'; showScr('title', false);
  let h = `<button class="sec x">✕</button><h2>👩‍🏫 Für die Lehrperson</h2><div class="row" style="margin:10px 0"><button class="${tab === 'set' ? 'co' : 'sec'}" data-tab="set">Inhalte freigeben</button><button class="${tab === 'cls' ? 'co' : 'sec'}" data-tab="cls">Klassenübersicht</button><button class="${tab === 'info' ? 'co' : 'sec'}" data-tab="info">So funktioniert es</button></div>`;
  if (tab === 'set') {
    const box = (bit, t) => `<label class="chk"><input type="checkbox" data-r="${bit}" ${hasBit(teach.mask, bit) ? 'checked' : ''}>${t}</label>`;
    h += `<p class="sm mut">Wähle, was die Kinder erforschen sollen. Daraus entsteht ein Link, ein QR-Code und ein Klassen-Code. Die Kinder öffnen den Link einmal (oder tippen den Code im Menü ein). Nicht freigegebene Organe sind im Spiel sichtbar, aber gesperrt.</p>
    <div class="unitH">Organe <button class="sec" data-all="b" style="min-height:34px;padding:4px 10px;font-size:14px">alle</button> <button class="sec" data-none="b" style="min-height:34px;padding:4px 10px;font-size:14px">keine</button></div>
    ${GRUPPEN.map(([gid, gn]) => `<div class="sm mut" style="margin:8px 0 4px">${gn}</div><div class="chks">${K.filter(k => k.gr === gid).map(k => box(k.i, k.icon + ' ' + k.n)).join('')}</div>`).join('')}
    <div class="unitH">Experimente</div><div class="chks">${LABS_A.map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Missionen</div><div class="chks">${MISS_A.map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Wissensposten</div><div class="chks">${THEMEN_A.map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Schwierigkeit</div>
    <label class="chk"><input type="checkbox" id="fE" ${teach.fl.includes('E') ? 'checked' : ''}> Expertenfragen dazunehmen (mehr Zahlen und Fachbegriffe, z. B. Zapfen und Stäbchen, Rückenmark, Antibiotika)</label>
    <div id="tOut"></div>`;
  } else if (tab === 'cls') {
    h += `<p class="sm mut">Die Kinder zeigen im Menü unter «Code für die Lehrperson» ihren Punkte-Code (MK1.…). Füge die Codes hier ein, einen pro Zeile, scanne den QR-Code oder lies Screenshots ein (Knopf «Screenshot einfügen», Bild hierher ziehen oder mit Ctrl+V / Cmd+V einfügen). Die Übersicht bleibt auf diesem Gerät gespeichert. Neuere Codes desselben Kindes ersetzen ältere.</p>
    <textarea id="tCodes" rows="3" placeholder="MK1.…"></textarea><div class="row" style="margin-top:8px"><button id="tAdd">Einlesen</button><button class="sec" id="tScan">📷 QR scannen</button><button class="sec" id="tBild">🖼️ Screenshot einfügen</button><button class="sec" id="tClear">Übersicht leeren</button></div><div class="fb" id="tFb2"></div><video id="scVid" playsinline muted></video><div class="tscroll" id="tTable"></div>`;
  } else {
    h += `<div class="col" style="font-weight:600">
    <p><b>Ziel (Lehrplan 21, NMG.1 «Identität, Körper, Gesundheit», Zyklus 2):</b> Die Kinder kennen wichtige Organe, ihre Lage und Aufgabe, ordnen sie Organsystemen zu und erklären einfache Zusammenhänge: Weg der Nahrung, Weg der Luft, Blutkreislauf, Puls und Bewegung, Atmen mit dem Zwerchfell, Muskeln als Gegenspieler.</p>
    <p><b>Erforschen:</b> Die Kinder fliegen mit einer Nano-Kapsel durch einen Hologramm-Körper zu 15 Stationen: Herz, Blut und Adern, Lunge, Mund und Zähne, Magen, Darm, Leber, Nieren und Blase, Gehirn und Nerven, Auge, Ohr, Nase, Haut, Skelett, Muskeln und Gelenke. Zu jeder Station gibt es einen Steckbrief mit drehendem 3D-Modell und ein Quiz mit ${QN} Fragen. Mit ${PASS} richtigen Antworten beim ersten Versuch gibt es einen Stern. Beim ersten Fehler dürfen sie nochmals wählen, beim zweiten erklärt das Spiel die Lösung. Fragen, die oft falsch sind, kommen öfter.</p>
    <p><b>Nano-Labor:</b> Sieben Missionen (Weg der Nahrung, Weg der Luft, Blutkreislauf ordnen, Organe den Organsystemen zuordnen, Gelenk-Paare Körper ↔ Alltagsgegenstand, Nano-Notfall mit Verletzungen und Krankheiten, «Was passiert wo?» zur Verdauung), fünf Experimente (Puls bei Schlafen, Sitzen, Gehen und Rennen; Atmen mit dem Zwerchfell; Bizeps und Trizeps im Arm; Pupille und Linse im Auge; Reaktionstest mit dem Weg des Signals) mit je drei Aufträgen und drei Fragen und sieben Wissensposten (Zellen, Gesund bleiben, Körperabwehr, Verletzungen und Erste Hilfe, Krankheiten, Sinne im Detail, Verdauung im Detail). Im Puls-Quiz beantworten die Kinder 60 Sekunden lang gemischte Fragen.</p><p><b>Klassen-Codes:</b> Neue Codes beginnen mit ME2-. Ältere Codes (ME-…) gelten weiter, die neuen Inhalte sind dann offen.</p>
    <p><b>Modell:</b> Im Hologramm zeigt das Spiel Arterien rot und Venen blau, wie in Schulbüchern. Das Spiel sagt den Kindern, dass Blut in Wirklichkeit immer rot ist. Grössen und Lagen sind vereinfacht.</p>
    <p><b>Datenschutz:</b> Alles bleibt im Browser des Kindes. Es gibt keinen Server und keine Anmeldung. Die Lehrperson sieht den Stand nur über den Punkte-Code, den das Kind zeigt.</p></div>`;
  }
  panel(h);
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { stopScan(); openTeacher(b.dataset.tab); });
  if (tab === 'set') {
    const out = () => {
      let m = 0; $('#pCard').querySelectorAll('[data-r]').forEach(c => { if (c.checked) m += 2 ** +c.dataset.r; });
      const fl = $('#fE').checked ? 'E' : '';
      teach.mask = m; teach.fl = fl; saveT();
      if (!(m % 2 ** NB)) { $('#tOut').innerHTML = '<p class="fb bad">Wähle mindestens ein Organ.</p>'; return; }
      const code = makeCls(m, fl), link = location.href.split('?')[0].split('#')[0] + '?k=' + code;
      $('#tOut').innerHTML = `<div class="unitH">Für die Kinder</div><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(link)}</div><div class="col" style="flex:1;min-width:220px"><div>Link:</div><div class="code">${esc(link)}</div><div>Klassen-Code:</div><div class="code">${code}</div><div class="row"><button id="tCopyL">Link kopieren</button><button class="sec" id="tMine">Auf diesem Gerät verwenden</button></div></div></div>`;
      $('#tCopyL').onclick = () => { copy(link); toast('Link kopiert'); };
      $('#tMine').onclick = () => { applyCls({ mask: m, fl, v: 2 }); toast('Auf diesem Gerät übernommen'); };
    };
    $('#pCard').querySelectorAll('input[type=checkbox]').forEach(c => c.onchange = out);
    $('#pCard').querySelectorAll('[data-all],[data-none]').forEach(b => b.onclick = () => { const v = !!b.dataset.all; for (const k of K) $(`[data-r="${k.i}"]`).checked = v; out(); });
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
  const col = v => v === '-' ? '#1d3a52' : +v >= PASS ? '#1f8a4a' : +v >= 3 ? '#8a6a12' : '#7a3328';
  let h = `<table class="t"><thead><tr><th>Name</th>${K.map(k => `<th title="${k.n}">${k.icon}</th>`).join('')}${EXTRA.map(x => `<th title="${x.n}">${x.icon}</th>`).join('')}<th>⭐</th><th>⏱️</th><th style="text-align:left">Noch üben</th></tr></thead><tbody>`;
  for (const o of list) {
    let st = 0; for (const c of o.bs) if (c !== '-' && +c >= PASS) st++; EXTRA.forEach((x, i) => { if (hasBit(o.mb, i)) st++; });
    h += `<tr><td><b>${esc(o.n)}</b></td>${K.map((k, i) => { const v = o.bs[i]; return `<td title="${k.n}: ${v === '-' ? 'noch nicht erforscht' : 'bestes Quiz ' + v + ' von ' + QN}"><span class="cell" style="background:${col(v)}">${v === '-' ? '' : v}</span></td>`; }).join('')}${EXTRA.map((x, i) => `<td title="${x.n}">${hasBit(o.mb, i) ? '✔' : ''}</td>`).join('')}<td>${st}</td><td>${o.rec}</td><td style="text-align:left">${esc(o.weak.split(',').filter(Boolean).map(w => KB[w] ? KB[w].n : TB[w] ? TB[w].n : w === 'all' ? 'Allgemeines' : w === 'gelenke' ? 'Gelenke' : w).join(', '))}</td></tr>`;
  }
  h += `</tbody></table><p class="sm mut">Zahl = bestes Quiz (von ${QN}). Grün ab ${PASS} (Stern), gelb 3, rot weniger, leer = noch nicht erforscht. ✔ = Experiment, Mission oder Wissensposten geschafft. «Noch üben» = Themen mit den meisten Fehlern.</p>`;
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


/* =================== Körper drehen (stehender Mensch, frei drehbar) =================== */
const VW = { open: false, pan: new THREE.Vector2(), panP: new THREE.Vector2(), move: false };
const VLAYERS = [['haut', '🧍 Haut'], ['skelett', '🦴 Skelett'], ['organe', '❤️ Organe'], ['adern', '🩸 Adern'], ['muskeln', '💪 Muskeln'], ['nerven', '⚡ Nerven'], ['namen', '🏷️ Namen']];
const layerOf = id => id === 'skelett' ? 'skelett' : id === 'blut' ? 'adern' : id === 'muskeln' ? 'muskeln' : 'organe';
function buildView() {
  const scene = new THREE.Scene(); scene.background = canvasTex(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#123a5c'); r.addColorStop(1, '#03101e'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  scene.add(new THREE.HemisphereLight('#e6f4ff', '#28405a', SPAR ? 1.1 : 1));
  const l1 = new THREE.DirectionalLight('#ffffff', SPAR ? .8 : 1); l1.position.set(40, 60, 90); scene.add(l1);
  const l2 = new THREE.DirectionalLight('#7fd4ff', .45); l2.position.set(-50, 20, -80); scene.add(l2);
  const cam = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .5, 2000);
  // root dreht sich (Quaternion), shift legt den Drehpunkt auf das gewählte Organ, body stellt den liegenden Körper auf
  const root = new THREE.Group(), shift = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(shift); shift.add(body); body.rotation.x = Math.PI / 2;
  const L = {}; VLAYERS.forEach(([k]) => { L[k] = new THREE.Group(); body.add(L[k]); });
  const anims = [], st = {}, pick = [];
  for (const k of K) {
    if (k.id === 'haut') continue; // Hautstück liegt neben dem Körper, im Steckbrief zu sehen
    const g = buildStation(k.id, anims); L[layerOf(k.id)].add(g);
    g.traverse(o => { if (o.isMesh) { o.userData.st = k.id; pick.push(o); } });
    g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh) b.expandByObject(o); });
    const c = b.getCenter(V(0, 0, 0)); if (k.id === 'skelett' || k.id === 'blut' || k.id === 'muskeln' || k.id === 'lunge' || k.id === 'leber' || k.id === 'nieren' || k.id === 'auge' || k.id === 'ohr') { c.x = k.p[0]; c.z = k.p[1]; }
    st[k.id] = { c };
    const lab = label(k.icon + ' ' + k.n, '#ffd166', 1); lab.material.sizeAttenuation = false; lab.scale.set(.13, .04, 1); lab.position.copy(c); L.namen.add(lab); st[k.id].lab = lab;
  }
  const oldHolo = W.holo; L.haut.add(buildHull()); VW.holo = W.holo; W.holo = oldHolo;
  if (MOD) { VW.holo = holoMat('#38d6ff', .75, 'y'); L.haut.children[0].traverse(o => { if (o.isMesh) o.material = VW.holo; }); }
  L.nerven.add(buildNerven(anims));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe680', transparent: true, opacity: .0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); glow.renderOrder = 19; body.add(glow);
  // Boden-Ring unter den Füssen
  const ring = new THREE.Mesh(new THREE.RingGeometry(16, 17.2, 64), new THREE.MeshBasicMaterial({ color: '#3fe0c5', transparent: true, opacity: .5, side: THREE.DoubleSide })); ring.position.z = 60.5; body.add(ring);
  Object.assign(VW, { scene, cam, root, shift, body, L, anims, st, pick, glow, t: 0, on: { haut: true, skelett: true, organe: true, adern: true, muskeln: true, nerven: true, namen: false } });
}
const bodyToShift = (p, out) => (out || V(0, 0, 0)).set(p.x, -p.z, p.y); // Körper-Koordinaten -> aufgestellt
function viewFit() { const a = innerWidth / innerHeight, f = Math.tan(VW.cam.fov * Math.PI / 360); return Math.max(60 / f, 26 / (f * a)) * 1.05; }
function viewReset(soft) {
  VW.q = new THREE.Quaternion(); VW.focus = V(0, 0, 4); VW.pan.set(0, 0); VW.dist = viewFit(); VW.sel = null; VW.spin = !soft; updViewInfo();
  if (!soft) { VW.root.quaternion.identity(); VW.shift.position.copy(bodyToShift(VW.focus)).multiplyScalar(-1); VW.curDist = VW.dist; }
}
function openView() {
  if (!VW.scene) buildView();
  sClick(); VW.open = true; VW.fromTitle = $('#title').classList.contains('on'); showScr('title', false); $('#hud').classList.remove('on');
  $('#view').classList.add('on'); figBtn(); if (VW.D) dShowAll(); viewReset(); viewLayers(); loadDetail(); VW.cam.aspect = innerWidth / innerHeight; VW.cam.updateProjectionMatrix();
}
function closeView() {
  sClick(); VW.open = false; $('#view').classList.remove('on');
  if (VW.fromTitle) { showScr('title', true); titleInfo(); } else $('#hud').classList.add('on');
}
function viewLayers() {
  if (VW.D) { detailLayers(); return; }
  for (const [k] of VLAYERS) VW.L[k].visible = VW.on[k];
  $('#vLayers').innerHTML = VLAYERS.map(([k, t]) => `<button class="${VW.on[k] ? 'te' : 'sec'}" data-vl="${k}" title="${t.slice(t.indexOf(' ') + 1)}">${t.replace(' ', ' <span class="t">')}</span></button>`).join('');
  $('#vLayers').querySelectorAll('[data-vl]').forEach(b => b.onclick = e => { e.stopPropagation(); sClick(); VW.on[b.dataset.vl] = !VW.on[b.dataset.vl]; viewLayers(); });
}
function updViewInfo() {
  const e = $('#vInfo'), id = VW.sel;
  if (VW.D) { detailInfo(e); return; }
  if (VW.dLoad && !id) { e.innerHTML = `<span class="mut">Feine Ebenen werden geladen … ${Math.round(VW.dLoad * 100)} %</span>`; return; }
  if (!id) { e.innerHTML = `<span class="mut">${COARSE ? 'Wischen = drehen · Zwei Finger = zoomen und schieben · Organ antippen' : 'Ziehen = drehen · Rechte Maustaste = schieben · Mausrad = zoomen · Organ anklicken'}</span>`; return; }
  const k = KB[id];
  e.innerHTML = `<b>${k.icon} ${k.n}</b> <span class="mut">${k.art}</span> <button id="vSteck">📒 Steckbrief</button>`;
  $('#vSteck').onclick = ev => { ev.stopPropagation(); if (!on(id)) { toast('Dieses Organ hat deine Lehrperson noch nicht freigegeben.'); return; } openSteck(id); };
}
function viewSelect(id) {
  VW.sel = id; VW.spin = false;
  if (id) { VW.focus = V(VW.st[id].c.x, VW.st[id].c.y, VW.st[id].c.z); VW.pan.set(0, 0); VW.dist = Math.min(VW.dist, id === 'skelett' || id === 'blut' ? 110 : id === 'muskeln' ? 70 : 42); sScan(); }
  updViewInfo();
}
function viewPick(x, y) {
  const r = new THREE.Raycaster(), m = new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); r.setFromCamera(m, VW.cam);
  if (VW.D) { detailPick(r); return; }
  const hits = r.intersectObjects(VW.pick.filter(o => o.visible && VW.L[layerOf(o.userData.st)].visible), false);
  const h = hits.find(h => !h.object.material.transparent || h.object.material.opacity >= .3) || hits[0];
  viewSelect(h ? h.object.userData.st : null);
}
function viewRotate(dx, dy) {
  const k = .008, qy = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), dx * k), qx = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dy * k);
  VW.root.quaternion.premultiply(qy).premultiply(qx); VW.spin = false;
}
// Verschieben (nach oben/unten, links/rechts): so viele Weltpunkte, wie der Finger Pixel zurücklegt
function viewPan(dx, dy) {
  const u = 2 * VW.curDist * Math.tan(VW.cam.fov * Math.PI / 360) / innerHeight, lim = viewFit() * .6;
  VW.pan.set(clamp(VW.pan.x - dx * u, -lim, lim), clamp(VW.pan.y + dy * u, -lim, lim)); VW.panP.copy(VW.pan); VW.spin = false;
}
function viewKey(e) {
  const m = { ArrowLeft: [-25, 0], ArrowRight: [25, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }[e.code];
  // Pfeil hoch/runter: Körper nach oben/unten verschieben; links/rechts: drehen (mit Shift oder «Schieben»: verschieben)
  if (m) { e.preventDefault(); if (m[1] || e.shiftKey || VW.move) viewPan(m[0] * 1.6, m[1] * 1.6); else viewRotate(m[0], m[1]); } else if (e.code === 'Escape') closeView(); else if (e.key === '+') VW.dist = Math.max(VW.minD || 14, VW.dist * .85); else if (e.key === '-') VW.dist *= 1.15;
}
function bindView() {
  const el = $('#vTouch'), P = new Map(); let st = null, pinch = null;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey }); if (P.size === 1) st = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: VW.dist }; } });
  el.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (P.size >= 2 && pinch) { const [a, b] = [...P.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch.mx != null) viewPan(mx - pinch.mx, my - pinch.my); pinch.mx = mx; pinch.my = my; VW.dist = clamp(pinch.dist * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), VW.minD || 14, viewFit() * 1.6); if (st) st.moved = 99; return; }
    if (st) st.moved += Math.abs(dx) + Math.abs(dy); if (VW.move || p.pan) viewPan(dx, dy); else viewRotate(dx, dy);
  });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pinch = null; if (P.size === 0 && st) { if (st.moved < 8 && performance.now() - st.t < 450) viewPick(e.clientX, e.clientY); st = null; } };
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); VW.dist = clamp(VW.dist * (1 + e.deltaY * .001), VW.minD || 14, viewFit() * 1.6); }, { passive: false });
  $('#vClose').onclick = closeView;
  $('#vReset').onclick = () => { sClick(); if (VW.D) dShowAll(); VW.sel = null; VW.focus = V(0, 0, 4); VW.pan.set(0, 0); VW.dist = viewFit(); VW.root.quaternion.identity(); updViewInfo(); };
  $('#vMove').onclick = () => { sClick(); VW.move = !VW.move; $('#vMove').className = VW.move ? 'te' : 'sec'; updViewInfo(); };
  $('#vFig').onclick = () => { sClick(); setFig(store.fig === 'w' ? 'm' : 'w'); if (VW.D && !VW.D.on.haut) { VW.D.on.haut = true; applyDetail(); viewLayers(); } };
  $('#vSide').onclick = () => { sClick(); VW.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2)); };
  addEventListener('resize', () => { if (!VW.cam) return; VW.cam.aspect = innerWidth / innerHeight; VW.cam.updateProjectionMatrix(); });
}
function viewTick(dt) {
  VW.t += dt; for (const a of VW.anims) a(VW.t, dt); if (VW.holo) VW.holo.uniforms.t.value = VW.t;
  if (VW.spin) VW.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), dt * .35));
  const want = bodyToShift(VW.focus).multiplyScalar(-1), k = Math.min(1, dt * 5);
  VW.shift.position.lerp(want, k); VW.curDist = lerp(VW.curDist, VW.dist, k);
  VW.panP.lerp(VW.pan, k); VW.cam.position.set(VW.panP.x, VW.panP.y, VW.curDist); VW.cam.lookAt(VW.panP.x, VW.panP.y, 0);
  const g = VW.glow; if (VW.sel) { const dp = VW.D && VW.D.sel; g.position.copy(dp ? dp.at || dp.c : VW.st[VW.sel].c); const s = (dp ? clamp(dp.size * 1.2, 2, 14) : 14) * (1 + Math.sin(VW.t * 3) * .12); g.scale.set(s, s, 1); g.material.opacity = .35; } else g.material.opacity = 0;
  for (const id in VW.st) VW.st[id].lab.material.opacity = VW.sel && VW.sel !== id ? .45 : 1;
  W.ren.render(VW.scene, VW.cam);
}

/* =================== Körper in 3D: Ebenen im Detail (eigenes, grösseres Modell, wird erst beim Öffnen geladen) =================== */
// [Ebene, Symbol, Name, Steckbrief-Station, Gruppe]
const VDL = [
  ['haut', '🧍', 'Haut', 'haut', 's'], ['skelett', '🦴', 'Skelett', 'skelett', 's'], ['muskeln', '💪', 'Muskeln', 'muskeln', 's'], ['nerven', '⚡', 'Nerven', 'gehirn', 's'],
  ['arterien', '🔴', 'Arterien', 'blut', 's'], ['venen', '🔵', 'Venen', 'blut', 's'],
  ['gehirn', '🧠', 'Gehirn', 'gehirn', 'o'], ['auge', '👁️', 'Augen', 'auge', 'o'], ['ohr', '👂', 'Ohren', 'ohr', 'o'], ['nase', '👃', 'Nase', 'nase', 'o'], ['mund', '👄', 'Mund und Zähne', 'mund', 'o'],
  ['herz', '❤️', 'Herz', 'herz', 'o'], ['lunge', '🫁', 'Lunge', 'lunge', 'o'], ['magen', '🍽️', 'Magen', 'magen', 'o'], ['leber', '🟤', 'Leber und Galle', 'leber', 'o'],
  ['darm', '🌀', 'Darm', 'darm', 'o'], ['nieren', '💧', 'Nieren und Blase', 'nieren', 'o'], ['weitere', '🧩', 'Weitere Organe', null, 'o']
];
const VDI = Object.fromEntries(VDL.map(r => [r[0], r]));
const DK = Object.assign({}, MK, {
  herzwand2: ['#a81f33', { emissive: '#30030c' }], klappe: ['#fff2c4', { emissive: '#3a3010' }], lunge: ['#f5a3b6', { emissive: '#2a0a12', transparent: true, opacity: .45, depthWrite: false }], lunge2: ['#e98aa0', { emissive: '#2a0a12', transparent: true, opacity: .45, depthWrite: false }],
  knorpel: ['#cfe6f2', { roughness: .4 }], knorpel2: ['#b9dcec', { roughness: .4 }], hirn1: ['#f5a3c7', { emissive: '#2a0a1a' }], hirn2: ['#f7c26b', { emissive: '#2a1a00' }], hirn3: ['#8fd3a7', { emissive: '#06240f' }],
  hirn4: ['#8fb7f5', { emissive: '#0a1a3a' }], hirn5: ['#c9a2f2', { emissive: '#1a0a2a' }], hirn6: ['#f29a7b', { emissive: '#2a0a04' }], hirnweiss: ['#f4efe6'],
  wasser: ['#5fd0ff', { emissive: '#06304a', transparent: true, opacity: .75 }], druese: ['#f3c86b', { emissive: '#3a2a00' }], glas: ['#d8f2ff', { transparent: true, opacity: .3, depthWrite: false }],
  netzhaut: ['#ff9a6b', { emissive: '#3a1000' }], aderhaut: ['#6b2a3a', { emissive: '#14040a' }], nerv: ['#ffd84a', { emissive: '#5a4600' }],
  duenndarm2: ['#f0a08a', { emissive: '#2a0a08' }], dickdarm2: ['#b5604c', { emissive: '#2a0a04' }], pankreas: ['#f2d16b', { emissive: '#3a2a00' }], milz: ['#7a2a4a', { emissive: '#1a0410' }],
  muskel2: ['#e0566a', { emissive: '#2a0408' }], herzwand: ['#c8283c', { emissive: '#3a0410' }]
});
const DURCH = { skelett: ['schaedel', 'rippen', 'rippenknorpel', 'brustbein'] };
function detailFile() { return 'modelle/' + (SPAR ? 'koerper-detail-leicht.glb' : 'koerper-detail.glb') + '?v=2'; }
function loadDetail() {
  if (VW.dLoad || VW.D || !MOD || !THREE.GLTFLoader) return; VW.dLoad = 1; updViewInfo();
  const L = new THREE.GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  L.load(detailFile(), gl => {
    try { gl.scene.updateMatrixWorld(true); buildDetail(gl.scene); } catch (e) { console.warn(e); VW.dLoad = 0; }
    if (VW.open) { viewLayers(); updViewInfo(); }
  }, e => { if (e.total) { VW.dLoad = Math.max(.01, e.loaded / e.total); if (VW.open && !VW.D) updViewInfo(); } }, e => { console.warn('Detail', e); VW.dLoad = 0; VW.dFail = 1; if (VW.open) updViewInfo(); });
}
function buildDetail(src) {
  const grp = new THREE.Group(), lay = {}, all = [];
  for (const [k] of VDL) { const g = new THREE.Group(); grp.add(g); lay[k] = { g, parts: [] }; }
  lay.haut.g = VW.L.haut; lay.nerven.g = VW.L.nerven; // Haut (Hologramm) und Nerven gibt es schon
  const meshes = []; src.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    const [ly, key] = o.name.split('__'), ex = (o.userData && o.userData.n) ? o.userData : (o.parent && o.parent.userData) || {};
    if (!lay[ly] || !key) continue;
    const geo = floatGeo(o); o.geometry.dispose();
    const c = ex.c || 'knochen', d = DK[c] || ['#cccccc'], ven = ly === 'venen';
    const m = (ly === 'arterien' || ly === 'venen') ? pulseMat(d, ven ? '.25,.45,1.0' : '1.0,.35,.3', ven ? -1 : 1) : mat(d[0], d[1]).clone();
    const mesh = new THREE.Mesh(geo, m); if (m.transparent) mesh.renderOrder = 3;
    const b = geo.boundingBox, part = { ly, key, n: ex.n || key, mesh, c: b.getCenter(V(0, 0, 0)), size: b.getSize(V(0, 0, 0)).length(), em: m.emissive ? m.emissive.clone() : null, on: true, base: { t: m.transparent, o: m.opacity, dw: m.depthWrite } };
    mesh.userData.part = part; lay[ly].g.add(mesh); lay[ly].parts.push(part); all.push(part);
  }
  // Mittelpunkt und Namensschild je Ebene
  for (const [k, ic, n] of VDL) {
    const L = lay[k], b = new THREE.Box3();
    if (L.parts.length) L.parts.forEach(p => b.expandByObject(p.mesh)); else L.g.updateMatrixWorld(true), b.setFromObject(L.g);
    L.c = b.isEmpty() ? V(0, 0, 0) : b.getCenter(V(0, 0, 0)); L.size = b.isEmpty() ? 40 : b.getSize(V(0, 0, 0)).length();
    if (k === 'haut' || k === 'muskeln' || k === 'skelett' || k === 'arterien' || k === 'venen' || k === 'nerven') { L.c.set(0, 0, 4); }
    L.lab = dLabel(ic + ' ' + n, '#ffd166', L.c);
  }
  // Augen: Mittelpunkt des linken und rechten Auges getrennt beschriften wäre zu viel – ein Schild genügt
  const labs = new THREE.Group(); grp.add(labs);
  VDL.forEach(([k]) => { if (!['haut', 'muskeln', 'skelett', 'arterien', 'venen', 'nerven'].includes(k)) labs.add(lay[k].lab); });
  const plabs = new THREE.Group(); grp.add(plabs);
  for (const p of all) { // Schild etwas nach aussen schieben, damit sich die Namen weniger überdecken
    const L = lay[p.ly], d = p.c.clone().sub(L.c), q = d.length() < .01 ? p.c.clone() : L.c.clone().addScaledVector(d.normalize(), Math.max(p.c.distanceTo(L.c) * 1.5, L.size * .3));
    p.lab = dLabel(p.n.replace(/\s*\(.*\)$/, ''), '#9fe8ff', q); p.lab.userData.home = q.clone(); p.lab.visible = false; plabs.add(p.lab);
  }
  VW.body.add(grp);
  ['skelett', 'organe', 'adern', 'muskeln'].forEach(k => VW.L[k].visible = false); VW.L.namen.visible = false;
  const on = {}; VDL.forEach(([k]) => on[k] = k !== 'muskeln'); on.namen = false;
  VW.D = { grp, lay, all, labs, plabs, on, iso: null, sel: null };
  VW.minD = 3.5; VW.shut = Math.min(innerWidth, innerHeight) < 600;
  applyDetail();
}
function dLabel(t, col, p) { const s = label(t, col, 1); s.material.sizeAttenuation = false; s.scale.set(.13, .04, 1); s.position.copy(p); return s; }
function applyDetail() {
  const D = VW.D, orgOn = VDL.some(([k, , , , g]) => g === 'o' && D.on[k]);
  for (const [k] of VDL) D.lay[k].g.visible = D.on[k];
  for (const p of D.all) {
    p.mesh.visible = p.on;
    const m = p.mesh.material, durch = (DURCH[p.ly] || []).includes(p.key) && orgOn && !D.iso, musk = p.ly === 'muskeln' && orgOn;
    if (durch || musk) { m.transparent = true; m.opacity = durch ? .22 : .4; m.depthWrite = false; p.mesh.renderOrder = 4; }
    else { m.transparent = p.base.t; m.opacity = p.base.o; m.depthWrite = p.base.dw; p.mesh.renderOrder = m.transparent ? 3 : 0; }
    m.needsUpdate = true;
    if (p.em) m.emissive.copy(p === D.sel ? new THREE.Color('#8a6a00') : p.em);
    p.lab.visible = D.on[p.ly] && p.on && (p === D.sel || D.on.namen && D.iso === p.ly);
  }
  D.labs.visible = D.on.namen && !D.iso;
  for (const [k] of VDL) D.lay[k].lab.visible = D.on[k];
}
function detailLayers() {
  const D = VW.D, box = $('#vLayers'), shut = VW.shut;
  let h = `<button class="sec vlT" id="vlT" title="Ebenen ein- und ausblenden">${shut ? '☰ Ebenen' : '✕ Ebenen'}</button>`;
  if (!shut) {
    if (D.iso) {
      const r = VDI[D.iso];
      h += `<div class="vlH">${r[1]} ${r[2]} im Detail</div><div class="vlG">` + D.lay[D.iso].parts.map((p, i) => `<button class="${p.on ? 'te' : 'sec'} vlP" data-vp="${i}">${esc(p.n.replace(/\s*\(.*\)$/, ''))}</button>`).join('') + '</div>';
      h += `<div class="vlG"><button class="sec" data-va="pall">👁️ Alle Teile</button><button class="${D.on.namen ? 'te' : 'sec'}" data-vl="namen">🏷️ <span class="t">Namen</span></button><button data-va="back">↩ Ganzer Körper</button></div>`;
    } else {
      const btn = ([k, ic, n]) => `<button class="${D.on[k] ? 'te' : 'sec'}" data-vl="${k}" title="${n}">${ic} <span class="t">${n}</span></button>`;
      h += `<div class="vlH">Systeme</div><div class="vlG">${VDL.filter(r => r[4] === 's').map(btn).join('')}</div>`;
      h += `<div class="vlH">Organe</div><div class="vlG">${VDL.filter(r => r[4] === 'o').map(btn).join('')}</div>`;
      h += `<div class="vlG"><button class="sec" data-va="alle">✔ Alle</button><button class="sec" data-va="keine">✖ Keine</button><button class="${D.on.namen ? 'te' : 'sec'}" data-vl="namen">🏷️ <span class="t">Namen</span></button></div>`;
    }
  }
  box.innerHTML = h; box.classList.toggle('shut', !!shut);
  $('#vlT').onclick = e => { e.stopPropagation(); sClick(); VW.shut = !VW.shut; detailLayers(); };
  box.querySelectorAll('[data-vl]').forEach(b => b.onclick = e => { e.stopPropagation(); sClick(); D.on[b.dataset.vl] = !D.on[b.dataset.vl]; if (D.sel && !D.on[D.sel.ly]) dSelect(null); applyDetail(); detailLayers(); });
  box.querySelectorAll('[data-vp]').forEach(b => b.onclick = e => { e.stopPropagation(); sClick(); const p = D.lay[D.iso].parts[+b.dataset.vp]; p.on = !p.on; if (!p.on && D.sel === p) dSelect(null); applyDetail(); detailLayers(); });
  box.querySelectorAll('[data-va]').forEach(b => b.onclick = e => {
    e.stopPropagation(); sClick(); const a = b.dataset.va;
    if (a === 'alle' || a === 'keine') VDL.forEach(([k]) => D.on[k] = a === 'alle' && (k !== 'muskeln' || a === 'alle'));
    if (a === 'pall') D.lay[D.iso].parts.forEach(p => p.on = true);
    if (a === 'back') { dShowAll(); return; }
    applyDetail(); detailLayers();
  });
}
// Nur eine Ebene (ein Organ) zeigen, auf Wunsch nur ein Teil davon
function dOnly(ly, part) {
  const D = VW.D; D.iso = ly; VDL.forEach(([k]) => D.on[k] = k === ly); D.on.namen = false;
  D.lay[ly].parts.forEach(p => p.on = !part || p === part);
  const L = D.lay[ly], c = part ? part.c : L.c, s = part ? part.size : L.size;
  VW.focus = c.clone(); VW.pan.set(0, 0); VW.dist = clamp(s * 1.9, VW.minD * 1.4, viewFit()); VW.spin = false;
  if (innerHeight < 500 && !VW.shut) VW.shut = true; // kleines Handy: Organ frei sichtbar, Teile-Liste über «Ebenen»
  applyDetail(); detailLayers(); updViewInfo();
}
function dShowAll() {
  const D = VW.D; D.iso = null; VDL.forEach(([k]) => D.on[k] = k !== 'muskeln'); D.all.forEach(p => p.on = true); D.on.namen = false;
  dSelect(null); VW.focus = V(0, 0, 4); VW.pan.set(0, 0); VW.dist = viewFit(); applyDetail(); detailLayers();
}
function dSelect(p, at) {
  const D = VW.D; D.sel = p; VW.sel = p ? 'teil' : null;
  if (p) { // grosse Teile (Muskeln, Adern): Schild und Drehpunkt dort, wo angetippt wurde
    p.at = at && p.size > 25 ? at : p.c; p.lab.position.copy(p.at === p.c ? p.lab.userData.home : p.at);
    VW.spin = false; VW.focus = p.at.clone(); VW.pan.set(0, 0); if (VW.dist > p.size * 3.2 + 10) VW.dist = clamp(p.size * 2.6, VW.minD * 1.4, VW.dist); sScan(); }
  applyDetail(); updViewInfo();
}
function detailInfo(e) {
  const D = VW.D, p = D.sel;
  if (!p) { e.innerHTML = `<span class="mut">${COARSE ? 'Wischen = drehen · Zwei Finger = zoomen und schieben · Teil antippen' : 'Ziehen = drehen · Rechte Maustaste = schieben · Mausrad = zoomen · Teil anklicken'}</span>` + (D.iso ? ` <button id="vAll">↩ Alles zeigen</button>` : ''); }
  else {
    const r = VDI[p.ly], st = r[3], one = D.iso === p.ly && D.lay[p.ly].parts.filter(q => q.on).length === 1;
    e.innerHTML = `<span class="vPath">${r[1]} ${r[2]} ›</span> <b>${esc(p.n)}</b>` +
      (D.iso !== p.ly ? ` <button id="vOnly">🎯 Nur ${esc(r[2])}</button>` : one ? '' : ` <button id="vOne">🎯 Nur dieses Teil</button>`) +
      (D.iso ? ` <button class="sec" id="vAll">↩ Alles zeigen</button>` : '') + (st && st !== 'haut' && KB[st] ? ` <button class="sec" id="vSteck">📒 Steckbrief</button>` : '');
    if ($('#vOnly')) $('#vOnly').onclick = ev => { ev.stopPropagation(); sClick(); dOnly(p.ly); D.sel = p; applyDetail(); updViewInfo(); };
    if ($('#vOne')) $('#vOne').onclick = ev => { ev.stopPropagation(); sClick(); dOnly(p.ly, p); D.sel = p; applyDetail(); updViewInfo(); };
    if ($('#vSteck')) $('#vSteck').onclick = ev => { ev.stopPropagation(); if (!on(st)) { toast('Dieses Organ hat deine Lehrperson noch nicht freigegeben.'); return; } openSteck(st); };
  }
  if ($('#vAll')) $('#vAll').onclick = ev => { ev.stopPropagation(); sClick(); dShowAll(); };
}
function detailPick(r) {
  const D = VW.D, list = D.all.filter(p => p.on && D.on[p.ly]).map(p => p.mesh);
  const hits = r.intersectObjects(list, false);
  const h = hits.find(h => !h.object.material.transparent || h.object.material.opacity >= .5) || hits[0];
  dSelect(h ? h.object.userData.part : null, h ? VW.body.worldToLocal(h.point.clone()) : null);
}

/* =================== Start =================== */
function titleInfo() {
  const c = cls(), n = K.filter(k => hasBit(c.mask, k.i)).length;
  $('#tInfo').innerHTML = `${n} von ${NB} Organen freigegeben${expert() ? ' · mit Expertenfragen' : ''}` + (store.name ? `<br>Spielstand von <b>${esc(store.name)}</b>: ${totalStars()} ⭐` : '');
  $('#bPlay').textContent = store.name ? 'Weiterspielen' : "Los geht's!";
  if (store.name && !$('#tName').value) $('#tName').value = store.name;
}
function startGame() {
  const nm = $('#tName').value.trim().slice(0, 20);
  if (!nm) { $('#tName').focus(); $('#tName').placeholder = 'Bitte zuerst deinen Vornamen eintippen'; $('#tName').style.borderColor = '#ff6b6b'; return; }
  store.name = nm; save(); showScr('title', false); $('#hud').classList.add('on'); inGame = true;
  makeCap(); S.x = LABOR.x - 4; S.z = LABOR.z + 9; S.vx = S.vz = 0; S.rot = Math.PI; const h = W.st.herz.p; yaw = Math.atan2(S.x - h.x, S.z - h.z); updLabels(); hud();
  if (!store.intro) setTimeout(intro, 500);
}
$('#bPlay').onclick = () => { sClick(); startGame(); };
$('#tName').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
$('#bTeach').onclick = () => LehrerCode.pruefen(() => openTeacher('set'));
$('#bCode').onclick = () => { showScr('title', false); openMenu('klasse'); };
$('#bMap').onclick = () => { if (!UI) openMap(); };
$('#bView').onclick = () => { if (!UI) openView(); };
$('#bView3d').onclick = () => openView();
$('#bLog').onclick = () => { if (!UI) openLog(); };
$('#bMenu').onclick = () => { if (!UI) openMenu(); };
$('#panel').addEventListener('click', e => { if (e.target.id === 'panel') closePanel(); });

// Klassen-Code aus dem Link übernehmen
(function () {
  const q = new URLSearchParams(location.search).get('k'); if (!q) return; const r = readCls(q);
  if (r) { store.cls = r; save(); }
  history.replaceState(null, '', location.pathname);
})();
// Zuerst die 3D-Modelle laden, dann die Welt bauen
$('#bPlay').disabled = true; $('#bPlay').textContent = 'Der Körper wird geladen …';
loadModels(f => { $('#bPlay').textContent = 'Der Körper wird geladen … ' + Math.round(f * 100) + ' %'; }).then(m => {
  MOD = m; placeStations();
  initWorld(); bindPointer(); bindView(); updLabels(); titleInfo(); $('#bPlay').disabled = false; $('#bView3d').disabled = false; requestAnimationFrame(loop);
});
window.MENSCH = { VW, viewPick, dOnly: (...a) => dOnly(...a), dShowAll: () => dShowAll(), applyDetail: () => applyDetail(), store: () => store, S, W, K, startQuiz, openSteck, openLab, openMission, openLabor, openThema, openGelenke, openTeacher, openLog, openMap, openMenu, makeCls, readCls, myCode, readKid, SES: () => SES, LAB: () => LAB, answer, passed, jump, startGame };
})();
