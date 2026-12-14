// Werkzeug, mit dem modelle/koerper.glb gebaut wurde. Pfade zu den Quelldaten (human-atlas, STL von BodyParts3D 3.0) vorne anpassen.
// Baut aus BodyParts3D die Modelle fuer «Expedition Mensch» (Koerper-Koordinaten des Spiels)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, meshopt } from '@gltf-transform/functions';
const require = createRequire(import.meta.url);
const { readStl } = require('./stl.js');
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;

const HA = '/tmp/claude-0/dl/human-atlas/public/models/';
const atlas = JSON.parse(fs.readFileSync('/tmp/claude-0/dl/human-atlas/atlas.json', 'utf8'));
const bins = atlas.chunks.map(c => fs.readFileSync(HA + c.url.split('/').pop()));
const S = 65, C = -51.5 + 1.719 * S;
const toGame = (x, y, z) => [x * S, z * S, C - y * S]; // Meter, Y oben, Z vorne -> Spiel: x links(+), y vorne, z Kopf->Fuss

function atlasPart(p) {
  const b = bins[p.chunk];
  const pos = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3);
  const idx = new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount);
  const P = new Float32Array(p.vertexCount * 3);
  for (let i = 0; i < p.vertexCount; i++) P.set(toGame(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), i * 3);
  return weld({ name: p.name, pos: P, idx: new Uint32Array(idx) });
}
// doppelte Punkte zusammenfuehren, sonst zerreisst das Vereinfachen die Netze an den Nahtstellen
function weld(m) {
  const map = new Map(), remap = new Uint32Array(m.pos.length / 3), P = [];
  for (let i = 0; i < remap.length; i++) { const k = Math.round(m.pos[i * 3] * 2000) + ',' + Math.round(m.pos[i * 3 + 1] * 2000) + ',' + Math.round(m.pos[i * 3 + 2] * 2000); let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); } remap[i] = j; }
  const I = []; for (let t = 0; t < m.idx.length; t += 3) { const a = remap[m.idx[t]], b = remap[m.idx[t + 1]], c = remap[m.idx[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  return { name: m.name, pos: new Float32Array(P), idx: new Uint32Array(I) };
}
// im Atlas faelschlich als Knochen eingetragene Muskeln
const MISL = /fibularis|tibialis|iliotibial|subscapularis|levator scapulae/;
function stlPart(id, name) { // BodyParts3D 3.0 (mm, Z oben) -> Atlas-Meter -> Spiel
  const s = readStl(`/tmp/claude-0/dl/stl/FMA${id}.stl`), map = new Map(), P = [], I = [];
  for (let i = 0; i < s.length / 3; i++) {
    const x = s[i * 3], y = s[i * 3 + 1], z = s[i * 3 + 2], k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(...toGame(x / 1000, z / 1000 + .0547, -y / 1000 - .100)); } I.push(j);
  }
  // STL-Dreiecke: Umlaufsinn bleibt (Rotation ohne Spiegelung)
  return { name, pos: new Float32Array(P), idx: new Uint32Array(I) };
}
const parts = atlas.parts;
// Weibliche Huelle (MakeHuman, CC0), schon auf das Atlas-Skelett angepasst
import { buildFrau } from './frau.mjs';
const FR = buildFrau(), FP = new Float32Array(FR.pos.length);
for (let i = 0; i < FR.pos.length; i += 3) FP.set(toGame(FR.pos[i], FR.pos[i + 1], FR.pos[i + 2]), i);
const FRAU = { name: 'Frau', pos: FP, idx: FR.idx };
const sel = (re, sys, f) => parts.filter(p => re.test(p.name) && (!sys || sys.includes(p.system)) && (!f || f(p)));
const cx = p => (p.bounds[0][0] + p.bounds[1][0]) / 2;
const NO = /^$/;

// Station -> [[Schluessel, Teile], ...], Budget in Dreiecken
const BUD = {"haut": 12000, "herzwand": 6000, "lunge": 8000, "luftroehre": 900, "bronchien": 3500, "zahn": 4500, "zahnfleisch": 700, "zunge": 400, "lippe": 300, "speicheldruese": 300, "magen": 1700, "speiseroehre": 300, "duenndarm": 6000, "dickdarm": 4000, "leber": 3500, "galle": 250, "niere": 1300, "harnleiter": 500, "blase": 200, "nebenniere": 300, "grosshirn": 10000, "kleinhirn": 1500, "hirnstamm": 1200, "sklera": 1600, "hornhaut": 600, "iris": 500, "linse": 300, "sehnerv": 400, "augenmuskel": 900, "traenendruese": 200, "ohrmuschel": 1300, "nasenknorpel": 900, "muschel": 500, "knochen": 30000, "muskel": 7000};
const BB = k => BUD[k];
// Schaedel und Brustkorb werden im Spiel durchsichtig gezeichnet, damit man Gehirn, Herz und Lunge sieht
const DURCH = /rib\b|costal|sternum|Manubrium|Xiphoid|Frontal bone|parietal bone|Occipital bone|temporal bone|Sphenoid|Ethmoid|maxilla|Mandible|zygomatic|nasal bone|palatine|Vomer|lacrimal|Hyoid|clavicle/i;
const G = {
  huelle: { b: 11000, g: [['haut', BB('haut'), sel(/^Skin$/)], ['haut_w', BB('haut'), [FRAU]]] },
  herz: { b: 9000, g: [
    ['herzwand', BB('herzwand'), sel(/^Wall of (left atrium|right atrium|ventricle)$/)],
    ['arterie', 1300, sel(/^(Ascending aorta|Arch of aorta|(Left|Right) (superior|inferior) pulmonary vein)$/)],
    ['vene', 1300, sel(/^(Superior vena cava|Pulmonary trunk|(Left|Right) pulmonary artery)$/)],
  ] },
  lunge: { b: 12000, g: [
    ['lunge', BB('lunge'), [7333, 7337, 7383, 7370, 7371].map(id => stlPart(id, 'lobe ' + id))],
    ['luftroehre', BB('luftroehre'), sel(/^(Trachea|Left main bronchus|Right main bronchus proper)$/)],
    ['bronchien', BB('bronchien'), sel(/segmental bronchial tree|lingular bronchial tree/)],
  ] },
  mund: { b: 9000, g: [
    ['zahn', BB('zahn'), sel(/secondary .*tooth$/)],
    ['zahnfleisch', BB('zahnfleisch'), sel(/^Gingiva of/)],
    ['zunge', BB('zunge'), sel(/^Tongue$/)],
    ['lippe', BB('lippe'), sel(/^Lip$/)],
    ['speicheldruese', BB('speicheldruese'), sel(/(sublingual|submandibular) gland$/)],
  ] },
  magen: { b: 3000, g: [['magen', BB('magen'), sel(/^Stomach$/)], ['speiseroehre', BB('speiseroehre'), sel(/^Esophagus$/)]] },
  darm: { b: 11000, g: [
    ['duenndarm', BB('duenndarm'), sel(/^(Duodenum|(Proximal|Middle|Distal) part of (jejunum|ileum))$/)],
    ['dickdarm', BB('dickdarm'), sel(/^(Ascending colon|Transverse colon|Descending colon|Rectum|Appendix|Ileocecal junction)$/)],
  ] },
  leber: { b: 4000, g: [['leber', BB('leber'), [stlPart(7197, 'liver')]], ['galle', BB('galle'), sel(/^Gallbladder$/)]] },
  nieren: { b: 3500, g: [
    ['niere', BB('niere'), sel(/^(Left|Right) kidney$/)], ['harnleiter', BB('harnleiter'), sel(/^(Left ureter|Right ureter|Urethra)$/)],
    ['blase', BB('blase'), sel(/^Urinary bladder$/)], ['nebenniere', BB('nebenniere'), sel(/adrenal gland$/)],
  ] },
  gehirn: { b: 16000, g: [
    ['grosshirn', BB('grosshirn'), sel(/gyrus|lobe$|lobule|insula|White matter of/, ['nervous'])],
    ['kleinhirn', BB('kleinhirn'), sel(/^Cerebellum$/)],
    ['hirnstamm', BB('hirnstamm'), sel(/^(Pons|Medulla oblongata|Midbrain|Peduncle of midbrain)$/)],
  ] },
  auge: { b: 6000, g: [
    ['sklera', BB('sklera'), sel(/(Left|Right) sclera$/)], ['hornhaut', BB('hornhaut'), sel(/(Left|Right) cornea$/)], ['iris', BB('iris'), sel(/(Left|Right) iris$/)],
    ['linse', BB('linse'), sel(/(Left|Right) lens$/)], ['sehnerv', BB('sehnerv'), sel(/^(Left|Right) optic nerve$|^Optic chiasm$/)],
    ['augenmuskel', BB('augenmuskel'), sel(/^(Left|Right) (superior|inferior|medial|lateral) rectus$|^(Left|Right) (superior|inferior) oblique$/)],
    ['traenendruese', BB('traenendruese'), sel(/lacrimal gland$/)],
  ] },
  ohr: { b: 2500, g: [['ohrmuschel', BB('ohrmuschel'), sel(/^External ear$/)]], split: true },
  nase: { b: 2000, g: [
    ['nasenknorpel', BB('nasenknorpel'), sel(/nasal cartilage$|major alar cartilage$/)], ['muschel', BB('muschel'), sel(/inferior nasal concha$/)],
  ] },
  skelett: { b: 32000, g: [
    ['knochen', 26000, sel(/./, ['skeletal'], p => !/tooth|Gingiva|alar cartilage|Thyroid cartilage/.test(p.name) && !MISL.test(p.name) && !DURCH.test(p.name))],
    ['knochen_durch', 11000, sel(DURCH, ['skeletal'], p => !/tooth|Gingiva/.test(p.name))],
  ] },
  muskeln: { b: 9000, g: [['muskel', BB('muskel'), sel(/left/i, ['muscular'], p => p.bounds[0][0] > .1 && p.bounds[0][1] > .7 && !/pector|latissimus|serratus|trapez|teres|scapular|rhomb|levator|subclav|infraspin|supraspin|omohyoid/i.test(p.name))]] },
  blut: { b: 22000, g: [
    ['arterie', 11000, sel(/(aorta|carotid artery|subclavian artery|axillary artery|brachial artery|radial artery|ulnar artery|iliac artery|femoral artery|popliteal artery|tibial artery|brachiocephalic artery|renal artery|fibular artery|superior mesenteric artery|celiac trunk)$/i, ['arterial'], p => !/branch|deep femoral|Bronchial/i.test(p.name))],
    ['vene', 11000, sel(/(vena cava|jugular vein|subclavian vein|axillary vein|brachial vein|cephalic vein|basilic vein|iliac vein|femoral vein|popliteal vein|saphenous vein|brachiocephalic vein|renal vein|hepatic portal vein)$/i, ['venous'], p => !/deep femoral/i.test(p.name))],
  ] },
};

function simplify(m, ratio) {
  const n = m.idx.length, target = Math.max(24, Math.floor(n * ratio / 3) * 3);
  if (target >= n) return m;
  let [ix] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, target, .3);
  if (ix.length > target * 2) [ix] = MeshoptSimplifier.simplifySloppy ? MeshoptSimplifier.simplifySloppy(m.idx, m.pos, 3, null, target, 1) : [ix];
  return { ...m, idx: ix };
}
function merge(list) {
  const P = [], I = []; let base = 0;
  for (const m of list) {
    const used = new Map();
    for (const v of m.idx) { let j = used.get(v); if (j === undefined) { j = base + used.size; used.set(v, j); P.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); } I.push(j); }
    base += used.size;
  }
  return { pos: new Float32Array(P), idx: new Uint32Array(I) };
}
function normals(m) {
  const N = new Float32Array(m.pos.length), p = m.pos, I = m.idx;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
// Ohrmuschel in linke und rechte Haelfte trennen
function splitX(m) {
  const out = [[], []];
  for (let t = 0; t < m.idx.length; t += 3) { const x = m.pos[m.idx[t] * 3]; out[x > 0 ? 0 : 1].push(m.idx[t], m.idx[t + 1], m.idx[t + 2]); }
  return out.map(ix => ({ pos: m.pos, idx: new Uint32Array(ix) }));
}

async function build(file, scale) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('koerper'), info = {};
  let tot = 0;
  for (const [st, def] of Object.entries(G)) {
    info[st] = {};
    for (const [k, bud, raw] of def.g) {
      let list = raw.map(p => p.idx ? p : atlasPart(p));
      if (!list.length) { console.warn('LEER', st, k); continue; }
      // sehr kleine Teile weglassen (unter 0.35 Spiel-Einheiten), sie waeren im Spiel unsichtbar
      list = list.filter(m => { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { a[i % 3] = Math.min(a[i % 3], m.pos[i]); b[i % 3] = Math.max(b[i % 3], m.pos[i]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > .35; });
      const src = list.reduce((a, m) => a + m.idx.length / 3, 0);
      // Budget nach Groesse verteilen: grosse Teile (Oberschenkelknochen) behalten ihre Form, kleine Teile werden staerker vereinfacht
      const diag = m => { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { a[i % 3] = Math.min(a[i % 3], m.pos[i]); b[i % 3] = Math.max(b[i % 3], m.pos[i]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
      const w = list.map(m => Math.pow(diag(m), 1.6)), W = w.reduce((a, b) => a + b, 0);
      let m = merge(list.map((x, i) => simplify(x, Math.min(1, bud * scale * w[i] / W / (x.idx.length / 3)))));
      info[st][k + '_quelle'] = src;
      const subs = def.split ? splitX(m).map((x, i) => [k + (i ? '_r' : '_l'), merge([x])]) : [[k, m]];
      for (const [name, mm] of subs) {
        const N = normals(mm); tot += mm.idx.length / 3;
        const prim = doc.createPrimitive()
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(mm.pos).setBuffer(buf))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(N).setBuffer(buf))
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(mm.pos.length / 3 > 65535 ? mm.idx : new Uint16Array(mm.idx)).setBuffer(buf));
        const mesh = doc.createMesh(st + '__' + name).addPrimitive(prim);
        scene.addChild(doc.createNode(st + '__' + name).setMesh(mesh));
        info[st][name] = mm.idx.length / 3;
      }
    }
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  doc.getRoot().getAsset().copyright = 'BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0 (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Bearbeitet fuer Expedition Mensch.';
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  await io.write(file, doc);
  console.log(file, 'Dreiecke', tot, 'Bytes', fs.statSync(file).size);
  return info;
}
const info = await build('out/koerper.glb', 1);
await build('out/koerper-leicht.glb', .5);
fs.writeFileSync('out/info.json', JSON.stringify(info, null, 1));
