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

/* ---------------- Ton ---------------- */
let AC = null;
function tone(f, d = .12, type = 'sine', v = .08, when = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + .02);
  } catch (e) {}
}
const sGood = () => { tone(660, .1, 'triangle'); tone(990, .16, 'triangle', .08, .08); };
const sBad = () => { tone(220, .22, 'sawtooth', .05); };
const sWin = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .08, i * .12));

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
    if (srnd() < .18) { addPalm(lx, lz, 1.1); return; }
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
for (let i = 0; i < 14; i++) {
  const x = -85 + i * 13 + srnd() * 4, z = 76 + srnd() * 14; if (Math.abs(x - 20) < 7 || Math.abs(x + 60) < 6 || Math.abs(x - LH.x) < 6) continue;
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

/* ---------------- Figuren ---------------- */
function person(coat, hatC, accent, opts = {}) {
  const g = new T.Group(), M = c => lam(c), skin = M(opts.skin || 0xf1c09a);
  const limb = (w, h, c, x, y) => { const piv = new T.Group(); piv.position.set(x, y, 0); const m = new T.Mesh(new T.BoxGeometry(w, h, w), M(c)); m.position.y = -h / 2; m.castShadow = true; piv.add(m); g.add(piv); return piv; };
  const legL = limb(.26, .95, 0x2a2450, -.16, .95), legR = limb(.26, .95, 0x2a2450, .16, .95);
  [legL, legR].forEach(l => { const s = new T.Mesh(new T.BoxGeometry(.3, .16, .42), M(0x1b1036)); s.position.set(0, -.95, .06); l.add(s); });
  const body = new T.Mesh(new T.CylinderGeometry(.36, .5, 1.3, 10), M(coat)); body.position.y = 1.42; body.castShadow = true; g.add(body);
  const belt = new T.Mesh(new T.CylinderGeometry(.43, .45, .1, 10), M(0x4a3020)); belt.position.y = 1.4; g.add(belt);
  const scarf = new T.Mesh(new T.CylinderGeometry(.3, .36, .18, 10), M(accent)); scarf.position.y = 2.06; g.add(scarf);
  const armL = limb(.2, .82, coat, -.5, 1.98), armR = limb(.2, .82, coat, .5, 1.98);
  [armL, armR].forEach(a => { const h = new T.Mesh(new T.SphereGeometry(.13, 8, 6), skin); h.position.y = -.88; a.add(h); });
  const head = new T.Mesh(new T.SphereGeometry(.3, 14, 10), skin); head.position.y = 2.38; head.castShadow = true; g.add(head);
  if (opts.hair) { const hr = new T.Mesh(new T.SphereGeometry(.32, 12, 8, 0, 6.3, 0, 1.6), M(opts.hair)); hr.position.y = 2.42; g.add(hr); }
  if (hatC) {
    const brim = new T.Mesh(new T.CylinderGeometry(.56, .56, .05, 18), M(hatC)); brim.position.y = 2.56; brim.castShadow = true; g.add(brim);
    const crown = new T.Mesh(new T.CylinderGeometry(.29, .34, .32, 14), M(hatC)); crown.position.y = 2.74; g.add(crown);
    const band = new T.Mesh(new T.CylinderGeometry(.345, .345, .08, 14), M(accent)); band.position.y = 2.63; g.add(band);
  }
  const glasses = new T.Mesh(new T.BoxGeometry(.46, .1, .07), M(0x120a28)); glasses.position.set(0, 2.42, .27); g.add(glasses);
  const mouth = new T.Mesh(new T.BoxGeometry(.14, .035, .04), M(0x8a3b3b)); mouth.position.set(0, 2.24, .285); g.add(mouth);
  const nose = new T.Mesh(new T.BoxGeometry(.07, .09, .08), skin); nose.position.set(0, 2.33, .3); g.add(nose);
  if (opts.lupe) { const ring = new T.Mesh(new T.TorusGeometry(.16, .035, 6, 16), M(0xffc53d)); ring.position.set(0, -.98, .2); ring.rotation.y = Math.PI / 2; armR.add(ring); }
  g.userData = { legL, legR, armL, armR, ph: 0 };
  return g;
}
function animPerson(p, speed, dt) {
  const u = p.userData; u.ph += dt * (2 + speed * 1.25); const a = Math.min(speed / 7, 1.2) * .7, s = Math.sin(u.ph) * a;
  u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s * .8; u.armR.rotation.x = s * .8;
}
const hero = person(0xc9a36b, 0x5a3a24, 0x23d5ff, { lupe: true }); scene.add(hero);

function makeCar() {
  const g = new T.Group();
  const body = new T.Mesh(new T.BoxGeometry(2.3, .75, 4.6), lam(0xff5fa2)); body.position.y = .75; body.castShadow = true; g.add(body);
  const hood = new T.Mesh(new T.BoxGeometry(2.1, .3, 1.6), lam(0xff7fb6)); hood.position.set(0, 1.25, 1.3); g.add(hood);
  const stripe = new T.Mesh(new T.BoxGeometry(.5, .05, 4.62), lam(0xffffff)); stripe.position.set(0, 1.14, 0); g.add(stripe);
  const ws = new T.Mesh(new T.BoxGeometry(2, .7, .08), new T.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: .55 })); ws.position.set(0, 1.55, .45); ws.rotation.x = -.35; g.add(ws);
  const seat = new T.Mesh(new T.BoxGeometry(1.9, .7, .4), lam(0xf6efe6)); seat.position.set(0, 1.35, -.6); g.add(seat);
  const wheels = [];
  [[-1.1, 1.45], [1.1, 1.45], [-1.1, -1.45], [1.1, -1.45]].forEach(([x, z]) => { const w = new T.Mesh(new T.CylinderGeometry(.45, .45, .35, 14), lam(0x1b1036)); w.rotation.z = Math.PI / 2; w.position.set(x, .45, z); g.add(w); wheels.push(w); });
  [-.75, .75].forEach(x => { const l = new T.Mesh(new T.BoxGeometry(.4, .2, .05), new T.MeshBasicMaterial({ color: 0xfff2a8 })); l.position.set(x, .85, 2.31); g.add(l); });
  g.userData.wheels = wheels; return g;
}
const car = makeCar(); scene.add(car);

/* ---------------- Spielzustand ---------------- */
const ST = { mode: 'title', paused: true, inCar: false, yaw: 0, px: 0, pz: 52, heading: 0, speed: 0, carSpeed: 0, carH: 0, cx: 8, cz: 52 };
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
function moveCircle(o, dx, dz, r) {
  let hit = false;
  if (!blocked(o.x + dx, o.z, r)) o.x += dx; else hit = true;
  if (!blocked(o.x, o.z + dz, r)) o.z += dz; else hit = true;
  return hit;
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
  L = { i, f, found: 0, need: f.typ === 'M' ? 6 : f.typ === 'X' ? 10 : 8, right: 0, wrong: 0, score: 0, streak: 0, t0: performance.now(), phase: 'search', inter: 0, interMax: 0 };
  clearClues();
  ST.px = 4; ST.pz = 52; ST.heading = Math.PI; ST.yaw = Math.PI; ST.inCar = false; ST.cx = 10; ST.cz = 50; ST.carH = Math.PI / 2; ST.carSpeed = 0;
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
    npc = L.f.boss ? person(0x2a1b4a, 0x111111, 0xb26bff, { skin: 0xe8b48c }) : person(pick([0xff8fb1, 0x7fd8d0, 0xffd29a, 0xb9a6ff]), null, 0xffc53d, { hair: pick([0x3a2414, 0xd9a441, 0x1b1036]), skin: pick([0xf1c09a, 0xc68a5e, 0x8d5a3a]) });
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
  $('#rTab').innerHTML = [['Spuren richtig', L.right + ' von ' + (L.right + L.wrong)], ['Verhör', Math.round(interAcc * 100) + ' %'], ['Zeitbonus', '+' + timeBonus], ['Punkte', '<b>' + L.score + '</b>']].map(r => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td></tr>').join('');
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
    if (e.code === 'KeyF' || e.code === 'Enter') toggleCar();
    if (e.code === 'KeyV' || e.code === 'KeyC') toggleView();
    if (e.code === 'Escape' || e.code === 'KeyP') $('#pause').onclick();
  }
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
R.domElement.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') drag = { x: e.clientX }; });
const turnBy = d => { if (!ST.inCar && ST.mode === 'play' && !ST.paused) ST.heading -= d; };
addEventListener('pointermove', e => { if (drag && e.pointerType === 'mouse') { turnBy((e.clientX - drag.x) * .006); drag.x = e.clientX; } });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') drag = null; });
// Touch
let camTouch = null;
$('#joy').addEventListener('touchstart', e => { const t = e.changedTouches[0]; joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; for (const el of [$('#joyb'), $('#joyk')]) { el.style.display = 'block'; el.style.left = t.clientX + 'px'; el.style.top = t.clientY + 'px'; } e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; } joy.x = dx / m; joy.y = -dy / m; $('#joyk').style.left = joy.ox + dx + 'px'; $('#joyk').style.top = joy.oy + dy + 'px'; }
    else if (camTouch && t.identifier === camTouch.id) { turnBy((t.clientX - camTouch.x) * .008); camTouch.x = t.clientX; }
  }
}, { passive: true });
R.domElement.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (t.clientX > innerWidth * .45) camTouch = { id: t.identifier, x: t.clientX }; }, { passive: true });
addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy = { x: 0, y: 0, id: null }; $('#joyb').style.display = $('#joyk').style.display = 'none'; } if (camTouch && t.identifier === camTouch.id) camTouch = null; } });
const bRun = $('#bRun'); bRun.addEventListener('touchstart', e => { runBtn = true; e.preventDefault(); }, { passive: false }); bRun.addEventListener('touchend', () => runBtn = false);
$('#bCar').addEventListener('click', () => toggleCar());
function toggleView() { ST.fp = !ST.fp; $('#bView').textContent = ST.fp ? 'Verfolger-Sicht' : 'Ich-Perspektive'; $('#bView').setAttribute('aria-pressed', ST.fp); tone(520, .06); }
$('#bView').addEventListener('click', e => { e.stopPropagation(); toggleView(); });
function nearCar() { return Math.hypot(ST.px - ST.cx, ST.pz - ST.cz) < 4.5; }
function toggleCar() {
  if (ST.inCar) {
    const sx = ST.cx - Math.cos(ST.carH) * 2.6, sz = ST.cz + Math.sin(ST.carH) * 2.6;
    if (blocked(sx, sz, .6)) { toast('Hier kannst du nicht aussteigen.'); return; }
    ST.inCar = false; ST.px = sx; ST.pz = sz; ST.carSpeed = 0; ST.heading = ST.carH; tone(300, .1);
  } else if (nearCar()) { ST.inCar = true; ST.yaw = ST.carH; tone(420, .1); tone(560, .1, 'sine', .08, .08); }
}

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
  const px = ST.inCar ? ST.cx : ST.px, pz = ST.inCar ? ST.cz : ST.pz, s = MS / (MR * 2), k = 600 / 400;
  mg.save(); mg.clearRect(0, 0, MS, MS); mg.beginPath(); mg.arc(MS / 2, MS / 2, MS / 2, 0, 7); mg.clip();
  mg.translate(MS / 2, MS / 2); mg.rotate(ST.yaw + Math.PI); mg.scale(-1, 1);
  mg.drawImage(mapC, (px + 200) * k - MR * k, (pz + 200) * k - MR * k, MR * 2 * k, MR * 2 * k, -MS / 2, -MS / 2, MS, MS);
  const dot = (x, z, c, r) => { mg.fillStyle = c; mg.beginPath(); mg.arc((x - px) * s, (z - pz) * s, r, 0, 7); mg.fill(); mg.strokeStyle = '#1b1036'; mg.lineWidth = 3; mg.stroke(); };
  clues.forEach(c => dot(c.position.x, c.position.z, '#23f0ff', 9));
  if (npc) dot(npc.position.x, npc.position.z, '#ffc53d', 14);
  if (!ST.inCar) dot(ST.cx, ST.cz, '#ff5fa2', 8);
  mg.restore();
  mg.save(); mg.translate(MS / 2, MS / 2); const h = (ST.inCar ? ST.carH : ST.heading) - ST.yaw; mg.rotate(-h);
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
  const near = !ST.inCar && nearCar();
  $('#carHint').style.display = near && !touch ? 'block' : 'none';
  $('#bCar').style.display = touch && (near || ST.inCar) ? 'block' : 'none'; $('#bCar').textContent = ST.inCar ? 'RAUS' : 'AUTO';

  if (ST.inCar) {
    const max = 30, acc = iy > 0 ? 16 * iy : iy < 0 ? (ST.carSpeed > 0 ? 30 : 10) * iy : -Math.sign(ST.carSpeed) * Math.min(Math.abs(ST.carSpeed), 8 * dt) / dt;
    ST.carSpeed = Math.max(-10, Math.min(max, ST.carSpeed + acc * dt));
    const steer = ix * dt * 2.2 * Math.min(1, Math.abs(ST.carSpeed) / 6) * Math.sign(ST.carSpeed || 1);
    ST.carH -= steer;
    const o = { x: ST.cx, z: ST.cz };
    if (moveCircle(o, Math.sin(ST.carH) * ST.carSpeed * dt, Math.cos(ST.carH) * ST.carSpeed * dt, 1.9)) { if (Math.abs(ST.carSpeed) > 8) tone(120, .12, 'square', .04); ST.carSpeed *= -.25; }
    ST.cx = o.x; ST.cz = o.z; ST.px = o.x; ST.pz = o.z; ST.heading = ST.carH;
    ST.yaw += angDiff(ST.carH, ST.yaw) * Math.min(1, dt * 10);
    ST.speed = Math.abs(ST.carSpeed);
  } else {
    // Panzersteuerung: vor/zurück entlang der Blickrichtung, links/rechts dreht die Figur
    ST.heading -= ix * dt * 2.8;
    const run = keys.ShiftLeft || keys.ShiftRight || runBtn, ml = Math.abs(iy);
    const sp = (iy < 0 ? 5 : run ? 13 : 7.5) * Math.min(1, ml);
    if (ml > .05) { const dir = Math.sign(iy), o = { x: ST.px, z: ST.pz }; moveCircle(o, Math.sin(ST.heading) * sp * dir * dt, Math.cos(ST.heading) * sp * dir * dt, .55); ST.px = o.x; ST.pz = o.z; }
    ST.yaw = ST.heading;
    ST.speed = ml > .05 ? sp : 0;
    animPerson(hero, ST.speed, dt);
  }
  hero.visible = !ST.inCar && !ST.fp; hero.position.set(ST.px, 0, ST.pz); hero.rotation.y = ST.heading;
  car.position.set(ST.cx, 0, ST.cz); car.rotation.y = ST.carH;
  car.userData.wheels.forEach(w => w.rotation.x += ST.carSpeed * dt / .45 * (ST.inCar ? 1 : 0));

  // Spuren
  const pr = ST.inCar ? 3.4 : 2.3;
  for (const c of clues) { if (Math.hypot(c.position.x - ST.px, c.position.z - ST.pz) < pr) { ST.carSpeed *= .3; collect(c); break; } }
  if (L && L.phase === 'witness' && npc && Math.hypot(npc.position.x - ST.px, npc.position.z - ST.pz) < (ST.inCar ? 5 : 3.5)) { L.phase = 'talk'; ST.carSpeed = 0; openWitness(); }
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
    const h = ST.inCar ? ST.carH : ST.heading, fx = Math.sin(h), fz = Math.cos(h);
    if (ST.inCar) cam.position.set(ST.cx - fx * .5, 2.05, ST.cz - fz * .5); else cam.position.set(ST.px + fx * .3, 2.35 + Math.abs(Math.sin(hero.userData.ph)) * .05 * Math.min(1, ST.speed / 7), ST.pz + fz * .3);
    cam.lookAt(cam.position.x + fx * 10, cam.position.y - .7, cam.position.z + fz * 10); camPos.copy(cam.position); ST.occ = null;
  } else if (ST.mode === 'play' || ST.mode === 'shot') {
    const d = ST.inCar ? 14 : 9.5, pitch = ST.inCar ? .36 : .42;
    camTarget.set(ST.px, ST.inCar ? 1.6 : 1.9, ST.pz);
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
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (ST.mode === 'play' && !ST.paused) update(dt);
  animateWorld(dt); placeCamera(dt);
  R.render(scene, cam);
  if (ST.mode === 'play') { drawMini(); arrowHud(); }
  requestAnimationFrame(frame);
}

/* Start */
(document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => {
  $('#loading').remove(); openTitle(); requestAnimationFrame(frame);
});

/* Zugriff für Tests und Trailer */
window.PH = { blocked, cam: v => camOv = v, hero, car, animPerson, toast, openMorph, openClassify, ST, startCase, collect, clues: () => clues, openWitness, finish, openCases, openTitle, get L() { return L; }, store, makeCode, readCodes, newProfile, camPos };
}
