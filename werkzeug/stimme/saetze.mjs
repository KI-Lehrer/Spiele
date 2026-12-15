// Sammelt vorlesbare deutsche Sätze aus Spiel-Dateien (JS + HTML).
// Aufruf: node extract.mjs <ordner> > saetze.json
import fs from 'fs';
import path from 'path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const dir = process.argv[2];
const files = fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f) &&
  !/^(three\.min|jsqr|qr|GLTFLoader|meshopt_decoder|zugang|lehrer-code|bild-import|grafik-plus|grafik|nachbearbeitung)\.js$/.test(f));

const vkey = s => s.replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u200D⭐★☆✓✔✗✘]/gu, '').replace(/[«»"„“‹›()]/g, '').replace(/\s+/g, ' ').trim().replace(/^[\s.,!?:;…–·•-]+|[\s.,!?:;…·•–-]+$/g, '').toLowerCase();
const ABK = /(?:^|[\s(])(?:z\.|z\. ?B\.|B\.|ca\.|bzw\.|usw\.|etc\.|Nr\.|Min\.|Std\.|Sek\.|evtl\.|d\.|h\.|u\.|a\.|v\.|Chr\.|Mio\.|Mrd\.|km\.|Jh\.|St\.|\d{1,2}\.)$/;

function decodeEnt(s) {
  return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&shy;/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}
function stripHtml(s) {
  return decodeEnt(s
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|h\d|li|tr|button|ul|ol|table|section)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ''));
}
// wie zugang.js: Zeilen, dann Sätze
function saetze(text) {
  const out = [];
  for (const zeile of text.split(/\n+/)) {
    const z = zeile.replace(/\s+/g, ' ').trim(); if (!z) continue;
    const teile = [];
    for (const s of z.split(/(?<=[.!?:…])\s+/)) { if (teile.length && ABK.test(teile[teile.length - 1])) teile[teile.length - 1] += ' ' + s; else teile.push(s); }
    for (const s of teile) { const t = s.trim(); if (t && /[\p{L}\d]/u.test(t)) out.push(t); }
  }
  return out;
}
function gut(s) {
  if (s.length < 3 || s.length > 260) return false;
  if (/[{}=<>\\|`$]|\/\/|\b(px|rgba?|var|function|return|const)\b|#[0-9a-f]{3,6}\b|\.(js|json|png|glb|webp|html)\b/i.test(s)) return false;
  const w = s.match(/\p{L}+/gu) || [];
  if (!w.length) return false;
  if (w.length === 1) {
    // Einzelwort: nur Grossgeschriebene, echte Wörter (Knöpfe, Namen)
    if (!/^\p{Lu}\p{Ll}{2,}/u.test(w[0])) return false;
  }
  if (/^[a-z0-9_.\-]+$/.test(s)) return false; // Bezeichner
  if (/sans-serif|\[data-|\(pointer|\(hover|use strict|\bNunito\b|Fredoka|^[\w-]+:[\w-]+$/.test(s)) return false;
  if (!/\p{Ll}/u.test(s)) return false;
  if (!/[aeiouäöüy]/i.test(s)) return false;
  return true;
}

const found = new Map();
function add(raw, file, ganz = true) {
  const parts = saetze(/<\w/.test(raw) ? stripHtml(raw) : decodeEnt(raw));
  const use = ganz ? parts : parts;
  for (const s of use) {
    const t = s.replace(/^[•\-–·]\s*/, '');
    if (!gut(t)) continue;
    const k = vkey(t); if (!k || k.length < 2) continue;
    if (!found.has(k)) found.set(k, { text: t, files: new Set() });
    found.get(k).files.add(file);
  }
}
function addTpl(node, file) {
  const q = node.quasis.map(x => x.value.cooked ?? x.value.raw);
  if (q.length === 1) return add(q[0], file);
  // Nur vollständige Sätze aus den festen Teilen: Teile neben ${} weglassen
  q.forEach((s, i) => {
    let txt = /<\w/.test(s) ? stripHtml(s) : decodeEnt(s);
    const lines = txt.split('\n');
    // erste Zeile hängt an vorherigem Ausdruck, letzte an nächstem
    if (i > 0) lines[0] = lines[0].replace(/^[^.!?:…]*[.!?:…]?\s*/, '');
    if (i < q.length - 1) { const L = lines.length - 1; lines[L] = lines[L].replace(/(^|[.!?:…]\s+)[^.!?:…]*$/, '$1'); }
    add(lines.join('\n'), file);
  });
}

for (const f of files) {
  let src = fs.readFileSync(path.join(dir, f), 'utf8');
  const codes = [];
  if (f.endsWith('.html')) {
    const scripts = [...src.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    const body = src.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<head[\s\S]*?<\/head>/i, '');
    add(body, f);
    codes.push(...scripts);
  } else codes.push(src);
  for (const c of codes) {
    let ast;
    try { ast = acorn.parse(c, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true }); }
    catch (e) { try { ast = acorn.parse(c, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e2) { console.error('parse', f, e2.message); continue; } }
    walk.full(ast, n => {
      if (n.type === 'Literal' && typeof n.value === 'string') add(n.value, f);
      else if (n.type === 'TemplateLiteral') addTpl(n, f);
    });
  }
}
const out = [...found.entries()].map(([k, v]) => ({ k, t: v.text, f: [...v.files] }));
process.stdout.write(JSON.stringify(out, null, 0));
console.error(dir, out.length, 'Sätze,', out.reduce((a, b) => a + b.t.length, 0), 'Zeichen');
