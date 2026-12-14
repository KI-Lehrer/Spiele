// Weibliche Huelle aus MakeHuman (CC0): Grundnetz + weibliche Ziele, Arme an das BodyParts3D-Skelett angepasst
import fs from 'node:fs';
import { loadMH } from './mh.mjs';
const atlas = JSON.parse(fs.readFileSync('/tmp/claude-0/dl/human-atlas/atlas.json', 'utf8'));
const HA = '/tmp/claude-0/dl/human-atlas/public/models/', bins = {};
const pts = n => { const p = atlas.parts.find(q => q.name === n); const b = bins[p.chunk] ||= fs.readFileSync(HA + atlas.chunks[p.chunk].url.split('/').pop()); const a = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3); const o = []; for (let i = 0; i < a.length; i += 3) o.push([a[i], a[i + 1], a[i + 2]]); return o; };
const mean = a => a.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map(x => x / a.length);
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => a.map(x => x * k);
const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rotFrom(u, v) { // Rotationsmatrix, die Richtung u auf v dreht (Rodrigues)
  u = norm(u); v = norm(v); const k = cross(u, v), s = Math.hypot(...k), c = dot(u, v); if (s < 1e-9) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [x, y, z] = k.map(e => e / s), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
const app = (R, p) => [R[0][0] * p[0] + R[0][1] * p[1] + R[0][2] * p[2], R[1][0] * p[0] + R[1][1] * p[1] + R[1][2] * p[2], R[2][0] * p[0] + R[2][1] * p[1] + R[2][2] * p[2]];
const mm = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
// Zielpunkte am Atlas-Skelett (Meter)
function atlasArm(side) {
  const S = side === 'L' ? 'Left' : 'Right', h = pts(S + ' humerus'), ys = h.map(p => p[1]), top = Math.max(...ys), bot = Math.min(...ys);
  return { sh: mean(h.filter(p => p[1] > top - .03)), el: mean(h.filter(p => p[1] < bot + .03)), wr: mean(pts(S + ' capitate')) };
}
function atlasLeg(side) {
  const S = side === 'L' ? 'Left' : 'Right', f = pts(S + ' femur'), ys = f.map(p => p[1]), top = Math.max(...ys), bot = Math.min(...ys);
  const t = pts(S + ' tibia'), ty = t.map(p => p[1]), tb = Math.min(...ty);
  return { hip: mean(f.filter(p => p[1] > top - .04)), kn: mean(f.filter(p => p[1] < bot + .03)), an: mean(t.filter(p => p[1] < tb + .03)) };
}
export function buildFrau() {
  const m = loadMH(), V = m.V;
  // Masstab: gleiche Groesse wie die Haut im Atlas (Fuss 0, Scheitel 1.719)
  const used = new Set(m.F), ys = [...used].map(i => V[i][1]), y0 = Math.min(...ys), y1 = Math.max(...ys), k = 1.719 / (y1 - y0);
  const T0 = p => [p[0] * k, (p[1] - y0) * k, p[2] * k];
  // vorne/hinten: Rumpfmitte (Brust- und Bauchhoehe, ohne Arme) wie bei der Atlas-Haut
  const band = (list) => { const z = list.filter(p => p[1] > 1.0 && p[1] < 1.35 && Math.abs(p[0]) < .1).map(p => p[2]); return (Math.min(...z) + Math.max(...z)) / 2; };
  const dz = band(pts('Skin')) - band([...used].map(i => T0(V[i])));
  const T = p => { const q = T0(p); q[2] += dz; return q; }; // MakeHuman (dm, z vorne) -> Atlas-Meter
  let P = V.map(T);
  const J = (b, e) => T(m.joint(b, e));
  // z so verschieben, dass Rumpfmitte (Becken) passt
  // Gewichte je Knochen
  const wOf = {}; for (const [b, wl] of Object.entries(m.W)) for (const [i, w] of wl) (wOf[i] = wOf[i] || []).push([b, w]);
  const xf = {}; // Knochen -> Funktion p -> p'
  function chain(root, mid, end, A, B, C, Rpre) {
    // Teilkette 1 (root..): dreht um Gelenk A0 auf Richtung A->B, verschiebt A0 nach A; Teilkette 2 (mid..): danach um B0 auf B->C
    const A0 = J(root, 'head'), B0 = J(mid, 'head'), C0 = J(end, 'head');
    const R1 = rotFrom(sub3(B0, A0), sub3(B, A)), f1 = p => add3(A, app(R1, sub3(p, A0)));
    const B1 = f1(B0), C1 = f1(C0), R2 = rotFrom(sub3(C1, B1), sub3(C, B1)), f2 = p => add3(B1, app(R2, sub3(f1(p), B1)));
    const s2 = new Set(m.sub(mid)); for (const b of m.sub(root)) xf[b] = s2.has(b) ? f2 : f1;
  }
  for (const s of ['L', 'R']) {
    const a = atlasArm(s); chain('upperarm01.' + s, 'lowerarm01.' + s, 'wrist.' + s, a.sh, a.el, a.wr);
    const l = atlasLeg(s); chain('upperleg01.' + s, 'lowerleg01.' + s, 'foot.' + s, l.hip, l.kn, l.an);
  }
  // Hand: Mittelhand-Richtung, Handflaeche und Grösse an die Handknochen anpassen, dann jeden Finger einzeln
  const far = (list, from) => list.reduce((b, p) => Math.hypot(...sub3(p, from)) > Math.hypot(...sub3(b, from)) ? p : b);
  const near = (list, from) => list.reduce((b, p) => Math.hypot(...sub3(p, from)) < Math.hypot(...sub3(b, from)) ? p : b);
  const frame = (a, b) => { const e1 = norm(a), e2 = norm(sub3(b, mul(e1, dot(b, e1)))), e3 = cross(e1, e2); return [e1, e2, e3]; };
  const fromFrames = (U, Vv) => [0, 1, 2].map(i => [0, 1, 2].map(j => Vv[0][i] * U[0][j] + Vv[1][i] * U[1][j] + Vv[2][i] * U[2][j]));
  for (const s of ['L', 'R']) {
    const S = s === 'L' ? 'left' : 'right', Sc = s === 'L' ? 'Left' : 'Right', f2 = xf['wrist.' + s];
    const cap = mean(pts(Sc + ' capitate'));
    const mc = ['second', 'third', 'fourth', 'fifth'].map(n => pts(Sc + ' ' + n + ' metacarpal bone'));
    const head = mc.map(l => far(l, cap)), mc1 = pts(Sc + ' first metacarpal bone');
    const W2 = f2(J('wrist.' + s, 'head')), K = n => f2(J('finger' + n + '-1.' + s, 'head'));
    const u1 = sub3(K(3), W2), u2 = sub3(K(5), K(2)), v1 = sub3(head[1], cap), v2 = sub3(head[3], head[0]);
    const R3 = fromFrames(frame(u1, u2), frame(v1, v2)), sc = Math.hypot(...v1) / Math.hypot(...u1);
    const hand = p => add3(cap, mul(app(R3, sub3(f2(p), W2)), sc));
    for (const b of m.sub('wrist.' + s)) xf[b] = hand;
    // Finger: vom Knoechel zur Fingerspitze auf die Atlas-Fingerspitze drehen und strecken
    const fname = ['thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'];
    for (let n = 1; n <= 5; n++) {
      const tipA = far(pts('Distal phalanx of ' + S + ' ' + fname[n - 1]), cap), baseA = n === 1 ? near(mc1, cap) : head[n - 2];
      const base = hand(J('finger' + n + '-1.' + s, 'head')), tip = hand(J('finger' + n + '-3.' + s, 'tail'));
      const R = rotFrom(sub3(tip, base), sub3(tipA, baseA)), k = Math.hypot(...sub3(tipA, baseA)) / Math.hypot(...sub3(tip, base));
      const fg = p => add3(baseA, mul(app(R, sub3(hand(p), base)), k));
      for (const b of m.sub('finger' + n + '-1.' + s)) xf[b] = fg;
    }
  }
  P = P.map((p, i) => { const wl = wOf[i]; if (!wl) return p; let tot = 0, o = [0, 0, 0]; for (const [b, w] of wl) { const q = xf[b] ? xf[b](p) : p; o = add3(o, mul(q, w)); tot += w; } return tot ? mul(o, 1 / tot) : p; });
  // nur Koerper-Punkte behalten
  const map = new Map(), pos = [], idx = [];
  for (const i of m.F) { let j = map.get(i); if (j === undefined) { j = map.size; map.set(i, j); pos.push(...P[i]); } idx.push(j); }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), bones: Object.keys(m.sk.bones) };
}
if (process.argv[1].endsWith('frau.mjs')) { const f = buildFrau(); console.log(f.pos.length / 3, f.idx.length / 3); console.log(f.bones.filter(b => /leg|foot|pelvis/.test(b)).join(' ')); }
