/* Die Palmhafen-Akten – Spiel-Engine (three.js r128) */
{
const D = window.PH_DATEN, T = THREE;
const $ = s => document.querySelector(s);
/* Touch-Erkennung: Safari auf dem iPad meldet sich als Mac und mit Tastatur/Trackpad nicht als «coarse».
   Darum mehrere Merkmale prüfen und zusätzlich bei der ersten Berührung umschalten (Laptop mit Touchscreen). */
const mq = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const IPAD = navigator.maxTouchPoints > 0 && /Macintosh/.test(navigator.userAgent);
let touch = IPAD || mq('(pointer:coarse)') || mq('(hover:none) and (any-pointer:coarse)') || ((navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && !mq('(pointer:fine)'));
const setTouch = on => { touch = !!on; document.body.classList.toggle('is-touch', touch); };
setTouch(touch);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') { if (!touch) setTouch(true); } else if (e.pointerType === 'mouse' && touch && !IPAD && !mq('(any-pointer:coarse)') && !mq('(pointer:coarse)')) setTouch(false); }, { capture: true, passive: true });
addEventListener('touchstart', () => { if (!touch) setTouch(true); }, { capture: true, passive: true });
{ const jb = document.getElementById('joyb'); if (jb) new MutationObserver(() => document.body.classList.toggle('joyOn', jb.style.display === 'block')).observe(jb, { attributes: true, attributeFilter: ['style'] }); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let seed = 7; const srnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------------- Speicher ---------------- */
const b64e = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = t => { let b = t.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(decodeURIComponent(escape(atob(b)))); };
function cleanEigen(o) {
  if (!o || typeof o !== 'object') return null; const w = {};
  'NVAPT'.split('').forEach(t => { w[t] = [...new Set((Array.isArray(o.w && o.w[t]) ? o.w[t] : []).map(x => String(x).replace(/[^\p{L}\p{N}' -]/gu, '').trim().slice(0, 24)).filter(Boolean))].slice(0, 80); });
  const ss = (Array.isArray(o.s) ? o.s : []).map(x => String(x).trim().replace(/\s+/g, ' ').slice(0, 200)).filter(x => /^(\S+\/[NVAPT]\s*)+$/.test(x)).slice(0, 40);
  const n = Object.values(w).reduce((a, l) => a + l.length, 0) + ss.length;
  return n ? { w, s: ss, nur: !!o.nur } : null;
}
function unpackEigen(t) { try { return cleanEigen(b64d(t)); } catch (e) { return null; } }
const packEigen = o => b64e({ w: Object.fromEntries(Object.entries(o.w).filter(([, l]) => l.length)), s: o.s, nur: o.nur ? 1 : 0 });
const KEY = 'palmhafen-akten.v1';
let canSave = true, store = { profiles: {}, current: null, teacher: {} };
try { const raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); localStorage.setItem(KEY + '.t', '1'); } catch (e) { canSave = false; }
// Auswahl der Lehrperson: welche Wortarten und Fälle gespielt werden (N V A P T, M = Morpheme, X = Finale)
const WA_ALL = 'NVAPTMXGZKSRW', WA_OLD = 'NVAPTMX', WA_PREV = 'NVAPTMXGZK';
const cleanWA = v => [...new Set(String(v || '').toUpperCase().replace(/[^NVAPTMXGZKSRW]/g, ''))].join('');
{ const m = (location.search + '&' + location.hash).match(/[?&#]wortarten=([A-Za-z,]+)/); if (m && cleanWA(m[1])) { store.wa = cleanWA(m[1]); store.waNew = 1; } }
const waOn = t => (store.wa || WA_ALL).includes(t);
// Zusatzfunktionen, die die Lehrperson ausschalten kann: F Fliegen, B Boote, P Polizei, A Ausleihen
const EX_ALL = 'FBPA';
const cleanEx = v => [...new Set(String(v || '').toUpperCase().replace(/[^FBPA]/g, ''))].join('');
{ const m = (location.search + '&' + location.hash).match(/[?&#]aus=([A-Za-z]*)/); if (m) { store.off = cleanEx(m[1]); store.waNew = 1; } }
const exOn = k => !store.fokus && !(store.off || '').includes(k);
// Zeitlimit pro Lektion (Minuten) und Fokus-Modus
{ const q = location.search + '&' + location.hash, m = q.match(/[?&#]zeit=(\d+)/), f = q.match(/[?&#]fokus=([01])/), e = q.match(/[?&#]eigen=([A-Za-z0-9_-]+)/);
  if (m) { store.zeit = Math.min(240, +m[1]); store.waNew = 1; } if (f) { store.fokus = +f[1]; store.waNew = 1; } if (e) { const o = unpackEigen(e[1]); if (o) { store.eigen = o; store.waNew = 1; } } }
const selTypes = () => Object.keys(D.wortarten).filter(waOn);
const caseOn = i => { const t = D.faelle[i].typ; return waOn(t) && (t !== 'X' || selTypes().length >= 2); };
const visCases = () => D.faelle.map((f, i) => i).filter(caseOn);
// Schwierigkeit: 1 leicht, 2 mittel, 3 schwer
{ const q = location.search + '&' + location.hash, m = q.match(/[?&#]stufe=([123])/), w = q.match(/[?&#]wahl=([01])/); if (m) { store.lvl = +m[1]; store.waNew = 1; } if (w) { store.wahl = +w[1]; store.waNew = 1; } }
const LVS = { 1: { name: 'leicht', need: 6, needX: 8, needM: 4, bad: 10, oth: 7, verh: 2, pol: .8, hint: true }, 2: { name: 'mittel', need: 8, needX: 10, needM: 6, bad: 25, oth: 12, verh: 3, pol: 1 }, 3: { name: 'schwer', need: 10, needX: 12, needM: 8, bad: 40, oth: 18, verh: 4, pol: 1.15 } };
// Darf ein Kind seine Stufe selbst wählen (Einstellung der Lehrperson), gilt die Stufe aus seinem Profil
const lvNum = () => { const p = store.wahl && store.profiles[store.current]; return (p && LVS[p.lvl] ? p.lvl : 0) || (LVS[store.lvl] ? store.lvl : 2); };
const LV = () => LVS[lvNum()];
// Wörter je Stufe: leicht ohne knifflige Wörter, schwer mit zusätzlichen schwierigen Wörtern
function pool(t) {
  let l = D.woerter[t]; const e = store.eigen, n = lvNum();
  if (n === 1) { const k = (D.knifflig || {})[t] || [], f = l.filter(w => !k.includes(w)); if (f.length >= 12) l = f; }
  else if (n === 3 && !(e && e.nur)) l = [...new Set(l.concat((D.woerterSchwer || {})[t] || []))];
  return l;
}
// Zusatzakten je Stufe: leicht weniger Antworten, schwer zusätzliche knifflige Sätze
const katOf = t => { const S = D.satz[t]; return lvNum() === 1 && S.leicht ? Object.fromEntries(Object.entries(S.kat).filter(([k]) => S.leicht.includes(k))) : S.kat; };
const satzItems = t => { const S = D.satz[t], kat = katOf(t), n = lvNum(); return S.items.filter(i => kat[i[1]] && (n === 3 || i[2] !== 's')); };
const needOf = f => f.typ === 'M' ? LV().needM : f.typ === 'X' ? LV().needX : LV().need;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { canSave = false; } };
if (store.waNew) { delete store.waNew; save(); }
const NL = D.faelle.length;
Object.values(store.profiles).forEach(p => { while (p.best.length < NL) p.best.push(0); while (p.stars.length < NL) p.stars.push(0); });
const D0 = { woerter: JSON.parse(JSON.stringify(D.woerter)), saetze: D.saetze.slice() };
function applyEigen() {
  const e = store.eigen;
  for (const t in D0.woerter) {
    const own = e ? e.w[t] || [] : [];
    D.woerter[t] = e && e.nur && own.length >= 8 ? own.slice() : [...new Set(D0.woerter[t].concat(own))];
  }
  const os = e ? e.s : [];
  D.saetze = e && e.nur && os.length >= 3 ? os.slice() : D0.saetze.concat(os);
}
applyEigen();
const prof = () => store.profiles[store.current];
const total = p => p.best.reduce((a, b) => a + b, 0);
const starsOf = p => p.stars.reduce((a, b) => a + b, 0);
function newProfile(name, klasse) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  store.profiles[id] = { name, klasse, best: Array(NL).fill(0), stars: Array(NL).fill(0) };
  store.current = id; save(); return id;
}
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).slice(0, 5); }
function makeCode(p) {
  const pay = b64e({ n: p.name, k: p.klasse, b: p.best, s: p.stars, t: p.taler || 0, e: p.st || {}, v: topN(p.vw, 8), w: topN(p.fw, 8), l: p.lvlLast || lvNum() });
  return 'PH-' + pay + '.' + hash(pay + 'palm');
}
const cleanCnt = (o, re) => o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k, n]) => re.test(k) && +n > 0).slice(0, 12).map(([k, n]) => [k, Math.min(999, +n)])) : {};
function readCodes(text) {
  const out = []; const re = /PH-([A-Za-z0-9_-]+)\.([a-z0-9]+)/g; let m;
  while ((m = re.exec(text))) {
    if (hash(m[1] + 'palm') !== m[2]) continue;
    try {
      let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      const o = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (typeof o.n === 'string' && Array.isArray(o.b)) out.push({ name: o.n.slice(0, 16), klasse: String(o.k || '').slice(0, 16), best: o.b.map(x => +x || 0).slice(0, NL), stars: (o.s || []).map(x => Math.min(3, +x || 0)).slice(0, NL), taler: Math.max(0, +o.t || 0), st: o.e && typeof o.e === 'object' ? Object.fromEntries(Object.entries(o.e).filter(([k, a]) => (D.wortarten[k] || D.satz[k]) && Array.isArray(a)).map(([k, a]) => [k, [+a[0] || 0, +a[1] || 0]])) : {}, vw: cleanCnt(o.v, /^[A-Z](\.[A-Z])?>[A-Z]$/), fw: cleanCnt(o.w, /^[^<>&"]{1,30}\/[A-Z]$/), lvl: LVS[o.l] ? +o.l : 0 });
    } catch (e) {}
  }
  return out;
}

/* ---------------- Ton: Geräusche, Umgebung, Musik ---------------- */
if (!store.snd) store.snd = { music: true, sfx: true };
let AC = null, MASTER, SFX, MUS, AMB, NOISE, ENG = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  MASTER = AC.createGain(); MASTER.connect(AC.destination);
  const comp = AC.createDynamicsCompressor(); comp.connect(MASTER);
  SFX = AC.createGain(); MUS = AC.createGain(); AMB = AC.createGain(); SFX.connect(comp); MUS.connect(comp); AMB.connect(comp);
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const nd = NOISE.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const loopNoise = (type, f, q) => { const s = AC.createBufferSource(); s.buffer = NOISE; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; const g = AC.createGain(); g.gain.value = 0; s.connect(fl).connect(g); s.start(); return { s, fl, g }; };
  const osc = (type, f) => { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  // Umgebung: Meer, Stadt, Verkehr
  const sea = loopNoise('lowpass', 520); sea.g.connect(AMB);
  const city = loopNoise('bandpass', 380, .7); city.g.connect(AMB);
  const traf = osc('sawtooth', 48), tf = AC.createBiquadFilter(), tg = AC.createGain(); tf.type = 'lowpass'; tf.frequency.value = 260; tg.gain.value = 0; traf.connect(tf).connect(tg).connect(AMB);
  // Eigenes Fahrzeug: Motor, Elektro-Surren, Fahrtwind
  const e1 = osc('sawtooth', 50), e2 = osc('square', 50.7), ef = AC.createBiquadFilter(), eg = AC.createGain(); ef.type = 'lowpass'; ef.frequency.value = 500; eg.gain.value = 0;
  const e2g = AC.createGain(); e2g.gain.value = .5; e1.connect(ef); e2.connect(e2g).connect(ef); ef.connect(eg).connect(SFX);
  const wh = osc('sine', 300), whg = AC.createGain(); whg.gain.value = 0; wh.connect(whg).connect(SFX);
  const wind = loopNoise('bandpass', 900, .6); wind.g.connect(SFX);
  const scr = loopNoise('bandpass', 2400, 4); scr.g.connect(SFX);
  const sir = osc('square', 466), sirf = AC.createBiquadFilter(), sirg = AC.createGain(); sirf.type = 'lowpass'; sirf.frequency.value = 1400; sirg.gain.value = 0; sir.connect(sirf).connect(sirg).connect(SFX);
  const rainN = loopNoise('highpass', 1600, .4); rainN.g.connect(AMB);
  ENG = { sea, city, traf, tg, e1, e2, ef, eg, wh, whg, wind, scr, sir, sirg, rain: rainN };
  if (typeof AMBI !== 'undefined' && AMBI.wet === 'regen') rainN.g.gain.value = .07;
  sndApply(); musicStart();
}
function sndApply() {
  if (!AC) return; const t = AC.currentTime;
  SFX.gain.setTargetAtTime(store.snd.sfx ? 1 : 0, t, .05); AMB.gain.setTargetAtTime(store.snd.sfx ? 1 : 0, t, .05); MUS.gain.setTargetAtTime(store.snd.music ? .32 : 0, t, .1);
}
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, audioInit, { capture: true, passive: true }));
function tone(f, d = .12, type = 'sine', v = .08, when = 0, bus) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g).connect(bus || SFX); o.start(t0); o.stop(t0 + d + .02);
  } catch (e) {}
}
function noiseHit(f, d, v, type = 'bandpass', q = 1.2, when = 0, bus) {
  if (!AC) return;
  const s = AC.createBufferSource(); s.buffer = NOISE; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = AC.createGain(), t0 = AC.currentTime + when; g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  s.connect(fl).connect(g).connect(bus || SFX); s.start(t0, Math.random() * 1.5); s.stop(t0 + d + .05);
}
const sGood = () => { tone(660, .1, 'triangle'); tone(990, .16, 'triangle', .08, .08); };
const sBad = () => { tone(220, .22, 'sawtooth', .05); };
const sWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .08, i * .12));
const sStep = sand => noiseHit(sand ? 500 + Math.random() * 200 : 1400 + Math.random() * 600, sand ? .12 : .07, sand ? .1 : .07, 'bandpass', sand ? .8 : 2);
function sHorn(type) {
  if (type === 'velo' || type === 'ebike' || type === 'scooter') { [0, .16].forEach(w => { tone(2350, .35, 'sine', .05, w); tone(3120, .25, 'sine', .025, w); }); return; }
  const f = type === 'motorrad' ? 520 : 392; tone(f, .32, 'square', .035); tone(f * 1.26, .32, 'square', .03);
}
function sGull() { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'sine'; for (let k = 0; k < 2; k++) { o.frequency.setValueAtTime(1500, t + k * .22); o.frequency.exponentialRampToValueAtTime(950, t + k * .22 + .18); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .03); g.gain.setTargetAtTime(0, t + .38, .04); o.connect(g).connect(AMB); o.start(t); o.stop(t + .6); }
// Leichte Hintergrundmusik: Akkorde, Marimba, Bass und Shaker, live erzeugt
let musT = 0, musStep = 0;
function musicStart() {
  const BPM = 98, E = 60 / BPM / 2; // Achtel
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]]; // Am7 Fmaj7 Cmaj7 G7 (MIDI)
  const MEL = [[76, 0, 74, 72, 0, 69, 72, 0], [72, 0, 69, 0, 67, 69, 0, 0], [67, 0, 69, 72, 74, 0, 72, 0], [74, 0, 71, 0, 67, 0, 0, 0],
               [76, 0, 79, 0, 76, 74, 72, 0], [72, 69, 0, 67, 69, 0, 0, 0], [64, 67, 69, 0, 72, 0, 74, 0], [71, 0, 74, 0, 71, 67, 0, 0]];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (f, t, d, v, type) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(MUS); o.start(t); o.stop(t + d + .05); };
  const pad = (f, t, d) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + .4); g.gain.setTargetAtTime(0, t + d - .3, .25); o.connect(g).connect(MUS); o.start(t); o.stop(t + d + 1); };
  musT = AC.currentTime + .1;
  setInterval(() => {
    if (!AC || !store.snd.music) { musT = AC ? AC.currentTime + .1 : 0; return; }
    if (musT < AC.currentTime) musT = AC.currentTime + .05;
    while (musT < AC.currentTime + .25) {
      const s = musStep % 64, bar = Math.floor(s / 8), pos = s % 8, ch = CH[bar % 4], t = musT;
      if (pos === 0) ch.forEach(m => pad(hz(m), t, E * 8));
      if (pos === 0 || pos === 3 || pos === 4 || pos === 6) note(hz(ch[0] - 24 + (pos === 6 ? 7 : 0)), t, E * 1.6, .09, 'triangle');
      const m = MEL[bar][pos]; if (m && (musStep >= 64 || bar < 8)) { note(hz(m), t, .45, .07, 'sine'); note(hz(m) * 4, t, .08, .012, 'sine'); }
      if (pos % 2 === 1) noiseHit(7000, .05, .025, 'highpass', .7, t - AC.currentTime, MUS);
      if (pos === 4) noiseHit(1800, .09, .035, 'bandpass', 1.5, t - AC.currentTime, MUS);
      musT += E; musStep++;
    }
  }, 60);
}
let gullT = 4;
function soundUpdate(dt, d) {
  if (!ENG) return;
  for (const k of ['z', 'speed', 'traffic', 'trafSp']) if (!isFinite(d[k])) d[k] = 0; const t = AC.currentTime, k = .15;
  const seaNear = Math.max(.12, Math.min(1, (d.sea || 0) * 2.2));
  ENG.sea.g.gain.setTargetAtTime(.11 * seaNear * (.65 + .35 * Math.sin(time * .55)), t, .3);
  ENG.city.g.gain.setTargetAtTime(d.z < 62 ? .018 : .006, t, .5);
  ENG.tg.gain.setTargetAtTime(Math.min(.05, d.traffic), t, k); ENG.traf.frequency.setTargetAtTime(42 + d.trafSp * 2.2, t, k);
  const v = d.veh, sp = Math.abs(d.speed);
  const fuel = v === 'auto' || v === 'motorrad' || v === 'flugzeug' || v === 'heli' || v === 'jetski' || v === 'yacht', elec = v === 'ebike' || v === 'scooter';
  const ef = v === 'motorrad' ? 62 + sp * 5.5 : v === 'heli' ? 26 + sp * .8 + Math.abs(Math.sin(time * 14)) * 8 : v === 'flugzeug' ? 70 + sp * 2.5 : 44 + sp * 3.3;
  ENG.e1.frequency.setTargetAtTime(ef, t, k); ENG.e2.frequency.setTargetAtTime(ef * 1.008, t, k); ENG.ef.frequency.setTargetAtTime((v === 'motorrad' ? 900 : 420) + sp * 35, t, k);
  ENG.eg.gain.setTargetAtTime(fuel ? (v === 'motorrad' ? .05 : .04) + Math.min(.04, sp * .0015) : 0, t, k);
  ENG.wh.frequency.setTargetAtTime(240 + sp * 38, t, k); ENG.whg.gain.setTargetAtTime(elec ? .006 + Math.min(.02, sp * .0012) : 0, t, k);
  ENG.wind.g.gain.setTargetAtTime(v ? Math.min(.07, sp * sp * .00012) : 0, t, .2);
  const sl = isFinite(d.slip) ? d.slip : 0; ENG.scr.g.gain.setTargetAtTime(v && sl > 2.5 ? Math.min(.09, (sl - 2.5) * .02) : 0, t, .05); ENG.scr.fl.frequency.setTargetAtTime(2000 + sl * 60, t, .1);
  const sd = isFinite(d.siren) ? d.siren : 1e9; ENG.sir.frequency.setTargetAtTime(time % 1 < .5 ? 466 : 622, t, .02); ENG.sirg.gain.setTargetAtTime(sd < 200 ? .05 / (1 + sd * sd / 900) + .004 : 0, t, .1);
  if ((d.sea || 0) > .15) { gullT -= dt; if (gullT < 0) { gullT = 5 + Math.random() * 8; sGull(); } }
}

/* ---------------- Renderer & Szene ---------------- */
/* Grafik-Qualität (grafik-plus.js): «Grafik: einfach» bleibt wie bisher, sonst wählt das Spiel nach Gerät (Tablet/Handy = mittel, Computer = hoch) */
const GP = window.GRAFIK_PLUS;
const GQ = GP.einstellungen(store.low ? 'einfach' : GP.waehle(store.gq || 'auto', touch));
if (!store.low && !store.gq && store.gqDown) { if (store.gqDown >= 1) GQ.pr = 1; if (store.gqDown >= 2) GQ.schatten = Math.min(GQ.schatten, 1024); }
const R = new T.WebGLRenderer({ antialias: GQ.aa && !touch, powerPreference: 'high-performance' });
GP.renderer(R, GQ, false); // ohne Filmkurve: die warmen Abendfarben bleiben kräftig
$('#game').appendChild(R.domElement);
const scene = new T.Scene();
scene.fog = new T.Fog(0xff9f86, store.low ? 70 : 90, store.low ? 230 : 330);
const cam = new T.PerspectiveCamera(58, 1, 1, store.low ? 600 : 1000);
const SUN = new T.Vector3(.12, .1, 1).normalize();

const hemi = new T.HemisphereLight(0xffd9f2, 0x6b4a86, .78); scene.add(hemi);
const sun = new T.DirectionalLight(0xffc08a, 1.05);
sun.castShadow = true; sun.shadow.mapSize.set(GQ.schatten || 1024, GQ.schatten || 1024); sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 });
sun.shadow.bias = -.0008; scene.add(sun, sun.target);

const sky = new T.Mesh(new T.SphereGeometry(800, 32, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, uniforms: { sunDir: { value: SUN }, top: { value: new T.Vector3(.17, .09, .38) }, mid: { value: new T.Vector3(.98, .36, .58) }, hor: { value: new T.Vector3(1, .70, .42) }, night: { value: 0 }, sunVis: { value: 1 } },
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 sunDir,top,mid,hor;uniform float night,sunVis;varying vec3 vP;
    float h1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    void main(){float h=vP.y;
    vec3 c=mix(mix(hor,mid,smoothstep(0.,.16,h)),top,smoothstep(.14,.62,h));
    if(h<0.)c=mix(hor,hor*vec3(.98,.78,.85),clamp(-h*5.,0.,1.));
    float s=max(dot(vP,sunDir),0.);
    c+=sunVis*((1.-night)*(vec3(1.,.85,.55)*smoothstep(.9985,.9992,s)+vec3(1.,.55,.32)*pow(s,10.)*.5)+night*(vec3(.92,.94,1.)*smoothstep(.9991,.9995,s)+vec3(.25,.3,.55)*pow(s,40.)*.5));
    if(night>0.){float st=step(.9978,h1(floor(vP*240.)))*smoothstep(.04,.3,h);c+=vec3(st*night);}
    gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);

/* ---------------- Texturen ---------------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
const WINLIT = [];
const winTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const lit = srnd() < .28; if (lit) WINLIT.push([x, y]); g.fillStyle = lit ? '#ffd27a' : '#4a4a86'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 40);
    g.fillStyle = lit ? '#fff0c0' : '#8f8fd0'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 6);
    g.fillStyle = '#d8cbd8'; g.fillRect(x * 64 + 10, y * 64 + 52, 44, 5);
  }
});
winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
function roadTex(vert) {
  const t = canvasTex(64, 64, (g) => { g.fillStyle = '#4a4262'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffe28a'; g.fillStyle = '#e8dcef';
    if (vert) { g.fillRect(2, 0, 2, 64); g.fillRect(60, 0, 2, 64); g.fillStyle = '#ffe28a'; g.fillRect(30, 4, 4, 30); }
    else { g.fillRect(0, 2, 64, 2); g.fillRect(0, 60, 64, 2); g.fillStyle = '#ffe28a'; g.fillRect(4, 30, 30, 4); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function signTex(text, col) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#1b1036'; g.fillRect(0, 0, 512, 128);
    g.font = "64px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(text, 256, 68); g.shadowBlur = 8; g.fillStyle = '#fff'; g.fillText(text, 256, 68);
  });
}

/* ---------------- Stadt ---------------- */
function roadTex2() { // breite Strasse: doppelte gelbe Mittellinie
  const t = canvasTex(64, 64, g => { g.fillStyle = '#4a4262'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8dcef'; g.fillRect(2, 0, 2, 64); g.fillRect(60, 0, 2, 64);
    g.fillStyle = '#ffd23a'; g.fillRect(28.5, 0, 2.2, 64); g.fillRect(33.3, 0, 2.2, 64); g.fillStyle = '#ffffff55'; g.fillRect(16, 6, 1.5, 22); g.fillRect(46.5, 6, 1.5, 22); });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const lam = c => new T.MeshLambertMaterial({ color: c });
const solids = []; // Kollision: {x0,x1,z0,z1,h}
// Räumliches Raster für Hindernisse, damit die Kollision auch bei vielen Gebäuden schnell bleibt
const SH = new Map(), SHC = 32, shKey = (i, j) => i * 4096 + j;
solids.push = function (...a) { a.forEach(s => { for (let i = Math.floor(s.x0 / SHC); i <= Math.floor(s.x1 / SHC); i++) for (let j = Math.floor(s.z0 / SHC); j <= Math.floor(s.z1 / SHC); j++) { const k = shKey(i, j); if (!SH.has(k)) SH.set(k, []); SH.get(k).push(s); } }); return Array.prototype.push.apply(this, a); };
const solidsAt = (x, z) => SH.get(shKey(Math.floor(x / SHC), Math.floor(z / SHC))) || [];
const PROM = 66, SEA = 98;
const PIER = { x0: 16, x1: 24, z0: 90, z1: 146 };
// Geometrie mit Farben und Texturkoordinaten zusammenfügen (spart Zeichenaufrufe)
const _mq = new T.Quaternion(), _me = new T.Euler(), _mv = new T.Vector3(), _ms = new T.Vector3();
const MX = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(_mv.set(x, y, z), _mq.setFromEuler(_me.set(rx, ry, rz)), _ms.set(sx, sy, sz));
function mergeUV(list) {
  let n = 0; const gs = list.map(([g, c, m]) => { const q = g.index ? g.toNonIndexed() : g; if (m) q.applyMatrix4(m); n += q.attributes.position.count; return [q, new T.Color(c)]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3); let o = 0;
  gs.forEach(([q, c]) => { const k = q.attributes.position.count; pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); if (q.attributes.uv) uv.set(q.attributes.uv.array, o * 2); for (let i = 0; i < k; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; } o += k; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
}
function planeUV(w, h, ru, rv) { const g = new T.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; }
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((px - ax) * dx + (pz - az) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }

/* ---------- Die Insel ---------- */
// eigene Inselform: Stadtstrand im Süden, Halbinsel Korallenspitze im Südwesten
const ISLAND = [[-370, 98], [380, 98], [430, 112], [470, 104], [540, 86], [600, 40], [650, -30], [690, -120], [720, -230], [728, -340], [705, -450], [665, -540], [610, -610], [530, -690], [420, -745], [300, -770], [160, -775], [20, -760], [-120, -772], [-260, -752], [-400, -715], [-520, -655], [-620, -575], [-690, -475], [-735, -365], [-748, -260], [-722, -160], [-662, -72], [-585, 0], [-505, 42], [-452, 90], [-462, 150], [-432, 207], [-382, 228], [-340, 192], [-330, 140]];
const LAKE = { x: -40, z: -520, rx: 160, rz: 85 };
const RIVER = [[-190, -545], [-320, -472], [-460, -420], [-600, -382], [-770, -330]], RIVER_W = 22;
const ZONES = {
  city: (x, z) => x > -338 && x < 338 && z > -352 && z < 74,
  harbor: (x, z) => x > 360 && x < 548 && z > -14 && z < 100,
  airport: (x, z) => x > 180 && x < 560 && z > -675 && z < -555,
  forest: (x, z) => (x < -320 && z < -430) || (x < -560 && z < -150) || (z < -630 && x < 140)
};
// Raster 2×2 m: 0 Land, 1 Strasse, 2 Meer, 3 See/Fluss, 4 Brücke/Steg, 5 Baum
const GX0 = -800, GZ0 = -800, GC = 2, GNX = 800, GNZ = 510, GRID = new Uint8Array(GNX * GNZ).fill(2);
const gIdx = (x, z) => { const i = Math.floor((x - GX0) / GC), j = Math.floor((z - GZ0) / GC); return i < 0 || j < 0 || i >= GNX || j >= GNZ ? -1 : j * GNX + i; };
const cellAt = (x, z) => { const k = gIdx(x, z); return k < 0 ? 2 : GRID[k]; };
const isWater = (x, z) => { const c = cellAt(x, z); return c === 2 || c === 3; };
function stamp(x0, z0, x1, z1, test, val) {
  for (let j = Math.max(0, Math.floor((z0 - GZ0) / GC)); j <= Math.min(GNZ - 1, Math.floor((z1 - GZ0) / GC)); j++) for (let i = Math.max(0, Math.floor((x0 - GX0) / GC)); i <= Math.min(GNX - 1, Math.floor((x1 - GX0) / GC)); i++) {
    const x = GX0 + (i + .5) * GC, z = GZ0 + (j + .5) * GC, k = j * GNX + i; const v = test(x, z, GRID[k]); if (v != null && v !== false) GRID[k] = v === true ? val : v;
  }
}
{ // Insel per Zeilen-Scan füllen
  for (let j = 0; j < GNZ; j++) {
    const z = GZ0 + (j + .5) * GC, xs = [];
    for (let k = 0; k < ISLAND.length; k++) { const [ax, az] = ISLAND[k], [bx, bz] = ISLAND[(k + 1) % ISLAND.length]; if ((az <= z) !== (bz <= z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax)); }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - GX0) / GC - .5)); i < Math.min(GNX, (xs[q + 1] - GX0) / GC - .5); i++) GRID[j * GNX + i] = 0;
  }
  stamp(LAKE.x - LAKE.rx, LAKE.z - LAKE.rz, LAKE.x + LAKE.rx, LAKE.z + LAKE.rz, (x, z) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2 < 1, 3);
  for (let k = 0; k + 1 < RIVER.length; k++) { const [ax, az] = RIVER[k], [bx, bz] = RIVER[k + 1]; stamp(Math.min(ax, bx) - 14, Math.min(az, bz) - 14, Math.max(ax, bx) + 14, Math.max(az, bz) + 14, (x, z, c) => c === 0 && segDist(x, z, ax, az, bx, bz) < RIVER_W / 2, 3); }
}

/* ---------- Strassennetz ---------- */
// Linienzüge [Breite, Punkte…]; Kreuzungen werden berechnet
const ROUTES = [
  [12, [-330, 66], [330, 66]],                    // Promenade
  [12, [0, 66], [0, -410]],                       // Hauptstrasse
  [12, [-310, 20], [330, 20]],                    // Palmen-Boulevard
  [10, [-310, -45], [130, -45]], [10, [-120, -115], [200, -115]], [10, [-310, -185], [60, -185]],
  [10, [-165, 66], [-165, -185]], [10, [-80, 20], [-80, -340]], [10, [60, 66], [60, -185]], [10, [130, 20], [130, -340]], [10, [200, 66], [200, -115]],
  [10, [250, 66], [250, -128.5]], [10, [330, 66], [330, -150]],
  [10, [60, 20], [130, -45]], [10, [0, -115], [-80, -185]],
  [10, [-250, -270], [250, -270]], [10, [-200, -340], [200, -340]],
  [8, [-250, 66], [-250, -270]], [8, [-310, 66], [-310, -185]], [8, [-250, -100], [-310, -140]],
  // Sackgassen
  [10, [-40, 20], [-40, -12]], [10, [100, -45], [100, -82]], [10, [30, -185], [30, -222]], [10, [165, -115], [165, -160]], [8, [-120, 20], [-120, 46]], [8, [-280, 20], [-280, 48]],
  // Ringstrasse um die Stadt und Verbindungen
  [14, [200, -115], [330, -150], [470, -250], [560, -380], [470, -500], [300, -470], [150, -420], [-80, -400], [-300, -390], [-480, -330], [-600, -250], [-620, -120], [-520, -30], [-310, -45]],
  [10, [-250, -270], [-300, -390]], [10, [200, -340], [300, -470]],
  [10, [-40, -395], [-40, -690], [-300, -682], [-480, -612], [-620, -472], [-600, -250]], // Seebrücke und Waldstrasse
  [9, [-300, -390], [-300, -682]],                                                     // Flussbrücke
  [10, [330, 20], [420, 42], [530, 42]],                                               // Hafen
  [10, [470, -500], [380, -560], [380, -578]],                                        // Flugplatz
  [9, [560, -380], [680, -300]],                                                       // Ostbucht
  [9, [-330, 66], [-400, 120], [-400, 192]],                                          // Korallenspitze
  [9, [-620, -120], [-700, -180]], [9, [-480, -330], [-560, -150]]                    // Bauernland
];
const STREETS = []; ROUTES.forEach(([w, ...pts]) => { for (let k = 0; k + 1 < pts.length; k++) STREETS.push([...pts[k], ...pts[k + 1], w]); });
const NODES = [], EDGES = [];
{
  const cuts = STREETS.map(() => [0, 1]);
  for (let i = 0; i < STREETS.length; i++) for (let j = i + 1; j < STREETS.length; j++) {
    const [ax, az, bx, bz] = STREETS[i], [cx, cz, dx, dz] = STREETS[j];
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-6) continue;
    const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den, e = 1e-4;
    if (t >= -e && t <= 1 + e && u >= -e && u <= 1 + e) { cuts[i].push(Math.min(1, Math.max(0, t))); cuts[j].push(Math.min(1, Math.max(0, u))); }
  }
  const nodeAt = (x, z) => { let n = NODES.find(n => Math.hypot(n.x - x, n.z - z) < 1.5); if (!n) { n = { x, z, nb: [], ed: [] }; NODES.push(n); } return n; };
  STREETS.forEach(([ax, az, bx, bz, w], i) => {
    const ts = [...new Set(cuts[i].map(t => Math.round(t * 1e5) / 1e5))].sort((a, b) => a - b);
    for (let k = 0; k < ts.length - 1; k++) {
      const a = nodeAt(ax + (bx - ax) * ts[k], az + (bz - az) * ts[k]), b = nodeAt(ax + (bx - ax) * ts[k + 1], az + (bz - az) * ts[k + 1]); if (a === b || a.nb.includes(b)) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z), e = { a, b, w, len, dx: (b.x - a.x) / len, dz: (b.z - a.z) / len };
      EDGES.push(e); a.nb.push(b); b.nb.push(a); a.ed.push(e); b.ed.push(e);
    }
  });
  // kurze Stummel (Rundungsreste) entfernen
  for (let pass = 0; pass < 3; pass++) for (let k = EDGES.length - 1; k >= 0; k--) {
    const e = EDGES[k]; if (e.len > 12 || (e.a.nb.length > 1 && e.b.nb.length > 1)) continue;
    EDGES.splice(k, 1); [e.a, e.b].forEach(n => { n.ed = n.ed.filter(x => x !== e); n.nb = n.nb.filter(x => x !== e.a && x !== e.b); });
  }
  for (let k = NODES.length - 1; k >= 0; k--) if (!NODES[k].nb.length) NODES.splice(k, 1);
  NODES.forEach((n, i) => { n.id = i; n.deg = n.nb.length; n.w = Math.max(...n.ed.map(e => e.w)); n.R = n.deg >= 2 ? n.w / 2 * 1.42 : 8; n.city = ZONES.city(n.x, n.z); n.light = n.deg >= 3 && n.city; });
  EDGES.forEach(e => { e.city = ZONES.city(e.a.x, e.a.z) && ZONES.city(e.b.x, e.b.z); e.hw = e.w >= 14; });
}
const edgeOf = (a, b) => a.ed.find(e => e.a === b || e.b === b);
function nearestRoad(x, z) { let best = null, bd = 1e9; for (const e of EDGES) { const d = segDist(x, z, e.a.x, e.a.z, e.b.x, e.b.z); if (d < bd) { bd = d; best = e; } } return { e: best, d: bd }; }
// Brücken suchen (wo eine Strasse über Wasser führt) und Strassen ins Raster stempeln
const BRIDGES = [];
EDGES.forEach(e => {
  let run = null; const n = Math.ceil(e.len / 2);
  for (let k = 0; k <= n; k++) { const t = k / n * e.len, x = e.a.x + e.dx * t, z = e.a.z + e.dz * t, wet = isWater(x, z);
    if (wet && !run) run = { e, t0: Math.max(0, t - 6) }; if (run && (!wet || k === n)) { run.t1 = Math.min(e.len, t + 6); BRIDGES.push(run); run = null; } }
});
EDGES.forEach(e => { const r = e.w / 2 + .6; stamp(Math.min(e.a.x, e.b.x) - r, Math.min(e.a.z, e.b.z) - r, Math.max(e.a.x, e.b.x) + r, Math.max(e.a.z, e.b.z) + r, (x, z, c) => segDist(x, z, e.a.x, e.a.z, e.b.x, e.b.z) < r ? (c === 2 || c === 3 || c === 4 ? 4 : 1) : null); });
NODES.forEach(n => stamp(n.x - n.R, n.z - n.R, n.x + n.R, n.z + n.R, (x, z, c) => Math.hypot(x - n.x, z - n.z) < n.R ? (c === 2 || c === 3 || c === 4 ? 4 : 1) : null));
stamp(PIER.x0, PIER.z0 - 8, PIER.x1, PIER.z1, () => 4, 4);
// frei von Strassen und Wasser? (für Bauplätze)
function rectRoadFree(x0, z0, x1, z1, m) {
  for (let z = z0 - m; z <= z1 + m; z += GC) for (let x = x0 - m; x <= x1 + m; x += GC) { const c = cellAt(x, z); if (c !== 0) return false; }
  return true;
}

/* ---------- Boden, Wasser, See ---------- */
const shapeOf = pts => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; };
const flatMesh = (geo, mat, y) => { geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
const offMat = (c, f) => new T.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2 });
// Sandstrand rundherum, innen Wiese (nach innen versetzte Kontur)
flatMesh(new T.ShapeGeometry(shapeOf(ISLAND)), lam(0xf0cd96), 0);
const INNER = ISLAND.map((p, i) => { const a = ISLAND[(i + ISLAND.length - 1) % ISLAND.length], b = ISLAND[(i + 1) % ISLAND.length]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; return [p[0] - nx / l * 30, p[1] - nz / l * 30]; });
flatMesh(new T.ShapeGeometry(shapeOf(INNER)), offMat(0x9ccf7e, -1), .005);
// Stadtboden (Pflaster)
const paveMat = offMat(0xe9d6c8, -2);
flatMesh(new T.PlaneGeometry(676, 424), paveMat, .01).position.set(0, .01, -140);
flatMesh(new T.PlaneGeometry(190, 112), paveMat, .01).position.set(454, .01, 42);
// See und Fluss
const REED = [];
const freshMat = new T.MeshPhongMaterial({ color: 0x2bb7c9, specular: 0xffffff, shininess: 70, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
{ const lake = []; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; lake.push([LAKE.x + Math.cos(a) * LAKE.rx, LAKE.z + Math.sin(a) * LAKE.rz]); }
  const parts = [[new T.ShapeGeometry(shapeOf(lake)), 0xffffff]];
  for (let k = 0; k + 1 < RIVER.length; k++) { const [ax, az] = RIVER[k], [bx, bz] = RIVER[k + 1], l = Math.hypot(bx - ax, bz - az); parts.push([new T.PlaneGeometry(RIVER_W, l + RIVER_W * .6), 0xffffff, MX((ax + bx) / 2, 0, (az + bz) / 2, -Math.PI / 2, 0, Math.atan2(-(bx - ax), -(bz - az)))]); parts.push([new T.CircleGeometry(RIVER_W / 2, 16), 0xffffff, MX(bx, 0, bz, -Math.PI / 2)]); }
  parts[0][2] = MX(0, 0, 0, -Math.PI / 2);
  const g = mergeUV(parts); const m = new T.Mesh(g, freshMat); m.position.y = .02; scene.add(m);
  // Schilf am Seeufer
  const reed = []; for (let k = 0; k < 140; k++) { const a = srnd() * 6.283, f = 1 + srnd() * .06; reed.push([LAKE.x + Math.cos(a) * LAKE.rx * f, LAKE.z + Math.sin(a) * LAKE.rz * f]); }
  REED.push(...reed);
}
// Meer mit hellem Flachwasser an der Küste (Farben pro Ecke)
const waterGeo = new T.PlaneGeometry(2400, 2000, 72, 60); waterGeo.rotateX(-Math.PI / 2);
{
  const p = waterGeo.attributes.position, col = new Float32Array(p.count * 3), deep = new T.Color(0x1678c2), mid = new T.Color(0x19b3b8), sh = new T.Color(0x7fe6dc), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 300; let d = 999;
    for (let r = 0; r <= 160 && d === 999; r += 20) for (let a = 0; a < 8; a++) { const ang = a / 8 * 6.283; if (cellAt(x + Math.cos(ang) * r, z + Math.sin(ang) * r) !== 2) { d = r; break; } }
    const t = Math.min(1, d / 160); c.copy(sh).lerp(mid, Math.min(1, t * 2.2)); if (t > .45) c.lerp(deep, (t - .45) / .55);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    if (d === 0) p.setY(i, -6); // unter der Insel absenken, damit Wellen nicht durch die Wiese stechen
  }
  waterGeo.setAttribute('color', new T.BufferAttribute(col, 3));
}
const water = new T.Mesh(waterGeo, GQ.wasser ? GP.wasser({ vertexFarben: true, vertexWellen: 0, wellen: .7, alpha: .95, sonne: SUN, spiegel: .3 }) : new T.MeshPhongMaterial({ vertexColors: true, specular: 0xffd0a0, shininess: 60, flatShading: true, transparent: true, opacity: .95 }));
water.position.set(0, -.35, -300); scene.add(water);
const wBase = Float32Array.from(waterGeo.attributes.position.array);

/* ---------- Strassen, Kreuzungen, Brücken ---------- */
{
  const tex1 = roadTex(true), tex2 = roadTex2(), p1 = [], p2 = [], disc = [];
  EDGES.forEach(e => { const g = planeUV(e.w, e.len, 1, e.len / 8); (e.w >= 12 ? p2 : p1).push([g, 0xffffff, MX((e.a.x + e.b.x) / 2, .06, (e.a.z + e.b.z) / 2, -Math.PI / 2, 0, Math.atan2(-e.dx, -e.dz))]); });
  const rmat = t => new T.MeshLambertMaterial({ map: t, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  [[p1, tex1], [p2, tex2]].forEach(([p, t]) => { if (!p.length) return; const m = new T.Mesh(mergeUV(p), rmat(t)); m.receiveShadow = true; scene.add(m); });
  NODES.forEach(n => { if (n.deg === 2 && Math.abs(n.ed[0].dx * n.ed[1].dx + n.ed[0].dz * n.ed[1].dz) > .99) return; disc.push([new T.CircleGeometry(n.deg === 1 ? n.R : n.w / 2, 24), 0xffffff, MX(n.x, .065, n.z, -Math.PI / 2)]); });
  const dm = new T.Mesh(mergeUV(disc), new T.MeshLambertMaterial({ color: 0x4a4262, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); dm.receiveShadow = true; scene.add(dm);
  // Brücken: Unterbau, Geländer, Pfeiler
  const bp = [];
  BRIDGES.forEach(({ e, t0, t1 }) => {
    const L = t1 - t0, mx = e.a.x + e.dx * (t0 + L / 2), mz = e.a.z + e.dz * (t0 + L / 2), ry = Math.atan2(e.dx, e.dz), rx = -e.dz, rz = e.dx;
    bp.push([new T.BoxGeometry(e.w + 1.6, .9, L), 0xd9c6d6, MX(mx, -.42, mz, 0, ry, 0)]);
    [-1, 1].forEach(s => { const ox = rx * (e.w / 2 + .5) * s, oz = rz * (e.w / 2 + .5) * s;
      bp.push([new T.BoxGeometry(.35, .9, L), 0xf6efe6, MX(mx + ox, .5, mz + oz, 0, ry, 0)], [new T.BoxGeometry(.2, .2, L), 0xff5fa2, MX(mx + ox, 1.0, mz + oz, 0, ry, 0)]); });
    for (let t = t0 + 10; t < t1 - 5; t += 16) bp.push([new T.BoxGeometry(e.w * .6, 4, 1.6), 0xb9a6c9, MX(e.a.x + e.dx * t, -2.6, e.a.z + e.dz * t, 0, ry, 0)]);
  });
  if (bp.length) { const m = new T.Mesh(mergeUV(bp), new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
}

// Details (eigener Zufall, damit die Stadt immer gleich aussieht)
const shade = (c, k) => { const o = new T.Color(c).multiplyScalar(k); o.r = Math.min(1, o.r); o.g = Math.min(1, o.g); o.b = Math.min(1, o.b); return o.getHex(); };
let dseed = 99; const drnd = () => { dseed = dseed + 0x6D2B79F5 | 0; let t = Math.imul(dseed ^ dseed >>> 15, 1 | dseed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const DET = { balc: [], awn: [], ac: [], ant: [], trees: [], benches: [], bins: [], planters: [] };
const shopTex = canvasTex(256, 64, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 2; i++) { const x = i * 128;
    g.fillStyle = '#3b4f80'; g.fillRect(x + 10, 12, 76, 44); g.fillStyle = '#7aa7d8'; g.fillRect(x + 12, 14, 20, 40); g.fillStyle = '#ffffff55'; g.fillRect(x + 44, 14, 8, 40);
    g.fillStyle = '#5a3a24'; g.fillRect(x + 96, 16, 24, 48); g.fillStyle = '#ffd27a'; g.fillRect(x + 114, 40, 3, 3); }
  g.fillStyle = '#00000022'; g.fillRect(0, 0, 256, 6);
});
shopTex.wrapS = T.RepeatWrapping;
const grassMat = new T.MeshLambertMaterial({ color: 0x8fd18a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
function park(x, z, w, d) {
  const gr = new T.Mesh(new T.PlaneGeometry(w, d), grassMat); gr.rotation.x = -Math.PI / 2; gr.position.set(x, .05, z); gr.receiveShadow = true; scene.add(gr);
  const n = 2 + Math.floor(drnd() * 3);
  for (let i = 0; i < n; i++) DET.trees.push([x + (drnd() - .5) * (w - 4), 0, z + (drnd() - .5) * (d - 4), drnd() * 6, .8 + drnd() * .5]);
  DET.benches.push([x, 0, z + d / 2 - 1.2, Math.PI, 1]); DET.bins.push([x + 2, 0, z + d / 2 - 1, 0, 1]);
  DET.planters.push([x - w / 2 + 1, 0, z - d / 2 + 1, 0, 1], [x + w / 2 - 1, 0, z - d / 2 + 1, 0, 1]);
}
function buildingDetails(cx, cz, w, d, h, col) {
  // Sockel mit Schaufenstern
  boxWalls(BLD.bases, cx, 0, cz, w + .24, 3.4, d + .24, shade(col, .8), 8, 8);
  // Markisen über den Läden
  if (drnd() < .7) { const c = pick([0xff5fa2, 0x23d5ff, 0xffc53d, 0x5ee38a, 0xff9e6d]); [1, -1].forEach(s => { for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 4) DET.awn.push([cx + x, 3.6, cz + s * (d / 2 + .12), s > 0 ? 0 : Math.PI, 1, c]); }); }
  // Balkone
  if (h > 13 && drnd() < .6) [1, -1].forEach(s => { for (let y = 6.2; y < h - 2.5; y += 4.5) for (let x = -w / 2 + 2.2; x <= w / 2 - 2.2; x += 4.4) DET.balc.push([cx + x, y, cz + s * (d / 2 + .02), s > 0 ? 0 : Math.PI, 1]); });
  // Dach: Klimageräte, Antenne, Aufbau
  const k = 1 + Math.floor(drnd() * 3); for (let i = 0; i < k; i++) DET.ac.push([cx + (drnd() - .5) * (w - 3), h, cz + (drnd() - .5) * (d - 3), drnd() * 3, 1]);
  if (drnd() < .3) DET.ant.push([cx - w / 4, h, cz + d / 4, drnd() * 6, 1]);
  if (h > 22 && drnd() < .45) { boxWalls(BLD.walls, cx - w * .1, h, cz + d * .1, w * .55, 3.5, d * .55, shade(col, 1.05), 9); BLD.roofs.push([new T.PlaneGeometry(w * .55, d * .55), 0xd9c6d6, MX(cx - w * .1, h + 3.5, cz + d * .1, -Math.PI / 2)]); }
}

// Gebäude: werden gesammelt und am Schluss zu wenigen grossen Meshes zusammengefügt
const isPhoneEarly = touch && Math.min(screen.width, screen.height) < 600;
const PAL = [0xff8fb1, 0x7fd8d0, 0xffd29a, 0xf6efe6, 0xb9a6ff, 0xff9e6d, 0x9fe3b4, 0xffb8d9];
const OLD = [0xf2c48d, 0xe8a87c, 0xf6e3c0, 0xd98c6a, 0xf0d6a8, 0xc9a27e];   // Altstadt: warme Töne
const GLASS = [0x6fb8e0, 0x86c9d9, 0x9aa8e8, 0x5fa8c8, 0xa7d3e6];
let WALLM = null, SHOPM = null;
const BLD = { walls: [], glass: [], plain: [], roofs: [], rims: [], tanks: [], bases: [] };
const signMats = {};
const glassTex = canvasTex(128, 128, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b9c8e6'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#5a6a90'; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 32, 128, 3); g.fillRect(i * 32, 0, 2, 128); } g.fillStyle = '#ffffff66'; g.fillRect(8, 8, 12, 110); });
glassTex.wrapS = glassTex.wrapT = T.RepeatWrapping;
function boxWalls(list, cx, y0, cz, w, h, d, col, tile, vh) {
  // vier Wände mit Fenstertextur (tile = Kachelgrösse), Boden bei y0
  [[0, d / 2, 0, w], [Math.PI, -d / 2, 0, w], [Math.PI / 2, 0, w / 2, d], [-Math.PI / 2, 0, -w / 2, d]].forEach(([ry, oz, ox, len]) => {
    list.push([planeUV(len, h, len / tile, (vh || h) / tile), col, MX(cx + ox, y0 + h / 2, cz + oz, 0, ry, 0)]);
  });
}
function addSign(cx, cz, w, d, h, sign) {
  const key = sign[0]; if (!signMats[key]) signMats[key] = new T.MeshBasicMaterial({ map: signTex(sign[0], sign[1]) });
  const sw = Math.min(w * .8, 12), s = new T.Mesh(new T.PlaneGeometry(sw, sw / 4), signMats[key]), side = sign[2] || 'z', y = sign[3] || Math.min(h - 3, 10);
  if (side === 'z') s.position.set(cx, y, cz + d / 2 + .06);
  else if (side === '-z') { s.position.set(cx, y, cz - d / 2 - .06); s.rotation.y = Math.PI; }
  else if (side === 'x') { s.position.set(cx + w / 2 + .06, y, cz); s.rotation.y = Math.PI / 2; }
  else { s.position.set(cx - w / 2 - .06, y, cz); s.rotation.y = -Math.PI / 2; }
  scene.add(s);
}
// Satteldach (Ziegel) über einem Quader
function gable(cx, cz, w, d, h, col) {
  const s = Math.min(w, d) / Math.SQRT2 + .3;
  if (w >= d) BLD.plain.push([new T.BoxGeometry(w + .5, s, s), col || 0xc0583f, MX(cx, h, cz, Math.PI / 4)]);
  else BLD.plain.push([new T.BoxGeometry(s, s, d + .5), col || 0xc0583f, MX(cx, h, cz, 0, 0, Math.PI / 4)]);
}
function building(cx, cz, w, d, h, col, sign, kind = 'std') {
  if (kind === 'glass') {
    boxWalls(BLD.glass, cx, 0, cz, w, h, d, col, 6);
    BLD.roofs.push([new T.PlaneGeometry(w, d), 0xb9c3d6, MX(cx, h, cz, -Math.PI / 2)]);
    BLD.plain.push([new T.BoxGeometry(w + .3, .6, d + .3), 0xe9eef7, MX(cx, h + .3, cz)]);
    if (h > 40 && srnd() < .6) { const w2 = w * .62, d2 = d * .62, h2 = 6 + srnd() * 14; boxWalls(BLD.glass, cx, h, cz, w2, h2, d2, shade(col, 1.08), 6); BLD.roofs.push([new T.PlaneGeometry(w2, d2), 0xb9c3d6, MX(cx, h + h2, cz, -Math.PI / 2)]); if (srnd() < .5) BLD.plain.push([new T.CylinderGeometry(.12, .12, 8, 5), 0xffffff, MX(cx, h + h2 + 4, cz)]); }
    boxWalls(BLD.bases, cx, 0, cz, w + .24, 3.4, d + .24, 0xf6efe6, 8, 8);
  } else if (kind === 'old' || kind === 'house') {
    boxWalls(BLD.walls, cx, 0, cz, w, h, d, col, kind === 'old' ? 7 : 8);
    gable(cx, cz, w, d, h, kind === 'old' ? pick([0xc0583f, 0xb04a35, 0xd0663f]) : pick([0x6b4a6a, 0xc0583f, 0x4f5f8a]));
    if (kind === 'old' && srnd() < .5) boxWalls(BLD.bases, cx, 0, cz, w + .2, 3.2, d + .2, shade(col, .85), 8, 8);
  } else if (kind === 'ware') {
    boxWalls(BLD.plain, cx, 0, cz, w, h, d, col, 99);
    BLD.roofs.push([new T.PlaneGeometry(w, d), 0x9aa0ad, MX(cx, h, cz, -Math.PI / 2)]);
    [[0, d / 2 + .05, 0], [Math.PI, -d / 2 - .05, 0]].forEach(([ry, oz]) => { for (let x = -w / 2 + 6; x < w / 2 - 3; x += 9) BLD.plain.push([new T.PlaneGeometry(5, 5.5), 0x6d7385, MX(cx + x, 2.75, cz + oz, 0, ry, 0)]); });
  } else {
    boxWalls(BLD.walls, cx, 0, cz, w, h, d, col, 9);
    BLD.roofs.push([new T.PlaneGeometry(w, d), 0xd9c6d6, MX(cx, h, cz, -Math.PI / 2)]);
    BLD.rims.push([new T.BoxGeometry(w + .4, .5, d + .4), srnd() < .5 ? 0xff2fa8 : 0x23f0ff, MX(cx, h + .25, cz)]);
    if (srnd() < .4) BLD.tanks.push([new T.CylinderGeometry(1.2, 1.2, 2.4, 10), 0x8a7aa6, MX(cx + w / 4, h + 1.6, cz - d / 4)]);
    buildingDetails(cx, cz, w, d, h, col);
  }
  if (sign) addSign(cx, cz, w, d, h, sign);
  solids.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h: h + (kind === 'old' || kind === 'house' ? d / 2 : 0) });
}
function finishBuildings() {
  // in Kacheln von 160 m aufteilen, damit Unsichtbares nicht gezeichnet wird
  const add = (list, mat, shadow) => { const by = new Map(); list.forEach(it => { const e = it[2].elements, k = Math.floor(e[12] / 160) + ',' + Math.floor(e[14] / 160); if (!by.has(k)) by.set(k, []); by.get(k).push(it); });
    by.forEach(l => { const m = new T.Mesh(mergeUV(l), mat); m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); }); };
  add(BLD.walls, WALLM = new T.MeshLambertMaterial({ map: winTex, vertexColors: true }), true);
  add(BLD.glass, new T.MeshPhongMaterial({ map: glassTex, vertexColors: true, shininess: 90, specular: 0x8899bb }), true);
  add(BLD.bases, SHOPM = new T.MeshLambertMaterial({ map: shopTex, vertexColors: true }));
  add(BLD.plain, new T.MeshLambertMaterial({ vertexColors: true }), true);
  add(BLD.roofs, new T.MeshLambertMaterial({ vertexColors: true }), true);
  add(BLD.rims, new T.MeshBasicMaterial({ vertexColors: true }));
  add(BLD.tanks, new T.MeshLambertMaterial({ vertexColors: true }), true);
  for (const k in BLD) BLD[k] = [];
}

// Palmen (instanziert)
const palms = [];
function addPalm(x, z, s = 1) { palms.push({ x, z, s, tilt: rand(-.12, .12), rot: rand(0, 6.28) }); }
const TREES2 = [], FIELDS = []; // Nadelbäume im Wald und auf dem Land

const SIGNS = [['CAFÉ', '#ff5fa2'], ['HOTEL', '#23d5ff'], ['KIOSK', '#ffc53d'], ['LUPE', '#23d5ff'], ['GLACE', '#ff5fa2'], ['RADIO', '#5ee38a'], ['KINO', '#ffc53d'], ['PIZZA', '#ff5fa2'], ['SURF', '#23d5ff'], ['BÄCKEREI', '#ffc53d'], ['APOTHEKE', '#5ee38a'], ['BUCHLADEN', '#23d5ff']];
const PLAZA = { x: -40, z: 42 }, BHF = { x: -120, z: -6 };
const RESERVED = [];
const reserve = (x, z, w, d) => RESERVED.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
// Platz mit Brunnen
{
  const cx = PLAZA.x, cz = PLAZA.z;
  const f = new T.Mesh(new T.CylinderGeometry(4, 4.4, 1, 24), lam(0xf6efe6)); f.position.set(cx, .5, cz); f.receiveShadow = true; scene.add(f);
  const fw = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, .2, 24), new T.MeshPhongMaterial({ color: 0x3fd0e0, shininess: 80 })); fw.position.set(cx, 1.02, cz); scene.add(fw);
  const fc = new T.Mesh(new T.CylinderGeometry(.5, .7, 3, 10), lam(0xffd29a)); fc.position.set(cx, 1.5, cz); fc.castShadow = true; scene.add(fc);
  solids.push({ x0: cx - 4.4, x1: cx + 4.4, z0: cz - 4.4, z1: cz + 4.4, h: 1 });
  [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([a, b]) => addPalm(cx + a, cz + b));
  reserve(cx, cz, 32, 32);
}
building(BHF.x, BHF.z, 32, 16, 13, 0xf6efe6, ['BAHNHOF', '#ffc53d', 'z']); reserve(BHF.x, BHF.z + 5, 36, 30);
reserve(5, 59, 50, 6);

/* ---------- Besondere Gebäude ---------- */
const LANDMARKS = [];
{
  const P = (list, g, c, m) => list.push([g, c, m]);
  // Schule mit Sportplatz
  { const x = -122, z = -80; reserve(x, z, 66, 54);
    building(x - 12, z - 14, 34, 12, 11, 0xffd29a, ['SCHULE', '#5ee38a', 'z']); building(x + 12, z - 2, 12, 22, 11, 0xffd29a);
    flatMesh(new T.PlaneGeometry(30, 20), offMat(0x58b86a, -3), .03).position.set(x - 10, .03, z + 12);
    for (const s of [-1, 1]) P(BLD.plain, new T.BoxGeometry(.2, 2.2, 5), 0xffffff, MX(x - 10 + s * 14.5, 1.1, z + 12));
    P(BLD.plain, new T.BoxGeometry(30, .05, .2), 0xffffff, MX(x - 10, .06, z + 2.2)); P(BLD.plain, new T.BoxGeometry(30, .05, .2), 0xffffff, MX(x - 10, .06, z + 21.8)); P(BLD.plain, new T.BoxGeometry(.2, .05, 20), 0xffffff, MX(x - 10, .06, z + 12));
    LANDMARKS.push(['Schule', x, z]); }
  // Spital mit rotem Kreuz und Landeplatz
  { const x = 95, z = -150; reserve(x, z, 54, 52);
    building(x, z - 6, 36, 20, 24, 0xf6f6fb, ['SPITAL', '#ff4f7b', 'z', 6]);
    P(BLD.plain, new T.BoxGeometry(6, 1.6, .3), 0xff3355, MX(x, 18, z + 4.2)); P(BLD.plain, new T.BoxGeometry(1.6, 6, .3), 0xff3355, MX(x, 18, z + 4.2));
    P(BLD.plain, new T.CylinderGeometry(6, 6, .15, 20), 0x3d3a4a, MX(x, 24.1, z - 6)); P(BLD.plain, new T.BoxGeometry(1, .05, 5), 0xffffff, MX(x - 1.5, 24.2, z - 6)); P(BLD.plain, new T.BoxGeometry(1, .05, 5), 0xffffff, MX(x + 1.5, 24.2, z - 6)); P(BLD.plain, new T.BoxGeometry(3, .05, 1), 0xffffff, MX(x, 24.2, z - 6));
    LANDMARKS.push(['Spital', x, z]); }
  // Kirche in der Altstadt
  { const x = -280, z = -12; reserve(x, z, 40, 46);
    boxWalls(BLD.plain, x, 0, z + 4, 12, 10, 24, 0xf6efe6, 99); gable(x, z + 4, 12, 24, 10, 0x8a4a3a); solids.push({ x0: x - 6, x1: x + 6, z0: z - 8, z1: z + 16, h: 14 });
    boxWalls(BLD.plain, x, 0, z - 11, 7, 26, 7, 0xf2e6d0, 99); solids.push({ x0: x - 3.5, x1: x + 3.5, z0: z - 14.5, z1: z - 7.5, h: 26 });
    P(BLD.plain, new T.ConeGeometry(5, 10, 4), 0x3f7a6a, MX(x, 31, z - 11, 0, Math.PI / 4, 0));
    P(BLD.plain, new T.CylinderGeometry(1.6, 1.6, .2, 16), 0xffffff, MX(x, 21, z - 7.4, Math.PI / 2)); P(BLD.plain, new T.BoxGeometry(.15, 1.2, .1), 0x2a2450, MX(x, 21.4, z - 7.25));
    for (let i = 0; i < 4; i++) P(BLD.plain, new T.BoxGeometry(.2, 3, 2), 0x6fb8e0, MX(x + 6.05, 5, z - 4 + i * 5.5));
    LANDMARKS.push(['Kirche', x, z]); }
  // Polizeiposten
  { const x = 165, z = -12; reserve(x, z, 44, 40);
    building(x, z - 6, 28, 14, 10, 0xe9f0ff, ['POLIZEI', '#5aa0ff', 'z']);
    P(BLD.plain, new T.BoxGeometry(28.3, 1, 14.3), 0x2f5fd8, MX(x, 3.6, z - 6));
    LANDMARKS.push(['Polizei', x, z]); }
  // Stadion
  { const x = -40, z = -305; reserve(x, z, 74, 62);
    flatMesh(new T.PlaneGeometry(50, 32), offMat(0x4fae5a, -3), .03).position.set(x, .03, z);
    P(BLD.plain, new T.BoxGeometry(50, .05, .3), 0xffffff, MX(x, .06, z - 15.5)); P(BLD.plain, new T.BoxGeometry(50, .05, .3), 0xffffff, MX(x, .06, z + 15.5)); P(BLD.plain, new T.BoxGeometry(.3, .05, 32), 0xffffff, MX(x, .06, z)); P(BLD.plain, new T.TorusGeometry(4.5, .15, 4, 24), 0xffffff, MX(x, .06, z, Math.PI / 2));
    for (const s of [-1, 1]) { P(BLD.plain, new T.BoxGeometry(.3, 2.4, 7), 0xffffff, MX(x + s * 25, 1.2, z)); P(BLD.plain, new T.BoxGeometry(56, 7, 6), 0xff5fa2, MX(x, 3.5, z + s * 22, s * .5)); solids.push({ x0: x - 28, x1: x + 28, z0: z + s * 22 - 3, z1: z + s * 22 + 3, h: 7 }); }
    LANDMARKS.push(['Stadion', x, z]); }
  // Markthalle
  { const x = 65, z = -305; reserve(x, z, 70, 48);
    building(x, z, 54, 30, 12, 0xffb8d9, ['MARKTHALLE', '#ffc53d', 'z', 8], 'ware');
    P(BLD.plain, new T.CylinderGeometry(15.5, 15.5, 54, 16, 1, false, 0, Math.PI), 0x7fd8d0, MX(x, 12, z, 0, 0, Math.PI / 2, .45, 1, 1));
    for (let i = 0; i < 5; i++) P(BLD.plain, new T.BoxGeometry(4, .3, 3), [0xff5fa2, 0x23d5ff, 0xffc53d, 0x5ee38a, 0xff9e6d][i], MX(x - 20 + i * 10, 3.2, z + 17, .3));
    LANDMARKS.push(['Markthalle', x, z]); }
}

/* ---------- Häuser auf freien Parzellen, je nach Viertel ---------- */
for (let gx = -334; gx < 334; gx += 16) for (let gz = -350; gz < 58; gz += 16) {
  const cx = gx + 8 + (srnd() - .5) * 2, cz = gz + 8 + (srnd() - .5) * 2;
  if (RESERVED.some(([a, b, c, e]) => cx > a - 8 && cx < c + 8 && cz > b - 8 && cz < e + 8)) continue;
  const oldTown = cx < -212, villa = cz < -240, down = Math.abs(cx) < 150 && cz < -25 && cz > -210, coast = cz > 30;
  if (oldTown) { // kleine Häuser mit Ziegeldach, dicht an dicht
    for (const [ox, oz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) {
      const x = cx + ox, z = cz + oz, w = 6.6 + srnd(), d = 6.6 + srnd();
      if (!rectRoadFree(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 1.6)) continue;
      building(x, z, w, d, 6 + srnd() * 6, OLD[Math.floor(srnd() * OLD.length)], srnd() < .08 ? [...SIGNS[Math.floor(srnd() * SIGNS.length)].slice(0, 2), oz > 0 ? 'z' : '-z', 3.6] : null, 'old');
    }
    continue;
  }
  let w = villa ? 9 + srnd() * 2 : 10 + srnd() * 4, d = villa ? 8 + srnd() * 2 : 10 + srnd() * 4;
  let ok = rectRoadFree(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 2.4);
  if (!ok) { w = d = 7.5; ok = rectRoadFree(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 2.4); }
  if (!ok) continue;
  const r = srnd();
  if (villa) { // Villa mit Garten und Pool
    if (r < .15) { park(cx, cz, 13, 13); continue; }
    building(cx - 1.5, cz - 1.5, w - 3, d - 3, 6 + srnd() * 3, pick([0xf6efe6, 0xffe1c4, 0xd9f0ee, 0xffd8e6]), null, srnd() < .6 ? 'house' : 'std');
    flatMesh(new T.PlaneGeometry(3, 2), offMat(0x40c8e8, -4), .04).position.set(cx + w / 2 - 1.2, .04, cz + d / 2 - .4);
    DET.trees.push([cx + w / 2, 0, cz - d / 2 + 1, srnd() * 6, .9]);
    continue;
  }
  if (r < .1) { addPalm(cx + 3, cz - 3, 1.1); park(cx, cz, 13, 13); continue; }
  if (r < .13) { addPalm(cx, cz, 1.1); continue; }
  let side = null;
  if (srnd() < .16) { const c = [['z', cx, cz + d / 2 + 4], ['-z', cx, cz - d / 2 - 4], ['x', cx + w / 2 + 4, cz], ['-x', cx - w / 2 - 4, cz]]; side = c.map(([s, x, z]) => [s, nearestRoad(x, z).d]).sort((a, b) => a[1] - b[1])[0][0]; }
  const sg = side ? [...SIGNS[Math.floor(srnd() * SIGNS.length)].slice(0, 2), side] : null;
  if (down && srnd() < .55) building(cx, cz, w, d, 28 + srnd() * 46, GLASS[Math.floor(srnd() * GLASS.length)], sg, 'glass');
  else if (!coast && cx > 205 && srnd() < .35) building(cx, cz, w, d, 7 + srnd() * 5, PAL[Math.floor(srnd() * PAL.length)], null, 'house');
  else building(cx, cz, w, d, coast ? 14 + srnd() * 16 : 8 + srnd() * (down ? 30 : 20), PAL[Math.floor(srnd() * PAL.length)], sg);
}

/* ---------- Containerhafen ---------- */
const CONTAINERS = [], CRANES = [];
{
  [[395, 0, 30, 18, 11, 0x9fb4c8], [440, 0, 30, 18, 11, 0xd9c6a8], [500, 0, 40, 18, 12, 0xb9a6ff]].forEach(([x, z, w, d, h, c]) => building(x, z, w, d, h, c, null, 'ware'));
  addSign(500, 0, 40, 18, 12, ['HAFEN', '#23d5ff', 'z', 8]);
  const CC = [0xff5fa2, 0x23d5ff, 0xffc53d, 0x5ee38a, 0xff9e6d, 0x3d5a80, 0xb9a6ff];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const x = 392 + c * 15, z = 58 + r * 8; if (srnd() < .15) continue; const n = 1 + Math.floor(srnd() * 3);
    for (let k = 0; k < n; k++) CONTAINERS.push([x, k * 2.6, z, 0, 1, CC[Math.floor(srnd() * CC.length)]]); solids.push({ x0: x - 6.1, x1: x + 6.1, z0: z - 1.25, z1: z + 1.25, h: n * 2.6 }); }
  for (let i = 0; i < 3; i++) { const x = 410 + i * 42, z = 93; CRANES.push([x, z]); solids.push({ x0: x - 6, x1: x - 4.5, z0: z - 4, z1: z - 2.5, h: 30 }, { x0: x + 4.5, x1: x + 6, z0: z - 4, z1: z - 2.5, h: 30 }); }
}
/* ---------- Flugplatz ---------- */
{
  const rw = canvasTex(64, 64, g => { g.fillStyle = '#3d3a4a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffffff'; g.fillRect(29, 4, 6, 26); g.fillRect(2, 0, 2, 64); g.fillRect(60, 0, 2, 64); }); rw.wrapS = rw.wrapT = T.RepeatWrapping;
  const rwm = flatMesh(planeUV(26, 320, 1, 40), new T.MeshLambertMaterial({ map: rw, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), .05); rwm.position.set(360, .05, -642); rwm.rotation.y = Math.PI / 2;
  flatMesh(new T.PlaneGeometry(200, 50), offMat(0x8f8aa0, -1), .03).position.set(370, .03, -600);
  building(380, -590, 60, 14, 9, 0xa7d3e6, ['FLUGHAFEN', '#23d5ff', 'z'], 'glass');
  building(300, -600, 30, 20, 12, 0xd9d9e6, null, 'ware'); building(450, -600, 30, 20, 12, 0xd9d9e6, null, 'ware');
  BLD.plain.push([new T.CylinderGeometry(1.8, 2.2, 22, 10), 0xf6efe6, MX(420, 11, -583)], [new T.CylinderGeometry(3.6, 3, 4, 10), 0x6fb8e0, MX(420, 24, -583)], [new T.CylinderGeometry(3.8, 3.8, .6, 10), 0xffffff, MX(420, 26.3, -583)]);
  solids.push({ x0: 418, x1: 422, z0: -585, z1: -581, h: 27 });
  LANDMARKS.push(['Flugplatz', 380, -600]);
}
/* ---------- Wald, Bauernhöfe, Felder ---------- */
{
  const FIELD = [0xe8d27a, 0xb9d77a, 0xd9b77a, 0x9fd67a, 0xf0e0a0], fp = [];
  let n = 0;
  for (let tries = 0; tries < 12000 && n < (isPhoneEarly ? 900 : 1700); tries++) {
    const x = rand(-760, 740), z = rand(-780, 130); if (ZONES.city(x, z) || ZONES.harbor(x, z) || ZONES.airport(x, z)) continue;
    const forest = ZONES.forest(x, z); if (!forest && Math.random() > .12) continue;
    if (cellAt(x, z) !== 0 || cellAt(x + 2, z) !== 0 || cellAt(x - 2, z) !== 0 || cellAt(x, z + 2) !== 0 || cellAt(x, z - 2) !== 0) continue;
    if (Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.8) < LAKE.rx + 6) continue;
    TREES2.push([x, 0, z, Math.random() * 6, .8 + Math.random() * .7]); stamp(x - .9, z - .9, x + .9, z + .9, (a, b, c) => c === 0 ? 5 : null); n++;
  }
  // Felder und Höfe im Bauernland
  for (let k = 0; k < 70; k++) {
    const x = rand(-700, 680), z = rand(-560, 60), w = 30 + srnd() * 40, d = 24 + srnd() * 30;
    if (ZONES.city(x, z) || ZONES.forest(x, z) || ZONES.harbor(x, z) || ZONES.airport(x, z) || x > 340 && z > -40) continue;
    if (!rectRoadFree(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 3)) continue;
    fp.push([new T.PlaneGeometry(w, d), FIELD[k % FIELD.length], MX(x, 0, z, -Math.PI / 2)]); FIELDS.push([x, z, w, d, FIELD[k % FIELD.length]]);
    for (let s = -d / 2 + 3; s < d / 2; s += 4) fp.push([new T.PlaneGeometry(w - 2, .6), shade(FIELD[k % FIELD.length], .85), MX(x, .01, z + s, -Math.PI / 2)]);
    if (k % 3 === 0) { const hx = x + w / 2 + 9, hz = z; if (rectRoadFree(hx - 8, hz - 8, hx + 8, hz + 8, 1)) { building(hx, hz - 3, 9, 7, 5, 0xf6efe6, null, 'house'); building(hx, hz + 6, 12, 8, 6, 0xc0453a, null, 'ware'); } }
  }
  if (fp.length) { const m = new T.Mesh(mergeUV(fp), new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.position.y = .02; m.receiveShadow = true; scene.add(m); }
}
finishBuildings();
// Promenade-Palmen
for (let x = -324; x <= 324; x += 12) { if (Math.abs(x) < 8 || Math.abs(x - 20) < 6) continue; addPalm(x, PROM + 8.5, 1.15); if (Math.abs(x) > 6 && !blocked(x + 4, 59.3, 1.5)) addPalm(x + 4, 59.3, .9); }
// Pier
const deck = new T.Mesh(new T.BoxGeometry(PIER.x1 - PIER.x0, .5, PIER.z1 - PIER.z0), lam(0xb07a52)); deck.position.set(20, -.15, (PIER.z0 + PIER.z1) / 2); deck.receiveShadow = true; scene.add(deck);
for (let z = PIER.z0 + 6; z < PIER.z1; z += 8) [PIER.x0 + .3, PIER.x1 - .3].forEach(x => { const p = new T.Mesh(new T.CylinderGeometry(.25, .25, 2.2, 6), lam(0x7a5236)); p.position.set(x, .3, z); scene.add(p); });
const cafe = new T.Mesh(new T.BoxGeometry(7, 4, 6), lam(0xff8fb1)); cafe.position.set(20, 2, 139); cafe.castShadow = true; scene.add(cafe);
const awn = new T.Mesh(new T.BoxGeometry(7.6, .3, 2.5), lam(0x23d5ff)); awn.position.set(20, 3.4, 135.5); awn.rotation.x = .25; scene.add(awn);
solids.push({ x0: 16.5, x1: 23.5, z0: 136, z1: 142, h: 4 });
// Leuchtturm
const LH = { x: 190, z: 88 };
for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.CylinderGeometry(2.6 - i * .2, 2.8 - i * .2, 3.5, 16), lam(i % 2 ? 0xffffff : 0xff4f7b)); r.position.set(LH.x, 1.75 + i * 3.5, LH.z); r.castShadow = true; scene.add(r); }
const lamp = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 2.4, 12), new T.MeshBasicMaterial({ color: 0xfff2a8 })); lamp.position.set(LH.x, 22.4, LH.z); scene.add(lamp);
const lroof = new T.Mesh(new T.ConeGeometry(2.2, 2.4, 12), lam(0x2a1b4a)); lroof.position.set(LH.x, 24.8, LH.z); scene.add(lroof);
solids.push({ x0: LH.x - 2.8, x1: LH.x + 2.8, z0: LH.z - 2.8, z1: LH.z + 2.8, h: 25 });
// Strandkiosk + Sonnenschirme
const kio = new T.Mesh(new T.BoxGeometry(5, 3.4, 4), lam(0xffd29a)); kio.position.set(-60, 1.7, 82); kio.castShadow = true; scene.add(kio);
const kr = new T.Mesh(new T.BoxGeometry(6, .4, 5), lam(0x23d5ff)); kr.position.set(-60, 3.6, 82); scene.add(kr);
solids.push({ x0: -62.5, x1: -57.5, z0: 80, z1: 84, h: 3.4 });
const TOWELS = [];
for (let i = 0; i < 50; i++) {
  const x = -322 + i * 13 + srnd() * 4, z = 82 + srnd() * 9; if (Math.abs(x - 20) < 7 || Math.abs(x + 60) < 6 || Math.abs(x - LH.x) < 6 || Math.abs(x + 30) < 5 || Math.abs(x - 52) < 7) continue;
  TOWELS.push([x + 1.6, z + .5]);
  const st = new T.Mesh(new T.CylinderGeometry(.08, .08, 3, 5), lam(0xffffff)); st.position.set(x, 1.5, z); scene.add(st);
  const sc = new T.Mesh(new T.ConeGeometry(2, .8, 8), lam([0xff5fa2, 0x23d5ff, 0xffc53d][i % 3])); sc.position.set(x, 3, z); sc.castShadow = true; scene.add(sc);
  const tw = new T.Mesh(new T.PlaneGeometry(1.4, 2.6), lam([0xffffff, 0xff9e6d, 0x9fe3b4][i % 3])); tw.rotation.x = -Math.PI / 2; tw.position.set(x + 1.6, .03, z + .5); scene.add(tw);
}
// Palmen bauen
{
  const trunkG = new T.CylinderGeometry(.22, .38, 7, 6); trunkG.translate(0, 3.5, 0);
  const leafG = new T.ConeGeometry(.75, 4.6, 4); leafG.rotateZ(-Math.PI / 2); leafG.translate(2.3, 0, 0); leafG.scale(1, .22, 1);
  const tr = new T.InstancedMesh(trunkG, lam(0x9a6b48), palms.length), lf = new T.InstancedMesh(leafG, lam(0x2fae6a), palms.length * 7);
  const d = new T.Object3D(), top = new T.Vector3(); let k = 0;
  palms.forEach((p, i) => {
    d.position.set(p.x, 0, p.z); d.rotation.set(p.tilt, p.rot, p.tilt * .6); d.scale.setScalar(p.s); d.updateMatrix(); tr.setMatrixAt(i, d.matrix);
    top.set(0, 7, 0).applyMatrix4(d.matrix);
    for (let j = 0; j < 7; j++) { d.position.copy(top); d.rotation.set(0, p.rot + j * 6.28 / 7, -.45 - (j % 2) * .2); d.scale.setScalar(p.s); d.updateMatrix(); lf.setMatrixAt(k++, d.matrix); }
  });
  tr.castShadow = lf.castShadow = true; scene.add(tr, lf);
}
// Möwen
const gulls = [];
for (let i = 0; i < 9; i++) {
  const g = new T.Group(); const wm = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
  const w1 = new T.Mesh(new T.PlaneGeometry(1.4, .35), wm), w2 = w1.clone(); w1.position.x = .7; w2.position.x = -.7; g.add(w1, w2);
  g.userData = { r: 20 + Math.random() * 60, s: .2 + Math.random() * .3, h: 18 + Math.random() * 20, a: Math.random() * 6, cx: rand(-60, 60), cz: rand(40, 120), w1, w2 };
  scene.add(g); gulls.push(g);
}

/* ---------------- Bausteine: zusammengefügte Geometrie mit Farben ---------------- */
const VC = new T.MeshLambertMaterial({ vertexColors: true });
const VC2 = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
function mergeParts(list) {
  let n = 0; const gs = list.map(([g, c, m]) => { const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(m); n += q.attributes.position.count; return [q, new T.Color(c)]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  gs.forEach(([q, c]) => { const k = q.attributes.position.count; pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); for (let i = 0; i < k; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; } o += k; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
}
function B() {
  const L = [];
  const api = {
    box(w, h, d, c, x, y, z, rx, ry, rz) { L.push([new T.BoxGeometry(w, h, d), c, M4(x, y, z, rx, ry, rz)]); return api; },
    cyl(rt, rb, h, c, x, y, z, rx, ry, rz, seg = 10, sx = 1, sz = 1) { L.push([new T.CylinderGeometry(rt, rb, h, seg), c, M4(x, y, z, rx, ry, rz, sx, 1, sz)]); return api; },
    sph(r, c, x, y, z, sx = 1, sy = 1, sz = 1, ws = 10, hs = 8) { L.push([new T.SphereGeometry(r, ws, hs), c, M4(x, y, z, 0, 0, 0, sx, sy, sz)]); return api; },
    cap(r, th, c, x, y, z, rx = 0, sx = 1, sy = 1, sz = 1) { L.push([new T.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, th), c, M4(x, y, z, rx, 0, 0, sx, sy, sz)]); return api; },
    tor(r, t, c, x, y, z, rx, ry, rz, seg = 18) { L.push([new T.TorusGeometry(r, t, 6, seg), c, M4(x, y, z, rx, ry, rz)]); return api; },
    tube(a, b, r, c, seg = 6) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b), len = va.distanceTo(vb);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
      L.push([new T.CylinderGeometry(r, r, len, seg), c, new T.Matrix4().compose(va.clone().add(vb).multiplyScalar(.5), q, new T.Vector3(1, 1, 1))]); return api;
    },
    geo(g, c, m) { L.push([g, c, m || new T.Matrix4()]); return api; },
    build() { return mergeParts(L); },
    mesh(mat = VC) { return new T.Mesh(mergeParts(L), mat); }
  };
  return api;
}


/* ---------------- Figuren ---------------- */
/* ---------------- Detektiv-Figur (nach Saschas Zeichnung) ---------------- */
function heroFig(o) {
  const g = new T.Group(), root = new T.Group(); g.add(root);
  const sk = o.skin || 0xe8b48c, coat = o.top || 0xd39a2e, cd = shade(coat, .78), cl = shade(coat, 1.1), pants = o.pants || 0x2f4a4c, shoes = o.shoes || 0x7a4a26, hair = o.hair || 0x8f8a86;
  const vest = o.vest || 0x2c4a3e, tie = 0xa8362e, shirt = 0xf1e6cf, brass = 0xc9a04a, btn = 0x3a2418;
  const seg = (b, parent, x, y, z, mat) => { const piv = new T.Group(); piv.position.set(x, y, z); const m = b.mesh(mat); m.castShadow = true; piv.add(m); parent.add(piv); return piv; };
  // Beine: schlank, lang, Schuhe mit Schnuersenkeln
  const th = [], kn = [];
  [-1, 1].forEach(s => {
    const t = seg(B().cyl(.12, .1, .54, pants, 0, -.27, 0).sph(.12, pants, 0, 0, 0), root, s * .13, HIP, 0);
    const k = seg(B().cyl(.1, .085, .42, pants, 0, -.21, 0).sph(.095, pants, 0, 0, 0).cyl(.095, .1, .07, shade(pants, .85), 0, -.38, .01)
      .box(.17, .11, .34, shoes, 0, -.45, .07).sph(.095, shoes, 0, -.45, .22, 1, .6, 1.1).box(.18, .03, .38, 0x3a2414, 0, -.505, .08)
      .box(.12, .015, .1, shade(shoes, 1.3), 0, -.39, .14).box(.09, .012, .012, 0xe8d8b0, 0, -.382, .12).box(.09, .012, .012, 0xe8d8b0, 0, -.382, .16), t, 0, -.52, 0);
    th.push(t); kn.push(k);
  });
  // Rumpf: Hemd, Weste mit Knoepfen, rote Krawatte
  const tb = B();
  tb.box(.4, .22, .24, pants, 0, HIP + .05, 0).box(.42, .05, .26, 0x3a2414, 0, HIP + .17, 0).box(.06, .05, .02, brass, 0, HIP + .17, .135)
    .cyl(.2, .2, .62, vest, 0, HIP + .5, 0, 0, 0, 0, 12, 1.05, .72)
    .box(.16, .3, .03, shirt, 0, HIP + .74, .14, -.08).box(.11, .07, .03, shirt, -.06, HIP + .86, .135, 0, 0, .5).box(.11, .07, .03, shirt, .06, HIP + .86, .135, 0, 0, -.5)
    .box(.06, .055, .03, shade(tie, .8), 0, HIP + .83, .158).cyl(.035, .06, .34, tie, 0, HIP + .63, .152, -.07, 0, .06, 4).cyl(.06, 0, .06, tie, .01, HIP + .43, .14, 0, 0, 0, 4)
    .box(.09, .36, .025, vest, -.07, HIP + .5, .146, -.05, 0, -.12).box(.09, .36, .025, vest, .07, HIP + .5, .146, -.05, 0, .12);
  [0, 1, 2, 3].forEach(i => tb.sph(.016, 0x8a5a30, .055, HIP + .62 - i * .085, .162));
  tb.cyl(.075, .085, .16, sk, 0, HIP + .93, 0).sph(.13, coat, -.29, HIP + .8, 0, 1, .9, 1).sph(.13, coat, .29, HIP + .8, 0, 1, .9, 1);
  const body = tb.mesh(); body.castShadow = true; root.add(body);
  // Offener Trenchcoat (doppelseitig), Revers, Kragen, Schulterklappen, Guertel, Knoepfe
  const cb = B(), gap = .5, cH = 1.62, cY = HIP + .12;
  const cg = new T.CylinderGeometry(.29, .43, cH, 18, 1, true, gap, Math.PI * 2 - gap * 2);
  cb.geo(cg, coat, M4(0, cY, 0, 0, 0, 0, 1.08, 1, .78));
  cb.geo(new T.CylinderGeometry(.29, .43, cH, 18, 1, true, gap, Math.PI * 2 - gap * 2), cd, M4(0, cY, -.004, 0, 0, 0, -1.04, 1, .75));
  [-1, 1].forEach(s => {
    cb.box(.17, .5, .025, cl, s * .15, HIP + .66, .2, -.12, s * -.45, s * .32).box(.1, .3, .025, cd, s * .19, HIP + .5, .225, -.05, s * -.5, s * .12)
      .box(.13, .03, .2, cd, s * .27, HIP + .87, .02, 0, 0, s * -.15).sph(.02, btn, s * .3, HIP + .88, .1)
      .sph(.03, btn, s * .23, HIP + .3, .3).sph(.03, btn, s * .25, HIP + .0, .29)
      .box(.13, .02, .03, cd, s * .3, HIP - .08, .25, 0, s * -.7, 0)
      .box(.05, .05, .2, coat, s * .4, HIP + .2, -.05, 0, 0, 0).box(.04, .04, .02, brass, s * .42, HIP + .2, .05);
  });
  cb.box(.5, .12, .08, cl, 0, HIP + .93, -.17, .35).box(.42, .05, .04, cd, 0, HIP + .2, -.31, .1).box(.14, .07, .03, cd, 0, HIP + .2, -.335, .1);
  const coatM = cb.mesh(VC2); coatM.castShadow = true; root.add(coatM);
  // Arme: Mantelaermel mit Schnallenriemen; rechts Lupe, links rotes Buch
  const ar = [], el = [];
  [-1, 1].forEach(s => {
    const a = seg(B().cyl(.1, .09, .44, coat, 0, -.22, 0).sph(.1, coat, 0, 0, 0).box(.03, .3, .02, cd, 0, -.2, .095), root, s * .33, HIP + .8, 0);
    const fb = B().cyl(.09, .1, .38, coat, 0, -.19, 0).sph(.09, coat, 0, 0, 0).cyl(.105, .105, .06, cd, 0, -.31, 0).box(.045, .05, .025, brass, s * .05, -.31, .1)
      .cyl(.06, .06, .04, shirt, 0, -.38, 0).sph(.075, sk, 0, -.45, .02, .9, 1.15, .8).box(.03, .1, .05, sk, s * -.06, -.44, .05);
    if (o.lupe && s > 0) fb.tor(.13, .022, o.lupeC || brass, 0, -.66, .05, 0, 0, 0).cyl(.12, .12, .01, 0xcfeaf5, 0, -.66, .05, Math.PI / 2, 0, 0, 16)
      .cyl(.028, .032, .17, 0x5a2a18, 0, -.47, .05, 0, 0, 0, 6).sph(.03, brass, 0, -.54, .05);
    if (o.book && s < 0) fb.box(.06, .3, .22, o.book, .07, -.42, .1).box(.065, .28, .2, 0xf1e6cf, .072, -.42, .095).box(.062, .3, .02, shade(o.book, .7), .07, -.42, -.01);
    const e = seg(fb, a, 0, -.44, 0); e.rotation.x = -.25; ar.push(a); el.push(e);
  });
  // Kopf: laengliches Gesicht, markante Nase, buschige Brauen, Laecheln, graue wellige Haare, Fedora
  const hb = B(), hy = .3;
  hb.sph(.2, sk, 0, hy, .01, 1, 1.28, 1.05, 16, 12).sph(.12, sk, 0, hy - .17, .06, 1.05, .8, 1).sph(.045, sk, -.2, hy + .01, -.01, .5, 1, .8).sph(.045, sk, .2, hy + .01, -.01, .5, 1, .8);
  [-1, 1].forEach(s => {
    hb.sph(.04, 0xffffff, s * .075, hy + .05, .185, 1, .8, .5).sph(.022, 0x2a1810, s * .07, hy + .05, .205).sph(.008, 0xffffff, s * .064, hy + .06, .222)
      .box(.1, .032, .035, shade(hair, .55), s * .08, hy + .12, .195, 0, 0, s * -.22).box(.07, .012, .02, shade(sk, .8), s * .075, hy + .025, .2, 0, 0, s * .1);
  });
  hb.cyl(.012, .05, .16, sk, 0, hy - .01, .25, -1.25, 0, 0, 6).sph(.04, shade(sk, .97), 0, hy - .065, .265, 1, .8, 1).sph(.018, shade(sk, .75), -.03, hy - .075, .25).sph(.018, shade(sk, .75), .03, hy - .075, .25)
    .box(.05, .016, .02, 0x8a3a30, -.045, hy - .155, .2, 0, .3, -.25).box(.05, .016, .02, 0x8a3a30, .045, hy - .155, .2, 0, -.3, .25).box(.04, .016, .02, 0x8a3a30, 0, hy - .165, .208)
    .box(.016, .06, .02, shade(sk, .82), -.1, hy - .12, .17, 0, 0, .3).box(.016, .06, .02, shade(sk, .82), .1, hy - .12, .17, 0, 0, -.3);
  const hs = o.hs || 'short';
  if (hs !== 'bald') {
    hb.cap(.215, 1.15, hair, 0, hy + .05, -.02, -.25, 1.02, 1.1, 1.08);
    [[-1, .0, -.03], [1, .0, -.03], [-1, -.08, -.08], [1, -.08, -.08]].forEach(([x, y, z]) => hb.sph(.06, hair, x * .19, hy + y + .05, z, .7, 1, 1.1).sph(.035, shade(hair, 1.15), x * .215, hy + y + .09, z + .03)); hb.sph(.17, hair, 0, hy - .02, -.07, 1.15, 1, 1);
    if (hs === 'long') hb.box(.4, .42, .14, hair, 0, hy - .12, -.16).cap(.2, 1.4, hair, 0, hy - .1, -.11, Math.PI, 1, .9, .7);
    if (hs === 'bun') hb.sph(.11, hair, 0, hy + .2, -.2);
    if (hs === 'pony') hb.sph(.08, hair, 0, hy + .12, -.24).cyl(.06, .035, .34, hair, 0, hy - .06, -.3, .35, 0, 0, 6);
    if (hs === 'afro') hb.sph(.28, hair, 0, hy + .08, -.08, 1, .95, .9, 12, 8);
  }
  if (o.glasses) { [-1, 1].forEach(s => hb.tor(.055, .011, 0x2a1b10, s * .075, hy + .05, .215, 0, 0, 0, 14)); hb.box(.05, .01, .01, 0x2a1b10, 0, hy + .055, .22); }
  const ht = o.hatType || 'hut', hc = o.hat, hY = hy + .2;
  if (hc && ht === 'hut') {
    const fed = B();
    fed.cyl(.42, .42, .025, hc, 0, 0, 0, 0, 0, 0, 22, 1, .95).tor(.405, .03, shade(hc, 1.1), 0, .025, 0, Math.PI / 2, 0, 0, 24)
      .cyl(.17, .235, .24, hc, 0, .13, -.01, 0, 0, 0, 16, 1.05, .9).sph(.17, hc, 0, .24, -.01, 1.05, .35, .9, 14, 6).cyl(.24, .24, .07, o.band || 0xb8452e, 0, .05, -.01, 0, 0, 0, 16, 1, .9)
      .box(.05, .03, .26, shade(hc, .7), 0, .29, -.01)
      .box(.08, .06, .02, shade(o.band || 0xb8452e, .8), .2, .05, .12, 0, -.9, 0);
    const fm = fed.mesh(); fm.position.set(0, hY + .07, -.01); fm.rotation.set(.12, 0, -.08); fm.castShadow = true;
    var fedM = fm;
  }
  if (hc && ht === 'muetze') hb.cap(.24, 1.2, hc, 0, hy + .06, -.015, -.12, 1.04, 1.08, 1.06).box(.28, .03, .2, shade(hc, .8), 0, hy + .15, .23, -.1, 0, 0).sph(.03, 0xffffff, 0, hy + .3, 0);
  if (hc && ht === 'beret') hb.sph(.27, hc, .04, hy + .25, -.02, 1.05, .38, 1.05, 14, 8).sph(.03, shade(hc, .7), .04, hy + .35, -.02);
  if (hc && ht === 'stroh') hb.cyl(.5, .5, .03, hc, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.21, .24, .24, hc, 0, hy + .36, 0, 0, 0, 0, 16).cyl(.245, .245, .07, 0xff5fa2, 0, hy + .29, 0, 0, 0, 0, 16);
  if (hc && ht === 'zylinder') hb.cyl(.38, .38, .04, hc, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.2, .2, .55, hc, 0, hy + .52, 0, 0, 0, 0, 16).cyl(.205, .205, .08, 0xff5fa2, 0, hy + .3, 0, 0, 0, 0, 16);
  if (hc && ht === 'krone') { hb.cyl(.23, .23, .14, hc, 0, hy + .3, 0, 0, 0, 0, 16); for (let k = 0; k < 6; k++) { const a = k * 1.047; hb.cyl(0, .05, .16, hc, Math.sin(a) * .2, hy + .45, Math.cos(a) * .2, 0, 0, 0, 4).sph(.03, [0xff5fa2, 0x23d5ff, 0x5ee38a][k % 3], Math.sin(a) * .23, hy + .31, Math.cos(a) * .23); } }
  const head = seg(hb, root, 0, HIP + .98, 0); if (fedM) head.add(fedM);
  g.userData = { legL: th[0], legR: th[1], kneeL: kn[0], kneeR: kn[1], armL: ar[0], armR: ar[1], elbL: el[0], elbR: el[1], root, head, ph: 0, step: 0, isHero: true };
  return g;
}
const HIP = 1.0;
function person(o = {}) {
  if (o.hero) return heroFig(o);
  const g = new T.Group(), root = new T.Group(); g.add(root);
  const sk = o.skin || 0xf1c09a, top = o.top || 0x7fd8d0, pants = o.pants || 0x2a2450, shoes = o.shoes || 0x1b1036, hair = o.hair || 0x3a2414;
  const seg = (b, parent, x, y, z, shadow) => { const piv = new T.Group(); piv.position.set(x, y, z); const m = b.mesh(); m.castShadow = !!shadow; piv.add(m); parent.add(piv); return piv; };
  const legCol = o.skirt ? sk : pants, sleeve = o.coat ? top : o.short ? sk : top;
  // Beine mit Knie
  const th = [], kn = [];
  [-1, 1].forEach(s => {
    const t = seg(B().cyl(.15, .12, .52, o.shorts ? pants : legCol, 0, -.26, 0).sph(.15, o.shorts ? pants : legCol, 0, 0, 0), root, s * .15, HIP, 0, o.shadow);
    const k = seg(B().cyl(.12, .09, .46, o.shorts ? sk : legCol, 0, -.23, 0).sph(.11, o.shorts ? sk : legCol, 0, 0, 0)
      .box(.21, .11, .36, shoes, 0, -.48, .07).box(.22, .03, .37, 0xf6efe6, 0, -.535, .07), t, 0, -.52, 0, o.shadow);
    if (o.hero) k.add(B().cyl(.1, .1, .05, shade(legCol, .8), 0, -.38, 0).box(.1, .02, .16, shade(shoes, 1.35), 0, -.42, .12).box(.08, .012, .012, 0xf6efe6, 0, -.41, .1).box(.08, .012, .012, 0xf6efe6, 0, -.41, .14).mesh());
    th.push(t); kn.push(k);
  });
  // Rumpf
  const tb = B();
  tb.box(.46, .24, .28, pants, 0, HIP + .04, 0);
  if (o.skirt) tb.cyl(.25, .42, .5, o.skirt, 0, HIP - .12, 0, 0, 0, 0, 14);
  if (o.coat) {
    tb.cyl(.31, .43, 1.12, top, 0, HIP + .28, 0, 0, 0, 0, 14, 1, .8).cyl(.43, .5, .42, top, 0, HIP - .48, 0, 0, 0, 0, 14, 1, .8).box(.5, .08, .38, 0x4a3020, 0, HIP + .3, 0)
      .box(.14, .24, .05, shade(top, .8), -.14, HIP + .78, .19, 0, .3, 0).box(.14, .24, .05, shade(top, .8), .14, HIP + .78, .19, 0, -.3, 0)
      .sph(.025, 0x2a1b10, .06, HIP + .55, .25).sph(.025, 0x2a1b10, .06, HIP + .42, .27).sph(.025, 0x2a1b10, .06, HIP + .15, .3);
    if (o.hero) {
      const dk = shade(top, .72), lt = shade(top, 1.12);
      if (o.vest) [-1, 1].forEach(s => tb.box(.1, .42, .03, o.vest, s * .085, HIP + .56, .262, -.09).sph(.016, 0x4a3020, s * .045, HIP + .62 - (s > 0 ? .0 : .1), .285));
      tb.box(.15, .26, .03, 0xf6efe6, 0, HIP + .72, .262, -.09).box(.065, .24, .02, 0xb5304a, 0, HIP + .69, .282, -.09).box(.08, .05, .025, 0x8a1f36, 0, HIP + .8, .284)
        .box(.12, .03, .03, dk, -.17, HIP + .14, .285, 0, .5, 0).box(.12, .03, .03, dk, .17, HIP + .14, .285, 0, -.5, 0)
        .box(.11, .02, .03, dk, -.16, HIP + .58, .245, 0, .45, 0)
        .box(.1, .09, .03, 0xffc53d, 0, HIP + .3, .305).box(.06, .05, .035, 0x4a3020, 0, HIP + .3, .31)
        .cyl(.05, .05, .02, 0xffc53d, .16, HIP + .6, .25, Math.PI / 2, 0, -.45, 6).sph(.022, 0x23d5ff, .165, HIP + .6, .265)
        .box(.12, .025, .2, dk, -.3, HIP + .935, 0).box(.12, .025, .2, dk, .3, HIP + .935, 0).sph(.018, 0xffc53d, -.3, HIP + .95, .07).sph(.018, 0xffc53d, .3, HIP + .95, .07)
        .cyl(.2, .26, .16, dk, 0, HIP + .9, -.03, -.25, 0, 0, 14).box(.42, .04, .05, lt, 0, HIP + .02, -.33, .1);
    }
  } else {
    tb.cyl(.3, .25, .74, top, 0, HIP + .5, 0, 0, 0, 0, 12, 1, .72);
    if (o.stripe) tb.cyl(.305, .29, .1, o.stripe, 0, HIP + .6, 0, 0, 0, 0, 12, 1, .73);
    tb.box(.2, .06, .08, shade(top, .85), 0, HIP + .84, .15);
  }
  tb.sph(.13, top, -.3, HIP + .8, 0).sph(.13, top, .3, HIP + .8, 0).cyl(.09, .1, .2, sk, 0, HIP + .92, 0);
  if (o.accent) tb.cyl(.17, .2, .12, o.accent, 0, HIP + .9, 0);
  if (o.bag) tb.box(.08, .06, .62, shade(o.bag, .7), 0, HIP + .52, .0, -.75, 0, 0).box(.12, .34, .32, o.bag, .34, HIP + .2, -.05);
  const body = tb.mesh(); body.castShadow = true; root.add(body);
  // Arme mit Ellbogen
  const ar = [], el = [];
  [-1, 1].forEach(s => {
    const ab = B().cyl(.09, .08, .42, sleeve, 0, -.21, 0); if (o.short && !o.coat) ab.cyl(.105, .1, .2, top, 0, -.08, 0);
    const a = seg(ab, root, s * .36, HIP + .78, 0, o.shadow);
    const fb = B().cyl(.075, .065, .36, o.coat || !o.short ? (o.coat ? top : sleeve) : sk, 0, -.18, 0).sph(.08, sk, 0, -.42, .01, 1, 1.15, .8).sph(.08, o.coat ? top : sleeve, 0, 0, 0);
    if (o.coat) fb.cyl(.09, .09, .06, shade(top, .8), 0, -.33, 0);
    if (o.hero) { fb.sph(.085, 0x5a3a24, 0, -.42, .01, 1, 1.15, .8).box(.04, .1, .06, 0x5a3a24, s * -.06, -.42, .05); if (s < 0) fb.cyl(.08, .08, .045, 0x2a1b4a, 0, -.29, 0).box(.06, .01, .06, 0xd8d8e8, 0, -.29, .075, Math.PI / 2); }
    if (o.book && s < 0) fb.box(.07, .3, .23, o.book, .02, -.36, .1).box(.075, .28, .015, 0xf6efe6, .02, -.36, -.02).box(.072, .02, .2, shade(o.book, .7), .02, -.22, .1);
    if (o.lupe && s > 0) fb.tor(.15, .03, o.lupeC || 0xffc53d, 0, -.5, .2, 0, Math.PI / 2, 0).cyl(.035, .035, .2, 0x4a3020, 0, -.4, .08, 1.2, 0, 0, 6);
    const e = seg(fb, a, 0, -.42, 0, o.shadow); e.rotation.x = -.25;
    ar.push(a); el.push(e);
  });
  // Kopf mit Gesicht und Frisur
  const hb = B(), hy = .3;
  hb.sph(.26, sk, 0, hy, 0, 1, 1.12, 1.02, 16, 12).sph(.06, sk, -.255, hy, 0, .5, 1, 1).sph(.06, sk, .255, hy, 0, .5, 1, 1);
  [-1, 1].forEach(s => {
    hb.sph(.052, 0xffffff, s * .095, hy + .03, .215, 1, 1, .55).sph(.028, o.eyes || 0x3a2414, s * .095, hy + .03, .245).sph(.01, 0xffffff, s * .085, hy + .045, .27)
      .box(.11, .025, .03, shade(hair, .9), s * .1, hy + .115, .235, 0, 0, s * -.12);
  });
  hb.cyl(.0, .045, .11, shade(sk, .92), 0, hy - .02, .27, -1.35, 0, 0, 6).box(.1, .022, .03, 0xb5524f, 0, hy - .12, .235).box(.06, .015, .02, 0xe07070, 0, hy - .135, .23);
  if (o.beard) hb.cap(.24, 1.1, hair, 0, hy - .05, .02, Math.PI, 1, .8, 1);
  const hs = o.hs || 'short';
  if (hs !== 'bald') {
    hb.cap(.275, hs === 'cap' ? 1.25 : 1.32, hs === 'cap' ? o.capC || 0xff5fa2 : hair, 0, hy + .03, -.015, -.12, 1.02, 1.06, 1.04);
    if (hs === 'long') hb.box(.5, .5, .16, hair, 0, hy - .12, -.17).cap(.24, 1.4, hair, 0, hy - .1, -.12, Math.PI, 1, .9, .7);
    if (hs === 'bun') hb.sph(.12, hair, 0, hy + .28, -.15);
    if (hs === 'pony') hb.sph(.08, hair, 0, hy + .2, -.26).cyl(.07, .04, .36, hair, 0, hy + .02, -.33, .35, 0, 0, 6);
    if (hs === 'afro') hb.sph(.32, hair, 0, hy + .12, -.1, 1, .95, .9, 12, 8);
    if (hs === 'cap') hb.box(.3, .03, .2, o.capC || 0xff5fa2, 0, hy + .15, .27, -.1, 0, 0);
  }
  const ht = o.hatType || 'hut';
  if (o.hat && ht === 'hut') hb.cyl(.5, .5, .04, o.hat, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.26, .3, .32, o.hat, 0, hy + .41, 0, 0, 0, 0, 16).cyl(.305, .305, .08, o.band || o.accent || 0x23d5ff, 0, hy + .3, 0, 0, 0, 0, 16);
  if (o.hat && ht === 'muetze') hb.cap(.29, 1.2, o.hat, 0, hy + .05, -.015, -.12, 1.04, 1.08, 1.06).box(.32, .03, .22, shade(o.hat, .8), 0, hy + .16, .28, -.1, 0, 0).sph(.035, 0xffffff, 0, hy + .36, 0);
  if (o.hat && ht === 'beret') hb.sph(.31, o.hat, .04, hy + .3, -.02, 1.05, .38, 1.05, 14, 8).sph(.035, shade(o.hat, .7), .04, hy + .42, -.02);
  if (o.hat && ht === 'stroh') hb.cyl(.58, .58, .03, o.hat, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.25, .28, .26, o.hat, 0, hy + .37, 0, 0, 0, 0, 16).cyl(.285, .285, .07, 0xff5fa2, 0, hy + .3, 0, 0, 0, 0, 16);
  if (o.hat && ht === 'zylinder') hb.cyl(.42, .42, .04, o.hat, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.24, .24, .6, o.hat, 0, hy + .55, 0, 0, 0, 0, 16).cyl(.245, .245, .08, 0xff5fa2, 0, hy + .32, 0, 0, 0, 0, 16);
  if (o.hat && ht === 'krone') { hb.cyl(.27, .27, .16, o.hat, 0, hy + .32, 0, 0, 0, 0, 16); for (let k = 0; k < 6; k++) { const a = k * 1.047; hb.cyl(0, .06, .18, o.hat, Math.sin(a) * .23, hy + .48, Math.cos(a) * .23, 0, 0, 0, 4).sph(.035, [0xff5fa2, 0x23d5ff, 0x5ee38a][k % 3], Math.sin(a) * .26, hy + .33, Math.cos(a) * .26); } }
  if (o.hero) {
    [-1, 1].forEach(s => { hb.sph(.045, 0xff9e8a, s * .15, hy - .07, .205, 1, .6, .4).box(.05, .14, .06, hair, s * .245, hy - .02, .06).sph(.022, shade(sk, .8), s * .265, hy, .01); [0, 1, 2].forEach(i => hb.sph(.009, 0xb5733e, s * (.12 + i * .03), hy - .03 - (i % 2) * .02, .235)); });
    if (o.glasses) { [-1, 1].forEach(s => hb.tor(.075, .014, 0x2a1b10, s * .095, hy + .03, .268, 0, 0, 0, 14).box(.1, .012, .012, 0x2a1b10, s * .21, hy + .05, .2, 0, s * .9, 0));
    hb.box(.06, .012, .012, 0x2a1b10, 0, hy + .05, .272); }
    if (o.hat && ht === 'hut') hb.box(.03, .2, .015, 0x23d5ff, .2, hy + .5, -.12, -.4, 0, -.5).box(.02, .14, .02, 0xffc53d, .16, hy + .44, -.14, -.4, 0, -.5);
  }
  if (o.glasses && !o.hero) hb.box(.46, .1, .04, 0x120a28, 0, hy + .03, .265).box(.04, .03, .3, 0x120a28, -.23, hy + .04, .12).box(.04, .03, .3, 0x120a28, .23, hy + .04, .12);
  const head = seg(hb, root, 0, HIP + .98, 0, o.shadow);
  g.userData = { legL: th[0], legR: th[1], kneeL: kn[0], kneeR: kn[1], armL: ar[0], armR: ar[1], elbL: el[0], elbR: el[1], root, head, ph: Math.random() * 6, step: 0 };
  return g;
}
function animPerson(p, speed, dt) {
  const u = p.userData; u.ph += dt * (2 + speed * 1.25); const a = Math.min(speed / 7, 1.2) * .7, s = Math.sin(u.ph) * a, c = Math.cos(u.ph);
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * .8; u.armR.rotation.x = s * .8;
  u.kneeL.rotation.x = Math.max(0, -c) * a * 1.5; u.kneeR.rotation.x = Math.max(0, c) * a * 1.5;
  u.elbL.rotation.x = u.elbR.rotation.x = -.2 - a * .5; u.armL.rotation.z = u.armR.rotation.z = 0;
  u.root.position.y = a ? Math.abs(c) * .05 * a : Math.sin(u.ph * .7) * .006; u.root.rotation.x = a * .12;
  if (u.isHero) { u.armL.rotation.x *= .35; u.armL.rotation.x -= .1; u.elbL.rotation.x = -1.3; if (a < .08) { u.armR.rotation.x = -1.25; u.armR.rotation.z = .2; u.elbR.rotation.x = -1.05; } }
}
function posePerson(p, kind, ph = 0) {
  const u = p.userData; u.root.position.y = 0; u.root.rotation.x = kind === 'moto' ? .3 : kind === 'pedal' ? .25 : .05;
  let tl = 0, tr = 0, kl = 0, kr = 0, ar = -.9, ea = -.4;
  if (kind === 'drive') { tl = tr = -1.45; kl = kr = 1.4; ar = -1.0; ea = -.5; }
  if (kind === 'moto') { tl = tr = -1.15; kl = kr = 1.75; ar = -1.15; ea = -.25; }
  if (kind === 'pedal') { const s = Math.sin(ph) * .45; tl = -1.05 + s; tr = -1.05 - s; kl = 1.2 - s * .9; kr = 1.2 + s * .9; ar = -1.05; ea = -.3; }
  if (kind === 'stand') { tl = -.08; tr = .12; kl = .12; kr = .06; ar = -.95; ea = -.55; }
  u.legL.rotation.x = tl; u.legR.rotation.x = tr; u.kneeL.rotation.x = kl; u.kneeR.rotation.x = kr;
  u.armL.rotation.x = u.armR.rotation.x = ar; u.elbL.rotation.x = u.elbR.rotation.x = ea; u.armL.rotation.z = -.12; u.armR.rotation.z = .12;
  if (u.isHero && kind === 'stand') { u.armL.rotation.x = -.15; u.elbL.rotation.x = -1.3; u.armR.rotation.x = -1.25; u.armR.rotation.z = .2; u.elbR.rotation.x = -1.05; }
}
const SKINS = [0xf1c09a, 0xe8b48c, 0xc68a5e, 0x8d5a3a, 0x6b4128, 0xf6d3b3];
const HAIRS = [0x8f8a86, 0x1b1036, 0x3a2414, 0x6b4226, 0xd9a441, 0xb5533c, 0xdedede, 0x2a1b10];
const TOPS = [0xff8fb1, 0x7fd8d0, 0xffd29a, 0xf6efe6, 0xb9a6ff, 0xff9e6d, 0x9fe3b4, 0x23d5ff, 0xffc53d, 0xff5fa2, 0x5ee38a, 0xffffff, 0x3d5a80];
const PANTS = [0x2a2450, 0x3d5a80, 0xe9d6c8, 0x5a4a3a, 0x1b1036, 0x7a8a6a, 0x9a7b5a, 0xf6efe6];
function citizen(extra = {}) {
  const skirt = Math.random() < .22, hs = pick(skirt ? ['long', 'bun', 'pony', 'afro', 'long'] : ['short', 'short', 'cap', 'afro', 'bald', 'long', 'pony', 'bun']);
  return person(Object.assign({ skin: pick(SKINS), hair: pick(HAIRS), top: pick(TOPS), pants: pick(PANTS), shoes: pick([0x1b1036, 0xf6efe6, 0xff5fa2, 0x5a3a24, 0x23d5ff]),
    hs, skirt: skirt ? pick(TOPS) : null, short: Math.random() < .6, shorts: !skirt && Math.random() < .3, stripe: Math.random() < .3 ? pick(TOPS) : null,
    glasses: Math.random() < .2, beard: !skirt && hs !== 'long' && Math.random() < .14, bag: Math.random() < .25 ? pick([0x8a5a3a, 0xff5fa2, 0x23d5ff, 0x2a1b4a]) : null, capC: pick(TOPS) }, extra));
}
const hero = person({ top: 0xc9a36b, coat: true, hero: true, hat: 0x5a3a24, accent: 0x23d5ff, lupe: true, glasses: true, hair: 0x3a2414, skin: 0xf1c09a, pants: 0x2a2450, shoes: 0x5a3220, bag: 0x7a4a2a, shadow: true }); scene.add(hero);

/* ---------------- Fahrzeuge ---------------- */
const wheelGeoC = {};
function carWheel(r = .45, w = .34) {
  const k = r + '|' + w;
  if (!wheelGeoC[k]) wheelGeoC[k] = B().cyl(r, r, w, 0x1b1036, 0, 0, 0, 0, 0, Math.PI / 2, 16).cyl(r * .58, r * .58, w + .02, 0xd8d8e8, 0, 0, 0, 0, 0, Math.PI / 2, 10).cyl(r * .2, r * .2, w + .05, 0x8a8aa0, 0, 0, 0, 0, 0, Math.PI / 2, 6).build();
  const m = new T.Mesh(wheelGeoC[k], VC); m.userData.r = r; return m;
}
function spokeWheel(r = .5, t = .05, col = 0x1b1036, solid = false) {
  const k = 's' + r + '|' + t + solid;
  if (!wheelGeoC[k]) { const b = B().tor(r, t, col, 0, 0, 0, 0, Math.PI / 2, 0, 20).cyl(.06, .06, .14, 0x8a8aa0, 0, 0, 0, 0, 0, Math.PI / 2, 8);
    if (solid) b.cyl(r * .7, r * .7, .06, 0x5a5a70, 0, 0, 0, 0, 0, Math.PI / 2, 12); else for (let i = 0; i < 6; i++) b.box(.015, r * 2, .015, 0xcfcfe0, 0, 0, 0, i * Math.PI / 6, 0, 0);
    wheelGeoC[k] = b.build(); }
  const m = new T.Mesh(wheelGeoC[k], VC); m.userData.r = r + t; return m;
}
function makeCarMesh(style, col) {
  const g = new T.Group(), b = B(), glass = 0x2b3d63, trim = 0x2a2450, light = 0xfff2a8, red = 0xff3355;
  let L = 4.6, W = 2.2, wr = .45, wz = 1.45;
  if (style === 'mini') { L = 3.6; wz = 1.1; }
  if (style === 'van') { L = 5.0; wz = 1.7; wr = .5; }
  const hl = L / 2;
  if (style === 'van') {
    b.box(W, 1.75, L - .4, col, 0, 1.35, -.2).box(W, .9, .7, col, 0, .95, hl - .35).box(W - .1, .8, .08, glass, 0, 1.7, hl - .62, -.25, 0, 0)
      .box(W + .02, .55, 2.6, glass, 0, 1.75, -.5).box(W + .04, .14, L, 0xf6efe6, 0, 1.15, 0).box(W + .02, .35, L + .04, trim, 0, .55, 0);
  } else {
    b.box(W, .62, L, col, 0, .78, 0).box(W - .06, .26, 1.4, shade(col, 1.08), 0, 1.18, hl - .8, .08, 0, 0).box(W + .03, .18, L - 1.6, trim, 0, .52, 0);
    if (style === 'cabrio') {
      b.box(W - .3, .1, 2.6, 0x3a2a3a, 0, 1.12, -.6).box(.75, .14, .7, 0xf3d9c0, .48, 1.2, -.4).box(.75, .14, .7, 0xf3d9c0, -.48, 1.2, -.4).box(.75, .55, .14, 0xf3d9c0, .48, 1.5, -.78, -.15, 0, 0).box(.75, .55, .14, 0xf3d9c0, -.48, 1.5, -.78, -.15, 0, 0)
        .box(.3, .2, .12, 0xf3d9c0, .48, 1.86, -.82).box(.3, .2, .12, 0xf3d9c0, -.48, 1.86, -.82).box(1.8, .4, .45, 0xf3d9c0, 0, 1.3, -1.45)
        .box(.5, .05, L + .02, 0xffffff, 0, 1.1, 0).tor(.2, .03, trim, .48, 1.42, .35, -1.0, 0, 0, 12).box(W - .1, .05, .06, trim, 0, 1.73, .36, -.5, 0, 0).box(.05, .6, .06, trim, W / 2 - .07, 1.45, .45, -.5, 0, 0).box(.05, .6, .06, trim, -W / 2 + .07, 1.45, .45, -.5, 0, 0);
      const ws = new T.Mesh(new T.BoxGeometry(W - .15, .55, .03), new T.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: .4, shininess: 90 })); ws.position.set(0, 1.45, .46); ws.rotation.x = -.5; g.add(ws);
    } else {
      const cl = style === 'kombi' ? 2.9 : style === 'mini' ? 1.9 : 2.3, cz = style === 'kombi' ? -.5 : style === 'mini' ? -.25 : -.25;
      b.box(W - .2, .7, cl, glass, 0, 1.43, cz).box(W - .14, .1, cl - .3, col, 0, 1.83, cz - .05).box(.12, .72, .12, col, W / 2 - .14, 1.43, cz + cl / 2 - .1).box(.12, .72, .12, col, -W / 2 + .14, 1.43, cz + cl / 2 - .1)
        .box(.12, .72, .12, col, W / 2 - .14, 1.43, cz).box(.12, .72, .12, col, -W / 2 + .14, 1.43, cz);
      if (style === 'taxi') b.box(.8, .25, .35, 0xffffff, 0, 2.0, cz).box(.82, .08, .37, 0x1b1036, 0, 1.92, cz);
      if (style === 'polizei') b.box(W + .04, .2, L - .5, 0x2f5fd8, 0, .86, 0).box(W + .04, .08, L - .5, 0xffc53d, 0, .99, 0).box(1.5, .1, .5, 0x1b1036, 0, 1.9, cz);
    }
  }
  // Lichter, Stossstangen, Nummernschilder, Spiegel
  b.box(W + .06, .22, .22, 0xd8d8e8, 0, .5, hl).box(W + .06, .22, .22, 0xd8d8e8, 0, .5, -hl)
    .box(.42, .2, .05, light, .72, .88, hl + .01).box(.42, .2, .05, light, -.72, .88, hl + .01).box(.36, .16, .05, red, .76, .88, -hl - .01).box(.36, .16, .05, red, -.76, .88, -hl - .01)
    .box(.6, .17, .04, 0xffffff, 0, .55, hl + .12).box(.6, .17, .04, 0xffffff, 0, .55, -hl - .12)
    .box(.2, .14, .1, col, W / 2 + .08, 1.18, style === 'van' ? hl - .8 : .55).box(.2, .14, .1, col, -W / 2 - .08, 1.18, style === 'van' ? hl - .8 : .55)
    .box(.02, .5, L * .5, shade(col, .85), W / 2 + .005, .82, -.1).box(.02, .5, L * .5, shade(col, .85), -W / 2 - .005, .82, -.1);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const wheels = [];
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const w = carWheel(wr); w.position.set(sx * (W / 2 - .05), wr, sz * wz); g.add(w); wheels.push(w); });
  g.userData = { wheels, len: L, wid: W };
  return g;
}
function makeBike(type, col) {
  const g = new T.Group(), b = B(), elec = type === 'ebike', dark = 0x1b1036, chrome = 0xcfcfe0;
  const R0 = [0, .52, -.82], F0 = [0, .52, .82], BB = [0, .46, -.08], SP = [0, 1.32, -.36], HT = [0, 1.28, .56], HB = [0, 1.02, .66];
  b.tube(R0, BB, .035, col).tube(R0, SP, .035, col).tube(BB, SP, .05, col).tube(SP, HT, .045, col).tube(BB, HB, elec ? .085 : .05, col).tube(HB, HT, .055, col).tube(HB, F0, .04, chrome)
    .tube(HT, [0, 1.55, .5], .035, dark).box(.8, .05, .05, dark, 0, 1.55, .48).box(.12, .07, .07, 0x5a3a24, .4, 1.55, .48).box(.12, .07, .07, 0x5a3a24, -.4, 1.55, .48)
    .tube(SP, [0, 1.45, -.4], .03, chrome).box(.2, .08, .4, dark, 0, 1.48, -.4).cyl(.13, .13, .04, 0x8a8aa0, .06, .46, -.08, 0, 0, Math.PI / 2, 12)
    .box(.04, .25, .04, dark, .12, .36, -.06).box(.18, .03, .08, dark, .16, .24, -.04).box(.04, .25, .04, dark, -.12, .56, -.1).box(.18, .03, .08, dark, -.16, .68, -.12)
    .cap(.58, 1.0, col, 0, .52, -.82, 0, .12, 1, 1).cap(.58, 1.0, col, 0, .52, .82, 0, .12, 1, 1).sph(.08, 0xfff2a8, 0, 1.3, .66);
  if (elec) b.box(.18, .5, .14, dark, 0, .8, .26, -.95, 0, 0).cyl(.16, .16, .14, 0x5a5a70, 0, .52, -.82, 0, 0, Math.PI / 2, 12).box(.5, .06, .6, dark, 0, 1.0, -.8).sph(.04, 0x5ee38a, .05, .95, .25);
  else b.box(.5, .32, .36, 0xb07a52, 0, 1.2, .95).box(.5, .04, .6, chrome, 0, .98, -.85);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const wr = spokeWheel(.5, .055), wf = spokeWheel(.5, .055); wr.position.set(...R0); wf.position.set(...F0); g.add(wr, wf);
  g.userData = { wheels: [wr, wf], len: 2.2, wid: .7 };
  return g;
}
function makeScooter(col) {
  const g = new T.Group(), b = B(), dark = 0x1b1036;
  b.box(.34, .1, 1.25, dark, 0, .26, -.05).box(.36, .04, 1.1, 0x3a3a4a, 0, .32, -.05).tube([0, .26, .55], [0, 1.95, .42], .05, col).tube([0, .26, .55], [0, .26, .62], .04, col)
    .box(.7, .05, .05, dark, 0, 1.95, .42).box(.12, .07, .07, dark, .33, 1.95, .42).box(.12, .07, .07, dark, -.33, 1.95, .42).sph(.07, 0xfff2a8, 0, 1.6, .5)
    .cap(.3, 1.1, col, 0, .22, -.62, 0, .5, 1, 1).box(.1, .06, .05, 0xff3355, 0, .33, -.7);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const wr = spokeWheel(.2, .06, dark, true), wf = spokeWheel(.2, .06, dark, true); wr.position.set(0, .26, -.55); wf.position.set(0, .26, .62); g.add(wr, wf);
  g.userData = { wheels: [wr, wf], len: 1.5, wid: .6 };
  return g;
}
function makePlaneMesh(col) {
  const g = new T.Group(), w = 0xf6efe6, dark = 0x1b1036, gl = 0x7fd8ff;
  const b = B().cyl(.78, .58, 6, col, 0, 1.6, .3, Math.PI / 2, 0, 0, 14).sph(.78, col, 0, 1.6, 3.3, 1, 1, .7).cyl(.58, .16, 3.2, col, 0, 1.72, -4.3, Math.PI / 2, 0, 0, 12)
    .sph(.62, gl, 0, 2.15, 1.3, .95, .65, 1.5).box(1.4, .04, .9, gl, 0, 1.9, -.4)
    .box(11.5, .18, 1.7, w, 0, 2.45, .7).box(11.52, .2, .3, col, 0, 2.45, .05).box(.5, .19, 1.72, col, 5.5, 2.45, .7).box(.5, .19, 1.72, col, -5.5, 2.45, .7)
    .box(.1, .9, .1, dark, 1.1, 2.0, .7, 0, 0, .5).box(.1, .9, .1, dark, -1.1, 2.0, .7, 0, 0, -.5)
    .box(3.8, .12, 1.1, w, 0, 1.85, -5.6).box(.12, 1.7, 1.3, col, 0, 2.65, -5.6).box(.13, .4, .5, w, 0, 3.1, -5.7)
    .box(.08, .9, .08, dark, 1.1, .8, .7).box(.08, .9, .08, dark, -1.1, .8, .7).box(.08, .9, .08, dark, 0, .9, 2.7)
    .sph(.22, 0xffc53d, 0, 1.6, 3.95).box(.7, .15, .02, 0xff3355, 5.8, 2.45, .4).box(.7, .15, .02, 0x5ee38a, -5.8, 2.45, .4);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const prop = new T.Group(); prop.position.set(0, 1.6, 4.05); prop.add(B().box(.2, 2.5, .05, dark, 0, 0, 0).box(2.5, .2, .05, dark, 0, 0, 0).mesh()); g.add(prop);
  const wheels = [[1.1, .35, .7], [-1.1, .35, .7], [0, .3, 2.7]].map(([x, y, z]) => { const m = carWheel(y, .24); m.position.set(x, y, z); g.add(m); return m; });
  g.userData = { wheels, len: 9.6, wid: 3, prop }; return g;
}
function makeHeliMesh(col) {
  const g = new T.Group(), dark = 0x1b1036, gl = 0x7fd8ff;
  const b = B().sph(1.3, col, 0, 1.6, .3, 1, .9, 1.5).sph(1.0, gl, 0, 1.85, 1.15, .92, .72, 1.05).cyl(.32, .14, 4.6, col, 0, 1.95, -3.5, Math.PI / 2, 0, 0, 10)
    .box(.1, 1.3, .9, col, 0, 2.5, -5.7).box(1.6, .08, .5, col, 0, 2.0, -5.4).box(2.62, .25, .4, 0xffffff, 0, 1.6, -.3)
    .cyl(.13, .13, .6, dark, 0, 3.0, .3, 0, 0, 0, 8).box(.6, .3, 1.1, shade(col, .8), 0, 2.7, .1)
    .box(.12, .12, 3.8, dark, .95, .1, .3).box(.12, .12, 3.8, dark, -.95, .1, .3)
    .box(.09, .7, .09, dark, .95, .45, -.5).box(.09, .7, .09, dark, -.95, .45, -.5).box(.09, .7, .09, dark, .95, .45, 1.1).box(.09, .7, .09, dark, -.95, .45, 1.1);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const rotor = new T.Group(); rotor.position.set(0, 3.3, .3); rotor.add(B().box(9, .06, .32, dark, 0, 0, 0).box(.32, .06, 9, dark, 0, 0, 0).cyl(.22, .22, .15, 0x8a8aa0, 0, 0, 0).mesh()); g.add(rotor);
  const tr = new T.Group(); tr.position.set(.18, 2.5, -5.75); tr.add(B().box(.05, 1.3, .14, dark, 0, 0, 0).box(.05, .14, 1.3, dark, 0, 0, 0).mesh()); g.add(tr);
  g.userData = { wheels: [], len: 6.5, wid: 2.6, prop: rotor, tail: tr }; return g;
}
/* ---------------- Wasserfahrzeuge ---------------- */
const BOATS = {
  jetski(col) {
    const g = new T.Group(), dark = 0x1b1036;
    const b = B().box(1.05, .5, 2.4, col, 0, .3, -.2).sph(.55, col, 0, .32, 1.05, .95, .45, 1.4).box(1.1, .12, 2.5, 0xffffff, 0, .08, -.2)
      .box(.5, .28, 1.2, dark, 0, .68, -.45).box(.25, .5, .25, dark, 0, .75, .5, -.5, 0, 0).box(.9, .08, .08, dark, 0, 1.05, .6).box(.6, .2, .4, 0x7fd8ff, 0, .6, .75, -.4, 0, 0);
    const m = b.mesh(); m.castShadow = true; g.add(m); g.userData = { wheels: [], len: 3, wid: 1.2 }; return g;
  },
  ruderboot(col) {
    const g = new T.Group(), wood = 0x9a6b48, lt = 0xd9b07a;
    const b = B().box(1.5, .55, 3.6, wood, 0, .28, 0).box(1.2, .2, 3.4, lt, 0, .1, 0).sph(.75, wood, 0, .3, 1.8, 1, .4, 1.1).box(.12, .12, 3.62, col, .72, .6, 0).box(.12, .12, 3.62, col, -.72, .6, 0).box(1.5, .12, .12, col, 0, .6, -1.8)
      .box(1.3, .08, .35, wood, 0, .45, -.3).box(1.3, .08, .3, wood, 0, .45, 1.1).box(1.3, .08, .3, wood, 0, .45, -1.4);
    const m = b.mesh(); m.castShadow = true; g.add(m);
    const oars = [-1, 1].map(sd => { const o = new T.Group(); o.position.set(sd * .78, .62, .05); o.add(B().box(.06, .06, 2.6, wood, sd * 1.1, 0, 0, 0, sd * 1.2, 0).box(.05, .3, .5, lt, sd * 2.2, -.1, -.6, 0, sd * 1.2, 0).mesh()); g.add(o); return o; });
    g.userData = { wheels: [], len: 3.8, wid: 1.6, oars }; return g;
  },
  pedalo(col) {
    const g = new T.Group(), w = 0xf6efe6;
    const b = B().cyl(.42, .42, 3.4, w, .85, .3, 0, Math.PI / 2, 0, 0, 10).cyl(.42, .42, 3.4, w, -.85, .3, 0, Math.PI / 2, 0, 0, 10).sph(.42, w, .85, .3, 1.7).sph(.42, w, -.85, .3, 1.7)
      .box(2.1, .12, 2.6, col, 0, .62, 0).box(1.9, .25, .6, col, 0, .82, -.5).box(1.9, .7, .12, col, 0, 1.1, -.85)
      .box(.9, .08, 2.6, 0xffc53d, 0, 1.55, -1.3, -.55, 0, 0).box(.1, 1.6, .1, 0x8a8aa0, .45, 1.4, -2.0).box(.1, 1.6, .1, 0x8a8aa0, -.45, 1.4, -2.0).box(1, .1, .1, 0x8a8aa0, 0, 2.2, -2.0)
      .cyl(.45, .45, .5, 0x8a8aa0, 0, .55, -1.55, 0, 0, Math.PI / 2, 12);
    const m = b.mesh(); m.castShadow = true; g.add(m); g.userData = { wheels: [], len: 3.6, wid: 2.2 }; return g;
  },
  tretboot(col) {
    const g = new T.Group(), w = 0xffffff;
    const b = B().box(2, .7, 3.2, w, 0, .4, 0).sph(1, w, 0, .45, 1.4, 1, .45, .9).sph(1, w, 0, .5, -1.5, 1, .55, .7)
      .sph(.7, w, .95, .9, -.2, .3, .6, 1.4).sph(.7, w, -.95, .9, -.2, .3, .6, 1.4)
      .cyl(.18, .26, 1.6, w, 0, 1.5, 1.75, -.35, 0, 0, 10).sph(.3, w, 0, 2.35, 2.05, 1, .9, 1.2).cyl(.02, .1, .35, 0xff8a1f, 0, 2.3, 2.4, Math.PI / 2, 0, 0, 8)
      .sph(.05, 0x1b1036, .2, 2.42, 2.2).sph(.05, 0x1b1036, -.2, 2.42, 2.2).box(1.6, .3, .9, col, 0, .82, -.5).box(1.6, .7, .12, col, 0, 1.1, -.95);
    const m = b.mesh(); m.castShadow = true; g.add(m); g.userData = { wheels: [], len: 3.6, wid: 2.1 }; return g;
  },
  yacht(col) {
    const g = new T.Group(), w = 0xffffff, dk = 0x2a2450, gl = 0x3d6f9a;
    const b = B().box(4, 1.5, 9, w, 0, .75, -1).box(4, 1.5, 3.2, w, 0, .75, 4.6, 0, 0, 0).box(2.84, 1.5, 2.84, w, 0, .75, 6.2, 0, Math.PI / 4, 0)
      .box(4.05, .3, 12.5, col, 0, .35, .4).box(3.7, .1, 11.4, 0xc9945a, 0, 1.52, .5)
      .box(3, 1.4, 4.5, w, 0, 2.25, -1.2).box(3.05, .55, 4.2, gl, 0, 2.35, -1.1).box(3.2, .12, 5.2, w, 0, 3.0, -1.2)
      .box(2.2, .9, 2, w, 0, 3.5, -1.8).box(2.25, .4, 1.8, gl, 0, 3.6, -1.6).box(.15, 1.8, .15, dk, 0, 4.6, -2.2).box(.8, .08, .08, dk, 0, 5.2, -2.2)
      .box(.06, .6, 11, 0xd8d8e8, 1.9, 1.85, .6).box(.06, .6, 11, 0xd8d8e8, -1.9, 1.85, .6).cyl(.35, .35, .3, dk, 0, 2.0, 2.3, 0, 0, 0, 12)
      .box(3.9, .25, .9, 0x7fd8d0, 0, 1.68, -6.2);
    const m = b.mesh(); m.castShadow = true; g.add(m); g.userData = { wheels: [], len: 13, wid: 4.2 }; return g;
  }
};
function makeMoto(col) {
  const g = new T.Group(), b = B(), dark = 0x1b1036, chrome = 0xd8d8e8;
  b.box(.5, .55, .6, 0x5a5a70, 0, .78, -.1).sph(.34, col, 0, 1.28, .3, .8, .55, 1.25).box(.38, .14, .95, dark, 0, 1.22, -.5).box(.3, .1, .4, col, 0, 1.18, -1.1)
    .tube([0, 1.1, .7], [0, .6, 1.08], .05, chrome).tube([.15, 1.1, .7], [.15, .6, 1.08], .045, chrome).tube([-.15, 1.1, .7], [-.15, .6, 1.08], .045, chrome)
    .box(.9, .05, .05, dark, 0, 1.45, .62).tube([0, 1.15, .7], [0, 1.45, .62], .05, dark).sph(.15, 0xfff2a8, 0, 1.22, .85, 1, 1, .6).cyl(.17, .17, .06, chrome, 0, 1.22, .8, Math.PI / 2, 0, 0, 12)
    .tube([.3, .6, -.1], [.3, .75, -1.15], .08, chrome).tube([0, .7, -.4], [0, .62, -1.1], .05, chrome).box(.22, .1, .05, 0xff3355, 0, 1.2, -1.32)
    .tube([.3, 1.45, .62], [.4, 1.7, .55], .02, dark).tube([-.3, 1.45, .62], [-.4, 1.7, .55], .02, dark).box(.16, .1, .03, chrome, .42, 1.72, .55).box(.16, .1, .03, chrome, -.42, 1.72, .55)
    .cap(.68, .9, col, 0, .6, 1.08, 0, .14, 1, 1).box(.12, .2, .28, dark, .2, .5, -.35).box(.12, .2, .28, dark, -.2, .5, -.35);
  const body = b.mesh(); body.castShadow = true; g.add(body);
  const wr = spokeWheel(.48, .14, dark, true), wf = spokeWheel(.48, .13, dark, true); wr.position.set(0, .6, -1.1); wf.position.set(0, .6, 1.08); g.add(wr, wf);
  g.userData = { wheels: [wr, wf], len: 2.6, wid: .8 };
  return g;
}
// Fahrzeugtypen: Fahrwerte, Sitzposition und Haltung der Figur
const VT = {
  auto: { name: 'Auto', btn: 'AUTO', max: 30, rev: 10, acc: 16, brk: 30, steer: 2.2, r: 1.9, camD: 14, camP: .36, camH: 1.6, near: 4.5, exitD: 2.6, hit: 3.4, verb: 'einsteigen' },
  motorrad: { name: 'Motorrad', btn: 'TÖFF', max: 32, rev: 3, acc: 20, brk: 32, steer: 2.7, r: 1.0, camD: 11, camP: .38, camH: 1.8, near: 2.8, exitD: 1.4, hit: 3, verb: 'aufsteigen', pose: 'moto', seat: [0, 1.28 - HIP, -.35] },
  velo: { name: 'Velo', btn: 'VELO', max: 12, rev: 2, acc: 7, brk: 16, steer: 2.9, r: .8, camD: 10, camP: .4, camH: 1.9, near: 2.6, exitD: 1.2, hit: 2.6, verb: 'aufsteigen', pose: 'pedal', seat: [0, 1.52 - HIP, -.42] },
  ebike: { name: 'E-Bike', btn: 'E-BIKE', max: 19, rev: 2, acc: 10, brk: 18, steer: 2.8, r: .8, camD: 10, camP: .4, camH: 1.9, near: 2.6, exitD: 1.2, hit: 2.6, verb: 'aufsteigen', pose: 'pedal', seat: [0, 1.52 - HIP, -.42] },
  flugzeug: { name: 'Flugzeug', btn: 'FLUGZEUG', max: 46, rev: 0, acc: 9, brk: 12, steer: 1.2, r: 3, camD: 22, camP: .26, camH: 3, near: 6.5, exitD: 4, hit: 5, verb: 'einsteigen', air: true },
  heli: { name: 'Helikopter', btn: 'HELI', max: 26, rev: 0, acc: 10, brk: 12, steer: 1.7, r: 2.6, camD: 17, camP: .32, camH: 2.6, near: 5, exitD: 3.6, hit: 5, verb: 'einsteigen', air: true },
  jetski: { name: 'Jetski', btn: 'JETSKI', max: 26, rev: 3, acc: 14, brk: 18, steer: 2.4, r: 1.2, camD: 10, camP: .36, camH: 1.8, near: 4.8, exitD: 2, hit: 3.2, verb: 'aufsteigen', water: true, pose: 'moto', seat: [0, -.18, -.35] },
  ruderboot: { name: 'Ruderboot', btn: 'RUDERBOOT', max: 6, rev: 2, acc: 3, brk: 5, steer: 1.4, r: 1.3, camD: 10, camP: .4, camH: 1.8, near: 5.2, exitD: 2.2, hit: 3.2, verb: 'einsteigen', water: true, pose: 'row', seat: [0, -.5, -.3] },
  pedalo: { name: 'Pedalo', btn: 'PEDALO', max: 5.5, rev: 2, acc: 3, brk: 5, steer: 1.3, r: 1.5, camD: 10, camP: .4, camH: 1.9, near: 5.4, exitD: 2.4, hit: 3.4, verb: 'einsteigen', water: true, pose: 'pedal', seat: [-.45, -.35, -.2] },
  tretboot: { name: 'Schwanen-Tretboot', btn: 'TRETBOOT', max: 5, rev: 2, acc: 3, brk: 5, steer: 1.3, r: 1.5, camD: 10, camP: .4, camH: 1.9, near: 5.4, exitD: 2.4, hit: 3.4, verb: 'einsteigen', water: true, pose: 'pedal', seat: [0, -.35, -.5] },
  yacht: { name: 'Yacht', btn: 'YACHT', max: 18, rev: 3, acc: 5, brk: 7, steer: .9, r: 3.4, camD: 24, camP: .3, camH: 4, near: 8.5, exitD: 5, hit: 5, verb: 'einsteigen', water: true, pose: 'stand', seat: [0, 1.3, 2.2] },
  scooter: { name: 'E-Scooter', btn: 'SCOOTER', max: 15, rev: 2, acc: 9, brk: 16, steer: 3.0, r: .7, camD: 10, camP: .4, camH: 2.0, near: 2.4, exitD: 1.1, hit: 2.5, verb: 'aufsteigen', pose: 'stand', seat: [0, .34, -.12] }
};
function makeVehicle(type, col, style) {
  const mesh = BOATS[type] ? BOATS[type](col) : type === 'flugzeug' ? makePlaneMesh(col) : type === 'heli' ? makeHeliMesh(col) : type === 'auto' ? makeCarMesh(style || 'limo', col) : type === 'scooter' ? makeScooter(col) : type === 'motorrad' ? makeMoto(col) : makeBike(type, col);
  const lean = new T.Group(); lean.add(mesh); // Neigung in Kurven bei Zweirädern
  const root = new T.Group(); root.add(lean); scene.add(root);
  return { type, cfg: VT[type], root, lean, mesh, wheels: mesh.userData.wheels, len: mesh.userData.len, wid: mesh.userData.wid, x: 0, z: 0, h: 0, speed: 0, ph: 0, style };
}

/* ---------------- Mehr Details in der Stadt ---------------- */
const _d = new T.Object3D();
// Instanzen: Begrenzungskugel über alle Kopien, sonst verschwinden sie, wenn der Ursprung nicht im Bild ist
function fitSphere(geo, pts) {
  const g = geo.clone(); if (!geo.boundingSphere) geo.computeBoundingSphere(); const r0 = geo.boundingSphere.radius + geo.boundingSphere.center.length();
  const c = new T.Vector3(); pts.forEach(p => { c.x += p[0] / pts.length; c.y += p[1] / pts.length; c.z += p[2] / pts.length; });
  let r = 0; pts.forEach(p => { r = Math.max(r, Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) + r0 * (p[3] || 1)); });
  g.boundingSphere = new T.Sphere(c, r); return g;
}
function inst(geo, mat, list, shadow) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(fitSphere(geo, list.map(p => [p[0], p[1] || 0, p[2], p[4] || 1])), mat, list.length);
  list.forEach((p, i) => { _d.position.set(p[0], p[1] || 0, p[2]); _d.rotation.set(0, p[3] || 0, 0); _d.scale.setScalar(p[4] || 1); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix); if (p[5] != null) m.setColorAt(i, new T.Color(p[5])); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); return m;
}
/* ---------- Hafen, Flugplatz, Wald: Details ---------- */
{
  const CC = [0xff5fa2, 0x23d5ff, 0xffc53d, 0x5ee38a, 0xff9e6d, 0x3d5a80, 0xb9a6ff];
  // Frachtschiff am Kai
  const ship = B().box(90, 9, 16, 0x2a2450, 0, 2, 0).box(90.2, 1.2, 16.2, 0xff4f7b, 0, -1.6, 0).box(12, 10, 14, 0xf6efe6, -36, 11, 0).box(12.2, 1.4, 14.2, 0x23d5ff, -36, 14, 0).cyl(1.2, 1.2, 6, 0xff5fa2, -33, 18, 0, 0, 0, 0, 10);
  for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) ship.box(11.6, 2.5, 6.4, CC[(k + j * 3) % CC.length], -20 + k * 12.5, 7.8 + j * 2.6, (j ? 3.4 : -3.4) * 1);
  const sm = ship.mesh(); sm.position.set(460, -1, 118); sm.castShadow = true; scene.add(sm);
  // zwei Flugzeuge
  const plane = (x, z, ry, c) => { const p = B().cyl(2, 2, 30, 0xffffff, 0, 3, 0, Math.PI / 2, 0, 0, 12).sph(2, 0xffffff, 0, 3, 15, 1, 1, 1.4).cyl(2, .6, 7, 0xffffff, 0, 3.4, -18.5, Math.PI / 2, 0, 0, 12).box(34, .5, 6, 0xd9d9e6, 0, 2.6, 1).box(12, .4, 3, 0xd9d9e6, 0, 4, -19).box(.4, 7, 4, c, 0, 7, -19.5).box(31, .6, .2, c, 0, 3.4, 0).cyl(1, 1, 4, 0x5a5a70, 7, 1.8, 2, Math.PI / 2, 0, 0, 10).cyl(1, 1, 4, 0x5a5a70, -7, 1.8, 2, Math.PI / 2, 0, 0, 10).box(.3, 1.4, .3, 0x2a2450, 0, .7, 10).box(.3, 1.4, .3, 0x2a2450, 3, .7, -2).box(.3, 1.4, .3, 0x2a2450, -3, .7, -2).mesh(); p.position.set(x, 0, z); p.rotation.y = ry; p.castShadow = true; scene.add(p); solids.push({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4, h: 6 }); };
  plane(330, -612, Math.PI / 2, 0xff5fa2); plane(445, -615, -Math.PI / 2 + .3, 0x23d5ff);
  inst(B().box(12, 2.5, 2.4, 0xffffff, 0, 1.25, 0).box(12.05, .2, 2.45, 0x2a2450, 0, 2.5, 0).build(), new T.MeshLambertMaterial({ vertexColors: true }), CONTAINERS.map(([x, y, z, r, s, c]) => [x, y, z, r, s, c]), true);
  // Kräne (rot-weiss)
  inst(B().box(1.4, 30, 1.4, 0xff4f7b, -5.2, 15, -3.2).box(1.4, 30, 1.4, 0xff4f7b, 5.2, 15, -3.2).box(1.4, 30, 1.4, 0xf6efe6, -5.2, 15, 3.2).box(1.4, 30, 1.4, 0xf6efe6, 5.2, 15, 3.2).box(12, 2, 9, 0xff4f7b, 0, 29, 0).box(2.4, 2.4, 52, 0xf6efe6, 0, 31, 12).box(4, 4, 5, 0x2a2450, 0, 27.5, 4).cyl(.08, .08, 14, 0x2a2450, 0, 23, 20, 0, 0, 0, 4).build(), VC, CRANES.map(([x, z]) => [x, 0, z, 0, 1]), true);
  // Nadelbäume
  { const tg = B().cyl(.22, .32, 2.4, 0x7a5236, 0, 1.2, 0, 0, 0, 0, 6).cyl(0, 2.4, 3.6, 0x2f8a5a, 0, 3.6, 0, 0, 0, 0, 7).cyl(0, 1.9, 3.2, 0x3aa06a, 0, 5.4, 0, 0, 0, 0, 7).cyl(0, 1.3, 2.6, 0x47b07a, 0, 7, 0, 0, 0, 0, 7).build(), by = new Map();
    TREES2.forEach(t => { const k = Math.floor(t[0] / 160) + ',' + Math.floor(t[2] / 160); if (!by.has(k)) by.set(k, []); by.get(k).push(t); });
    by.forEach(l => inst(tg, VC, l, !isPhoneEarly)); }
  // Schilf am See
  inst(B().cyl(.05, .05, 1.8, 0x7aa05a, 0, .9, 0, 0, 0, 0, 3).cyl(.05, .05, 1.5, 0x8ab86a, .3, .75, .2, 0, 0, .2, 3).cyl(.12, .1, .5, 0x8a5a3a, 0, 1.8, 0, 0, 0, 0, 5).build(), VC, REED.map(([x, z]) => [x, 0, z, srnd() * 6, 1]));
}
// Promenade mit Plattenweg, Bänken und Abfalleimern
{
  const tiles = canvasTex(64, 64, g => { g.fillStyle = '#f7e6d0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f1dcc3'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); g.strokeStyle = '#ead3b8'; g.lineWidth = 1; g.strokeRect(.5, .5, 63, 63); });
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(660 / 2.4, 8.5 / 2.4);
  const w = new T.Mesh(new T.PlaneGeometry(660, 8.5), new T.MeshLambertMaterial({ map: tiles, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  w.rotation.x = -Math.PI / 2; w.position.set(0, .02, 76.25); w.receiveShadow = true; scene.add(w);
  const curb = new T.Mesh(new T.BoxGeometry(660, .25, .3), lam(0xe9d6c8)); curb.position.set(0, .12, 80.6); scene.add(curb);
  for (let x = -318; x <= 318; x += 12) { if (Math.abs(x - 190) < 6) continue; if (Math.abs(x - 20) < 6 || Math.abs(x + 60) < 5) continue; DET.benches.push([x, 0, 79.4, 0, 1]); if ((x / 12 | 0) % 2) DET.bins.push([x + 2.2, 0, 79.6, 0, 1]); }
  // Platz: Bänke und Blumen rund um den Brunnen
  [[0, 8], [0, -8], [8, 0], [-8, 0]].forEach(([a, b]) => DET.benches.push([PLAZA.x + a, 0, PLAZA.z + b, Math.atan2(-a, -b), 1]));
  [[6, 6], [-6, 6], [6, -6], [-6, -6]].forEach(([a, b]) => DET.planters.push([PLAZA.x + a, 0, PLAZA.z + b, 0, 1.3]));
}
// Baum, Bank, Abfalleimer, Blumentrog, Balkon, Markise, Klimagerät, Antenne
inst(B().cyl(.18, .26, 2.6, 0x8a5a3a, 0, 1.3, 0).sph(1.5, 0x3faa5a, 0, 3.5, 0, 1, .85, 1).sph(1.1, 0x4fc46a, .8, 4.0, .3).sph(1.0, 0x36994f, -.7, 3.8, -.4).build(), VC, DET.trees, true);
inst(B().box(1.9, .08, .5, 0xb07a52, 0, .62, 0).box(1.9, .45, .07, 0xb07a52, 0, 1.0, -.25, -.15, 0, 0).box(.08, .6, .5, 0x2a2450, -.85, .3, 0).box(.08, .6, .5, 0x2a2450, .85, .3, 0).build(), VC, DET.benches);
inst(B().cyl(.32, .28, 1.0, 0x2f7a5a, 0, .5, 0, 0, 0, 0, 10).cyl(.34, .34, .08, 0x1b1036, 0, 1.02, 0, 0, 0, 0, 10).build(), VC, DET.bins);
inst(B().box(1.4, .7, 1.4, 0xd9c6d6, 0, .35, 0).box(1.2, .1, 1.2, 0x6b4a2a, 0, .72, 0).sph(.35, 0xff5fa2, -.3, .9, -.3).sph(.32, 0xffc53d, .3, .88, .25).sph(.3, 0x5ee38a, .25, .92, -.3).sph(.3, 0xb26bff, -.3, .86, .3).build(), VC, DET.planters);
inst(B().box(1.9, .12, .9, 0xe9d6c8, 0, 0, .45).box(1.2, .22, .22, 0xb07a52, 0, .9, 1.02).sph(.16, 0xff5fa2, -.35, 1.05, 1.02).sph(.15, 0xffc53d, 0, 1.07, 1.02).sph(.16, 0x5ee38a, .35, 1.05, 1.02).box(1.9, .7, .05, 0xf6efe6, 0, .4, .9).box(.05, .7, .9, 0xf6efe6, -.93, .4, .45).box(.05, .7, .9, 0xf6efe6, .93, .4, .45).box(1.92, .06, .06, 0x2a2450, 0, .78, .9).build(), VC, DET.balc);
{
  const stripes = canvasTex(64, 16, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d9d9d9'; g.fillRect(i * 8, 0, 8, 16); } });
  const ag = new T.BoxGeometry(3.4, .1, 1.5); ag.translate(0, 0, .75); ag.rotateX(.32);
  const vg = new T.BoxGeometry(3.4, .35, .06); vg.translate(0, -.62, 1.43);
  inst(ag, new T.MeshLambertMaterial({ map: stripes }), DET.awn);
  inst(vg, new T.MeshLambertMaterial({ color: 0xffffff }), DET.awn);
}
inst(B().box(1.4, .9, 1.0, 0xcfcfe0, 0, .45, 0).cyl(.3, .3, .05, 0x5a5a70, 0, .92, 0, 0, 0, 0, 10).build(), VC, DET.ac);
inst(B().cyl(.05, .07, 5, 0x5a5a70, 0, 2.5, 0, 0, 0, 0, 6).cyl(.6, .1, .3, 0xf6efe6, .3, 3.8, 0, 0, 0, 1.2, 10).box(1.4, .05, .05, 0x5a5a70, 0, 4.6, 0).build(), VC, DET.ant);
// Zebrastreifen, Randsteine, Laternen, Hydranten, Strassenschilder, Poller
function instM(geo, mat, mats, shadow) { const m = new T.InstancedMesh(fitSphere(geo, mats.map(x => [x.elements[12], x.elements[13], x.elements[14], Math.max(x.elements[0], x.elements[10], 1)])), mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); return m; }
const SIDEWALKS = [], LAMPPOS = [];
{
  const zl = [], cm = [], lampL = [], hy = [], sg = [], bo = [], dead = [];
  EDGES.forEach(e => {
    if (!e.city) return;
    const rx = -e.dz, rz = e.dx, ry = Math.atan2(e.dx, e.dz);
    const Ra = e.a.deg >= 2 ? e.a.R : 8, Rb = e.b.deg >= 2 ? e.b.R : 8;
    // Zebrastreifen vor grösseren Kreuzungen
    [[e.a, 1], [e.b, -1]].forEach(([n, s]) => {
      if (n.deg < 3) return; const d0 = n.R + 1.4, px = n.x + e.dx * s * d0, pz = n.z + e.dz * s * d0;
      for (let k = -(e.w / 2 - 1); k <= e.w / 2 - 1; k += 1.15) zl.push([px + rx * k, .075, pz + rz * k, ry, 1]);
    });
    // Randsteine beidseits
    const L0 = Ra, L1 = e.len - Rb, len = L1 - L0;
    if (len > 1) [-1, 1].forEach(s => {
      const o = e.w / 2 + .15, mx = e.a.x + e.dx * (L0 + len / 2) + rx * o * s, mz = e.a.z + e.dz * (L0 + len / 2) + rz * o * s;
      cm.push(MX(mx, .09, mz, 0, Math.atan2(-e.dz, e.dx), 0, len, 1, 1));
      SIDEWALKS.push({ e, s, x0: e.a.x + e.dx * (L0 + 1) + rx * (e.w / 2 + 1.3) * s, z0: e.a.z + e.dz * (L0 + 1) + rz * (e.w / 2 + 1.3) * s, x1: e.a.x + e.dx * (L1 - 1) + rx * (e.w / 2 + 1.3) * s, z1: e.a.z + e.dz * (L1 - 1) + rz * (e.w / 2 + 1.3) * s, len: len - 2 });
    });
    // Laternen abwechselnd links und rechts
    if (e.w < 12) for (let t = L0 + 8, k = 0; t < L1 - 4; t += 26, k++) { const s = k % 2 ? 1 : -1, o = e.w / 2 + .9; lampL.push([e.a.x + e.dx * t + rx * o * s, 0, e.a.z + e.dz * t + rz * o * s, ry + (s > 0 ? Math.PI / 2 : -Math.PI / 2), 1]); }
    if (e.len > 30 && srnd() < .5) { const t = L0 + 4, o = e.w / 2 + 1; hy.push([e.a.x + e.dx * t - rx * o, 0, e.a.z + e.dz * t - rz * o, 0, 1]); }
  });
  NODES.forEach(n => {
    if (n.deg >= 3 && n.city) { const e = n.ed[0], rx = -e.dz, rz = e.dx; sg.push([n.x + (e.dx + rx) * (n.R + 1.5) * .72, 0, n.z + (e.dz + rz) * (n.R + 1.5) * .72, Math.atan2(e.dx, e.dz) + Math.PI / 4, 1]); }
    if (n.deg === 1) { // Sackgasse: Schild am Anfang und Poller am Wendeplatz
      const e = n.ed[0], o = e.a === n ? e.b : e.a, dx = (n.x - o.x) / e.len, dz = (n.z - o.z) / e.len, rx = -dz, rz = dx, t = Math.min(e.len - 12, o.R + 5);
      dead.push([o.x + dx * t + rx * (e.w / 2 + 1), 0, o.z + dz * t + rz * (e.w / 2 + 1), Math.atan2(-dx, -dz), 1]);
      for (let a = -1.2; a <= 1.2; a += .6) bo.push([n.x + (dx * Math.cos(a) - rx * Math.sin(a)) * 8.6, 0, n.z + (dz * Math.cos(a) - rz * Math.sin(a)) * 8.6, 0, 1]);
    }
  });
  for (let x = -326; x <= 326; x += 4) if (Math.abs(x - 20) > 5 && Math.abs(x) > 3) bo.push([x, 0, 72.4, 0, 1]);
  const zg = new T.PlaneGeometry(.55, 2.2); zg.rotateX(-Math.PI / 2);
  inst(zg, new T.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), zl);
  instM(new T.BoxGeometry(1, .18, .32), lam(0xf3ece6), cm);
  inst(B().cyl(.1, .14, 6.2, 0x2a1b4a, 0, 3.1, 0, 0, 0, 0, 6).box(.08, .08, 1.4, 0x2a1b4a, 0, 6.1, .65).sph(.36, 0xfff0c0, 0, 5.9, 1.3, 1.2, .6, 1.2).build(), VC, lampL);
  lampL.forEach(p => LAMPPOS.push([p[0] + Math.sin(p[3]) * 1.3, 5.9, p[2] + Math.cos(p[3]) * 1.3]));
  inst(B().cyl(.2, .24, .7, 0xff4f7b, 0, .35, 0, 0, 0, 0, 8).sph(.2, 0xff4f7b, 0, .72, 0).cyl(.08, .08, .5, 0xd9d9e6, 0, .45, 0, 0, 0, Math.PI / 2, 6).build(), VC, hy);
  inst(B().cyl(.05, .05, 3.4, 0x5a5a70, 0, 1.7, 0, 0, 0, 0, 6).box(1.3, .3, .04, 0x2f7ad8, .6, 3.2, 0).box(.04, .3, 1.3, 0x2f7ad8, 0, 2.85, .6).build(), VC, sg);
  inst(B().cyl(.13, .15, .9, 0x2a2450, 0, .45, 0, 0, 0, 0, 8).cyl(.14, .14, .1, 0xffffff, 0, .75, 0, 0, 0, 0, 8).build(), VC, bo);
  // Sackgassen-Schild (blau mit weissem T und rotem Balken)
  const ds = canvasTex(64, 64, g => { g.fillStyle = '#2f7ad8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(26, 18, 12, 40); g.fillStyle = '#ff3355'; g.fillRect(14, 8, 36, 10); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 60); });
  inst(B().cyl(.05, .05, 2.6, 0x5a5a70, 0, 1.3, 0, 0, 0, 0, 6).build(), VC, dead);
  const pg = new T.PlaneGeometry(.9, .9); pg.translate(0, 2.7, .06); inst(pg, new T.MeshLambertMaterial({ map: ds, side: T.DoubleSide }), dead);
}
// Ampeln: Autos halten bei Rot
const LIGHT_T = 22;
function lightOf(axis) { const t = time % LIGHT_T; if (axis === 'v') return t < 8 ? 'g' : t < 10 ? 'y' : 'r'; return t >= 11 && t < 19 ? 'g' : t >= 19 && t < 21 ? 'y' : 'r'; }
const axisOf = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? 'h' : 'v';
const lampMats = {};
{
  const poles = [], lamps = { v: [], h: [] };
  NODES.forEach(n => {
    if (!n.light) return;
    n.ed.forEach(e => {
      const o = e.a === n ? e.b : e.a, d1x = (n.x - o.x) / e.len, d1z = (n.z - o.z) / e.len, r1x = -d1z, r1z = d1x;
      const px = n.x - d1x * (n.R + 3.4) + r1x * (e.w / 2 + .9), pz = n.z - d1z * (n.R + 3.4) + r1z * (e.w / 2 + .9), ry = Math.atan2(-d1x, -d1z);
      poles.push([px, 0, pz, ry, 1]); lamps[axisOf(d1x, d1z)].push([px, 0, pz, ry, 1]);
    });
  });
  inst(B().cyl(.08, .1, 4.2, 0x2a2450, 0, 2.1, 0, 0, 0, 0, 8).box(.5, 1.45, .36, 0x1b1036, 0, 4.4, 0).box(.62, 1.6, .04, 0xffc53d, 0, 4.4, -.2).build(), VC, poles, true);
  [['r', 4.85, 0xff3355], ['y', 4.4, 0xffc53d], ['g', 3.95, 0x3dff7a]].forEach(([k, y, c]) => {
    const g = new T.SphereGeometry(.15, 10, 8); g.translate(0, y, .2);
    ['v', 'h'].forEach(ax => { const m = new T.MeshBasicMaterial({ color: c }); m.userData.on = new T.Color(c); m.userData.off = new T.Color(c).multiplyScalar(.18); lampMats[ax + k] = m; inst(g, m, lamps[ax]); });
  });
}
function updateLights() { ['v', 'h'].forEach(ax => { const st = lightOf(ax); ['r', 'y', 'g'].forEach(k => { const m = lampMats[ax + k]; m.color.copy(st === k ? m.userData.on : m.userData.off); }); }); }
// Glacestand mit Verkäuferin am Platz
{
  const gs = B().box(2.4, 1.1, 1.2, 0xf6efe6, 0, .85, 0).box(2.45, .2, 1.25, 0xff8fb1, 0, 1.45, 0).cyl(.3, .3, .1, 0x2a2450, -.8, .3, .62, 0, 0, Math.PI / 2, 10).cyl(.3, .3, .1, 0x2a2450, .8, .3, .62, 0, 0, Math.PI / 2, 10)
    .cyl(.05, .05, 2.4, 0xf6efe6, 0, 2.6, 0, 0, 0, 0, 6).cyl(0, 1.8, .7, 0xff5fa2, 0, 3.9, 0, 0, 0, 0, 12).sph(.2, 0xffc53d, -.6, 1.65, 0).sph(.2, 0x9fe3b4, 0, 1.65, 0).sph(.2, 0xff8fb1, .6, 1.65, 0).mesh();
  gs.position.set(PLAZA.x - 9, 0, PLAZA.z - 9); gs.rotation.y = Math.PI / 4; gs.castShadow = true; scene.add(gs);
  const ve = citizen({ hs: 'bun', top: 0xffffff, stripe: 0xff5fa2 }); ve.position.set(PLAZA.x - 10.1, 0, PLAZA.z - 10.1); ve.rotation.y = Math.PI / 4; scene.add(ve);
  solids.push({ x0: PLAZA.x - 10.5, x1: PLAZA.x - 7.5, z0: PLAZA.z - 10.5, z1: PLAZA.z - 7.5, h: 2 });
}
// Bushaltestelle beim Platz
{
  const bs = B().box(4, .1, 1.6, 0x2a2450, 0, 2.6, 0).box(4, 2.3, .06, 0xbfe8ff, 0, 1.4, -.75).box(.1, 2.6, .1, 0x2a2450, -1.95, 1.3, -.75).box(.1, 2.6, .1, 0x2a2450, 1.95, 1.3, -.75)
    .box(3, .1, .5, 0xb07a52, 0, .6, -.45).box(1.2, .9, .08, 0xffc53d, 1.4, 1.8, -.7).cyl(.05, .05, 2.8, 0x2a2450, 2.6, 1.4, .4, 0, 0, 0, 6).box(.7, .7, .06, 0x23d5ff, 2.6, 2.9, .4).mesh();
  bs.position.set(PLAZA.x + 8, 0, PLAZA.z + 13.3); bs.castShadow = true; scene.add(bs);
}
// Rettungsturm und Volleyballnetz am Strand
{
  const lt = B(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => lt.box(.15, 3, .15, 0xf6efe6, a * 1.1, 1.5, b * 1.1));
  lt.box(2.8, .15, 2.8, 0xb07a52, 0, 3, 0).box(2.2, 1.6, 2.2, 0xff4f7b, 0, 3.85, -.1).box(1.4, .7, .05, 0x2b3d63, 0, 4.0, 1.0).box(2.8, .15, 2.8, 0xf6efe6, 0, 4.72, 0)
    .tube([0, 0, 2.6], [0, 3, 1.4], .06, 0xb07a52).tube([.5, 0, 2.6], [.5, 3, 1.4], .06, 0xb07a52).cyl(.04, .04, 2, 0xf6efe6, 1.2, 5.7, -1.2, 0, 0, 0, 5).box(.9, .5, .03, 0xff4f7b, 1.65, 6.4, -1.2);
  const ltm = lt.mesh(); ltm.position.set(-30, 0, 90); ltm.castShadow = true; scene.add(ltm);
  const net = B().cyl(.07, .07, 3, 0xf6efe6, -4.2, 1.5, 0, 0, 0, 0, 6).cyl(.07, .07, 3, 0xf6efe6, 4.2, 1.5, 0, 0, 0, 0, 6).box(8.4, .08, .04, 0xffffff, 0, 2.85, 0).box(8.4, .05, .04, 0xffffff, 0, 2.05, 0).mesh();
  for (let x = -4; x <= 4; x += .5) { const st = new T.Mesh(new T.BoxGeometry(.015, .8, .015), lam(0x2a2450)); st.position.set(x, 2.45, 0); net.add(st); }
  net.position.set(52, 0, 88); scene.add(net);
}
// Boote, Bojen, Wolken
const boats = [];
function boat(kind, col) {
  const b = B();
  if (kind === 'segel') {
    b.box(1.6, .7, 4.6, col, 0, .2, 0).cyl(0, .8, 1.4, col, 0, .2, 2.9, Math.PI / 2, 0, 0, 4, 1, .6).box(1.4, .08, 4.2, 0xb07a52, 0, .58, -.1).cyl(.06, .08, 6.5, 0xf6efe6, 0, 3.8, .4, 0, 0, 0, 6);
    const sail = new T.BufferGeometry(); sail.setAttribute('position', new T.Float32BufferAttribute([0, .9, .5, 0, 6.9, .45, 0, .9, -2.4, 0, .9, .8, 0, 5.4, .8, 0, .9, 2.6], 3)); sail.computeVertexNormals();
    b.geo(sail, 0xffffff);
  } else {
    b.box(1.9, .7, 4.4, col, 0, .2, 0).cyl(0, .95, 1.4, col, 0, .2, 2.9, Math.PI / 2, 0, 0, 4, 1, .6).box(1.6, .05, 4, 0xf6efe6, 0, .58, -.2)
      .box(1.5, .7, 1.4, 0xffffff, 0, .95, .2).box(1.45, .45, .05, 0x2b3d63, 0, 1.05, .92, -.4, 0, 0).box(.4, .5, .4, 0x2a2450, 0, .6, -2.1);
  }
  const m = b.mesh(VC2); m.castShadow = true; scene.add(m); return m;
}
[['segel', 0xffffff, -60, 175, 32, .05], ['segel', 0x23d5ff, 40, 210, 45, -.04], ['segel', 0xff8fb1, 125, 160, 26, .06], ['motor', 0xffc53d, 0, 185, 60, .09], ['motor', 0xff5fa2, -120, 150, 36, -.11],
 ['motor', 0xffffff, 30, 112, 0, 0], ['segel', 0xffc53d, 6, 124, 0, 0]].forEach(([k, c, x, z, r, s]) => boats.push({ m: boat(k, c), x, z, r, s, a: Math.random() * 6, k }));
for (let x = -84; x <= 84; x += 14) { if (Math.abs(x - 20) < 8) continue; const bu = B().cyl(.25, .35, .7, x % 28 ? 0xff4f7b : 0xffffff, 0, .2, 0, 0, 0, 0, 8).sph(.18, 0xffffff, 0, .65, 0).mesh(); bu.position.set(x, 0, 114); scene.add(bu); boats.push({ m: bu, x, z: 114, r: 0, s: 0, a: x, k: 'boje' }); }
const clouds = [];
{
  const cm = new T.MeshLambertMaterial({ color: 0xfff1f6, emissive: 0x806070, fog: false });
  for (let i = 0; i < 10; i++) {
    const b = B(), n = 4 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) b.sph(6 + Math.random() * 6, 0xffffff, k * 8 - n * 4, Math.random() * 3, (Math.random() - .5) * 8, 1, .7, 1, 10, 6);
    const c = b.mesh(cm); c.position.set(-500 + i * 110 + Math.random() * 40, 120 + Math.random() * 60, -300 + Math.random() * 600); scene.add(c); clouds.push(c);
  }
}
// Strandleben: Volleyball, Sonnenbadende
const beachFolk = [];
{
  const p1 = citizen({ shorts: true, short: true, skirt: null }), p2 = citizen({ shorts: true, short: true, skirt: null });
  p1.position.set(52, 0, 84.5); p2.position.set(52, 0, 91.5); p2.rotation.y = Math.PI; scene.add(p1, p2);
  const ball = new T.Mesh(new T.SphereGeometry(.25, 10, 8), lam(0xffc53d)); scene.add(ball);
  beachFolk.push({ vb: [p1, p2], ball });
  // Sonnenbadende auf den Tüchern
  TOWELS.slice(0, 5).forEach(([x, z], i) => { const p = citizen({ shorts: true, short: true, bag: null, hs: i % 2 ? 'long' : 'short' }); p.rotation.x = -Math.PI / 2; p.position.set(x, .3, z + 1.25); p.scale.setScalar(.9); posePerson(p, 'none'); p.userData.root.rotation.x = 0; p.userData.armL.rotation.x = p.userData.armR.rotation.x = 0; p.userData.elbL.rotation.x = p.userData.elbR.rotation.x = -.1; p.userData.armL.rotation.z = -.2; p.userData.armR.rotation.z = .2; scene.add(p); });
}
function animateDetails(dt) {
  boats.forEach(b => {
    b.a += dt * b.s; const bob = Math.sin(time * 1.4 + b.x) * .18;
    if (b.r) { b.m.position.set(b.x + Math.cos(b.a) * b.r, -.2 + bob, b.z + Math.sin(b.a) * b.r); b.m.rotation.y = -b.a + (b.s > 0 ? 0 : Math.PI); }
    else b.m.position.set(b.x, -.2 + bob, b.z);
    b.m.rotation.z = Math.sin(time * 1.1 + b.x) * .05; b.m.rotation.x = Math.cos(time * .9 + b.z) * .04;
  });
  clouds.forEach(c => { c.position.x += dt * 2.5; if (c.position.x > 600) c.position.x = -600; });
  const v = beachFolk[0]; if (v) {
    const t = (time * .45) % 2, f = t % 1, from = t < 1 ? 0 : 1, a = v.vb[from], b = v.vb[1 - from];
    v.ball.position.set(52, 2.6 + Math.sin(f * Math.PI) * 4.2, a.position.z + (b.position.z - a.position.z) * f);
    v.vb.forEach((p, i) => { const u = p.userData, hit = i === from ? Math.max(0, 1 - f * 5) : Math.max(0, 1 - (1 - f) * 5); u.armL.rotation.x = u.armR.rotation.x = -.4 - 2.4 * hit; u.elbL.rotation.x = u.elbR.rotation.x = -.2; u.root.position.y = hit * .25; u.legL.rotation.x = u.legR.rotation.x = 0; u.kneeL.rotation.x = u.kneeR.rotation.x = .15; });
  }
}

/* ---------------- Spielzustand ---------------- */
const ST = { mode: 'title', paused: true, veh: null, yaw: Math.PI, px: 0, pz: 73.5, heading: Math.PI, speed: 0, fp: false, occ: null, py: 0, para: null, guide: null };
let L = null; // aktueller Fall
const clues = [];
let npc = null, npcBeam = null;
const POI = [
  { x: 20, z: 131, name: 'Café am Pier' },
  { x: 8, z: 84, name: 'Strand beim Pier' },
  { x: -60, z: 88, name: 'Strandkiosk' },
  { x: -120, z: 9, name: 'Bahnhof' },
  { x: 184, z: 80, name: 'Leuchtturm' }
];

function _bad(c) { return c === 2 || c === 3 || c === 5; }
function solidHit(x, z, r, hmin = -1) {
  const seen = new Set();
  for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const s of solidsAt(x + ox, z + oz)) { if (seen.has(s)) continue; seen.add(s); if (s.h > hmin && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) return s; }
  return null;
}
function blocked(x, z, r) {
  const q = r * .7;
  if (_bad(cellAt(x, z)) || _bad(cellAt(x + q, z)) || _bad(cellAt(x - q, z)) || _bad(cellAt(x, z + q)) || _bad(cellAt(x, z - q))) return true;
  return !!solidHit(x, z, r);
}
function seaNearOf(x, z) { let n = 0; for (let a = 0; a < 8; a++) if (cellAt(x + Math.cos(a * .785) * 55, z + Math.sin(a * .785) * 55) === 2) n++; return n / 8; }
function moveCircle(o, dx, dz, r, dyn) {
  let hit = false;
  if (!blocked(o.x + dx, o.z, r) && !(dyn && dynBlocked(o.x + dx, o.z, r, o.x, o.z))) o.x += dx; else hit = true;
  if (!blocked(o.x, o.z + dz, r) && !(dyn && dynBlocked(o.x, o.z + dz, r, o.x, o.z))) o.z += dz; else hit = true;
  return hit;
}
/* ---------------- Fahrzeuge zum Benutzen ---------------- */
const vehicles = [];
function parkVeh(type, col, x, z, h, style) {
  const v = makeVehicle(type, col, style); v.home = [x, z, h]; v.x = x; v.z = z; v.h = h;
  v.seat = v.cfg.water ? v.cfg.seat : v.cfg.air ? [0, .5, type === 'heli' ? .9 : 1.2] : type === 'auto' ? (style === 'cabrio' ? [.48, .22, -.4] : [.48, -.32, -.3]) : v.cfg.seat;
  v.showRider = !v.cfg.air && (v.cfg.water || type !== 'auto' || style === 'cabrio'); v.y = 0;
  vehicles.push(v); placeVeh(v); return v;
}
function placeVeh(v) { v.root.position.set(v.x, v.y || 0, v.z); v.root.rotation.y = v.h; }
// Mobilitätsstation an der Promenade beim Start
parkVeh('auto', 0xff5fa2, 12, 77.2, Math.PI / 2, 'cabrio');
parkVeh('velo', 0x23d5ff, -3, 77.5, Math.PI); parkVeh('velo', 0xffc53d, -4.4, 77.5, Math.PI);
parkVeh('ebike', 0x5ee38a, -7.2, 77.5, Math.PI); parkVeh('ebike', 0xff8fb1, -8.6, 77.5, Math.PI);
parkVeh('scooter', 0xb26bff, -11.2, 77.6, Math.PI); parkVeh('scooter', 0x23d5ff, -12.4, 77.6, Math.PI);
parkVeh('motorrad', 0xff4f7b, 4.6, 77.4, Math.PI);
// weitere Fahrzeuge in der Stadt
parkVeh('auto', 0x23d5ff, -103, 10.5, Math.PI / 2, 'limo');
parkVeh('velo', 0xff5fa2, -128, 10.5, Math.PI); parkVeh('ebike', 0xffc53d, -130, 10.5, Math.PI);
parkVeh('scooter', 0x5ee38a, PLAZA.x - 3, PLAZA.z + 12.5, 0);
parkVeh('motorrad', 0x2a2450, 180, 77, -Math.PI / 2);
parkVeh('velo', 0x7fd8d0, 22.5, 92, Math.PI);
// Boote: am Steg im Meer und am Ufer des Lagunensees
function waterSpot(x, z, dx, dz, m) { for (let i = 0; i < 300; i++) { x += dx; z += dz; if (isWater(x, z) && isWater(x + dx * m, z + dz * m) && isWater(x + dz * m, z - dx * m) && isWater(x - dz * m, z + dx * m)) return [x + dx * m, z + dz * m]; } return [x, z]; }
[['jetski', 0xff5fa2, 27, 114, 0, 2.2], ['jetski', 0x23d5ff, 27, 120, 0, 2.2], ['tretboot', 0xff8fb1, 13, 110, Math.PI, 2.2], ['yacht', 0x23d5ff, 33, 128, 0, 4.6]].forEach(([t, c, x, z, h, m]) => {
  const p = t === 'tretboot' ? waterSpot(PIER.x0, z, -1, 0, m) : t === 'yacht' ? waterSpot(PIER.x1 + 2, z, 1, 0, m) : waterSpot(PIER.x1, z, 1, 0, m); parkVeh(t, c, p[0], p[1], h);
});
[['ruderboot', 0x23d5ff, -95], ['pedalo', 0xff5fa2, -15], ['tretboot', 0xffc53d, -65], ['jetski', 0x5ee38a, 10]].forEach(([t, c, x]) => { const p = waterSpot(x, LAKE.z + LAKE.rz + 20, 0, -1, t === 'jetski' ? 1.8 : 2.4); parkVeh(t, c, p[0], p[1], Math.PI); });
// Luftfahrzeuge: Flugzeug auf der Piste, Helikopter am Strand und am Flugplatz
parkVeh('flugzeug', 0xff5fa2, 240, -642, Math.PI / 2); parkVeh('heli', 0x23d5ff, 40, 88, -Math.PI / 2); parkVeh('heli', 0xffc53d, 478, -630, -Math.PI / 2);
const HELIPADS = []; [[40, 88], [478, -630]].forEach(([x, z]) => { const t = canvasTex(128, 128, g => { g.fillStyle = '#2a2450'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#ffc53d'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '900 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 64, 68); });
  const m = flatMesh(new T.CircleGeometry(5.5, 24), new T.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), .06); m.position.set(x, .06, z); HELIPADS.push(m); });
// Ständer der Station
{
  const rack = B(); for (let i = 0; i < 6; i++) rack.tor(.45, .04, 0x8a8aa0, -2.2 - i * 1.6, .1, 78.6, 0, Math.PI / 2, 0, 16);
  rack.box(1.6, 2.4, .1, 0x23d5ff, -15.2, 1.2, 77.4).box(1.4, .5, .12, 0xffffff, -15.2, 2.0, 77.4).box(.12, .9, .12, 0x2a2450, -15.2, .45, 77.4); scene.add(rack.mesh());
}
const vehLabel = v => v.cfg.name;

/* ---------------- Verkehr ---------------- */
const traffic = [];
const CARCOL = [0xff5fa2, 0x23d5ff, 0xffc53d, 0xf6efe6, 0xb9a6ff, 0x5ee38a, 0xff9e6d, 0x3d5a80, 0xffffff, 0x2a2450, 0xff4f7b];
const laneOf = (v, e) => v.bike ? e.w / 2 - 1.1 : e.w * .22;
function lineX(px, pz, dx, dz, qx, qz, ex, ez) { const den = dx * ez - dz * ex; if (Math.abs(den) < .15) return null; const t = ((qx - px) * ez - (qz - pz) * ex) / den; return [px + dx * t, pz + dz * t]; }
function plan(v, pickNext) {
  const a = v.a, b = v.b, opts = b.nb.filter(n => n !== a);
  const n = pickNext ? pickNext(b, a) : opts.length ? pick(opts) : a;
  const e1 = edgeOf(a, b), e2 = edgeOf(b, n), L1 = laneOf(v, e1), L2 = laneOf(v, e2);
  const d1x = (b.x - a.x) / e1.len, d1z = (b.z - a.z) / e1.len, d2x = (n.x - b.x) / e2.len, d2z = (n.z - b.z) / e2.len;
  const r1x = -d1z, r1z = d1x, r2x = -d2z, r2z = d2x, K = b.deg >= 2 ? b.R + 1 : 3;
  const p0 = [b.x - d1x * K + r1x * L1, b.z - d1z * K + r1z * L1];
  v.q.push({ x: p0[0], z: p0[1], stop: b.light ? axisOf(d1x, d1z) : null });
  if (n === a) { // Wendeplatz in der Sackgasse
    const R = 5.2; for (let k = 0; k <= 8; k++) { const ph = k / 8 * Math.PI; v.q.push({ x: b.x + (r1x * Math.cos(ph) + d1x * Math.sin(ph) * .9) * R, z: b.z + (r1z * Math.cos(ph) + d1z * Math.sin(ph) * .9) * R, turn: true }); }
  } else {
    const p2 = [b.x + d2x * K + r2x * L2, b.z + d2z * K + r2z * L2], straight = d1x * d2x + d1z * d2z > .97;
    const c = (!straight && lineX(p0[0], p0[1], d1x, d1z, p2[0], p2[1], d2x, d2z)) || [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
    for (let k = 1; k <= 5; k++) { const t = k / 5, u = 1 - t; v.q.push({ x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], z: u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1], turn: !straight }); }
  }
  v.a = b; v.b = n;
}
function spawnTraffic(type, col, style, cruise) {
  const v = makeVehicle(type, col, style);
  v.bike = type === 'velo' || type === 'ebike' || type === 'scooter';
  if (type !== 'auto') { v.rider = citizen({ hs: pick(['short', 'cap', 'long', 'pony']) }); v.rider.position.set(...v.cfg.seat); v.lean.add(v.rider); posePerson(v.rider, v.cfg.pose); }
  v.cruise = cruise; v.q = []; v.stuck = 0; v.ghost = 0;
  placeTraffic(v, null); plan(v); v.speed = cruise * .6; traffic.push(v); placeVeh(v); return v;
}
function placeTraffic(v, P) {
  v.q = []; v.stuck = 0; v.ghost = 0; v.a = null;
  for (let tries = 0; tries < 80; tries++) {
    const e = pick(P || Math.random() < .25 ? EDGES : CITY_EDGES);
    if (P) { const mx = (e.a.x + e.b.x) / 2 - P.x, mz = (e.a.z + e.b.z) / 2 - P.z, d = Math.hypot(mx, mz); if (d < 150 || d > 290) continue; }
    const fw = Math.random() < .5, a = fw ? e.a : e.b, b = fw ? e.b : e.a, t = .3 + Math.random() * .4, dx = (b.x - a.x) / e.len, dz = (b.z - a.z) / e.len, L = laneOf(v, e);
    const x = a.x + (b.x - a.x) * t - dz * L, z = a.z + (b.z - a.z) * t + dx * L;
    if (e.len < 25 || traffic.some(o => o !== v && Math.hypot(o.x - x, o.z - z) < 14) || Math.hypot(x, z - 70) < 18) continue;
    v.a = a; v.b = b; v.x = x; v.z = z; v.h = Math.atan2(dx, dz); break;
  }
  if (!v.a) { const e = CITY_EDGES[0]; v.a = e.a; v.b = e.b; v.x = e.a.x; v.z = e.a.z; }
}
const CITY_EDGES = EDGES.filter(e => e.city);
const isPhone = touch && Math.min(screen.width, screen.height) < 600;
for (let i = 0; i < (isPhone ? 14 : 24); i++) spawnTraffic('auto', pick(CARCOL), pick(['limo', 'limo', 'kombi', 'mini', 'van', 'taxi']), 10 + Math.random() * 3.5);
spawnTraffic('motorrad', 0x3d5a80, null, 13); spawnTraffic('motorrad', 0xffc53d, null, 12); spawnTraffic('velo', 0xff5fa2, null, 5.5); spawnTraffic('ebike', 0x23d5ff, null, 7.5); spawnTraffic('scooter', 0xffc53d, null, 6); spawnTraffic('velo', 0x5ee38a, null, 5);

/* ---------------- Fussgänger ---------------- */
const peds = [];
function addPed(path, loop, extra) {
  const p = citizen(extra); scene.add(p);
  const k = Math.floor(Math.random() * path.length), o = { m: p, path, loop, i: (k + 1) % path.length, dir: 1, x: path[k][0], z: path[k][1], h: 0, sp: 1.7 + Math.random() * .8, wait: 0 };
  peds.push(o); return o;
}
shuffle(SIDEWALKS.filter(s => s.len > 20)).slice(0, isPhone ? 20 : 34).forEach(s => { const o = addPed([[s.x0, s.z0], [s.x1, s.z1]], false); const t = Math.random(); o.x = s.x0 + (s.x1 - s.x0) * t; o.z = s.z0 + (s.z1 - s.z0) * t; });
for (let i = 0; i < (isPhone ? 5 : 10); i++) addPed([[-195 + i * 20, 75.6 + (i % 2) * 1.4], [-95 + i * 20, 75.6 + (i % 2) * 1.4]], false);
addPed([[18.6, 93], [18.6, 133]], false); addPed([[21.4, 93], [21.4, 133]], false);
{ const ring = []; for (let k = 0; k < 12; k++) ring.push([PLAZA.x + Math.cos(k / 12 * 6.283) * 6.5, PLAZA.z + Math.sin(k / 12 * 6.283) * 6.5]); addPed(ring, true); addPed(ring.slice().reverse(), true); }

let lastHit = null;
function dynBlocked(x, z, r, ox, oz) {
  const hitC = (cx, cz, R) => { const d = Math.hypot(x - cx, z - cz); return d < R && d < Math.hypot(ox - cx, oz - cz); };
  const hitV = (v, extra) => {
    if (v.type === 'auto') { const sx = Math.sin(v.h) * 1.2, sz = Math.cos(v.h) * 1.2; return hitC(v.x + sx, v.z + sz, r + 1.25 + extra) || hitC(v.x - sx, v.z - sz, r + 1.25 + extra); }
    return hitC(v.x, v.z, r + .5 + extra);
  };
  for (const v of traffic) if (v.root.visible !== false && hitV(v, 0)) { lastHit = v; return true; }
  for (const v of vehicles) if (v !== ST.veh && hitV(v, -.1)) return true;
  for (const o of peds) if (hitC(o.x, o.z, r + .35)) return true;
  return false;
}
function updateLife(dt) {
  const play = ST.mode === 'play', V = ST.veh;
  const P = V ? { x: V.x, z: V.z, w: V.wid / 2 + .3, l: V.len } : { x: ST.px, z: ST.pz, w: .6, l: .6 };
  const cx = cam.position.x, cz = cam.position.z, far = isPhone ? 95 : 140;
  let traf = 0, trafSp = 0; let moved = false; const high = ST.py > 2 || !!ST.para;
  for (const v of traffic) {
    const sh = Math.sin(v.h), ch = Math.cos(v.h);
    let want = v.q[0] && v.q[0].turn ? Math.min(v.cruise, 6.5) : v.cruise, byPlayer = false;
    const look = (ox, oz, ow, ol) => {
      const rx = ox - v.x, rz = oz - v.z, f = rx * sh + rz * ch; if (f <= 0 || f > 16) return false;
      if (Math.abs(-rx * ch + rz * sh) > v.wid / 2 + ow + .4) return false;
      want = Math.min(want, Math.max(0, (f - (v.len + ol) / 2 - 1.2) * 1.4)); return true;
    };
    if (v.crashWait > 0) { v.crashWait -= dt; want = 0; }
    let atRed = false; const sp0 = v.q[0];
    if (sp0 && sp0.stop) { const ds = Math.hypot(sp0.x - v.x, sp0.z - v.z), li = lightOf(sp0.stop); if (ds < 14 && (li === 'r' || (li === 'y' && ds > 5))) { want = Math.min(want, Math.max(0, (ds - 1.2) * 1.3)); atRed = true; } }
    if (play && !high) { const keep = want; if (look(P.x, P.z, P.w, P.l)) { byPlayer = true; const f = (P.x - v.x) * sh + (P.z - v.z) * ch; if (f - (v.len + P.l) / 2 < 2.2 && v.speed > 4) want = keep; } }
    if (!v.ghost) for (const o of traffic) if (o !== v && Math.cos(o.h - v.h) > -.2) look(o.x, o.z, o.wid / 2, o.len);
    if (v.speed < .4 && want < .4) {
      v.stuck += dt;
      if (byPlayer && v.stuck > 2.5 && !v.honked) { v.honked = true; if (Math.hypot(v.x - P.x, v.z - P.z) < 25) sHorn(v.type); }
      if (v.stuck > 5 && !byPlayer && !atRed && !(v.crashWait > 0)) { v.ghost = 2.5; v.stuck = 0; }
    } else { v.stuck = 0; if (want > 2) v.honked = false; }
    if (v.ghost) v.ghost = Math.max(0, v.ghost - dt);
    v.speed += Math.max(-24 * dt, Math.min(5 * dt, want - v.speed));
    let rem = v.speed * dt, guard = 0;
    while (rem > 0 && guard++ < 20) {
      const p = v.q[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz);
      if (d <= rem) { v.x = p.x; v.z = p.z; rem -= d; v.q.shift(); if (v.q.length < 2) plan(v); }
      else { v.x += dx / d * rem; v.z += dz / d * rem; rem = 0; }
    }
    const p = v.q[0]; if (p && Math.hypot(p.x - v.x, p.z - v.z) > .05) v.h += angDiff(Math.atan2(p.x - v.x, p.z - v.z), v.h) * Math.min(1, dt * 9);
    placeVeh(v);
    if (play && !high && !ST.paused && v.type !== 'velo' && v.type !== 'scooter' && v.type !== 'ebike') {
      const R = (V ? V.cfg.r * .8 : .45) + 1.2, sx = sh * 1.2, sz = ch * 1.2;
      if ((Math.hypot(P.x - v.x - sx, P.z - v.z - sz) < R || Math.hypot(P.x - v.x + sx, P.z - v.z + sz) < R) && (v.speed > 2.5 || (V && Math.abs(V.speed) > 5))) accident(v);
    }
    if (!moved && Math.hypot(v.x - P.x, v.z - P.z) > 320) { moved = true; placeTraffic(v, P); plan(v); v.speed = v.cruise * .6; } // weit weg: in die Nähe versetzen
    v.root.visible = Math.hypot(v.x - cx, v.z - cz) < far + 40;
    if (v.root.visible) { v.wheels.forEach(w => w.rotation.x += v.speed * dt / w.userData.r); if (v.rider && v.cfg.pose === 'pedal') { v.ph += v.speed * dt * 1.1; posePerson(v.rider, 'pedal', v.ph); } }
    if (v.type === 'auto' || v.type === 'motorrad') { const dp = Math.hypot(v.x - P.x, v.z - P.z), k = .05 / (1 + dp * dp / 80); traf += k; if (k > .005) trafSp = Math.max(trafSp, v.speed); }
  }
  for (const o of peds) {
    const tg = o.path[o.i], dx = tg[0] - o.x, dz = tg[1] - o.z, d = Math.hypot(dx, dz);
    let sp = o.sp;
    if (o.wait > 0) { o.wait -= dt; sp = 0; }
    if (play) { const rx = P.x - o.x, rz = P.z - o.z, dd = Math.hypot(rx, rz); if (dd < 2.2 + P.w && rx * Math.sin(o.h) + rz * Math.cos(o.h) > 0) { sp = 0; if (dd < 4) o.h += angDiff(Math.atan2(rx, rz), o.h) * Math.min(1, dt * 3); } }
    if (sp > 0) {
      const st = sp * dt;
      if (d <= st) { o.x = tg[0]; o.z = tg[1]; o.i = (o.i + 1) % o.path.length; if (Math.random() < .2) o.wait = 1 + Math.random() * 3; }
      else { o.x += dx / d * st; o.z += dz / d * st; }
      if (d > .05) o.h += angDiff(Math.atan2(dx, dz), o.h) * Math.min(1, dt * 6);
    }
    o.m.position.set(o.x, 0, o.z); o.m.rotation.y = o.h;
    o.m.visible = Math.hypot(o.x - cx, o.z - cz) < far;
    if (o.m.visible) animPerson(o.m, sp > 0 ? 3.4 : 0, dt);
  }
  updateWalkers(dt); updateAuto(dt); bobBoats();
  for (const v of vehicles) if (v.borrowed && v !== ST.veh && Math.hypot(v.x - P.x, v.z - P.z) > 160) { returnBorrowed(v, P); break; }
  updateLights();
  return { traffic: traf, trafSp };
}
/* Unfall: kindgerecht, ohne Verletzte */
const bumsSp = cardSprite('BUMS!', '#2a1b4a', '#ff5fa2'); bumsSp.material.transparent = true; bumsSp.scale.set(3.2, 1.13, 1); bumsSp.visible = false; scene.add(bumsSp);
function accident(v) {
  if (ST.crashT > 0 || ST.mode !== 'play' || !L || !L.f) return;
  ST.crashT = 3; ST.stun = 1.3; v.speed = 0; v.crashWait = 2.2; v.honked = true; v.ghost = 0;
  noiseHit(160, .5, .3, 'lowpass'); tone(85, .3, 'square', .07); tone(140, .15, 'triangle', .06, .05); setTimeout(() => sHorn('auto'), 350);
  const dx = ST.px - v.x, dz = ST.pz - v.z, dl = Math.hypot(dx, dz) || 1;
  if (ST.veh) { ST.veh.vx = dx / dl * 4; ST.veh.vz = dz / dl * 4; ST.veh.speed = 0; }
  else { const o = { x: ST.px, z: ST.pz }; moveCircle(o, dx / dl * 1.6, dz / dl * 1.6, .55); ST.px = o.x; ST.pz = o.z; }
  if (L.phase === 'search' || L.phase === 'witness') { L.score = Math.max(0, L.score - 20); L.crashes = (L.crashes || 0) + 1; L.streak = 0; updHud(); }
  toast('Zusammenstoss! −20', 'Zum Glück ist niemand verletzt. Schau im Verkehr links und rechts!', '#ff7a7a');
  if (ST.veh) setTimeout(() => violation('unfall'), 1600);
  bumsSp.visible = true; bumsSp.userData.t = 0; bumsSp.position.set(ST.px, 3.2, ST.pz);
  const g = $('#game'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
}
/* Drift: Rauch und Bremsspuren */
const skidMax = 500, skid = new T.InstancedMesh(new T.PlaneGeometry(.32, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2a2236, transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), skidMax);
skid.count = 0; skid.frustumCulled = false; scene.add(skid); let skidI = 0;
const smokeTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, '#ffffffcc'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const smokes = []; for (let i = 0; i < 28; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.userData.t = 9; scene.add(s); smokes.push(s); }
let smokeI = 0, smokeT = 0;
function driftFx(v, dt, slip) {
  const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
  const pts = v.type === 'auto' ? [[.95, -1.45], [-.95, -1.45]] : [[0, -.8]];
  if (slip > 3) {
    const vl = Math.hypot(v.vx, v.vz), ang = Math.atan2(v.vx, v.vz), len = Math.max(.3, vl * dt * 1.05);
    pts.forEach(([a, b]) => { const x = v.x + rx * a + fx * b, z = v.z + rz * a + fz * b; _d.position.set(x, .085, z); _d.rotation.set(0, ang, 0); _d.scale.set(1, 1, len); _d.updateMatrix(); skid.setMatrixAt(skidI, _d.matrix); skidI = (skidI + 1) % skidMax; skid.count = Math.max(skid.count, skidI === 0 ? skidMax : skidI); });
    skid.instanceMatrix.needsUpdate = true;
    smokeT -= dt; if (smokeT < 0) { smokeT = .05; pts.forEach(([a, b]) => { const s = smokes[smokeI]; smokeI = (smokeI + 1) % smokes.length; s.position.set(v.x + rx * a + fx * b, .5, v.z + rz * a + fz * b); s.userData.t = 0; s.visible = true; }); }
  }
}
function animFx(dt) {
  smokes.forEach(s => { const u = s.userData; if (u.t > 1) { s.visible = false; return; } u.t += dt; s.position.y += dt * .8; const k = .8 + u.t * 3; s.scale.set(k, k, k); s.material.opacity = .55 * (1 - u.t); });
  if (bumsSp.visible) { const u = bumsSp.userData; u.t += dt; bumsSp.position.y += dt * 1.2; bumsSp.material.opacity = Math.max(0, 1 - u.t / 1.3); if (u.t > 1.3) bumsSp.visible = false; }
}


/* Karten-Sprites */
function cardSprite(text, color = '#2a1b4a', border = '#ff5fa2') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 180; const g = c.getContext('2d');
  g.font = "900 78px Nunito, sans-serif"; const tw = Math.min(480, g.measureText(text).width + 70); const x0 = (512 - tw) / 2;
  g.fillStyle = border; g.beginPath(); g.roundRect ? g.roundRect(x0, 14, tw, 140, 30) : g.rect(x0, 14, tw, 140); g.fill();
  g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect ? g.roundRect(x0 + 7, 21, tw - 14, 126, 24) : g.rect(x0 + 7, 21, tw - 14, 126); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 88, 440);
  const t = new T.CanvasTexture(c); t.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthTest: false, transparent: true })); s.renderOrder = 20; s.scale.set(5.4, 1.9, 1); return s;
}
const ringG = new T.TorusGeometry(1.4, .1, 8, 32); ringG.rotateX(Math.PI / 2);
const beamG = new T.CylinderGeometry(1.1, 1.1, 14, 16, 1, true); beamG.translate(0, 7, 0);
function addClue(x, z, data, label, col) {
  const g = new T.Group(); g.position.set(x, 0, z);
  const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: col || 0x23f0ff })); ring.position.y = .15; g.add(ring);
  const beam = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: col || 0x23f0ff, transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); g.add(beam);
  const sp = cardSprite(label); sp.position.y = 2.7; g.add(sp);
  const wet = isWater(x, z); if (wet) { const buoy = new T.Mesh(new T.CylinderGeometry(1.2, 1.4, .5, 16), new T.MeshLambertMaterial({ color: 0xff8a1f })); buoy.position.y = .1; g.add(buoy); }
  g.userData = { data, sp, ring, t: Math.random() * 6, wet }; scene.add(g); clues.push(g); return g;
}
function clearClues() { clues.splice(0).forEach(c => { scene.remove(c); c.userData.sp.material.map.dispose(); }); if (npc) { scene.remove(npc); npc = null; } }
const REGIONS = { G: ['Altstadt', -268, -92, 78], Z: ['Hochhausviertel', 40, -150, 95], K: ['Containerhafen', 440, 15, 85], N: ['Palmhafen', 0, -40, 120], V: ['Containerhafen', 440, 15, 85], A: ['Altstadt', -268, -92, 78], P: ['Villenhügel', 165, -300, 90], T: ['Hochhausviertel', 40, -150, 95], X: ['ganze Insel', -60, -230, 330] };
function freeSpots(n, minD = 13, wet = 0, reg = null) {
  const out = []; let tries = 0;
  // ein paar Wörter schwimmen auf dem Meer vor dem Strand und im Lagunensee
  for (let k = 0; k < wet && tries < 3000; tries++) {
    const lake = k === wet - 1, a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * .75;
    const x = lake ? LAKE.x + Math.cos(a) * LAKE.rx * q : rand(-260, 260), z = lake ? LAKE.z + Math.sin(a) * LAKE.rz * q : rand(112, 175);
    if (!boatOK(x, z, 4) || Math.abs(x - 20) < 12 || out.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue;
    out.push({ x, z }); k++;
  }
  tries = 0;
  while (out.length < n && tries++ < 8000) {
    let x = rand(-140, 140), z = rand(-150, 94);
    if (reg && tries < 6000) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * reg[3]; x = reg[1] + Math.cos(a) * q; z = reg[2] + Math.sin(a) * q; if (isWater(x, z) || Math.abs(x) > 760 || z > 200 || z < -780) continue; }
    if (blocked(x, z, 2.2)) continue;
    if (Math.hypot(x - ST.px, z - ST.pz) < 14) continue;
    if (out.some(p => Math.hypot(p.x - x, p.z - z) < minD)) continue;
    out.push({ x, z });
  }
  return wet ? shuffle(out) : out;
}

/* ---------------- Verkehrsregeln und Polizei ---------------- */
const RULES = {
  rot: ['Bei Rot über die Ampel gefahren', 'Bei Rot hältst du immer an, auch wenn gerade niemand kommt.'],
  tempo: ['Zu schnell gefahren', 'In der Stadt gilt Tempo 50. Wer zu schnell fährt, kann nicht rechtzeitig bremsen.'],
  seite: ['Auf der falschen Strassenseite gefahren', 'In der Schweiz fährt man immer rechts.'],
  promenade: ['Mit dem Motorfahrzeug auf der Promenade oder am Strand', 'Promenade und Strand gehören den Fussgängerinnen und Fussgängern.'],
  unfall: ['Zusammenstoss verursacht', 'Halte Abstand und schau gut, bevor du losfährst oder über die Strasse gehst.'],
  flucht: ['Vor der Polizei geflüchtet', 'Wenn die Polizei mit Blaulicht kommt, hältst du sofort am Strassenrand an.']
};
const POL = { stars: 0, cars: [], lostT: 0, viol: [], cool: {}, fleeT: 0, catchT: 0, dist: null, pnode: null, distT: 0 };
const RC = { tempoT: 0, wrongT: 0, promT: 0, node: null };
const polMatR = new T.MeshBasicMaterial({ color: 0xff2244 }), polMatB = new T.MeshBasicMaterial({ color: 0x2266ff });
const officer = person({ top: 0x2f4a8a, pants: 0x1b2a50, hs: 'cap', capC: 0x1b2a50, accent: 0xffc53d, skin: pick(SKINS), hair: 0x3a2414, shadow: true }); officer.visible = false; scene.add(officer);
function violation(kind) {
  if (ST.mode !== 'play' || !L || !L.f || ST.paused || !exOn('P')) return;
  if (POL.cool[kind] > time) return; POL.cool[kind] = time + 10;
  POL.viol.push(kind); POL.stars = Math.min(3, POL.stars + 1); POL.lostT = 0;
  tone(622, .18, 'square', .04); tone(466, .18, 'square', .04, .2);
  toast('🚨 ' + RULES[kind][0] + '!', 'Die Polizei sucht dich: Fahndungsstufe ' + '★'.repeat(POL.stars), '#7fb2ff');
  updWanted();
}
function updWanted() {
  const w = $('#wanted'); w.style.display = POL.stars ? 'block' : 'none';
  w.innerHTML = '<small>FAHNDUNG</small>' + '★'.repeat(POL.stars) + '<i>' + '★'.repeat(3 - POL.stars) + '</i>';
}
function nearestNode(x, z) { let b = NODES[0], bd = 1e9; for (const n of NODES) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
function routeTo(n0) { // Dijkstra: Distanz jeder Kreuzung zum Ziel
  const dist = new Map(NODES.map(n => [n, 1e9])), todo = new Set(NODES); dist.set(n0, 0);
  while (todo.size) { let u = null; for (const n of todo) if (!u || dist.get(n) < dist.get(u)) u = n; todo.delete(u); u.ed.forEach(e => { const o = e.a === u ? e.b : e.a, d = dist.get(u) + e.len; if (d < dist.get(o)) dist.set(o, d); }); }
  return dist;
}
function lineFree(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / 3); for (let i = 1; i < k; i++) { const t = i / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (solidHit(x, z, 0, 2)) return false; } return true; }
function spawnPolice() {
  const P = ST.veh || { x: ST.px, z: ST.pz };
  const cand = NODES.filter(n => { const d = Math.hypot(n.x - P.x, n.z - P.z); return d > 75 && d < 170; });
  const n = cand.length ? pick(cand) : pick(NODES);
  const v = makeVehicle('auto', 0xffffff, 'polizei');
  const bar = new T.Group(); const r = new T.Mesh(new T.BoxGeometry(.7, .25, .4), polMatR), b = new T.Mesh(new T.BoxGeometry(.7, .25, .4), polMatB); r.position.x = .4; b.position.x = -.4; bar.add(r, b); bar.position.set(0, 2.0, -.25); v.mesh.add(bar);
  v.x = n.x; v.z = n.z; v.h = Math.atan2(P.x - n.x, P.z - n.z); v.speed = 0; v.mode = 'chase'; v.tgt = n; v.last = n; v.stuckT = 0;
  POL.cars.push(v); placeVeh(v); return v;
}
function clearPolice() { POL.cars.forEach(v => scene.remove(v.root)); POL.cars = []; POL.stars = 0; POL.viol = []; POL.lostT = 0; POL.fleeT = 0; POL.catchT = 0; officer.visible = false; updWanted(); }
function caught(v) {
  if (ST.paused || ST.mode !== 'play') return;
  const fine = 25 * Math.max(1, POL.stars), list = [...new Set(POL.viol)];
  if (ST.veh) { ST.veh.vx = ST.veh.vz = ST.veh.speed = 0; }
  L.score = Math.max(0, L.score - fine); L.police = (L.police || 0) + 1; L.fines = (L.fines || 0) + fine; L.streak = 0; updHud();
  officer.position.set(v.x - Math.cos(v.h) * 2, 0, v.z + Math.sin(v.h) * 2); officer.rotation.y = Math.atan2(ST.px - officer.position.x, ST.pz - officer.position.z); officer.visible = true; animPerson(officer, 0, 0);
  tone(466, .3, 'square', .04); tone(622, .3, 'square', .04, .32);
  dlg('<div class="mut">POLIZEIKONTROLLE</div><h2>Halt, Polizei!</h2><div class="quote">«Detektiv, auch für dich gelten die Verkehrsregeln! Das haben wir beobachtet:»</div><ul class="rules">' +
    list.map(k => '<li><b>' + esc(RULES[k][0]) + '.</b><br>' + esc(RULES[k][1]) + '</li>').join('') + '</ul><p>Busse: <b>−' + fine + ' Punkte</b>. Gute Weiterfahrt und viel Erfolg beim Fall!</p><div class="row"><button id="go">Verstanden</button></div>');
  $('#go').onclick = () => { closeDlg(); POL.cars.forEach(c => { c.mode = 'leave'; }); POL.stars = 0; POL.viol = []; POL.lostT = 0; POL.fleeT = 0; POL.catchT = 0; officer.visible = false; updWanted(); };
  $('#go').focus();
}
let polFlash = 0;
function updatePolice(dt) {
  if (!POL.cars.length && !POL.stars) return { siren: 1e9 };
  polFlash += dt; const f = polFlash % .5 < .25; polMatR.color.setHex(f ? 0xff2244 : 0x3a0810); polMatB.color.setHex(f ? 0x10183a : 0x3377ff);
  const P = ST.veh ? { x: ST.veh.x, z: ST.veh.z, s: Math.abs(ST.veh.speed), vx: ST.veh.vx || 0, vz: ST.veh.vz || 0 } : { x: ST.px, z: ST.pz, s: ST.speed, vx: Math.sin(ST.heading) * ST.speed, vz: Math.cos(ST.heading) * ST.speed };
  let near = 1e9;
  if (!ST.paused && ST.mode === 'play') {
    POL.distT -= dt; const pn = nearestNode(P.x, P.z); if (pn !== POL.pnode || POL.distT < 0) { POL.pnode = pn; POL.dist = routeTo(pn); POL.distT = 2; }
    while (POL.stars && POL.cars.filter(c => c.mode === 'chase').length < POL.stars) spawnPolice();
    let seen = false;
    for (const v of POL.cars.slice()) {
      const dp = Math.hypot(P.x - v.x, P.z - v.z), los = dp < 75 && lineFree(v.x, v.z, P.x, P.z);
      let tx, tz, maxS = (23 + POL.stars * 3) * LV().pol;
      if (v.mode === 'leave') {
        if (Math.abs(v.x - v.tgt.x) + Math.abs(v.z - v.tgt.z) < 6) { v.last = v.tgt; v.tgt = v.tgt.nb.slice().sort((a, b) => Math.hypot(b.x - P.x, b.z - P.z) - Math.hypot(a.x - P.x, a.z - P.z))[0]; }
        tx = v.tgt.x; tz = v.tgt.z; maxS = 16;
        if (dp > 130) { scene.remove(v.root); POL.cars.splice(POL.cars.indexOf(v), 1); continue; }
      } else {
        if (los && dp < 55) seen = true;
        if (los && dp < 60) { tx = P.x + P.vx * .4; tz = P.z + P.vz * .4; if (dp < 14) maxS = Math.min(maxS, P.s + dp * 1.2); }
        else {
          if (Math.hypot(v.x - v.tgt.x, v.z - v.tgt.z) < 6) { v.last = v.tgt; v.tgt = v.tgt.nb.slice().sort((a, b) => (POL.dist.get(a) + edgeOf(v.tgt, a).len) - (POL.dist.get(b) + edgeOf(v.tgt, b).len))[0] || v.tgt; }
          tx = v.tgt.x; tz = v.tgt.z;
        }
        near = Math.min(near, dp);
        if (dp < 4.6 && !(ST.py > 2)) { caught(v); return { siren: dp }; }
        if (dp < 10 && P.s < 2.5 && !(ST.py > 2)) { POL.catchT += dt; if (POL.catchT > .8) { caught(v); return { siren: dp }; } } else POL.catchT = Math.max(0, POL.catchT - dt);
      }
      const dh = angDiff(Math.atan2(tx - v.x, tz - v.z), v.h); v.h += Math.max(-2.6 * dt, Math.min(2.6 * dt, dh));
      if (Math.abs(dh) > .6) maxS = Math.min(maxS, 11);
      v.speed += Math.max(-26 * dt, Math.min(14 * dt, maxS - v.speed));
      const o = { x: v.x, z: v.z };
      if (moveCircle(o, Math.sin(v.h) * v.speed * dt, Math.cos(v.h) * v.speed * dt, 1.5)) { v.speed *= .4; v.stuckT += dt; if (v.stuckT > 1.5 && dp > 15) { o.x = v.last.x; o.z = v.last.z; v.tgt = v.last; v.stuckT = 0; } } else v.stuckT = 0;
      v.x = o.x; v.z = o.z; placeVeh(v); v.wheels.forEach(w => w.rotation.x += v.speed * dt / w.userData.r);
    }
    if (POL.stars) {
      // Flucht erhöht die Fahndungsstufe, ausser Sicht wird sie kleiner
      if (seen && P.s > 9) { POL.fleeT += dt; if (POL.fleeT > 9) { POL.fleeT = 0; POL.cool.flucht = 0; violation('flucht'); } } else POL.fleeT = Math.max(0, POL.fleeT - dt * .5);
      if (seen) POL.lostT = 0; else { POL.lostT += dt; if (POL.lostT > 7 + POL.stars * 3) { POL.lostT = 0; POL.stars--; updWanted();
        if (!POL.stars) { POL.viol = []; POL.cars.forEach(c => c.mode = 'leave'); toast('Abgehängt!', 'Die Polizei hat die Suche aufgegeben. Fahr ab jetzt nach den Regeln!', '#5ee38a'); }
        else { toast('Die Polizei verliert deine Spur …', 'Fahndungsstufe ' + '★'.repeat(POL.stars)); const ch = POL.cars.filter(c => c.mode === 'chase'); if (ch.length > POL.stars) ch[ch.length - 1].mode = 'leave'; } } }
    }
  } else POL.cars.forEach(v => { near = Math.min(near, Math.hypot(P.x - v.x, P.z - v.z)); });
  return { siren: POL.cars.some(c => c.mode === 'chase') ? near : 1e9 };
}
function checkRules(dt) {
  const v = ST.veh; if (!v || v.cfg.air || v.cfg.water) { RC.tempoT = RC.wrongT = RC.promT = 0; return; }
  const sp = Math.abs(v.speed), motor = v.type === 'auto' || v.type === 'motorrad';
  // Rotlicht: beim Einfahren in eine Kreuzung
  let inN = null; for (const n of NODES) if (n.light && Math.hypot(v.x - n.x, v.z - n.z) < n.R * .75) { inN = n; break; }
  if (inN && inN !== RC.node && sp > 3 && lightOf(axisOf(v.vx, v.vz)) === 'r') violation('rot');
  RC.node = inN;
  if (motor && sp > 24 && v.z < 62) { RC.tempoT += dt; if (RC.tempoT > 2) { RC.tempoT = 0; violation('tempo'); } } else RC.tempoT = 0;
  const nr = nearestRoad(v.x, v.z), e = nr.e;
  if (!inN && nr.d < e.w / 2 && Math.hypot(v.x - e.a.x, v.z - e.a.z) > e.a.R + 2 && Math.hypot(v.x - e.b.x, v.z - e.b.z) > e.b.R + 2) {
    const lat = (v.x - e.a.x) * -e.dz + (v.z - e.a.z) * e.dx, along = v.vx * e.dx + v.vz * e.dz;
    if ((along > 3 && lat < -.8) || (along < -3 && lat > .8)) { RC.wrongT += dt; if (RC.wrongT > 2.5) { RC.wrongT = 0; violation('seite'); } } else RC.wrongT = Math.max(0, RC.wrongT - dt);
  } else RC.wrongT = Math.max(0, RC.wrongT - dt);
  if (motor && v.z > 72.8 && sp > 2) { RC.promT += dt; if (RC.promT > 3) { RC.promT = 0; violation('promenade'); } } else RC.promT = 0;
}

/* ---------------- Fälle ---------------- */
let forceComic = false;
function startCase(i) {
  if (lessonLeft() <= 0) return timeUp();
  lessonStart();
  const f = D.faelle[i];
  ST.crashT = 0; ST.stun = 0; clearPolice();
  L = { crashes: 0, police: 0, fines: 0, i, f, found: 0, need: needOf(f), right: 0, wrong: 0, score: 0, streak: 0, t0: performance.now(), phase: 'search', inter: 0, interMax: 0 };
  clearClues();
  if (ST.veh) leaveVeh(true);
  ST.px = 0; ST.pz = 73.5; ST.heading = Math.PI; ST.yaw = Math.PI; ST.occ = null;
  vehicles.filter(v => v.borrowed).forEach(v => returnBorrowed(v, { x: ST.px, z: ST.pz }));
  ST.para = null; ST.py = 0; ST.guide = null; chute.visible = false; vehicles.forEach(v => { if (v.cfg.air) resetVeh(v); });
  vehicles.forEach(v => { [v.x, v.z, v.h] = v.home; v.speed = 0; v.lean.rotation.z = 0; placeVeh(v); });
  hero.visible = true;
  if (f.typ === 'M') {
    const nm = LV().needM, ws = shuffle(D.morpheme).slice(0, nm + 2); L.bossWords = ws.slice(nm);
    freeSpots(nm, 18).forEach((p, k) => addClue(p.x, p.z, { morph: ws[k] }, '???', 0xb26bff));
  } else if (D.satz[f.typ]) {
    const its = shuffle(satzItems(f.typ)); L.items = its;
    const spots = freeSpots(LV().need + 3, 12, exOn('B') ? 2 : 0, REGIONS[f.typ]);
    spots.forEach((p, k) => { const it = its[k % its.length]; addClue(p.x, p.z, { satz: it, typ: f.typ }, satzLabel(it[0]) || D.satz[f.typ].etikett || '…', 0x3dd6a5); });
  } else if (f.typ === 'X') {
    const types = selTypes(); const spots = freeSpots(LV().needX + 4, 12, exOn('B') ? 3 : 0, REGIONS.X);
    spots.forEach((p, k) => { const ty = types[k % types.length]; const w = pick(pool(ty)); addClue(p.x, p.z, { word: w, typ: ty }, w); });
  } else {
    const good = shuffle(pool(f.typ)).slice(0, LV().need + 5);
    const oth = selTypes().filter(t => t !== f.typ), others = shuffle((oth.length ? oth : Object.keys(D.wortarten).filter(t => t !== f.typ)).flatMap(t => shuffle(pool(t)).slice(0, 6).map(w => ({ w, t })))).slice(0, LV().oth);
    const spots = freeSpots(good.length + others.length, 11, exOn('B') ? 3 : 0, REGIONS[f.typ]);
    spots.forEach((p, k) => { const d = k < good.length ? { word: good[k], typ: f.typ } : others[k - good.length] && { word: others[k - good.length].w, typ: others[k - good.length].t }; if (d) addClue(p.x, p.z, d, d.word); });
  }
  showScreen(null); $('#hud').classList.add('on'); ST.mode = 'play'; ST.paused = false;
  $('#hCase').textContent = (f.frei ? 'ZUSATZAKTE' : 'FALL ' + (visCases().indexOf(i) + 1)) + ' · ' + f.titel.toUpperCase();
  updHud(); toast(f.typ === 'M' ? 'Finde die verschlüsselten Botschaften!' : f.typ === 'X' || D.satz[f.typ] ? 'Untersuche alle Spuren!' : 'Sammle nur ' + D.wortarten[f.typ].mehrzahl + '!', (REGIONS[f.typ] && f.typ !== 'N' ? 'Die Spuren liegen diesmal: ' + REGIONS[f.typ][0] + '. Folge dem gelben Pfeil! ' : 'Die Punkte auf der Karte zeigen die Spuren. ') + (exOn('B') && f.typ !== 'M' ? 'Einige schwimmen auf dem Wasser: Nimm ein Boot!' : ''));
  $('#bJump').style.display = store.fokus ? '' : 'none'; applyExtras(); { let c0 = null, bd = 1e9; clues.forEach(c => { const d = Math.hypot(c.position.x - ST.px, c.position.z - ST.pz); if (d < bd) { bd = d; c0 = c; } }); if (c0) ST.guide = { c: c0, t: 40 }; }
  setAmbience(f.zeit, f.wetter); placeGold(i, f); if (f.typ === 'X' && !store.fokus) spawnThief(); else removeThief();
  if (AMBI.tod !== 'abend' || AMBI.wet !== 'klar') setTimeout(() => { if (L && L.f === f && !ST.paused) toast(ZEITNAME[AMBI.tod] + (AMBI.wet !== 'klar' ? ' · ' + WETTERNAME[AMBI.wet] : '') + ' in Palmhafen', goldL ? 'Irgendwo ist ein goldener Buchstabe versteckt.' : ''); }, 3200);
  else if (goldL) setTimeout(() => { if (L && L.f === f && !ST.paused) toast('Psst!', 'Irgendwo ist ein goldener Buchstabe versteckt.', '#ffc53d'); }, 3200);
  const pc = prof(); pc.seen = pc.seen || [];
  if (f.comic && (!pc.seen[i] || forceComic)) { forceComic = false; pc.seen[i] = 1; save(); introComic(i, () => { showScreen(null); ST.paused = false; last = performance.now(); if (!store.tut) setTimeout(tutorial, 600); }); }
  else if (!store.tut) setTimeout(tutorial, 600);
  $('#help').style.opacity = 1; setTimeout(() => $('#help').style.opacity = 0, 9000);
}
function objText() {
  const f = L.f;
  if (L.phase === 'witness') return 'Geh zu ' + f.zeuge + ' (' + POI[f.ort].name + ')';
  if (f.typ === 'M') return 'Botschaften entschlüsselt: ' + L.found + '/' + L.need;
  if (f.typ === 'X' || D.satz[f.typ]) return 'Spuren bestimmt: ' + L.found + '/' + L.need;
  return D.wortarten[f.typ].mehrzahl + ' gefunden: ' + L.found + '/' + L.need;
}
function updHud() {
  $('#hObj').textContent = objText();
  $('#hBar').style.width = Math.min(100, (L.phase === 'witness' ? 100 : L.found / L.need * 100)) + '%';
  $('#hScore').textContent = L.score;
  $('#hStreak').textContent = L.streak > 1 ? 'SERIE x' + L.streak : 'PUNKTE'; $('#hTaler').textContent = taler() + ' Taler';
}
let toastT = 0;
function toast(a, b = '', col = '#fff') { const t = $('#toast'); t.innerHTML = '<span style="color:' + col + '">' + esc(a) + '</span>' + (b ? '<small>' + esc(b) + '</small>' : ''); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const art = t => (D.wortarten[t].name === 'Nomen' || D.wortarten[t].name === 'Pronomen' ? 'ein ' : D.wortarten[t].name === 'Partikel' ? 'eine ' : 'ein ') + D.wortarten[t].name;

function collect(c) {
  const d = c.userData.data, f = L.f;
  if (f.typ === 'M') { openMorph(d.morph, () => { removeClue(c); afterFind(); }); return; }
  if (f.typ === 'X') { openClassify(d.word, d.typ, () => { removeClue(c); afterFind(); }); return; }
  if (d.satz) { openSatz(d.satz, d.typ, false, () => { removeClue(c); afterFind(); }); return; }
  openCheck(c, d);
}
function removeClue(c) { scene.remove(c); clues.splice(clues.indexOf(c), 1); }
function afterFind() {
  updHud();
  if (L.found >= L.need && L.phase === 'search') {
    L.phase = 'witness'; const p = POI[L.f.ort];
    clues.slice().forEach(removeClue);
    npc = L.f.boss ? person({ coat: true, top: 0x2a1b4a, hat: 0x111111, accent: 0xb26bff, skin: 0xe8b48c, glasses: true, pants: 0x1b1036, shadow: true }) : citizen({ shadow: true, bag: null });
    npc.position.set(p.x, 0, p.z); npc.rotation.y = Math.atan2(ST.px - p.x, ST.pz - p.z); scene.add(npc);
    const b = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: 0xffc53d, transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); b.scale.set(1.3, 3, 1.3); npc.add(b);
    const ex = cardSprite(L.f.boss ? 'Silbendieb' : '!', '#2a1b4a', '#ffc53d'); ex.position.y = 3.8; if (!L.f.boss) ex.scale.set(2.2, 1.9, 1); npc.add(ex);
    sWin(); toast('Alle Spuren gesichert!', (L.f.boss ? 'Stell den Silbendieb' : 'Verhöre ' + L.f.zeuge) + ' beim Ort ' + p.name + '.', '#ffc53d');
    updHud();
  }
}

/* ---------------- Kurzes Tutorial beim ersten Fall ---------------- */
const TUT = [[
    ['Laufen', 'Zieh links mit dem Daumen: nach vorn laufen, zur Seite drehen. Rechts wischen dreht die Sicht. RENNEN macht dich schneller.'],
    ['Wörter prüfen', 'Lauf zu einem leuchtenden Wort. Dann entscheidest du: Gehört es zur gesuchten Wortart? «Probe zeigen» hilft dir.'],
    ['Karte und Hilfe', 'Oben rechts siehst du die Minikarte mit allen Spuren. Der gelbe Pfeil zeigt zur nächsten Spur. Neben Passanten kannst du nach dem Weg FRAGEN.'],
    ['Fahrzeuge', 'Steht ein Fahrzeug in der Nähe, erscheint ein Knopf zum Einsteigen. Halte dich an die Verkehrsregeln!']
  ], [
    ['Laufen', 'W und S laufen vor und zurück, A und D drehen. Mit Shift rennst du. Mit der Maus ziehen dreht die Sicht.'],
    ['Wörter prüfen', 'Lauf zu einem leuchtenden Wort. Dann entscheidest du: Gehört es zur gesuchten Wortart? «Probe zeigen» hilft dir.'],
    ['Karte und Hilfe', 'Oben rechts siehst du die Minikarte, mit K die ganze Insel. Der gelbe Pfeil zeigt zur nächsten Spur. Neben Passanten fragst du mit F nach dem Weg.'],
    ['Fahrzeuge', 'Mit F steigst du in Fahrzeuge ein und aus. Halte dich an die Verkehrsregeln! Alle Tasten findest du unter Pause (Esc).']
  ]];
function tutorial() {
  if (ST.mode !== 'play' || ST.paused) return;
  const pages = TUT[touch ? 0 : 1];
  let k = 0;
  const show = () => {
    dlg('<div class="mut">SO GEHT\'S · ' + (k + 1) + ' VON ' + pages.length + '</div><h2>' + pages[k][0] + '</h2><p style="font-size:19px;line-height:1.5">' + pages[k][1] + '</p><div class="row"><button id="tuNext">' + (k < pages.length - 1 ? 'Weiter' : 'Los geht\'s!') + '</button><button id="tuSkip" class="sec">Überspringen</button></div>');
    $('#tuNext').onclick = () => { if (++k < pages.length) show(); else { store.tut = 1; save(); closeDlg(); } };
    $('#tuSkip').onclick = () => { store.tut = 1; save(); closeDlg(); };
    $('#tuNext').focus();
  };
  show();
}
/* ---------------- Dialoge ---------------- */
/* Vorlesen: Aufnahmen (ElevenLabs) aus stimme/, Browser-Stimme nur als Reserve */
let ttsVoice = null, VOX = null, voxTok = 0, voxSrc = null;
const voxBuf = {};
fetch('stimme/index.json').then(r => r.ok ? r.json() : null).then(j => { VOX = j; }).catch(() => {});
const vkey = s => s.replace(/[«»"„“‹›]/g, '').replace(/\s+/g, ' ').trim().replace(/^[\s.,!?:;…–-]+|[\s.,!?:;…]+$/g, '').toLowerCase();
const vskip = s => !s || /^[+−–-]?\s?\d+(\s*(Punkte|Taler|Meter))?$/i.test(s);
function vsegs(text) {
  const out = [], kw = vkey(text); if (VOX && VOX[kw]) return [{ f: VOX[kw], t: text }];
  for (const part of text.replace(/\s+/g, ' ').split(/[«»]/)) for (const s0 of part.split(/(?<=[.!?:…])\s+/)) {
    const s = s0.trim(); const k = vkey(s); if (!k || vskip(k) || s.split(/,\s+/).every(p => vskip(vkey(p)))) continue;
    if (VOX && VOX[k]) { out.push({ f: VOX[k], t: s }); continue; }
    const parts = s.split(/,\s+/);
    if (parts.length > 1 && VOX) parts.forEach(p => { const q = vkey(p); if (q && !vskip(q)) out.push(VOX[q] ? { f: VOX[q], t: p } : { t: p }); });
    else out.push({ t: s });
  }
  return out;
}
const voxPack = {};
function voxLoad(f) {
  if (!voxBuf[f]) {
    const [p, n] = f.split('/');
    if (!voxPack[p]) voxPack[p] = fetch('stimme/p' + p + '.json').then(r => r.json()).catch(() => { delete voxPack[p]; return {}; });
    voxBuf[f] = voxPack[p].then(j => {
      const s = atob(j[n] || ''), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      return u.length ? new Promise((ok, no) => AC.decodeAudioData(u.buffer, ok, no)) : null;
    }).catch(() => null);
  }
  return voxBuf[f];
}
function stopSpeak() {
  voxTok++; if (voxSrc) { try { voxSrc.stop(); } catch (e) {} voxSrc = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (AC && MUS) MUS.gain.setTargetAtTime(store.snd.music ? .32 : 0, AC.currentTime, .3);
}
function ttsSay(text) {
  return new Promise(res => {
    if (!('speechSynthesis' in window)) return res();
    if (!ttsVoice) { const vs = speechSynthesis.getVoices(); ttsVoice = vs.find(v => /de-CH/i.test(v.lang)) || vs.find(v => /^de/i.test(v.lang)) || null; }
    const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, '"')); u.lang = ttsVoice ? ttsVoice.lang : 'de-DE'; if (ttsVoice) u.voice = ttsVoice; u.rate = .92;
    u.onend = u.onerror = () => res(); speechSynthesis.speak(u); setTimeout(res, 1500 + text.length * 150);
  });
}
async function speak(text) {
  stopSpeak(); audioInit(); const tok = voxTok, segs = vsegs(text);
  if (window.__voxLog) segs.forEach(s => window.__voxLog.push(s.t));
  if (AC && MUS) MUS.gain.setTargetAtTime(store.snd.music ? .08 : 0, AC.currentTime, .2);
  segs.forEach(s => { if (s.f && AC) voxLoad(s.f); });
  for (const s of segs) {
    if (tok !== voxTok) return;
    const buf = s.f && AC ? await voxLoad(s.f) : null;
    if (tok !== voxTok) return;
    if (buf) {
      await new Promise(res => { const src = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 1.1; src.buffer = buf; src.connect(g).connect(MASTER); src.onended = res; voxSrc = src; src.start(); });
      await new Promise(r => setTimeout(r, 120));
    } else await ttsSay(s.t);
  }
  if (tok === voxTok) stopSpeak();
}
function readOut(el) {
  const c = el.cloneNode(true); c.querySelectorAll('button,.tts,div.mut,[style*="display:none"],[style*="display: none"]').forEach(b => b.remove());
  c.querySelectorAll('h2,h3,li,p,div,b').forEach(b => { const t = b.textContent.trim(); if (t && !/[.!?:…»]$/.test(t) && (b.tagName !== 'B' || b.parentNode.tagName === 'LI')) b.append('. '); else b.append(' '); });
  speak(c.textContent);
}
const sayIf = t => { if (store.tts) speak(t); };
function dlg(html) {
  ST.paused = true; $('#dlg').innerHTML = html + '<button class="tts" aria-label="Vorlesen" title="Vorlesen">🔈</button>'; showScreen('sDlg');
  $('#dlg .tts').onclick = () => readOut($('#dlg'));
  if (store.tts) setTimeout(() => readOut($('#dlg')), 150);
}
function closeDlg() { stopSpeak(); showScreen(null); ST.paused = false; last = performance.now(); }
const PROBE = {
  N: 'Artikelprobe: Passt der, die oder das davor (die Idee, der Hafen)? Dann ist es ein Nomen. Nomen schreibt man gross.',
  V: 'Personalformprobe: Kannst du ich, du oder sie davorsetzen und das Wort verändern (ich renne, du rennst)? Dann ist es ein Verb.',
  A: 'Steigerungsprobe: Kannst du das Wort steigern (schnell, schneller, am schnellsten) oder zwischen Artikel und Nomen stellen (das schnelle Velo)? Dann ist es ein Adjektiv.',
  P: 'Ersatzprobe: Begleitet oder ersetzt das Wort ein Nomen (der Hund, er, mein Velo)? Dann ist es ein Pronomen. Auch Artikel gehören dazu.',
  T: 'Unveränderlich-Probe: Kannst du das Wort weder konjugieren noch steigern noch mit einem Artikel brauchen (und, auf, sehr, heute)? Dann ist es eine Partikel.'
};
const WHY = {
  N: w => 'Artikelprobe: «' + w + '» kann einen Artikel haben. Nomen schreibt man gross.',
  V: w => 'Personalformprobe: «' + w + '» lässt sich konjugieren, zum Beispiel mit ich, du oder sie.',
  A: w => 'Steigerungsprobe: «' + w + '» lässt sich steigern oder zwischen Artikel und Nomen stellen.',
  P: w => '«' + w + '» begleitet oder ersetzt ein Nomen. Auch Artikel zählen zu den Pronomen.',
  T: w => '«' + w + '» ist unveränderlich: nicht konjugierbar, nicht steigerbar, ohne Artikel.'
};
// Statistik pro Wortart: [richtig, falsch]
// dazu Verwechslungen (richtig>gewählt) und Wörter, die Mühe machen
function stat(t, ok, vw, word) {
  if (!L || !t || !(D.wortarten[t] || D.satz[t])) return; L.st = L.st || {}; const a = L.st[t] = L.st[t] || [0, 0]; a[ok ? 0 : 1]++;
  if (ok) return;
  if (vw && vw.split('>')[0] !== vw.split('>')[1]) { L.vw = L.vw || {}; L.vw[vw] = (L.vw[vw] || 0) + 1; }
  if (word) { const w = String(word).replace(/[.,!?«»]/g, ''); if (w) { L.fw = L.fw || {}; L.fw[w + '/' + t] = (L.fw[w + '/' + t] || 0) + 1; } }
}
const topN = (o, n) => Object.fromEntries(Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, n));
function openCheck(c, d) {
  const f = L.f, w = d.word; c.userData.skip = true;
  if (ST.veh) { ST.veh.speed = 0; ST.veh.vx = ST.veh.vz = 0; }
  dlg('<div class="mut">SPUR PRÜFEN</div><h2>Ist dieses Wort ' + esc(art(f.typ)) + '?</h2><div class="big">' + esc(w) + '</div><p class="small" id="pHelp" style="display:none">' + esc(PROBE[f.typ]) + '</p><div class="row" id="cBtns"><button id="cYes">Ja, einsammeln</button><button id="cNo" class="sec">Nein, liegen lassen</button><button id="cHelp" class="sec">Probe zeigen</button></div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
  $('#cHelp').onclick = () => { $('#pHelp').style.display = ''; $('#cHelp').remove(); sayIf(PROBE[f.typ]); };
  const done = (msg, col, next) => { $('#cBtns').remove(); $('#fb').innerHTML = '<span style="color:' + col + '">' + msg + '</span>'; sayIf($('#fb').textContent); $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = () => { closeDlg(); next(); }; $('#go').focus(); updHud(); };
  $('#cYes').onclick = () => {
    if (d.typ === f.typ) { stat(f.typ, true); L.streak++; L.right++; L.found++; const p = 50 + Math.min(5, L.streak - 1) * 10; L.score += p; addTaler(5); sGood(); removeClue(c); done('Richtig! +' + p + ' Punkte, +5 Taler. ' + esc(WHY[d.typ](w)), 'var(--ok)', afterFind); }
    else { stat(d.typ, false, d.typ + '>' + f.typ, w); L.streak = 0; L.wrong++; L.score = Math.max(0, L.score - LV().bad); sBad(); removeClue(c); done('Falsche Spur! −' + LV().bad + '. «' + esc(w) + '» ist ' + esc(art(d.typ)) + '. ' + esc(WHY[d.typ](w)), '#ff8a8a', () => {}); }
  };
  $('#cNo').onclick = () => {
    if (d.typ !== f.typ) { stat(d.typ, true); L.score += 10; sGood(); removeClue(c); done('Gut erkannt! +10. «' + esc(w) + '» ist ' + esc(art(d.typ)) + '. ' + esc(WHY[d.typ](w)), 'var(--ok)', () => {}); }
    else { stat(f.typ, false, null, w); L.streak = 0; sBad(); done('Doch! «' + esc(w) + '» ist ' + esc(art(f.typ)) + '. ' + esc(WHY[f.typ](w)) + ' Die Spur bleibt liegen, du kannst sie nochmals prüfen.', '#ffc53d', () => {}); }
  };
  $('#cYes').focus();
}
const satzLabel = s => (s.match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1)).join(' … ');
const satzHtml = s => esc(s).replace(/\[([^\]]+)\]/g, '<mark class="hl">$1</mark>');
function openSatz(item, t, verh, done, head) {
  const S = D.satz[t], [s, k] = item, f = D.faelle.find(x => x.typ === t);
  const hide = S.ohneZeichen && lvNum() >= S.ohneZeichen, shown = hide ? s.replace(/[.?!]+$/, '') + ' _' : s;
  dlg('<div class="mut">' + (head || 'SPUR UNTERSUCHEN') + '</div><h2>' + esc(S.frage) + '</h2>' + (hide ? '<p class="small mut">Das Satzzeichen am Ende fehlt. Du musst die Satzart ohne es erkennen.</p>' : '') + '<div class="big satz' + (S.lang ? ' lang' : '') + '">' + satzHtml(shown) + '</div><div class="types' + (Object.values(katOf(t)).some(n => n.length > 13) ? ' wide' : '') + '">' + Object.entries(katOf(t)).map(([c, n]) => '<button data-k="' + c + '" style="background:' + S.farbe + ';color:#1b1036;box-shadow:0 4px 0 #0005">' + esc(n) + '</button>').join('') + '</div><p class="small" id="pHelp" style="display:none">' + esc(f.probe) + '</p><div class="row" id="cBtns"><button id="cHelp" class="sec">Probe zeigen</button></div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
  $('#cHelp').onclick = () => { $('#pHelp').style.display = ''; $('#cHelp').remove(); sayIf(f.probe); };
  $('#dlg .types').onclick = e => {
    const b = e.target.closest('button[data-k]'); if (!b) return; $('#dlg .types').onclick = null; if ($('#cBtns')) $('#cBtns').remove();
    const ok = b.dataset.k === k; stat(t, ok, t + '.' + k + '>' + b.dataset.k);
    if (verh) { const pts = ok ? 100 : 0; L.score += pts; L.inter += pts; L.interMax += 100; }
    else { L.found++; if (ok) { L.right++; L.streak++; const p = 60 + Math.min(5, L.streak - 1) * 10; L.score += p; addTaler(5); } else { L.wrong++; L.streak = 0; } }
    (ok ? sGood : sBad)(); b.style.outline = '4px solid ' + (ok ? 'var(--ok)' : 'var(--bad)');
    $('#fb').innerHTML = ok ? '<span style="color:var(--ok)">Richtig! ' + esc(S.why[k]) + '</span>' : '<span style="color:#ff8a8a">Leider nicht. Richtig ist: ' + esc(S.kat[k]) + '. ' + esc(S.why[k]) + '</span>'; if (hide) $('#fb').innerHTML += '<div class="small" style="margin-top:6px">Mit Satzzeichen: <b>' + esc(s) + '</b></div>';
    sayIf($('#fb').textContent); updHud();
    $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = () => { closeDlg(); done(); }; $('#go').focus();
  };
}
const typeBtns = () => Object.entries(D.wortarten).filter(([k]) => waOn(k)).map(([k, v]) => '<button data-t="' + k + '" style="background:' + v.farbe + ';box-shadow:0 4px 0 #0005">' + v.name + '</button>').join('');

function openClassify(word, typ, done) {
  dlg('<div class="mut">SPUR UNTERSUCHEN</div><h2>Welche Wortart ist das?</h2><div class="big">' + esc(word) + '</div><div class="types">' + typeBtns() + '</div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
  $('#dlg .types').onclick = e => {
    const b = e.target.closest('button[data-t]'); if (!b) return;
    $('#dlg .types').onclick = null; const ok = b.dataset.t === typ; L.found++; stat(typ, ok, typ + '>' + b.dataset.t, word);
    if (ok) { L.right++; L.streak++; const p = 60 + Math.min(5, L.streak - 1) * 10; L.score += p; addTaler(5); sGood(); $('#fb').innerHTML = '<span style="color:var(--ok)">Richtig! +' + p + '. ' + esc(WHY[typ](word)) + '</span>'; sayIf($('#fb').textContent); }
    else { L.wrong++; L.streak = 0; sBad(); $('#fb').innerHTML = '<span style="color:#ff8a8a">Leider nicht. «' + esc(word) + '» ist ' + esc(art(typ)) + '. ' + esc(WHY[typ](word)) + '</span>'; sayIf($('#fb').textContent); }
    b.style.outline = '4px solid ' + (ok ? 'var(--ok)' : 'var(--bad)');
    $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = () => { closeDlg(); done(); }; $('#go').focus();
  };
}

function openMorph(m, done, title = 'BOTSCHAFT ENTSCHLÜSSELN') {
  const word = m.map(p => p[0]).join(''), letters = [...word];
  const sol = []; let acc = 0; m.slice(0, -1).forEach(p => { acc += [...p[0]].length; sol.push(acc); });
  const cuts = new Set(); let labels = [];
  const names = D.morphemNamen, order = ['VS', 'ST', 'NS', 'EN'];
  dlg('<div class="mut">' + title + '</div><h2>Zerlege das Wort in seine Bausteine</h2><p class="small mut">1. Tippe zwischen die Buchstaben, um zu schneiden. 2. Tippe auf jedes Teil und wähle: Vorsilbe, Wortstamm, Nachsilbe oder Endung.</p><div class="morph" id="mw"></div><div class="parts" id="mp"></div><div class="fb" id="fb"></div><div class="row" id="nx"><button id="chk" disabled>Prüfen</button></div>');
  const mw = $('#mw'), mp = $('#mp');
  const parts = () => { const res = []; let s = 0; [...cuts].sort((a, b) => a - b).concat(letters.length).forEach(c => { res.push(letters.slice(s, c).join('')); s = c; }); return res; };
  function draw() {
    mw.innerHTML = letters.map((l, i) => (i > 0 ? '<span class="g' + (cuts.has(i) ? ' cut' : '') + '" data-i="' + i + '"></span>' : '') + '<span class="l">' + esc(l) + '</span>').join('');
    const ps = parts(); if (labels.length !== ps.length) labels = ps.map(() => null);
    mp.innerHTML = ps.map((p, i) => '<div class="part"><b>' + esc(p) + '</b><button data-p="' + i + '" class="' + (labels[i] || '') + '">' + (labels[i] ? names[labels[i]] : 'Was ist das?') + '</button></div>').join('');
    $('#chk').disabled = ps.length < 2 || labels.some(x => !x);
  }
  mw.onclick = e => { const g = e.target.closest('.g'); if (!g) return; const i = +g.dataset.i; cuts.has(i) ? cuts.delete(i) : cuts.add(i); labels = []; tone(500, .05); draw(); };
  mp.onclick = e => { const b = e.target.closest('button[data-p]'); if (!b) return; const i = +b.dataset.p; labels[i] = order[(order.indexOf(labels[i]) + 1) % 4]; tone(700, .04); draw(); };
  draw();
  $('#chk').onclick = () => {
    mw.onclick = mp.onclick = null;
    const myCuts = [...cuts].sort((a, b) => a - b), cutsOk = myCuts.join() === sol.join();
    let lab = 0; if (cutsOk) m.forEach((p, i) => { if (labels[i] === p[1]) lab++; });
    const pts = (cutsOk ? 60 : 0) + Math.round(60 * lab / m.length), full = cutsOk && lab === m.length;
    L.found++; L.score += pts; L.inter += pts; L.interMax += 120;
    if (full) { L.right++; L.streak++; sGood(); } else { L.wrong++; L.streak = 0; sBad(); }
    [...mp.children].forEach((el, i) => el.classList.add(cutsOk && labels[i] === m[i][1] ? 'ok' : 'bad'));
    $('#fb').innerHTML = (full ? '<span style="color:var(--ok)">Perfekt entschlüsselt! +' + pts + '</span>' : '<span style="color:#ffb0b0">+' + pts + ' · Lösung: </span>') + (full ? '' : m.map(p => '<b>' + esc(p[0]) + '</b> <span class="mut small">(' + names[p[1]] + ')</span>').join(' | '));
    $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = () => { closeDlg(); done(); }; $('#go').focus();
  };
}

function parseSent(s) { return s.split(' ').map(tok => { const k = tok.lastIndexOf('/'); return { w: tok.slice(0, k), t: tok.slice(k + 1) }; }); }
function openWitness() {
  const f = L.f;
  if (D.satz[f.typ]) {
    const its = L.items.slice(LV().need + 3).concat(L.items).slice(0, LV().verh); let k = 0;
    const next = () => { if (k >= its.length) return finish(); k++; openSatz(its[k - 1], f.typ, true, () => { next(); }, 'VERHÖR ' + k + '/' + its.length + ' · ' + f.zeuge.toUpperCase()); };
    dlg('<div class="mut">VERHÖR</div><h2>' + esc(f.zeuge) + ' erzählt …</h2><div class="quote">«Gut, dass du kommst! Ich habe noch ein paar Sätze für dich. Bestimme sie genau.»</div><div class="row"><button id="go">Verhör beginnen</button></div>');
    $('#go').onclick = () => { closeDlg(); next(); }; return;
  }
  if (f.typ === 'M') { // Boss: zwei schwere Wörter
    let k = 0; const next = () => { if (k >= L.bossWords.length) return finish(); openMorph(L.bossWords[k++], next, 'DER SILBENDIEB: «Das schaffst du nie!»'); };
    dlg('<div class="mut">BOSS</div><h2>Der Silbendieb ist gestellt!</h2><div class="quote">«Ha! Zwei Botschaften habe ich noch versteckt. Wenn du sie zerlegen kannst, gebe ich alle Silben zurück.»</div><div class="row"><button id="go">Los!</button></div>');
    $('#go').onclick = next; return;
  }
  const ss = shuffle(D.saetze).filter(s => f.typ === 'X' ? parseSent(s).filter(w => waOn(w.t)).length >= 3 : s.includes('/' + f.typ)).slice(0, LV().verh);
  let k = 0;
  const next = () => {
    if (k >= ss.length) return finish();
    const words = parseSent(ss[k++]);
    if (f.typ === 'X') return mixSentence(words, next);
    const sel = new Set();
    dlg('<div class="mut">VERHÖR ' + k + '/3 · ' + esc(f.zeuge.toUpperCase()) + '</div><h2>Tippe alle ' + D.wortarten[f.typ].mehrzahl + ' an</h2><div class="quote" id="q">«' + words.map((w, i) => '<span class="w" data-i="' + i + '">' + esc(w.w) + '</span>').join(' ') + '»</div><div class="fb" id="fb"></div><div class="row" id="nx"><button id="chk">Prüfen</button></div>');
    $('#q').onclick = e => { const s = e.target.closest('.w'); if (!s) return; const i = +s.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); s.classList.toggle('sel'); tone(600, .04); };
    $('#chk').onclick = () => {
      $('#q').onclick = null; let tp = 0, fp = 0, n = 0;
      words.forEach((w, i) => { const el = $('#q [data-i="' + i + '"]'); el.classList.remove('sel'); const want = w.t === f.typ; if (want) n++; if (want && sel.has(i)) { tp++; el.classList.add('ok'); stat(f.typ, true); } else if (!want && sel.has(i)) { fp++; el.classList.add('bad'); stat(w.t, false, w.t + '>' + f.typ, w.w); } else if (want) { el.classList.add('miss'); stat(f.typ, false, null, w.w); } });
      const pts = Math.round(100 * Math.max(0, tp - fp) / n); L.score += pts; L.inter += pts; L.interMax += 100;
      (tp === n && !fp ? sGood : sBad)();
      $('#fb').innerHTML = (tp === n && !fp ? '<span style="color:var(--ok)">Alles richtig! +100</span>' : '<span style="color:#ffd27a">+' + pts + ' · Grün = richtig, Rot = falsch, gestrichelt = übersehen</span>');
      $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = next; $('#go').focus();
    };
  };
  dlg('<div class="mut">VERHÖR</div><h2>' + esc(f.zeuge) + ' erzählt …</h2><div class="quote">«Gut, dass du kommst! Ich habe etwas beobachtet. Hör genau zu und finde in meinen Sätzen alle ' + (f.typ === 'X' ? 'Wortarten' : D.wortarten[f.typ].mehrzahl) + '.»</div><div class="row"><button id="go">Verhör beginnen</button></div>');
  $('#go').onclick = next;
}
function mixSentence(words, next) {
  const idx = shuffle(words.map((w, i) => i).filter(i => waOn(words[i].t))).slice(0, 3).sort((a, b) => a - b); let j = 0, got = 0;
  const step = () => {
    if (j >= idx.length) { const pts = Math.round(got / idx.length * 100); L.score += pts; L.inter += pts; L.interMax += 100; return next(); }
    const cur = idx[j];
    dlg('<div class="mut">VERHÖR · WORT ' + (j + 1) + '/3</div><h2>Welche Wortart ist das markierte Wort?</h2><div class="quote">«' + words.map((w, i) => '<span class="w' + (i === cur ? ' hi' : '') + '">' + esc(w.w) + '</span>').join(' ') + '»</div><div class="types">' + typeBtns() + '</div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
    $('#dlg .types').onclick = e => {
      const b = e.target.closest('button[data-t]'); if (!b) return; $('#dlg .types').onclick = null;
      const ok = b.dataset.t === words[cur].t; stat(words[cur].t, ok, words[cur].t + '>' + b.dataset.t, words[cur].w); if (ok) { got++; sGood(); } else sBad();
      b.style.outline = '4px solid ' + (ok ? 'var(--ok)' : 'var(--bad)');
      $('#fb').innerHTML = ok ? '<span style="color:var(--ok)">Richtig!</span>' : '<span style="color:#ff8a8a">«' + esc(words[cur].w.replace(/[.,!?]/g, '')) + '» ist ' + esc(art(words[cur].t)) + '.</span>'; sayIf($('#fb').textContent);
      j++; $('#nx').innerHTML = '<button id="go">Weiter</button>'; $('#go').onclick = step; $('#go').focus();
    };
  };
  step();
}

function finish() {
  const secs = (performance.now() - L.t0) / 1000, f = L.f;
  const timeBonus = Math.round(Math.max(0, 600 - secs) / 2);
  L.score += timeBonus;
  const findAcc = L.right / Math.max(1, L.right + L.wrong), interAcc = L.interMax ? L.inter / L.interMax : 1;
  const acc = f.typ === 'M' ? interAcc : (findAcc + interAcc) / 2;
  const stars = acc >= .9 ? 3 : acc >= .7 ? 2 : 1;
  const p = prof(); const old = p.best[L.i]; p.best[L.i] = Math.max(old, L.score); p.stars[L.i] = Math.max(p.stars[L.i], stars);
  p.st = p.st || {}; Object.entries(L.st || {}).forEach(([t, [r, w]]) => { const a = p.st[t] = p.st[t] || [0, 0]; a[0] += r; a[1] += w; });
  for (const k of ['vw', 'fw']) { p[k] = p[k] || {}; Object.entries(L[k] || {}).forEach(([x, n]) => { p[k][x] = (p[k][x] || 0) + n; }); p[k] = topN(p[k], 30); }
  p.lvlLast = lvNum(); save(); addTaler(stars * 10);
  $('#rCode').textContent = makeCode(p); $('#rQr').innerHTML = qrSvg(makeCode(p));
  const pE = prof(); pE.seenE = pE.seenE || []; const outro = f.ende && !pE.seenE[L.i] ? outroShot() : null; if (outro) { pE.seenE[L.i] = 1; save(); }
  removeGold(); removeThief();
  ST.paused = true; ST.mode = 'result'; $('#hud').classList.remove('on'); clearClues(); sWin();
  $('#rTitle').textContent = f.typ === 'X' ? 'Die grosse Akte ist geschlossen!' : f.boss ? 'Silbendieb überführt!' : 'Fall gelöst!';
  $('#rStars').innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
  $('#rTab').innerHTML = [['Spuren richtig', L.right + ' von ' + (L.right + L.wrong)], ['Verhör', Math.round(interAcc * 100) + ' %'], ['Zeitbonus', '+' + timeBonus], ...(L.crashes ? [['Zusammenstösse', L.crashes + ' (−' + L.crashes * 20 + ')']] : []), ...(L.police ? [['Polizeikontrollen', L.police + ' (−' + L.fines + ')']] : []), ...(L.thief ? [['Wortdieb erwischt', L.thief + '×']] : []), ['Detektiv-Taler', taler() + ' (+' + stars * 10 + ' für die Sterne)'], ['Punkte', '<b>' + L.score + '</b>']].map(r => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td></tr>').join('');
  $('#rBest').textContent = L.score > old ? 'Neuer Bestwert für diesen Fall!' : 'Dein Bestwert bleibt ' + old + ' Punkte.';
  const ln = lvNum(); $('#rLvTip').textContent = !store.wahl ? '' : acc >= .9 && ln < 3 ? 'Stark! Du kannst die Stufe ' + LVS[ln + 1].name + ' ausprobieren. Du wählst sie in deiner Akte.' : acc < .5 && ln > 1 ? 'Tipp: Auf der Stufe ' + LVS[ln - 1].name + ' übst du in Ruhe weiter. Du wählst sie in deiner Akte.' : '';
  $('#rNext').style.display = visCases().some(j => j > L.i) ? '' : 'none';
  if (outro) playComic([outro], f.titel, () => showScreen('sResult'), 'Weiter'); else showScreen('sResult');
}

/* ---------------- Bildschirme ---------------- */
function showScreen(id) { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); document.body.classList.toggle('artOn', ['sTitle', 'sCases', 'sBuero', 'sResult', 'sLoad', 'sRank'].includes(id)); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { const id = g.dataset.go; if (id === 'sCases') openCases(); else showScreen(id); } });
function openTitle() {
  removeGold(); removeThief(); camOv = null; setAmbience('abend', 'klar');
  ST.mode = 'title'; ST.paused = true; $('#hud').classList.remove('on');
  const ps = Object.entries(store.profiles);
  $('#profList').innerHTML = ps.length ? '<div class="mut small">Weiterspielen als:</div><div class="prof">' + ps.map(([id, p]) => '<button data-p="' + id + '">' + esc(p.name) + ' <span class="mut">(' + esc(p.klasse) + ')</span></button>').join('') + '</div><div class="mut small">oder neu:</div>' : '';
  $('#saveWarn').style.display = canSave ? 'none' : '';
  showScreen('sTitle');
}
$('#profList').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { store.current = b.dataset.p; save(); openCases(); } };
$('#bStart').onclick = () => {
  const n = $('#iName').value.trim(), k = $('#iKlasse').value.trim();
  if (!n) { $('#iName').focus(); $('#iName').placeholder = 'Bitte zuerst einen Namen eingeben'; return; }
  newProfile(n, k); tone(660, .1); openCases();
};
$('#bLoad').onclick = () => { $('#loadFb').textContent = ''; showScreen('sLoad'); };
function classCode() {
  const pt = ['WA', store.wa || WA_ALL, store.lvl || 2]; if (store.off) pt.push('O' + store.off); if (store.zeit) pt.push('M' + store.zeit); if (store.fokus) pt.push('F'); if (store.wahl) pt.push('S');
  return pt.join('-') + (store.eigen ? '-E' + packEigen(store.eigen) : '');
}
function applyClassCode(t) {
  t = t.trim().replace(/\s+/g, ''); if (!/^WA-[A-Za-z]+/i.test(t)) return false;
  const ei = t.search(/-E[A-Za-z0-9_]/), pre = ei > 0 ? t.slice(0, ei) : t, eg = ei > 0 ? unpackEigen(t.slice(ei + 2)) : null;
  const pt = pre.split('-'), wa = cleanWA(pt[1]); if (!wa) return false;
  const o = { wa: wa === WA_ALL || wa === WA_OLD || wa === WA_PREV ? '' : wa, lvl: store.lvl || 2, off: '', zeit: 0, fokus: 0, wahl: 0 };
  for (const x of pt.slice(2)) { if (/^[123]$/.test(x)) o.lvl = +x; else if (/^O[A-Za-z]*$/i.test(x)) o.off = cleanEx(x.slice(1)); else if (/^M\d+$/i.test(x)) o.zeit = Math.min(240, +x.slice(1)); else if (/^F$/i.test(x)) o.fokus = 1; else if (/^S$/i.test(x)) o.wahl = 1; else return false; }
  Object.assign(store, o); store.eigen = eg; store.lesson = 0; save(); applyEigen(); applyExtras(); return true;
}
$('#bLoadGo').onclick = () => {
  if (applyClassCode($('#iCode').value)) { $('#iCode').value = ''; toast('Klassen-Einstellungen übernommen!'); return prof() ? openCases() : openTitle(); }
  const r = readCodes($('#iCode').value);
  if (!r.length) { $('#loadFb').textContent = 'Dieser Code ist ungültig. Bitte genau kopieren.'; return; }
  const c = r[0]; const id = newProfile(c.name, c.klasse); const p = store.profiles[id];
  c.best.forEach((v, i) => p.best[i] = v); c.stars.forEach((v, i) => p.stars[i] = v); p.taler = c.taler; p.st = c.st; p.vw = c.vw; p.fw = c.fw; if (c.lvl) p.lvl = p.lvlLast = c.lvl; save(); openCases();
};
function openCases() {
  const p = prof(); if (!p) return openTitle();
  removeGold(); removeThief(); camOv = null; if (AMBI.tod !== 'abend' || AMBI.wet !== 'klar') setAmbience('abend', 'klar'); if (applyLook.who !== store.current) { applyLook.who = store.current; applyLook(lookOf(p)); }
  ST.mode = 'cases'; ST.paused = true; $('#hud').classList.remove('on');
  $('#cWho').textContent = 'Akte von ' + p.name; $('#cTot').textContent = total(p) + ' Punkte · ' + starsOf(p) + ' von ' + NL * 3 + ' Sternen';
  const vis = visCases();
  $('#caseGrid').innerHTML = vis.map((i, n) => { const f = D.faelle[i];
    const open = f.frei || n === 0 || p.stars[vis[n - 1]] > 0, wa = D.wortarten[f.typ];
    const tag = f.typ === 'M' ? ['Morpheme', '#b26bff'] : f.typ === 'X' ? ['Alles gemischt', '#ff8a3d'] : D.satz[f.typ] ? [D.satz[f.typ].name, D.satz[f.typ].farbe] : [wa.mehrzahl, wa.farbe];
    return '<button class="case' + (open ? '' : ' lock') + (f.boss ? ' boss' : '') + '" data-c="' + i + '"><span class="n">' + (f.frei ? 'ZUSATZAKTE' : 'FALL ' + (n + 1)) + (f.boss ? ' · BOSS' : '') + '</span><h3>' + esc(f.titel) + '</h3><span class="tag" style="background:' + tag[1] + '">' + tag[0] + '</span><span class="st">' + (open ? '★'.repeat(p.stars[i]) + '<i>' + '★'.repeat(3 - p.stars[i]) + '</i>' : '🔒') + '</span>' + (p.best[i] ? '<span class="n">Bestwert ' + p.best[i] + '</span>' : '') + '</button>';
  }).join('');
  lvPickDraw();
  showScreen('sCases');
}
// Stufe: Kinder wählen selbst, falls die Lehrperson es erlaubt
function lvPickDraw() {
  const n = lvNum();
  $('#cLv').innerHTML = store.wahl ? '<span class="small">Deine Stufe:</span>' + [1, 2, 3].map(k => '<button class="sec lv' + (k === n ? ' on' : '') + '" data-plv="' + k + '">' + ['', 'Leicht', 'Mittel', 'Schwer'][k] + '</button>').join('') + '<span class="small mut">' + ['', 'Weniger Spuren, weniger Antworten zur Auswahl, Tipps bei Fehlern.', 'Die normale Detektivarbeit.', 'Mehr Spuren, knifflige Wörter und Sätze, grösserer Abzug.'][n] + '</span>' : '<span class="small mut">Stufe: ' + LVS[n].name + ' (von deiner Lehrperson eingestellt)</span>';
}
$('#cLv').onclick = e => { const b = e.target.closest('[data-plv]'); const p = prof(); if (!b || !p) return; p.lvl = +b.dataset.plv; save(); tone(660, .06); lvPickDraw(); };
$('#caseGrid').onclick = e => { const b = e.target.closest('[data-c]'); if (b) openBrief(+b.dataset.c); };
$('#bSwitch').onclick = openTitle;
function briefSteps(f) { const nd = needOf(f); return 'Stufe ' + LV().name + '. ' + (f.typ === 'M' ? 'Ablauf: Finde ' + nd + ' verschlüsselte Botschaften in der Stadt und zerlege sie. Dann stellst du den Silbendieb.' : f.typ === 'X' ? 'Ablauf: Untersuche ' + nd + ' Spuren und bestimme jeweils die Wortart. Danach folgt das Schlussverhör.' : D.satz[f.typ] ? 'Ablauf: Untersuche ' + nd + ' Spuren und bestimme jeweils: ' + Object.values(katOf(f.typ)).join(', ') + '. Danach verhörst du ' + f.zeuge + '.' : 'Ablauf: Lauf oder fahr durch die Stadt und sammle ' + nd + ' ' + D.wortarten[f.typ].mehrzahl + '. Falsche Wörter geben Abzug. Danach verhörst du ' + f.zeuge + '.'); }
function openBrief(i) {
  const f = D.faelle[i]; L = { i };
  $('#bNum').textContent = (f.frei ? 'ZUSATZAKTE' : 'FALL ' + (visCases().indexOf(i) + 1)) + (f.boss ? ' · BOSSLEVEL' : '');
  $('#bTitle').textContent = f.titel; $('#bStory').textContent = f.story; $('#bRule').textContent = f.regel; $('#bProbe').textContent = f.probe;
  $('#bSteps').textContent = briefSteps(f);
  $('#bGo').onclick = () => startCase(i);
  $('#bComic').style.display = f.comic ? '' : 'none'; $('#bComic').onclick = () => { forceComic = true; startCase(i); };
  if (lessonLeft() <= 0) return timeUp();
  if (store.tts) setTimeout(() => readOut($('#sBrief .card')), 300);
  showScreen('sBrief');
}
$('#rAgain').onclick = () => openBrief(L.i);
$('#rNext').onclick = () => { const j = visCases().find(j => j > L.i); if (j != null) openBrief(j); };
$('#pause').onclick = () => { if (ST.mode === 'play') { ST.paused = true; showScreen('sPause'); } };
$('#bResume').onclick = () => { showScreen(null); ST.paused = false; last = performance.now(); };
$('#bAbort').onclick = () => { clearClues(); openCases(); };
// Rangliste
function rankRows(list, teach) {
  list.sort((a, b) => total(b) - total(a) || starsOf(b) - starsOf(a));
  if (!list.length) return '<p class="mut">Noch keine Einträge.</p>';
  return '<table><tr><th>Rang</th><th>Name</th><th>Klasse</th><th class="r">Sterne</th><th class="r">Punkte</th>' + (teach ? '<th>Stufe</th><th>Übungsbedarf</th>' : '') + '</tr>' + list.map((p, i) => '<tr><td>' + (i + 1) + '.</td><td>' + esc(p.name) + '</td><td>' + esc(p.klasse) + '</td><td class="r">' + starsOf(p) + '</td><td class="r"><b>' + total(p) + '</b></td>' + (teach ? '<td class="small">' + (p.lvl ? LVS[p.lvl].name : '–') + '</td><td class="small">' + (esc(needs(p).join(', ')) || '–') + '</td>' : '') + '</tr>').join('') + '</table>';
}
$('#bRank').onclick = () => { $('#rankDev').innerHTML = rankRows(Object.values(store.profiles)); $('#myCode').textContent = makeCode(prof()); $('#myQr').innerHTML = qrSvg(makeCode(prof())); $('#copyFb').textContent = ''; tab(0); showScreen('sRank'); };
function tab(n) { $('#tDev').classList.toggle('off', n !== 0); $('#tCls').classList.toggle('off', n !== 1); $('#rankDev').style.display = n ? 'none' : ''; $('#rankCls').style.display = n ? '' : 'none'; }
$('#tDev').onclick = () => tab(0); $('#tCls').onclick = () => tab(1);
async function copyText(t, fb) { try { await navigator.clipboard.writeText(t); fb.textContent = 'Kopiert!'; } catch (e) { fb.textContent = 'Bitte den Text markieren und kopieren.'; } }
$('#bCopy').onclick = () => copyText($('#myCode').textContent, $('#copyFb'));
// Lehrperson
const needs = p => Object.entries(p.st || {}).filter(([t, [r, w]]) => r + w >= 3 && w / (r + w) >= .3).sort((a, b) => b[1][1] / (b[1][0] + b[1][1]) - a[1][1] / (a[1][0] + a[1][1])).map(([t, [r, w]]) => typName(t) + ' ' + Math.round(w / (r + w) * 100) + ' % falsch');
// Name einer Wortart oder Zusatzakte und einer Antwort darin
const typName = t => D.wortarten[t] ? D.wortarten[t].mehrzahl : D.satz[t] ? D.satz[t].name : t;
const typFarbe = t => D.wortarten[t] ? D.wortarten[t].farbe : D.satz[t] ? D.satz[t].farbe : '#ccc';
const vwText = (k, n) => { const m = k.match(/^([A-Z])(?:\.([A-Z]))?>([A-Z])$/); if (!m) return ''; const [, t, r, c] = m;
  return r ? (D.satz[t] ? D.satz[t].name + ': ' + D.satz[t].kat[r] + ' statt ' + D.satz[t].kat[c] + ' gewählt' : '') : (D.wortarten[t] && D.wortarten[c] ? D.wortarten[t].mehrzahl + ' für ' + D.wortarten[c].mehrzahl + ' gehalten' : ''); };
const vwFix = k => { const m = k.match(/^([A-Z])(?:\.([A-Z]))?>([A-Z])$/); if (!m) return ''; const [, t, r, c] = m; return r ? D.satz[t] && D.satz[t].kat[r] + ' wurde als ' + D.satz[t].kat[c] + ' bestimmt' : D.wortarten[t] && D.wortarten[c] && D.wortarten[t].mehrzahl + ' wurden als ' + D.wortarten[c].mehrzahl + ' bestimmt'; };
function teacherDraw() {
  const l = Object.values(store.teacher);
  $('#tTable').innerHTML = rankRows(l, true);
  const sum = {}, kids = {}, vw = {}, fw = {};
  l.forEach(p => {
    Object.entries(p.st || {}).forEach(([t, [r, w]]) => { const a = sum[t] = sum[t] || [0, 0]; a[0] += r; a[1] += w; if (r + w >= 3 && w / (r + w) >= .3) (kids[t] = kids[t] || []).push(p.name); });
    Object.entries(p.vw || {}).forEach(([k, n]) => { vw[k] = (vw[k] || 0) + n; });
    Object.entries(p.fw || {}).forEach(([k, n]) => { const o = fw[k] = fw[k] || [0, 0]; o[0] += n; o[1]++; });
  });
  const rows = Object.keys(sum).map(t => { const [r, w] = sum[t]; return { t, r, w, q: Math.round(w / Math.max(1, r + w) * 100) }; }).filter(x => x.r + x.w > 0).sort((a, b) => b.q - a.q || b.w - a.w);
  if (!rows.length) { $('#tStat').innerHTML = l.length ? '<p class="mut small">Noch keine Antworten in den Codes. Sobald die Kinder Fälle spielen, erscheint hier die Auswertung.</p>' : ''; return waDraw(); }
  const top = rows.find(x => x.r + x.w >= 5) || rows[0];
  let h = '<h3 style="margin:14px 0 6px">Auswertung der Klasse</h3>';
  h += '<div class="tTop" style="border-color:' + typFarbe(top.t) + '"><b>Am häufigsten falsch: ' + esc(typName(top.t)) + ' (' + top.q + ' % falsch)</b><br><span class="small">' + (kids[top.t] ? kids[top.t].length + (kids[top.t].length === 1 ? ' Kind braucht' : ' Kinder brauchen') + ' hier Übung: ' + esc(kids[top.t].join(', ')) + '.' : 'Kein Kind liegt über 30 % Fehlern.') + '</span>' +
    '<div class="row" style="margin-top:8px"><button class="cy" data-uebe="' + top.t + '">Übungs-Code nur für ' + esc(typName(top.t)) + '</button></div></div>';
  h += '<h3 style="margin:14px 0 6px">Fehlerquote pro Wortart und Zusatzakte</h3>' + rows.map(x => '<div class="stb"><span>' + esc(typName(x.t)) + '</span><i style="width:' + x.q + '%;background:' + typFarbe(x.t) + '"></i><b>' + x.q + ' %</b><small>' + (x.r + x.w) + ' Antworten' + (kids[x.t] ? ' · ' + kids[x.t].length + (kids[x.t].length === 1 ? ' Kind' : ' Kinder') + ' mit Übungsbedarf' : '') + '</small><button class="sec mini" data-uebe="' + x.t + '" title="Klassen-Code nur für diese Akte">üben</button></div>').join('');
  const vl = Object.entries(vw).filter(([k]) => vwText(k)).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (vl.length) h += '<h3 style="margin:14px 0 6px">Häufigste Verwechslungen</h3><ul class="tList">' + vl.map(([k, n]) => '<li>' + esc(vwFix(k)) + ' <b>' + n + '×</b></li>').join('') + '</ul>';
  const wl = Object.entries(fw).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).slice(0, 12);
  if (wl.length) h += '<h3 style="margin:14px 0 6px">Wörter, die Mühe machen</h3><p class="small mut">In Klammern die richtige Wortart, dahinter wie oft falsch und bei wie vielen Kindern.</p><div class="tWords">' + wl.map(([k, [n, c]]) => { const i = k.lastIndexOf('/'), t = k.slice(i + 1); return '<span style="border-color:' + typFarbe(t) + '">' + esc(k.slice(0, i)) + ' <small>(' + esc(D.wortarten[t] ? D.wortarten[t].name : typName(t)) + ') ' + n + '× · ' + c + (c === 1 ? ' Kind' : ' Kinder') + '</small></span>'; }).join('') + '</div>' +
    '<div class="row" style="margin-top:8px"><button class="cy" id="tWordsUse">Diese Wörter als eigene Wörter übernehmen</button></div>';
  $('#tStat').innerHTML = h;
  $('#tStat').onclick = e => {
    const b = e.target.closest('[data-uebe]');
    if (b) { const t = b.dataset.uebe; store.wa = t; save(); waDraw(); $('#tFb').textContent = 'Klassen-Code für «' + typName(t) + '» erstellt. Er steht unten bei «Klassen-Code».'; $('#waCode').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (e.target.id === 'tWordsUse') {
      const e0 = store.eigen || { w: {}, s: [], nur: false }, w = JSON.parse(JSON.stringify(e0.w || {})); let n = 0;
      wl.forEach(([k]) => { const i = k.lastIndexOf('/'), t = k.slice(i + 1), x = k.slice(0, i); if (D.wortarten[t]) { w[t] = w[t] || []; if (!w[t].includes(x)) { w[t].push(x); n++; } } });
      store.eigen = cleanEigen({ w, s: e0.s || [], nur: !!e0.nur }); save(); applyEigen(); eigenDraw(); waDraw();
      $('#tFb').textContent = n ? n + ' Wörter zu den eigenen Wörtern hinzugefügt. Sie kommen jetzt häufiger im Spiel vor und stecken im Klassen-Code.' : 'Diese Wörter sind schon bei den eigenen Wörtern.';
    }
  };
  waDraw();
}
function waDraw() {
  const items = Object.entries(D.wortarten).map(([k, v]) => [k, v.mehrzahl, v.farbe]).concat([['M', 'Morpheme (Boss)', '#b26bff'], ['X', 'Finale (gemischt)', '#ff8a3d']], Object.entries(D.satz).map(([k, v]) => [k, v.name + ' (Zusatzakte)', v.farbe]));
  $('#waBox').innerHTML = items.map(([k, n, c]) => '<label class="wa" style="border-color:' + c + '"><input type="checkbox" data-wa="' + k + '"' + (waOn(k) ? ' checked' : '') + '> ' + esc(n) + '</label>').join('');
  const cur = store.wa || WA_ALL, lv = store.lvl || 2, off = store.off || '', link = location.href.split(/[?#]/)[0] + '?wortarten=' + cur + '&stufe=' + lv + (off ? '&aus=' + off : '') + (store.zeit ? '&zeit=' + store.zeit : '') + (store.fokus ? '&fokus=1' : '') + (store.wahl ? '&wahl=1' : '') + (store.eigen ? '&eigen=' + packEigen(store.eigen) : '');
  $('#exBox').innerHTML = [['F', 'Fliegen (Flugzeug, Helikopter, Fallschirm)'], ['B', 'Boote und Wörter auf dem Wasser'], ['P', 'Polizei-Verfolgungen'], ['A', 'Fahrzeuge ausleihen']].map(([k, n]) => '<label class="wa" style="border-color:#23d5ff"><input type="checkbox" data-ex="' + k + '"' + (exOn(k) ? ' checked' : '') + '> ' + n + '</label>').join('');
  document.querySelectorAll('#lvBox button').forEach(b => b.classList.toggle('on', +b.dataset.lv === lv));
  const framed = window.self !== window.top; // im Artifact stimmt die eigene Adresse nicht mit dem Link überein
  $('#waLinkRow').style.display = framed ? 'none' : ''; $('#waCopy').textContent = framed ? 'Code kopieren' : 'Link kopieren';
  $('#waLink').textContent = link; const cc = classCode(); $('#waCode').textContent = cc; $('#waCode').style.fontSize = cc.length > 40 ? '13px' : '20px'; $('#waQr').innerHTML = qrSvg(cc);
  $('#zeitSel').value = String(store.zeit || 0); $('#fokusChk').checked = !!store.fokus; $('#wahlChk').checked = !!store.wahl; $('#exBox').style.opacity = store.fokus ? .45 : 1;
  $('#waInfo').textContent = visCases().length + ' von ' + NL + ' Fällen sind eingeschaltet.' + (waOn('X') && selTypes().length < 2 ? ' Das Finale braucht mindestens zwei Wortarten.' : '');
}
$('#waBox').onchange = () => {
  let v = [...document.querySelectorAll('#waBox input:checked')].map(b => b.dataset.wa).join('');
  if (!v.replace(/[MX]/g, '')) { $('#waInfo').textContent = 'Bitte mindestens eine Wortart oder die Morpheme wählen.'; return waDraw(); }
  store.wa = v === WA_ALL ? '' : v; save(); waDraw();
};
$('#exBox').onchange = () => { store.off = EX_ALL.split('').filter(k => !document.querySelector('#exBox input[data-ex="' + k + '"]').checked).join(''); save(); applyExtras(); waDraw(); };
$('#zeitSel').onchange = () => { store.zeit = +$('#zeitSel').value; store.lesson = 0; save(); waDraw(); };
$('#wahlChk').onchange = () => { store.wahl = $('#wahlChk').checked ? 1 : 0; save(); waDraw(); };
$('#fokusChk').onchange = () => { store.fokus = $('#fokusChk').checked ? 1 : 0; save(); applyExtras(); waDraw(); };
function eigenDraw() {
  const e = store.eigen || { w: {}, s: [], nur: false };
  $('#eigBox').innerHTML = 'NVAPT'.split('').map(t => '<label class="eig"><b style="color:' + D.wortarten[t].farbe + '">' + D.wortarten[t].mehrzahl + '</b><textarea rows="2" data-e="' + t + '" placeholder="Wörter mit Komma trennen">' + esc((e.w[t] || []).join(', ')) + '</textarea></label>').join('');
  $('#eigS').value = (e.s || []).join('\n'); $('#eigNur').checked = !!e.nur;
  const n = Object.values(e.w).reduce((a, l) => a + l.length, 0);
  $('#eigInfo').textContent = store.eigen ? n + (n === 1 ? ' eigenes Wort' : ' eigene Wörter') + ' und ' + e.s.length + (e.s.length === 1 ? ' eigener Satz' : ' eigene Sätze') + ' aktiv.' : 'Zurzeit spielt die Klasse mit den Wörtern aus dem Spiel.';
}
$('#eigSave').onclick = () => {
  const w = {}; document.querySelectorAll('#eigBox textarea').forEach(a => { w[a.dataset.e] = a.value.split(/[,;\n]+/); });
  const raw = $('#eigS').value.split('\n').map(x => x.trim()).filter(Boolean), ss = raw.filter(x => /^(\S+\/[NVAPT]\s*)+$/.test(x));
  store.eigen = cleanEigen({ w, s: ss, nur: $('#eigNur').checked }); save(); applyEigen(); eigenDraw(); waDraw();
  if (raw.length > ss.length) $('#eigInfo').textContent += ' ' + (raw.length - ss.length) + (raw.length - ss.length === 1 ? ' Satz hat' : ' Sätze haben') + ' nicht das richtige Format und wurde' + (raw.length - ss.length === 1 ? '' : 'n') + ' weggelassen.';
};
$('#eigClear').onclick = () => { store.eigen = null; save(); applyEigen(); eigenDraw(); waDraw(); };
$('#lvBox').onclick = e => { const b = e.target.closest('[data-lv]'); if (!b) return; store.lvl = +b.dataset.lv; save(); waDraw(); };
$('#waCopy').onclick = () => copyText(window.self !== window.top ? $('#waCode').textContent : $('#waLink').textContent, $('#waFb'));
$('#bTeacher').onclick = () => LehrerCode.pruefen(() => { teacherDraw(); eigenDraw(); $('#tFb').textContent = ''; showScreen('sTeacher'); });
if (window.BildImport) BildImport.binden({
  knopf: $('#tBild'), bereich: $('#sTeacher .card'),
  melden: t => { $('#tFb').textContent = t; },
  einlesen: texte => { const namen = [], falsch = texte.filter(t => !readCodes(t).length).length; texte.forEach(t => readCodes(t).forEach(c => { store.teacher[(c.name + '|' + c.klasse).toLowerCase()] = c; namen.push(c.name); })); save(); teacherDraw(); return { namen, falsch }; }
});
$('#tAdd').onclick = () => {
  const r = readCodes($('#tCodes').value); r.forEach(c => { store.teacher[(c.name + '|' + c.klasse).toLowerCase()] = c; }); save();
  $('#tFb').textContent = r.length ? r.length + ' Codes eingelesen.' : 'Keine gültigen Codes gefunden.'; $('#tCodes').value = ''; teacherDraw();
};
$('#tClear').onclick = () => { if ($('#tClear').dataset.sure) { store.teacher = {}; save(); teacherDraw(); $('#tClear').textContent = 'Liste leeren'; delete $('#tClear').dataset.sure; } else { $('#tClear').dataset.sure = 1; $('#tClear').textContent = 'Wirklich leeren?'; } };
$('#tCopy').onclick = () => { const l = Object.values(store.teacher).sort((a, b) => total(b) - total(a)); copyText(l.map((p, i) => (i + 1) + '. ' + p.name + ' (' + p.klasse + '): ' + total(p) + ' Punkte, ' + starsOf(p) + ' Sterne' + (needs(p).length ? ', Übungsbedarf: ' + needs(p).join(', ') : '')).join('\n'), $('#tFb')); };

/* Alle festen Vorlesetexte, aus denen die Sprachaufnahmen erzeugt werden */
function voxCorpus() {
  const T0 = [], add = t => T0.push(t), W = new Set();
  Object.values(D0.woerter).flat().forEach(w => W.add(w)); D0.saetze.forEach(z => parseSent(z).forEach(x => W.add(x.w.replace(/[.,!?]/g, ''))));
  D.morpheme.forEach(m => W.add(m.map(x => x[0]).join('')));
  W.forEach(w => add(w + '.'));
  for (const t in D.wortarten) { add('Ist dieses Wort ' + art(t) + '?'); add(PROBE[t]); add(WHY[t]('x')); add('Leider nicht. «x» ist ' + art(t) + '.'); add('«x» ist ' + art(t) + '.'); add('Tippe alle ' + D.wortarten[t].mehrzahl + ' an'); }
  D0.saetze.forEach(z => add('«' + parseSent(z).map(x => x.w).join(' ') + '»'));
  for (const t in D.satz) { const S = D.satz[t]; add(S.frage); Object.values(S.kat).forEach(add); Object.values(S.why).forEach(w => { add('Richtig! ' + w); add(w); }); Object.values(S.kat).forEach(k => add('Leider nicht. Richtig ist: ' + k + '.')); S.items.forEach(i => add(i[0].replace(/[\[\]]/g, ''))); }
  D.faelle.forEach(f => { (f.comic || []).forEach(add); if (f.ende) add(f.ende); });
  D.faelle.forEach((f, i) => { add(f.titel + '.'); add(f.story); add(f.regel); add(f.probe); add(f.zeuge + ' erzählt …'); });
  TUT.flat().forEach(pg => { add(pg[0] + '.'); add(pg[1]); });
  Object.values(RULES).forEach(r => { add(r[0] + '.'); add(r[1]); });
  for (let m = 10; m <= 1000; m += m < 90 ? 10 : m < 100 ? 10 : 50) add('Das nächste Wort ist etwa ' + m + ' Meter entfernt,');
  ['geradeaus vor dir', 'hinter dir', 'schräg links vor dir', 'links von dir', 'schräg rechts vor dir', 'rechts von dir'].forEach(x => add(x + ','));
  DIRS.forEach(d => add('Richtung ' + d + '.'));
  LANDMARKS.concat([['Bahnhof'], ['Leuchtturm'], ['Pier']]).forEach(([t]) => add((['Schule', 'Kirche', 'Polizei', 'Markthalle'].includes(t) ? 'bei der' : 'beim') + ' ' + t + '.'));
  traffic.concat(vehicles).forEach(v => { if (!BORROW[v.type]) return; const art2 = v.type === 'scooter' ? 'Ihren' : 'Ihr'; add('Darf ich ' + art2 + ' ' + v.cfg.name + ' kurz ausleihen?'); add('Als Dankeschön bekommen Sie ' + BORROW[v.type] + ' Detektiv-Taler.'); add('Tut mir leid, dafür brauchst du ' + BORROW[v.type] + ' Detektiv-Taler.'); });
  const lv0 = store.lvl; [1, 2, 3].forEach(l => { store.lvl = l; D.faelle.forEach(f => add(briefSteps(f))); }); store.lvl = lv0;
  const out = new Set(); T0.forEach(t => vsegs(t).forEach(x => out.add(x.t))); return [...out];
}
/* ---------------- QR-Codes ---------------- */
function qrSvg(t) {
  if (typeof qrcode !== 'function' || !t) return '';
  try { const q = qrcode(0, t.length > 300 ? 'L' : 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { return ''; }
}
let scan = null;
function loadJsQR() { return window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'jsqr.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); }
function decodeCanvas(cv) { const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height); const r = window.jsQR(d.data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' }); return r && r.data; }
function openScan(title, onText, back) {
  scan = { onText, back, last: '', stream: null, timer: 0 };
  $('#scTitle').textContent = title; $('#scFb').textContent = ''; $('#scInfo').textContent = 'Halte den QR-Code vor die Kamera oder nimm ein Foto davon auf.';
  showScreen('sScan');
  loadJsQR().then(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw 0;
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!scan) { st.getTracks().forEach(t => t.stop()); return; }
    scan.stream = st; const v = $('#scVid'); v.srcObject = st; v.style.display = ''; await v.play();
    const cv = document.createElement('canvas');
    scan.timer = setInterval(() => { if (!v.videoWidth) return; const k = Math.min(1, 720 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height); const t = decodeCanvas(cv); if (t) scanGot(t); }, 300);
  }).catch(() => { $('#scVid').style.display = 'none'; $('#scInfo').textContent = 'Die Live-Kamera ist hier nicht verfügbar. Tippe auf «Foto aufnehmen» und fotografiere den QR-Code.'; });
}
function scanGot(t) { if (!scan || t === scan.last) return; scan.last = t; tone(880, .08); tone(1320, .1, 'sine', .06, .08); const m = scan.onText(t); if (m) $('#scFb').textContent = m; }
function closeScan() { if (!scan) return; clearInterval(scan.timer); if (scan.stream) scan.stream.getTracks().forEach(t => t.stop()); $('#scVid').srcObject = null; $('#scVid').style.display = 'none'; const b = scan.back; scan = null; return b; }
$('#scPhoto').onclick = () => $('#scFile').click();
$('#scFile').onchange = async () => {
  const f = $('#scFile').files[0]; $('#scFile').value = ''; if (!f) return; $('#scFb').textContent = 'Ich suche den QR-Code …';
  try {
    await loadJsQR(); const img = await createImageBitmap(f); const cv = document.createElement('canvas');
    let t = null; for (const mx of [1400, 900, 2000]) { const k = Math.min(1, mx / Math.max(img.width, img.height)); cv.width = img.width * k; cv.height = img.height * k; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); t = decodeCanvas(cv); if (t) break; }
    if (t) { if (scan) scan.last = ''; scanGot(t); } else $('#scFb').textContent = 'Kein QR-Code gefunden. Fotografiere ihn näher und gerade von vorn.';
  } catch (e) { $('#scFb').textContent = 'Das Foto konnte nicht gelesen werden.'; }
};
$('#scBack').onclick = () => { const b = closeScan(); if (b === 'sTeacher') { teacherDraw(); eigenDraw(); } showScreen(b || 'sTitle'); };
$('#bLoadScan').onclick = () => openScan('Code scannen', t => { closeScan(); showScreen('sLoad'); $('#iCode').value = t; $('#bLoadGo').click(); return ''; }, 'sLoad');
$('#tScan').onclick = () => openScan('Punkte-Codes scannen', t => {
  const r = readCodes(t); if (!r.length) return /^WA-/i.test(t) ? 'Das ist ein Klassen-Code, kein Punkte-Code.' : 'Kein Punkte-Code erkannt.';
  r.forEach(c => { store.teacher[(c.name + '|' + c.klasse).toLowerCase()] = c; }); save();
  return '✓ ' + r[0].name + ' eingelesen. Schon ' + Object.keys(store.teacher).length + ' Kinder in der Rangliste. Nächster Code …';
}, 'sTeacher');
// Speicher-Code
function openSave(back) {
  const p = prof(); if (!p) return; const c = makeCode(p);
  $('#svCode').textContent = c; $('#svQr').innerHTML = qrSvg(c); $('#svFb').textContent = ''; $('#svBack').dataset.back = back; showScreen('sSave');
}
$('#bSave').onclick = () => openSave('sCases'); $('#bSave2').onclick = () => openSave('sPause');
$('#svCopy').onclick = () => copyText($('#svCode').textContent, $('#svFb'));
$('#svBack').onclick = () => { const b = $('#svBack').dataset.back; if (b === 'sCases') openCases(); else showScreen(b); };
// Zeitlimit pro Lektion
const lessonLeft = () => !store.zeit ? Infinity : !store.lesson || Date.now() - store.lesson > (store.zeit + 60) * 60000 ? store.zeit * 60000 : store.zeit * 60000 - (Date.now() - store.lesson);
function lessonStart() { if (store.zeit && (!store.lesson || Date.now() - store.lesson > (store.zeit + 60) * 60000)) { store.lesson = Date.now(); store.lessonWarn = 0; save(); } }
function timeUp() {
  stopSpeak(); if (ST.mode === 'play') { clearClues(); clearPolice(); if (ST.veh) leaveVeh(true); }
  ST.mode = 'timeup'; ST.paused = true; $('#hud').classList.remove('on');
  const p = prof(); const c = p ? makeCode(p) : ''; $('#tmCode').textContent = c; $('#tmQr').innerHTML = qrSvg(c); sWin(); showScreen('sTime');
}
let timeChk = 0;
function lessonTick(dt) {
  if (!store.zeit || ST.mode !== 'play') { $('#hTime').style.display = 'none'; return; }
  if ((timeChk -= dt) > 0) return; timeChk = .5;
  const l = lessonLeft(), m = Math.ceil(l / 60000);
  if (l <= 0) return timeUp();
  if (l < 5 * 60000) { const ss = Math.ceil(l / 1000); $('#hTime').style.display = ''; $('#hTime').textContent = '⏱ ' + Math.floor(ss / 60) + ':' + String(ss % 60).padStart(2, '0'); } else $('#hTime').style.display = 'none';
  const w = store.lessonWarn || 0;
  if (m <= 5 && w < 1) { store.lessonWarn = 1; save(); toast('Noch 5 Minuten!', 'Dann ist die Lektion vorbei.', '#ffc53d'); }
  if (m <= 1 && w < 2) { store.lessonWarn = 2; save(); toast('Noch 1 Minute!', 'Schliesse deine Spur ab.', '#ffc53d'); }
}
// Fokus-Modus: direkt zur nächsten Spur reisen
function jumpNext() {
  if (ST.mode !== 'play' || ST.paused || !L) return;
  let tg = null; if (L.phase === 'witness' && npc) tg = npc.position;
  else { let bd = 1e9; for (const c of clues) { if (c.userData.skip) continue; const d = Math.hypot(c.position.x - ST.px, c.position.z - ST.pz); if (d < bd) { bd = d; tg = c.position; } } }
  if (!tg) return; if (ST.veh) leaveVeh(true);
  let a0 = Math.atan2(ST.px - tg.x, ST.pz - tg.z), pos = null;
  for (let k = 0; k < 16 && !pos; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .4, x = tg.x + Math.sin(a) * 3.2, z = tg.z + Math.cos(a) * 3.2; if (!blocked(x, z, .4)) pos = [x, z]; }
  if (!pos) pos = [tg.x, tg.z];
  const fd = $('#fade'); fd.classList.add('on'); tone(520, .1); tone(780, .14, 'sine', .06, .1);
  setTimeout(() => { ST.px = pos[0]; ST.pz = pos[1]; ST.heading = ST.yaw = Math.atan2(tg.x - ST.px, tg.z - ST.pz); ST.speed = 0; fd.classList.remove('on'); }, 260);
}
$('#bJump').onclick = jumpNext;

/* ---------------- Eingabe ---------------- */
const keys = {}; let joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, runBtn = false, drag = null;
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  keys[e.code] = true;
  if (ST.mode === 'play' && !ST.paused) {
    if (e.code === 'KeyF' || e.code === 'Enter') toggleVeh();
    if (e.code === 'KeyH' && ST.veh) sHorn(ST.veh.type);
    if (e.code === 'KeyV' || e.code === 'KeyC') toggleView();
    if (e.code === 'Escape' || e.code === 'KeyP') $('#pause').onclick();
  }
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'KeyK' && ST.mode === 'play') openBig(!bigOpen);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const mouse = { down: false, btn: 0, x0: 0, steer: 0 };
R.domElement.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { drag = { x: e.clientX }; mouse.down = true; mouse.btn = e.button; mouse.x0 = e.clientX; mouse.steer = 0; } });
R.domElement.addEventListener('contextmenu', e => e.preventDefault());
const turnBy = d => { if (!ST.veh && ST.mode === 'play' && !ST.paused) ST.heading -= d; };
addEventListener('pointermove', e => { if (drag && e.pointerType === 'mouse') { if (ST.veh) mouse.steer = Math.max(-1, Math.min(1, (e.clientX - mouse.x0) / (innerWidth * .16))); else turnBy((e.clientX - drag.x) * .006); drag.x = e.clientX; } });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { drag = null; mouse.down = false; mouse.steer = 0; } });
// Touch
let camTouch = null;
$('#joy').addEventListener('touchstart', e => { const t = e.changedTouches[0]; joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; for (const el of [$('#joyb'), $('#joyk')]) { el.style.display = 'block'; el.style.left = t.clientX + 'px'; el.style.top = t.clientY + 'px'; } e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = -dy / m; $('#joyk').style.left = joy.ox + dx + 'px'; $('#joyk').style.top = joy.oy + dy + 'px'; }
    else if (camTouch && t.identifier === camTouch.id) { if (ST.veh) mouse.steer = Math.max(-1, Math.min(1, (t.clientX - camTouch.x0) / (innerWidth * .14))); else turnBy((t.clientX - camTouch.x) * .008); camTouch.x = t.clientX; }
  }
}, { passive: true });
R.domElement.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (t.clientX > innerWidth * .45) camTouch = { id: t.identifier, x: t.clientX, x0: t.clientX }; }, { passive: true });
addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; $('#joyb').style.display = $('#joyk').style.display = 'none'; } if (camTouch && t.identifier === camTouch.id) mouse.steer = 0; if (camTouch && t.identifier === camTouch.id) camTouch = null; } });
let upBtn = false; const bUp = $('#bUp'); bUp.addEventListener('touchstart', e => { upBtn = true; e.preventDefault(); }, { passive: false }); bUp.addEventListener('touchend', () => upBtn = false);
const bRun = $('#bRun'); bRun.addEventListener('touchstart', e => { runBtn = true; e.preventDefault(); }, { passive: false }); bRun.addEventListener('touchend', () => runBtn = false);
$('#bCar').addEventListener('click', () => toggleVeh());
function toggleView() { ST.fp = !ST.fp; $('#bView').textContent = ST.fp ? 'Verfolger-Sicht' : 'Ich-Perspektive'; $('#bView').setAttribute('aria-pressed', ST.fp); tone(520, .06); }
$('#bView').addEventListener('click', e => { e.stopPropagation(); toggleView(); });
function applyExtras() {
  vehicles.forEach(v => { if (v.cfg.air || v.cfg.water) v.root.visible = exOn(v.cfg.air ? 'F' : 'B'); });
  HELIPADS.forEach(m => m.visible = exOn('F'));
  if (!exOn('P') && typeof clearPolice === 'function') clearPolice();
}
function nearVeh() {
  if (store.fokus) return null; let best = null, bd = 1e9;
  for (const v of vehicles) { if ((v.cfg.air && !exOn('F')) || (v.cfg.water && !exOn('B'))) continue; const d = Math.hypot(ST.px - v.x, ST.pz - v.z); if (d < v.cfg.near && d < bd) { bd = d; best = v; } }
  return best;
}
function enterVeh(v) {
  ST.veh = v; v.speed = 0; v.vx = v.vz = 0; v.ph = 0; mouse.steer = 0;
  if (!touch && !store.mouseTip && !v.cfg.air) { store.mouseTip = 1; save(); setTimeout(() => toast('Fahren mit der Maus', 'Linke Taste halten = Gas, ziehen = lenken, rechte Taste = Bremse, Leertaste = Handbremse zum Driften'), 400); } ST.yaw = v.h; ST.heading = v.h; ST.occ = null;
  v.lean.add(hero); hero.position.set(...v.seat); hero.rotation.set(0, 0, 0); posePerson(hero, v.type === 'auto' || v.cfg.pose === 'row' ? 'drive' : v.cfg.pose);
  if (v.cfg.water) { v.vx = v.vz = 0; if (!store.boatTip) { store.boatTip = 1; save(); setTimeout(() => toast('Auf dem Wasser', 'Mit Booten erreichst du Wörter, die auf dem Meer und im Lagunensee schwimmen. Aussteigen geht nur am Ufer oder am Steg.', '#23d5ff'), 300); } }
  if (v.cfg.air) { v.y = v.y || 0; v.vy = 0; v.rot = 0; v.auto = 0; setTimeout(() => toast(v.type === 'heli' ? 'Helikopter fliegen' : 'Flugzeug fliegen', touch ? (v.type === 'heli' ? 'HOCH zum Steigen, RUNTER zum Sinken, Joystick fliegt und lenkt. RAUS in der Luft = Fallschirm!' : 'Joystick nach vorn = Gas, ab Tempo 20 mit HOCH abheben. RAUS in der Luft = Fallschirm!') : (v.type === 'heli' ? 'Leertaste steigen, Shift sinken, W/S fliegen, A/D drehen. F in der Luft = Fallschirmsprung!' : 'W = Gas, ab Tempo 20 mit Leertaste abheben, Shift sinkt, A/D lenkt. F in der Luft = Fallschirmsprung!'), '#23d5ff'), 300); }
  if (v.type === 'auto' || v.type === 'motorrad') { tone(420, .1); tone(560, .1, 'sine', .08, .08); noiseHit(300, .4, .08, 'lowpass', 1, .15); } else tone(900, .06, 'triangle', .05);
}
function leaveVeh(force) {
  const v = ST.veh, d = v.cfg.exitD; let spot = null;
  if (v.cfg.air && !force && ((v.y || 0) > 2.5 || roofAt(v.x, v.z) > .5)) return jumpOut(v);
  if (v.cfg.air && !force && Math.abs(v.speed) > 4) { toast('Zuerst anhalten!', 'Bremse mit S oder dem Joystick.'); return; }
  ST.py = 0; v.y = 0; v.rot = 0;
  if (v.cfg.water) {
    for (let r = d; r < d + 7 && !spot; r += 1) for (let a = 0; a < 16; a++) { const x = v.x + Math.cos(a * .393) * r, z = v.z + Math.sin(a * .393) * r; if (!blocked(x, z, .6)) { spot = [x, z]; break; } }
    if (!spot) { if (!force) { toast('Hier ist kein Ufer.', 'Fahr näher ans Land oder an den Steg.'); return; } ST.veh = null; v.speed = 0; v.vx = v.vz = 0; scene.add(hero); toShore(); hero.rotation.set(0, v.h, 0); animPerson(hero, 0, 0); return; }
    ST.veh = null; v.speed = 0; v.vx = v.vz = 0; scene.add(hero); ST.px = spot[0]; ST.pz = spot[1]; ST.heading = ST.yaw = v.h; ST.occ = null;
    const u = hero.userData; u.armL.rotation.z = u.armR.rotation.z = 0; u.root.rotation.x = 0; animPerson(hero, 0, 0); hero.position.set(ST.px, 0, ST.pz); hero.rotation.set(0, ST.heading, 0); tone(300, .1); return;
  }
  for (const s of [1, -1]) { const sx = v.x - Math.cos(v.h) * d * s, sz = v.z + Math.sin(v.h) * d * s; if (!blocked(sx, sz, .6)) { spot = [sx, sz]; break; } }
  if (!spot) { if (!force) { toast('Hier kannst du nicht absteigen.'); return; } spot = [v.x, v.z]; }
  ST.veh = null; v.speed = 0; v.vx = v.vz = 0; v.lean.rotation.z = 0; scene.add(hero); ST.px = spot[0]; ST.pz = spot[1]; ST.heading = ST.yaw = v.h; ST.occ = null;
  const u = hero.userData; u.armL.rotation.z = u.armR.rotation.z = 0; u.root.rotation.x = 0; animPerson(hero, 0, 0);
  hero.position.set(ST.px, 0, ST.pz); hero.rotation.set(0, ST.heading, 0); tone(300, .1);
}
function toggleVeh() { if (ST.para) return; if (ST.veh) leaveVeh(); else { if (nearOffice()) return openBuero('play'); const v = nearVeh(); if (v) enterVeh(v); else { const t = nearTraffic(); if (t) borrowAsk(t); else { const o = nearPed(); if (o) askWay(o); } } } }
/* ---------------- Fahrzeug ausleihen: freundlich fragen, mit Punkten danken ---------------- */
const BORROW = { auto: 30, motorrad: 20, velo: 10, ebike: 15, scooter: 10 };
const taler = () => (prof() && prof().taler) || 0;
function addTaler(n) { const p = prof(); if (!p) return; p.taler = Math.max(0, (p.taler || 0) + n); save(); const e = $('#hTaler'); if (e) e.textContent = p.taler + ' Taler'; }
const walkers = [];
function nearTraffic() {
  if (ST.veh || ST.mode !== 'play' || !L || !L.f || !exOn('A')) return null; let best = null, bd = 1e9;
  for (const v of traffic) { const d = Math.hypot(ST.px - v.x, ST.pz - v.z); if (d < v.cfg.near + .8 && Math.abs(v.speed) < 1.5 && d < bd) { bd = d; best = v; } }
  return best;
}
function borrowAsk(v) {
  const cost = BORROW[v.type], nm = v.cfg.name, ok = taler() >= cost, art = v.type === 'scooter' ? 'Ihren' : 'Ihr';
  v.speed = 0; tone(660, .08); tone(880, .1, 'sine', .06, .09);
  dlg('<div class="mut">FAHRZEUG AUSLEIHEN</div><h2>Detektiv-Einsatz!</h2><div class="quote">«Grüezi! Ich ermittle für die Palmhafen-Akten. Darf ich ' + art + ' ' + esc(nm) + ' kurz ausleihen? Als Dankeschön bekommen Sie ' + cost + ' Detektiv-Taler.»</div>' +
    (ok ? '<p>Die Person überlegt kurz und lächelt: <b>«Für die Detektivarbeit gerne! Stellen Sie es einfach irgendwo ab, ich hole es dann.»</b></p><div class="row"><button id="bwYes">Ausleihen (−' + cost + ' Taler)</button><button id="bwNo" class="sec">Lieber nicht</button></div>'
      : '<p>«Tut mir leid, dafür brauchst du <b>' + cost + ' Detektiv-Taler</b>. Für jede richtige Spur bekommst du 5 Taler!»</p><div class="mut small">Du hast ' + taler() + ' Taler.</div><div class="row"><button id="bwNo">Okay</button></div>'));
  $('#bwNo').onclick = () => closeDlg();
  if (ok) { $('#bwYes').onclick = () => { closeDlg(); borrowDo(v, cost); }; $('#bwYes').focus(); } else $('#bwNo').focus();
}
function borrowDo(v, cost) {
  addTaler(-cost); L.borrow = (L.borrow || 0) + 1; updHud();
  traffic.splice(traffic.indexOf(v), 1);
  // Fahrerin oder Fahrer steigt aus, geht aufs Trottoir und winkt
  let drv = v.rider; if (drv) v.lean.remove(drv); else drv = citizen(); scene.add(drv);
  const rx = Math.cos(v.h), rz = -Math.sin(v.h), d = v.wid / 2 + .8; let sd = 1;
  if (blocked(v.x + rx * d, v.z + rz * d, .4)) sd = -1;
  const w = { m: drv, x: v.x + rx * d * sd, z: v.z + rz * d * sd, dx: rx * sd, dz: rz * sd, t: 0, v };
  w.h = Math.atan2(w.dx, w.dz); drv.position.set(w.x, 0, w.z); walkers.push(w);
  v.seat = v.type === 'auto' ? (v.style === 'cabrio' ? [.48, .22, -.4] : [.48, -.32, -.3]) : v.cfg.seat;
  v.showRider = v.type !== 'auto' || v.style === 'cabrio'; v.borrowed = true; v.ph = 0;
  v.root.visible = true; vehicles.push(v); enterVeh(v); sGood();
  toast('Danke fürs Ausleihen!', v.cfg.name + ' gegen ' + cost + ' Taler geliehen. Einfach irgendwo abstellen.', '#5ee38a');
}
// Ausgeliehenes Fahrzeug geht zurück in den Verkehr, wenn du weit weg bist
function returnBorrowed(v, P) {
  const i = vehicles.indexOf(v); if (i >= 0) vehicles.splice(i, 1); v.borrowed = false;
  const w = walkers.find(o => o.v === v); if (w) { scene.remove(w.m); walkers.splice(walkers.indexOf(w), 1); }
  if (v.rider) { scene.remove(v.rider); v.lean.add(v.rider); v.rider.position.set(...v.cfg.seat); v.rider.rotation.set(0, 0, 0); posePerson(v.rider, v.cfg.pose); }
  v.lean.rotation.z = 0; placeTraffic(v, P); plan(v); v.speed = v.cruise * .6; traffic.push(v); placeVeh(v);
}
/* ---------------- Boot fahren ---------------- */
function boatOK(x, z, r) { return isWater(x, z) && isWater(x + r, z) && isWater(x - r, z) && isWater(x, z + r) && isWater(x, z - r) && !solidHit(x, z, r * .7); }
function boatUpdate(v, dt, st, gas, hb) {
  const c = v.cfg;
  let vf = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h);
  if (gas > 0) vf += (vf < -.3 ? c.brk : c.acc) * gas * dt; else if (gas < 0) vf += (vf > .3 ? c.brk : c.acc * .6) * gas * dt; else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.5 * dt);
  if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), c.brk * dt);
  vf = Math.max(-c.rev, Math.min(c.max, vf));
  v.h -= st * dt * c.steer * Math.min(1, .35 + Math.abs(vf) / 4) * (vf < -.2 ? -1 : 1);
  const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx; let vl = (v.vx * rx + v.vz * rz) * Math.exp(-2.5 * dt);
  v.vx = fx * vf + rx * vl; v.vz = fz * vf + rz * vl; v.speed = vf;
  const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, r = c.r;
  if (boatOK(nx, nz, r)) { v.x = nx; v.z = nz; }
  else if (boatOK(nx, v.z, r)) { v.x = nx; v.vz *= .3; } else if (boatOK(v.x, nz, r)) { v.z = nz; v.vx *= .3; }
  else { if (Math.abs(vf) > 3) { noiseHit(200, .2, .1, 'lowpass'); tone(110, .1, 'square', .03); } v.vx *= -.3; v.vz *= -.3; v.speed *= -.3; }
  v.y = Math.sin(time * 2 + v.x * .3) * .12 + (v.type === 'jetski' ? Math.min(.25, Math.abs(vf) * .01) : 0);
  v.lean.rotation.x = -Math.min(.12, Math.abs(vf) * .006) + Math.sin(time * 1.6 + v.z) * .02;
  v.lean.rotation.z = (v.type === 'jetski' ? st * Math.min(1, Math.abs(vf) / 8) * .3 : 0) + Math.sin(time * 1.3 + v.x) * .025;
  ST.px = v.x; ST.pz = v.z; ST.py = 0; ST.heading = v.h; ST.speed = Math.abs(vf);
  const vdir = Math.hypot(v.vx, v.vz) > 2 && vf > 0 ? v.h + angDiff(Math.atan2(v.vx, v.vz), v.h) * .5 : v.h; ST.yaw += angDiff(vdir, ST.yaw) * Math.min(1, dt * 5);
  placeVeh(v);
  // Ruder- und Tretbewegung
  v.ph += Math.abs(gas) * dt * 4;
  if (c.pose === 'pedal') posePerson(hero, 'pedal', v.ph);
  if (c.pose === 'row') { const a = Math.sin(v.ph); posePerson(hero, 'drive'); const u = hero.userData; u.armL.rotation.x = u.armR.rotation.x = -1.2 + a * .5; u.root.rotation.x = .05 + a * .15; v.mesh.userData.oars.forEach((o, i) => { o.rotation.y = (i ? -1 : 1) * a * .5; o.rotation.z = (i ? -1 : 1) * Math.cos(v.ph) * .12; }); }
  if (Math.abs(vf) > 4 && Math.random() < dt * 6) { const sm = smokes[smokeI]; smokeI = (smokeI + 1) % smokes.length; sm.position.set(v.x - fx * v.len * .5, .3, v.z - fz * v.len * .5); sm.userData.t = 0; sm.visible = true; }
}
function bobBoats() { for (const v of vehicles) if (v.cfg.water && v !== ST.veh) { v.y = Math.sin(time * 1.6 + v.x * .3) * .1; v.lean.rotation.z = Math.sin(time * 1.2 + v.z) * .03; placeVeh(v); } }
/* ---------------- Fliegen ---------------- */
const roofAt = (x, z) => { let h = 0; for (const s of solidsAt(x, z)) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) h = Math.max(h, s.h); return h; };
function flyUpdate(v, dt, ix, gas, up, dn) {
  const c = v.cfg, heli = v.type === 'heli'; v.y = v.y || 0; v.vy = v.vy || 0;
  const g = roofAt(v.x, v.z), air = v.y > g + (heli ? .8 : .3);
  if (heli) {
    v.rot = Math.min(1, (v.rot || 0) + dt * .8);
    const vy = v.rot >= 1 ? (up - dn) * 9 : 0;
    v.vy += (vy - v.vy) * Math.min(1, dt * 3);
    v.speed += ((air ? gas * c.max : 0) - v.speed) * Math.min(1, dt * 1.4);
    v.h -= ix * dt * c.steer;
    v.lean.rotation.x += (v.speed / c.max * .2 - v.lean.rotation.x) * Math.min(1, dt * 4); v.lean.rotation.z += (ix * .14 - v.lean.rotation.z) * Math.min(1, dt * 4);
    v.mesh.userData.prop.rotation.y += dt * 30 * v.rot; v.mesh.userData.tail.rotation.x += dt * 40 * v.rot;
  } else {
    v.speed += (gas > 0 ? c.acc * gas : gas < 0 ? c.brk * gas : -(air ? .6 : 4)) * dt; v.speed = Math.max(0, Math.min(c.max, v.speed));
    v.h -= ix * dt * (air ? .85 : 1.3 * Math.min(1, v.speed / 6));
    let vy = 0; if (v.speed > 20) vy = (up - dn) * 10; else if (air) vy = -8 * (1 - v.speed / 20) - dn * 3;
    v.vy += (vy - v.vy) * Math.min(1, dt * 2.5);
    v.lean.rotation.z += ((air ? ix * .5 : 0) - v.lean.rotation.z) * Math.min(1, dt * 3); v.lean.rotation.x += (-v.vy / 35 - v.lean.rotation.x) * Math.min(1, dt * 3);
    v.mesh.userData.prop.rotation.z += dt * (6 + v.speed * 2);
    if (!air) v.wheels.forEach(w => w.rotation.x += v.speed * dt / w.userData.r);
  }
  if (v.y <= g + .05 && v.vy < 0) v.vy = 0;
  const fx = Math.sin(v.h), fz = Math.cos(v.h); v.vx = fx * v.speed; v.vz = fz * v.speed;
  if (v.y < .3) { const o = { x: v.x, z: v.z }; if (moveCircle(o, v.vx * dt, v.vz * dt, c.r * .7)) { v.speed *= -.2; tone(120, .12, 'square', .04); } v.x = o.x; v.z = o.z; }
  else { const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt; if (solidHit(nx, nz, c.r * .6, v.y)) { v.speed *= -.3; tone(120, .12, 'square', .04); noiseHit(250, .25, .1, 'lowpass'); } else { v.x = nx; v.z = nz; } }
  v.y = Math.min(170, Math.max(roofAt(v.x, v.z), v.y + v.vy * dt));
  if (v.y < .05 && v.vy <= 0 && isWater(v.x, v.z)) { splash(v); return; }
  ST.px = v.x; ST.pz = v.z; ST.py = v.y; ST.heading = v.h; ST.yaw += angDiff(v.h, ST.yaw) * Math.min(1, dt * 4); ST.speed = Math.abs(v.speed); placeVeh(v);
}
function resetVeh(v) { [v.x, v.z, v.h] = v.home; v.y = 0; v.vy = 0; v.speed = 0; v.vx = v.vz = 0; v.rot = 0; v.auto = 0; v.lean.rotation.set(0, 0, 0); placeVeh(v); }
function splash(v) {
  noiseHit(500, .6, .25, 'lowpass'); toast('Platsch!', 'Zum Glück ist nichts passiert. Das ' + v.cfg.name + ' wird zurückgebracht.', '#23d5ff');
  leaveVeh(true); resetVeh(v); toShore();
}
function toShore() { // nächster freier Platz an Land
  if (!blocked(ST.px, ST.pz, .6)) return;
  for (let r = 2; r < 200; r += 2) for (let a = 0; a < 16; a++) { const x = ST.px + Math.cos(a * .393) * r, z = ST.pz + Math.sin(a * .393) * r; if (!blocked(x, z, .6)) { ST.px = x; ST.pz = z; hero.position.set(x, 0, z); return; } }
}
// Fallschirm
const chute = (() => {
  const g = new T.Group(); const geo = B().cap(3.3, 1.1, 0xff5fa2, 0, 0, 0, 0, 1, .55, 1).cap(3.34, .45, 0xffc53d, 0, 0, 0, 0, 1, .55, 1)
    .tube([2.9, .8, 0], [.3, -3.2, 0], .02, 0xffffff).tube([-2.9, .8, 0], [-.3, -3.2, 0], .02, 0xffffff).tube([0, .8, 2.9], [.2, -3.2, 0], .02, 0xffffff).tube([0, .8, -2.9], [-.2, -3.2, 0], .02, 0xffffff).build();
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.castShadow = true; g.add(m); g.visible = false; scene.add(g); return g;
})();
function jumpOut(v) {
  ST.veh = null; scene.add(hero); hero.rotation.set(0, v.h, 0); posePerson(hero, 'stand');
  ST.px = v.x - Math.cos(v.h) * 2.5; ST.pz = v.z + Math.sin(v.h) * 2.5; ST.py = v.y + .5; ST.heading = ST.yaw = v.h; ST.occ = null;
  ST.para = { vy: 0, t: 0, open: false }; v.auto = 8; v.vy = -4;
  tone(500, .1, 'triangle'); toast('Absprung!', 'Der Fallschirm öffnet sich gleich.', '#ffc53d');
}
function paraUpdate(dt, ix, iy, dn) {
  const P = ST.para; P.t += dt;
  if (!P.open && P.t > .7) { P.open = true; chute.visible = true; chute.scale.setScalar(.2); noiseHit(800, .3, .12, 'bandpass'); toast('Fallschirm offen!', touch ? 'Joystick: lenken und gleiten, RUNTER: schneller sinken' : 'A/D lenken, W gleitet schneller, Shift sinkt schneller', '#5ee38a'); }
  if (P.open) { P.vy += (-(3.2 + dn * 3) - P.vy) * Math.min(1, dt * 2.2); chute.scale.setScalar(Math.min(1, chute.scale.x + dt * 2.5)); } else P.vy -= 9.8 * dt;
  ST.heading -= ix * dt * 1.5; ST.yaw += angDiff(ST.heading, ST.yaw) * Math.min(1, dt * 4);
  const sp = P.open ? 4 + Math.max(0, iy) * 4 : 3, nx = ST.px + Math.sin(ST.heading) * sp * dt, nz = ST.pz + Math.cos(ST.heading) * sp * dt;
  if (!solidHit(nx, nz, .6, ST.py)) { ST.px = nx; ST.pz = nz; }
  ST.py += P.vy * dt; ST.speed = sp;
  const g = roofAt(ST.px, ST.pz), u = hero.userData;
  posePerson(hero, 'stand'); u.root.rotation.x = 0; u.armL.rotation.x = u.armR.rotation.x = -2.9; u.elbL.rotation.x = u.elbR.rotation.x = -.2; u.armL.rotation.z = -.25; u.armR.rotation.z = .25;
  u.legL.rotation.x = Math.sin(P.t * 3) * .2; u.legR.rotation.x = -Math.sin(P.t * 3) * .2;
  if (ST.py <= g) { // Landung
    const wet = isWater(ST.px, ST.pz); ST.para = null; ST.py = 0; chute.visible = false; toShore(); animPerson(hero, 0, 0);
    if (wet) { noiseHit(500, .5, .2, 'lowpass'); toast('Platsch!', 'Du schwimmst ans Ufer.', '#23d5ff'); } else { sGood(); toast('Sanft gelandet!'); }
  }
  hero.position.set(ST.px, ST.py, ST.pz); hero.rotation.set(0, ST.heading, 0);
  chute.position.set(ST.px, ST.py + 5.4, ST.pz); chute.rotation.y = ST.heading; chute.rotation.z = -ix * .2;
}
function updateAuto(dt) { // verlassenes Luftfahrzeug sinkt und wird zurückgebracht
  for (const v of vehicles) if (v.auto > 0) {
    v.auto -= dt; v.y = Math.max(0, v.y - 6 * dt); v.x += Math.sin(v.h) * v.speed * .7 * dt; v.z += Math.cos(v.h) * v.speed * .7 * dt; placeVeh(v);
    if (v.mesh.userData.prop) v.mesh.userData.prop.rotation[v.type === 'heli' ? 'y' : 'z'] += dt * 20;
    if (v.auto <= 0 || v.y <= roofAt(v.x, v.z) || solidHit(v.x, v.z, 2, v.y)) resetVeh(v);
  }
}
/* ---------------- Leute nach dem Weg fragen ---------------- */
const DIRS = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
function nearPed() {
  if (ST.veh || ST.para || ST.mode !== 'play' || !L || L.phase !== 'search' || !clues.length) return null; let best = null, bd = 2.8;
  for (const o of peds) { const d = Math.hypot(o.x - ST.px, o.z - ST.pz); if (d < bd) { bd = d; best = o; } }
  return best;
}
function askWay(o) {
  let c = null, bd = 1e9; for (const k of clues) { const d = Math.hypot(k.position.x - ST.px, k.position.z - ST.pz); if (d < bd) { bd = d; c = k; } }
  if (!c) return;
  const dx = c.position.x - ST.px, dz = c.position.z - ST.pz, rel = angDiff(Math.atan2(dx, dz), ST.heading);
  const where = Math.abs(rel) < .45 ? 'geradeaus vor dir' : Math.abs(rel) > 2.5 ? 'hinter dir' : rel > 0 ? (Math.abs(rel) < 1.2 ? 'schräg links vor dir' : 'links von dir') : (Math.abs(rel) < 1.2 ? 'schräg rechts vor dir' : 'rechts von dir');
  const comp = DIRS[((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8];
  let lm = null, ld = 90; LANDMARKS.concat([['Bahnhof', BHF.x, BHF.z], ['Leuchtturm', 190, 100], ['Pier', 20, 140]]).forEach(([t, x, z]) => { const d = Math.hypot(x - c.position.x, z - c.position.z); if (d < ld) { ld = d; lm = t; } });
  const m = bd < 95 ? Math.max(10, Math.round(bd / 10) * 10) : Math.min(1000, Math.round(bd / 50) * 50);
  const intro = pick(['Ein Wort suchst du? Da habe ich vorhin etwas leuchten sehen!', 'Hm, lass mich überlegen … Ja, genau!', 'Ah, die Detektivin oder der Detektiv! Ich helfe gerne.', 'Grüezi! Ja, da war etwas.']);
  o.wait = 5; o.h = Math.atan2(ST.px - o.x, ST.pz - o.z); ST.guide = { c, t: 25 };
  tone(700, .08); tone(900, .08, 'sine', .06, .08);
  dlg('<div class="mut">NACH DEM WEG FRAGEN</div><h2>«' + esc(intro) + '»</h2><div class="quote">«Das nächste Wort ist etwa <b>' + m + ' Meter</b> entfernt, <b>' + where + '</b>, Richtung ' + comp + (lm ? ', ' + (['Schule', 'Kirche', 'Polizei', 'Markthalle'].includes(lm) ? 'bei der' : 'beim') + ' <b>' + esc(lm) + '</b>' : '') + '.»</div><p class="mut">Ein Pfeil zeigt dir jetzt eine Weile den Weg.</p><div class="row"><button id="awOk">Danke!</button></div>');
  $('#awOk').onclick = () => closeDlg(); $('#awOk').focus();
}
function updateWalkers(dt) {
  for (let i = walkers.length - 1; i >= 0; i--) {
    const w = walkers[i], u = w.m.userData; w.t += dt;
    if (w.t < 2.2) { const o = { x: w.x, z: w.z }; moveCircle(o, w.dx * 1.5 * dt, w.dz * 1.5 * dt, .35); w.x = o.x; w.z = o.z; animPerson(w.m, 1.5, dt); }
    else { const tx = (ST.veh ? ST.veh.x : ST.px) - w.x, tz = (ST.veh ? ST.veh.z : ST.pz) - w.z; w.h += angDiff(Math.atan2(tx, tz), w.h) * Math.min(1, dt * 4); animPerson(w.m, 0, dt); if (w.t < 6) { u.armR.rotation.x = -2.6; u.armR.rotation.z = .4 + Math.sin(w.t * 9) * .35; } }
    w.m.position.set(w.x, 0, w.z); w.m.rotation.y = w.h;
    if (w.t > 9) { scene.remove(w.m); if (w.v.rider !== w.m) w.v.driverGone = true; walkers.splice(i, 1); }
  }
}
function optUI() {
  ['#tTts', '#tTts2'].forEach(id => { const e = $(id); if (e) { e.textContent = 'Vorlesen: ' + (store.tts ? 'an' : 'aus'); e.classList.toggle('off', !store.tts); } });
  ['#tLow', '#tLow2'].forEach(id => { const e = $(id); if (e) { e.textContent = 'Grafik: ' + (store.low ? 'einfach' : 'schön'); e.classList.toggle('off', !!store.low); } });
}
['#tTts', '#tTts2'].forEach(id => $(id).addEventListener('click', () => { store.tts = !store.tts; save(); optUI(); if (window.Zugang) Zugang.setze({ vorlesen: store.tts, gesetzt: true }); if (store.tts) speak('Vorlesen ist eingeschaltet.'); }));
// Gemeinsame Einstellung «Schrift und Vorlesen» aller Spiele (zugang.js): Vorlesen hier übernehmen
if (window.Zugang) {
  const z = Zugang.lies(); if (z.gesetzt && !!z.vorlesen !== !!store.tts) { store.tts = !!z.vorlesen; save(); optUI(); }
  Zugang.beiAenderung(e => { if (!!e.vorlesen !== !!store.tts) { store.tts = !!e.vorlesen; save(); optUI(); if (store.tts) speak('Vorlesen ist eingeschaltet.'); else stopSpeak(); } });
}
['#tLow', '#tLow2'].forEach(id => $(id).addEventListener('click', () => { store.low = !store.low; save(); optUI(); toast('Grafik: ' + (store.low ? 'einfach' : 'schön'), 'Die Seite lädt neu, dein Spielstand bleibt erhalten.'); setTimeout(() => location.reload(), 900); }));
$('#bBriefTts').addEventListener('click', () => readOut($('#sBrief .card')));
optUI();
function sndUI() {
  const a = store.snd.music, b = store.snd.sfx;
  $('#bSound').textContent = a || b ? '🔊' : '🔇';
  ['#tMus', '#tMus2'].forEach(id => { const e = $(id); if (e) { e.textContent = 'Musik: ' + (a ? 'an' : 'aus'); e.classList.toggle('off', !a); } });
  ['#tSfx', '#tSfx2'].forEach(id => { const e = $(id); if (e) { e.textContent = 'Geräusche: ' + (b ? 'an' : 'aus'); e.classList.toggle('off', !b); } });
}
function toggleSound() { const on = !(store.snd.music || store.snd.sfx); store.snd.music = store.snd.sfx = on; save(); sndApply(); sndUI(); }
$('#bSound').addEventListener('click', e => { e.stopPropagation(); toggleSound(); });
['#tMus', '#tMus2'].forEach(id => $(id).addEventListener('click', () => { store.snd.music = !store.snd.music; save(); sndApply(); sndUI(); }));
['#tSfx', '#tSfx2'].forEach(id => $(id).addEventListener('click', () => { store.snd.sfx = !store.snd.sfx; save(); sndApply(); sndUI(); }));
sndUI();

/* ---------------- Minikarte ---------------- */
const mini = $('#mini'), mg = mini.getContext('2d'), MS = 312, MR = 80; // Radius in Welt-Einheiten
const MX0 = -800, MZ0 = -800, MK = isPhone ? .9 : 1.25; // Karte: Welt x -800..800, z -800..200
const mapC = document.createElement('canvas'); mapC.width = 1600 * MK; mapC.height = 1000 * MK;
const DISTRICTS = [['Palmhafen', 0, -20, 1], ['Altstadt', -275, -95, 1], ['Hochhausviertel', 40, -150, 1], ['Villenhügel', 170, -305, 1], ['Containerhafen', 465, 35, 1], ['Flugplatz Sonnenfeld', 380, -690, 1], ['Lagunensee', -40, -520, 1], ['Silberfluss', -470, -455, 1], ['Pinienwald', -520, -590, 1], ['Bauernland', -470, -210, 1], ['Korallenspitze', -400, 165, 1], ['Ostbucht', 630, -300, 1], ['Sonnenstrand', 110, 88, 1]];
{
  const g = mapC.getContext('2d'), k = MK, X = x => (x - MX0) * k, Z = z => (z - MZ0) * k;
  const path = pts => { g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.closePath(); };
  const sea = g.createLinearGradient(0, 0, 0, mapC.height); sea.addColorStop(0, '#0d4f9e'); sea.addColorStop(1, '#1166b8'); g.fillStyle = sea; g.fillRect(0, 0, mapC.width, mapC.height);
  g.lineJoin = 'round'; [[150, 'rgba(40,150,210,.45)'], [90, 'rgba(60,190,215,.55)'], [46, 'rgba(110,220,220,.7)'], [18, 'rgba(170,240,225,.85)']].forEach(([w, c]) => { path(ISLAND); g.strokeStyle = c; g.lineWidth = w * k; g.stroke(); });
  path(ISLAND); g.fillStyle = '#ecd39a'; g.fill();
  path(INNER); g.fillStyle = '#a3d48a'; g.fill();
  for (let i = 0; i < 2500; i++) { const x = rand(-760, 740), z = rand(-780, 120); if (cellAt(x, z) === 0 && !ZONES.city(x, z)) { g.fillStyle = Math.random() < .5 ? 'rgba(70,140,80,.18)' : 'rgba(255,255,220,.15)'; g.fillRect(X(x), Z(z), 6 * k, 6 * k); } }
  FIELDS.forEach(([x, z, w, d, c]) => { g.fillStyle = '#' + new T.Color(c).getHexString(); g.fillRect(X(x - w / 2), Z(z - d / 2), w * k, d * k); });
  g.fillStyle = '#3f8a57'; TREES2.forEach(([x, , z]) => { g.beginPath(); g.arc(X(x), Z(z), 2.6 * k, 0, 7); g.fill(); });
  g.fillStyle = '#d9d0dc'; g.fillRect(X(-338), Z(-352), 676 * k, 426 * k); g.fillRect(X(359), Z(-14), 190 * k, 112 * k);
  g.fillStyle = '#9a95a8'; g.fillRect(X(270), Z(-625), 200 * k, 50 * k); g.fillStyle = '#4a4656'; g.fillRect(X(200), Z(-655), 320 * k, 26 * k);
  // See und Fluss
  g.fillStyle = '#2aa3d6'; g.strokeStyle = '#7fe0e8'; g.lineWidth = 4 * k; g.beginPath(); g.ellipse(X(LAKE.x), Z(LAKE.z), LAKE.rx * k, LAKE.rz * k, 0, 0, 7); g.stroke(); g.fill();
  g.strokeStyle = '#2aa3d6'; g.lineCap = 'round'; g.lineWidth = RIVER_W * k; g.beginPath(); RIVER.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke();
  // Strassen: Ringstrasse goldgelb mit weissem Rand
  g.lineCap = 'round';
  EDGES.filter(e => e.hw).forEach(e => { g.strokeStyle = '#ffffff'; g.lineWidth = (e.w + 5) * k; g.beginPath(); g.moveTo(X(e.a.x), Z(e.a.z)); g.lineTo(X(e.b.x), Z(e.b.z)); g.stroke(); });
  EDGES.forEach(e => { g.strokeStyle = e.hw ? '#f4b63c' : e.city ? '#4f4a60' : '#6a6478'; g.lineWidth = e.w * k * (e.city ? 1 : 1.2); g.beginPath(); g.moveTo(X(e.a.x), Z(e.a.z)); g.lineTo(X(e.b.x), Z(e.b.z)); g.stroke(); });
  g.fillStyle = '#4f4a60'; NODES.forEach(n => { if (!n.ed.some(e => e.hw)) { g.beginPath(); g.arc(X(n.x), Z(n.z), (n.deg === 1 ? n.R : n.w / 2) * k, 0, 7); g.fill(); } });
  g.fillStyle = '#b07a52'; g.fillRect(X(PIER.x0), Z(PIER.z0), 8 * k, (PIER.z1 - PIER.z0) * k);
  g.fillStyle = '#b8a9cf'; solids.forEach(s => { if (s.x1 - s.x0 > 1) g.fillRect(X(s.x0), Z(s.z0), (s.x1 - s.x0) * k, (s.z1 - s.z0) * k); });
}
let bigOpen = false;
function openBig(on) {
  if (ST.mode !== 'play') on = false; bigOpen = on; $('#bigmap').style.display = on ? 'block' : 'none';
  if (on) { ST.paused = true; drawBig(); } else if (ST.mode === 'play' && !$('#sDlg').classList.contains('on') && !$('#sPause').classList.contains('on')) { ST.paused = false; last = performance.now(); }
}
function drawBig() {
  const c = $('#bmC'), W = c.width = innerWidth * Math.min(2, devicePixelRatio || 1), H = c.height = innerHeight * Math.min(2, devicePixelRatio || 1), g = c.getContext('2d');
  const sc = Math.min(W / mapC.width, H / mapC.height) * .96, ox = (W - mapC.width * sc) / 2, oy = (H - mapC.height * sc) / 2, u = W / innerWidth;
  g.fillStyle = '#0d4f9e'; g.fillRect(0, 0, W, H); g.drawImage(mapC, ox, oy, mapC.width * sc, mapC.height * sc);
  const P = (x, z) => [ox + (x - MX0) * MK * sc, oy + (z - MZ0) * MK * sc];
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const label = (t, x, z, big) => { const [a, b] = P(x, z); g.font = (big ? 'bold ' + 15 * u : 11 * u) + "px 'Nunito', sans-serif"; g.strokeStyle = '#1b1036cc'; g.lineWidth = 4 * u; g.strokeText(t, a, b); g.fillStyle = big ? '#fff' : '#ffe9a8'; g.fillText(t, a, b); };
  DISTRICTS.forEach(([t, x, z]) => label(t, x, z, true));
  LANDMARKS.concat([['Bahnhof', BHF.x, BHF.z], ['Leuchtturm', 190, 100], ['Pier', 20, 140]]).forEach(([t, x, z]) => label(t, x, z, false));
  const dot = (x, z, col, r) => { const [a, b] = P(x, z); g.fillStyle = col; g.beginPath(); g.arc(a, b, r * u, 0, 7); g.fill(); g.strokeStyle = '#1b1036'; g.lineWidth = 2 * u; g.stroke(); };
  clues.forEach(cl => dot(cl.position.x, cl.position.z, '#23f0ff', 4)); if (npc) dot(npc.position.x, npc.position.z, '#ffc53d', 7);
  POL.cars.forEach(v => dot(v.x, v.z, '#ff2244', 5));
  const [a, b] = P(ST.px, ST.pz); g.save(); g.translate(a, b); g.rotate(Math.PI - ST.heading); g.fillStyle = '#fff'; g.strokeStyle = '#ff2fa8'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(0, -12 * u); g.lineTo(9 * u, 10 * u); g.lineTo(0, 5 * u); g.lineTo(-9 * u, 10 * u); g.closePath(); g.stroke(); g.fill(); g.restore();
  g.font = 'bold ' + 22 * u + "px 'Lilita One', sans-serif"; g.textAlign = 'left'; g.fillStyle = '#fff'; g.strokeStyle = '#1b1036'; g.lineWidth = 5 * u; g.strokeText('Insel Palmhafen', 20 * u, 30 * u); g.fillText('Insel Palmhafen', 20 * u, 30 * u);
  g.font = 14 * u + "px 'Nunito', sans-serif"; g.strokeText(touch ? 'Tippen zum Schliessen' : 'K oder Klick zum Schliessen', 20 * u, 56 * u); g.fillText(touch ? 'Tippen zum Schliessen' : 'K oder Klick zum Schliessen', 20 * u, 56 * u);
}
$('#bMap').addEventListener('click', e => { e.stopPropagation(); openBig(!bigOpen); });
$('#bigmap').addEventListener('click', e => { e.stopPropagation(); openBig(false); });
function drawMini() {
  const px = ST.px, pz = ST.pz, s = MS / (MR * 2), k = MK;
  mg.save(); mg.clearRect(0, 0, MS, MS); mg.beginPath(); mg.arc(MS / 2, MS / 2, MS / 2, 0, 7); mg.clip();
  mg.fillStyle = '#0d4f9e'; mg.fillRect(0, 0, MS, MS);
  mg.translate(MS / 2, MS / 2); mg.rotate(ST.yaw + Math.PI);
  // Ausschnitt auf die Karte begrenzen (Safari zeichnet sonst am Rand gar nichts)
  let sx = (px - MX0 - MR) * k, sy = (pz - MZ0 - MR) * k, sw = MR * 2 * k, sh = sw, dx = -MS / 2, dy = -MS / 2, f = MS / sw;
  if (sx < 0) { dx -= sx * f; sw += sx; sx = 0; } if (sy < 0) { dy -= sy * f; sh += sy; sy = 0; }
  sw = Math.min(sw, mapC.width - sx); sh = Math.min(sh, mapC.height - sy);
  if (sw > 1 && sh > 1) mg.drawImage(mapC, sx, sy, sw, sh, dx, dy, sw * f, sh * f);
  const dot = (x, z, c, r) => { mg.fillStyle = c; mg.beginPath(); mg.arc((x - px) * s, (z - pz) * s, r, 0, 7); mg.fill(); mg.strokeStyle = '#1b1036'; mg.lineWidth = 3; mg.stroke(); };
  clues.forEach(c => dot(c.position.x, c.position.z, '#23f0ff', 9));
  if (ST.guide) { const c = ST.guide.c, d = Math.hypot(c.position.x - px, c.position.z - pz), f = d > MR * .9 ? MR * .9 / d : 1; dot(px + (c.position.x - px) * f, pz + (c.position.z - pz) * f, '#ffc53d', 11 + Math.sin(time * 8) * 3); }
  if (npc) dot(npc.position.x, npc.position.z, '#ffc53d', 14);
  if (Math.hypot(OFFICE.dx - px, OFFICE.dz - pz) < MR) dot(OFFICE.dx, OFFICE.dz, '#ff5fa2', 10);
  if (thief && thief.m.visible) { const c = Math.hypot(thief.x - px, thief.z - pz), f = c > MR * .92 ? MR * .92 / c : 1; dot(px + (thief.x - px) * f, pz + (thief.z - pz) * f, time % .6 < .3 ? '#ff3355' : '#ffffff', 10); }
  POL.cars.forEach(v => { const c = Math.hypot(v.x - px, v.z - pz); if (c < MR * 1.4) { const f = c > MR ? MR / c : 1; dot(px + (v.x - px) * f, pz + (v.z - pz) * f, time % .5 < .25 ? '#ff2244' : '#3377ff', 11); } });
  vehicles.forEach(v => { if (v !== ST.veh && Math.hypot(v.x - px, v.z - pz) < MR) dot(v.x, v.z, v.type === 'auto' ? '#ff5fa2' : '#9fe3b4', v.type === 'auto' ? 8 : 6); });
  mg.restore();
  mg.save(); mg.translate(MS / 2, MS / 2); const h = ST.heading - ST.yaw; mg.rotate(-h);
  mg.fillStyle = '#fff'; mg.strokeStyle = '#1b1036'; mg.lineWidth = 4; mg.beginPath(); mg.moveTo(0, -18); mg.lineTo(12, 14); mg.lineTo(0, 7); mg.lineTo(-12, 14); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
}

/* ---------------- Tageszeit und Wetter ---------------- */
const TOD = {
  morgen: { top: [.30, .50, .86], mid: [.98, .70, .68], hor: [1, .86, .64], sun: [.55, .25, 1], sunC: 0xffd6a8, sunI: .82, hemi: [0xffe6dc, 0x6a5a7a, .66], fog: 0xf4c9b6, night: 0, cloud: 0x907080 },
  tag: { top: [.18, .42, .88], mid: [.46, .70, .97], hor: [.84, .91, 1], sun: [.35, .9, .7], sunC: 0xfff1dc, sunI: .8, hemi: [0xe8f0ff, 0x7a6a5a, .6], fog: 0xbcd5ee, night: 0, cloud: 0x9a9aa8 },
  abend: { top: [.17, .09, .38], mid: [.98, .36, .58], hor: [1, .70, .42], sun: [.12, .1, 1], sunC: 0xffc08a, sunI: 1.05, hemi: [0xffd9f2, 0x6b4a86, .78], fog: 0xff9f86, night: 0, cloud: 0x806070 },
  nacht: { top: [.02, .03, .10], mid: [.07, .09, .24], hor: [.20, .17, .36], sun: [-.35, .55, .75], sunC: 0x9fb4ff, sunI: .42, hemi: [0x8090dd, 0x241a44, .55], fog: 0x1a1e3c, night: 1, cloud: 0x1a1830 }
};
const ZEITNAME = { morgen: 'Morgen', tag: 'Mittag', abend: 'Abend', nacht: 'Nacht' }, WETTERNAME = { klar: '', regen: 'Regen', nebel: 'Nebel' };
let AMBI = { tod: 'abend', wet: 'klar' };
const winGlow = canvasTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); WINLIT.forEach(([x, y]) => { g.fillStyle = '#ffd27a'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 40); }); });
winGlow.wrapS = winGlow.wrapT = T.RepeatWrapping;
if (WALLM) { WALLM.emissiveMap = winGlow; WALLM.emissive = new T.Color(0); WALLM.needsUpdate = true; }
if (SHOPM) { SHOPM.emissiveMap = SHOPM.map; SHOPM.emissive = new T.Color(0); SHOPM.needsUpdate = true; }
// Lichtpunkte der Strassenlaternen (ein einziger Zeichenaufruf)
const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,190,1)'); r.addColorStop(.25, 'rgba(255,210,120,.65)'); r.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const lampGlow = (() => {
  const pos = new Float32Array(LAMPPOS.length * 3); LAMPPOS.forEach(([x, y, z], i) => pos.set([x, y, z], i * 3));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const p = new T.Points(g, new T.PointsMaterial({ map: glowTex, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  p.visible = false; p.frustumCulled = false; scene.add(p); return p;
})();
// Regen: Linien wandern im Shader nach unten, die CPU rechnet nichts
const rain = (() => {
  const N = touch || store.low ? 700 : 1500, pos = new Float32Array(N * 6), tip = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const x = Math.random() * 60, y = Math.random() * 30, z = Math.random() * 60; pos.set([x, y, z, x, y, z], i * 6); tip[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tip', new T.BufferAttribute(tip, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, c: { value: new T.Vector3() }, col: { value: new T.Color(0xc8d4f0).convertLinearToSRGB() } },
    vertexShader: 'attribute float tip;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.x=c.x+mod(p.x-c.x,60.)-30.;p.z=c.z+mod(p.z-c.z,60.)-30.;p.y=c.y-12.+mod(p.y-t*24.,30.);p.y-=tip*1.1;p.x+=tip*.18;a=1.-tip*.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform vec3 col;varying float a;void main(){gl_FragColor=vec4(col,.7*a);}' });
  const r = new T.LineSegments(g, m); r.frustumCulled = false; r.visible = false; r.renderOrder = 5; scene.add(r); return r;
})();
const _c1 = new T.Color(), _c2 = new T.Color();
function setAmbience(tod, wet) {
  tod = TOD[tod] ? tod : 'abend'; wet = WETTERNAME[wet] != null ? wet : 'klar'; AMBI = { tod, wet };
  const A = TOD[tod], grey = tod === 'nacht' ? [.12, .13, .2] : [.42, .45, .55], gm = wet === 'regen' ? .65 : wet === 'nebel' ? .5 : 0;
  const mixc = (c, k = gm) => new T.Vector3(c[0] + (grey[0] - c[0]) * k, c[1] + (grey[1] - c[1]) * k, c[2] + (grey[2] - c[2]) * k);
  const u = sky.material.uniforms; u.top.value = mixc(A.top); u.mid.value = mixc(A.mid); u.hor.value = mixc(A.hor, wet === 'nebel' ? .75 : gm); u.night.value = A.night * (wet === 'klar' ? 1 : .15); u.sunVis.value = wet === 'klar' ? 1 : 0;
  SUN.set(...A.sun).normalize();
  sun.color.set(A.sunC); sun.intensity = A.sunI * (wet === 'klar' ? 1 : wet === 'regen' ? .3 : .5);
  hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); hemi.intensity = A.hemi[2] * (wet === 'regen' ? .78 : wet === 'nebel' ? .9 : 1);
  _c1.set(A.fog); _c2.setRGB(...grey); scene.fog.color.copy(_c1).lerp(_c2, wet === 'nebel' ? .45 : gm * .8);
  const near = store.low ? 70 : 90, far = store.low ? 230 : 330;
  if (wet === 'nebel') { scene.fog.near = 12; scene.fog.far = store.low ? 110 : 140; } else if (wet === 'regen') { scene.fog.near = near * .6; scene.fog.far = far * .7; } else { scene.fog.near = near; scene.fog.far = far; }
  if (clouds[0]) clouds[0].material.emissive.set(A.cloud).lerp(_c2.setRGB(...grey).multiplyScalar(.5), gm);
  const nt = A.night;
  if (WALLM) WALLM.emissive.setRGB(nt * .95, nt * .85, nt * .6);
  if (SHOPM) SHOPM.emissive.setRGB(nt * .55, nt * .5, nt * .45);
  lampGlow.visible = !!nt || (wet !== 'klar' && tod !== 'tag');
  rain.visible = wet === 'regen';
  lamp.visible = true;
  if (ENG && ENG.rain) ENG.rain.g.gain.setTargetAtTime(wet === 'regen' ? .07 : 0, AC.currentTime, .5);
}
function ambiTick(dt) {
  if (rain.visible) { rain.material.uniforms.t.value = time; rain.material.uniforms.c.value.copy(cam.position); }
}

/* ---------------- Eigene Figur, Taler-Shop, Lackierung ---------------- */
const LOOK0 = { skin: 0xe8b48c, hair: 0x8f8a86, hs: 'short', coat: 'senf', hat: 'hut', lupe: 'gold', glasses: 0, paint: 'pink' };
const SHOP = {
  coat: [['senf', 'Senfgelb', 0xd39a2e, 0], ['beige', 'Beige', 0xc9a36b, 0], ['grau', 'Grau', 0x8a8aa0, 0], ['rot', 'Rot', 0xd8434f, 15], ['blau', 'Blau', 0x3d6fd8, 15], ['gruen', 'Grün', 0x3fae6a, 15], ['violett', 'Violett', 0x8a5ad8, 15], ['pink', 'Pink', 0xff5fa2, 20], ['nacht', 'Nachtblau', 0x2a2450, 20], ['gold', 'Gold', 0xe0b030, 40]],
  hat: [['hut', 'Detektivhut', 0x3f8796, 0], ['ohne', 'Ohne Hut', 0, 0], ['muetze', 'Schirmmütze', 0x23d5ff, 20], ['beret', 'Béret', 0xd8434f, 25], ['stroh', 'Strohhut', 0xe8c878, 25], ['zylinder', 'Zylinder', 0x1b1036, 40], ['krone', 'Goldene Krone', 0xffc53d, -1]],
  lupe: [['gold', 'Gold', 0xffc53d, 0], ['silber', 'Silber', 0xd8d8e8, 10], ['rosa', 'Rosa', 0xff8fb1, 10], ['tuerkis', 'Türkis', 0x23d5ff, 10], ['mint', 'Mint', 0x5ee38a, 10]],
  paint: [['pink', 'Pink', 0xff5fa2, 0], ['tuerkis', 'Türkis', 0x23d5ff, 25], ['gold', 'Gold', 0xffc53d, 25], ['violett', 'Violett', 0x8a5ad8, 25], ['mint', 'Mint', 0x5ee38a, 25], ['nacht', 'Nachtblau', 0x2a2450, 30]]
};
const HAIRSTYLES = [['short', 'Kurz'], ['long', 'Lang'], ['bun', 'Dutt'], ['pony', 'Zopf'], ['afro', 'Locken'], ['bald', 'Glatze']];
const SECRET = 'LUPENBLICK';
const shopItem = (k, id) => SHOP[k].find(x => x[0] === id) || SHOP[k][0];
function lookOf(p) {
  if (p && p.look && (p.lookV || 0) < 2) { const old = { skin: 0xf1c09a, hair: 0x3a2414, coat: 'beige', glasses: 1 }; for (const k in old) if (p.look[k] === old[k]) delete p.look[k]; p.lookV = 2; try { save(); } catch (e) {} }
  return Object.assign({}, LOOK0, (p && p.look) || {});
}
function owns(p, k, id) { const it = shopItem(k, id); if (it[3] === 0) return true; if (it[3] < 0) return goldCount(p) >= SECRET.length; return !!(p && p.owned && p.owned.includes(k + ':' + id)); }
function heroOpts(lk) {
  const h = shopItem('hat', lk.hat);
  return { top: shopItem('coat', lk.coat)[2], coat: true, hero: true, hat: lk.hat === 'ohne' ? 0 : h[2], hatType: lk.hat, accent: lk.hat === 'krone' ? 0xff5fa2 : 0, band: 0xb8452e, vest: 0x2c4a3e, book: 0x8e2a2e, lupe: true, lupeC: shopItem('lupe', lk.lupe)[2], glasses: !!lk.glasses,
    hair: lk.hair, hs: lk.hs, skin: lk.skin, pants: 0x2f4a4c, shoes: 0x7a4a26, shadow: true };
}
function applyLook(lk) {
  const n = person(heroOpts(lk || lookOf(prof())));
  hero.remove(...hero.children); n.children.slice().forEach(c => hero.add(c)); hero.userData = n.userData;
  paintCabrio(shopItem('paint', (lk || lookOf(prof())).paint)[2]);
}
const CABRIO = vehicles.find(v => v.type === 'auto' && Math.hypot(v.home[0] - 12, v.home[1] - 77.2) < 1);
if (CABRIO) CABRIO.paint = 0xff5fa2;
function paintCabrio(col) {
  if (!CABRIO || CABRIO.paint === col) return;
  const pairs = [[new T.Color(CABRIO.paint), new T.Color(col)], [new T.Color(shade(CABRIO.paint, 1.08)), new T.Color(shade(col, 1.08))], [new T.Color(shade(CABRIO.paint, .85)), new T.Color(shade(col, .85))]];
  CABRIO.root.traverse(o => { const c = o.isMesh && o.geometry.attributes.color; if (!c) return; const a = c.array;
    for (let i = 0; i < a.length; i += 3) for (const [f, t] of pairs) if (Math.abs(a[i] - f.r) < .01 && Math.abs(a[i + 1] - f.g) < .01 && Math.abs(a[i + 2] - f.b) < .01) { a[i] = t.r; a[i + 1] = t.g; a[i + 2] = t.b; break; }
    c.needsUpdate = true; });
  CABRIO.paint = col;
}

/* ---------------- Detektiv-Büro am Strand ---------------- */
const OFFICE = (() => {
  let best = null;
  for (let r = 0; r < 40 && !best; r += 2) for (let a = 0; a < 16 && !best; a++) {
    const x = -24 + Math.cos(a * .39) * r, z = 84 + Math.sin(a * .39) * r * .5; let ok = Math.abs(x - 20) > 12 && Math.hypot(x - 40, z - 88) > 12;
    for (let dx = -5; dx <= 5 && ok; dx += 1) for (let dz = -6; dz <= 4 && ok; dz += 1) if (cellAt(x + dx, z + dz) !== 0) ok = false;
    if (ok && !solidHit(x, z, 5.5) && !vehicles.some(v => Math.hypot(v.home[0] - x, v.home[1] - z) < 7)) best = { x, z };
  }
  best = best || { x: -24, z: 84 };
  const { x, z } = best, b = B();
  b.box(7, 3.2, 5, 0xf3e3c8, 0, 1.6, 0).box(7.6, .28, 5.6, 0x5a3a24, 0, 3.34, 0).box(7.2, .35, 5.2, 0x8a5a3a, 0, .18, 0)
    .box(1.2, 2.2, .1, 0x7a4a2a, 0, 1.1, -2.55).sph(.06, 0xffc53d, .4, 1.1, -2.62)
    .box(1.7, 1.1, .08, 0x9fe8ff, -2.2, 1.8, -2.55).box(1.7, 1.1, .08, 0x9fe8ff, 2.2, 1.8, -2.55).box(1.9, .12, .2, 0xffffff, -2.2, 1.2, -2.6).box(1.9, .12, .2, 0xffffff, 2.2, 1.2, -2.6)
    .box(7.4, .12, 1.2, 0xff5fa2, 0, 2.85, -3.05, -.35, 0, 0).box(7.4, .12, .3, 0xffffff, 0, 2.7, -3.55)
    .box(.12, 1.3, .12, 0x2a1b4a, -2.4, 4, -2.2).box(.12, 1.3, .12, 0x2a1b4a, 2.4, 4, -2.2)
    .tor(.55, .1, 0xffc53d, 2.9, 3.9, .6, 0, 0, 0, 20).cyl(.08, .08, 1, 0x5a3a24, 3.4, 3.3, .6, 0, 0, .7, 6)
    .box(1.6, .5, .8, 0x8a5a3a, -4.6, .25, -1).box(.3, .9, .3, 0x2a1b4a, 4.4, .45, -2.2).cyl(.35, .35, .1, 0xffc53d, 4.4, .95, -2.2, 0, 0, 0, 10);
  const m = b.mesh(); m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  const sg = new T.Mesh(new T.PlaneGeometry(5.4, 1.35), new T.MeshBasicMaterial({ map: signTex('DETEKTIV-BÜRO', '#23d5ff') })); sg.position.set(x, 4.35, z - 2.3); sg.rotation.y = Math.PI; scene.add(sg);
  const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: 0xff5fa2 })); ring.position.set(x, .12, z - 3.9); ring.scale.setScalar(.8); scene.add(ring);
  solids.push({ x0: x - 3.6, x1: x + 3.6, z0: z - 2.6, z1: z + 2.6, h: 3.5 });
  return { x, z, dx: x, dz: z - 3.9, ring };
})();
const nearOffice = () => !ST.veh && !ST.para && ST.mode === 'play' && Math.hypot(ST.px - OFFICE.dx, ST.pz - OFFICE.dz) < 2.4;

function goldCount(p) { return p && p.gold ? p.gold.filter(Boolean).length : 0; }
let buroFrom = null;
function openBuero(from) {
  const p = prof(); if (!p) return;
  buroFrom = from || (ST.mode === 'play' ? 'play' : 'cases'); ST.paused = true; stopSpeak();
  $('#boWho').textContent = 'Pinnwand von ' + p.name; $('#boTaler').textContent = taler() + ' Taler';
  const vis = visCases();
  $('#boPin').innerHTML = vis.map((i, n) => { const f = D.faelle[i], st = p.stars[i] || 0, rot = ((i * 37) % 9 - 4) * .9;
    return '<div class="note' + (st ? ' done' : '') + '" style="--r:' + rot + 'deg"><i class="pinH"></i><span class="n">' + (f.frei ? 'ZUSATZAKTE' : 'FALL ' + (n + 1)) + '</span><b>' + esc(f.titel) + '</b><span class="st">' + (st ? '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i>' : 'offen') + '</span>' + (st ? '<span class="stamp">GELÖST</span>' : '') + (p.gold && p.gold[i] ? '<span class="gl">' + SECRET[i] + '</span>' : '') + '</div>'; }).join('') + '<svg class="thread" id="boThread"></svg>';
  const g = goldCount(p);
  $('#boGold').innerHTML = SECRET.split('').map((c, i) => '<span class="' + (p.gold && p.gold[i] ? 'on' : '') + '">' + (p.gold && p.gold[i] ? c : '?') + '</span>').join('');
  $('#boGoldInfo').textContent = g >= SECRET.length ? 'Lösungswort geknackt! Die goldene Krone wartet in der Garderobe.' : 'In den ersten zehn Akten ist je ein goldener Buchstabe versteckt. ' + g + ' von ' + SECRET.length + ' gefunden.';
  $('#hud').classList.remove('on'); showScreen('sBuero'); sWin();
  requestAnimationFrame(() => { const box = $('#boPin').getBoundingClientRect(), pts = [...document.querySelectorAll('#boPin .note.done .pinH')].map(e => { const r = e.getBoundingClientRect(); return (r.left - box.left + r.width / 2) + ',' + (r.top - box.top + r.height / 2); });
    $('#boThread').innerHTML = pts.length > 1 ? '<polyline points="' + pts.join(' ') + '" />' : ''; });
}
$('#boBack').onclick = () => { if (buroFrom === 'play') { $('#hud').classList.add('on'); showScreen(null); ST.paused = false; last = performance.now(); } else openCases(); };
$('#boLook').onclick = () => openLook();
$('#bBuero').onclick = () => openBuero('cases');

let lookTry = null, lookSave = null;
function openLook() {
  const p = prof(); if (!p) return;
  if (ST.veh && ST.mode !== 'play') leaveVeh(true);
  if (ST.veh) { toast('Steig zuerst aus.'); return; }
  lookTry = lookOf(p); lookSave = { x: hero.position.x, z: hero.position.z, r: hero.rotation.y };
  if (hero.parent !== scene) scene.add(hero);
  hero.visible = true; hero.position.set(OFFICE.dx, 0, OFFICE.dz - 1.2); hero.rotation.set(0, Math.PI, 0); posePerson(hero, 'stand'); animPerson(hero, 0, 0);
  lookCam(); lookDraw(); showScreen('sLook');
}
function lookCam() {
  const port = innerWidth < innerHeight, hx = OFFICE.dx, hz = OFFICE.dz - 1.2;
  camOv = port ? { p: [hx + 1.4, 2.1, hz - 5.6], l: [hx + .15, -.55, hz] } : { p: [hx, 1.6, hz - 4.4], l: [hx - 1.25, 1.05, hz] };
}
addEventListener('resize', () => { if ($('#sLook').classList.contains('on')) lookCam(); });
function lookDraw() {
  const p = prof(), lk = lookTry, sw = (k, id, col, on, lock, price, nm) => '<button class="sw' + (on ? ' on' : '') + (lock ? ' lock' : '') + '" data-k="' + k + '" data-v="' + id + '" title="' + esc(nm) + '" style="--c:#' + col.toString(16).padStart(6, '0') + '">' + (lock ? '<small>' + (price < 0 ? '?' : price) + '</small>' : '') + '</button>';
  const sec = (t, html) => '<div class="lkS"><div class="mut small">' + t + '</div><div class="lkR">' + html + '</div></div>';
  const shopRow = k => SHOP[k].map(([id, nm, col, pr]) => sw(k, id, col || 0x3a2a6e, lk[k] === id, !owns(p, k, id), pr, nm)).join('');
  const it = (k) => { const x = shopItem(k, lk[k]); return x[1]; };
  let buy = '';
  for (const k of ['coat', 'hat', 'lupe', 'paint']) if (!owns(p, k, lk[k])) { const x = shopItem(k, lk[k]); buy = x[3] < 0 ? '<div class="lkBuy">Die goldene Krone gibt es nur für das Lösungswort aus den goldenen Buchstaben.</div>' : '<div class="lkBuy">' + esc(x[1]) + ' anprobiert. <button id="lkBuy" data-k="' + k + '"' + (taler() < x[3] ? ' disabled' : '') + '>Kaufen für ' + x[3] + ' Taler</button>' + (taler() < x[3] ? '<span class="small"> Du hast ' + taler() + ' Taler.</span>' : '') + '</div>'; break; }
  $('#lkBody').innerHTML = '<div class="row" style="justify-content:space-between"><h2>Garderobe</h2><span class="talerTag">' + taler() + ' Taler</span></div>' + buy +
    sec('HAUT', SKINS.map(c => sw('skin', c, c, lk.skin === c)).join('')) +
    sec('HAARFARBE', HAIRS.map(c => sw('hair', c, c, lk.hair === c)).join('')) +
    sec('FRISUR', HAIRSTYLES.map(([id, nm]) => '<button class="chip' + (lk.hs === id ? ' on' : '') + '" data-k="hs" data-v="' + id + '">' + nm + '</button>').join('')) +
    sec('MANTEL · ' + it('coat'), shopRow('coat')) + sec('HUT · ' + it('hat'), shopRow('hat')) + sec('LUPE · ' + it('lupe'), shopRow('lupe')) +
    sec('BRILLE', '<button class="chip' + (lk.glasses ? ' on' : '') + '" data-k="glasses" data-v="1">Mit Brille</button><button class="chip' + (!lk.glasses ? ' on' : '') + '" data-k="glasses" data-v="0">Ohne</button>') +
    sec('CABRIO-LACK · ' + it('paint'), shopRow('paint')) +
    '<div class="row"><button id="lkOk">Fertig</button></div>';
}
$('#lkBody').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, p = prof();
  if (b.id === 'lkBuy') {
    const x = shopItem(k, lookTry[k]); if (taler() < x[3]) return;
    addTaler(-x[3]); p.owned = p.owned || []; p.owned.push(k + ':' + x[0]); sWin(); toast(x[1] + ' gehört jetzt dir!', '', '#ffc53d');
  } else {
    let v = b.dataset.v; if (k === 'skin' || k === 'hair') v = +v; if (k === 'glasses') v = +v;
    lookTry[k] = v; tone(700, .06, 'triangle');
  }
  const keep = {}; for (const kk of ['coat', 'hat', 'lupe', 'paint']) if (owns(p, kk, lookTry[kk])) keep[kk] = lookTry[kk];
  p.look = Object.assign(lookOf(p), { skin: lookTry.skin, hair: lookTry.hair, hs: lookTry.hs, glasses: lookTry.glasses }, keep); save();
  applyLook(lookTry); animPerson(hero, 0, 0); hero.visible = true; lookDraw();
  if (k === 'paint' && CABRIO) { camOv = { p: [CABRIO.x + 4, 2.6, CABRIO.z - 5], l: [CABRIO.x, .8, CABRIO.z] }; clearTimeout(lookDraw.t); lookDraw.t = setTimeout(lookCam, 2200); }
};
$('#lkBody').addEventListener('click', e => { if (e.target.id === 'lkOk') closeLook(); });
function closeLook() {
  const p = prof(); applyLook(lookOf(p)); camOv = null;
  if (buroFrom === 'play') { scene.add(hero); hero.position.set(ST.px, 0, ST.pz); hero.rotation.set(0, ST.heading, 0); posePerson(hero, 'stand'); animPerson(hero, 0, 0); }
  openBuero(buroFrom);
}
function lookTick(dt) { if ($('#sLook').classList.contains('on')) hero.rotation.y = Math.PI + Math.sin(time * .6) * .7; }

/* ---------------- Goldene Buchstaben ---------------- */
let goldL = null;
function goldSprite(ch) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 120); r.addColorStop(0, '#fff6c0'); r.addColorStop(.55, '#ffc53d'); r.addColorStop(1, '#b07818');
  g.fillStyle = 'rgba(255,220,120,.35)'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.fillStyle = r; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#8a5a10'; g.stroke();
  g.font = "150px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7a4a08'; g.fillText(ch, 131, 142); g.fillStyle = '#fffbe6'; g.fillText(ch, 128, 136);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true })); s.scale.set(2.2, 2.2, 1); return s;
}
function placeGold(i, f) {
  removeGold(); const p = prof(); if (!p || i >= SECRET.length || (p.gold && p.gold[i])) return;
  const reg = REGIONS[f.typ] || REGIONS.N; let spot = null;
  for (let k = 0; k < 30 && !spot; k++) { const s = freeSpots(1, 10, 0, reg)[0]; if (s && clues.every(c => Math.hypot(c.position.x - s.x, c.position.z - s.z) > 16) && Math.hypot(s.x - ST.px, s.z - ST.pz) > 40) spot = s; }
  if (!spot) return;
  goldL = goldSprite(SECRET[i]); goldL.position.set(spot.x, 1.7, spot.z); goldL.userData = { i, t: 0 }; scene.add(goldL);
}
function removeGold() { if (goldL) { scene.remove(goldL); goldL.material.map.dispose(); goldL = null; } }
function goldTick(dt) {
  if (!goldL) return; const u = goldL.userData; u.t += dt; goldL.position.y = 1.7 + Math.sin(u.t * 2.2) * .25; goldL.material.rotation = Math.sin(u.t * 1.3) * .15;
  if (ST.mode !== 'play' || ST.paused || ST.py > 3) return;
  if (Math.hypot(goldL.position.x - ST.px, goldL.position.z - ST.pz) < (ST.veh ? 3.4 : 2.2)) {
    const p = prof(); p.gold = p.gold || []; p.gold[u.i] = 1; save(); const ch = SECRET[u.i]; removeGold(); addTaler(15);
    [784, 988, 1175, 1568].forEach((f, k) => tone(f, .3, 'sine', .07, k * .09));
    const g = goldCount(p); toast('Goldener Buchstabe «' + ch + '»!', g >= SECRET.length ? 'Lösungswort geknackt: ' + SECRET + '! Im Detektiv-Büro wartet eine Krone.' : '+15 Taler. Schau im Detektiv-Büro nach dem Lösungswort (' + g + '/' + SECRET.length + ').', '#ffc53d');
  }
}

/* ---------------- Der Wortdieb im Finale ---------------- */
let thief = null;
function spawnThief() {
  removeThief();
  const m = person({ top: 0x1b1036, stripe: 0xf6efe6, pants: 0x2a2450, skin: 0xe8b48c, hs: 'cap', capC: 0x1b1036, glasses: true, shoes: 0xff5fa2, bag: 0x8a5ad8, shadow: true });
  const tag = cardSprite('Wortdieb', '#2a1b4a', '#ff3355'); tag.position.y = 3.3; tag.scale.set(3.8, 1.34, 1); m.add(tag);
  scene.add(m); thief = { m, x: 0, z: 0, h: 0, bag: [], cd: 18, stuck: 0, gone: 0, tx: null, tz: null, spd: 0 };
  thiefRespawn(60);
}
function removeThief() { if (thief) { scene.remove(thief.m); thief = null; } }
function thiefRespawn(minD) {
  const t = thief; for (let k = 0; k < 40; k++) { const s = freeSpots(1, 8, 0, ['', ST.px, ST.pz, minD + 50])[0]; if (s && Math.hypot(s.x - ST.px, s.z - ST.pz) > minD) { t.x = s.x; t.z = s.z; break; } }
  t.m.position.set(t.x, 0, t.z); t.m.visible = true; t.gone = 0; t.stuck = 0;
}
function thiefSteal(c) {
  const t = thief, d = c.userData.data; if (ST.guide && ST.guide.c === c) ST.guide = null;
  removeClue(c); c.userData.sp.material.map.dispose(); t.bag.push(d); t.cd = 24; noiseHit(1800, .25, .1);
  toast('Der Wortdieb hat «' + (d.word || '?') + '» geklaut!', 'Fang ihn, dann gibt er das Wort zurück. Auf der Karte ist er rot.', '#ff7a9a');
}
function thiefCaught() {
  const t = thief, n = t.bag.length;
  t.bag.forEach(d => { const s = freeSpots(1, 6, 0, ['', t.x, t.z, 16])[0] || { x: t.x + 3, z: t.z }; addClue(s.x, s.z, d, d.word); });
  t.bag = []; L.thief = (L.thief || 0) + 1; addTaler(5); sWin();
  toast('Wortdieb erwischt!', n ? '«Schon gut, schon gut!» Er gibt ' + (n === 1 ? 'ein Wort' : n + ' Wörter') + ' zurück. +5 Taler.' : '«Ich habe doch noch gar nichts genommen!» +5 Taler.', '#5ee38a');
  t.m.visible = false; t.gone = 20; t.cd = 22;
}
function thiefTick(dt) {
  const t = thief; if (!t) return;
  if (!L || L.phase !== 'search') { removeThief(); return; }
  if (ST.paused) return;
  if (t.gone > 0) { t.gone -= dt; if (t.gone <= 0) thiefRespawn(70); return; }
  const dp = Math.hypot(ST.px - t.x, ST.pz - t.z);
  if (dp < (ST.veh ? 3.4 : 2) && !(ST.py > 3)) { thiefCaught(); return; }
  t.cd -= dt; let tx = null, tz = null, sp = 0;
  if (dp < 13) { tx = t.x + (t.x - ST.px); tz = t.z + (t.z - ST.pz); sp = 7.4; }
  else if (t.cd <= 0 && t.bag.length < 3) {
    let bc = null, bd = 1e9; for (const c of clues) { if (Math.hypot(c.position.x - ST.px, c.position.z - ST.pz) < 12) continue; const d = Math.hypot(c.position.x - t.x, c.position.z - t.z); if (d < bd) { bd = d; bc = c; } }
    if (bc) { tx = bc.position.x; tz = bc.position.z; sp = 6; if (bd < 1.6) { thiefSteal(bc); return; } if (bd > 140 && t.stuck <= 0) { const s = freeSpots(1, 6, 0, ['', tx, tz, 25])[0]; if (s) { t.x = s.x; t.z = s.z; } } }
  } else if (dp > 120) { tx = ST.px; tz = ST.pz; sp = 5; }
  if (tx != null) {
    const a0 = Math.atan2(tx - t.x, tz - t.z); let moved = false;
    for (const da of [0, .6, -.6, 1.2, -1.2, 2, -2]) { const a = a0 + da, o = { x: t.x, z: t.z }; if (!moveCircle(o, Math.sin(a) * sp * dt, Math.cos(a) * sp * dt, .5, false)) { t.x = o.x; t.z = o.z; t.h = a; moved = true; break; } }
    if (!moved) { t.stuck += dt; if (t.stuck > 2.5) { const s = freeSpots(1, 6, 0, ['', tx, tz, 20])[0]; if (s && Math.hypot(s.x - ST.px, s.z - ST.pz) > 15) { t.x = s.x; t.z = s.z; } t.stuck = 0; } } else t.stuck = Math.max(0, t.stuck - dt);
    t.spd = moved ? sp : 0;
  } else t.spd = 0;
  t.m.position.set(t.x, 0, t.z); t.m.rotation.y += angDiff(t.h, t.m.rotation.y) * Math.min(1, dt * 8); animPerson(t.m, t.spd, dt);
}

/* ---------------- Comic-Zwischenszenen mit Erzählstimme ---------------- */
function snap(p, l, w = 640, h = 420) {
  camOv = { p, l }; placeCamera(0); ambiTick(0); R.render(scene, cam);
  const src = R.domElement, c = document.createElement('canvas'); c.width = w; c.height = h;
  const sa = src.width / src.height, da = w / h; let sw = src.width, sh = src.height, sx = 0, sy = 0;
  if (sa > da) { sw = sh * da; sx = (src.width - sw) / 2; } else { sh = sw / da; sy = (src.height - sh) / 2; }
  c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, w, h); camOv = null;
  try { return c.toDataURL('image/jpeg', .82); } catch (e) { return ''; }
}
let comicTok = 0;
function playComic(panels, title, done, btn) {
  const tok = ++comicTok; ST.paused = true;
  $('#cmTitle').textContent = title;
  $('#cmPage').className = 'page n' + panels.length;
  $('#cmPage').innerHTML = panels.map((p, k) => '<figure class="pan" style="--r:' + [-1.2, .8, -.5][k % 3] + 'deg"><img alt="" src="' + p.img + '">' + (p.art ? '<img class="art" alt="" src="figur.webp">' : '') + (p.fx ? '<span class="fx">' + esc(p.fx) + '</span>' : '') + '<figcaption>' + esc(p.text) + '</figcaption></figure>').join('');
  $('#cmGo').textContent = btn || 'Los geht\'s!'; $('#cmGo').style.visibility = 'hidden';
  const fin = () => { if (tok !== comicTok) return; comicTok++; stopSpeak(); done(); };
  $('#cmGo').onclick = fin; $('#cmSkip').onclick = fin;
  showScreen('sComic');
  const figs = [...document.querySelectorAll('#cmPage .pan')], talk = store.tts || store.snd.sfx;
  (async () => {
    for (let k = 0; k < figs.length; k++) {
      if (tok !== comicTok) return; figs[k].classList.add('on'); tone(520 + k * 140, .08, 'triangle', .05);
      if (talk) { await speak(panels[k].text); await new Promise(r => setTimeout(r, 350)); } else await new Promise(r => setTimeout(r, 900));
    }
    if (tok === comicTok) { $('#cmGo').style.visibility = 'visible'; $('#cmGo').focus(); }
  })();
  setTimeout(() => { if (tok === comicTok) $('#cmGo').style.visibility = 'visible'; }, talk ? 9000 : 2600);
}
function viewOf(tx, ty, tz, d, y, a0) {
  for (const da of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1, 3.14]) { const a = a0 + da, x = tx + Math.sin(a) * d, z = tz + Math.cos(a) * d; if (camOccl(tx, ty, tz, x, y, z) >= 1 && !isWater(x, z) === !isWater(tx, tz)) return [x, y, z]; }
  return [tx + Math.sin(a0) * d, y + 4, tz + Math.cos(a0) * d];
}
function introComic(i, then) {
  const f = D.faelle[i]; if (!f.comic) return then();
  const reg = REGIONS[f.typ] || REGIONS.N, r = Math.min(reg[3], 160), po = POI[f.ort];
  const tmpP = f.boss ? person({ coat: true, top: 0x2a1b4a, hat: 0x111111, accent: 0xb26bff, skin: 0xe8b48c, glasses: true, pants: 0x1b1036 }) : citizen({ bag: null });
  const v2 = viewOf(po.x, 1.7, po.z, 7.5, 2.9, Math.atan2(ST.px - po.x, ST.pz - po.z));
  tmpP.position.set(po.x, 0, po.z); tmpP.rotation.y = Math.atan2(v2[0] - po.x, v2[2] - po.z); posePerson(tmpP, 'stand'); tmpP.userData.armR.rotation.x = -2.2; scene.add(tmpP);
  if (thief) { const ox = Math.cos(tmpP.rotation.y) * 1.8, oz = -Math.sin(tmpP.rotation.y) * 1.8; thief.m.position.set(po.x + ox, 0, po.z + oz); thief.m.rotation.y = tmpP.rotation.y; posePerson(thief.m, 'stand'); }
  const hz = hero.position.z, hx = hero.position.x;
  const panels = [
    { img: snap([reg[1] + r * .55, 30 + r * .22, reg[2] + r * .95], [reg[1], 4, reg[2]]), text: f.comic[0], fx: f.typ === 'X' ? 'KRACH!' : '' },
    { img: snap(v2, [po.x, 1.7, po.z]), text: f.comic[1], fx: thief ? 'PSST!' : '' },
    { img: (hero.visible = false, snap([hx - Math.sin(ST.heading) * 3, 3.2, hz - Math.cos(ST.heading) * 3], [hx + Math.sin(ST.heading) * 20, 2, hz + Math.cos(ST.heading) * 20])), text: f.comic[2], fx: 'LOS!', art: true }
  ];
  hero.visible = true; scene.remove(tmpP); if (thief) thief.m.position.set(thief.x, 0, thief.z);
  playComic(panels, f.titel, then);
}
function outroShot() {
  const f = L.f, t = npc || hero, x = t.position.x, z = t.position.z, dx = ST.px - x, dz = ST.pz - z, dl = Math.hypot(dx, dz) || 1;
  if (npc) { hero.position.set(x + dx / dl * 1.6, 0, z + dz / dl * 1.6); hero.rotation.y = Math.atan2(-dx, -dz); posePerson(hero, 'stand'); npc.rotation.y = Math.atan2(dx, dz); }
  const ox = -dz / dl, oz = dx / dl, cx = x + dx / dl * .8, cz = z + dz / dl * .8;
  return { img: snap(viewOf(cx, 1.5, cz, 5.2, 2.5, Math.atan2(ox, oz)), [cx, 1.5, cz]), text: f.ende, fx: f.boss ? 'ERWISCHT!' : 'GELÖST!', art: true };
}

setAmbience('abend', 'klar');

/* ---------------- Hauptschleife ---------------- */
let last = performance.now(), time = 0;
const camPos = new T.Vector3(), camTarget = new T.Vector3(), tmp = new T.Vector3();
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 70 : 58; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function camOccl(tx, ty, tz, x, y, z) {
  for (let i = 1; i <= 10; i++) { const f = i / 10, X = tx + (x - tx) * f, Y = ty + (y - ty) * f, Z = tz + (z - tz) * f; for (const s of solidsAt(X, Z)) if (X > s.x0 && X < s.x1 && Z > s.z0 && Z < s.z1 && Y < s.h + .5) return Math.max(.25, f - .12); }
  return 1;
}
function update(dt) {
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  ix += joy.x; iy += joy.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const no = nearOffice(), nv = !no && !ST.veh && !ST.para && nearVeh(), nt = !ST.veh && !nv && !ST.para && nearTraffic(), np = !ST.veh && !nv && !nt && nearPed();
  if (np && !touch) $('#carHint').textContent = 'Passant: F drücken, um nach dem Weg zum nächsten Wort zu fragen';
  if (ST.guide) { ST.guide.t -= dt; if (ST.guide.t <= 0 || !clues.includes(ST.guide.c)) ST.guide = null; }
  const AIR = ST.veh && ST.veh.cfg.air;
  $('#bUp').style.display = touch && AIR ? 'block' : 'none';
  if (nv && !touch) $('#carHint').textContent = nv.cfg.name + ': F drücken zum ' + (nv.cfg.verb === 'einsteigen' ? 'Einsteigen' : 'Aufsteigen');
  if (nt && !touch) $('#carHint').textContent = nt.cfg.name + ': F drücken zum Ausleihen (' + BORROW[nt.type] + ' Taler)';
  if (no && !touch) $('#carHint').textContent = 'Detektiv-Büro: F drücken zum Eintreten';
  $('#carHint').style.display = (no || nv || nt || np) && !touch ? 'block' : 'none';
  $('#bCar').style.display = touch && (no || nv || nt || np || ST.veh) ? 'block' : 'none'; $('#bCar').textContent = ST.veh ? (AIR && (ST.veh.y > 2.5 || roofAt(ST.veh.x, ST.veh.z) > .5) ? 'SPRINGEN' : 'RAUS') : no ? 'BÜRO' : nv ? nv.cfg.btn : nt ? 'AUSLEIHEN' : np ? 'FRAGEN' : '';

  if (ST.crashT > 0) ST.crashT -= dt;
  if (ST.stun > 0) { ST.stun -= dt; ix = iy = 0; }
  $('#bRun').textContent = AIR || ST.para ? 'RUNTER' : ST.veh ? 'BREMSE' : 'RENNEN';
  const upK = keys.Space || keys.KeyE || upBtn ? 1 : 0, dnK = keys.ShiftLeft || keys.ShiftRight || keys.KeyQ || runBtn ? 1 : 0;
  if (ST.para) paraUpdate(dt, ix, iy, dnK);
  else if (ST.veh && ST.veh.cfg.water) {
    let gas = iy, st = ix;
    if (mouse.down && ST.stun <= 0) { if (mouse.btn === 0) gas = Math.max(gas, 1); if (mouse.btn === 2) gas = Math.min(gas, -1); st = Math.max(-1, Math.min(1, st + mouse.steer)); }
    else if (camTouch) st = Math.max(-1, Math.min(1, st + mouse.steer));
    boatUpdate(ST.veh, dt, st, gas, (keys.Space || runBtn) && ST.stun <= 0);
  } else if (AIR) {
    let gas = iy, st = ix;
    if (mouse.down && ST.stun <= 0) { if (mouse.btn === 0) gas = Math.max(gas, 1); if (mouse.btn === 2) gas = Math.min(gas, -1); st = Math.max(-1, Math.min(1, st + mouse.steer)); }
    else if (camTouch) st = Math.max(-1, Math.min(1, st + mouse.steer));
    flyUpdate(ST.veh, dt, st, gas, upK, dnK);
  } else if (ST.veh) {
    const v = ST.veh, c = v.cfg, car = v.type === 'auto';
    let gas = iy, st = ix;
    if (mouse.down && ST.stun <= 0) { if (mouse.btn === 0) gas = Math.max(gas, 1); if (mouse.btn === 2) gas = Math.min(gas, -1); st = Math.max(-1, Math.min(1, st + mouse.steer)); }
    else if (camTouch && ST.stun <= 0) st = Math.max(-1, Math.min(1, st + mouse.steer));
    const hb = (keys.Space || runBtn) && ST.stun <= 0;
    // Lenken (beim Driften stärker)
    const fwd0 = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h), spd = Math.abs(fwd0);
    v.h -= st * dt * c.steer * Math.min(1, spd / (car ? 6 : 3)) * Math.sign(fwd0 || 1) * (v.slip > 3 ? 1.3 : hb ? 1.2 : 1);
    const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
    let vf = v.vx * fx + v.vz * fz, vl = v.vx * rx + v.vz * rz;
    // Gas, Bremse, Rückwärts, Ausrollen, Handbremse
    if (gas > 0) vf += (vf < -.5 ? c.brk : c.acc) * gas * dt;
    else if (gas < 0) vf += (vf > .5 ? c.brk : c.acc * .6) * gas * dt;
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), (car ? 8 : 5) * dt);
    if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (car ? 9 : 10) * dt);
    vf = Math.max(-c.rev, Math.min(c.max, vf));
    const grip = hb && Math.abs(vf) > 5 ? (car ? 2.0 : 3.0) : (car && Math.abs(vf) > c.max * .75 && Math.abs(st) > .8 ? 4 : 10);
    vl *= Math.exp(-grip * dt);
    v.vx = fx * vf + rx * vl; v.vz = fz * vf + rz * vl; v.speed = vf; v.slip = Math.abs(vl);
    const o = { x: v.x, z: v.z }; lastHit = null;
    if (moveCircle(o, v.vx * dt, v.vz * dt, c.r, true)) {
      const imp = Math.hypot(v.vx, v.vz);
      if (lastHit && traffic.includes(lastHit) && imp > 5) accident(lastHit);
      else if (imp > 6) { tone(120, .12, 'square', .04); noiseHit(250, .25, .12, 'lowpass'); }
      v.vx *= -.25; v.vz *= -.25; v.speed *= -.25;
    }
    driftFx(v, dt, v.slip);
    v.x = o.x; v.z = o.z; ST.px = o.x; ST.pz = o.z; ST.heading = v.h;
    const vdir = Math.hypot(v.vx, v.vz) > 3 && v.speed > 0 ? v.h + angDiff(Math.atan2(v.vx, v.vz), v.h) * .55 : v.h;
    ST.yaw += angDiff(vdir, ST.yaw) * Math.min(1, dt * 7);
    ST.speed = Math.abs(v.speed); placeVeh(v);
    v.wheels.forEach(w => w.rotation.x += v.speed * dt / w.userData.r);
    if (!car) {
      v.lean.rotation.z += (st * Math.min(1, Math.abs(v.speed) / 8) * .3 - v.lean.rotation.z) * Math.min(1, dt * 6);
      if (c.pose === 'pedal') { if (gas > .1 || v.type === 'ebike') v.ph += Math.max(0, v.speed) * dt * 1.1; posePerson(hero, 'pedal', v.ph); }
    }
  } else {
    // Panzersteuerung: vor/zurück entlang der Blickrichtung, links/rechts dreht die Figur
    ST.heading -= ix * dt * 2.8;
    const run = keys.ShiftLeft || keys.ShiftRight || runBtn, ml = Math.abs(iy);
    const sp = (iy < 0 ? 5 : run ? 13 : 7.5) * Math.min(1, ml);
    if (ml > .05) { const dir = Math.sign(iy), o = { x: ST.px, z: ST.pz }; moveCircle(o, Math.sin(ST.heading) * sp * dir * dt, Math.cos(ST.heading) * sp * dir * dt, .55, true); ST.px = o.x; ST.pz = o.z; }
    ST.yaw = ST.heading;
    ST.speed = ml > .05 ? sp : 0;
    animPerson(hero, ST.speed, dt);
    const stp = Math.floor(hero.userData.ph / Math.PI); if (ST.speed > 0 && stp !== hero.userData.step) sStep(ST.pz > 72.5 && ST.pz < 80.5 ? false : ST.pz > 72.5); hero.userData.step = stp;
    ST.py = 0; hero.position.set(ST.px, 0, ST.pz); hero.rotation.y = ST.heading;
    hero.rotation.z = ST.stun > 0 ? Math.sin(ST.stun * 18) * .18 * ST.stun : 0;
  }
  hero.visible = !ST.fp && (!ST.veh || ST.veh.showRider);

  // Spuren
  const pr = ST.veh ? ST.veh.cfg.hit : 2.3;
  if (!(ST.py > 3)) for (const c of clues) { const dd = Math.hypot(c.position.x - ST.px, c.position.z - ST.pz); if (c.userData.skip) { if (dd > pr + 4) c.userData.skip = false; continue; } if (dd < pr) { if (ST.veh) ST.veh.speed *= .3; collect(c); break; } }
  if (L && L.phase === 'witness' && npc && !(ST.py > 3) && Math.hypot(npc.position.x - ST.px, npc.position.z - ST.pz) < (ST.veh ? 5 : 3.5)) { L.phase = 'talk'; if (ST.veh) ST.veh.speed = 0; openWitness(); }
}
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

function animateWorld(dt) {
  time += dt;
  const p = waterGeo.attributes.position, a = p.array;
  for (let i = 0; i < a.length; i += 3) a[i + 1] = wBase[i + 1] + Math.sin(wBase[i] * .08 + time * 1.3) * .35 + Math.cos(wBase[i + 2] * .11 + time * .9) * .3;
  p.needsUpdate = true;
  if (frameN % 12 === 0 && ST.mode === 'play') clues.map(c => [c, (c.position.x - ST.px) ** 2 + (c.position.z - ST.pz) ** 2]).sort((a, b) => a[1] - b[1]).forEach(([c], i) => { c.userData.sp.visible = i < 8 || (ST.guide && ST.guide.c === c); });
  clues.forEach(c => { const u = c.userData; u.t += dt; u.sp.position.y = 2.7 + Math.sin(u.t * 2) * .25; const dk = Math.min(3, Math.max(1, cam.position.distanceTo(c.position) / 30)); u.sp.scale.set(5.4 * dk, 1.9 * dk, 1); u.ring.scale.setScalar(1 + Math.sin(u.t * 3) * .08); if (u.wet) c.position.y = .35 + Math.sin(u.t * 1.7) * .2; });
  gulls.forEach(g => { const u = g.userData; u.a += dt * u.s; g.position.set(u.cx + Math.cos(u.a) * u.r, u.h + Math.sin(u.a * 3) * 1.5, u.cz + Math.sin(u.a) * u.r); g.rotation.y = -u.a; const f = Math.sin(time * 6 + u.r) * .5; u.w1.rotation.z = f; u.w2.rotation.z = -f; });
  if (npc) { npc.rotation.y += angDiff(Math.atan2(ST.px - npc.position.x, ST.pz - npc.position.z), npc.rotation.y) * Math.min(1, dt * 3); }
  lamp.material.color.setHSL(.14, 1, .78 + Math.sin(time * 3) * .1);
}
let camOv = null;
function placeCamera(dt) {
  if (camOv) { cam.position.set(...camOv.p); cam.lookAt(...camOv.l); sky.position.copy(cam.position); sun.position.set(camOv.l[0] + SUN.x * 120, 70, camOv.l[2] + SUN.z * 120); sun.target.position.set(camOv.l[0], 0, camOv.l[2]); return; }
  if ((ST.mode === 'play' || ST.mode === 'shot') && ST.fp) { // Ich-Perspektive
    const h = ST.heading, fx = Math.sin(h), fz = Math.cos(h);
    hero.userData.head.getWorldPosition(tmp); cam.position.set(tmp.x + fx * .3, tmp.y + .34, tmp.z + fz * .3);
    cam.lookAt(cam.position.x + fx * 10, cam.position.y - .7, cam.position.z + fz * 10); camPos.copy(cam.position); ST.occ = null;
  } else if (ST.mode === 'play' || ST.mode === 'shot') {
    const c = ST.veh && ST.veh.cfg, d = c ? c.camD : 9.5, pitch = c ? c.camP : .42;
    camTarget.set(ST.px, (c ? c.camH : 1.9) + (ST.py || 0), ST.pz);
    let x = ST.px - Math.sin(ST.yaw) * Math.cos(pitch) * d, y = camTarget.y + Math.sin(pitch) * d, z = ST.pz - Math.cos(ST.yaw) * Math.cos(pitch) * d;
    const fo = camOccl(camTarget.x, camTarget.y, camTarget.z, x, y, z);
    ST.occ = ST.mode === 'shot' || ST.occ == null ? fo : ST.occ + (fo - ST.occ) * Math.min(1, dt * (fo < ST.occ ? 10 : 2.5)); const f = ST.occ;
    x = camTarget.x + (x - camTarget.x) * f; y = camTarget.y + (y - camTarget.y) * f; z = camTarget.z + (z - camTarget.z) * f;
    tmp.set(x, y, z); camPos.lerp(tmp, ST.mode === 'shot' ? 1 : Math.min(1, dt * 8)); cam.position.copy(camPos); cam.lookAt(camTarget);
  } else { // Vorbeiflug im Menü
    const a = time * .05; cam.position.set(Math.sin(a) * 120, 55, 40 + Math.cos(a) * 120); cam.lookAt(0, 4, 30); camPos.copy(cam.position);
  }
  sky.position.copy(cam.position);
  const fx = ST.mode === 'play' ? ST.px : 0, fz = ST.mode === 'play' ? ST.pz : 30;
  sun.position.set(fx + SUN.x * 120, 70, fz + SUN.z * 120); sun.target.position.set(fx, 0, fz);
}
function arrowHud() {
  const a = $('#arrow');
  const tg = L && L.phase === 'witness' && npc ? npc : ST.guide ? ST.guide.c : null;
  if (!tg) { a.style.display = 'none'; return; }
  tmp.set(tg.position.x, 3, tg.position.z).project(cam);
  const on = tmp.z < 1 && Math.abs(tmp.x) < .9 && Math.abs(tmp.y) < .85;
  let sx = (tmp.x * .5 + .5) * innerWidth, sy = (-tmp.y * .5 + .5) * innerHeight;
  if (tmp.z > 1) { sx = innerWidth - sx; sy = innerHeight - sy; }
  if (on) { a.style.display = 'none'; return; }
  const cx = innerWidth / 2, cy = innerHeight / 2, ang = Math.atan2(sy - cy, sx - cx);
  const rx2 = innerWidth / 2 - 50, ry2 = innerHeight / 2 - 70, k = Math.min(rx2 / Math.abs(Math.cos(ang) || 1e-3), ry2 / Math.abs(Math.sin(ang) || 1e-3));
  a.style.display = 'block'; a.style.left = cx + Math.cos(ang) * k + 'px'; a.style.top = cy + Math.sin(ang) * k + 'px'; a.style.transform = 'rotate(' + (ang + Math.PI / 2) + 'rad)';
}
let frameN = 0, lastSea = .5;
/* Wasser folgt Sonne, Mond, Wetter und Nebelfarbe */
function wasserTick() {
  const m = water.material; if (!m.userData.update) return; m.userData.update(time);
  const u = m.uniforms; u.dir.value.copy(SUN); u.sonne.value.copy(sun.color).multiplyScalar(Math.min(1.2, sun.intensity)); u.himmel.value.copy(scene.fog.color);
  u.licht.value = Math.min(1, sun.intensity / 1.05); u.hell.value = Math.max(.25, Math.min(1.15, hemi.intensity / .78));
}
/* Ruckelt es: zuerst weniger Bildpunkte, dann kleinere Schatten (wird gespeichert) */
const gfxWatch = GP.waechter(() => {
  if (store.low || store.gq) return false;
  if (R.getPixelRatio() > 1) { R.setPixelRatio(1); resize(); store.gqDown = 1; save(); return true; }
  if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } store.gqDown = 2; save(); return true; }
  return false;
});
function frame(now) {
  frameN++;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (ST.mode === 'play' && !ST.paused) { update(dt); lessonTick(dt); }
  const life = updateLife(dt); if (ST.mode === 'play' && !ST.paused) checkRules(dt); const pol = updatePolice(dt); animateWorld(dt); animateDetails(dt); animFx(dt); ambiTick(dt); lookTick(dt); if (ST.mode === 'play') { goldTick(dt); thiefTick(dt); } placeCamera(dt);
  soundUpdate(dt, { sea: ST.mode === 'play' ? (frameN % 20 ? lastSea : (lastSea = seaNearOf(ST.px, ST.pz))) : .5, z: ST.mode === 'play' ? ST.pz : 60, veh: ST.mode === 'play' && ST.veh ? ST.veh.type : null, speed: ST.mode === 'play' && !ST.paused && ST.veh ? ST.veh.speed : 0, traffic: life.traffic, trafSp: life.trafSp, slip: ST.mode === 'play' && !ST.paused && ST.veh ? ST.veh.slip : 0, siren: ST.mode === 'play' ? pol.siren : 1e9 });
  wasserTick(); if (ST.mode === 'play') gfxWatch(dt);
  R.render(scene, cam);
  if (ST.mode === 'play') { drawMini(); arrowHud(); }
}

/* Start */
(document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => {
  $('#loading').remove(); openTitle(); requestAnimationFrame(frame);
});

/* Zugriff für Tests und Trailer */
window.PH = { setAmbience, openBuero, openLook, closeLook, introComic, playComic, spawnThief, get thief() { return thief; }, get goldL() { return goldL; }, OFFICE, applyLook, placeGold, CABRIO, get camOv() { return camOv; }, lookOf, cellAt, solidsAt, voxCorpus, openSatz, jumpNext, timeUp, applyClassCode, classCode, lessonLeft, speak, vsegs, boatUpdate, boatOK, freeSpots, flyUpdate, jumpOut, roofAt, resetVeh, chute, nearPed, askWay, nearTraffic, borrowAsk, borrowDo, returnBorrowed, walkers, BORROW, scene, POL, RC, violation, updatePolice, checkRules, caught, clearPolice, NODES, EDGES, nearestRoad, lightOf, axisOf, update, keys, mouse, updateLife, blocked, cam: v => camOv = v, hero, vehicles, traffic, peds, enterVeh, leaveVeh, nearVeh, animPerson, posePerson, toast, openMorph, openClassify, ST, startCase, collect, clues: () => clues, openWitness, finish, openCases, openTitle, get L() { return L; }, store, makeCode, readCodes, newProfile, camPos, lvNum, katOf, satzItems, pool, stat, teacherDraw, eigenDraw, showScreen, closeDlg, prof, NL };
}
