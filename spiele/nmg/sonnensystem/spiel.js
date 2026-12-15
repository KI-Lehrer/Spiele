/* Expedition Sonnensystem – NMG-Spiel für die 5. und 6. Klasse
   3D-Sonnensystem (three.js): mit dem Raumschiff zu Sonne, Planeten und Mond fliegen,
   Steckbriefe lesen, Quiz lösen, Missionen und Labor (Tag/Nacht, Mondphasen, Jahreszeiten).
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

/* =================== Inhalte =================== */
const D = window.SONNE_DATEN, K = D.KOERPER, FR = D.F;
const KB = {}; K.forEach((k, i) => { k.i = i; KB[k.id] = k; });
const SO = D.SONDEN || [], SOB = {}; SO.forEach(o => { SOB[o.id] = o; });
FR.forEach((q, i) => { q.i = i; });
const PLANETEN = ['merkur', 'venus', 'erde', 'mars', 'jupiter', 'saturn', 'uranus', 'neptun'];
const DURCHM = { merkur: 4879, venus: 12104, erde: 12756, mars: 6792, jupiter: 142984, saturn: 120536, uranus: 51118, neptun: 49528 }; // Werte wie im Planeten-Reisepass
const GROESSE = PLANETEN.slice().sort((a, b) => DURCHM[b] - DURCHM[a]);
const LABS = [{ id: 'tag', n: 'Tag und Nacht', icon: '🌗' }, { id: 'mond', n: 'Mondphasen', icon: '🌙' }, { id: 'jahr', n: 'Jahreszeiten', icon: '🍂' }];
const MISS = [{ id: 'parade', n: 'Planeten-Parade', icon: '🔢', t: 'Ordne die Planeten von der Sonne aus.' }, { id: 'groesse', n: 'Riesen und Zwerge', icon: '📏', t: 'Ordne die Planeten vom grössten zum kleinsten.' }, { id: 'familie', n: 'Drei Familien', icon: '🧺', t: 'Gesteinsplanet, Gasriese oder Eisriese?' }];
const THEMEN = D.THEMEN; // Forscherposten aus dem Forscherheft
const KL = D.KLEINE || [], KLB = {}; KL.forEach((o, i) => { o.i = 50 + i; KLB[o.id] = o; }); // Monde und Zwergplaneten (nur Infos im All)
const NEU = [{ id: 'monde', n: 'Monde und Zwergplaneten', icon: '🌑', t: 'Welcher Mond gehört zu welchem Planeten?' }, { id: 'bilder', n: 'Bilder-Quiz', icon: '🖼️', t: 'Planeten und Mondphasen erkennen' }];
const EXTRA = LABS.concat(MISS, THEMEN, NEU); // Bits 11 bis 16 (Labor, Missionen), 17 bis 20 (Forscherposten), 21 und 22 (Monde, Bilder-Quiz) im Klassen-Code
const NB = K.length, ALL = (1 << (NB + EXTRA.length)) - 1, NB0 = NB + LABS.length + MISS.length;
const NEWB = ((1 << THEMEN.length) - 1) << NB0; // Forscherposten: in älteren Codes (ohne N) immer offen
const NEWB2 = ((1 << NEU.length) - 1) << (NB0 + THEMEN.length); // Monde und Bilder-Quiz: in älteren Codes (ohne M) immer offen
const XB = {}; EXTRA.forEach(x => { if (!XB[x.id]) XB[x.id] = x; });
const TB = {}; THEMEN.forEach(t => { TB[t.id] = t; });
const ORDER = ['erde', 'mond', 'mars', 'venus', 'merkur', 'sonne', 'jupiter', 'saturn', 'uranus', 'neptun', 'pluto'];
const SHIPS = [{ n: 'Polarlicht', c: '#4fe0d0', at: 0 }, { n: 'Sonne', c: '#ffc93c', at: 2 }, { n: 'Koralle', c: '#ff7a59', at: 4 }, { n: 'Komet', c: '#dfe6ff', at: 7 }, { n: 'Nebel', c: '#c77dff', at: 10 }, { n: 'Gold', c: '#e0a800', at: 14 }]; // Farben werden mit Sternen freigespielt
const QN = 5, PASS = 4;
// Eigendrehung im Spiel (rad/s). Schnell dreht, wer einen kurzen Tag hat; Venus, Uranus und Pluto drehen rückwärts.
const SPIN = { sonne: .05, merkur: .08, venus: -.06, erde: .4, mond: .03, mars: .39, jupiter: .95, saturn: .9, uranus: -.55, neptun: .6, pluto: -.08 };

/* =================== Speicher =================== */
const KEY = 'sonnensystem_v1', TKEY = 'sonnensystem_lehrer_v1';
const DEF = { mask: ALL, fl: 'NM' };
const normCls = c => { if (!c) return null; let mask = c.mask, fl = String(c.fl || '').replace(/0/g, ''); if (!fl.includes('N')) { mask |= NEWB; fl += 'N'; } if (!fl.includes('M')) { mask |= NEWB2; fl += 'M'; } return { mask, fl }; };
const fresh = () => ({ name: '', ship: 0, typ: 0, b: {}, q: {}, m: {}, kl: {}, rec: 0, intro: false, cls: null, ton: true, spar: null, still: false });
let store = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') store = Object.assign(store, s); } catch (e) { }
store.cls = normCls(store.cls);
let teach = { mask: DEF.mask, fl: DEF.fl, codes: {} };
try { const s = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (s && s.codes) teach = Object.assign(teach, s); } catch (e) { }
if (!teach.v) { teach.mask |= NEWB; teach.v = 2; }
if (teach.v < 3) { teach.mask |= NEWB2; teach.v = 3; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
const saveT = () => { try { localStorage.setItem(TKEY, JSON.stringify(teach)); } catch (e) { } };
const cls = () => store.cls || DEF;
const bitOf = id => KB[id] ? KB[id].i : NB + EXTRA.findIndex(x => x.id === id);
const on = id => !!(cls().mask & (1 << bitOf(id)));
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

/* =================== Codes =================== */
function chk(s) { let h = 11; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2003; return (h % 36).toString(36); }
// Klassen-Code: SO-<Freigabe-Maske base36>-<Optionen>-<Prüfzeichen>. Option E = Expertenfragen, N und M = Code kennt Forscherposten bzw. Monde und Bilder-Quiz
function makeCls(mask, fl) { const p = mask.toString(36) + '-' + String(fl || '').replace(/[^E]/g, '') + 'NM'; return ('SO-' + p + '-' + chk(p.toUpperCase())).toUpperCase(); }
function readCls(code) {
  const m = String(code || '').trim().toUpperCase().replace(/\s+/g, '').match(/^SO-([0-9A-Z]+)-([E0NM]+)-([0-9A-Z])$/);
  if (!m) return null; const p = m[1] + '-' + m[2]; if (chk(p) !== m[3].toLowerCase()) return null;
  const mask = parseInt(m[1], 36); if (!mask || mask > ALL) return null;
  return normCls({ mask, fl: m[2].replace(/0/g, '') });
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function weakBodies() {
  const w = {}; for (const [i, v] of Object.entries(store.q)) { const q = FR[+i]; if (q && v[2] > 0) w[q.b] = (w[q.b] || 0) + v[2] - v[0] * .5; }
  return Object.entries(w).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
}
// Punkte-Code des Kindes: SP1.<Daten>.<Prüfzeichen>, Daten = Name~Bestwert je Himmelskörper (- oder 0–5)~Missionen/Labor (Bits)~Kometen-Rekord~schwierige Themen
function myCode() {
  const bs = K.map(k => B(k.id) ? String(clamp(B(k.id).best || 0, 0, 5)) : '-').join('');
  let mb = 0; EXTRA.forEach((x, i) => { if (doneX(x.id)) mb |= 1 << i; });
  const d = [store.name || '?', bs, mb.toString(36), store.rec || 0, weakBodies().join(',')].join('~'), p = b64e(d);
  return 'SP1.' + p + '.' + chk(p);
}
function readKid(code) {
  const m = String(code || '').trim().match(/^SP1\.([A-Za-z0-9_-]+)\.([0-9a-z])$/i); if (!m || chk(m[1]) !== m[2].toLowerCase()) return null;
  try { const [n, bs, mb, rec, weak] = b64d(m[1]).split('~'); if (!n || !bs || bs.length !== NB) return null; return { n, bs, mb: parseInt(mb, 36) || 0, rec: +rec || 0, weak: weak || '', t: Date.now() }; } catch (e) { return null; }
}

/* =================== 3D-Welt =================== */
const W = { t: 0, T: 0, body: {}, prev: {} };
const G = window.SONNE_GRAFIK;
// Grafik-Qualität: «auto» wählt nach Gerät; alte Einstellung «Einfache Grafik» (store.spar) wird übernommen
const gqPref = () => store.gq || (store.spar === true ? 'einfach' : 'auto');
const GQ = G.einstellungen(G.waehle(gqPref(), COARSE));
if (gqPref() === 'auto' && store.gqDown) { if (store.gqDown >= 1) GQ.bloom = false; if (store.gqDown >= 2) GQ.pr = 1; }
const SPAR = GQ.stufe === 'einfach';
const STATION = { x: 0, z: 28.5 };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.userData = { cv: c }; return t; }
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function label(text, o) {
  o = o || {};
  const t = canvasTex(512, 160, (g, w) => { g.font = `700 ${o.fs || 64}px Fredoka, Nunito, sans-serif`; const tw = g.measureText(text).width; const pw = Math.min(w - 8, tw + 60); g.fillStyle = o.bg || 'rgba(15,21,52,.82)'; rr(g, (w - pw) / 2, 24, pw, 112, 50); g.fill(); g.lineWidth = 6; g.strokeStyle = o.line || '#ffc93c'; g.stroke(); g.fillStyle = o.color || '#f6f7ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 84); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); const sc = o.scale || 1; s.scale.set(3.6 * sc, 1.125 * sc, 1); s.layers.set(1); return s; // Ebene 1: Schilder leuchten nicht mit
}
const MAT = {}; let MATKIT = 'welt';
const mat = (c, o) => { // gemeinsame Materialien; ab Stufe «mittel» glänzendes Metall mit Umgebungslicht
  const k = MATKIT + c + JSON.stringify(o || {}); if (MAT[k]) return MAT[k];
  const p = Object.assign({ color: c }, o || {});
  if (GQ.std) { if (p.roughness == null) p.roughness = .4; if (p.metalness == null) p.metalness = .3; if (MATKIT === 'welt' && W.env) p.envMap = W.env; return (MAT[k] = new THREE.MeshStandardMaterial(p)); }
  delete p.roughness; delete p.metalness; return (MAT[k] = new THREE.MeshLambertMaterial(p));
};
function mesh(geo, color, x, y, z) { const m = new THREE.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color) : color); m.position.set(x || 0, y || 0, z || 0); return m; }
const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

/* Oberflächen der Himmelskörper werden gezeichnet (keine Bilddateien nötig) */
let SEED = 7; const sr = () => { SEED = (SEED * 16807) % 2147483647; return SEED / 2147483647; };
function surface(k) {
  SEED = 11 + k.i * 97;
  return canvasTex(512, 256, (g, w, h) => {
    const [c1, c2, c3] = k.farbe;
    const blob = (x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; };
    if (k.id === 'sonne') {
      g.fillStyle = c2; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) blob(sr() * w, sr() * h, 1 + sr() * 3, sr() < .5 ? c1 : c3, .22);
      return;
    }
    if (['jupiter', 'saturn', 'uranus', 'neptun', 'venus'].includes(k.id)) {
      const bands = k.id === 'uranus' ? 3 : k.id === 'neptun' ? 6 : k.id === 'venus' ? 9 : 16;
      for (let y = 0; y < h; y++) {
        const v = Math.sin(y / h * Math.PI * bands + Math.sin(y * .07) * .8) * .5 + .5;
        const cc = v > .66 ? c1 : v > .33 ? c2 : c3; g.fillStyle = cc; g.globalAlpha = k.id === 'uranus' ? .35 : 1; g.fillRect(0, y, w, 1);
      }
      g.globalAlpha = 1; if (k.id === 'uranus') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = c2; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < 260; i++) { const y = sr() * h; g.globalAlpha = .18; g.fillStyle = sr() < .5 ? c1 : c3; g.fillRect(sr() * w, y, 20 + sr() * 80, 2 + sr() * 3); }
      g.globalAlpha = 1;
      if (k.id === 'jupiter') { blob(w * .66, h * .64, 26, '#c0503a', .95); blob(w * .66, h * .64, 15, '#e07a5a', .8); }
      if (k.id === 'neptun') blob(w * .3, h * .62, 18, '#14286e', .8);
      if (k.id === 'venus') for (let i = 0; i < 40; i++) blob(sr() * w, sr() * h, 10 + sr() * 30, c1, .12);
      return;
    }
    if (k.id === 'erde') {
      g.fillStyle = '#2468c8'; g.fillRect(0, 0, w, h);
      const land = [[.18, .32, 40], [.25, .62, 34], [.5, .3, 46], [.54, .58, 38], [.75, .35, 52], [.85, .68, 26]];
      for (const [x, y, r] of land) for (let i = 0; i < 26; i++) blob(x * w + (sr() - .5) * r * 1.6, y * h + (sr() - .5) * r, r * (.25 + sr() * .35), sr() < .7 ? '#3f9a45' : '#a98d52', 1);
      g.fillStyle = '#f4fbff'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 16, w, 16);
      for (let i = 0; i < 70; i++) { g.globalAlpha = .45; g.fillStyle = '#ffffff'; g.fillRect(sr() * w, sr() * h, 30 + sr() * 70, 3 + sr() * 5); }
      g.globalAlpha = 1; return;
    }
    // Gesteinskörper
    g.fillStyle = c2; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) blob(sr() * w, sr() * h, 10 + sr() * 40, sr() < .5 ? c1 : c3, .18);
    const craters = k.id === 'mars' ? 40 : 140;
    for (let i = 0; i < craters; i++) { const x = sr() * w, y = sr() * h, r = 2 + sr() * (k.id === 'mars' ? 6 : 9); blob(x, y, r, c3, .35); blob(x - r * .2, y - r * .2, r * .7, c1, .2); }
    if (k.id === 'mars') { g.fillStyle = '#fff6ee'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 10, w, 10); }
    if (k.id === 'pluto') { blob(w * .5, h * .55, 40, '#fffaf2', .9); blob(w * .46, h * .45, 30, '#fffaf2', .9); blob(w * .54, h * .45, 30, '#fffaf2', .9); }
    if (k.id === 'mond') for (let i = 0; i < 8; i++) blob(sr() * w, h * (.3 + sr() * .4), 20 + sr() * 26, '#8a8a84', .4);
  });
}
function ringTex(inner, c1, c2, faint) {
  return canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    for (let r = c * inner; r < c; r += 1.5) { const v = Math.sin(r * .35) * .5 + .5 + (Math.random() - .5) * .3; g.strokeStyle = v > .5 ? c1 : c2; g.globalAlpha = faint ? .25 : clamp(.35 + v * .55, 0, 1); g.lineWidth = 1.8; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    if (!faint) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.lineWidth = 6; g.beginPath(); g.arc(c, c, c * (inner + (1 - inner) * .62), 0, TAU); g.stroke(); }
  });
}

function initWorld() {
  const ren = new THREE.WebGLRenderer({ antialias: GQ.aa, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, GQ.pr)); ren.setSize(innerWidth, innerHeight);
  if ('outputEncoding' in ren) ren.outputEncoding = THREE.sRGBEncoding;
  $('#game').appendChild(ren.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#03050f');
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 3000); cam.layers.enable(1);
  Object.assign(W, { scene, cam, ren });
  if (GQ.std) W.env = G.umgebung(ren);
  scene.add(GQ.std ? new THREE.AmbientLight('#9298bd', .36) : new THREE.AmbientLight('#7d8bc4', .38));
  scene.add(new THREE.PointLight('#fff4e0', GQ.std ? 1.7 : 1.55, 0));
  // Himmel mit Milchstrasse (eine grosse Kugel, folgt der Kamera)
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false }));
  W.sky.renderOrder = -1; W.sky.visible = false; scene.add(W.sky);
  // Sterne im Hintergrund
  if (GQ.std) { W.stars = G.sterne(GQ.sterne, ren.getPixelRatio()); scene.add(W.stars); }
  const sp = [], sc = [], n = GQ.std ? 0 : GQ.sterne;
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, R = 900 + Math.random() * 400, q = Math.sqrt(1 - u * u); sp.push(Math.cos(a) * q * R, u * R * .7, Math.sin(a) * q * R); const c = new THREE.Color(pick(['#ffffff', '#ffffff', '#cfe0ff', '#fff1c8', '#ffd6d0'])); sc.push(c.r, c.g, c.b); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  if (n) scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true })));
  // Himmelskörper
  const seg = GQ.seg;
  const ATMO = { venus: ['#ffd28a', .7], erde: ['#5aa8ff', .95], mars: ['#ff9a6a', .45], jupiter: ['#ffd9a8', .35], saturn: ['#ffe6b0', .35], uranus: ['#8ff0ff', .6], neptun: ['#5a8aff', .75] };
  for (const k of K) {
    const g = new THREE.Group(); scene.add(g);
    const o = { k, g, a0: k.id === 'erde' ? Math.PI / 2 : k.i * 2.3 + .4 };
    if (k.id === 'sonne') {
      if (GQ.std) { W.sunMat = G.sonnenMaterial(GQ.stufe === 'hoch' ? 5 : 3); o.m = new THREE.Mesh(new THREE.SphereGeometry(k.s, seg, seg), W.sunMat); }
      else o.m = new THREE.Mesh(new THREE.SphereGeometry(k.s, seg, seg), new THREE.MeshBasicMaterial({ map: surface(k) }));
      g.add(o.m);
      for (const [s, c, op] of [[k.s * 3.2, '#ffb84a', GQ.std ? .45 : .55], [k.s * 6, '#ff8a2a', .22]]) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(s, s, 1); g.add(gl); }
      if (GQ.std) { W.korona = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.korona(), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); W.korona.scale.set(k.s * 5.2, k.s * 5.2, 1); g.add(W.korona); }
    } else {
      if (GQ.std) { // zuerst die einfache Oberfläche, die feine wird danach Schritt für Schritt gezeichnet (feinTexturen)
        o.tex = surface(k);
        o.m = new THREE.Mesh(new THREE.SphereGeometry(k.s, seg, Math.round(seg * .75)), new THREE.MeshStandardMaterial({ map: o.tex, roughness: 1, metalness: 0 })); g.add(o.m);
        if (ATMO[k.id]) { const [ac, ak] = ATMO[k.id]; g.add(new THREE.Mesh(new THREE.SphereGeometry(k.s * 1.12, seg, Math.round(seg * .75)), G.atmosphaere(ac, ak, true))); g.add(new THREE.Mesh(new THREE.SphereGeometry(k.s * 1.02, seg, Math.round(seg * .75)), G.atmosphaere(ac, ak * .45, false))); }
      } else {
        o.tex = surface(k);
        o.m = new THREE.Mesh(new THREE.SphereGeometry(k.s, seg, Math.round(seg * .75)), new THREE.MeshLambertMaterial({ map: o.tex })); g.add(o.m);
      }
      if (k.id === 'saturn' || k.id === 'uranus') {
        const sat = k.id === 'saturn', inner = sat ? .56 : .72;
        const ring = o.ring = new THREE.Mesh(new THREE.RingGeometry(k.s * (sat ? 1.25 : 1.5), k.s * (sat ? 2.25 : 2.05), 96), new THREE.MeshBasicMaterial({ map: ringTex(inner, sat ? '#f3e2b0' : '#9fb7c4', sat ? '#b89a62' : '#6c8190', !sat), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; const tilt = new THREE.Group(); tilt.add(ring); g.add(tilt);
        tilt.rotation.z = sat ? .45 : 1.7; if (!sat) o.m.rotation.z = 1.7; else o.m.rotation.z = .45;
      }
      // Bahnlinie
      if (k.r && !k.um) {
        const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * k.r, 0, Math.sin(a) * k.r)); }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: k.id === 'pluto' ? '#5a4a6a' : '#34447e', transparent: true, opacity: .55 })));
      }
    }
    const ls = Math.max(.9, Math.min(2.2, k.s * .7 + .5));
    o.lab = label(k.icon + ' ' + k.n, { scale: ls, fs: 60 }); o.lab.position.y = k.s + 1.1 * ls; g.add(o.lab);
    o.m.rotation.order = 'ZYX'; if (k.id === 'erde') o.m.rotation.z = .41; // Drehung um die eigene, geneigte Achse
    o.m.layers.enable(2); W.body[k.id] = o; // Ebene 2: verdeckt Schilder (siehe renderFrame)
  }
  // Asteroidengürtel
  const ap = []; for (let i = 0; i < (GQ.std ? 0 : GQ.belt); i++) { const a = Math.random() * TAU, r = 30.5 + Math.random() * 5; ap.push(Math.cos(a) * r, (Math.random() - .5) * .9, Math.sin(a) * r); }
  if (GQ.std) { W.belt = G.asteroiden(GQ.belt, 30.5, 5); scene.add(W.belt); }
  else { const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3));
    W.belt = new THREE.Points(ag, new THREE.PointsMaterial({ color: '#9a8f84', size: .32, map: glowTex, transparent: true, depthWrite: false, alphaTest: .05 })); scene.add(W.belt); }
  const bl = label('Asteroidengürtel', { scale: 1.2, fs: 54, line: '#9a8f84' }); bl.position.set(-33, 2.5, 0); scene.add(bl);
  // Raumstation
  const st = new THREE.Group(); st.position.set(STATION.x, 0, STATION.z); scene.add(st); W.station = st;
  W.stRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, .26, 10, 40), mat('#dfe6ff')); W.stRing.rotation.x = Math.PI / 2; st.add(W.stRing);
  for (let i = 0; i < 4; i++) { const sp2 = mesh(new THREE.CylinderGeometry(.07, .07, 1.7, 6), '#aab4d6'); sp2.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.rotation.y = i * Math.PI / 2; sp2.position.x = .85; h.add(sp2); st.add(h); }
  st.add(mesh(new THREE.CylinderGeometry(.55, .55, 2.4, 16), '#f6f7ff'));
  for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(2.6, .05, 1.1), mat('#2a4fd6', { emissive: '#0a1a5a', roughness: .25, metalness: .6 }), s * 3.4, 0, 0); st.add(p); st.add(mesh(new THREE.CylinderGeometry(.05, .05, 1.8), '#aab4d6', s * 1.6, 0, 0).rotZ(Math.PI / 2)); }
  W.stLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#4fe0d0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); W.stLight.scale.set(2, 2, 1); W.stLight.position.y = 1.5; st.add(W.stLight);
  const sl = label('🛰️ Station Polaris', { scale: .85, fs: 50, line: '#4fe0d0' }); sl.position.y = 2.8; st.add(sl);
  // Zielmarke und Richtungspfeil
  W.beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe680', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(W.beacon);
  W.arrow = new THREE.Group(); const ar = new THREE.Mesh(new THREE.ConeGeometry(.28, .9, 12), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .85 })); ar.rotation.x = Math.PI / 2; W.arrow.add(ar); scene.add(W.arrow);
  st.traverse(m => { if (m.isMesh) m.layers.enable(2); });
  if (GQ.bloom) W.post = G.bloom(ren, scene, cam);
  W.depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  buildSonden(scene); buildKleine(scene);
  placeBodies(0); placeSonden(0); placeKleine(0);
  if (GQ.std) feinTexturen();
}
/* Feine Oberflächen nach dem Start zeichnen: ein Körper pro Schritt, damit das Spiel sofort bereit ist und nicht hängt */
function feinTexturen() {
  const q = ['himmel'].concat(ORDER.filter(id => id !== 'sonne'));
  const step = () => {
    const id = q.shift(); if (!id) return;
    try {
      if (id === 'himmel') { W.sky.material.map = G.himmel(GQ.sky); W.sky.material.needsUpdate = true; W.sky.visible = true; }
      else {
        const k = KB[id], o = W.body[id], ob = G.oberflaeche(k, GQ.tex), m = o.m.material, seg = GQ.seg;
        if (m.map) m.map.dispose(); m.map = ob.map; o.tex = ob.map;
        if (ob.bump && GQ.stufe === 'hoch') { m.bumpMap = ob.bump; m.bumpScale = .5; }
        if (ob.rough) m.roughnessMap = ob.rough;
        m.needsUpdate = true;
        if (ob.wolken) { o.wolken = new THREE.Mesh(new THREE.SphereGeometry(k.s * 1.012, seg, Math.round(seg * .75)), new THREE.MeshStandardMaterial({ map: ob.wolken, transparent: true, roughness: 1, metalness: 0, depthWrite: false })); o.m.add(o.wolken); }
        if (o.ring) { const rm = o.ring.material; rm.map.dispose(); rm.map = G.ringBild(k, GQ.tex); rm.needsUpdate = true; }
      }
    } catch (e) { }
    setTimeout(step, 40);
  };
  setTimeout(step, 60);
}
/* Zeichnen: mit Leuchten (Bloom) werden die Namensschilder danach scharf darübergelegt */
function renderFrame() {
  const { ren, scene, cam } = W;
  if (!W.post) { ren.render(scene, cam); return; }
  cam.layers.set(0); W.post.comp.render();
  const bg = scene.background; scene.background = null; ren.autoClear = false; ren.clearDepth();
  cam.layers.set(2); scene.overrideMaterial = W.depthMat; ren.render(scene, cam); scene.overrideMaterial = null; // nur Tiefe der Planeten
  cam.layers.set(1); ren.render(scene, cam);
  ren.autoClear = true; scene.background = bg; cam.layers.set(0); cam.layers.enable(1);
}
function setGfxSize() {
  W.ren.setSize(innerWidth, innerHeight);
  if (W.post) { W.post.comp.setPixelRatio(W.ren.getPixelRatio()); W.post.comp.setSize(innerWidth, innerHeight); }
}
/* Ruckelt es bei «automatisch», zuerst das Leuchten aus, dann weniger Bildpunkte (wird gespeichert) */
const gfxWatch = G.waechter(fps => {
  if (gqPref() !== 'auto') return false;
  if (W.post) { W.post = null; store.gqDown = Math.max(store.gqDown || 0, 1); save(); return true; }
  if (W.ren.getPixelRatio() > 1) { W.ren.setPixelRatio(1); setGfxSize(); store.gqDown = 2; save(); return true; }
  return false;
});
THREE.Object3D.prototype.rotZ = function (a) { this.rotation.z = a; return this; };
function bodyPos(id, T) {
  const k = KB[id], o = W.body[id];
  if (!k.r) return { x: 0, z: 0 };
  const a = o.a0 + (k.p ? T * TAU / k.p : 0);
  if (k.um) { const c = bodyPos(k.um, T); return { x: c.x + Math.cos(a) * k.r, z: c.z + Math.sin(a) * k.r }; }
  return { x: Math.cos(a) * k.r, z: Math.sin(a) * k.r };
}
/* =================== Monde und Zwergplaneten im All (nur Infos) =================== */
function buildKleine(scene) {
  for (const o of KL) {
    const g = new THREE.Group(); scene.add(g); o.g = g; o.a0 = o.wo.a != null ? o.wo.a : (o.i * 2.1) % TAU;
    o.tex = surface(o);
    o.m = new THREE.Mesh(new THREE.SphereGeometry(o.s, 20, 14), GQ.std ? new THREE.MeshStandardMaterial({ map: o.tex, roughness: 1, metalness: 0 }) : new THREE.MeshLambertMaterial({ map: o.tex }));
    if (o.ei) o.m.scale.set(1.7, .8, 1);
    o.m.layers.enable(2); g.add(o.m);
    o.lab = label(o.icon + ' ' + o.n, { scale: .55, fs: 54, line: '#c9b8ff' }); o.lab.position.y = o.s + .75; g.add(o.lab);
  }
}
function kleinPos(o, T) {
  const w = o.wo, a = o.a0 + (w.p ? T * TAU / w.p : 0);
  if (o.um) { const c = W.body[o.um].p || bodyPos(o.um, T); return { x: c.x + Math.cos(a) * w.r, z: c.z + Math.sin(a) * w.r }; }
  return { x: Math.cos(a) * w.r, z: Math.sin(a) * w.r };
}
function placeKleine(dt) {
  for (const o of KL) { if (!o.g) continue; const p = o.p = kleinPos(o, W.T); o.g.position.set(p.x, 0, p.z); o.m.rotation.y += dt * .2; o.lab.visible = Math.hypot(S.x - p.x, S.z - p.z) < 16; }
}
function openKlein(id) {
  const o = KLB[id]; sClick(); UI = 'task'; showScr('task', true);
  if (!store.kl) store.kl = {}; if (!store.kl[id]) { store.kl[id] = 1; save(); }
  $('#tHead').textContent = `${o.icon} ${o.n} · ${o.art}`;
  $('#tBody').innerHTML = `<p class="mut sm" style="margin:0 0 6px">🌑 Dieses Wissen hilft dir bei der Mission «Monde und Zwergplaneten» in der Raumstation.</p><div class="steck"><canvas width="300" height="300" id="sPic"></canvas><table class="sb">${o.steck.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>${o.fakten.map(f => `<div class="fakt">${f}</div>`).join('')}<div class="btns"><button id="soBack">Weiterfliegen</button></div>`;
  planetPic($('#sPic'), o);
  $('#soBack').onclick = () => { sClick(); closeTask(); };
  $('#task .card').scrollTop = 0;
}
/* =================== Raumfahrt (nur Infos) =================== */
function sondeMesh(typ) {
  const g = new THREE.Group(), hull = mat('#e6e9f4'), gold = mat('#e0a800', { metalness: .6, roughness: .35 }), panel = mat('#1d3a8a', { emissive: '#0a1640' }), dark = mat('#5a6280');
  const add = (geo, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 12);
  if (typ === 'iss') {
    add(box(1.6, .05, .05), dark);
    for (const x of [-.65, -.4, .4, .65]) add(box(.18, .02, .5), panel, x, 0, .3), add(box(.18, .02, .5), panel, x, 0, -.3);
    add(cyl(.07, .07, .55), hull, 0, 0, 0, Math.PI / 2); add(cyl(.06, .06, .35), hull, .12, 0, .1, 0, 0, Math.PI / 2); add(box(.12, .1, .12), hull, 0, 0, -.3);
  } else if (typ === 'webb') {
    const sh = new THREE.Shape(); sh.moveTo(0, .55); sh.lineTo(.4, 0); sh.lineTo(0, -.55); sh.lineTo(-.4, 0); sh.lineTo(0, .55);
    for (let i = 0; i < 3; i++) add(new THREE.ShapeGeometry(sh), mat(['#c9a6e0', '#b48ad0', '#a070c0'][i], { side: THREE.DoubleSide }), 0, -.15 + i * .04, 0, -Math.PI / 2);
    for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i ? .13 : 0; add(cyl(.07, .07, .02, 6), gold, Math.cos(a) * r, .35 + Math.sin(a) * r, .05, Math.PI / 2); }
    add(box(.04, .35, .04), dark, 0, .1, .05);
  } else if (typ === 'parker') {
    add(cyl(.32, .32, .05, 20), mat('#f4f1e2'), 0, 0, .25, Math.PI / 2); add(box(.2, .2, .35), dark, 0, 0, 0); add(box(.5, .02, .12), panel, 0, 0, -.05);
  } else if (typ === 'panels') {
    add(box(.22, .22, .3), gold); add(cyl(.14, .14, .03, 16), hull, 0, .13, 0);
    for (const sx of [1, -1]) add(box(.8, .02, .2), panel, sx * .52, 0, 0);
  } else if (typ === 'starlink') {
    add(box(.16, .03, .1), hull); add(box(.3, .01, .1), panel, .22, 0, 0);
  } else { // Sonde mit Parabolantenne (Voyager-Art)
    add(new THREE.SphereGeometry(.28, 16, 8, 0, TAU, 0, .9), hull, 0, 0, 0, Math.PI); add(box(.2, .12, .2), gold, 0, -.15, 0);
    add(box(.02, .02, .9), dark, .1, -.15, -.4, 0, .6); add(cyl(.05, .05, .2), dark, -.2, -.2, .05);
  }
  g.traverse(m => { if (m.isMesh) m.layers.enable(2); });
  return g;
}
function buildSonden(scene) {
  for (const o of SO) {
    const g = new THREE.Group(); scene.add(g); o.g = g; o.a0 = (o.wo.a != null ? o.wo.a : (o.id.length * 1.7) % TAU);
    if (o.modell === 'starlink') { for (let i = 0; i < 9; i++) { const s = sondeMesh('starlink'), a = i / 9 * TAU * .55; s.position.set(Math.cos(a) * o.wo.r, Math.sin(i * 1.3) * .15, Math.sin(a) * o.wo.r); s.rotation.y = -a; g.add(s); } }
    else { o.m = sondeMesh(o.modell); o.m.scale.setScalar(o.modell === 'iss' ? 1.1 : 1.5); g.add(o.m); }
    o.lab = label(o.icon + ' ' + o.n, { scale: .62, fs: o.n.length > 12 ? 38 : 54, line: '#4fe0d0' }); o.lab.position.y = 1.1; if (o.modell !== 'starlink') g.add(o.lab); else { o.lab.position.set(o.wo.r, 1, 0); g.add(o.lab); }
  }
}
function sondePos(o, T) {
  const w = o.wo;
  if (w.l2) { const c = W.body[w.l2].p || bodyPos(w.l2, T), d = Math.hypot(c.x, c.z) || 1; return { x: c.x + c.x / d * w.r, z: c.z + c.z / d * w.r }; }
  if (w.um) { const c = w.um === 'sonne' ? { x: 0, z: 0 } : (W.body[w.um].p || bodyPos(w.um, T)); if (o.modell === 'starlink') return c; const a = o.a0 + T * TAU / w.p; return { x: c.x + Math.cos(a) * w.r, z: c.z + Math.sin(a) * w.r }; }
  return { x: Math.cos(o.a0) * w.r, z: Math.sin(o.a0) * w.r };
}
function placeSonden(dt) {
  for (const o of SO) {
    if (!o.g) continue; const p = o.p = sondePos(o, W.T); o.g.position.set(p.x, o.wo.y || 0, p.z);
    if (o.modell === 'starlink') { o.g.rotation.y += dt * TAU / o.wo.p; const a = -o.g.rotation.y; o.p = { x: p.x + Math.cos(a) * o.wo.r, z: p.z + Math.sin(a) * o.wo.r }; }
    else o.m.rotation.y += dt * .25;
  }
}
function openSonde(id) {
  const o = SOB[id]; sClick(); UI = 'task'; showScr('task', true);
  $('#tHead').textContent = `${o.icon} ${o.n} · Raumfahrt`;
  $('#tBody').innerHTML = `<p class="mut sm" style="margin:0 0 6px">🛰️ Raumfahrt-Info: Hier gibt es kein Quiz, nur Wissen zum Staunen.</p><div class="steck"><table class="sb">${o.steck.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>${o.fakten.map(f => `<div class="fakt">${f}</div>`).join('')}<div class="btns"><button id="soBack">Weiterfliegen</button></div>`;
  $('#soBack').onclick = () => { sClick(); closeTask(); };
  $('#task .card').scrollTop = 0;
}
function placeBodies(dt) {
  for (const k of K) { const o = W.body[k.id], p = bodyPos(k.id, W.T); const pr = W.prev[k.id]; o.v = pr && dt > 0 ? { x: (p.x - pr.x) / dt, z: (p.z - pr.z) / dt } : { x: 0, z: 0 }; W.prev[k.id] = p; o.p = p; o.g.position.set(p.x, 0, p.z); o.m.rotation.y += dt * (SPIN[k.id] || 0); }
}
function updBodies() {
  for (const k of K) { const o = W.body[k.id], a = on(k.id); o.lab.material.opacity = a ? 1 : .35; updLabel(o, (passed(k.id) ? '⭐ ' : k.icon + ' ') + k.n + (a ? '' : ' 🔒')); }
}
function updLabel(o, text) {
  if (o.lab.userData.text === text) return; o.lab.userData.text = text;
  const t = o.lab.material.map, g = t.userData.cv.getContext('2d'), w = 512; g.clearRect(0, 0, w, 160);
  g.font = '700 60px Fredoka, Nunito, sans-serif'; const tw = g.measureText(text).width, pw = Math.min(w - 8, tw + 60);
  g.fillStyle = 'rgba(15,21,52,.82)'; rr(g, (w - pw) / 2, 24, pw, 112, 50); g.fill(); g.lineWidth = 6; g.strokeStyle = passed(o.k.id) ? '#7be08f' : '#ffc93c'; g.stroke();
  g.fillStyle = '#f6f7ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 84); t.needsUpdate = true;
}

/* Raumschiff */
// Raumschiff-Modelle (eigene Entwürfe). Vorne = +z. Jedes Modell setzt Rumpf, Akzentfarbe, Fenster und Düse.
const TYPEN = [
  { id: 'pfeil', n: 'Pfeil', icon: '🚀', t: 'schnelle Rakete' },
  { id: 'teller', n: 'Teller-Kreuzer', icon: '🛸', t: 'Untertasse mit zwei Antrieben' },
  { id: 'kugel', n: 'Kugel-Expedition', icon: '🔭', t: 'Forschungsschiff mit langem Gerüst' },
  { id: 'segler', n: 'Solarsegler', icon: '🛰️', t: 'mit grossen Solarflügeln' },
  { id: 'frachter', n: 'Frachter', icon: '📦', t: 'rundes Transportschiff' },
  { id: 'kreuz', n: 'Kreuzflügler', icon: '✖️', t: 'vier Flügel in X-Form' },
  { id: 'keil', n: 'Keil-Kreuzer', icon: '🔺', t: 'riesiges Dreieck-Schiff mit Brücke' }
];
function makeShipMesh(c, typ) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hull = mat('#f2f4ff', { roughness: .35, metalness: .25 }), grey = mat('#9aa3c0', { roughness: .3, metalness: .7 }), dark = mat('#5a6280', { roughness: .55, metalness: .5 }), acc = mat(c, { roughness: .3, metalness: .35 }), glass = mat('#4fe0d0', { emissive: '#0d5a55', roughness: .08, metalness: .2 });
  const add = (geo, m, x, y, z, rx, ry, rz, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); body.add(o); return o; };
  const cyl = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n || 14), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), sph = (r) => new THREE.SphereGeometry(r, 16, 12);
  const H = Math.PI / 2; let flz = -1.3, fly = 0;
  if (typ === 'teller') {
    add(cyl(1.25, 1.1, .22, 28), hull, 0, 0, .1);
    add(new THREE.TorusGeometry(1.2, .07, 8, 32), acc, 0, 0, .1, H);
    add(sph(.42), glass, 0, .22, .1, 0, 0, 0, 1, .7, 1);
    add(cyl(.5, .3, .25, 20), dark, 0, -.2, .1);
    for (const a of [0, 2.1, 4.2]) add(sph(.09), mat('#ffc93c', { emissive: '#8a6a12' }), Math.sin(a) * .85, -.05, .1 + Math.cos(a) * .85);
    for (const sx of [1, -1]) { add(box(.08, .5, .3), hull, sx * .45, .3, -.9, 0, 0, -sx * .5); add(cyl(.13, .13, 1.4, 12), hull, sx * .6, .5, -1.3, H); add(sph(.13), mat('#ff5a4a', { emissive: '#7a1a10' }), sx * .6, .5, -.6); add(cyl(.14, .14, .15, 12), mat('#7fd4ff', { emissive: '#2a6a9a' }), sx * .6, .5, -1.95, H); }
    add(cyl(.22, .28, .5), dark, 0, 0, -1.15, H); flz = -1.5;
  } else if (typ === 'kugel') {
    add(sph(.62), hull, 0, 0, 1.1);
    add(sph(.24), glass, 0, .1, 1.62, 0, 0, 0, 1, .8, .6);
    add(new THREE.TorusGeometry(.62, .06, 8, 28), acc, 0, 0, 1.1);
    add(box(.22, .22, 2.2), grey, 0, 0, -.4);
    for (const z of [.2, -.4, -1]) add(box(.5, .14, .22), dark, 0, 0, z);
    for (const sx of [1, -1]) { add(box(.9, .06, .18), grey, sx * .5, 0, -.9); add(cyl(.12, .12, .6), acc, sx * .95, 0, -.9, H); }
    add(cyl(.2, .26, .35), dark, 0, 0, -1.6, H); flz = -1.9;
  } else if (typ === 'segler') {
    add(sph(.45), hull, 0, 0, .2, 0, 0, 0, 1, 1, 1.3);
    add(sph(.24), glass, 0, .16, .65, 0, 0, 0, 1, .8, .8);
    for (const sx of [1, -1]) {
      add(box(.5, .08, .08), grey, sx * .6, 0, .2);
      add(box(1.4, .05, 1), mat('#1d3a8a', { emissive: '#0a1640' }), sx * 1.55, 0, .2);
      add(box(1.44, .07, .06), acc, sx * 1.55, 0, .7); add(box(1.44, .07, .06), acc, sx * 1.55, 0, -.3);
      for (const x of [.95, 1.3, 1.65, 2]) add(box(.03, .07, 1), grey, sx * x, 0, .2);
    }
    add(cyl(.18, .25, .3), dark, 0, 0, -.45, H); flz = -.75;
  } else if (typ === 'frachter') {
    add(cyl(1.1, 1.15, .32, 26), hull, 0, 0, 0);
    add(cyl(.95, .95, .06, 26), acc, 0, .18, 0);
    for (const [x, z] of [[-.45, -.25], [.45, -.25], [0, -.6], [-.4, .3], [.4, .3]]) add(box(.36, .26, .36), [grey, dark, acc][Math.abs(Math.round(x * 10 + z * 10)) % 3], x, .32, z);
    add(cyl(.28, .32, .5, 16), hull, 0, .05, 1.2, H);
    add(sph(.22), glass, 0, .15, 1.45, 0, 0, 0, 1, .7, .8);
    add(box(1.4, .14, .14), mat('#ffb347', { emissive: '#7a3a00' }), 0, 0, -1.1); flz = -1.35;
  } else if (typ === 'kreuz') {
    add(cyl(.22, .32, 2.2), hull, 0, 0, .1, H);
    add(new THREE.ConeGeometry(.22, .7, 14), acc, 0, 0, 1.55, H);
    add(sph(.2), glass, 0, .22, .5, 0, 0, 0, 1, .8, 1.6);
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const w = new THREE.Group(); w.position.set(0, 0, -.5); w.rotation.z = Math.atan2(sy * .35, sx); body.add(w);
      const wing = new THREE.Mesh(box(1.4, .05, .7), hull); wing.position.x = sx * .75; w.add(wing);
      const st = new THREE.Mesh(box(1.1, .06, .12), acc); st.position.set(sx * .75, .02, .15); w.add(st);
      const pod = new THREE.Mesh(cyl(.1, .1, .9, 10), grey); pod.rotation.x = H; pod.position.set(sx * 1.45, 0, .1); w.add(pod);
      const e = new THREE.Mesh(cyl(.13, .13, .4, 10), dark); e.rotation.x = H; e.position.set(sx * .3, 0, -.25); w.add(e);
    }
    flz = -1.2;
  } else if (typ === 'keil') {
    const sh = new THREE.Shape(); sh.moveTo(0, 1.7); sh.lineTo(1.05, -1); sh.lineTo(-1.05, -1); sh.lineTo(0, 1.7);
    add(new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }), hull, 0, -.15, 0, H, 0, 0);
    const sh2 = new THREE.Shape(); sh2.moveTo(0, 1.1); sh2.lineTo(.55, -.95); sh2.lineTo(-.55, -.95); sh2.lineTo(0, 1.1);
    add(new THREE.ExtrudeGeometry(sh2, { depth: .2, bevelEnabled: false }), grey, 0, .15, 0, H, 0, 0);
    add(box(1.9, .06, .1), acc, 0, .17, -.9); add(box(.06, .08, 1.6), acc, 0, .37, .1);
    add(box(.5, .3, .35), hull, 0, .45, -.6); add(box(.8, .12, .22), grey, 0, .66, -.62); add(sph(.13), glass, 0, .8, -.6);
    for (const [x, z] of [[-.3, -.2], [.3, -.2], [-.15, .4], [.15, .4], [-.45, -.6], [.45, -.6]]) add(box(.18, .06, .25), dark, x, .19, z);
    for (const x of [-.6, 0, .6]) add(cyl(.15, .2, .3), dark, x, 0, -1.1, H);
    flz = -1.4;
  } else { // Pfeil
    add(cyl(.42, .5, 1.6, 16), hull, 0, 0, 0, H);
    add(new THREE.ConeGeometry(.42, 1, 16), acc, 0, 0, 1.3, H);
    add(sph(.26), glass, 0, .3, .45, 0, 0, 0, 1, .7, 1.3);
    for (const [x, y, rz] of [[.55, 0, 0], [-.55, 0, 0], [0, .5, H]]) add(box(.6, .06, .7), acc, x, y, -.55, 0, 0, rz);
    add(cyl(.3, .38, .3, 12), dark, 0, 0, -.92, H);
  }
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: ['kreuz', 'keil', 'teller', 'segler'].includes(typ) ? '#7fd4ff' : '#ffb347', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.set(0, fly, flz); body.add(fl);
  return { g, body, fl };
}
let ship = null; const S = { x: 0, z: 25, vx: 0, vz: 0, rot: Math.PI, bank: 0 };
function makeShip() { if (ship) W.scene.remove(ship.g); const L = SHIPS[store.ship] || SHIPS[0], T = TYPEN[store.typ] || TYPEN[0]; ship = makeShipMesh(L.c, T.id); ship.g.traverse(m => { if (m.isMesh) m.layers.enable(2); }); W.scene.add(ship.g); }

/* =================== Steuerung =================== */
const keys = {}; let joy = { x: 0, y: 0, id: null }, camDrag = null, turbo = false;
let yaw = 0, pitch = .42, camDist = 11;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (UI === 'task') { taskKey(e); return; } if (UI) return; keys[e.code] = true; if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); doAct(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function bindPointer() {
  const cv = W.ren.domElement;
  cv.addEventListener('mousedown', e => { camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mousemove', e => { if (!camDrag || camDrag.id != null) return; yaw -= (e.clientX - camDrag.x) * .006; pitch = clamp(pitch + (e.clientY - camDrag.y) * .004, .08, 1.3); camDrag = { x: e.clientX, y: e.clientY }; });
  addEventListener('mouseup', () => { if (camDrag && camDrag.id == null) camDrag = null; });
  cv.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .02, 6, 60); }, { passive: true });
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
      else if (camDrag && camDrag.pinch && t.identifier === camDrag.pinch.id) { const d = Math.hypot(t.clientX - camDrag.x, t.clientY - camDrag.y); camDist = clamp(camDrag.pinch.c0 * camDrag.pinch.d0 / Math.max(20, d), 6, 60); }
      else if (camDrag && t.identifier === camDrag.id) { if (!camDrag.pinch) { yaw -= (t.clientX - camDrag.x) * .008; pitch = clamp(pitch + (t.clientY - camDrag.y) * .005, .08, 1.3); } camDrag.x = t.clientX; camDrag.y = t.clientY; }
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
function nextBody() { for (const id of ORDER) if (on(id) && !passed(id)) return id; return null; }
const openExtras = () => EXTRA.filter(x => on(x.id) && !doneX(x.id));
function updGoal() {
  const g = $('#goal'), id = nextBody(), ex = openExtras(), pc = K.filter(k => passed(k.id)).length;
  if (id && !(pc >= 2 && ex.length && pc % 3 === 2 && !W.skipStation)) {
    const k = KB[id]; g.innerHTML = B(id) ? `Bestehe das Quiz bei <b>${k.n}</b> (${PASS} von ${QN} richtig)` : `Nächstes Ziel: Erforsche <b>${k.icon} ${k.n}</b>`;
    target = { id }; return;
  }
  if (ex.length) { g.innerHTML = `Fliege zur <b>🛰️ Raumstation</b>: ${ex.length} ${ex.length === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'}`; target = { st: 1 }; return; }
  g.innerHTML = `Alles erforscht! ☄️ Schlage deinen Rekord im <b>Kometen-Quiz</b> in der Station`; target = { st: 1 };
}
function targetPos() { if (!target) return null; if (target.st) return STATION; return W.body[target.id].p; }
let near = null, UI = null;
const reach = k => k.s + (k.id === 'sonne' ? 6 : k.s > 2 ? 4.5 : 3.4);
function findNear() {
  let best = null, bd = 1e9;
  const ds = Math.hypot(S.x - STATION.x, S.z - STATION.z); if (ds < 5.5) { best = { k: 'st', txt: '🛰️ Station betreten' }; bd = ds - 3; }
  for (const k of K) {
    if (!on(k.id)) continue; const p = W.body[k.id].p, d = Math.hypot(S.x - p.x, S.z - p.z) - k.s;
    const pref = target && target.id === k.id ? 1.5 : 0;
    if (d < reach(k) - k.s && d - pref < bd) { bd = d - pref; best = { k: 'body', id: k.id, txt: `🔭 ${k.n} ${B(k.id) ? (passed(k.id) ? 'ansehen' : '· Quiz') : 'erforschen'}` }; }
  }
  for (const o of SO) { if (!o.p) continue; const d = Math.hypot(S.x - o.p.x, S.z - o.p.z) - .4; if (d < 2.2 && d - 1.6 < bd) { bd = d - 1.6; best = { k: 'sonde', id: o.id, txt: `ℹ️ ${o.n} ansehen` }; } }
  for (const o of KL) { if (!o.p) continue; const d = Math.hypot(S.x - o.p.x, S.z - o.p.z) - o.s; if (d < 1.9 && d - 1.4 < bd) { bd = d - 1.4; best = { k: 'klein', id: o.id, txt: `ℹ️ ${o.n} ansehen` }; } }
  return best;
}
function doAct() {
  if (UI || !near) return; sClick();
  if (near.k === 'st') openStation();
  else if (near.k === 'body') openSteck(near.id);
  else if (near.k === 'sonde') openSonde(near.id);
  else if (near.k === 'klein') openKlein(near.id);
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
const kiko = (html, btns) => say('Kiko', '🤖', html, btns || [['OK']]);
function intro() {
  chain('Kiko', '🤖', [
    `Hallo${store.name ? ' ' + esc(store.name) : ''}! Ich bin <b>Kiko</b>, der Bordroboter der Raumstation Polaris. 🤖`,
    'Unsere Mission: Wir erforschen das <b>Sonnensystem</b>. Die Sonne, acht Planeten, unseren Mond und den Zwergplaneten Pluto.',
    'Fliege nahe an einen Himmelskörper und tippe auf <b>🔭 Erforschen</b>. Lies den Steckbrief gut. Danach kommt ein kurzes Quiz. Mit 4 von 5 richtigen Antworten bekommst du einen ⭐.',
    `${COARSE ? 'Wische links zum Fliegen, rechts zum Umschauen. Mit 🚀 Turbo geht es schneller.' : 'Fliegen mit den Pfeiltasten oder WASD, umschauen mit der Maus, Turbo mit Shift.'} Der gelbe Pfeil zeigt dir das Ziel. Fliege zuerst zur <b>Erde</b>!`
  ], () => { store.intro = true; save(); });
}
function helpGame() {
  chain('Kiko', '🤖', [
    '<b>Erforschen:</b> Fliege nahe an einen Himmelskörper. Lies den Steckbrief und löse das Quiz. 4 von 5 richtig gibt einen ⭐. Alles, was du liest, steht danach im <b>📒 Logbuch</b>.',
    '<b>Raumstation:</b> Dort warten Missionen (Planeten ordnen) und das Labor mit Experimenten zu Tag und Nacht, Mondphasen und Jahreszeiten. Jede geschaffte Aufgabe gibt einen ⭐.',
    '<b>Monde und Zwergplaneten:</b> Um die Planeten kreisen Monde wie Io, Titan oder Triton, weit draussen Zwergplaneten wie Eris. Fliege hin und lies ihre Infokarte. Das hilft dir bei der Mission «Monde und Zwergplaneten». Im <b>🖼️ Bilder-Quiz</b> erkennst du Planeten und Mondphasen auf Bildern.',
    '<b>Karte:</b> Mit 🗺️ kannst du mit dem Autopiloten direkt zu einem Himmelskörper springen.',
    '<b>Raumfahrt:</b> Im All fliegen auch die ISS, Starlink-Satelliten und berühmte Raumsonden wie Voyager oder das James-Webb-Teleskop. Fliege hin und tippe auf <b>ℹ️ ansehen</b>. Dort gibt es kein Quiz, nur Wissen zum Staunen.',
    '<b>Wichtig:</b> Im Spiel sind die Planeten viel näher beieinander als in Wirklichkeit. Sonst müsstest du stundenlang durch leeren Weltraum fliegen!'
  ]);
}

/* =================== Steckbrief =================== */
function planetPic(cv, k, off) {
  const g = cv.getContext('2d'), w = cv.width, c = w / 2, r = w * .38;
  g.clearRect(0, 0, w, w);
  if (k.id === 'sonne') { const gr = g.createRadialGradient(c, c, r * .2, c, c, r * 1.3); gr.addColorStop(0, '#fff8c0'); gr.addColorStop(.6, '#ffb300'); gr.addColorStop(.77, '#ff6a00'); gr.addColorStop(1, 'rgba(255,106,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, r * 1.3, 0, TAU); g.fill(); return; }
  if (k.id === 'saturn' || k.id === 'uranus') { g.save(); g.translate(c, c); g.rotate(k.id === 'saturn' ? -.35 : -1.3); g.strokeStyle = k.id === 'saturn' ? 'rgba(243,226,176,.85)' : 'rgba(159,183,196,.5)'; g.lineWidth = k.id === 'saturn' ? r * .22 : r * .05; g.beginPath(); g.ellipse(0, 0, r * 1.25, r * .32, 0, Math.PI, TAU); g.stroke(); g.restore(); }
  const tex = (W.body[k.id] || k).tex.userData.cv, tw = tex.width, th = tex.height, ang = k.id === 'saturn' ? -.35 : k.id === 'uranus' ? -1.3 : 0, u0 = (((off || 0) % 1) + 1) % 1;
  g.save(); g.beginPath(); g.arc(c, c, r, 0, TAU); g.clip();
  // Kugel: jede Spalte zeigt einen Längengrad, die Oberfläche läuft mit off weiter (Drehung)
  g.save(); g.translate(c, c); g.rotate(ang); const R2 = r * 1.5;
  for (let x = -r - 2; x < r; x += 2) {
    const l0 = Math.asin(clamp(x / r, -1, 1)), l1 = Math.asin(clamp((x + 2) / r, -1, 1));
    let sx = (((u0 + (l0 / Math.PI + .5) * .5) % 1) + 1) % 1 * tw, sw = Math.max(1, (l1 - l0) / Math.PI * .5 * tw);
    if (sx + sw > tw) sx = tw - sw;
    g.drawImage(tex, sx, 0, sw, th, x, -R2, 2.4, 2 * R2);
  }
  g.restore();
  const sh = g.createRadialGradient(c - r * .35, c - r * .35, r * .1, c, c, r * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,.65)'); g.fillStyle = sh; g.fillRect(0, 0, w, w); g.restore();
  if (k.id === 'saturn') { g.save(); g.translate(c, c); g.rotate(-.35); g.strokeStyle = 'rgba(243,226,176,.9)'; g.lineWidth = r * .22; g.beginPath(); g.ellipse(0, 0, r * 1.25, r * .32, 0, 0, Math.PI); g.stroke(); g.restore(); }
}
function spinPic(cv, k) { // Planet im Steckbrief dreht sich langsam
  const sp = SPIN[k.id] || 0, t0 = performance.now(); planetPic(cv, k, 0); if (!sp || k.id === 'sonne') return;
  const step = now => { if (!cv.isConnected) return; planetPic(cv, k, (now - t0) / 1000 * Math.sign(sp) * clamp(Math.abs(sp) * .12, .02, .08)); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function steckHtml(k) {
  return `<div class="steck"><canvas width="300" height="300" id="sPic"></canvas><table class="sb">${k.steck.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>${k.fakten.map(f => `<div class="fakt">${f}</div>`).join('')}`;
}
function openSteck(id, fromLog) {
  const k = KB[id], first = !B(id);
  if (first) { store.b[id] = { best: 0 }; save(); sScan(); hud(); updBodies(); }
  UI = 'task'; showScr('task', true);
  $('#tHead').textContent = `${k.icon} ${k.n} · ${k.art}`;
  const b = B(id);
  $('#tBody').innerHTML = `${first ? '<p class="mut sm" style="margin:0 0 6px">📒 Neu im Logbuch! Lies alles gut durch. Danach kommt das Quiz.</p>' : ''}${steckHtml(k)}<div class="btns">${on(id) ? `<button id="sQuiz">${passed(id) ? '🔁 Quiz nochmals' : '🧠 Zum Quiz'}</button>` : ''}<button class="sec" id="sBack">${fromLog ? 'Zurück zum Logbuch' : 'Später'}</button></div>${b && b.best ? `<p class="sm mut" style="text-align:center">Bisher bestes Quiz: ${b.best} von ${QN}${passed(id) ? ' ⭐' : ''}</p>` : ''}`;
  spinPic($('#sPic'), k);
  if ($('#sQuiz')) $('#sQuiz').onclick = () => { sClick(); startQuiz({ mode: 'body', id }); };
  $('#sBack').onclick = () => { sClick(); closeTask(); if (fromLog) openLog(); };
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
  if (o.mode === 'body') { const p = bodyPool(o.id); qs = pickQs(p, QN); if (qs.length < QN) qs = qs.concat(pickQs(FR.filter(q => q.b === 'all' && !q.e), QN - qs.length)); }
  else if (o.mode === 'blitz') qs = [];
  else qs = o.qs;
  SES = Object.assign({ qs, i: 0, ok: 0, res: [], tries: 0, locked: false }, o);
  if (o.mode === 'blitz') { SES.end = performance.now() + 60000; SES.pool = blitzPool(); }
  UI = 'task'; showScr('task', true); nextQ();
}
function blitzPool() {
  const ids = K.filter(k => on(k.id) && B(k.id)).map(k => k.id); const use = ids.length >= 2 ? ids : K.filter(k => on(k.id)).map(k => k.id);
  const th = THEMEN.concat(NEU[0]).filter(t => on(t.id) && doneX(t.id)).map(t => t.id);
  return FR.filter(q => (use.includes(q.b) || th.includes(q.b) || q.b === 'all') && (!q.e || expert()));
}
function headText() {
  const s = SES;
  if (s.mode === 'blitz') return `☄️ Kometen-Quiz · ${s.ok} richtig`;
  if (s.mode === 'body') return `🧠 Quiz: ${KB[s.id].icon} ${KB[s.id].n}`;
  return s.title || '🧠 Fragen';
}
function nextQ() {
  const s = SES; s.tries = 0; s.locked = false;
  if (s.mode === 'blitz') { let q; if (Math.random() < .2) q = bildFrage(pick(['planet', 'planet', 'familie', 'platz', 'phase', 'finster', 'groesse'])); else { do { q = pick(s.pool); } while (s.pool.length > 3 && s.last && s.last.includes(q)); s.last = [q].concat(s.last || []).slice(0, 6); } s.q = q; }
  else s.q = s.qs[s.i];
  const q = s.q; s.order = shuffle(q.a.map((t, j) => ({ t, ok: j === 0 })));
  $('#tHead').textContent = headText();
  const prog = s.mode === 'blitz' ? '<div id="tTimer"><i></i></div>' : `<div class="prog">${s.qs.map((_, j) => `<i class="${s.res[j] === true ? 'on' : s.res[j] === false ? 'bad' : j === s.i ? 'cur' : ''}"></i>`).join('')}</div>`;
  $('#tBody').innerHTML = `${prog}${q.img ? `<canvas class="qimg" width="${q.cw}" height="${q.ch}"></canvas>` : ''}<div class="qq">${esc(q.q)}</div><div class="mc">${s.order.map((o, j) => `<button data-j="${j}">${COARSE ? '' : `<span class="mut">${j + 1}</span>&nbsp; `}${esc(o.t)}</button>`).join('')}</div><div class="fb" id="tFb"></div><div id="tHelp"></div><div class="btns" id="tBtns"></div>`;
  $('#tBody').querySelectorAll('.mc button').forEach(b => b.onclick = () => answer(+b.dataset.j));
  if (q.img) { try { q.img($('#tBody .qimg')); } catch (e) { } }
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
  // zweiter Fehler: Lösung zeigen und erklären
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
    b.best = Math.max(b.best || 0, s.ok); save(); hud(); updBodies();
    if (s.ok >= PASS && !was) { star(`${k.n} erforscht!`); kiko(`Toll! <b>${s.ok} von ${QN}</b> richtig. Du bekommst den Forschungs-Stern für <b>${k.n}</b>. ⭐<br>${nextBody() ? `Nächstes Ziel: <b>${KB[nextBody()].icon} ${KB[nextBody()].n}</b>. Folge dem gelben Pfeil.` : ''}`); }
    else if (s.ok >= PASS) kiko(`<b>${s.ok} von ${QN}</b> richtig. Du kennst ${k.n} wirklich gut!`);
    else kiko(`Du hast <b>${s.ok} von ${QN}</b> richtig. Für den Stern brauchst du ${PASS}. Lies den Steckbrief nochmals und versuch es dann wieder!`, [['Steckbrief lesen', () => openSteck(s.id)], ['Später', null, 'sec']]);
    return;
  }
  if (s.mode === 'blitz') {
    const rec = s.ok > (store.rec || 0); if (rec) { store.rec = s.ok; save(); sWin(); confetti(); }
    say('Kometen-Quiz', '☄️', `<b>${s.ok}</b> richtige Antworten in 60 Sekunden!${rec ? '<br>🎉 <b>Neuer Rekord!</b>' : `<br>Dein Rekord: ${store.rec}`}`, [['Nochmals!', () => startQuiz({ mode: 'blitz' })], ['Fertig', null, 'sec']]);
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
  const before = SHIPS.filter(l => l.at <= totalStars() - 1).length, after = SHIPS.filter(l => l.at <= totalStars()).length;
  sWin(); confetti(); hud(); updBodies(); toast('⭐ ' + why + (after > before ? ' · Neue Raumschiff-Farbe! Wähle sie im Menü ☰ unter «Ich».' : ''));
}
function doneExtra(id, why) { if (doneX(id)) return false; store.m[id] = 1; save(); star(why); return true; }

/* =================== Raumstation =================== */
function openStation() {
  sClick(); W.skipStation = false;
  const xs = (list, kind) => list.filter(x => on(x.id)).map(x => `<button data-x="${x.id}" data-kind="${kind}"><span class="n">${x.icon} ${x.n}</span><span class="sm">${doneX(x.id) ? '⭐ geschafft' : kind === 'm' ? x.t : 'Experiment'}</span></button>`).join('');
  const m = xs(MISS.concat(NEU[0]), 'm'), l = xs(LABS, 'l');
  const th = THEMEN.filter(x => on(x.id)).map(x => `<button data-x="${x.id}" data-kind="t"><span class="n">${x.icon} ${x.n}</span><span class="sm">${doneX(x.id) ? '⭐ geschafft' : x.lv}</span></button>`).join('');
  let h = `<button class="sec x">✕</button><h2>🛰️ Raumstation Polaris</h2><p class="mut sm">Hier planst du deine Forschung. Jede geschaffte Aufgabe gibt einen ⭐.</p>`;
  if (m) h += `<div class="unitH">🎯 Missionen</div><div class="grid">${m}</div>`;
  if (l) h += `<div class="unitH">🔬 Labor</div><div class="grid">${l}</div>`;
  if (th) h += `<div class="unitH">📚 Forscherposten</div><div class="grid">${th}</div>`;
  if (on('bilder')) h += `<div class="unitH">🖼️ Bilder-Quiz</div><p class="sm mut" style="margin:0 0 6px">Erkenne Planeten, Mondphasen und Finsternisse auf Bildern. ${BILD_N} Fragen, mit ${BILD_PASS} richtigen gibt es einen ⭐.</p><div class="grid"><button id="stBild"><span class="n">🖼️ Bilder-Quiz</span><span class="sm">${doneX('bilder') ? '⭐ geschafft' : 'Planeten und Mondphasen erkennen'}</span></button></div>`;
  h += `<div class="unitH">☄️ Kometen-Quiz</div><p class="sm mut" style="margin:0 0 6px">60 Sekunden, so viele richtige Antworten wie möglich. Rekord: <b>${store.rec || 0}</b></p><div class="row"><button class="te" id="stBlitz">☄️ Start</button><button class="sec" id="stLog">📒 Logbuch</button><button class="sec" id="stHelp">🤖 Wie geht das Spiel?</button></div>`;
  panel(h);
  $('#pCard').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { sClick(); const id = b.dataset.x; if (b.dataset.kind === 'm') openMission(id); else if (b.dataset.kind === 't') openThema(id); else openLab(id); });
  $('#stBlitz').onclick = () => { closePanel(); startQuiz({ mode: 'blitz' }); };
  if ($('#stBild')) $('#stBild').onclick = () => { sClick(); openBilder(); };
  $('#stLog').onclick = () => openLog();
  $('#stHelp').onclick = () => { closePanel(); helpGame(); };
}

/* =================== Forscherposten =================== */
function openThema(id) {
  const T = TB[id];
  panel(`<button class="sec x">✕</button><h2>${T.icon} ${T.n}</h2><p class="mut sm">📚 ${T.lv}. Lies die Infokarte gut durch. Danach kommen ${QN} Fragen. Mit ${PASS} richtigen gibt es einen ⭐.</p><div class="col">${T.karte.map(f => `<div class="helpbox" style="margin:0">${f}</div>`).join('')}</div><div class="btns"><button id="thQ">${doneX(id) ? '🔁 Quiz nochmals' : '🧠 Zum Quiz'}</button><button class="sec" id="thBack">Zur Station</button></div>`);
  $('#thBack').onclick = () => openStation();
  $('#thQ').onclick = () => {
    sClick(); showScr('panel', false);
    startQuiz({ mode: 'thema', id, qs: pickQs(bodyPool(id), QN), title: `🧠 ${T.icon} ${T.n}`, done: ok => {
      if (ok >= PASS) { if (!doneExtra(id, `Forscherposten «${T.n}» geschafft!`)) toast(`${ok} von ${QN} richtig!`); kiko(`<b>${ok} von ${QN}</b> richtig. Super geforscht! ⭐`, [['Zur Station', () => openStation()], ['Weiterfliegen', null, 'sec']]); }
      else kiko(`Du hast <b>${ok} von ${QN}</b> richtig. Für den Stern brauchst du ${PASS}. Lies die Infokarte nochmals!`, [['Infokarte lesen', () => openThema(id)], ['Später', null, 'sec']]);
    } });
  };
}

/* =================== Missionen =================== */
const PC = { pluto: '#d8b99a', merkur: '#9a948c', venus: '#e8c27a', erde: '#2f7fd6', mars: '#d9572b', jupiter: '#d9a066', saturn: '#e3c27e', uranus: '#8fdfe8', neptun: '#3a6fe0' };
const chipI = id => `<i style="background:radial-gradient(circle at 35% 35%,#fff8 0,${PC[id]} 45%,#0006 100%)"></i>`;
function openMission(id) {
  if (id === 'familie') return openFamilie();
  if (id === 'monde') return openMonde();
  const M = MISS.find(x => x.id === id), seq = id === 'parade' ? PLANETEN : GROESSE;
  const st = { step: 0, err: 0 };
  const chips = shuffle(PLANETEN.slice());
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>${id === 'parade' ? 'Tippe die Planeten in der richtigen Reihenfolge an: zuerst den, der <b>am nächsten bei der Sonne</b> ist.' : 'Tippe die Planeten der Grösse nach an: zuerst den <b>grössten</b>, zuletzt den kleinsten.'}</p>
  <div class="slots" id="mSlots">${id === 'parade' ? '<span class="sun">☀️ Sonne</span>' : '<span class="sun">gross</span>'}</div>
  <div class="chips" id="mChips">${chips.map(p => `<button data-p="${p}">${chipI(p)}${KB[p].n}</button>`).join('')}</div><div class="fb" id="mFb"></div><div id="mEnd"></div>`);
  $('#pCard').querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const p = b.dataset.p, want = seq[st.step];
    if (p === want) {
      sOk(); b.classList.add('done'); $('#mSlots').insertAdjacentHTML('beforeend', `<span>${chipI(p)}${KB[p].n}</span>`); st.step++; $('#mFb').textContent = '';
      if (st.step === seq.length) finish();
    } else {
      sBad(); st.err++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      const prev = seq[st.step - 1];
      $('#mFb').className = 'fb bad';
      $('#mFb').textContent = id === 'parade' ? (prev ? `Nicht ganz. Welcher Planet kommt nach ${KB[prev].n}?` : 'Nicht ganz. Welcher Planet ist der Sonne am nächsten?') : (prev ? `${KB[p].n} ist ${DURCHM[p] > DURCHM[want] ? 'grösser' : 'kleiner'} als der gesuchte Planet.` : 'Nicht ganz. Welcher Planet ist der grösste?');
    }
  });
  function finish() {
    const ok = st.err <= 2;
    $('#mFb').className = 'fb ' + (ok ? 'ok' : 'bad');
    $('#mFb').textContent = ok ? `Geschafft${st.err ? ` mit ${st.err} Fehler${st.err > 1 ? 'n' : ''}` : ' ohne Fehler'}!` : `Fertig, aber mit ${st.err} Fehlern. Für den Stern dürfen es höchstens 2 sein.`;
    let extra = '';
    if (id === 'parade') extra = `<div class="helpbox">Merksatz: <b>M</b>ein <b>V</b>ater <b>e</b>rklärt <b>m</b>ir <b>j</b>eden <b>S</b>onntag <b>u</b>nseren <b>N</b>achthimmel.<br><span class="sm">Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus, Neptun</span></div>`;
    else { const mx = DURCHM.jupiter; extra = `<div class="helpbox">So gross sind die Planeten im Vergleich (Durchmesser):<div class="bars">${GROESSE.map(p => `<div><span style="width:70px">${KB[p].n}</span><s style="width:${Math.max(2, DURCHM[p] / mx * 100) * .7}%;background:${PC[p]}"></s></div>`).join('')}</div><span class="sm">Die Sonne wäre fast 10-mal so lang wie der Jupiter-Balken!</span></div>`; }
    $('#mEnd').innerHTML = extra + `<div class="btns">${ok ? '' : '<button id="mAgain">Nochmals</button>'}<button class="sec" id="mBack">Zur Station</button></div>`;
    if (ok) doneExtra(id, `Mission «${M.n}» geschafft!`);
    if ($('#mAgain')) $('#mAgain').onclick = () => { sClick(); openMission(id); };
    $('#mBack').onclick = () => openStation();
  }
}
function openFamilie() {
  const M = MISS.find(x => x.id === 'familie'), q = shuffle(PLANETEN.slice()); let i = 0, err = 0;
  const FAM = { g: { n: 'Gesteinsplanet', p: 'Gesteinsplaneten', icon: '🪨', cl: 'te' }, a: { n: 'Gasriese', p: 'Gasriesen', icon: '☁️', cl: 'co' }, e: { n: 'Eisriese', p: 'Eisriesen', icon: '🧊', cl: '' } };
  const fam = p => { const j = PLANETEN.indexOf(p); return j < 4 ? 'g' : j < 6 ? 'a' : 'e'; };
  const why = { g: p => `${KB[p].n} hat eine feste Oberfläche aus Gestein. Er gehört zu den vier inneren Planeten.`, a: p => `${KB[p].n} ist ein Gasriese aus Wasserstoff und Helium, ohne feste Oberfläche.`, e: p => `${KB[p].n} ist ein Eisriese mit viel Eis und Methan. Eisriesen zählt man nicht zu den Gasriesen.` };
  const draw = () => {
    if (i >= q.length) return finish();
    const p = q[i];
    $('#fArea').innerHTML = `<div class="chips"><button style="font-size:22px;pointer-events:none">${chipI(p)}${KB[p].n}</button></div><div class="row" style="justify-content:center">${Object.entries(FAM).map(([k, f]) => `<button class="${f.cl}" data-f="${k}">${f.icon} ${f.n}</button>`).join('')}</div>`;
    $('#fArea').querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      const right = fam(p), ok = b.dataset.f === right;
      if (ok) { sOk(); $('#fFb').className = 'fb ok'; $('#fFb').textContent = `${praise()} ${KB[p].n} ist ein ${FAM[right].n}.`; }
      else { sBad(); err++; $('#fFb').className = 'fb bad'; $('#fFb').textContent = why[right](p); }
      $('#f' + right).insertAdjacentHTML('beforeend', `<span>${chipI(p)}${KB[p].n}</span>`);
      i++; draw();
    });
  };
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>Die Planeten gehören zu drei Familien. Ist der Planet ein <b>Gesteinsplanet</b> (feste Oberfläche), ein <b>Gasriese</b> (riesig, aus Gas) oder ein <b>Eisriese</b> (aus Gas, Eis und Methan)?</p>
  <div id="fArea"></div><div class="fb" id="fFb"></div>
  <div class="row" style="align-items:flex-start">${Object.entries(FAM).map(([k, f]) => `<div style="flex:1;min-width:150px"><div class="unitH">${f.icon} ${f.p}</div><div class="slots" id="f${k}"></div></div>`).join('')}</div><div id="fEnd"></div>`);
  draw();
  function finish() {
    const ok = err <= 1;
    $('#fArea').innerHTML = `<div class="helpbox">Die vier <b>inneren</b> Planeten sind <b>Gesteinsplaneten</b>. Dann folgen die <b>Gasriesen</b> Jupiter und Saturn. Ganz aussen kreisen die <b>Eisriesen</b> Uranus und Neptun. Zwischen Mars und Jupiter liegt der Asteroidengürtel.</div>`;
    $('#fEnd').innerHTML = `<div class="btns">${ok ? '' : '<button id="fAgain">Nochmals</button>'}<button class="sec" id="fBack">Zur Station</button></div>`;
    if (ok) doneExtra('familie', `Mission «${M.n}» geschafft!`); else { $('#fFb').className = 'fb bad'; $('#fFb').textContent = `${err} Fehler. Für den Stern darf es höchstens einer sein.`; }
    if ($('#fAgain')) $('#fAgain').onclick = () => { sClick(); openFamilie(); };
    $('#fBack').onclick = () => openStation();
  }
}

/* =================== Bilder-Quiz =================== */
const BILD_N = 8, BILD_PASS = 6;
const BILD_TIPP = { merkur: 'grau und voller Krater, ähnlich wie unser Mond', venus: 'gelblich und ganz von dichten Wolken bedeckt', erde: 'blau, mit Kontinenten und weissen Wolken', mond: 'grau, mit dunklen Flecken und Kratern', mars: 'rot wie Rost, mit weissen Polkappen', jupiter: 'bunte Streifen und der Grosse Rote Fleck', saturn: 'die breiten, hellen Ringe', uranus: 'blaugrün, seine Ringe stehen fast senkrecht', neptun: 'tiefblau, mit einem dunklen Fleck', pluto: 'hell, mit einem Fleck in Form eines Herzens' };
const PHASEN = ['Neumond', 'zunehmende Sichel', 'zunehmender Halbmond', 'zunehmender Dreiviertelmond', 'Vollmond', 'abnehmender Dreiviertelmond', 'abnehmender Halbmond', 'abnehmende Sichel'];
const GTXT = { merkur: 'gut ein Drittel so gross wie', mars: 'etwa halb so gross wie', venus: 'fast gleich gross wie', uranus: 'etwa 4-mal so gross wie', neptun: 'knapp 4-mal so gross wie', saturn: 'etwa 9-mal so gross wie', jupiter: 'etwa 11-mal so gross wie' };
const others = (all, right, n) => shuffle(all.filter(x => x !== right)).slice(0, n);
const bildBg = (g, w, h) => { g.fillStyle = '#040716'; g.fillRect(0, 0, w, h); SEED = 9; g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.globalAlpha = .25 + sr() * .5; g.fillRect(sr() * w, sr() * h, 1.5, 1.5); } g.globalAlpha = 1; };
const bildText = (g, t, x, y, c) => { g.fillStyle = c || '#f6f7ff'; g.font = '700 17px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
function bildFrage(typ, used) {
  used = used || new Set();
  const frei = l => { const f = l.filter(k => on(k.id) && !used.has(k.id)); return f.length ? f : l.filter(k => !used.has(k.id)).length ? l.filter(k => !used.has(k.id)) : l; };
  if (typ === 'planet') {
    const k = pick(frei(K.filter(x => x.id !== 'sonne'))); used.add(k.id);
    return { q: 'Welcher Himmelskörper ist das?', a: [k.n].concat(others(K.filter(x => x.id !== 'sonne').map(x => x.n), k.n, 3)), w: `Das ist ${k.n}: ${BILD_TIPP[k.id]}.`, cw: 240, ch: 240, img: cv => spinPic(cv, k) };
  }
  if (typ === 'familie') {
    const k = pick(frei(K.filter(x => PLANETEN.includes(x.id) || x.id === 'pluto'))); used.add(k.id);
    const why = { Gesteinsplanet: 'Er hat eine feste Oberfläche aus Gestein und gehört zu den vier inneren Planeten.', Gasriese: 'Er ist riesig und besteht vor allem aus Wasserstoff und Helium.', Eisriese: 'Er besteht aus Gas, viel Eis und Methan. Das Methan färbt ihn blau.', Zwergplanet: 'Er ist rund und kreist um die Sonne, hat seine Bahn aber nicht freigeräumt.' };
    return { q: 'Zu welcher Familie gehört dieser Himmelskörper?', a: [k.art].concat(others(Object.keys(why), k.art, 3)), w: `Das ist ${k.n}, ein ${k.art}. ${why[k.art]}`, cw: 240, ch: 240, img: cv => spinPic(cv, k) };
  }
  if (typ === 'platz') {
    const j = rnd(8), id = PLANETEN[j];
    return { q: 'Welcher Planet ist hier markiert?', a: [KB[id].n].concat(others(PLANETEN.map(p => KB[p].n), KB[id].n, 3)), w: `Von der Sonne aus gezählt ist es der ${j + 1}. Planet: ${KB[id].n}. Merksatz: Mein Vater erklärt mir jeden Sonntag unseren Nachthimmel.`, cw: 520, ch: 160, img: cv => {
      const g = cv.getContext('2d'), w = cv.width, h = cv.height; bildBg(g, w, h); sunAt(g, -6, h / 2, 34); bildText(g, 'Sonne', 34, h - 18, '#ffc93c');
      g.strokeStyle = 'rgba(120,140,220,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(70, h / 2); g.lineTo(w - 12, h / 2); g.stroke();
      for (let i = 0; i < 8; i++) { const x = 96 + i * 56; g.fillStyle = '#c9cfe6'; g.beginPath(); g.arc(x, h / 2, 9, 0, TAU); g.fill(); if (i === j) { g.strokeStyle = '#ffc93c'; g.lineWidth = 4; g.beginPath(); g.arc(x, h / 2, 18, 0, TAU); g.stroke(); bildText(g, '?', x, h / 2 - 38, '#ffc93c'); } }
      bildText(g, 'Alle Planeten sind hier gleich gross gezeichnet.', w / 2 + 30, h - 16, '#9aa6d8');
    } };
  }
  if (typ === 'phase') {
    const j = 1 + rnd(7), wrong = [PHASEN[8 - j]].filter(x => x !== PHASEN[j]).concat(others(PHASEN.filter(x => x !== PHASEN[8 - j]), PHASEN[j], 3));
    const w = j < 4 ? 'Die rechte Seite ist hell: Der Mond <b>nimmt zu</b>.' : j > 4 ? 'Die linke Seite ist hell: Der Mond <b>nimmt ab</b>. Die Sichel sieht aus wie der Bauch eines «a» (abnehmend).' : 'Der Mond ist ganz beleuchtet. Die Erde steht zwischen Sonne und Mond.';
    return { q: 'So sehen wir den Mond in der Schweiz. Welche Mondphase ist das?', a: [PHASEN[j]].concat(wrong.slice(0, 3)), w: w.replace(/<\/?b>/g, '') + ` Das ist ${j === 4 ? 'der Vollmond' : PHASEN[j].includes('Sichel') ? 'eine ' + PHASEN[j] : 'ein ' + PHASEN[j]}.`, cw: 240, ch: 220, img: cv => { const g = cv.getContext('2d'); bildBg(g, cv.width, cv.height); phaseDisk(g, cv.width / 2, cv.height / 2, 82, j * Math.PI / 4); } };
  }
  if (typ === 'finster') {
    const sf = Math.random() < .5, a = sf ? ['Eine Sonnenfinsternis', 'Eine Mondfinsternis', 'Tag und Nacht', 'Die Jahreszeiten'] : ['Eine Mondfinsternis', 'Eine Sonnenfinsternis', 'Tag und Nacht', 'Die Jahreszeiten'];
    return { q: 'Was zeigt diese Zeichnung?', a, w: sf ? 'Der Mond steht zwischen Sonne und Erde. Sein Schatten fällt auf die Erde: Dort ist Sonnenfinsternis.' : 'Die Erde steht zwischen Sonne und Mond. Der Schatten der Erde fällt auf den Mond: Mondfinsternis.', cw: 520, ch: 200, img: cv => {
      const g = cv.getContext('2d'), w = cv.width, h = cv.height, cy = h / 2 - 8; bildBg(g, w, h); sunAt(g, 34, cy, 34); bildText(g, 'Sonne', 40, h - 18, '#ffc93c');
      const E = sf ? { x: 430, r: 34 } : { x: 280, r: 34 }, M = sf ? { x: 260, r: 11 } : { x: 452, r: 11 }, front = sf ? M : E, back = sf ? E : M;
      g.strokeStyle = 'rgba(255,220,120,.35)'; g.lineWidth = 2; for (const dy of [-1, 1]) { g.beginPath(); g.moveTo(70, cy + dy * 26); g.lineTo(front.x, cy + dy * front.r); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(front.x, cy - front.r); g.lineTo(back.x + (sf ? -E.r * .2 : 30), cy - (sf ? 4 : front.r * .55)); g.lineTo(back.x + (sf ? -E.r * .2 : 30), cy + (sf ? 4 : front.r * .55)); g.lineTo(front.x, cy + front.r); g.fill();
      g.fillStyle = '#2f7fd6'; g.beginPath(); g.arc(E.x, cy, E.r, 0, TAU); g.fill(); g.fillStyle = '#3f9a45'; g.beginPath(); g.arc(E.x - 8, cy - 6, 12, 0, TAU); g.fill();
      g.fillStyle = sf ? '#bdbdb6' : '#8a3d2a'; g.beginPath(); g.arc(M.x, cy, M.r, 0, TAU); g.fill();
      if (sf) { g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.arc(E.x - E.r + 3, cy, 5, 0, TAU); g.fill(); }
      bildText(g, 'Erde', E.x, h - 18); bildText(g, 'Mond', M.x, cy - 30);
    } };
  }
  // Grössenvergleich mit der Erde
  const set = pick([['merkur', 'venus', 'uranus', 'jupiter'], ['mars', 'venus', 'neptun', 'saturn']]), id = pick(set), ra = DURCHM[id] / DURCHM.erde;
  return { q: 'Links die Erde, rechts ein Planet im gleichen Massstab. Welcher Planet ist das?', a: [KB[id].n].concat(set.filter(x => x !== id).map(x => KB[x].n)), w: `${KB[id].n} ist ${GTXT[id]} die Erde.`, cw: 460, ch: 250, img: cv => {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; bildBg(g, w, h); const er = Math.min(55, 100 / ra), pr = er * ra, base = h - 34;
    g.fillStyle = '#2f7fd6'; g.beginPath(); g.arc(90, base - er, er, 0, TAU); g.fill(); g.fillStyle = '#3f9a45'; g.beginPath(); g.arc(90 - er * .3, base - er * 1.2, er * .35, 0, TAU); g.fill(); bildText(g, 'Erde', 90, h - 16);
    const px = 90 + er + 40 + pr; g.fillStyle = '#a8aec8'; g.beginPath(); g.arc(Math.min(px, w - pr - 6), base - pr, pr, 0, TAU); g.fill(); bildText(g, '?', Math.min(px, w - pr - 6), base - pr, '#1b2560'); bildText(g, 'gesuchter Planet', Math.min(px, w - pr - 6), h - 16);
  } };
}
function openBilder() {
  showScr('panel', false); UI = null;
  const used = new Set(), qs = shuffle(['planet', 'planet', 'planet', 'familie', 'platz', 'phase', 'finster', 'groesse']).map(t => bildFrage(t, used));
  startQuiz({ mode: 'bilder', qs, title: '🖼️ Bilder-Quiz', done: ok => {
    if (ok >= BILD_PASS) { if (!doneExtra('bilder', 'Bilder-Quiz geschafft!')) toast(`${ok} von ${BILD_N} richtig!`); kiko(`<b>${ok} von ${BILD_N}</b> richtig erkannt. Du hast scharfe Forscheraugen! ⭐`, [['Nochmals', () => openBilder()], ['Zur Station', () => openStation(), 'sec']]); }
    else kiko(`Du hast <b>${ok} von ${BILD_N}</b> richtig erkannt. Für den Stern brauchst du ${BILD_PASS}. Schau dir die Planeten im Logbuch nochmals genau an!`, [['Nochmals', () => openBilder()], ['Später', null, 'sec']]);
  } });
}

/* =================== Mission Monde und Zwergplaneten =================== */
const chipK = k => `<i style="background:radial-gradient(circle at 35% 35%,#fff8 0,${k.farbe[1]} 45%,#0006 100%)"></i>`;
function openMonde() {
  const M = NEU[0], ZIELE = [['mars', '🔴 Mars'], ['jupiter', '🟠 Jupiter'], ['saturn', '🪐 Saturn'], ['uranus', '🔵 Uranus'], ['neptun', '🔷 Neptun'], ['pluto', '⚪ Pluto']];
  const ZONEN = [['guertel', '☄️ im Asteroidengürtel, zwischen Mars und Jupiter'], ['kuiper', '🧊 weit draussen, hinter Neptun']];
  const q = shuffle(shuffle(KL.filter(o => o.um)).slice(0, 6).concat([KLB.ceres, pick(KL.filter(o => o.zone === 'kuiper'))])); let i = 0, err = 0; const res = [];
  panel(`<button class="sec x">✕</button><h2>${M.icon} ${M.n}</h2><p>Nicht nur Planeten ziehen durchs Sonnensystem. Die meisten Planeten haben <b>Monde</b>, und es gibt <b>Zwergplaneten</b> wie Pluto. Wohin gehört der Mond oder der Zwergplanet?</p><p class="sm mut">Teil 1: 8 Zuordnungen, höchstens 2 Fehler. Teil 2: 4 Fragen, mindestens 3 richtig. Tipp: Im All kannst du die Monde und Zwergplaneten besuchen (🗺️ Karte) und ihre Infokarte lesen.</p><div class="prog" id="moProg"></div><div id="moArea"></div><div class="fb" id="moFb"></div><div id="moEnd"></div>`);
  const prog = () => { $('#moProg').innerHTML = q.map((_, j) => `<i class="${res[j] === true ? 'on' : res[j] === false ? 'bad' : j === i ? 'cur' : ''}"></i>`).join(''); };
  const draw = () => {
    prog(); if (i >= q.length) return finish();
    const o = q[i];
    $('#moArea').innerHTML = `<div class="chips"><button style="font-size:22px;pointer-events:none">${chipK(o)}${o.icon} ${o.n}</button></div><p style="text-align:center;margin:4px 0 8px"><b>${o.um ? `Um welchen Himmelskörper kreist der Mond ${o.n}?` : `Wo kreist der Zwergplanet ${o.n}?`}</b></p><div class="row" style="justify-content:center">${(o.um ? ZIELE : ZONEN).map(([k, t]) => `<button class="sec" data-z="${k}">${t}</button>`).join('')}</div>`;
    $('#moArea').querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
      const ok = b.dataset.z === (o.um || o.zone); res[i] = ok;
      if (ok) { sOk(); $('#moFb').className = 'fb ok'; $('#moFb').textContent = `${praise()} ${o.kurz}`; }
      else { sBad(); err++; $('#moFb').className = 'fb bad'; $('#moFb').textContent = `Nicht ganz. ${o.kurz}`; }
      i++; draw();
    });
  };
  draw();
  function finish() {
    const ok = err <= 2;
    $('#moArea').innerHTML = `<div class="helpbox">Merkur und Venus haben keine Monde, die Erde hat einen, Mars zwei. Die Riesenplaneten haben sehr viele. Zwergplaneten wie <b>Pluto</b>, Eris, Haumea und Makemake kreisen weit hinter Neptun. Nur <b>Ceres</b> liegt im Asteroidengürtel.</div>`;
    if (!ok) { $('#moFb').className = 'fb bad'; $('#moFb').textContent = `${err} Fehler. Für Teil 2 dürfen es höchstens 2 sein.`; }
    $('#moEnd').innerHTML = `<div class="btns">${ok ? '<button id="moQ">🧠 Weiter zu Teil 2</button>' : '<button id="moAgain">Nochmals</button>'}<button class="sec" id="moBack">Zur Station</button></div>`;
    if ($('#moQ')) $('#moQ').onclick = () => {
      sClick(); showScr('panel', false); UI = null;
      startQuiz({ mode: 'thema', id: 'monde', qs: pickQs(bodyPool('monde'), 4), title: `🧠 ${M.icon} ${M.n}`, done: ok2 => {
        if (ok2 >= 3) { if (!doneExtra('monde', `Mission «${M.n}» geschafft!`)) toast(`${ok2} von 4 richtig!`); kiko(`Teil 2: <b>${ok2} von 4</b> richtig. Du kennst dich mit Monden und Zwergplaneten aus! ⭐`, [['Zur Station', () => openStation()], ['Weiterfliegen', null, 'sec']]); }
        else kiko(`Teil 2: <b>${ok2} von 4</b> richtig. Für den Stern brauchst du 3. Besuche ein paar Monde im All und lies ihre Infokarten. Dann klappt es!`, [['Nochmals', () => openMonde()], ['Später', null, 'sec']]);
      } });
    };
    if ($('#moAgain')) $('#moAgain').onclick = () => { sClick(); openMonde(); };
    $('#moBack').onclick = () => openStation();
  }
}

/* =================== Labor =================== */
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const LW = 720, LH = 440;
const near0 = (a, b, tol) => Math.abs(wrapA(a - b)) < tol;
function chFlag(g, x, y, s) { g.fillStyle = '#e8203a'; g.fillRect(x - s, y - s, 2 * s, 2 * s); g.fillStyle = '#fff'; g.fillRect(x - s * .2, y - s * .62, s * .4, s * 1.24); g.fillRect(x - s * .62, y - s * .2, s * 1.24, s * .4); }
function bgStars(g) { g.fillStyle = '#040716'; g.fillRect(0, 0, LW, LH); SEED = 5; g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = .3 + sr() * .6; g.fillRect(sr() * LW, sr() * LH, 1.6, 1.6); } g.globalAlpha = 1; }
function sunAt(g, x, y, r) { const gr = g.createRadialGradient(x, y, r * .2, x, y, r * 2.2); gr.addColorStop(0, '#fff8c0'); gr.addColorStop(.4, '#ffb300'); gr.addColorStop(.46, 'rgba(255,140,0,.55)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.fill(); }
function arrowArc(g, x, y, r, a0, a1, col) { // Pfeil gegen den Uhrzeigersinn (Bildschirm)
  g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.arc(x, y, r, -a0, -a1, true); g.stroke(); g.setLineDash([]);
  const ex = x + r * Math.cos(a1), ey = y - r * Math.sin(a1), tx = -Math.sin(a1), ty = -Math.cos(a1);
  g.fillStyle = col; g.beginPath(); g.moveTo(ex + tx * 12, ey + ty * 12); g.lineTo(ex - ty * 8, ey + tx * 8); g.lineTo(ex + ty * 8, ey - tx * 8); g.fill();
}
function phaseDisk(g, x, y, r, E) { // E = Winkel Sonne–Erde–Mond (0 = Neumond, π = Vollmond)
  g.fillStyle = '#1b1f33'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  const lit = '#f4f1e2', waxing = Math.sin(E) >= 0, c = Math.cos(E);
  g.fillStyle = lit; g.beginPath(); if (waxing) g.arc(x, y, r, -Math.PI / 2, Math.PI / 2); else g.arc(x, y, r, Math.PI / 2, Math.PI * 1.5); g.fill();
  g.fillStyle = c > 0 ? '#1b1f33' : lit; g.beginPath(); g.ellipse(x, y, Math.max(.01, r * Math.abs(c)), r, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
}
const LABDEF = {
  tag: {
    start: { th: .5 },
    intro: 'Du schaust von oben auf den <b>Nordpol</b> der Erde. Die Sonne scheint von links. Ziehe an der Erde, um sie zu drehen. 🇨🇭 zeigt die Schweiz.',
    draw(g, s) {
      bgStars(g); sunAt(g, 40, LH / 2, 42);
      const cx = 450, cy = LH / 2, R = 150;
      g.strokeStyle = 'rgba(255,220,120,.35)'; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(110, cy + i * 40); g.lineTo(cx - 40, cy + i * 45); g.stroke(); }
      g.fillStyle = '#10204a'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      g.fillStyle = '#3f8fe0'; g.beginPath(); g.arc(cx, cy, R, Math.PI / 2, Math.PI * 1.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 22px Fredoka,sans-serif'; g.textAlign = 'center'; g.fillText('Tag', cx - R * .55, cy + 8); g.fillStyle = 'rgba(200,210,255,.8)'; g.fillText('Nacht', cx + R * .55, cy + 8);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fill(); g.font = '600 15px Nunito,sans-serif'; g.fillText('Nordpol', cx, cy + 24);
      arrowArc(g, cx, cy, R + 22, -.6, .6, '#4fe0d0'); g.fillStyle = '#4fe0d0'; g.font = '700 15px Nunito,sans-serif'; g.fillText('Drehrichtung', cx + R + 10, cy - 70);
      const mx = cx + Math.cos(s.th) * R * .82, my = cy - Math.sin(s.th) * R * .82;
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(mx, my); g.stroke(); chFlag(g, mx, my, 13);
      if (s.showTime) { const hr = ((s.th - Math.PI) / TAU * 24 + 12 + 48) % 24; g.fillStyle = '#ffc93c'; g.font = '700 22px Fredoka,sans-serif'; g.textAlign = 'left'; g.fillText(`In der Schweiz: ${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor(hr % 1 * 60)).padStart(2, '0')} Uhr`, 20, 34); }
    },
    drag(s, x, y, p) { const cx = 450, cy = LH / 2; const a = Math.atan2(-(y - cy), x - cx); if (p.a != null) s.th += wrapA(a - p.a); p.a = a; },
    btns: [['−1 Std', s => { s.th -= TAU / 24; }], ['+1 Std', s => { s.th += TAU / 24; }]],
    info(s) { const c = Math.cos(s.th); return c < -.08 ? '🇨🇭 liegt auf der <b>Tagseite</b>.' : c > .08 ? '🇨🇭 liegt auf der <b>Nachtseite</b>.' : '🇨🇭 liegt genau an der Grenze zwischen Tag und Nacht.'; },
    tasks: [
      { t: 'Drehe die Erde so, dass es in der Schweiz <b>Mittag</b> ist (die Sonne steht am höchsten).', ok: s => near0(s.th, Math.PI, .35), hint: s => 'Am Mittag zeigt die Schweiz genau zur Sonne hin.' },
      { t: 'Jetzt ist es <b>Mitternacht</b> in der Schweiz.', ok: s => near0(s.th, 0, .35), hint: s => 'Um Mitternacht ist die Schweiz am weitesten von der Sonne weggedreht.' },
      { t: 'Stelle den <b>Sonnenaufgang</b> ein: Die Sonne geht in der Schweiz gerade auf.', ok: s => near0(s.th, Math.PI / 2, .32), hint: s => near0(s.th, -Math.PI / 2, .4) ? 'Das ist der Sonnenuntergang! Die Erde dreht in Pfeilrichtung. Wo kommt die Schweiz aus der Nacht in den Tag?' : 'Die Erde dreht sich in Pfeilrichtung. Wo kommt die Schweiz gerade aus der Nacht in den Tag?' }
    ],
    after: s => { s.showTime = true; },
    qs: () => [FR.find(q => q.q.startsWith('Warum gibt es Tag und Nacht')), FR.find(q => q.q.startsWith('Wo geht die Sonne')), { q: 'Wie lange dauert eine ganze Drehung der Erde um sich selbst?', a: ['24 Stunden', '12 Stunden', '1 Woche', '365 Tage'], w: 'In 24 Stunden dreht sich die Erde einmal um sich selbst. Das ist ein Tag mit Tag und Nacht.' }]
  },
  mond: {
    start: { al: 2.3 },
    intro: 'Du schaust von oben auf Erde und Mond. Die Sonne scheint von links, sie beleuchtet immer die linke Hälfte des Mondes. Ziehe den Mond auf seiner Bahn. Rechts siehst du, wie der Mond von der Schweiz aus aussieht.',
    draw(g, s) {
      bgStars(g); const cx = 250, cy = LH / 2, R = 150;
      g.strokeStyle = 'rgba(255,220,120,.4)'; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(10, cy + i * 48); g.lineTo(60, cy + i * 48); g.stroke(); g.beginPath(); g.moveTo(60, cy + i * 48); g.lineTo(52, cy + i * 48 - 5); g.lineTo(52, cy + i * 48 + 5); g.fillStyle = 'rgba(255,220,120,.6)'; g.fill(); }
      g.fillStyle = '#ffc93c'; g.font = '700 14px Nunito,sans-serif'; g.textAlign = 'left'; g.fillText('Sonnenlicht', 8, 24);
      g.strokeStyle = 'rgba(185,195,242,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
      arrowArc(g, cx, cy, R + 18, -2.5, -1.9, '#4fe0d0');
      g.fillStyle = '#10204a'; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.fill(); g.fillStyle = '#3f8fe0'; g.beginPath(); g.arc(cx, cy, 30, Math.PI / 2, Math.PI * 1.5); g.fill();
      g.fillStyle = '#fff'; g.font = '700 15px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText('Erde', cx, cy + 50);
      const mx = cx + Math.cos(s.al) * R, my = cy - Math.sin(s.al) * R;
      g.fillStyle = '#2a2d3c'; g.beginPath(); g.arc(mx, my, 18, 0, TAU); g.fill(); g.fillStyle = '#f4f1e2'; g.beginPath(); g.arc(mx, my, 18, Math.PI / 2, Math.PI * 1.5); g.fill();
      g.strokeStyle = '#ffc93c'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(mx, my, 26, 0, TAU); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#fff'; g.fillText('Mond', mx, my - 30);
      // Ansicht von der Erde
      g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 470, 60, 230, 300, 22); g.fill();
      g.fillStyle = '#b9c3f2'; g.font = '700 16px Nunito,sans-serif'; g.fillText('So sehen wir den Mond', 585, 92);
      const E = wrapA(s.al - Math.PI); phaseDisk(g, 585, 215, 78, (E + TAU) % TAU);
      if (s.name) { g.fillStyle = '#ffc93c'; g.font = '700 20px Fredoka,sans-serif'; g.fillText(phaseName(s.al), 585, 335); }
    },
    drag(s, x, y) { const cx = 250, cy = LH / 2; if (x < 460) s.al = Math.atan2(-(y - cy), x - cx); },
    btns: [['◀ Mond zurück', s => { s.al -= TAU / 16; }], ['Mond weiter ▶', s => { s.al += TAU / 16; }]],
    info(s) { const E = (wrapA(s.al - Math.PI) + TAU) % TAU; return `Beleuchtet sichtbar: <b>${Math.round((1 - Math.cos(E)) / 2 * 100)} %</b>`; },
    tasks: [
      { t: 'Stelle den Mond so, dass wir <b>Vollmond</b> sehen.', ok: s => near0(s.al, 0, .3), hint: s => 'Bei Vollmond sehen wir die ganze beleuchtete Hälfte. Wo muss der Mond dafür stehen?' },
      { t: 'Jetzt <b>Neumond</b>: Wir sehen den Mond fast gar nicht.', ok: s => near0(s.al, Math.PI, .3), hint: s => 'Bei Neumond ist die beleuchtete Seite ganz von uns weggedreht. Der Mond steht dann zwischen Erde und Sonne.' },
      { t: 'Stelle einen <b>zunehmenden Halbmond</b> ein: Die rechte Hälfte ist hell.', ok: s => near0(s.al, -Math.PI / 2, .3), hint: s => near0(s.al, Math.PI / 2, .4) ? 'Das ist der abnehmende Halbmond: Hier ist die linke Hälfte hell. Probiere die andere Seite der Bahn.' : 'Schau rechts auf das Bild: Die rechte Hälfte soll genau zur Hälfte hell sein.' }
    ],
    after: s => { s.name = true; },
    qs: () => [FR.find(q => q.q.startsWith('Wann sehen wir Vollmond')), { q: 'Warum sehen wir den Mond in verschiedenen Formen (Mondphasen)?', a: ['Wir sehen je nach Stellung einen anderen Teil seiner beleuchteten Hälfte', 'Die Erde wirft ihren Schatten auf den Mond', 'Der Mond schrumpft und wächst', 'Wolken verdecken einen Teil des Mondes'], w: 'Die Sonne beleuchtet immer eine Hälfte des Mondes. Während er um die Erde kreist, sehen wir mal mehr, mal weniger davon. Der Erdschatten ist nur bei einer Mondfinsternis im Spiel.' }, { q: 'Wie lange dauert es ungefähr von einem Vollmond zum nächsten?', a: ['Etwa einen Monat', 'Einen Tag', 'Ein Jahr', 'Eine Stunde'], w: 'Etwa 29,5 Tage. Daher kommt das Wort «Monat».' }]
  },
  jahr: {
    start: { m: .4 },
    slider: true,
    intro: 'Die Erde kreist in einem Jahr um die Sonne. Ihre <b>Achse ist schief</b> und zeigt immer in die gleiche Richtung. Ziehe die Erde auf ihrer Bahn oder benutze den Regler. Beobachte die Tageslänge in der Schweiz.',
    draw(g, s) {
      bgStars(g); const cx = LW / 2, cy = LH / 2 + 20, rx = 260, ry = 120; sunAt(g, cx, cy, 34);
      g.strokeStyle = 'rgba(185,195,242,.4)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke();
      const be = beta(s.m), ex = cx + rx * Math.cos(be), ey = cy - ry * Math.sin(be), r = 30;
      for (const [mm, tx] of [[5.67, 'Juni'], [11.67, 'Dezember'], [2.65, 'März'], [8.75, 'September']]) { const b2 = beta(mm); g.fillStyle = 'rgba(185,195,242,.55)'; g.font = '600 14px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(tx, cx + (rx + 40) * Math.cos(b2), cy - (ry + 26) * Math.sin(b2) + 5); }
      const d = Math.atan2(cy - ey, cx - ex);
      g.fillStyle = '#10204a'; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fill(); g.fillStyle = '#3f8fe0'; g.beginPath(); g.arc(ex, ey, r, d - Math.PI / 2, d + Math.PI / 2); g.fill();
      const t = 23.5 * Math.PI / 180, ax = Math.sin(t), ay = -Math.cos(t);
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(ex - ax * r * 1.6, ey - ay * r * 1.6); g.lineTo(ex + ax * r * 1.6, ey + ay * r * 1.6); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 14px Nunito,sans-serif'; g.fillText('N', ex + ax * r * 1.95, ey + ay * r * 1.95 + 5);
      chFlag(g, ex + ax * r * .7 + (Math.cos(d) > 0 ? 6 : -6), ey + ay * r * .7, 7);
      const L = dayLen(s.m), elev = sunElev(s.m), day = Math.min(30, Math.floor((s.m % 1) * 30) + 1);
      g.textAlign = 'left'; g.fillStyle = '#ffc93c'; g.font = '700 22px Fredoka,sans-serif'; g.fillText(`${day}. ${MONATE[Math.floor(s.m) % 12]}`, 18, 32);
      g.fillStyle = '#f6f7ff'; g.font = '700 16px Nunito,sans-serif'; g.fillText(`Tag in der Schweiz: ${Math.floor(L)} h ${String(Math.round(L % 1 * 60) % 60).padStart(2, '0')} min`, 18, 58);
      g.fillText(`Sonne am Mittag: ${Math.round(elev)}° hoch`, 18, 80);
      g.fillStyle = '#b9c3f2'; g.font = '600 14px Nunito,sans-serif'; g.fillText(`Abstand zur Sonne: ${(149.6 - 2.5 * Math.cos((s.m - .1) / 12 * TAU)).toFixed(1)} Mio km`, 18, LH - 16);
      // Tagesbalken
      g.fillStyle = '#10204a'; g.fillRect(LW - 250, 22, 230, 18); g.fillStyle = '#ffc93c'; g.fillRect(LW - 250 + (12 - L / 2) / 24 * 230, 22, L / 24 * 230, 18);
      g.fillStyle = '#b9c3f2'; g.font = '600 12px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText('0 Uhr', LW - 250, 56); g.fillText('12 Uhr', LW - 135, 56); g.fillText('24 Uhr', LW - 20, 56);
    },
    drag(s, x, y) { const cx = LW / 2, cy = LH / 2 + 20; const be = Math.atan2(-(y - cy) / 120, (x - cx) / 260); s.m = (((be + TAU) % TAU) / TAU * 12 - .3 + 12) % 12; },
    info(s) { const L = dayLen(s.m); return L > 14 ? 'Lange Tage, die Sonne steht hoch: Es ist warm.' : L < 10 ? 'Kurze Tage, die Sonne steht tief: Es ist kalt.' : 'Tag und Nacht sind ungefähr gleich lang.'; },
    tasks: [
      { t: 'Finde den Tag mit dem <b>längsten Tag</b> des Jahres in der Schweiz.', ok: s => dayLen(s.m) > 15.65, hint: s => 'Beobachte die Tageslänge, während du die Erde bewegst. Wann ist sie am grössten?' },
      { t: 'Finde jetzt den <b>kürzesten Tag</b> des Jahres.', ok: s => dayLen(s.m) < 8.35, hint: s => 'Wann zeigt der Nordpol von der Sonne weg?' },
      { t: 'Finde den <b>Frühlingsanfang</b>: Tag und Nacht sind gleich lang (12 Stunden).', ok: s => Math.abs(dayLen(s.m) - 12) < .3 && s.m > 1.5 && s.m < 4.5, hint: s => Math.abs(dayLen(s.m) - 12) < .4 ? 'Tag und Nacht sind gleich lang, aber das ist der Herbstanfang. Der Frühling kommt nach dem Winter!' : 'Der Frühling liegt zwischen dem kürzesten und dem längsten Tag.' }
    ],
    qs: () => [FR.find(q => q.q.startsWith('Warum gibt es bei uns Jahreszeiten')), { q: 'Im Januar ist die Erde der Sonne sogar am nächsten. Warum ist es trotzdem kalt?', a: ['Die Sonne steht tief und die Tage sind kurz', 'Die Sonne leuchtet im Januar schwächer', 'Der Mond verdeckt die Sonne', 'Weil es im Januar immer schneit'], w: 'Der Abstand ändert sich nur wenig. Wichtig ist die schiefe Erdachse: Im Winter treffen die Sonnenstrahlen flach auf uns und die Tage sind kurz.' }, { q: 'Wenn bei uns in der Schweiz Sommer ist, was ist dann in Australien?', a: ['Winter', 'Auch Sommer', 'Frühling', 'Es gibt dort keine Jahreszeiten'], w: 'Australien liegt auf der Südhalbkugel. Wenn der Nordpol zur Sonne geneigt ist, ist der Südpol von ihr weggeneigt.' }]
  }
};
const beta = m => (m + .3) / 12 * TAU;
const dayLen = m => 12 - 3.8 * Math.cos(beta(m));
const sunElev = m => 43 - 23.5 * Math.cos(beta(m));
function phaseName(al) {
  const E = (wrapA(al - Math.PI) + TAU) % TAU, d = E / TAU * 8; const i = Math.round(d) % 8;
  return ['Neumond', 'zunehmende Sichel', 'zunehmender Halbmond', 'zunehmender Dreiviertelmond', 'Vollmond', 'abnehmender Dreiviertelmond', 'abnehmender Halbmond', 'abnehmende Sichel'][i];
}
let LAB = null;
function openLab(id) {
  const L = LABDEF[id], X = LABS.find(x => x.id === id);
  LAB = { id, L, s: Object.assign({}, L.start), step: 0, p: {} };
  panel(`<button class="sec x">✕</button><h2>🔬 Labor: ${X.icon} ${X.n}</h2><p class="sm" style="margin:6px 0 10px">${L.intro}</p>
  <div class="lab two"><div><canvas id="lCv" width="${LW}" height="${LH}"></canvas>${L.slider ? `<input type="range" id="lRange" min="0" max="11.99" step="0.01" value="${LAB.s.m}">` : ''}</div>
  <div class="col"><div class="stepdots" id="lDots"></div><div class="task" id="lTask"></div><div class="info" id="lInfo"></div><div class="row">${(L.btns || []).map((b, i) => `<button class="sec" data-lb="${i}">${b[0]}</button>`).join('')}</div><div class="row"><button id="lCheck">✔ Prüfen</button></div><div class="fb" id="lFb"></div></div></div>`);
  const cv = $('#lCv');
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LW, (e.clientY - r.top) / r.height * LH]; };
  let down = false;
  cv.addEventListener('pointerdown', e => { down = true; LAB.p = {}; try { cv.setPointerCapture(e.pointerId); } catch (er) { } const [x, y] = pos(e); L.drag(LAB.s, x, y, LAB.p); labDraw(); });
  cv.addEventListener('pointermove', e => { if (!down) return; const [x, y] = pos(e); L.drag(LAB.s, x, y, LAB.p); labDraw(); });
  const up = () => { down = false; LAB && (LAB.p = {}); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#pCard').querySelectorAll('[data-lb]').forEach(b => b.onclick = () => { sClick(); L.btns[+b.dataset.lb][1](LAB.s); labDraw(); });
  if ($('#lRange')) $('#lRange').oninput = e => { LAB.s.m = +e.target.value; labDraw(true); };
  $('#lCheck').onclick = labCheck;
  labStep();
}
function labDraw(fromRange) {
  if (!LAB) return; const cv = $('#lCv'); if (!cv) return; LAB.L.draw(cv.getContext('2d'), LAB.s);
  $('#lInfo').innerHTML = LAB.L.info(LAB.s); if (!fromRange && $('#lRange')) $('#lRange').value = LAB.s.m;
}
function labStep() {
  const { L, step } = LAB; $('#lDots').innerHTML = L.tasks.map((_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('');
  $('#lTask').innerHTML = step < L.tasks.length ? `<b>Auftrag ${step + 1}:</b> ${L.tasks[step].t}` : '<b>Alle Aufträge erledigt!</b>';
  $('#lFb').textContent = ''; labDraw();
}
function labCheck() {
  const { L, s } = LAB, t = L.tasks[LAB.step]; if (!t) return;
  if (t.ok(s)) {
    sOk(); LAB.step++; $('#lFb').className = 'fb ok'; $('#lFb').textContent = praise();
    if (LAB.step >= L.tasks.length) {
      if (L.after) L.after(s); labStep(); $('#lFb').className = 'fb ok'; $('#lFb').textContent = 'Super! Jetzt noch drei Fragen.';
      $('#lCheck').textContent = '🧠 Zu den Fragen'; $('#lCheck').onclick = () => labQuiz();
    } else setTimeout(() => { if (LAB) { labStep(); $('#lFb').className = 'fb ok'; $('#lFb').textContent = praise(); } }, 500);
  } else { sBad(); $('#lFb').className = 'fb bad'; $('#lFb').textContent = t.hint(s); }
}
function labQuiz() {
  const id = LAB.id, X = LABS.find(x => x.id === id), qs = LAB.L.qs().filter(Boolean); LAB = null; showScr('panel', false); UI = null;
  startQuiz({ mode: 'lab', qs, title: `🔬 ${X.n}: Fragen`, done: ok => {
    if (doneExtra(id, `Labor «${X.n}» geschafft!`)) kiko(`Starke Forschung! Du hast das Experiment <b>${X.n}</b> geschafft und ${ok} von ${qs.length} Fragen gleich richtig beantwortet. ⭐`, [['Zur Station', openStation], ['Weiterfliegen', null, 'sec']]);
    else kiko(`${ok} von ${qs.length} Fragen gleich richtig. Gut geübt!`, [['Zur Station', openStation], ['Weiterfliegen', null, 'sec']]);
  } });
}

/* =================== Konfetti =================== */
const CF = { parts: [], cv: $('#confetti') };
function confetti() {
  const cv = CF.cv; cv.width = innerWidth; cv.height = innerHeight; const cols = ['#ffc93c', '#ff7a59', '#4fe0d0', '#7be08f', '#c77dff'];
  for (let i = 0; i < 120; i++) CF.parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, c: pick(cols), r: Math.random() * 6, life: 2.2 });
}
function tickConfetti(dt) {
  if (!CF.parts.length) return; const g = CF.cv.getContext('2d'); g.clearRect(0, 0, CF.cv.width, CF.cv.height);
  CF.parts = CF.parts.filter(p => (p.life -= dt) > 0);
  for (const p of CF.parts) { p.vy += 25 * dt; p.x += p.vx * dt * 30; p.y += p.vy * dt * 30; p.r += dt * 8; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-5, -3, 10, 6); g.restore(); }
}

/* =================== Hauptschleife =================== */
let last = performance.now(), inGame = false, hotT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now; W.t += dt;
  if (!store.still || !inGame) W.T += dt;
  placeBodies(dt); placeSonden(dt); placeKleine(dt);
  if (inGame) {
    let ix = 0, iz = 0;
    if (!UI) { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (joy.id !== null) { ix += joy.x; iz += joy.y; } }
    const il = Math.hypot(ix, iz), boost = turbo || keys.ShiftLeft || keys.ShiftRight, vmax = boost ? 30 : 12;
    let wx = 0, wz = 0;
    if (il > .08) { const m = Math.min(1, il), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx; wx = (fx * iz + rx * ix) / il * m * vmax; wz = (fz * iz + rz * ix) / il * m * vmax; }
    const acc = Math.min(1, dt * (il > .08 ? 2.6 : 2)); S.vx = lerp(S.vx, wx, acc); S.vz = lerp(S.vz, wz, acc);
    // Mitfliegen: Ohne Steuerung bleibt das Schiff bei einem nahen Himmelskörper
    let carry = null; if (il <= .08) for (const k of K) { const o = W.body[k.id]; if (k.r && Math.hypot(S.x - o.p.x, S.z - o.p.z) < reach(k) + 2) { carry = o.v; if (k.id === 'mond') break; } }
    S.x += (S.vx + (carry ? carry.x : 0)) * dt; S.z += (S.vz + (carry ? carry.z : 0)) * dt;
    // Abstand halten
    for (const k of K) {
      const o = W.body[k.id], dx = S.x - o.p.x, dz = S.z - o.p.z, d = Math.hypot(dx, dz) || .01, min = k.s + (k.id === 'sonne' ? 3.2 : 1.1);
      if (d < min) { const ux = dx / d, uz = dz / d; S.x = o.p.x + ux * min; S.z = o.p.z + uz * min; const vn = S.vx * ux + S.vz * uz; if (vn < 0) { S.vx -= vn * ux; S.vz -= vn * uz; } if (k.id === 'sonne' && W.t > hotT) { hotT = W.t + 4; toast('🔥 Zu heiss! Halte Abstand von der Sonne.'); } }
    }
    { const dx = S.x - STATION.x, dz = S.z - STATION.z, d = Math.hypot(dx, dz) || .01; if (d < 2.6) { S.x = STATION.x + dx / d * 2.6; S.z = STATION.z + dz / d * 2.6; } }
    { const d = Math.hypot(S.x, S.z); if (d > 95) { S.x *= 95 / d; S.z *= 95 / d; S.vx *= .5; S.vz *= .5; if (W.t > hotT) { hotT = W.t + 4; toast('Hier endet unsere Karte. Weiter draussen ist der Weltraum sehr leer!'); } } }
    const sp = Math.hypot(S.vx, S.vz);
    if (sp > .6) { const want = Math.atan2(S.vx, S.vz); const d = wrapA(want - S.rot); S.rot += d * Math.min(1, dt * 6); S.bank = lerp(S.bank, clamp(-d * 1.2, -.6, .6), Math.min(1, dt * 4)); } else S.bank = lerp(S.bank, 0, Math.min(1, dt * 3));
    ship.g.position.set(S.x, Math.sin(W.t * 1.6) * .12, S.z); ship.g.rotation.y = S.rot; ship.body.rotation.z = S.bank;
    const fs = .6 + sp / 30 * 1.6 + Math.random() * .2; ship.fl.scale.set(fs, fs, 1); ship.fl.material.opacity = sp > .5 ? .95 : .35;
    if (sp > 2 && !camDrag && joy.id !== null) { const d = wrapA((S.rot + Math.PI) - yaw); yaw += d * Math.min(1, dt * .9); }
    const cd = camDist * (1 + sp / 80);
    W.cam.position.set(S.x + Math.sin(yaw) * Math.cos(pitch) * cd, 1 + Math.sin(pitch) * cd, S.z + Math.cos(yaw) * Math.cos(pitch) * cd); W.cam.lookAt(S.x, .6, S.z);
    near = UI ? null : findNear(); const a = $('#act'); if (near) { a.textContent = near.txt; a.classList.add('on'); } else a.classList.remove('on');
    const tp = targetPos();
    if (tp) {
      const dx = tp.x - S.x, dz = tp.z - S.z, d = Math.hypot(dx, dz), tk = target.id ? KB[target.id] : null;
      W.beacon.visible = true; const bs = (tk ? tk.s * 2.6 + 3 : 6) * (1 + Math.sin(W.t * 3) * .08); W.beacon.scale.set(bs, bs, 1); W.beacon.position.set(tp.x, 0, tp.z); W.beacon.material.opacity = tk && tk.id === 'sonne' ? 0 : .35;
      W.arrow.visible = d > (tk ? tk.s + 6 : 7); W.arrow.position.set(S.x + dx / d * 2.4, .9, S.z + dz / d * 2.4); W.arrow.rotation.y = Math.atan2(dx, dz); W.arrow.children[0].material.opacity = .6 + Math.sin(W.t * 5) * .3;
    } else { W.beacon.visible = false; W.arrow.visible = false; }
    tickTask();
  } else {
    const a = W.t * .05; W.cam.position.set(Math.sin(a) * 70, 34, Math.cos(a) * 70); W.cam.lookAt(0, 0, 0); W.beacon.visible = false; W.arrow.visible = false;
  }
  W.belt.rotation.y += dt * .01; W.stRing.rotation.z += dt * .4; W.stLight.material.opacity = .5 + Math.sin(W.t * 4) * .4;
  W.sky.position.copy(W.cam.position);
  if (W.sunMat) W.sunMat.uniforms.t.value = W.t; if (W.stars) W.stars.material.uniforms.t.value = W.t; if (W.korona) W.korona.material.rotation = W.t * .02;
  if (W.body.erde && W.body.erde.wolken) W.body.erde.wolken.rotation.y += dt * .03;
  tickConfetti(dt); gfxWatch(dt);
  renderFrame();
}

/* =================== Panels =================== */
function panel(html) { UI = 'panel'; $('#pCard').innerHTML = html; showScr('panel', true); $('#pCard').scrollTop = 0; const x = $('#pCard .x'); if (x) x.onclick = () => { sClick(); closePanel(); }; }
function closePanel() { LAB = null; stopScan(); showScr('panel', false); UI = null; if (!inGame) showScr('title', true); }
function bodyState(k) { if (!on(k.id)) return '🔒 nicht freigegeben'; const b = B(k.id); if (!b) return 'noch nicht erforscht'; return passed(k.id) ? `⭐ Quiz ${b.best}/${QN}` : `📖 gelesen · Quiz ${b.best}/${QN}`; }
function openLog() {
  sClick();
  let h = `<button class="sec x">✕</button><h2>📒 Mein Logbuch</h2><p class="mut sm">Hier steht alles, was du erforscht hast. Tippe auf einen Eintrag, um den Steckbrief nochmals zu lesen.</p><div class="grid">`;
  h += K.map(k => `<button data-l="${k.id}" class="${B(k.id) ? '' : 'off'}"><span class="n">${k.icon} ${k.n}</span><span class="sm">${bodyState(k)}</span></button>`).join('') + '</div>';
  const xs = EXTRA.filter(x => on(x.id)); if (xs.length) h += `<div class="unitH">Missionen und Labor</div><div class="grid">${xs.map(x => `<button class="${doneX(x.id) ? '' : 'off'}" style="pointer-events:none"><span class="n">${x.icon} ${x.n}</span><span class="sm">${doneX(x.id) ? '⭐ geschafft' : 'noch offen'}</span></button>`).join('')}</div>`;
  h += `<p>⭐ ${totalStars()} Sterne · 🔭 ${logCount()} von ${NB} erforscht · 🌑 ${KL.filter(o => store.kl && store.kl[o.id]).length} von ${KL.length} Monden und Zwergplaneten besucht · ☄️ Rekord ${store.rec || 0}</p>`;
  panel(h);
  $('#pCard').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const id = b.dataset.l; if (!B(id)) { toast('Fliege zuerst hin und erforsche ihn!'); return; } showScr('panel', false); openSteck(id, true); });
}
function openMap() {
  sClick();
  let h = `<button class="sec x">✕</button><h2>🗺️ Sternenkarte</h2><p class="mut sm">Tippe auf ein Ziel. Der Autopilot bringt dich hin.</p><div class="row"><button class="te" id="mSt">🛰️ Zur Raumstation</button></div><div class="unitH">Himmelskörper</div><div class="grid">`;
  h += K.map(k => `<button data-g="${k.id}" class="${on(k.id) ? '' : 'off'}"><span class="n">${k.icon} ${k.n}</span><span class="sm">${bodyState(k)}</span></button>`).join('') + '</div>';
  h += `<div class="unitH">🛰️ Raumfahrt (nur Infos)</div><div class="grid">${SO.map(o => `<button data-so="${o.id}"><span class="n">${o.icon} ${o.n}</span><span class="sm">${o.steck[0][1]}</span></button>`).join('')}</div>`;
  h += `<div class="unitH">🌑 Monde und Zwergplaneten (nur Infos)</div><div class="grid">${KL.map(o => `<button data-kl="${o.id}"><span class="n">${o.icon} ${o.n}</span><span class="sm">${o.art}${store.kl && store.kl[o.id] ? ' · ✔ besucht' : ''}</span></button>`).join('')}</div>`;
  h += `<p class="sm mut">Achtung: Im Spiel sind Grössen und Abstände nicht echt. Wäre die Sonne ein Fussball, wäre die Erde ein Pfefferkorn 25 Meter daneben.</p>`;
  panel(h);
  $('#mSt').onclick = () => { jump(STATION.x, STATION.z + 5, STATION); };
  $('#pCard').querySelectorAll('[data-kl]').forEach(b => b.onclick = () => {
    const o = KLB[b.dataset.kl], p = o.p || { x: 0, z: 0 };
    if (o.um) { const c = W.body[o.um].p, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; jump(p.x + dx / d * 1.5, p.z + dz / d * 1.5, p); }
    else { const d = Math.hypot(p.x, p.z) || 1, f = Math.min(94, d + 1.5) / d; jump(p.x * f, p.z * f, p); }
  });
  $('#pCard').querySelectorAll('[data-so]').forEach(b => b.onclick = () => { const o = SOB[b.dataset.so], p = o.p || { x: 0, z: 0 }, d = Math.hypot(p.x, p.z) || 1, f = Math.min(94, d + 1.4) / d; jump(p.x * f, p.z * f, p); });
  $('#pCard').querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    const k = KB[b.dataset.g]; if (!on(k.id)) { toast('Dieses Ziel hat deine Lehrperson noch nicht freigegeben.'); return; }
    const p = W.body[k.id].p, d = Math.hypot(p.x, p.z) || 1, off = k.s + (k.id === 'sonne' ? 7 : 2.8);
    const ux = k.id === 'sonne' ? 0 : p.x / d, uz = k.id === 'sonne' ? 1 : p.z / d;
    // Bei Monden und kleinen Körpern seitlich anfliegen, damit die Erde nicht im Weg ist
    const sx = k.id === 'mond' ? -uz : ux, sz = k.id === 'mond' ? ux : uz;
    jump(p.x + sx * off, p.z + sz * off, p);
  });
}
function jump(x, z, look) { S.x = x; S.z = z; S.vx = S.vz = 0; yaw = Math.atan2(x - look.x, z - look.z); closePanel(); sScan(); }
function qrSvg(t) { if (typeof qrcode !== 'function' || !t) return ''; try { const q = qrcode(0, t.length > 300 ? 'L' : 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { return ''; } }
let PREV = null;
function shipPreviews() { // kleine 3D-Vorschau jedes Raumschiffs, einmal gezeichnet und zwischengespeichert
  try {
    if (!PREV) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(240, 160, false);
      const sc = new THREE.Scene(); sc.add(new THREE.AmbientLight('#8890b0', .9)); const dl = new THREE.DirectionalLight('#ffffff', .9); dl.position.set(3, 5, 4); sc.add(dl);
      const cam = new THREE.PerspectiveCamera(32, 1.5, .1, 50); cam.position.set(4.2, 3.2, 4.2); cam.lookAt(0, 0, 0);
      PREV = { r, sc, cam, img: {} };
    }
    const c = (SHIPS[store.ship] || SHIPS[0]).c;
    document.querySelectorAll('[data-prev]').forEach(cv => {
      const i = +cv.dataset.prev, key = i + c;
      if (!PREV.img[key]) { MATKIT = 'vorschau'; const m = makeShipMesh(c, TYPEN[i].id); MATKIT = 'welt'; m.g.rotation.y = -.5; m.fl.visible = false; PREV.sc.add(m.g); PREV.r.render(PREV.sc, PREV.cam); PREV.sc.remove(m.g); const k = document.createElement('canvas'); k.width = 240; k.height = 160; k.getContext('2d').drawImage(PREV.r.domElement, 0, 0); PREV.img[key] = k; }
      cv.getContext('2d').drawImage(PREV.img[key], 0, 0);
    });
  } catch (e) { }
}
function openMenu(tab) {
  sClick(); tab = tab || 'ich';
  const tabs = [['ich', '🙂 Ich'], ['code', '📤 Code für die Lehrperson'], ['klasse', '🔑 Klassen-Code'], ['opt', '⚙️ Einstellungen']];
  let h = `<button class="sec x">✕</button><h2>Menü</h2><div class="row" style="margin:10px 0">${tabs.map(([k, t]) => `<button class="${k === tab ? 'co' : 'sec'}" data-tab="${k}">${t}</button>`).join('')}</div>`;
  if (tab === 'ich') {
    const ts = totalStars();
    h += `<div class="col"><label>Name<input id="mName" maxlength="20" value="${esc(store.name)}"></label><div><b>Dein Raumschiff:</b></div><div class="typen">${TYPEN.map((T, i) => `<button data-typ="${i}" class="sec ${i === (store.typ || 0) ? 'cur' : ''}"><canvas width="240" height="160" data-prev="${i}"></canvas><span class="n">${T.n}</span><span class="sm">${T.t}</span></button>`).join('')}</div><div><b>Farbe:</b> Tippe eine Farbe an.</div><div class="looks">` +
      SHIPS.map((L, i) => `<button data-look="${i}" class="${i === store.ship ? 'cur' : ''}" ${ts >= L.at ? '' : 'disabled'} style="background:${L.c};color:#101530">${ts >= L.at ? L.n : '🔒 ' + L.at + '⭐'}</button>`).join('') + `</div><p class="sm mut" style="margin:0">${(() => { const nx = SHIPS.find(L => L.at > ts); return nx ? `Neue Farben verdienst du mit Sternen. Du hast ${ts} ⭐. Noch <b>${nx.at - ts} ⭐</b> bis zur Farbe «${nx.n}». Sterne gibt es für Quiz, Missionen, Labor und Forscherposten.` : 'Du hast alle Farben freigespielt! 🎉'; })()}</p><p>⭐ ${ts} Sterne · 🔭 ${logCount()} erforscht · ☄️ Rekord ${store.rec || 0}</p><button class="sec" id="mHelp">Wie geht das Spiel?</button></div>`;
  } else if (tab === 'code') {
    const c = myCode(); h += `<p>Zeige diesen Code deiner Lehrperson. Sie sieht dann, was du schon erforscht hast.</p><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(c)}</div><div style="flex:1;min-width:200px"><div class="code" id="mCode">${esc(c)}</div><div class="row" style="margin-top:8px"><button id="mCopy">Kopieren</button></div></div></div>`;
  } else if (tab === 'klasse') {
    const c = cls(), list = K.filter(k => c.mask & (1 << k.i)).map(k => k.n).concat(EXTRA.filter(x => c.mask & (1 << bitOf(x.id))).map(x => x.n));
    h += `<p>Im Moment offen: <b>${list.join(', ')}</b>${expert() ? ' · mit Expertenfragen' : ''}</p><p>Hat dir deine Lehrperson einen Klassen-Code gegeben? Tippe ihn hier ein:</p><div class="row"><input id="mCls" placeholder="SO-…" style="flex:1;min-width:160px"><button id="mClsOk">Übernehmen</button></div><div class="fb" id="mClsFb"></div>`;
  } else {
    h += `<div class="col"><label class="chk"><input type="checkbox" id="oTon" ${store.ton ? 'checked' : ''}> Töne</label><label class="chk"><input type="checkbox" id="oStill" ${store.still ? '' : 'checked'}> Planeten kreisen um die Sonne</label><label class="chk">Grafik: <select id="oGq" style="font:inherit;padding:6px 10px;border-radius:10px;margin-left:8px">${[['auto', 'Automatisch (empfohlen)'], ['hoch', 'Hoch (mit Leuchten)'], ['mittel', 'Mittel (für Tablet und Handy)'], ['einfach', 'Einfach (für langsame Geräte)']].map(([v, t]) => `<option value="${v}" ${gqPref() === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="sm mut">Im Moment: ${GQ.stufe}${GQ.bloom ? ' mit Leuchten' : ''}. Eine Änderung lädt das Spiel neu, dein Spielstand bleibt.</span><button class="co" id="oReset">Spielstand löschen und neu beginnen</button></div>`;
  }
  panel(h);
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openMenu(b.dataset.tab));
  if (tab === 'ich') {
    $('#mName').oninput = e => { store.name = e.target.value.trim().slice(0, 20); save(); };
    $('#pCard').querySelectorAll('[data-look]').forEach(b => b.onclick = () => { store.ship = +b.dataset.look; save(); makeShip(); openMenu('ich'); });
    $('#pCard').querySelectorAll('[data-typ]').forEach(b => b.onclick = () => { store.typ = +b.dataset.typ; save(); makeShip(); openMenu('ich'); });
    shipPreviews();
    $('#mHelp').onclick = () => { closePanel(); helpGame(); };
  }
  if (tab === 'code') $('#mCopy').onclick = () => { copy($('#mCode').textContent); toast('Kopiert!'); };
  if (tab === 'klasse') $('#mClsOk').onclick = () => { const r = readCls($('#mCls').value); if (!r) { $('#mClsFb').className = 'fb bad'; $('#mClsFb').textContent = 'Dieser Code stimmt nicht. Prüfe ihn nochmals.'; return; } applyCls(r); $('#mClsFb').className = 'fb ok'; $('#mClsFb').textContent = 'Übernommen!'; setTimeout(() => openMenu('klasse'), 700); };
  if (tab === 'opt') {
    $('#oTon').onchange = e => { store.ton = e.target.checked; save(); };
    $('#oStill').onchange = e => { store.still = !e.target.checked; save(); };
    $('#oGq').onchange = e => { store.gq = e.target.value; store.spar = null; store.gqDown = 0; save(); location.reload(); };
    $('#oReset').onclick = () => say('Neu beginnen?', '⚠️', 'Alle Sterne, das Logbuch und dein Lernstand werden gelöscht. Der Klassen-Code bleibt.', [['Ja, löschen', () => { const c = store.cls, sp = store.spar, gq = store.gq; localStorage.removeItem(KEY); store = fresh(); store.cls = c; store.spar = sp; if (gq) store.gq = gq; save(); location.reload(); }, 'co'], ['Abbrechen', null, 'sec']]);
  }
}
function copy(t) { try { navigator.clipboard.writeText(t); } catch (e) { } }
function applyCls(r) { store.cls = r; save(); if (W.scene) { updBodies(); hud(); } titleInfo(); }

/* =================== Lehrperson =================== */
function openTeacher(tab) {
  sClick(); tab = tab || 'set'; showScr('title', false);
  let h = `<button class="sec x">✕</button><h2>👩‍🏫 Für die Lehrperson</h2><div class="row" style="margin:10px 0"><button class="${tab === 'set' ? 'co' : 'sec'}" data-tab="set">Inhalte freigeben</button><button class="${tab === 'cls' ? 'co' : 'sec'}" data-tab="cls">Klassenübersicht</button><button class="${tab === 'info' ? 'co' : 'sec'}" data-tab="info">So funktioniert es</button></div>`;
  if (tab === 'set') {
    const box = (bit, t) => `<label class="chk"><input type="checkbox" data-r="${bit}" ${teach.mask & (1 << bit) ? 'checked' : ''}>${t}</label>`;
    h += `<p class="sm mut">Wähle, was die Kinder erforschen sollen. Daraus entsteht ein Link, ein QR-Code und ein Klassen-Code. Die Kinder öffnen den Link einmal (oder tippen den Code im Menü ein). Nicht freigegebene Himmelskörper sind im Spiel sichtbar, aber gesperrt.</p>
    <div class="unitH">Himmelskörper <button class="sec" data-all="b" style="min-height:34px;padding:4px 10px;font-size:14px">alle</button> <button class="sec" data-none="b" style="min-height:34px;padding:4px 10px;font-size:14px">keine</button></div><div class="chks">${K.map(k => box(k.i, k.icon + ' ' + k.n)).join('')}</div>
    <div class="unitH">Labor</div><div class="chks">${LABS.map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Missionen und Bilder-Quiz</div><div class="chks">${MISS.concat(NEU).map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Forscherposten (Themen aus dem Forscherheft)</div><div class="chks">${THEMEN.map(x => box(bitOf(x.id), x.icon + ' ' + x.n)).join('')}</div>
    <div class="unitH">Schwierigkeit</div>
    <label class="chk"><input type="checkbox" id="fE" ${teach.fl.includes('E') ? 'checked' : ''}> Expertenfragen dazunehmen (mehr Zahlen und Fachbegriffe, z. B. Umlaufzeiten, Titan, Ganymed)</label>
    <div id="tOut"></div>`;
  } else if (tab === 'cls') {
    h += `<p class="sm mut">Die Kinder zeigen im Menü unter «Code für die Lehrperson» ihren Punkte-Code (SP1.…). Füge die Codes hier ein, einen pro Zeile, scanne den QR-Code oder lies Screenshots ein (Knopf «Screenshot einfügen», Bild hierher ziehen oder mit Ctrl+V / Cmd+V einfügen). Die Übersicht bleibt auf diesem Gerät gespeichert. Neuere Codes desselben Kindes ersetzen ältere.</p>
    <textarea id="tCodes" rows="3" placeholder="SP1.…"></textarea><div class="row" style="margin-top:8px"><button id="tAdd">Einlesen</button><button class="sec" id="tScan">📷 QR scannen</button><button class="sec" id="tBild">🖼️ Screenshot einfügen</button><button class="sec" id="tClear">Übersicht leeren</button></div><div class="fb" id="tFb2"></div><video id="scVid" playsinline muted></video><div class="tscroll" id="tTable"></div>`;
  } else {
    h += `<div class="col" style="font-weight:600">
    <p><b>Ziel (Lehrplan 21, NMG Zyklus 2):</b> Die Kinder kennen Sonne, Planeten und Mond, ordnen die Planeten nach Abstand und Grösse, unterscheiden Gesteinsplaneten, Gasriesen und Eisriesen und erklären Tag und Nacht, Mondphasen und Jahreszeiten mit einem Modell. Die Inhalte folgen dem Forscherheft «Unser Sonnensystem», dem Begleitdossier und dem Planeten-Reisepass: Die Steckbriefe enthalten die Werte aus den Lösungen des Reisepasses.</p>
    <p><b>Erforschen:</b> Die Kinder fliegen mit einem Raumschiff zu einem Himmelskörper und lesen den Steckbrief (Daten und drei Fakten). Danach folgt ein Quiz mit ${QN} Fragen. Mit ${PASS} richtigen Antworten beim ersten Versuch gibt es einen Stern. Beim ersten Fehler dürfen sie nochmals wählen, beim zweiten erklärt das Spiel die Lösung. Fragen, die oft falsch sind, kommen öfter.</p>
    <p><b>Raumstation:</b> Drei Missionen (Planeten nach Abstand ordnen, nach Grösse ordnen, Gesteinsplanet, Gasriese oder Eisriese) und drei Labor-Experimente: Tag und Nacht (Erde drehen), Mondphasen (Mond auf seiner Bahn verschieben) und Jahreszeiten (Erde um die Sonne bewegen, Tageslänge beobachten). Danach je drei Fragen, auch zu typischen Fehlvorstellungen (z. B. Jahreszeiten wegen des Abstands, Mondphasen wegen des Erdschattens). Dazu vier Forscherposten mit Infokarte und Quiz zu den übrigen Themen des Forscherhefts: Leben im All (Level 4), Finsternisse und Gezeiten (Level 5), Raumfahrt (Level 6, mit Schweizer Raumfahrt) und Lichtjahre und Galaxie (Station E, mit den Planetenregeln von 2006). Im Kometen-Quiz beantworten die Kinder 60 Sekunden lang gemischte Fragen, darunter auch Bildfragen.</p>
    <p><b>Monde und Zwergplaneten:</b> Im All kreisen 12 Monde (z. B. Io, Europa, Ganymed, Titan, Triton, Charon) und die Zwergplaneten Ceres, Haumea, Makemake und Eris, je mit Infokarte. Die Mission in der Station hat zwei Teile: 8 Monde und Zwergplaneten zuordnen (höchstens 2 Fehler) und 4 Fragen (3 richtig).</p>
    <p><b>Bilder-Quiz:</b> ${BILD_N} Fragen mit Bildern: Planeten an der Oberfläche erkennen, Planetenfamilie bestimmen, Platz ab Sonne, Mondphase benennen, Sonnen- oder Mondfinsternis erkennen und Grösse im Vergleich zur Erde. Mit ${BILD_PASS} richtigen gibt es einen Stern. Die Bilder werden jedes Mal neu zusammengestellt.</p>
    <p><b>Modell:</b> Grössen und Abstände sind im Spiel stark verkleinert. Das Spiel sagt das den Kindern und bietet eine Frage dazu an (Expertenfragen). Ein guter Anlass für ein Massstabsmodell auf dem Pausenplatz.</p>
    <p><b>Datenschutz:</b> Alles bleibt im Browser des Kindes. Es gibt keinen Server und keine Anmeldung. Die Lehrperson sieht den Stand nur über den Punkte-Code, den das Kind zeigt.</p></div>`;
  }
  panel(h);
  $('#pCard').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { stopScan(); openTeacher(b.dataset.tab); });
  if (tab === 'set') {
    const out = () => {
      let m = 0; $('#pCard').querySelectorAll('[data-r]').forEach(c => { if (c.checked) m |= 1 << +c.dataset.r; });
      const fl = $('#fE').checked ? 'E' : '';
      teach.mask = m; teach.fl = fl; saveT();
      if (!(m & ((1 << NB) - 1))) { $('#tOut').innerHTML = '<p class="fb bad">Wähle mindestens einen Himmelskörper.</p>'; return; }
      const code = makeCls(m, fl), link = location.href.split('?')[0].split('#')[0] + '?k=' + code;
      $('#tOut').innerHTML = `<div class="unitH">Für die Kinder</div><div class="row" style="align-items:flex-start"><div class="qr">${qrSvg(link)}</div><div class="col" style="flex:1;min-width:220px"><div>Link:</div><div class="code">${esc(link)}</div><div>Klassen-Code:</div><div class="code">${code}</div><div class="row"><button id="tCopyL">Link kopieren</button><button class="sec" id="tMine">Auf diesem Gerät verwenden</button></div></div></div>`;
      $('#tCopyL').onclick = () => { copy(link); toast('Link kopiert'); };
      $('#tMine').onclick = () => { applyCls(normCls({ mask: m, fl: fl + 'NM' })); toast('Auf diesem Gerät übernommen'); };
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
  const col = v => v === '-' ? '#26336f' : +v >= PASS ? '#1f8a4a' : +v >= 3 ? '#8a6a12' : '#7a3328';
  let h = `<table class="t"><thead><tr><th>Name</th>${K.map(k => `<th title="${k.n}">${k.icon}</th>`).join('')}${EXTRA.map(x => `<th title="${x.n}">${x.icon}</th>`).join('')}<th>⭐</th><th>☄️</th><th style="text-align:left">Noch üben</th></tr></thead><tbody>`;
  for (const o of list) {
    let st = 0; for (const c of o.bs) if (c !== '-' && +c >= PASS) st++; EXTRA.forEach((x, i) => { if (o.mb & (1 << i)) st++; });
    h += `<tr><td><b>${esc(o.n)}</b></td>${K.map((k, i) => { const v = o.bs[i]; return `<td title="${k.n}: ${v === '-' ? 'noch nicht erforscht' : 'bestes Quiz ' + v + ' von ' + QN}"><span class="cell" style="background:${col(v)}">${v === '-' ? '' : v}</span></td>`; }).join('')}${EXTRA.map((x, i) => `<td title="${x.n}">${o.mb & (1 << i) ? '✔' : ''}</td>`).join('')}<td>${st}</td><td>${o.rec}</td><td style="text-align:left">${esc(o.weak.split(',').filter(Boolean).map(w => KB[w] ? KB[w].n : TB[w] ? TB[w].n : XB[w] ? XB[w].n : w === 'all' ? 'Allgemeines' : w).join(', '))}</td></tr>`;
  }
  h += `</tbody></table><p class="sm mut">Zahl = bestes Quiz (von ${QN}). Grün ab ${PASS} (Stern), gelb 3, rot weniger, leer = noch nicht erforscht. ✔ = Mission oder Labor geschafft. «Noch üben» = Themen mit den meisten Fehlern.</p>`;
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
  const c = cls(), n = K.filter(k => c.mask & (1 << k.i)).length;
  $('#tInfo').innerHTML = `${n} von ${NB} Himmelskörpern freigegeben${expert() ? ' · mit Expertenfragen' : ''}` + (store.name ? `<br>Spielstand von <b>${esc(store.name)}</b>: ${totalStars()} ⭐` : '');
  $('#bPlay').textContent = store.name ? 'Weiterspielen' : "Los geht's!";
  if (store.name && !$('#tName').value) $('#tName').value = store.name;
}
function startGame() {
  const nm = $('#tName').value.trim().slice(0, 20);
  if (!nm) { $('#tName').focus(); $('#tName').placeholder = 'Bitte zuerst deinen Vornamen eintippen'; $('#tName').style.borderColor = '#ff7a59'; return; }
  store.name = nm; save(); showScr('title', false); $('#hud').classList.add('on'); inGame = true;
  makeShip(); S.x = STATION.x + 1; S.z = STATION.z - 6; S.vx = S.vz = 0; S.rot = Math.PI; yaw = Math.atan2(S.x - W.body.erde.p.x, S.z - W.body.erde.p.z); updBodies(); hud();
  if (!store.intro) setTimeout(intro, 500);
}
$('#bPlay').onclick = () => { sClick(); startGame(); };
$('#tName').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
$('#bTeach').onclick = () => LehrerCode.pruefen(() => openTeacher('set'));
$('#bCode').onclick = () => { showScr('title', false); openMenu('klasse'); };
$('#bMap').onclick = () => { if (!UI) openMap(); };
$('#bLog').onclick = () => { if (!UI) openLog(); };
$('#bMenu').onclick = () => { if (!UI) openMenu(); };
$('#panel').addEventListener('click', e => { if (e.target.id === 'panel') closePanel(); });

// Klassen-Code aus dem Link übernehmen
(function () {
  const q = new URLSearchParams(location.search).get('k'); if (!q) return; const r = readCls(q);
  if (r) { store.cls = r; save(); }
  history.replaceState(null, '', location.pathname);
})();
initWorld(); bindPointer(); updBodies(); titleInfo(); requestAnimationFrame(loop);
window.SONNE = { openKlein, openMonde, openBilder, bildFrage, KL, openSonde, SO, openThema, openFamilie, normCls, openTeacher, openLog, openMap, openMenu, store: () => store, S, W, startQuiz, openSteck, openLab, openMission, openStation, makeCls, readCls, myCode, readKid, SES: () => SES, LAB: () => LAB, answer, passed, jump };
})();
