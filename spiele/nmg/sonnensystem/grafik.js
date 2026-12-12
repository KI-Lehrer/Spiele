/* Grafik für «Expedition Sonnensystem»
   Qualitätsstufen, gezeichnete Oberflächen (Rauschen statt Bilddateien), Sternenhimmel mit Milchstrasse,
   Sonnen-Shader, Atmosphären, Asteroiden und Umgebungslicht für glänzende Raumschiffe.
   Alles wird beim Laden im Browser erzeugt. Braucht three.js r128 (global THREE). */
window.SONNE_GRAFIK = (function () {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Qualitätsstufen ----------
   einfach: wie bisher (für alte Geräte), mittel: schöne Oberflächen ohne Nachbearbeitung (Standard auf Tablet/Handy),
   hoch: grössere Texturen, Relief und Leuchten (Bloom). «auto» wählt nach Gerät und stuft bei Ruckeln selbst herunter. */
const STUFEN = ['einfach', 'mittel', 'hoch'];
function waehle(pref, coarse) {
  if (STUFEN.includes(pref)) return pref;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (mem <= 2 || cores <= 2) return 'einfach';
  return coarse ? 'mittel' : 'hoch';
}
function einstellungen(stufe) {
  return {
    einfach: { stufe, tex: 0, pr: 1, aa: false, bloom: false, std: false, sterne: 900, belt: 500, seg: 22, sky: 512 },
    mittel: { stufe, tex: 512, pr: 1.5, aa: true, bloom: false, std: true, sterne: 1600, belt: 700, seg: 40, sky: 1024 },
    hoch: { stufe, tex: 1024, pr: 2, aa: true, bloom: true, std: true, sterne: 2400, belt: 1400, seg: 56, sky: 1024 }
  }[stufe];
}

/* ---------- Rauschen (3D, nahtlos auf der Kugel) ---------- */
function rauschen(seed) {
  const P = new Uint8Array(512), V = new Float32Array(256), p = [];
  let s = (seed * 9301 + 49297) % 2147483647 || 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 256; i++) p.push(i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) V[i] = r();
  function n3(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
    const xi = X & 255, yi = Y & 255, zi = Z & 255;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
    const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
    const a1 = V[P[AA]] + (V[P[BA]] - V[P[AA]]) * u, a2 = V[P[AB]] + (V[P[BB]] - V[P[AB]]) * u;
    const b1 = V[P[AA + 1]] + (V[P[BA + 1]] - V[P[AA + 1]]) * u, b2 = V[P[AB + 1]] + (V[P[BB + 1]] - V[P[AB + 1]]) * u;
    const a = a1 + (a2 - a1) * v, b = b1 + (b2 - b1) * v;
    return a + (b - a) * w;
  }
  function fbm(x, y, z, o) { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * n3(x, y, z); n += a; a *= .5; x *= 2.03; y *= 2.03; z *= 2.03; } return t / n; }
  return { n3, fbm, r };
}
const hex = h => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function rampe(cols, t) { // Farbverlauf über mehrere Farben
  t = clamp(t, 0, 1) * (cols.length - 1); const i = Math.min(cols.length - 2, Math.floor(t));
  return mix(cols[i], cols[i + 1], t - i);
}
/* Zeichnet eine Kugel-Textur (equirektangulär) Pixel für Pixel: fn(x, y, z, breite, u, out) */
function kugelBild(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const cl = new Float32Array(w), sl = new Float32Array(w);
  for (let x = 0; x < w; x++) { const a = (x + .5) / w * TAU; cl[x] = Math.cos(a); sl[x] = Math.sin(a); }
  const out = [0, 0, 0, 255];
  for (let y = 0; y < h; y++) {
    const lat = (.5 - (y + .5) / h) * Math.PI, cy = Math.cos(lat), sy = Math.sin(lat);
    for (let x = 0; x < w; x++) {
      out[3] = 255; fn(-cy * cl[x], sy, cy * sl[x], lat, x / w, out, x, y);
      const i = (y * w + x) * 4; d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3];
    }
  }
  g.putImageData(im, 0, 0); return c;
}
function tex(c, aniso) { const t = new THREE.CanvasTexture(c); t.anisotropy = aniso || 4; t.userData = { cv: c }; return t; }

/* Krater werden nach dem Rauschen aufgemalt (mit Verzerrung je nach Breite) */
function krater(c, R, n, maxR, staerke) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  for (let i = 0; i < n; i++) {
    const x = R.r() * w, lat = (R.r() - .5) * Math.PI * .85, y = (.5 - lat / Math.PI) * h, r = (1.5 + Math.pow(R.r(), 2.4) * maxR) * w / 1024;
    const sx = 1 / Math.max(.25, Math.cos(lat));
    for (const ox of [0, -w, w]) {
      if (x + ox + r * sx < 0 || x + ox - r * sx > w) continue;
      g.save(); g.translate(x + ox, y); g.scale(sx, 1);
      const gr = g.createRadialGradient(-r * .15, -r * .15, 0, 0, 0, r);
      gr.addColorStop(0, `rgba(0,0,0,${.28 * staerke})`); gr.addColorStop(.7, `rgba(0,0,0,${.12 * staerke})`);
      gr.addColorStop(.86, `rgba(255,255,255,${.22 * staerke})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
    }
  }
}

/* Grobe Umrisse der Kontinente (Länge, Breite), damit die Erde erkennbar ist */
const KONT = [
  [[-165, 68], [-140, 70], [-110, 73], [-85, 72], [-75, 62], [-62, 58], [-55, 50], [-66, 45], [-75, 38], [-81, 31], [-80, 25], [-87, 30], [-97, 27], [-97, 21], [-87, 21], [-83, 10], [-78, 8], [-90, 14], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 62]],
  [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-40, 83], [-60, 80], [-70, 76], [-58, 68]],
  [[-78, 8], [-60, 10], [-50, 0], [-35, -5], [-38, -15], [-48, -25], [-58, -35], [-65, -42], [-68, -55], [-75, -50], [-72, -35], [-70, -18], [-80, -5], [-80, 2]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [0, 50], [5, 53], [8, 57], [5, 62], [15, 69], [28, 71], [40, 67], [60, 69], [80, 73], [105, 78], [140, 73], [180, 68], [180, 62], [160, 60], [143, 52], [140, 42], [130, 35], [122, 30], [120, 22], [108, 20], [105, 10], [100, 14], [98, 8], [95, 16], [90, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 26], [50, 30], [48, 28], [56, 22], [59, 22], [52, 16], [43, 13], [35, 28], [34, 31], [27, 36], [26, 40], [20, 40], [16, 38], [12, 44], [8, 44], [3, 43], [-3, 36]],
  [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [40, -2], [40, -15], [35, -25], [20, -35], [17, -30], [12, -18], [13, -5], [9, 4], [-5, 5], [-12, 8]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -25], [150, -37], [140, -38], [132, -32], [115, -34]],
  [[-180, -70], [180, -70], [180, -90], [-180, -90]]
];
const INSELN = [[-3, 54, 4, 6], [138, 37, 3, 8], [47, -20, 2.5, 6], [113, 0, 5, 4], [102, 0, 3, 5], [122, -5, 4, 2], [140, -5, 7, 3], [172, -42, 2.5, 6], [-19, 65, 4, 2], [120, 13, 2, 4], [-78, 21, 6, 1.5]];
function erdMaske(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const X = lo => (lo + 180) / 360 * w, Y = la => (90 - la) / 180 * h;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const poly = (st, lw) => { g.strokeStyle = g.fillStyle = st; g.lineWidth = lw; g.lineJoin = 'round';
    for (const P of KONT) { g.beginPath(); P.forEach(([lo, la], i) => i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la))); g.closePath(); if (lw) g.stroke(); else g.fill(); }
    for (const [lo, la, rx, ry] of INSELN) { g.beginPath(); g.ellipse(X(lo), Y(la), rx / 360 * w * (lw ? 1.6 : 1), ry / 180 * h * (lw ? 1.4 : 1), 0, 0, TAU); g.fill(); } };
  poly('#555', w / 60); poly('#fff', 0);
  return g.getImageData(0, 0, w, h).data;
}

/* ---------- Oberflächen der Himmelskörper ---------- */
function oberflaeche(k, W) {
  const H = W / 2, R = rauschen(11 + k.i * 97), N = R;
  const [c1, c2, c3] = k.farbe.map(hex);
  const res = { map: null, bump: null, rough: null, wolken: null };
  if (['jupiter', 'saturn', 'uranus', 'neptun'].includes(k.id)) {
    const cfg = {
      jupiter: { b: 9, turb: .8, fein: .4, pal: [hex('#a0623a'), hex('#c98a55'), c2, hex('#ecd2a8'), c1] },
      saturn: { b: 7, turb: .6, fein: .35, pal: [c3, hex('#c9a865'), c2, hex('#f0dba0'), c1] },
      uranus: { b: 3, turb: .25, fein: .12, pal: [hex('#6cc3cf'), c3, c2, c2, hex('#b8eef3')] },
      neptun: { b: 5, turb: .5, fein: .3, pal: [hex('#13246e'), c3, c2, hex('#4a86ee'), c1] }
    }[k.id];
    const c = kugelBild(W, H, (x, y, z, lat, u, o) => {
      const t = y * cfg.b + (N.fbm(x * 1.6, y * 5, z * 1.6, 4) - .5) * cfg.turb * 2.2;
      let v = .5 + .5 * Math.sin(t * Math.PI + N.n3(x * .7, y * 2, z * .7) * 2);
      v += (N.fbm(x * 5, y * 38, z * 5, 3) - .5) * cfg.fein;
      let col = rampe(cfg.pal, v);
      if (k.id === 'jupiter') { // Grosser Roter Fleck
        let dl = u - .66; dl -= Math.round(dl); const d = Math.hypot(dl * TAU * Math.cos(lat) / .2, (lat + .38) / .085);
        if (d < 1.6) { const sw = .5 + .5 * Math.sin(d * 9 - Math.atan2(lat + .38, dl) * 2); col = mix(col, mix(hex('#b8452e'), hex('#e58a62'), sw), sstep(1.6, .7, d)); }
      }
      if (k.id === 'neptun') {
        let dl = u - .3; dl -= Math.round(dl); const d = Math.hypot(dl * TAU * Math.cos(lat) / .16, (lat + .35) / .07);
        col = mix(col, hex('#0b1650'), sstep(1.2, .5, d) * .85);
        const wc = N.fbm(x * 3, y * 26, z * 3, 3); col = mix(col, hex('#e8f2ff'), sstep(.66, .8, wc) * .8);
      }
      if (k.id === 'uranus') col = mix(col, hex('#dffbff'), sstep(.55, 1.2, Math.abs(lat)) * .5);
      o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
    });
    res.map = tex(c); return res;
  }
  if (k.id === 'venus') {
    const pal = [hex('#a8742e'), c3, c2, hex('#f1d79a'), c1];
    const c = kugelBild(W, H, (x, y, z, lat, u, o) => {
      const sw = y * 2.2, cx = x * Math.cos(sw) - z * Math.sin(sw), cz = x * Math.sin(sw) + z * Math.cos(sw);
      const v = N.fbm(cx * 2.2, y * 4.5, cz * 2.2, 5) * .8 + N.fbm(x * 9, y * 9, z * 9, 2) * .3;
      const col = rampe(pal, v * 1.25 - .2); o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
    });
    res.map = tex(c); return res;
  }
  if (k.id === 'erde') {
    const MW = 1024, MH = 512, M = erdMaske(MW, MH);
    const ozT = hex('#08306e'), ozF = hex('#1f6cc0'), gr1 = hex('#2f7a33'), gr2 = hex('#4f9a3f'), br = hex('#8a7448'), wue = hex('#d8bb7c'), eis = hex('#f4fbff');
    const rough = document.createElement('canvas'); rough.width = W; rough.height = H; const rg = rough.getContext('2d'), rim = rg.createImageData(W, H), rd = rim.data;
    const c = kugelBild(W, H, (x, y, z, lat, u, o, px, py) => {
      const ox = (N.fbm(x * 4, y * 4, z * 4, 3) - .5) * .035, oy = (N.fbm(x * 4 + 9, y * 4, z * 4, 3) - .5) * .05;
      const mx = Math.floor(((u + ox) % 1 + 1) % 1 * MW), my = clamp(Math.floor(((py + .5) / H + oy) * MH), 0, MH - 1);
      const m = M[(my * MW + mx) * 4] / 255, al = Math.abs(lat), deg = al * 180 / Math.PI;
      let col, land = m > .7;
      if (land) {
        const n = N.fbm(x * 6, y * 6, z * 6, 4), dry = sstep(.42, .62, N.fbm(x * 2.5 + 3, y * 2.5, z * 2.5, 3)) * sstep(8, 18, deg) * sstep(38, 26, deg);
        col = mix(mix(gr1, gr2, n), br, sstep(.55, .75, n) * .6); col = mix(col, wue, dry);
        if (deg > 60) col = mix(col, hex('#5f7f5a'), sstep(60, 70, deg) * .6);
      } else {
        col = mix(ozT, ozF, m * 1.3 + (N.fbm(x * 3, y * 3, z * 3, 3) - .5) * .4);
      }
      const ice = deg > 78 || (deg > 66 && N.fbm(x * 5, y * 5, z * 5, 3) > .45 + (78 - deg) * .02) || (lat < -1.15);
      if (ice) { col = mix(col, eis, .92); land = true; }
      o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
      const i = (py * W + px) * 4, rv = land ? 235 : 70; rd[i] = rd[i + 1] = rd[i + 2] = rv; rd[i + 3] = 255;
    });
    rg.putImageData(rim, 0, 0);
    const R2 = rauschen(5);
    const wk = kugelBild(W, H, (x, y, z, lat, u, o) => {
      const sw = y * 3, cx = x * Math.cos(sw) - z * Math.sin(sw), cz = x * Math.sin(sw) + z * Math.cos(sw);
      const v = R2.fbm(cx * 2.5, y * 5, cz * 2.5, 5), band = .1 * Math.cos(lat * 6);
      o[0] = o[1] = o[2] = 255; o[3] = 255 * sstep(.5 - band, .72 - band, v) * .9;
    });
    res.map = tex(c); res.rough = tex(rough); res.wolken = tex(wk); return res;
  }
  // Gesteinskörper: Merkur, Mond, Mars, Pluto
  const pal = {
    mars: [hex('#5a200e'), hex('#8a3418'), c2, hex('#e08050'), c1],
    mond: [hex('#4a4a48'), c3, c2, hex('#d8d8d2'), c1],
    merkur: [hex('#45413c'), c3, c2, hex('#bdb6aa'), c1],
    pluto: [hex('#5a4030'), c3, hex('#b8957a'), c2, c1]
  }[k.id] || [c3, c2, c1];
  const c = kugelBild(W, H, (x, y, z, lat, u, o) => {
    let v = N.fbm(x * 2.2, y * 2.2, z * 2.2, 5) * .75 + N.fbm(x * 14, y * 14, z * 14, 3) * .35 - .05;
    if (k.id === 'mond') { const m = N.fbm(x * 1.3 + 7, y * 1.3, z * 1.3, 4); v -= sstep(.5, .6, m) * .35; }
    if (k.id === 'mars') {
      const d = N.fbm(x * 1.8 + 3, y * 1.8, z * 1.8, 4); v -= sstep(.52, .64, d) * .3;
      let dl = u - .6; dl -= Math.round(dl); const val = Math.abs(lat + .1 + Math.sin(dl * 20) * .015);
      if (Math.abs(dl) < .09) v -= sstep(.03, .008, val) * .35;
    }
    let col = rampe(pal, v);
    if (k.id === 'mars') col = mix(col, hex('#fff6ee'), sstep(1.2, 1.32, Math.abs(lat) + (N.n3(x * 6, y * 6, z * 6) - .5) * .1));
    if (k.id === 'pluto') { // helles «Herz»
      let dl = u - .5; dl -= Math.round(dl);
      const a = Math.hypot((dl + .04) * TAU / .5, (lat - .1) / .45), b = Math.hypot((dl - .04) * TAU / .5, (lat - .1) / .45), cc = Math.hypot(dl * TAU / .45, (lat + .2) / .35);
      col = mix(col, hex('#fff6ea'), sstep(1, .7, Math.min(a, b, cc)) * .9);
    }
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
  });
  krater(c, R, { mond: 220, merkur: 320, mars: 70, pluto: 50 }[k.id] || 100, { mond: 26, merkur: 22, mars: 14, pluto: 12 }[k.id] || 16, k.id === 'mars' || k.id === 'pluto' ? .6 : 1);
  if (k.id === 'mond') { // Strahlenkrater
    const g = c.getContext('2d'); g.globalAlpha = .35; g.strokeStyle = '#f4f4ee'; g.lineWidth = W / 700;
    const cx = W * .52, cy = H * .72; for (let i = 0; i < 28; i++) { const a = R.r() * TAU, l = (20 + R.r() * 70) * W / 1024; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l * 1.2, cy + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1;
  }
  res.map = tex(c); res.bump = res.map; return res;
}

function ringBild(k, W) {
  const sat = k.id === 'saturn', R = rauschen(77 + k.i), c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), m = W / 2;
  const inner = sat ? .56 : .72, a1 = hex(sat ? '#f6e7bf' : '#b9cfd8'), a2 = hex(sat ? '#a88a58' : '#6c8190');
  for (let r = m * inner; r < m; r += .75) {
    const t = (r / m - inner) / (1 - inner);
    let d = .45 + .55 * R.fbm(t * 40, .5, .5, 4) + .15 * Math.sin(t * 160);
    if (sat) { d *= sstep(.0, .08, t) * (1 - sstep(.6, .63, t) * (1 - sstep(.64, .67, t)) * .92); d *= t > .67 ? .75 : 1; d *= 1 - sstep(.93, 1, t); }
    else d = (Math.abs(Math.sin(t * 22)) > .93 ? .9 : .08) * (1 - sstep(.9, 1, t));
    const col = mix(a2, a1, R.fbm(t * 12, 3.3, .2, 3) * 1.3 - .1);
    g.strokeStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`; g.globalAlpha = clamp(d, 0, 1); g.lineWidth = 1.2; g.beginPath(); g.arc(m, m, r, 0, TAU); g.stroke();
  }
  return tex(c, 8);
}

/* ---------- Himmel mit Milchstrasse ---------- */
function himmel(W) {
  const R = rauschen(3), n = new THREE.Vector3(.35, .88, .3).normalize();
  const base = hex('#02040b'), blau = hex('#14244e'), lila = hex('#2e1648'), gold = hex('#d8c6a8'), rost = hex('#4a2418');
  const c = kugelBild(W, W / 2, (x, y, z, lat, u, o) => {
    const d = x * n.x + y * n.y + z * n.z, band = Math.exp(-(d * d) / .045);
    const f = R.fbm(x * 3, y * 3, z * 3, 5), staub = R.fbm(x * 7 + 4, y * 7, z * 7, 4);
    let col = base;
    col = mix(col, blau, sstep(.45, .8, R.fbm(x * 1.5 + 9, y * 1.5, z * 1.5, 4)) * .32);
    col = mix(col, lila, sstep(.5, .8, R.fbm(x * 1.8, y * 1.8 + 5, z * 1.8, 4)) * .28);
    col = mix(col, gold, band * (f * .6 + .1) * .42);
    col = mix(col, rost, band * sstep(.55, .7, staub) * .5);
    col = mix(col, base, band * sstep(.6, .75, staub) * .6);
    const sp = R.n3(x * 180, y * 180, z * 180); if (sp > .985) col = mix(col, [255, 255, 255], (sp - .985) * 50 * (.4 + band));
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2];
  });
  const t = tex(c, 1); return t;
}

/* Sterne mit unterschiedlicher Grösse, Farbe und leichtem Funkeln (ein einziger Zeichenaufruf) */
function sterne(n, pr) {
  const pos = [], col = [], gr = [], ph = [];
  const farben = ['#ffffff', '#ffffff', '#ffffff', '#cfe0ff', '#aac8ff', '#fff1c8', '#ffd6b0', '#ffc2b8'];
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * TAU, R = 1100 + Math.random() * 250, q = Math.sqrt(1 - u * u);
    pos.push(Math.cos(a) * q * R, u * R, Math.sin(a) * q * R);
    const c = new THREE.Color(farben[Math.floor(Math.random() * farben.length)]); col.push(c.r, c.g, c.b);
    gr.push((Math.random() < .06 ? 3.2 + Math.random() * 2 : 1.1 + Math.pow(Math.random(), 3) * 2.2) * pr); ph.push(Math.random() * TAU);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('gr', new THREE.Float32BufferAttribute(gr, 1)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float gr; attribute float ph; attribute vec3 color; uniform float t; varying vec3 vC; varying float vA;\n' +
      'void main(){ vC = color; vA = .75 + .25 * sin(t * 1.7 + ph * 3.0); gl_PointSize = gr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vC; varying float vA;\n' +
      'void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) * 2.0; float a = smoothstep(1.0, .15, d); gl_FragColor = linearToOutputTexel(vec4(vC * a * vA, 1.0)); }'
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

/* ---------- Sonne als Shader (brodelnde Oberfläche, dunkler Rand) ---------- */
const GLSL_NOISE = `
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.0; for (int i = 0; i < OKT; i++){ s += a * n3(p); p *= 2.07; a *= .5; } return s; }`;
function sonnenMaterial(okt) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } }, defines: { OKT: okt || 4 },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV;\n' +
      'void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float t; varying vec3 vP; varying vec3 vN; varying vec3 vV;\n' + GLSL_NOISE + `
void main(){
  vec3 p = normalize(vP) * 3.2;
  float a = fbm(p + vec3(0.0, t * .04, t * .02));
  float b = fbm(p * 3.5 + vec3(a * 2.0) - vec3(t * .09));
  float v = a * .55 + b * .55;
  vec3 col = mix(vec3(.95, .32, .02), vec3(1.0, .72, .18), smoothstep(.32, .62, v));
  col = mix(col, vec3(1.0, .95, .7), smoothstep(.6, .82, v));
  float mu = clamp(dot(vN, vV), 0.0, 1.0);
  col *= .62 + .38 * pow(mu, .45);
  col += vec3(1.0, .45, .1) * pow(1.0 - mu, 3.0) * .5;
  gl_FragColor = linearToOutputTexel(vec4(col * 1.05, 1.0));
}`
  });
}
/* Strahlenkranz der Sonne (dreht sich langsam) */
function korona() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), m = 256;
  const gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.2, 'rgba(255,200,120,.55)'); gr.addColorStop(.45, 'rgba(255,140,60,.12)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, l = m * (.4 + Math.random() * .6), w = .01 + Math.random() * .025;
    const lg = g.createLinearGradient(m, m, m + Math.cos(a) * l, m + Math.sin(a) * l); lg.addColorStop(0, 'rgba(255,210,140,.16)'); lg.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(m, m); g.arc(m, m, l, a - w, a + w); g.closePath(); g.fill(); }
  return tex(c, 1);
}

/* ---------- Atmosphäre: leuchtender Rand auf der Tagseite ---------- */
function atmosphaere(farbe, staerke, aussen) {
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(farbe) }, k: { value: staerke } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: aussen ? THREE.BackSide : THREE.FrontSide,
    vertexShader: 'varying vec3 vN; varying vec3 vD; varying vec3 vS;\n' +
      'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vec3 ctr = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vD = normalize(wp.xyz - ctr); vS = normalize(-ctr);\n' +
      ' vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vD; varying vec3 vS;\n' +
      'void main(){ float tag = smoothstep(-.35, .5, dot(vD, vS));\n' +
      (aussen ? ' float i = pow(clamp(-vN.z / .45, 0.0, 1.0), 2.5);\n' : ' float i = pow(1.0 - abs(vN.z), 3.0);\n') +
      ' gl_FragColor = linearToOutputTexel(vec4(c * i * tag * k, 1.0)); }'
  });
  return m;
}

/* ---------- Asteroiden als echte, kantige Brocken (ein Zeichenaufruf) ---------- */
function asteroiden(n, rInnen, breite) {
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position, R = rauschen(21);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), f = .7 + R.n3(x * 2 + 5, y * 2 + 5, z * 2 + 5) * .6; pos.setXYZ(i, x * f, y * f, z * f); }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95, metalness: 0, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
  const tones = ['#8a7f74', '#6f665e', '#9d8c78', '#7c7066', '#a39584'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, r = rInnen + Math.random() * breite, s = .06 + Math.pow(Math.random(), 3) * .32;
    o.position.set(Math.cos(a) * r, (Math.random() - .5) * .9, Math.sin(a) * r); o.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
    o.scale.set(s * (.7 + Math.random() * .6), s * (.6 + Math.random() * .5), s * (.7 + Math.random() * .6)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, c.set(tones[i % tones.length]));
  }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  return im;
}

/* ---------- Umgebungslicht für Metall und Glas (weiche Studio-Lichter, kein Bild nötig) ---------- */
function umgebung(ren) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, '#6a78a8'); lg.addColorStop(.48, '#2a3358'); lg.addColorStop(.55, '#141a30'); lg.addColorStop(1, '#05070f');
  g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
  const spot = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  spot(140, 70, 70, 'rgba(255,244,220,1)'); spot(380, 90, 90, 'rgba(150,200,255,.55)'); spot(260, 30, 120, 'rgba(255,255,255,.35)');
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
  const pm = new THREE.PMREMGenerator(ren), env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return env;
}

/* ---------- Nachbearbeitung: Leuchten (Bloom) ---------- */
function bloom(ren, scene, cam) {
  if (!THREE.EffectComposer || !THREE.UnrealBloomPass) return null;
  const size = ren.getSize(new THREE.Vector2()), pr = ren.getPixelRatio();
  let rt;
  if (ren.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) { rt = new THREE.WebGLMultisampleRenderTarget(size.x * pr, size.y * pr, { format: THREE.RGBAFormat }); rt.samples = 4; }
  const comp = new THREE.EffectComposer(ren, rt);
  if (rt) comp.setPixelRatio(pr);
  comp.addPass(new THREE.RenderPass(scene, cam));
  const b = new THREE.UnrealBloomPass(new THREE.Vector2(size.x, size.y), .75, .45, .8); comp.addPass(b);
  comp.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
  return { comp, b };
}

/* ---------- Bildrate messen und bei Bedarf herunterstufen ---------- */
function waechter(onLangsam) {
  let n = 0, t = 0, ruhe = 3;
  return dt => {
    if (document.hidden || dt > .25) return;
    if (ruhe > 0) { ruhe -= dt; return; }
    n++; t += dt;
    if (t >= 4) { const fps = n / t; n = 0; t = 0; if (fps < 40 && onLangsam(fps)) ruhe = 4; }
  };
}

return { STUFEN, waehle, einstellungen, oberflaeche, ringBild, himmel, sterne, sonnenMaterial, korona, atmosphaere, asteroiden, umgebung, bloom, waechter };
})();
