/* Die Palmhafen-Akten – Spiel-Engine (three.js r128) */
{
const D = window.PH_DATEN, T = THREE;
const $ = s => document.querySelector(s);
const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (touch) document.body.classList.add('is-touch');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let seed = 7; const srnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------------- Speicher ---------------- */
const KEY = 'palmhafen-akten.v1';
let canSave = true, store = { profiles: {}, current: null, teacher: {} };
try { const raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); localStorage.setItem(KEY + '.t', '1'); } catch (e) { canSave = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { canSave = false; } };
const NL = D.faelle.length;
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
  const pay = btoa(unescape(encodeURIComponent(JSON.stringify({ n: p.name, k: p.klasse, b: p.best, s: p.stars })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return 'PH-' + pay + '.' + hash(pay + 'palm');
}
function readCodes(text) {
  const out = []; const re = /PH-([A-Za-z0-9_-]+)\.([a-z0-9]+)/g; let m;
  while ((m = re.exec(text))) {
    if (hash(m[1] + 'palm') !== m[2]) continue;
    try {
      let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      const o = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (typeof o.n === 'string' && Array.isArray(o.b)) out.push({ name: o.n.slice(0, 16), klasse: String(o.k || '').slice(0, 16), best: o.b.map(x => +x || 0).slice(0, NL), stars: (o.s || []).map(x => Math.min(3, +x || 0)).slice(0, NL) });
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
  ENG = { sea, city, traf, tg, e1, e2, ef, eg, wh, whg, wind, scr };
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
  const seaNear = Math.max(.12, Math.min(1, 1 - (SEA - d.z) / 110));
  ENG.sea.g.gain.setTargetAtTime(.11 * seaNear * (.65 + .35 * Math.sin(time * .55)), t, .3);
  ENG.city.g.gain.setTargetAtTime(d.z < 62 ? .018 : .006, t, .5);
  ENG.tg.gain.setTargetAtTime(Math.min(.05, d.traffic), t, k); ENG.traf.frequency.setTargetAtTime(42 + d.trafSp * 2.2, t, k);
  const v = d.veh, sp = Math.abs(d.speed);
  const fuel = v === 'auto' || v === 'motorrad', elec = v === 'ebike' || v === 'scooter';
  const ef = v === 'motorrad' ? 62 + sp * 5.5 : 44 + sp * 3.3;
  ENG.e1.frequency.setTargetAtTime(ef, t, k); ENG.e2.frequency.setTargetAtTime(ef * 1.008, t, k); ENG.ef.frequency.setTargetAtTime((v === 'motorrad' ? 900 : 420) + sp * 35, t, k);
  ENG.eg.gain.setTargetAtTime(fuel ? (v === 'motorrad' ? .05 : .04) + Math.min(.04, sp * .0015) : 0, t, k);
  ENG.wh.frequency.setTargetAtTime(240 + sp * 38, t, k); ENG.whg.gain.setTargetAtTime(elec ? .006 + Math.min(.02, sp * .0012) : 0, t, k);
  ENG.wind.g.gain.setTargetAtTime(v ? Math.min(.07, sp * sp * .00012) : 0, t, .2);
  const sl = isFinite(d.slip) ? d.slip : 0; ENG.scr.g.gain.setTargetAtTime(v && sl > 2.5 ? Math.min(.09, (sl - 2.5) * .02) : 0, t, .05); ENG.scr.fl.frequency.setTargetAtTime(2000 + sl * 60, t, .1);
  if (d.z > 30) { gullT -= dt; if (gullT < 0) { gullT = 5 + Math.random() * 8; sGull(); } }
}

/* ---------------- Renderer & Szene ---------------- */
const R = new T.WebGLRenderer({ antialias: !touch, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 2));
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
$('#game').appendChild(R.domElement);
const scene = new T.Scene();
scene.fog = new T.Fog(0xff9f86, 90, 330);
const cam = new T.PerspectiveCamera(58, 1, 1, 1000);
const SUN = new T.Vector3(.12, .1, 1).normalize();

const hemi = new T.HemisphereLight(0xffd9f2, 0x6b4a86, .78); scene.add(hemi);
const sun = new T.DirectionalLight(0xffc08a, 1.05);
sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 });
sun.shadow.bias = -.0008; scene.add(sun, sun.target);

const sky = new T.Mesh(new T.SphereGeometry(800, 32, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, uniforms: { sunDir: { value: SUN } },
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 sunDir;varying vec3 vP;void main(){float h=vP.y;
    vec3 top=vec3(.17,.09,.38),mid=vec3(.98,.36,.58),hor=vec3(1.,.70,.42);
    vec3 c=mix(mix(hor,mid,smoothstep(0.,.16,h)),top,smoothstep(.14,.62,h));
    if(h<0.)c=mix(hor,vec3(.98,.55,.5),clamp(-h*5.,0.,1.));
    float s=max(dot(vP,sunDir),0.);c+=vec3(1.,.85,.55)*smoothstep(.9985,.9992,s)+vec3(1.,.55,.32)*pow(s,10.)*.5;
    gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);

/* ---------------- Texturen ---------------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
const winTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const lit = srnd() < .28; g.fillStyle = lit ? '#ffd27a' : '#4a4a86'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 40);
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
const lam = c => new T.MeshLambertMaterial({ color: c });
const solids = []; // Kollision: {x0,x1,z0,z1,h}
const XR = [-80, -40, 0, 40, 80], ZR = [-80, -40, 0, 40], PROM = 66, RW = 10;
const BX = 95, BZ0 = -95, SEA = 98;
const PIER = { x0: 16, x1: 24, z0: 90, z1: 146 };

const ground = new T.Mesh(new T.PlaneGeometry(1400, 700), lam(0xf0cd96)); ground.rotation.x = -Math.PI / 2; ground.position.z = SEA + 3 - 350; ground.receiveShadow = true; scene.add(ground);
const paveMat = lam(0xe9d6c8); paveMat.polygonOffset = true; paveMat.polygonOffsetFactor = -1; paveMat.polygonOffsetUnits = -2;
const pave = new T.Mesh(new T.PlaneGeometry(BX * 2 + 20, PROM + 6 - BZ0 + 10), paveMat);
pave.rotation.x = -Math.PI / 2; pave.position.set(0, .01, (BZ0 - 10 + PROM + 6) / 2); pave.receiveShadow = true; scene.add(pave);
const rx = roadTex(true), rz = roadTex(false);
function road(x, z, w, d, vertical) {
  const t = (vertical ? rx : rz).clone(); t.needsUpdate = true;
  if (vertical) t.repeat.set(1, d / 8); else t.repeat.set(w / 8, 1);
  const rm = new T.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const m = new T.Mesh(new T.PlaneGeometry(w, d), rm);
  m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); m.receiveShadow = true; scene.add(m);
}
XR.forEach(x => road(x, (BZ0 + PROM) / 2, RW, PROM - BZ0, true));
ZR.forEach(z => road(0, z, BX * 2, RW, false));
road(0, PROM, BX * 2 + 10, 12, false);

// Wasser
const waterGeo = new T.PlaneGeometry(1400, 500, 70, 25); waterGeo.rotateX(-Math.PI / 2);
const water = new T.Mesh(waterGeo, new T.MeshPhongMaterial({ color: 0x19b3b8, specular: 0xffd0a0, shininess: 60, flatShading: true, transparent: true, opacity: .93 }));
water.position.set(0, -.35, SEA + 250 - 3); scene.add(water);
const wBase = Float32Array.from(waterGeo.attributes.position.array);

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
  const g = new T.BoxGeometry(w + .24, 3.4, d + .24), uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) { const sx = f < 2 ? d / 8 : f >= 4 ? w / 8 : 0; for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * sx, uv.getY(k)); } }
  const base = new T.Mesh(g, new T.MeshLambertMaterial({ color: shade(col, .8), map: shopTex })); base.position.set(cx, 1.7, cz); base.receiveShadow = true; scene.add(base);
  // Markisen über den Läden
  if (drnd() < .7) { const c = pick([0xff5fa2, 0x23d5ff, 0xffc53d, 0x5ee38a, 0xff9e6d]); [1, -1].forEach(s => { for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 4) DET.awn.push([cx + x, 3.6, cz + s * (d / 2 + .12), s > 0 ? 0 : Math.PI, 1, c]); }); }
  // Balkone
  if (h > 13 && drnd() < .6) [1, -1].forEach(s => { for (let y = 6.2; y < h - 2.5; y += 4.5) for (let x = -w / 2 + 2.2; x <= w / 2 - 2.2; x += 4.4) DET.balc.push([cx + x, y, cz + s * (d / 2 + .02), s > 0 ? 0 : Math.PI, 1]); });
  // Dach: Klimageräte, Antenne, Aufbau
  const k = 1 + Math.floor(drnd() * 3); for (let i = 0; i < k; i++) DET.ac.push([cx + (drnd() - .5) * (w - 3), h, cz + (drnd() - .5) * (d - 3), drnd() * 3, 1]);
  if (drnd() < .3) DET.ant.push([cx - w / 4, h, cz + d / 4, drnd() * 6, 1]);
  if (h > 22 && drnd() < .45) { const t = new T.Mesh(new T.BoxGeometry(w * .55, 3.5, d * .55), lam(shade(col, 1.05))); t.position.set(cx - w * .1, h + 1.75, cz + d * .1); t.castShadow = true; scene.add(t); }
}

// Gebäude
const PAL = [0xff8fb1, 0x7fd8d0, 0xffd29a, 0xf6efe6, 0xb9a6ff, 0xff9e6d, 0x9fe3b4, 0xffb8d9];
const roofMat = lam(0xd9c6d6), darkRoof = lam(0x8a7aa6);
function building(cx, cz, w, d, h, col, sign) {
  const g = new T.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) { if (f === 2 || f === 3) continue; const sx = (f < 2 ? d : w) / 9, sy = h / 9; for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * sx, uv.getY(k) * sy); } }
  const wm = new T.MeshLambertMaterial({ color: col, map: winTex });
  const m = new T.Mesh(g, [wm, wm, roofMat, roofMat, wm, wm]); m.position.set(cx, h / 2, cz); m.castShadow = m.receiveShadow = true; scene.add(m);
  // Dachkante + Neon
  const neon = srnd() < .5 ? 0xff2fa8 : 0x23f0ff;
  const rim = new T.Mesh(new T.BoxGeometry(w + .4, .5, d + .4), new T.MeshBasicMaterial({ color: neon })); rim.position.set(cx, h + .25, cz); scene.add(rim);
  if (srnd() < .4) { const tank = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 2.4, 10), darkRoof); tank.position.set(cx + w / 4, h + 1.6, cz - d / 4); tank.castShadow = true; scene.add(tank); }
  if (sign) {
    const s = new T.Mesh(new T.PlaneGeometry(Math.min(w * .8, 12), Math.min(w * .8, 12) / 4), new T.MeshBasicMaterial({ map: signTex(sign[0], sign[1]) }));
    const side = sign[2] || 'z';
    if (side === 'z') s.position.set(cx, Math.min(h - 3, 10), cz + d / 2 + .06);
    else if (side === '-z') { s.position.set(cx, Math.min(h - 3, 10), cz - d / 2 - .06); s.rotation.y = Math.PI; }
    else if (side === 'x') { s.position.set(cx + w / 2 + .06, Math.min(h - 3, 10), cz); s.rotation.y = Math.PI / 2; }
    else { s.position.set(cx - w / 2 - .06, Math.min(h - 3, 10), cz); s.rotation.y = -Math.PI / 2; }
    scene.add(s);
  }
  buildingDetails(cx, cz, w, d, h, col);
  solids.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h });
}

// Palmen (instanziert)
const palms = [];
function addPalm(x, z, s = 1) { palms.push({ x, z, s, tilt: rand(-.12, .12), rot: rand(0, 6.28) }); }

const SIGNS = [['CAFÉ', '#ff5fa2'], ['HOTEL', '#23d5ff'], ['KIOSK', '#ffc53d'], ['LUPE', '#23d5ff'], ['GLACE', '#ff5fa2'], ['RADIO', '#5ee38a'], ['KINO', '#ffc53d'], ['PIZZA', '#ff5fa2'], ['SURF', '#23d5ff']];
const zBlocks = [[-75, -45], [-35, -5], [5, 35], [45, 59]];
const xBlocks = [[-75, -45], [-35, -5], [5, 35], [45, 75]];
const PLAZA = { x: -20, z: 20 };
xBlocks.forEach(([x0, x1], xi) => zBlocks.forEach(([z0, z1], zi) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (xi === 1 && zi === 2) { // Platz mit Brunnen
    const f = new T.Mesh(new T.CylinderGeometry(4, 4.4, 1, 24), lam(0xf6efe6)); f.position.set(cx, .5, cz); f.receiveShadow = true; scene.add(f);
    const fw = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, .2, 24), new T.MeshPhongMaterial({ color: 0x3fd0e0, shininess: 80 })); fw.position.set(cx, 1.02, cz); scene.add(fw);
    const fc = new T.Mesh(new T.CylinderGeometry(.5, .7, 3, 10), lam(0xffd29a)); fc.position.set(cx, 1.5, cz); fc.castShadow = true; scene.add(fc);
    solids.push({ x0: cx - 4.4, x1: cx + 4.4, z0: cz - 4.4, z1: cz + 4.4, h: 1 });
    [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([a, b]) => addPalm(cx + a, cz + b));
    return;
  }
  if (xi === 0 && zi === 0) { building(cx, cz, 26, 16, 12, 0xf6efe6, ['BAHNHOF', '#ffc53d', 'z']); return; }
  if (zi === 3) { // Strandhotels
    const n = 2, lw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) building(x0 + lw * i + lw / 2, cz, lw - 4, 12, 14 + srnd() * 16, PAL[Math.floor(srnd() * PAL.length)], srnd() < .8 ? [...SIGNS[Math.floor(srnd() * SIGNS.length)].slice(0, 2), 'z'] : null);
    return;
  }
  const lots = [[x0, cx, z0, cz], [cx, x1, z0, cz], [x0, cx, cz, z1], [cx, x1, cz, z1]];
  lots.forEach(([a0, a1, b0, b1], li) => {
    const lx = (a0 + a1) / 2, lz = (b0 + b1) / 2;
    if (srnd() < .18) { addPalm(lx + 3, lz - 3, 1.1); park(lx, lz, (a1 - a0) - 3, (b1 - b0) - 3); return; }
    const h = 8 + srnd() * (zi < 2 ? 34 : 22);
    const sideZ = li >= 2 ? 'z' : '-z';
    building(lx, lz, (a1 - a0) - 3, (b1 - b0) - 3, h, PAL[Math.floor(srnd() * PAL.length)], srnd() < .35 ? [...SIGNS[Math.floor(srnd() * SIGNS.length)].slice(0, 2), sideZ] : null);
  });
}));
// Skyline ausserhalb
for (let i = 0; i < 26; i++) {
  const side = i % 3, t = srnd() * 220 - 110, h = 20 + srnd() * 50;
  const w = 10 + srnd() * 12;
  const g = new T.Mesh(new T.BoxGeometry(w, h, w), lam(PAL[i % PAL.length])); const p = side === 0 ? [t, -120 - srnd() * 30] : side === 1 ? [-120 - srnd() * 20, t - 30] : [120 + srnd() * 20, t - 30];
  g.position.set(p[0], h / 2, p[1]); scene.add(g);
}
// Promenade-Palmen
for (let x = -90; x <= 90; x += 12) { addPalm(x, PROM + 8.5, 1.15); if (Math.abs(x) > 6) addPalm(x + 4, 59.3, .9); }
// Pier
const deck = new T.Mesh(new T.BoxGeometry(PIER.x1 - PIER.x0, .5, PIER.z1 - PIER.z0), lam(0xb07a52)); deck.position.set(20, -.15, (PIER.z0 + PIER.z1) / 2); deck.receiveShadow = true; scene.add(deck);
for (let z = PIER.z0 + 6; z < PIER.z1; z += 8) [PIER.x0 + .3, PIER.x1 - .3].forEach(x => { const p = new T.Mesh(new T.CylinderGeometry(.25, .25, 2.2, 6), lam(0x7a5236)); p.position.set(x, .3, z); scene.add(p); });
const cafe = new T.Mesh(new T.BoxGeometry(7, 4, 6), lam(0xff8fb1)); cafe.position.set(20, 2, 139); cafe.castShadow = true; scene.add(cafe);
const awn = new T.Mesh(new T.BoxGeometry(7.6, .3, 2.5), lam(0x23d5ff)); awn.position.set(20, 3.4, 135.5); awn.rotation.x = .25; scene.add(awn);
solids.push({ x0: 16.5, x1: 23.5, z0: 136, z1: 142, h: 4 });
// Leuchtturm
const LH = { x: 86, z: 88 };
for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.CylinderGeometry(2.6 - i * .2, 2.8 - i * .2, 3.5, 16), lam(i % 2 ? 0xffffff : 0xff4f7b)); r.position.set(LH.x, 1.75 + i * 3.5, LH.z); r.castShadow = true; scene.add(r); }
const lamp = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 2.4, 12), new T.MeshBasicMaterial({ color: 0xfff2a8 })); lamp.position.set(LH.x, 22.4, LH.z); scene.add(lamp);
const lroof = new T.Mesh(new T.ConeGeometry(2.2, 2.4, 12), lam(0x2a1b4a)); lroof.position.set(LH.x, 24.8, LH.z); scene.add(lroof);
solids.push({ x0: LH.x - 2.8, x1: LH.x + 2.8, z0: LH.z - 2.8, z1: LH.z + 2.8, h: 25 });
// Strandkiosk + Sonnenschirme
const kio = new T.Mesh(new T.BoxGeometry(5, 3.4, 4), lam(0xffd29a)); kio.position.set(-60, 1.7, 82); kio.castShadow = true; scene.add(kio);
const kr = new T.Mesh(new T.BoxGeometry(6, .4, 5), lam(0x23d5ff)); kr.position.set(-60, 3.6, 82); scene.add(kr);
solids.push({ x0: -62.5, x1: -57.5, z0: 80, z1: 84, h: 3.4 });
const TOWELS = [];
for (let i = 0; i < 14; i++) {
  const x = -85 + i * 13 + srnd() * 4, z = 82 + srnd() * 9; if (Math.abs(x - 20) < 7 || Math.abs(x + 60) < 6 || Math.abs(x - LH.x) < 6 || Math.abs(x + 30) < 5 || Math.abs(x - 52) < 7) continue;
  TOWELS.push([x + 1.6, z + .5]);
  const st = new T.Mesh(new T.CylinderGeometry(.08, .08, 3, 5), lam(0xffffff)); st.position.set(x, 1.5, z); scene.add(st);
  const sc = new T.Mesh(new T.ConeGeometry(2, .8, 8), lam([0xff5fa2, 0x23d5ff, 0xffc53d][i % 3])); sc.position.set(x, 3, z); sc.castShadow = true; scene.add(sc);
  const tw = new T.Mesh(new T.PlaneGeometry(1.4, 2.6), lam([0xffffff, 0xff9e6d, 0x9fe3b4][i % 3])); tw.rotation.x = -Math.PI / 2; tw.position.set(x + 1.6, .03, z + .5); scene.add(tw);
}
// Strassenlaternen
for (let i = 0; i < XR.length; i++) for (let j = 0; j < ZR.length; j++) {
  const x = XR[i] + 6.5, z = ZR[j] + 6.5; const p = new T.Mesh(new T.CylinderGeometry(.12, .15, 6, 6), lam(0x2a1b4a)); p.position.set(x, 3, z); scene.add(p);
  const b = new T.Mesh(new T.SphereGeometry(.45, 8, 6), new T.MeshBasicMaterial({ color: 0xffe9b0 })); b.position.set(x, 6.1, z); scene.add(b);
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
const HIP = 1.0;
function person(o = {}) {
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
    th.push(t); kn.push(k);
  });
  // Rumpf
  const tb = B();
  tb.box(.46, .24, .28, pants, 0, HIP + .04, 0);
  if (o.skirt) tb.cyl(.25, .42, .5, o.skirt, 0, HIP - .12, 0, 0, 0, 0, 14);
  if (o.coat) {
    tb.cyl(.31, .43, 1.12, top, 0, HIP + .28, 0, 0, 0, 0, 14, 1, .8).box(.5, .08, .38, 0x4a3020, 0, HIP + .3, 0)
      .box(.14, .24, .05, shade(top, .8), -.14, HIP + .78, .19, 0, .3, 0).box(.14, .24, .05, shade(top, .8), .14, HIP + .78, .19, 0, -.3, 0)
      .sph(.025, 0x2a1b10, .06, HIP + .55, .25).sph(.025, 0x2a1b10, .06, HIP + .42, .27).sph(.025, 0x2a1b10, .06, HIP + .15, .3);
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
    if (o.lupe && s > 0) fb.tor(.15, .03, 0xffc53d, 0, -.5, .2, 0, Math.PI / 2, 0).cyl(.035, .035, .2, 0x4a3020, 0, -.4, .08, 1.2, 0, 0, 6);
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
  if (o.hat) hb.cyl(.5, .5, .04, o.hat, 0, hy + .24, 0, 0, 0, 0, 20).cyl(.26, .3, .32, o.hat, 0, hy + .41, 0, 0, 0, 0, 16).cyl(.305, .305, .08, o.accent || 0x23d5ff, 0, hy + .3, 0, 0, 0, 0, 16);
  if (o.glasses) hb.box(.46, .1, .04, 0x120a28, 0, hy + .03, .265).box(.04, .03, .3, 0x120a28, -.23, hy + .04, .12).box(.04, .03, .3, 0x120a28, .23, hy + .04, .12);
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
}
const SKINS = [0xf1c09a, 0xe8b48c, 0xc68a5e, 0x8d5a3a, 0x6b4128, 0xf6d3b3];
const HAIRS = [0x1b1036, 0x3a2414, 0x6b4226, 0xd9a441, 0xb5533c, 0xdedede, 0x2a1b10];
const TOPS = [0xff8fb1, 0x7fd8d0, 0xffd29a, 0xf6efe6, 0xb9a6ff, 0xff9e6d, 0x9fe3b4, 0x23d5ff, 0xffc53d, 0xff5fa2, 0x5ee38a, 0xffffff, 0x3d5a80];
const PANTS = [0x2a2450, 0x3d5a80, 0xe9d6c8, 0x5a4a3a, 0x1b1036, 0x7a8a6a, 0x9a7b5a, 0xf6efe6];
function citizen(extra = {}) {
  const skirt = Math.random() < .22, hs = pick(skirt ? ['long', 'bun', 'pony', 'afro', 'long'] : ['short', 'short', 'cap', 'afro', 'bald', 'long', 'pony', 'bun']);
  return person(Object.assign({ skin: pick(SKINS), hair: pick(HAIRS), top: pick(TOPS), pants: pick(PANTS), shoes: pick([0x1b1036, 0xf6efe6, 0xff5fa2, 0x5a3a24, 0x23d5ff]),
    hs, skirt: skirt ? pick(TOPS) : null, short: Math.random() < .6, shorts: !skirt && Math.random() < .3, stripe: Math.random() < .3 ? pick(TOPS) : null,
    glasses: Math.random() < .2, beard: !skirt && hs !== 'long' && Math.random() < .14, bag: Math.random() < .25 ? pick([0x8a5a3a, 0xff5fa2, 0x23d5ff, 0x2a1b4a]) : null, capC: pick(TOPS) }, extra));
}
const hero = person({ top: 0xc9a36b, coat: true, hat: 0x5a3a24, accent: 0x23d5ff, lupe: true, glasses: true, hair: 0x3a2414, skin: 0xf1c09a, pants: 0x2a2450, shadow: true }); scene.add(hero);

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
  scooter: { name: 'E-Scooter', btn: 'SCOOTER', max: 15, rev: 2, acc: 9, brk: 16, steer: 3.0, r: .7, camD: 10, camP: .4, camH: 2.0, near: 2.4, exitD: 1.1, hit: 2.5, verb: 'aufsteigen', pose: 'stand', seat: [0, .34, -.12] }
};
function makeVehicle(type, col, style) {
  const mesh = type === 'auto' ? makeCarMesh(style || 'limo', col) : type === 'scooter' ? makeScooter(col) : type === 'motorrad' ? makeMoto(col) : makeBike(type, col);
  const lean = new T.Group(); lean.add(mesh); // Neigung in Kurven bei Zweirädern
  const root = new T.Group(); root.add(lean); scene.add(root);
  return { type, cfg: VT[type], root, lean, mesh, wheels: mesh.userData.wheels, len: mesh.userData.len, wid: mesh.userData.wid, x: 0, z: 0, h: 0, speed: 0, ph: 0, style };
}

/* ---------------- Mehr Details in der Stadt ---------------- */
const _d = new T.Object3D();
function inst(geo, mat, list, shadow) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(geo, mat, list.length);
  list.forEach((p, i) => { _d.position.set(p[0], p[1] || 0, p[2]); _d.rotation.set(0, p[3] || 0, 0); _d.scale.setScalar(p[4] || 1); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix); if (p[5] != null) m.setColorAt(i, new T.Color(p[5])); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); return m;
}
// Promenade mit Plattenweg, Bänken und Abfalleimern
{
  const tiles = canvasTex(64, 64, g => { g.fillStyle = '#f7e6d0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f1dcc3'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); g.strokeStyle = '#ead3b8'; g.lineWidth = 1; g.strokeRect(.5, .5, 63, 63); });
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(200 / 2.4, 8.5 / 2.4);
  const w = new T.Mesh(new T.PlaneGeometry(200, 8.5), new T.MeshLambertMaterial({ map: tiles, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  w.rotation.x = -Math.PI / 2; w.position.set(0, .02, 76.25); w.receiveShadow = true; scene.add(w);
  const curb = new T.Mesh(new T.BoxGeometry(200, .25, .3), lam(0xe9d6c8)); curb.position.set(0, .12, 80.6); scene.add(curb);
  for (let x = -84; x <= 84; x += 12) { if (Math.abs(x - 20) < 6 || Math.abs(x + 60) < 5) continue; DET.benches.push([x, 0, 79.4, 0, 1]); if ((x / 12 | 0) % 2) DET.bins.push([x + 2.2, 0, 79.6, 0, 1]); }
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
// Zebrastreifen
{
  const zl = [];
  const nodesZ = [...ZR, PROM];
  XR.forEach(x => nodesZ.forEach(z => {
    const half = z === PROM ? 7.5 : 7, roadW = z === PROM ? 12 : 10;
    // über die senkrechte Strasse (nördlich/südlich der Kreuzung)
    [-1, 1].forEach(s => { if (z === PROM && s > 0) return; for (let k = -4; k <= 4; k += 1.15) zl.push([x + k, .075, z + s * (z === PROM ? 8.5 : 7), 0, 1]); });
    // über die waagrechte Strasse (westlich/östlich)
    [-1, 1].forEach(s => { for (let k = -(roadW / 2 - 1); k <= roadW / 2 - 1; k += 1.15) zl.push([x + s * half, .075, z + k, Math.PI / 2, 1]); });
  }));
  const zg = new T.PlaneGeometry(.55, 2.2); zg.rotateX(-Math.PI / 2);
  inst(zg, new T.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), zl);
}
// Randsteine, Hydranten, Strassenschilder, Poller
function instM(geo, mat, mats, shadow) { const m = new T.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m); return m; }
{
  const cm = [], hy = [], sg = [], bo = [];
  xBlocks.forEach(([x0, x1], xi) => zBlocks.forEach(([z0, z1], zi) => {
    const ze = zi === 3 ? 59.9 : z1;
    cm.push(M4((x0 + x1) / 2, .09, z0, 0, 0, 0, x1 - x0, 1, 1), M4((x0 + x1) / 2, .09, ze, 0, 0, 0, x1 - x0, 1, 1), M4(x0, .09, (z0 + ze) / 2, 0, Math.PI / 2, 0, ze - z0, 1, 1), M4(x1, .09, (z0 + ze) / 2, 0, Math.PI / 2, 0, ze - z0, 1, 1));
    if ((xi + zi) % 2 === 0) hy.push([x0 + 1.2, 0, z0 + 3, 0, 1]); else hy.push([x1 - 1.2, 0, ze - 3, 0, 1]);
    sg.push([x0 + .6, 0, z0 + .6, Math.PI / 4, 1]);
  }));
  for (let x = -94; x <= 94; x += 4) if (Math.abs(x - 20) > 5 && Math.abs(x) > 3) bo.push([x, 0, 72.4, 0, 1]);
  instM(new T.BoxGeometry(1, .18, .32), lam(0xf3ece6), cm);
  inst(B().cyl(.2, .24, .7, 0xff4f7b, 0, .35, 0, 0, 0, 0, 8).sph(.2, 0xff4f7b, 0, .72, 0).cyl(.08, .08, .5, 0xd9d9e6, 0, .45, 0, 0, 0, Math.PI / 2, 6).build(), VC, hy);
  inst(B().cyl(.05, .05, 3.4, 0x5a5a70, 0, 1.7, 0, 0, 0, 0, 6).box(1.3, .3, .04, 0x2f7ad8, .6, 3.2, 0).box(.04, .3, 1.3, 0x2f7ad8, 0, 2.85, .6).build(), VC, sg);
  inst(B().cyl(.13, .15, .9, 0x2a2450, 0, .45, 0, 0, 0, 0, 8).cyl(.14, .14, .1, 0xffffff, 0, .75, 0, 0, 0, 0, 8).build(), VC, bo);
}
// Ampeln: Autos halten bei Rot
const LIGHT_T = 22;
function lightOf(axis) { const t = time % LIGHT_T; if (axis === 'v') return t < 8 ? 'g' : t < 10 ? 'y' : 'r'; return t >= 11 && t < 19 ? 'g' : t >= 19 && t < 21 ? 'y' : 'r'; }
const lampMats = {};
{
  const poles = [], lamps = { v: [], h: [] };
  XR.forEach((x, i) => [...ZR, PROM].forEach((z, j) => {
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
      const nx = i + dx, nj = j + dz; if (nx < 0 || nx >= XR.length || nj < 0 || nj > ZR.length) return; // Nachbar vorhanden?
      const d1x = -dx, d1z = -dz, r1x = -d1z, r1z = d1x, back = z === PROM && d1x ? 9.4 : 8.9, side = z === PROM && d1x ? 6.4 : 5.6;
      const px = x - d1x * back + r1x * side, pz = z - d1z * back + r1z * side, ry = Math.atan2(-d1x, -d1z);
      poles.push([px, 0, pz, ry, 1]); lamps[d1x ? 'h' : 'v'].push([px, 0, pz, ry, 1]);
    });
  }));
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
const ST = { mode: 'title', paused: true, veh: null, yaw: Math.PI, px: 0, pz: 73.5, heading: Math.PI, speed: 0, fp: false, occ: null };
let L = null; // aktueller Fall
const clues = [];
let npc = null, npcBeam = null;
const POI = [
  { x: 20, z: 131, name: 'Café am Pier' },
  { x: 8, z: 84, name: 'Strand beim Pier' },
  { x: -60, z: 88, name: 'Strandkiosk' },
  { x: -60, z: -34, name: 'Bahnhof' },
  { x: 82, z: 80, name: 'Leuchtturm' }
];

function blocked(x, z, r) {
  if (x < -BX || x > BX || z < BZ0) return true;
  const onPier = x > PIER.x0 + r * .5 && x < PIER.x1 - r * .5 && z < PIER.z1 - r;
  if (z > SEA && !onPier) return true;
  for (const s of solids) if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) return true;
  return false;
}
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
  v.seat = type === 'auto' ? (style === 'cabrio' ? [.48, .22, -.4] : [.48, -.32, -.3]) : v.cfg.seat;
  v.showRider = type !== 'auto' || style === 'cabrio';
  vehicles.push(v); placeVeh(v); return v;
}
function placeVeh(v) { v.root.position.set(v.x, 0, v.z); v.root.rotation.y = v.h; }
// Mobilitätsstation an der Promenade beim Start
parkVeh('auto', 0xff5fa2, 12, 77.2, Math.PI / 2, 'cabrio');
parkVeh('velo', 0x23d5ff, -3, 77.5, Math.PI); parkVeh('velo', 0xffc53d, -4.4, 77.5, Math.PI);
parkVeh('ebike', 0x5ee38a, -7.2, 77.5, Math.PI); parkVeh('ebike', 0xff8fb1, -8.6, 77.5, Math.PI);
parkVeh('scooter', 0xb26bff, -11.2, 77.6, Math.PI); parkVeh('scooter', 0x23d5ff, -12.4, 77.6, Math.PI);
parkVeh('motorrad', 0xff4f7b, 4.6, 77.4, Math.PI);
// weitere Fahrzeuge in der Stadt
parkVeh('auto', 0x23d5ff, -52, -48, Math.PI / 2, 'limo');
parkVeh('velo', 0xff5fa2, -66, -49.5, Math.PI); parkVeh('ebike', 0xffc53d, -68, -49.5, Math.PI);
parkVeh('scooter', 0x5ee38a, PLAZA.x - 3, PLAZA.z + 12.5, 0);
parkVeh('motorrad', 0x2a2450, 78, 76.5, -Math.PI / 2);
parkVeh('velo', 0x7fd8d0, 22.5, 92, Math.PI);
// Ständer der Station
{
  const rack = B(); for (let i = 0; i < 6; i++) rack.tor(.45, .04, 0x8a8aa0, -2.2 - i * 1.6, .1, 78.6, 0, Math.PI / 2, 0, 16);
  rack.box(1.6, 2.4, .1, 0x23d5ff, -15.2, 1.2, 77.4).box(1.4, .5, .12, 0xffffff, -15.2, 2.0, 77.4).box(.12, .9, .12, 0x2a2450, -15.2, .45, 77.4); scene.add(rack.mesh());
}
const vehLabel = v => v.cfg.name;

/* ---------------- Verkehr ---------------- */
const NZ = [...ZR, PROM], NODES = [];
XR.forEach((x, i) => NZ.forEach((z, j) => NODES.push({ x, z, i, j })));
const nodeAt = (i, j) => NODES.find(n => n.i === i && n.j === j);
NODES.forEach(n => { n.nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => nodeAt(n.i + a, n.j + b)).filter(Boolean); });
const traffic = [];
const CARCOL = [0xff5fa2, 0x23d5ff, 0xffc53d, 0xf6efe6, 0xb9a6ff, 0x5ee38a, 0xff9e6d, 0x3d5a80, 0xffffff, 0x2a2450, 0xff4f7b];
function plan(v) {
  const a = v.a, b = v.b, opts = b.nb.filter(n => n !== a), n = opts.length ? pick(opts) : a;
  const d1x = Math.sign(b.x - a.x), d1z = Math.sign(b.z - a.z), d2x = Math.sign(n.x - b.x), d2z = Math.sign(n.z - b.z);
  const L = v.lane, K = v.lane > 3 ? 7.5 : 6.5, r1x = -d1z, r1z = d1x, r2x = -d2z, r2z = d2x;
  const p0 = [b.x - d1x * K + r1x * L, b.z - d1z * K + r1z * L], p2 = [b.x + d2x * K + r2x * L, b.z + d2z * K + r2z * L];
  const straight = d1x === d2x && d1z === d2z, c = straight ? [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2] : [b.x + (r1x + r2x) * L, b.z + (r1z + r2z) * L];
  v.q.push({ x: p0[0], z: p0[1], stop: d1x ? 'h' : 'v' });
  for (let k = 1; k <= 5; k++) { const t = k / 5, u = 1 - t; v.q.push({ x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], z: u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1], turn: !straight }); }
  v.a = b; v.b = n;
}
function spawnTraffic(type, col, style, cruise) {
  const v = makeVehicle(type, col, style);
  if (type !== 'auto') { v.rider = citizen({ hs: pick(['short', 'cap', 'long', 'pony']) }); v.rider.position.set(...v.cfg.seat); v.lean.add(v.rider); posePerson(v.rider, v.cfg.pose); }
  v.lane = type === 'auto' || type === 'motorrad' ? 2.2 : 3.9; v.cruise = cruise; v.q = []; v.stuck = 0; v.ghost = 0;
  for (let tries = 0; tries < 50; tries++) {
    const a = pick(NODES), b = pick(a.nb), t = .25 + Math.random() * .5, dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
    const x = a.x + (b.x - a.x) * t - dz * v.lane, z = a.z + (b.z - a.z) * t + dx * v.lane;
    if (traffic.some(o => Math.hypot(o.x - x, o.z - z) < 12) || Math.hypot(x - 4, z - 70) < 15) continue;
    v.a = a; v.b = b; v.x = x; v.z = z; v.h = Math.atan2(dx, dz); break;
  }
  if (!v.a) { v.a = NODES[0]; v.b = v.a.nb[0]; v.x = v.a.x; v.z = v.a.z; }
  plan(v); v.speed = cruise * .6; traffic.push(v); placeVeh(v); return v;
}
const isPhone = touch && Math.min(screen.width, screen.height) < 600;
for (let i = 0; i < (isPhone ? 9 : 12); i++) spawnTraffic('auto', pick(CARCOL), pick(['limo', 'limo', 'kombi', 'mini', 'van', 'taxi']), 10 + Math.random() * 3);
spawnTraffic('motorrad', 0x3d5a80, null, 12); spawnTraffic('velo', 0xff5fa2, null, 5.5); spawnTraffic('ebike', 0x23d5ff, null, 7.5); spawnTraffic('scooter', 0xffc53d, null, 6);

/* ---------------- Fussgänger ---------------- */
const peds = [];
function addPed(path, loop, extra) {
  const p = citizen(extra); scene.add(p);
  const k = Math.floor(Math.random() * path.length), o = { m: p, path, loop, i: (k + 1) % path.length, dir: 1, x: path[k][0], z: path[k][1], h: 0, sp: 1.7 + Math.random() * .8, wait: 0 };
  if (!loop && o.i === 0) o.i = 1;
  peds.push(o); return o;
}
xBlocks.forEach(([x0, x1], xi) => zBlocks.forEach(([z0, z1], zi) => {
  const e = .8, ring = [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]].map(([x, z]) => [x + (x < (x0 + x1) / 2 ? 1.5 : -1.5), z + (z < (z0 + z1) / 2 ? 1.5 : -1.5)]);
  const n = isPhone ? 1 : (xi + zi) % 2 ? 2 : 1;
  for (let i = 0; i < n; i++) { const o = addPed(Math.random() < .5 ? ring : ring.slice().reverse(), true); o.x += (Math.random() - .5) * 2; }
}));
for (let i = 0; i < (isPhone ? 4 : 7); i++) addPed([[-92, 75.6 + (i % 2) * 1.4], [92, 75.6 + (i % 2) * 1.4]], false);
addPed([[18.6, 93], [18.6, 133]], false); addPed([[21.4, 93], [21.4, 133]], false);
{ const ring = []; for (let k = 0; k < 12; k++) ring.push([PLAZA.x + Math.cos(k / 12 * 6.283) * 6, PLAZA.z + Math.sin(k / 12 * 6.283) * 6]); addPed(ring, true); }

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
  let traf = 0, trafSp = 0;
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
    if (play) { const keep = want; if (look(P.x, P.z, P.w, P.l)) { byPlayer = true; const f = (P.x - v.x) * sh + (P.z - v.z) * ch; if (f - (v.len + P.l) / 2 < 2.2 && v.speed > 4) want = keep; } }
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
    if (play && !ST.paused && v.type !== 'velo' && v.type !== 'scooter' && v.type !== 'ebike') {
      const R = (V ? V.cfg.r * .8 : .45) + 1.2, sx = sh * 1.2, sz = ch * 1.2;
      if ((Math.hypot(P.x - v.x - sx, P.z - v.z - sz) < R || Math.hypot(P.x - v.x + sx, P.z - v.z + sz) < R) && (v.speed > 2.5 || (V && Math.abs(V.speed) > 5))) accident(v);
    }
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
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthTest: true })); s.scale.set(5.4, 1.9, 1); return s;
}
const ringG = new T.TorusGeometry(1.4, .1, 8, 32); ringG.rotateX(Math.PI / 2);
const beamG = new T.CylinderGeometry(1.1, 1.1, 14, 16, 1, true); beamG.translate(0, 7, 0);
function addClue(x, z, data, label, col) {
  const g = new T.Group(); g.position.set(x, 0, z);
  const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: col || 0x23f0ff })); ring.position.y = .15; g.add(ring);
  const beam = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: col || 0x23f0ff, transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); g.add(beam);
  const sp = cardSprite(label); sp.position.y = 2.7; g.add(sp);
  g.userData = { data, sp, ring, t: Math.random() * 6 }; scene.add(g); clues.push(g); return g;
}
function clearClues() { clues.splice(0).forEach(c => { scene.remove(c); c.userData.sp.material.map.dispose(); }); if (npc) { scene.remove(npc); npc = null; } }
function freeSpots(n, minD = 13) {
  const out = []; let tries = 0;
  while (out.length < n && tries++ < 5000) {
    const x = rand(-BX + 3, BX - 3), z = rand(BZ0 + 3, 94);
    if (blocked(x, z, 2.2)) continue;
    if (Math.hypot(x - ST.px, z - ST.pz) < 14) continue;
    if (out.some(p => Math.hypot(p.x - x, p.z - z) < minD)) continue;
    out.push({ x, z });
  }
  return out;
}

/* ---------------- Fälle ---------------- */
function startCase(i) {
  const f = D.faelle[i];
  ST.crashT = 0; ST.stun = 0;
  L = { crashes: 0, i, f, found: 0, need: f.typ === 'M' ? 6 : f.typ === 'X' ? 10 : 8, right: 0, wrong: 0, score: 0, streak: 0, t0: performance.now(), phase: 'search', inter: 0, interMax: 0 };
  clearClues();
  if (ST.veh) leaveVeh(true);
  ST.px = 0; ST.pz = 73.5; ST.heading = Math.PI; ST.yaw = Math.PI; ST.occ = null;
  vehicles.forEach(v => { [v.x, v.z, v.h] = v.home; v.speed = 0; v.lean.rotation.z = 0; placeVeh(v); });
  hero.visible = true;
  if (f.typ === 'M') {
    const ws = shuffle(D.morpheme).slice(0, 8); L.bossWords = ws.slice(6);
    freeSpots(6, 18).forEach((p, k) => addClue(p.x, p.z, { morph: ws[k] }, '???', 0xb26bff));
  } else if (f.typ === 'X') {
    const types = Object.keys(D.wortarten); const spots = freeSpots(14, 12);
    spots.forEach((p, k) => { const ty = types[k % 5]; const w = pick(D.woerter[ty]); addClue(p.x, p.z, { word: w, typ: ty }, w); });
  } else {
    const good = shuffle(D.woerter[f.typ]).slice(0, 13);
    const others = shuffle(Object.keys(D.wortarten).filter(t => t !== f.typ).flatMap(t => shuffle(D.woerter[t]).slice(0, 4).map(w => ({ w, t })))).slice(0, 12);
    const spots = freeSpots(25, 11);
    spots.forEach((p, k) => { const d = k < good.length ? { word: good[k], typ: f.typ } : others[k - good.length] && { word: others[k - good.length].w, typ: others[k - good.length].t }; if (d) addClue(p.x, p.z, d, d.word); });
  }
  showScreen(null); $('#hud').classList.add('on'); ST.mode = 'play'; ST.paused = false;
  $('#hCase').textContent = 'FALL ' + (i + 1) + ' · ' + f.titel.toUpperCase();
  updHud(); toast(f.typ === 'M' ? 'Finde die verschlüsselten Botschaften!' : f.typ === 'X' ? 'Untersuche alle Spuren!' : 'Sammle nur ' + D.wortarten[f.typ].mehrzahl + '!', 'Die Punkte auf der Karte zeigen die Spuren.');
  $('#help').style.opacity = 1; setTimeout(() => $('#help').style.opacity = 0, 9000);
}
function objText() {
  const f = L.f;
  if (L.phase === 'witness') return 'Geh zu ' + f.zeuge + ' (' + POI[f.ort].name + ')';
  if (f.typ === 'M') return 'Botschaften entschlüsselt: ' + L.found + '/' + L.need;
  if (f.typ === 'X') return 'Spuren bestimmt: ' + L.found + '/' + L.need;
  return D.wortarten[f.typ].mehrzahl + ' gefunden: ' + L.found + '/' + L.need;
}
function updHud() {
  $('#hObj').textContent = objText();
  $('#hBar').style.width = Math.min(100, (L.phase === 'witness' ? 100 : L.found / L.need * 100)) + '%';
  $('#hScore').textContent = L.score;
  $('#hStreak').textContent = L.streak > 1 ? 'SERIE x' + L.streak : 'PUNKTE';
}
let toastT = 0;
function toast(a, b = '', col = '#fff') { const t = $('#toast'); t.innerHTML = '<span style="color:' + col + '">' + esc(a) + '</span>' + (b ? '<small>' + esc(b) + '</small>' : ''); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const art = t => (D.wortarten[t].name === 'Nomen' || D.wortarten[t].name === 'Pronomen' ? 'ein ' : D.wortarten[t].name === 'Partikel' ? 'eine ' : 'ein ') + D.wortarten[t].name;

function collect(c) {
  const d = c.userData.data, f = L.f;
  if (f.typ === 'M') { openMorph(d.morph, () => { removeClue(c); afterFind(); }); return; }
  if (f.typ === 'X') { openClassify(d.word, d.typ, () => { removeClue(c); afterFind(); }); return; }
  removeClue(c);
  if (d.typ === f.typ) {
    L.streak++; L.right++; L.found++; const p = 50 + Math.min(5, L.streak - 1) * 10; L.score += p; sGood();
    toast('+' + p + ' · «' + d.word + '»', 'Richtig, das ist ' + art(d.typ) + '.', '#5ee38a');
    afterFind();
  } else {
    L.streak = 0; L.wrong++; L.score = Math.max(0, L.score - 25); sBad();
    toast('Falsche Spur! −25', '«' + d.word + '» ist ' + art(d.typ) + '.', '#ff7a7a'); updHud();
  }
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

/* ---------------- Dialoge ---------------- */
function dlg(html) { ST.paused = true; $('#dlg').innerHTML = html; showScreen('sDlg'); }
function closeDlg() { showScreen(null); ST.paused = false; last = performance.now(); }
const typeBtns = () => Object.entries(D.wortarten).map(([k, v]) => '<button data-t="' + k + '" style="background:' + v.farbe + ';box-shadow:0 4px 0 #0005">' + v.name + '</button>').join('');

function openClassify(word, typ, done) {
  dlg('<div class="mut">SPUR UNTERSUCHEN</div><h2>Welche Wortart ist das?</h2><div class="big">' + esc(word) + '</div><div class="types">' + typeBtns() + '</div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
  $('#dlg .types').onclick = e => {
    const b = e.target.closest('button[data-t]'); if (!b) return;
    $('#dlg .types').onclick = null; const ok = b.dataset.t === typ; L.found++;
    if (ok) { L.right++; L.streak++; const p = 60 + Math.min(5, L.streak - 1) * 10; L.score += p; sGood(); $('#fb').innerHTML = '<span style="color:var(--ok)">Richtig! +' + p + '</span>'; }
    else { L.wrong++; L.streak = 0; sBad(); $('#fb').innerHTML = '<span style="color:#ff8a8a">Leider nicht. «' + esc(word) + '» ist ' + esc(art(typ)) + '.</span>'; }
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
  if (f.typ === 'M') { // Boss: zwei schwere Wörter
    let k = 0; const next = () => { if (k >= L.bossWords.length) return finish(); openMorph(L.bossWords[k++], next, 'DER SILBENDIEB: «Das schaffst du nie!»'); };
    dlg('<div class="mut">BOSS</div><h2>Der Silbendieb ist gestellt!</h2><div class="quote">«Ha! Zwei Botschaften habe ich noch versteckt. Wenn du sie zerlegen kannst, gebe ich alle Silben zurück.»</div><div class="row"><button id="go">Los!</button></div>');
    $('#go').onclick = next; return;
  }
  const ss = shuffle(D.saetze).filter(s => f.typ === 'X' || s.includes('/' + f.typ)).slice(0, 3);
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
      words.forEach((w, i) => { const el = $('#q [data-i="' + i + '"]'); el.classList.remove('sel'); const want = w.t === f.typ; if (want) n++; if (want && sel.has(i)) { tp++; el.classList.add('ok'); } else if (!want && sel.has(i)) { fp++; el.classList.add('bad'); } else if (want) el.classList.add('miss'); });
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
  const idx = shuffle(words.map((w, i) => i)).slice(0, 3).sort((a, b) => a - b); let j = 0, got = 0;
  const step = () => {
    if (j >= idx.length) { const pts = Math.round(got / idx.length * 100); L.score += pts; L.inter += pts; L.interMax += 100; return next(); }
    const cur = idx[j];
    dlg('<div class="mut">VERHÖR · WORT ' + (j + 1) + '/3</div><h2>Welche Wortart ist das markierte Wort?</h2><div class="quote">«' + words.map((w, i) => '<span class="w' + (i === cur ? ' hi' : '') + '">' + esc(w.w) + '</span>').join(' ') + '»</div><div class="types">' + typeBtns() + '</div><div class="fb" id="fb"></div><div class="row" id="nx"></div>');
    $('#dlg .types').onclick = e => {
      const b = e.target.closest('button[data-t]'); if (!b) return; $('#dlg .types').onclick = null;
      const ok = b.dataset.t === words[cur].t; if (ok) { got++; sGood(); } else sBad();
      b.style.outline = '4px solid ' + (ok ? 'var(--ok)' : 'var(--bad)');
      $('#fb').innerHTML = ok ? '<span style="color:var(--ok)">Richtig!</span>' : '<span style="color:#ff8a8a">«' + esc(words[cur].w.replace(/[.,!?]/g, '')) + '» ist ' + esc(art(words[cur].t)) + '.</span>';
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
  const p = prof(); const old = p.best[L.i]; p.best[L.i] = Math.max(old, L.score); p.stars[L.i] = Math.max(p.stars[L.i], stars); save();
  ST.paused = true; ST.mode = 'result'; $('#hud').classList.remove('on'); clearClues(); sWin();
  $('#rTitle').textContent = L.i === NL - 1 ? 'Die grosse Akte ist geschlossen!' : f.boss ? 'Silbendieb überführt!' : 'Fall gelöst!';
  $('#rStars').innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
  $('#rTab').innerHTML = [['Spuren richtig', L.right + ' von ' + (L.right + L.wrong)], ['Verhör', Math.round(interAcc * 100) + ' %'], ['Zeitbonus', '+' + timeBonus], ...(L.crashes ? [['Zusammenstösse', L.crashes + ' (−' + L.crashes * 20 + ')']] : []), ['Punkte', '<b>' + L.score + '</b>']].map(r => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td></tr>').join('');
  $('#rBest').textContent = L.score > old ? 'Neuer Bestwert für diesen Fall!' : 'Dein Bestwert bleibt ' + old + ' Punkte.';
  $('#rNext').style.display = L.i < NL - 1 ? '' : 'none';
  showScreen('sResult');
}

/* ---------------- Bildschirme ---------------- */
function showScreen(id) { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { const id = g.dataset.go; if (id === 'sCases') openCases(); else showScreen(id); } });
function openTitle() {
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
$('#bLoadGo').onclick = () => {
  const r = readCodes($('#iCode').value);
  if (!r.length) { $('#loadFb').textContent = 'Dieser Code ist ungültig. Bitte genau kopieren.'; return; }
  const c = r[0]; const id = newProfile(c.name, c.klasse); const p = store.profiles[id];
  c.best.forEach((v, i) => p.best[i] = v); c.stars.forEach((v, i) => p.stars[i] = v); save(); openCases();
};
function openCases() {
  const p = prof(); if (!p) return openTitle();
  ST.mode = 'cases'; ST.paused = true; $('#hud').classList.remove('on');
  $('#cWho').textContent = 'Akte von ' + p.name; $('#cTot').textContent = total(p) + ' Punkte · ' + starsOf(p) + ' von ' + NL * 3 + ' Sternen';
  $('#caseGrid').innerHTML = D.faelle.map((f, i) => {
    const open = i === 0 || p.stars[i - 1] > 0, wa = D.wortarten[f.typ];
    const tag = f.typ === 'M' ? ['Morpheme', '#b26bff'] : f.typ === 'X' ? ['Alles gemischt', '#ff8a3d'] : [wa.mehrzahl, wa.farbe];
    return '<button class="case' + (open ? '' : ' lock') + (f.boss ? ' boss' : '') + '" data-c="' + i + '"><span class="n">FALL ' + (i + 1) + (f.boss ? ' · BOSS' : '') + '</span><h3>' + esc(f.titel) + '</h3><span class="tag" style="background:' + tag[1] + '">' + tag[0] + '</span><span class="st">' + (open ? '★'.repeat(p.stars[i]) + '<i>' + '★'.repeat(3 - p.stars[i]) + '</i>' : '🔒') + '</span>' + (p.best[i] ? '<span class="n">Bestwert ' + p.best[i] + '</span>' : '') + '</button>';
  }).join('');
  showScreen('sCases');
}
$('#caseGrid').onclick = e => { const b = e.target.closest('[data-c]'); if (b) openBrief(+b.dataset.c); };
$('#bSwitch').onclick = openTitle;
function openBrief(i) {
  const f = D.faelle[i]; L = { i };
  $('#bNum').textContent = 'FALL ' + (i + 1) + (f.boss ? ' · BOSSLEVEL' : '');
  $('#bTitle').textContent = f.titel; $('#bStory').textContent = f.story; $('#bRule').textContent = f.regel; $('#bProbe').textContent = f.probe;
  $('#bSteps').textContent = f.typ === 'M' ? 'Ablauf: Finde 6 verschlüsselte Botschaften in der Stadt und zerlege sie. Dann stellst du den Silbendieb.' : f.typ === 'X' ? 'Ablauf: Untersuche 10 Spuren und bestimme jeweils die Wortart. Danach folgt das Schlussverhör.' : 'Ablauf: Lauf oder fahr durch die Stadt und sammle 8 ' + D.wortarten[f.typ].mehrzahl + '. Falsche Wörter geben Abzug. Danach verhörst du ' + f.zeuge + '.';
  $('#bGo').onclick = () => startCase(i);
  showScreen('sBrief');
}
$('#rAgain').onclick = () => openBrief(L.i);
$('#rNext').onclick = () => openBrief(L.i + 1);
$('#pause').onclick = () => { if (ST.mode === 'play') { ST.paused = true; showScreen('sPause'); } };
$('#bResume').onclick = () => { showScreen(null); ST.paused = false; last = performance.now(); };
$('#bAbort').onclick = () => { clearClues(); openCases(); };
// Rangliste
function rankRows(list) {
  list.sort((a, b) => total(b) - total(a) || starsOf(b) - starsOf(a));
  if (!list.length) return '<p class="mut">Noch keine Einträge.</p>';
  return '<table><tr><th>Rang</th><th>Name</th><th>Klasse</th><th class="r">Sterne</th><th class="r">Punkte</th></tr>' + list.map((p, i) => '<tr><td>' + (i + 1) + '.</td><td>' + esc(p.name) + '</td><td>' + esc(p.klasse) + '</td><td class="r">' + starsOf(p) + '</td><td class="r"><b>' + total(p) + '</b></td></tr>').join('') + '</table>';
}
$('#bRank').onclick = () => { $('#rankDev').innerHTML = rankRows(Object.values(store.profiles)); $('#myCode').textContent = makeCode(prof()); $('#copyFb').textContent = ''; tab(0); showScreen('sRank'); };
function tab(n) { $('#tDev').classList.toggle('off', n !== 0); $('#tCls').classList.toggle('off', n !== 1); $('#rankDev').style.display = n ? 'none' : ''; $('#rankCls').style.display = n ? '' : 'none'; }
$('#tDev').onclick = () => tab(0); $('#tCls').onclick = () => tab(1);
async function copyText(t, fb) { try { await navigator.clipboard.writeText(t); fb.textContent = 'Kopiert!'; } catch (e) { fb.textContent = 'Bitte den Text markieren und kopieren.'; } }
$('#bCopy').onclick = () => copyText($('#myCode').textContent, $('#copyFb'));
// Lehrperson
function teacherDraw() { $('#tTable').innerHTML = rankRows(Object.values(store.teacher)); }
$('#bTeacher').onclick = () => { teacherDraw(); $('#tFb').textContent = ''; showScreen('sTeacher'); };
$('#tAdd').onclick = () => {
  const r = readCodes($('#tCodes').value); r.forEach(c => { store.teacher[(c.name + '|' + c.klasse).toLowerCase()] = c; }); save();
  $('#tFb').textContent = r.length ? r.length + ' Codes eingelesen.' : 'Keine gültigen Codes gefunden.'; $('#tCodes').value = ''; teacherDraw();
};
$('#tClear').onclick = () => { if ($('#tClear').dataset.sure) { store.teacher = {}; save(); teacherDraw(); $('#tClear').textContent = 'Liste leeren'; delete $('#tClear').dataset.sure; } else { $('#tClear').dataset.sure = 1; $('#tClear').textContent = 'Wirklich leeren?'; } };
$('#tCopy').onclick = () => { const l = Object.values(store.teacher).sort((a, b) => total(b) - total(a)); copyText(l.map((p, i) => (i + 1) + '. ' + p.name + ' (' + p.klasse + '): ' + total(p) + ' Punkte, ' + starsOf(p) + ' Sterne').join('\n'), $('#tFb')); };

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
const bRun = $('#bRun'); bRun.addEventListener('touchstart', e => { runBtn = true; e.preventDefault(); }, { passive: false }); bRun.addEventListener('touchend', () => runBtn = false);
$('#bCar').addEventListener('click', () => toggleVeh());
function toggleView() { ST.fp = !ST.fp; $('#bView').textContent = ST.fp ? 'Verfolger-Sicht' : 'Ich-Perspektive'; $('#bView').setAttribute('aria-pressed', ST.fp); tone(520, .06); }
$('#bView').addEventListener('click', e => { e.stopPropagation(); toggleView(); });
function nearVeh() {
  let best = null, bd = 1e9;
  for (const v of vehicles) { const d = Math.hypot(ST.px - v.x, ST.pz - v.z); if (d < v.cfg.near && d < bd) { bd = d; best = v; } }
  return best;
}
function enterVeh(v) {
  ST.veh = v; v.speed = 0; v.vx = v.vz = 0; v.ph = 0; mouse.steer = 0;
  if (!touch && !store.mouseTip) { store.mouseTip = 1; save(); setTimeout(() => toast('Fahren mit der Maus', 'Linke Taste halten = Gas, ziehen = lenken, rechte Taste = Bremse, Leertaste = Handbremse zum Driften'), 400); } ST.yaw = v.h; ST.heading = v.h; ST.occ = null;
  v.lean.add(hero); hero.position.set(...v.seat); hero.rotation.set(0, 0, 0); posePerson(hero, v.type === 'auto' ? 'drive' : v.cfg.pose);
  if (v.type === 'auto' || v.type === 'motorrad') { tone(420, .1); tone(560, .1, 'sine', .08, .08); noiseHit(300, .4, .08, 'lowpass', 1, .15); } else tone(900, .06, 'triangle', .05);
}
function leaveVeh(force) {
  const v = ST.veh, d = v.cfg.exitD; let spot = null;
  for (const s of [1, -1]) { const sx = v.x - Math.cos(v.h) * d * s, sz = v.z + Math.sin(v.h) * d * s; if (!blocked(sx, sz, .6)) { spot = [sx, sz]; break; } }
  if (!spot) { if (!force) { toast('Hier kannst du nicht absteigen.'); return; } spot = [v.x, v.z]; }
  ST.veh = null; v.speed = 0; v.vx = v.vz = 0; v.lean.rotation.z = 0; scene.add(hero); ST.px = spot[0]; ST.pz = spot[1]; ST.heading = ST.yaw = v.h; ST.occ = null;
  const u = hero.userData; u.armL.rotation.z = u.armR.rotation.z = 0; u.root.rotation.x = 0; animPerson(hero, 0, 0);
  hero.position.set(ST.px, 0, ST.pz); hero.rotation.set(0, ST.heading, 0); tone(300, .1);
}
function toggleVeh() { if (ST.veh) leaveVeh(); else { const v = nearVeh(); if (v) enterVeh(v); } }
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
const mini = $('#mini'), mg = mini.getContext('2d'), MS = 312, MR = 70; // Radius in Welt-Einheiten
const mapC = document.createElement('canvas'); mapC.width = mapC.height = 600; {
  const g = mapC.getContext('2d'), k = 600 / 400, W = (x) => (x + 200) * k;
  g.fillStyle = '#f0cd96'; g.fillRect(0, 0, 600, 600); g.fillStyle = '#19b3b8'; g.fillRect(0, W(SEA), 600, 600);
  g.fillStyle = '#e9d6c8'; g.fillRect(W(-BX - 10), W(BZ0 - 10), (BX * 2 + 20) * k, (PROM + 16 - BZ0) * k);
  g.fillStyle = '#4a4262'; XR.forEach(x => g.fillRect(W(x - 5), W(BZ0), 10 * k, (PROM - BZ0) * k)); ZR.forEach(z => g.fillRect(W(-BX), W(z - 5), BX * 2 * k, 10 * k)); g.fillRect(W(-BX - 5), W(PROM - 6), (BX * 2 + 10) * k, 12 * k);
  g.fillStyle = '#b07a52'; g.fillRect(W(PIER.x0), W(PIER.z0), 8 * k, (PIER.z1 - PIER.z0) * k);
  g.fillStyle = '#b9a6ff'; solids.forEach(s => g.fillRect(W(s.x0), W(s.z0), (s.x1 - s.x0) * k, (s.z1 - s.z0) * k));
}
function drawMini() {
  const px = ST.px, pz = ST.pz, s = MS / (MR * 2), k = 600 / 400;
  mg.save(); mg.clearRect(0, 0, MS, MS); mg.beginPath(); mg.arc(MS / 2, MS / 2, MS / 2, 0, 7); mg.clip();
  mg.translate(MS / 2, MS / 2); mg.rotate(ST.yaw + Math.PI); mg.scale(-1, 1);
  mg.drawImage(mapC, (px + 200) * k - MR * k, (pz + 200) * k - MR * k, MR * 2 * k, MR * 2 * k, -MS / 2, -MS / 2, MS, MS);
  const dot = (x, z, c, r) => { mg.fillStyle = c; mg.beginPath(); mg.arc((x - px) * s, (z - pz) * s, r, 0, 7); mg.fill(); mg.strokeStyle = '#1b1036'; mg.lineWidth = 3; mg.stroke(); };
  clues.forEach(c => dot(c.position.x, c.position.z, '#23f0ff', 9));
  if (npc) dot(npc.position.x, npc.position.z, '#ffc53d', 14);
  vehicles.forEach(v => { if (v !== ST.veh && Math.hypot(v.x - px, v.z - pz) < MR) dot(v.x, v.z, v.type === 'auto' ? '#ff5fa2' : '#9fe3b4', v.type === 'auto' ? 8 : 6); });
  mg.restore();
  mg.save(); mg.translate(MS / 2, MS / 2); const h = ST.heading - ST.yaw; mg.rotate(-h);
  mg.fillStyle = '#fff'; mg.strokeStyle = '#1b1036'; mg.lineWidth = 4; mg.beginPath(); mg.moveTo(0, -18); mg.lineTo(12, 14); mg.lineTo(0, 7); mg.lineTo(-12, 14); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
}

/* ---------------- Hauptschleife ---------------- */
let last = performance.now(), time = 0;
const camPos = new T.Vector3(), camTarget = new T.Vector3(), tmp = new T.Vector3();
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 70 : 58; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function camOccl(tx, ty, tz, x, y, z) {
  for (let i = 1; i <= 10; i++) { const f = i / 10, X = tx + (x - tx) * f, Y = ty + (y - ty) * f, Z = tz + (z - tz) * f; for (const s of solids) if (X > s.x0 && X < s.x1 && Z > s.z0 && Z < s.z1 && Y < s.h + .5) return Math.max(.25, f - .12); }
  return 1;
}
function update(dt) {
  let ix = 0, iy = 0;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
  ix += joy.x; iy += joy.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const nv = !ST.veh && nearVeh();
  if (nv && !touch) $('#carHint').textContent = nv.cfg.name + ': F drücken zum ' + (nv.cfg.verb === 'einsteigen' ? 'Einsteigen' : 'Aufsteigen');
  $('#carHint').style.display = nv && !touch ? 'block' : 'none';
  $('#bCar').style.display = touch && (nv || ST.veh) ? 'block' : 'none'; $('#bCar').textContent = ST.veh ? 'RAUS' : nv ? nv.cfg.btn : '';

  if (ST.crashT > 0) ST.crashT -= dt;
  if (ST.stun > 0) { ST.stun -= dt; ix = iy = 0; }
  $('#bRun').textContent = ST.veh ? 'BREMSE' : 'RENNEN';
  if (ST.veh) {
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
    hero.position.set(ST.px, 0, ST.pz); hero.rotation.y = ST.heading;
    hero.rotation.z = ST.stun > 0 ? Math.sin(ST.stun * 18) * .18 * ST.stun : 0;
  }
  hero.visible = !ST.fp && (!ST.veh || ST.veh.showRider);

  // Spuren
  const pr = ST.veh ? ST.veh.cfg.hit : 2.3;
  for (const c of clues) { if (Math.hypot(c.position.x - ST.px, c.position.z - ST.pz) < pr) { if (ST.veh) ST.veh.speed *= .3; collect(c); break; } }
  if (L && L.phase === 'witness' && npc && Math.hypot(npc.position.x - ST.px, npc.position.z - ST.pz) < (ST.veh ? 5 : 3.5)) { L.phase = 'talk'; if (ST.veh) ST.veh.speed = 0; openWitness(); }
}
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

function animateWorld(dt) {
  time += dt;
  const p = waterGeo.attributes.position, a = p.array;
  for (let i = 0; i < a.length; i += 3) a[i + 1] = wBase[i + 1] + Math.sin(wBase[i] * .08 + time * 1.3) * .35 + Math.cos(wBase[i + 2] * .11 + time * .9) * .3;
  p.needsUpdate = true;
  clues.forEach(c => { const u = c.userData; u.t += dt; u.sp.position.y = 2.7 + Math.sin(u.t * 2) * .25; u.ring.scale.setScalar(1 + Math.sin(u.t * 3) * .08); });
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
    camTarget.set(ST.px, c ? c.camH : 1.9, ST.pz);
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
  if (!(L && L.phase === 'witness' && npc)) { a.style.display = 'none'; return; }
  tmp.set(npc.position.x, 3, npc.position.z).project(cam);
  const on = tmp.z < 1 && Math.abs(tmp.x) < .9 && Math.abs(tmp.y) < .85;
  let sx = (tmp.x * .5 + .5) * innerWidth, sy = (-tmp.y * .5 + .5) * innerHeight;
  if (tmp.z > 1) { sx = innerWidth - sx; sy = innerHeight - sy; }
  if (on) { a.style.display = 'none'; return; }
  const cx = innerWidth / 2, cy = innerHeight / 2, ang = Math.atan2(sy - cy, sx - cx);
  const rx2 = innerWidth / 2 - 50, ry2 = innerHeight / 2 - 70, k = Math.min(rx2 / Math.abs(Math.cos(ang) || 1e-3), ry2 / Math.abs(Math.sin(ang) || 1e-3));
  a.style.display = 'block'; a.style.left = cx + Math.cos(ang) * k + 'px'; a.style.top = cy + Math.sin(ang) * k + 'px'; a.style.transform = 'rotate(' + (ang + Math.PI / 2) + 'rad)';
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (ST.mode === 'play' && !ST.paused) update(dt);
  const life = updateLife(dt); animateWorld(dt); animateDetails(dt); animFx(dt); placeCamera(dt);
  soundUpdate(dt, { z: ST.mode === 'play' ? ST.pz : 60, veh: ST.mode === 'play' && ST.veh ? ST.veh.type : null, speed: ST.mode === 'play' && !ST.paused && ST.veh ? ST.veh.speed : 0, traffic: life.traffic, trafSp: life.trafSp, slip: ST.mode === 'play' && !ST.paused && ST.veh ? ST.veh.slip : 0 });
  R.render(scene, cam);
  if (ST.mode === 'play') { drawMini(); arrowHud(); }
}

/* Start */
(document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => {
  $('#loading').remove(); openTitle(); requestAnimationFrame(frame);
});

/* Zugriff für Tests und Trailer */
window.PH = { update, keys, mouse, updateLife, blocked, cam: v => camOv = v, hero, vehicles, traffic, peds, enterVeh, leaveVeh, nearVeh, animPerson, posePerson, toast, openMorph, openClassify, ST, startCase, collect, clues: () => clues, openWitness, finish, openCases, openTitle, get L() { return L; }, store, makeCode, readCodes, newProfile, camPos };
}
