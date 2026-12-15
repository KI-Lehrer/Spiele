// Echte Knochen je Gelenkart aus BodyParts3D 4.0 (Fassung «Human Atlas», CC BY 4.0) -> modelle/gelenke.json
// Aufruf: node baue-gelenke.mjs <Ordner public/models von human-atlas> <Ziel gelenke.json>
import fs from 'node:fs';
const [, , HA, OUT] = process.argv;
const atlas = JSON.parse(fs.readFileSync(HA + '/atlas.json', 'utf8')), bins = {};
function part(name) {
  const p = atlas.parts.find(q => q.name === name); if (!p) throw new Error('fehlt: ' + name);
  const b = bins[p.chunk] ||= fs.readFileSync(HA + '/' + atlas.chunks[p.chunk].url.split('/').pop());
  const pos = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3), idx = new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount);
  return { pos: Array.from(pos), idx: Array.from(idx) };
}
const mean = list => { const s = [0, 0, 0]; let n = 0; for (const q of list) for (let i = 0; i < q.pos.length; i += 3) { s[0] += q.pos[i]; s[1] += q.pos[i + 1]; s[2] += q.pos[i + 2]; n++; } return s.map(x => x / n); };
const ends = (q, top, h) => { const ys = []; for (let i = 1; i < q.pos.length; i += 3) ys.push(q.pos[i]); const y0 = Math.min(...ys), y1 = Math.max(...ys), o = { pos: [], idx: [] }; for (let i = 0; i < q.pos.length; i += 3) { const y = q.pos[i + 1]; if (top ? y > y1 - h : y < y0 + h) o.pos.push(q.pos[i], y, q.pos[i + 2]); } return o; };
const L = s => 'Left ' + s;
const fingers = ['index finger', 'middle finger', 'ring finger', 'little finger'], ord = ['second', 'third', 'fourth', 'fifth'];
const hand = [...['scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate'].map(L), ...['first', ...ord].map(o => L(o + ' metacarpal bone')),
  ...fingers.flatMap(f => ['Proximal', 'Middle', 'Distal'].map(k => `${k} phalanx of left ${f}`)), 'Proximal phalanx of left thumb', 'Distal phalanx of left thumb'];
const J = {
  kugel: { R: .2, fix: [L('scapula'), L('clavicle')], mov: [L('humerus')], piv: m => mean([ends(m[0], true, .045)]) },
  scharnier: { R: .15, fix: [L('femur'), L('patella')], mov: [L('tibia'), L('fibula')], piv: (m, f) => mean([ends(f[0], false, .03)]) },
  sattel: { R: .075, fix: [L('trapezium'), L('scaphoid'), L('trapezoid')], mov: [L('first metacarpal bone'), 'Proximal phalanx of left thumb', 'Distal phalanx of left thumb'], piv: m => mean([ends(m[0], true, .008)]) },
  dreh: { R: 1, fix: ['Axis'], mov: ['Atlas'], piv: m => mean([m[0]]) },
  ei: { R: .09, fix: [L('radius'), L('ulna')], mov: hand, piv: m => mean([m[0], m[1]]) },
  gleit: { R: 1, fix: [L('scaphoid'), L('lunate'), L('triquetral'), L('pisiform')], mov: [L('trapezium'), L('trapezoid'), L('capitate'), L('hamate')], piv: m => mean(m) }
};
const out = {};
for (const [id, d] of Object.entries(J)) {
  const f = d.fix.map(part), m = d.mov.map(part), pv = d.piv(m, f);
  // nur der Teil nahe am Gelenk: Dreiecke mit einer Ecke weiter weg als R fallen weg, unbenutzte Punkte auch
  const enc = q => {
    const far = i => Math.hypot(q.pos[i * 3] - pv[0], q.pos[i * 3 + 1] - pv[1], q.pos[i * 3 + 2] - pv[2]) > d.R, map = new Map(), p = [], ix = [];
    for (let t = 0; t < q.idx.length; t += 3) { const a = q.idx.slice(t, t + 3); if (a.some(far)) continue; for (const v of a) { if (!map.has(v)) { map.set(v, map.size); for (let k = 0; k < 3; k++) p.push(Math.round((q.pos[v * 3 + k] - pv[k]) * 10000)); } ix.push(map.get(v)); } }
    return { p, i: ix };
  }; // Zehntelmillimeter um das Gelenk
  out[id] = { fix: f.map(enc).filter(q => q.i.length), mov: m.map(enc).filter(q => q.i.length) };
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('gespeichert', OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB');
