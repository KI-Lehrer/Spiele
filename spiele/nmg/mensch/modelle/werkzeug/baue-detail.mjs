// Baut modelle/koerper-detail.glb fuer die Ansicht «Koerper in 3D»: jede Ebene einzeln, Organe in benannten Teilen (deutsch).
// Pfade (/tmp/...) vor dem Ausfuehren an den eigenen Rechner anpassen.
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
const toGame = (x, y, z) => [x * S, z * S, C - y * S];
function atlasPart(p) {
  const b = bins[p.chunk], pos = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3), idx = new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount);
  const P = new Float32Array(p.vertexCount * 3); for (let i = 0; i < p.vertexCount; i++) P.set(toGame(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), i * 3);
  return weld({ name: p.name, pos: P, idx: new Uint32Array(idx) });
}
// doppelte Punkte zusammenfuehren, sonst kann das Vereinfachen an Nahtstellen nicht arbeiten (Folge: zerrissene Netze)
function weld(m) {
  const map = new Map(), remap = new Uint32Array(m.pos.length / 3), P = [];
  for (let i = 0; i < remap.length; i++) { const k = Math.round(m.pos[i * 3] * 2000) + ',' + Math.round(m.pos[i * 3 + 1] * 2000) + ',' + Math.round(m.pos[i * 3 + 2] * 2000); let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); } remap[i] = j; }
  const I = []; for (let t = 0; t < m.idx.length; t += 3) { const a = remap[m.idx[t]], b = remap[m.idx[t + 1]], c = remap[m.idx[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  return { name: m.name, pos: new Float32Array(P), idx: new Uint32Array(I) };
}
function stlPart(id) {
  const s = readStl(`/tmp/claude-0/dl/stl/FMA${id}.stl`), map = new Map(), P = [], I = [];
  for (let i = 0; i < s.length / 3; i++) { const x = s[i * 3], y = s[i * 3 + 1], z = s[i * 3 + 2], k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`; let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(...toGame(x / 1000, z / 1000 + .0547, -y / 1000 - .100)); } I.push(j); }
  return { name: 'FMA' + id, pos: new Float32Array(P), idx: new Uint32Array(I) };
}
const N = (re, sys) => p => re.test(p.name) && (!sys || [].concat(sys).includes(p.system));
// [Ebene, Schluessel, deutscher Name, Farbe, Auswahl, Budget]
const SPEC = [
  ['herz', 'vorhof_l', 'Linker Vorhof', 'herzwand', N(/^Wall of left atrium$/), 3000],
  ['herz', 'vorhof_r', 'Rechter Vorhof', 'herzwand2', N(/^Wall of right atrium$/), 3000],
  ['herz', 'kammern', 'Herzkammern', 'herzwand', N(/^Wall of ventricle$/), 7000],
  ['herz', 'klappen', 'Herzklappen', 'klappe', N(/cusp of (aortic|pulmonary) valve|leaflet of (mitral|tricuspid) valve/), 3000],
  ['herz', 'kranz', 'Herzkranzgefässe', 'arterie', N(/coronary artery|coronary sinus/i), 4000],
  ['herz', 'aorta', 'Aorta (Hauptschlagader)', 'arterie', N(/^(Ascending aorta|Arch of aorta)$/), 1500],
  ['herz', 'lungenarterie', 'Lungenarterien (sauerstoffarmes Blut zur Lunge)', 'vene', N(/^(Pulmonary trunk|(Left|Right) pulmonary artery)$/), 1500],
  ['herz', 'lungenvene', 'Lungenvenen (sauerstoffreiches Blut zum Herzen)', 'arterie', N(/^(Left|Right) (superior|inferior) pulmonary vein$/), 1500],
  ['herz', 'hohlvene', 'Obere Hohlvene', 'vene', N(/^Superior vena cava$/), 600],
  ['lunge', 'ol_r', 'Rechter Oberlappen', 'lunge', [7333], 4000],
  ['lunge', 'ml_r', 'Rechter Mittellappen', 'lunge2', [7383], 3000],
  ['lunge', 'ul_r', 'Rechter Unterlappen', 'lunge', [7337], 4500],
  ['lunge', 'ol_l', 'Linker Oberlappen', 'lunge2', [7370], 4500],
  ['lunge', 'ul_l', 'Linker Unterlappen', 'lunge', [7371], 4000],
  ['lunge', 'luftroehre', 'Luftröhre', 'luftroehre', N(/^Trachea$/), 2000],
  ['lunge', 'hauptbronchien', 'Hauptbronchien', 'luftroehre', N(/^(Left main bronchus|Right main bronchus proper)$/), 1500],
  ['lunge', 'bronchien', 'Bronchien (Bronchialbaum)', 'bronchien', N(/segmental bronchial tree|lingular bronchial tree/), 10000],
  ['lunge', 'kehlkopf', 'Kehlkopf und Kehldeckel', 'knorpel', N(/^Epiglottis$|^Cricoid cartilage$|thyroid cartilage|arytenoid cartilage|corniculate cartilage|cuneiform cartilage/i), 1500],
  ['gehirn', 'stirn', 'Stirnlappen (Denken, Planen, Bewegung)', 'hirn1', N(/frontal gyrus|precentral gyrus|Orbital gyrus/), 6000],
  ['gehirn', 'scheitel', 'Scheitellappen (Fühlen, Tasten)', 'hirn2', N(/postcentral gyrus|supramarginal gyrus|angular gyrus|superior parietal lobule/), 4000],
  ['gehirn', 'schlaefe', 'Schläfenlappen (Hören, Sprache)', 'hirn3', N(/temporal gyrus|fusiform gyrus/), 4500],
  ['gehirn', 'hinterhaupt', 'Hinterhauptslappen (Sehen)', 'hirn4', N(/occipital lobe/), 3000],
  ['gehirn', 'insel', 'Inselrinde', 'hirn2', N(/insula$/), 1000],
  ['gehirn', 'weiss', 'Weisse Substanz (Nervenbahnen)', 'hirnweiss', N(/^White matter of/), 6000],
  ['gehirn', 'balken', 'Balken (verbindet beide Hirnhälften)', 'hirnweiss', N(/^Corpus callosum$/), 2000],
  ['gehirn', 'kleinhirn', 'Kleinhirn (Gleichgewicht)', 'kleinhirn', N(/^Cerebellum$/), 4000],
  ['gehirn', 'stamm', 'Hirnstamm (Atmung, Herzschlag)', 'hirnstamm', N(/^(Pons|Medulla oblongata|Midbrain|Peduncle of midbrain)$/), 2500],
  ['gehirn', 'thalamus', 'Thalamus (Tor zum Bewusstsein)', 'hirn5', N(/thalamus$|^Hypothalamus$/), 1500],
  ['gehirn', 'hippocampus', 'Hippocampus (Gedächtnis)', 'hirn6', N(/hippocampus$|amygdala$|parahippocampal/), 2000],
  ['gehirn', 'hirnkammern', 'Hirnkammern (Hirnwasser)', 'wasser', N(/lateral ventricle$|^Third ventricle$|^Fourth ventricle$|^Cerebral aqueduct$/), 2500],
  ['gehirn', 'hypophyse', 'Hirnanhangdrüse', 'druese', N(/^Pituitary gland$|^Pineal body$/), 400],
  ['gehirn', 'cingulum', 'Gürtelwindung', 'hirn5', N(/cingulate gyrus/), 1200],
  ['gehirn', 'basal', 'Basalganglien (Bewegung steuern)', 'hirn6', N(/caudate nucleus|putamen|globus pallidus/), 2000],
  ['auge', 'lederhaut', 'Lederhaut', 'sklera', N(/(Left|Right) sclera$/), 3000],
  ['auge', 'hornhaut', 'Hornhaut', 'hornhaut', N(/(Left|Right) cornea$/), 1200],
  ['auge', 'iris', 'Regenbogenhaut (Iris)', 'iris', N(/(Left|Right) iris$/), 1000],
  ['auge', 'linse', 'Linse', 'linse', N(/(Left|Right) lens$/), 800],
  ['auge', 'glaskoerper', 'Glaskörper', 'glas', N(/vitreous body$/), 1200],
  ['auge', 'netzhaut', 'Netzhaut', 'netzhaut', N(/retina$/), 1500],
  ['auge', 'aderhaut', 'Aderhaut', 'aderhaut', N(/(Left|Right) choroid$/), 1500],
  ['auge', 'strahlenkoerper', 'Strahlenkörper (stellt die Linse scharf)', 'aderhaut', N(/corona ciliaris$|Suspensory ligament/), 2000],
  ['auge', 'sehnerv', 'Sehnerv', 'nerv', N(/^(Left|Right) optic nerve$|^Optic chiasm$|optic tract$/), 1200],
  ['auge', 'augenmuskeln', 'Augenmuskeln', 'muskel', N(/^(Left|Right) (superior|inferior|medial|lateral) rectus$|^(Left|Right) (superior|inferior) oblique$|levator palpebrae/), 2500],
  ['auge', 'traenen', 'Tränendrüse und Tränenwege', 'druese', N(/lacrimal (gland|sac|canaliculus)$|nasolacrimal duct$/), 1200],
  ['ohr', 'ohrmuschel', 'Ohrmuschel', 'ohrmuschel', N(/^External ear$/), 2500],
  ['nase', 'nasenbein', 'Nasenbein', 'knochen', N(/^(Left|Right) nasal bone$/), 700],
  ['nase', 'nasenknorpel', 'Seitlicher Nasenknorpel', 'knorpel', N(/lateral nasal cartilage$/), 800],
  ['nase', 'fluegel', 'Nasenflügelknorpel', 'knorpel2', N(/major alar cartilage$/), 700],
  ['nase', 'scheidewand', 'Nasenscheidewand (Knorpel)', 'knorpel', N(/^Septal nasal cartilage$/), 400],
  ['nase', 'pflugschar', 'Nasenscheidewand (Pflugscharbein)', 'knochen', N(/^Vomer$/), 800],
  ['nase', 'muscheln', 'Nasenmuscheln', 'muschel', N(/inferior nasal concha$/), 1000],
  ['mund', 'schneide', 'Schneidezähne', 'zahn', N(/incisor tooth$/), 2500],
  ['mund', 'eck', 'Eckzähne', 'zahn', N(/canine tooth$/), 900],
  ['mund', 'vbacken', 'Vordere Backenzähne', 'zahn', N(/premolar tooth$/), 2000],
  ['mund', 'backen', 'Backenzähne', 'zahn', N(/molar tooth$/), 3500],
  ['mund', 'zahnfleisch', 'Zahnfleisch', 'zahnfleisch', N(/^Gingiva of/), 1500],
  ['mund', 'zunge', 'Zunge', 'zunge', N(/^Tongue$/), 500],
  ['mund', 'lippen', 'Lippen', 'lippe', N(/^Lip$/), 1000],
  ['mund', 'speichel', 'Speicheldrüsen', 'druese', N(/(sublingual|submandibular|parotid) gland$/), 900],
  ['magen', 'magen', 'Magen', 'magen', N(/^Stomach$/), 1700],
  ['magen', 'speiseroehre', 'Speiseröhre', 'speiseroehre', N(/^Esophagus$/), 300],
  ['leber', 'leber', 'Leber', 'leber', [7197], 6000],
  ['leber', 'galle', 'Gallenblase', 'galle', N(/^Gallbladder$/), 600],
  ['leber', 'gallengaenge', 'Gallengänge', 'galle', N(/hepatic biliary tree|hepatic duct$|^Cystic duct$|^Common hepatic duct$|duct of caudate/), 2000],
  ['darm', 'zwoelf', 'Zwölffingerdarm', 'duenndarm', N(/^Duodenum$/), 800],
  ['darm', 'leer', 'Leerdarm', 'duenndarm', N(/part of jejunum$/), 4500],
  ['darm', 'krumm', 'Krummdarm', 'duenndarm2', N(/part of ileum$/), 4500],
  ['darm', 'blind', 'Blinddarm und Wurmfortsatz', 'dickdarm2', N(/^(Appendix|Ileocecal junction)$/), 800],
  ['darm', 'dick', 'Dickdarm (Grimmdarm)', 'dickdarm', N(/^(Ascending colon|Transverse colon|Descending colon)$/), 6000],
  ['darm', 'mast', 'Mastdarm', 'dickdarm2', N(/^Rectum$/), 600],
  ['nieren', 'niere', 'Nieren', 'niere', N(/^(Left|Right) kidney$/), 2500],
  ['nieren', 'nebenniere', 'Nebennieren', 'druese', N(/adrenal gland$/), 1000],
  ['nieren', 'harnleiter', 'Harnleiter', 'harnleiter', N(/^(Left|Right) ureter$/), 800],
  ['nieren', 'blase', 'Harnblase', 'blase', N(/^Urinary bladder$/), 300],
  ['nieren', 'harnroehre', 'Harnröhre', 'harnleiter', N(/^Urethra$/), 400],
  ['weitere', 'pankreas', 'Bauchspeicheldrüse', 'pankreas', N(/^(Pancreas|Parenchyma of pancreas)$/), 1500],
  ['weitere', 'milz', 'Milz', 'milz', N(/^Spleen$/), 1200],
  ['weitere', 'thymus', 'Thymus (Abwehr bei Kindern)', 'druese', N(/lobe of thymus$/), 800],
  ['skelett', 'schaedel', 'Schädel', 'knochen', N(/Frontal bone|parietal bone|Occipital bone|temporal bone|Sphenoid|Ethmoid|maxilla|zygomatic|nasal bone|palatine|Vomer|lacrimal bone/i, 'skeletal'), 10000],
  ['skelett', 'unterkiefer', 'Unterkiefer', 'knochen', N(/^Mandible$/), 1500],
  ['skelett', 'wirbel', 'Wirbelsäule', 'knochen', N(/vertebra$|^Atlas$|^Axis$|^Sacrum$|^Coccyx$/, 'skeletal'), 9000],
  ['skelett', 'bandscheiben', 'Bandscheiben', 'knorpel', N(/^Intervertebral disk/), 2000],
  ['skelett', 'rippen', 'Rippen', 'knochen', N(/rib$/i, 'skeletal'), 5000],
  ['skelett', 'rippenknorpel', 'Rippenknorpel', 'knorpel', N(/costal cartilage$/), 2000],
  ['skelett', 'brustbein', 'Brustbein', 'knochen', N(/^(Manubrium|Body of sternum|Xiphoid process)$/), 800],
  ['skelett', 'schluesselbein', 'Schlüsselbein', 'knochen', N(/clavicle$/), 600],
  ['skelett', 'schulterblatt', 'Schulterblatt', 'knochen', N(/scapula$/), 2500],
  ['skelett', 'oberarm', 'Oberarmknochen', 'knochen', N(/humerus$/), 1600],
  ['skelett', 'unterarm', 'Elle und Speiche', 'knochen', N(/(ulna|radius)$/), 2400],
  ['skelett', 'hand', 'Handknochen', 'knochen', N(/capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral|metacarp|phalanx of .*(finger|thumb)|of (left|right) hand|sesamoid bone of (left|right) hand/i, 'skeletal'), 7000],
  ['skelett', 'becken', 'Becken', 'knochen', N(/hip bone$/), 2500],
  ['skelett', 'oberschenkel', 'Oberschenkelknochen', 'knochen', N(/femur$/), 2000],
  ['skelett', 'knie', 'Kniescheibe', 'knochen', N(/patella$/), 400],
  ['skelett', 'unterschenkel', 'Schienbein und Wadenbein', 'knochen', N(/(tibia|fibula)$/), 2400],
  ['skelett', 'fuss', 'Fussknochen', 'knochen', N(/talus|calcaneus|navicular|cuboid|cuneiform|metatars|phalanx of .*toe|of (left|right) foot|sesamoid bone of (left|right) foot/i, 'skeletal'), 8000],
  ['skelett', 'zungenbein', 'Zungenbein', 'knochen', N(/^Hyoid bone$/), 400],
  ['muskeln', 'zwerchfell', 'Zwerchfell (Atemmuskel)', 'muskel2', N(/^Diaphragm$/), 3000],
  ['muskeln', 'muskeln', 'Muskeln', 'muskel', p => p.system === 'muscular' || /fibularis|tibialis|iliotibial|subscapularis|levator scapulae/.test(p.name), 70000], // einige Muskeln sind im Atlas als Knochen eingetragen
  ['arterien', 'arterien', 'Arterien (vom Herzen weg)', 'arterie', N(/./, 'arterial'), 40000],
  ['venen', 'venen', 'Venen (zum Herzen hin)', 'vene', N(/./, 'venous'), 38000],
];
const used = new Set();
let ERR = .3;
function simplify(m, ratio) {
  const n = m.idx.length, target = Math.max(24, Math.floor(n * ratio / 3) * 3); if (target >= n) return m;
  // Formtreue vor Dreieckszahl: kleine Teile (Handmuskeln) nicht zerreissen. «Sloppy» nur bei sehr grossen Netzen.
  let [ix] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, target, ERR);
  if (ix.length > target * 2 && n > 9000) [ix] = MeshoptSimplifier.simplifySloppy(m.idx, m.pos, 3, null, target, 1);
  return { ...m, idx: ix };
}
function merge(list) { const P = [], I = []; let base = 0; for (const m of list) { const u = new Map(); for (const v of m.idx) { let j = u.get(v); if (j === undefined) { j = base + u.size; u.set(v, j); P.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); } I.push(j); } base += u.size; } return { pos: new Float32Array(P), idx: new Uint32Array(I) }; }
function normals(m) { const Nn = new Float32Array(m.pos.length), p = m.pos, I = m.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { Nn[k] += nx; Nn[k + 1] += ny; Nn[k + 2] += nz; } } for (let i = 0; i < Nn.length; i += 3) { const l = Math.hypot(Nn[i], Nn[i + 1], Nn[i + 2]) || 1; Nn[i] /= l; Nn[i + 1] /= l; Nn[i + 2] /= l; } return Nn; }
const diag = m => { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { a[i % 3] = Math.min(a[i % 3], m.pos[i]); b[i % 3] = Math.max(b[i % 3], m.pos[i]); } return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
// Teile einmal zuordnen (erste passende Zeile gewinnt)
const groups = SPEC.map(s => {
  let list;
  if (Array.isArray(s[4])) list = s[4].map(stlPart);
  else { const ps = atlas.parts.filter(p => !used.has(p.id) && !/tooth|Gingiva/.test(p.name) || (s[0] === 'mund' && !used.has(p.id))).filter(s[4]); ps.forEach(p => used.add(p.id)); list = ps.map(atlasPart); }
  return { s, list: list.filter(m => diag(m) > .25) };
});
async function build(file, scale) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('koerper'); let tot = 0; const rep = [];
  for (const { s, list } of groups) {
    const [layer, key, name, col, , bud] = s;
    if (!list.length) { console.warn('LEER', layer, key); continue; }
    const src = list.reduce((a, m) => a + m.idx.length / 3, 0), w = list.map(m => Math.pow(diag(m), 1.6)), W = w.reduce((a, b) => a + b, 0);
    const m = merge(list.map((x, i) => { const t = x.idx.length / 3; return simplify(x, Math.min(1, Math.max(bud * scale * w[i] / W, Math.min(t, 160 * scale)) / t)); }));
    const big = m.pos.length / 3 > 65535;
    const prim = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(m.pos).setBuffer(buf)).setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(normals(m)).setBuffer(buf)).setIndices(doc.createAccessor().setType('SCALAR').setArray(big ? m.idx : new Uint16Array(m.idx)).setBuffer(buf));
    scene.addChild(doc.createNode(layer + '__' + key).setMesh(doc.createMesh(layer + '__' + key).addPrimitive(prim)).setExtras({ n: name, c: col }));
    tot += m.idx.length / 3; rep.push(`${layer}/${key}: ${list.length} Teile, ${src} -> ${m.idx.length / 3}` + (key === 'weitere' ? ' ' + list.map(x => x.name).join('; ') : ''));
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  doc.getRoot().getAsset().copyright = 'BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0 (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Bearbeitet fuer Expedition Mensch.';
  await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(file, doc);
  console.log(file, 'Dreiecke', tot, 'Bytes', fs.statSync(file).size);
  return rep;
}
const rep = await build('out/koerper-detail.glb', 1);
await build('out/koerper-detail-leicht.glb', .45);
fs.writeFileSync('out/detail.txt', rep.join('\n'));
const rest = atlas.parts.filter(p => !used.has(p.id) && ['skeletal', 'muscular'].includes(p.system)).map(p => p.name);
if (rest.length) console.log('NICHT ZUGEORDNET', rest.join('; '));
