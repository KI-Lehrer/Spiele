/* Die Chroniken von Zahlental – Lernziele und Aufgaben für 6.1–6.4 und 6.6–6.11
   Nach den Lernzielen und Merkblättern des Lehrmittels (Mathematik 6). Alle Aufgaben werden zufällig erzeugt,
   es werden keine Buchaufgaben kopiert. Jede Aufgabe hat einen Tipp, Schritte zum gemeinsamen Lösen und eine Lösung. */
(function () {
'use strict';
const Z = window.ZT, h = Z.H, SK = Z.SK;
const { skill, D, val, S, str, add, sub, mul, dec, int, same, gcd, lcm, fr, fs, ri, pick, shuffle, fmtNum } = h;
const F = (n, d) => n + '/' + d;
const fmt = v => fmtNum(Math.round(v * 1e9) / 1e9);
const r2 = v => { const r = Math.round(v * 100) / 100; return (same(r, v) ? '' : '≈ ') + fmtNum(r); };
const gr = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
const chf = v => (Math.round(v * 100) / 100).toFixed(2);
// Auswahl-Aufgabe: richtige Antwort + falsche, gemischt, ohne Doppel
function choice(q, right, wrong, o) {
  const opts = [String(right)]; for (const w of wrong) { const x = String(w); if (!opts.includes(x) && opts.length < (o && o.n || 4)) opts.push(x); }
  const sh = shuffle(opts); return Object.assign({ kind: 'choice', q, opts: sh, ok: sh.indexOf(String(right)) }, o || {});
}

/* ---------- kleine Bilder (SVG) ---------- */
const INK = '#fff8e8', GOLD = '#f2b632', COP = '#d9783b', EMPTY = 'rgba(255,255,255,.10)', BLUE = '#5fc9ff', GREEN = '#6ee08f', PINK = '#ff7aa8', LILA = '#b28dff';
const svg = (w, hh, inner) => `<svg class="pic" viewBox="0 0 ${w} ${hh}" xmlns="http://www.w3.org/2000/svg" font-family="Fredoka,Nunito,sans-serif">${inner}</svg>`;
function piePic(n, k) {
  const cx = 70, cy = 70, r = 62; let p = '';
  for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / n * 2 * Math.PI - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    p += `<path d="M${cx} ${cy}L${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${i < k ? GOLD : EMPTY}" stroke="${INK}" stroke-width="2"/>`; }
  if (n === 1) p = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${k ? GOLD : EMPTY}" stroke="${INK}" stroke-width="2"/>`;
  return svg(140, 140, p);
}
function rectPic(n, k) {
  let cols = n, rows = 1; for (const c of [6, 5, 4, 3]) if (n > 6 && n % c === 0) { cols = c; rows = n / c; break; }
  const w = 240 / cols, hh = rows > 1 ? 44 : 64; let p = '', idx = shuffle([...Array(n).keys()]).slice(0, k);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; p += `<rect x="${10 + c * w}" y="${8 + r * hh}" width="${w}" height="${hh}" fill="${idx.includes(i) ? GOLD : EMPTY}" stroke="${INK}" stroke-width="2"/>`; }
  return svg(260, 16 + rows * hh, p);
}
function stripPic(n, k) {
  const w = 240 / n; let p = `<line x1="10" y1="30" x2="250" y2="30" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i <= n; i++) p += `<line x1="${10 + i * w}" y1="18" x2="${10 + i * w}" y2="42" stroke="${INK}" stroke-width="2"/>`;
  p += `<line x1="10" y1="30" x2="${10 + k * w}" y2="30" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>`;
  p += `<text x="10" y="62" fill="${INK}" font-size="15" text-anchor="middle">0</text><text x="250" y="62" fill="${INK}" font-size="15" text-anchor="middle">1</text>`;
  return svg(260, 70, p);
}
function gridPic(mx, my, pts, step) {
  step = step || 1; const u = Math.min(30, 260 / mx), W = mx * u + 50, Hh = my * u + 40, ox = 30, oy = my * u + 12;
  let p = '';
  for (let i = 0; i <= mx; i++) p += `<line x1="${ox + i * u}" y1="${oy}" x2="${ox + i * u}" y2="${oy - my * u}" stroke="rgba(255,255,255,.18)"/>` + (i % step === 0 ? `<text x="${ox + i * u}" y="${oy + 18}" fill="${INK}" font-size="12" text-anchor="middle">${i}</text>` : '');
  for (let j = 0; j <= my; j++) p += `<line x1="${ox}" y1="${oy - j * u}" x2="${ox + mx * u}" y2="${oy - j * u}" stroke="rgba(255,255,255,.18)"/>` + (j % step === 0 && j ? `<text x="${ox - 10}" y="${oy - j * u + 4}" fill="${INK}" font-size="12" text-anchor="middle">${j}</text>` : '');
  p += `<line x1="${ox}" y1="${oy}" x2="${ox + mx * u + 8}" y2="${oy}" stroke="${INK}" stroke-width="2"/><line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - my * u - 8}" stroke="${INK}" stroke-width="2"/>`;
  p += `<text x="${ox + mx * u + 14}" y="${oy + 4}" fill="${INK}" font-size="13">x</text><text x="${ox - 4}" y="${oy - my * u - 12}" fill="${INK}" font-size="13">y</text>`;
  if (pts.length > 2 && pts.poly) p += `<polygon points="${pts.map(q => (ox + q.x * u) + ',' + (oy - q.y * u)).join(' ')}" fill="rgba(242,182,50,.25)" stroke="${GOLD}" stroke-width="2"/>`;
  for (const q of pts) p += `<circle cx="${ox + q.x * u}" cy="${oy - q.y * u}" r="5" fill="${q.c || GOLD}" stroke="#2a1a05"/><text x="${ox + q.x * u + 8}" y="${oy - q.y * u - 7}" fill="${q.c || GOLD}" font-size="15" font-weight="700">${q.l}</text>`;
  return svg(W, Hh, p);
}
function zoomPic(a, tenth, lbl) { // Ausschnitt der x-Achse zwischen a und a+1 mit Zehnteln
  let p = `<line x1="20" y1="30" x2="260" y2="30" stroke="${INK}" stroke-width="2"/>`;
  for (let i = 0; i <= 10; i++) p += `<line x1="${20 + i * 24}" y1="${i % 5 ? 24 : 18}" x2="${20 + i * 24}" y2="${i % 5 ? 36 : 42}" stroke="${INK}" stroke-width="2"/>`;
  p += `<text x="20" y="62" fill="${INK}" font-size="15" text-anchor="middle">${a}</text><text x="260" y="62" fill="${INK}" font-size="15" text-anchor="middle">${a + 1}</text>`;
  p += `<circle cx="${20 + tenth * 24}" cy="30" r="6" fill="${GOLD}" stroke="#2a1a05"/><text x="${20 + tenth * 24}" y="12" fill="${GOLD}" font-size="15" font-weight="700" text-anchor="middle">${lbl}</text>`;
  return svg(280, 70, p);
}
function barPic(lbl, v, stepY, unit) {
  const mx = Math.max(...v), top = Math.ceil(mx / stepY) * stepY, n = v.length, bw = 220 / n, H0 = 130, ox = 40, oy = 150;
  let p = '';
  for (let y = 0; y <= top; y += stepY) { const yy = oy - y / top * H0; p += `<line x1="${ox}" y1="${yy}" x2="${ox + 225}" y2="${yy}" stroke="rgba(255,255,255,.18)"/><text x="${ox - 8}" y="${yy + 4}" fill="${INK}" font-size="12" text-anchor="end">${y}</text>`; }
  v.forEach((x, i) => { const hh = x / top * H0; p += `<rect x="${ox + 6 + i * bw}" y="${oy - hh}" width="${bw - 12}" height="${hh}" fill="${[GOLD, COP, BLUE, GREEN, PINK, LILA][i % 6]}"/><text x="${ox + i * bw + bw / 2}" y="${oy + 16}" fill="${INK}" font-size="12" text-anchor="middle">${lbl[i]}</text>`; });
  p += `<line x1="${ox}" y1="${oy}" x2="${ox + 225}" y2="${oy}" stroke="${INK}" stroke-width="2"/><line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - H0 - 6}" stroke="${INK}" stroke-width="2"/>`;
  if (unit) p += `<text x="${ox}" y="10" fill="${INK}" font-size="12">${unit}</text>`;
  return svg(280, 170, p);
}
function circlePic(parts) { // parts: [{l, p}] in Prozent
  let a = -Math.PI / 2, p = ''; const cx = 70, cy = 75, r = 64, cols = [GOLD, BLUE, COP, GREEN, PINK, LILA];
  parts.forEach((q, i) => { const a1 = a + q.p / 100 * 2 * Math.PI; const x0 = cx + r * Math.cos(a), y0 = cy + r * Math.sin(a), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    p += q.p >= 100 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cols[i]}"/>` : `<path d="M${cx} ${cy}L${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${q.p > 50 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${cols[i]}" stroke="#14261d" stroke-width="2"/>`; a = a1;
    p += `<rect x="150" y="${12 + i * 24}" width="14" height="14" fill="${cols[i]}"/><text x="170" y="${24 + i * 24}" fill="${INK}" font-size="14">${q.l}${q.show === false ? '' : ' ' + q.p + ' %'}</text>`; });
  return svg(290, 150, p);
}
function planPic(g) { // Bauplan: Zahlen = Anzahl Würfel aufeinander, unten = vorne
  const R = g.length, C = g[0].length, u = 40; let p = '';
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = g[r][c]; p += `<rect x="${20 + c * u}" y="${10 + r * u}" width="${u}" height="${u}" fill="${v ? 'rgba(242,182,50,.35)' : EMPTY}" stroke="${INK}" stroke-width="2"/>` + (v ? `<text x="${20 + c * u + u / 2}" y="${10 + r * u + u / 2 + 7}" fill="${INK}" font-size="20" font-weight="700" text-anchor="middle">${v}</text>` : ''); }
  p += `<text x="${20 + C * u / 2}" y="${10 + R * u + 22}" fill="${GOLD}" font-size="14" text-anchor="middle">▲ vorne</text>`;
  return svg(40 + C * u, 40 + R * u, p);
}
function netPic(cells, labels) {
  const u = 38, mx = Math.max(...cells.map(c => c[0])) + 1, my = Math.max(...cells.map(c => c[1])) + 1; let p = '';
  cells.forEach((c, i) => { p += `<rect x="${10 + c[0] * u}" y="${10 + c[1] * u}" width="${u}" height="${u}" fill="rgba(242,182,50,.25)" stroke="${INK}" stroke-width="2"/><text x="${10 + c[0] * u + u / 2}" y="${10 + c[1] * u + u / 2 + 7}" fill="${INK}" font-size="20" font-weight="700" text-anchor="middle">${labels[i]}</text>`; });
  return svg(20 + mx * u, 20 + my * u, p);
}
function tablePic(head, rows) {
  const cw = 90, rh = 30; let p = '';
  [head].concat(rows).forEach((r, i) => r.forEach((v, j) => { p += `<rect x="${10 + j * cw}" y="${8 + i * rh}" width="${cw}" height="${rh}" fill="${i ? EMPTY : 'rgba(242,182,50,.3)'}" stroke="${INK}"/><text x="${10 + j * cw + cw / 2}" y="${8 + i * rh + 20}" fill="${INK}" font-size="15" text-anchor="middle" font-weight="${i ? 500 : 700}">${v}</text>`; }));
  return svg(20 + head.length * cw, 16 + (rows.length + 1) * rh, p);
}
function anglePic(deg) {
  const cx = 90, cy = 80, r = 64, a = -deg * Math.PI / 180; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), rr = 26;
  const ax = cx + rr * Math.cos(a), ay = cy + rr * Math.sin(a);
  return svg(190, 160, `<path d="M${cx + rr} ${cy}A${rr} ${rr} 0 ${deg > 180 ? 1 : 0} 0 ${ax.toFixed(1)} ${ay.toFixed(1)}" fill="none" stroke="${GOLD}" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${cx + r + 10}" y2="${cy}" stroke="${INK}" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${INK}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`);
}

/* ===================== 6.1 Brüche (Bruchwald) ===================== */
const M_BRUCH = ['Ein Bruch zeigt einen Teil von einem Ganzen.', 'Nenner (unten): in so viele gleiche Teile wird geteilt. Zähler (oben): so viele Teile nimmst du.', 'Alle Teile müssen gleich gross sein!'];
skill('bruchBild', {
  short: 'Bild', unit: '6.1.1', name: 'Brüche darstellen', lz: 'Du erkennst einen Bruch im Kreis-, Rechteck- und Streckenmodell.', merk: M_BRUCH,
  gen(L) {
    const n = L === 1 ? pick([2, 3, 4, 5, 6, 8]) : L === 2 ? pick([5, 6, 8, 10, 12]) : pick([8, 10, 12, 15, 16]); const k = ri(1, n - 1);
    const pic = L === 1 ? piePic(n, k) : L === 2 ? pick([piePic, rectPic, stripPic])(n, k) : pick([rectPic, stripPic])(n, k);
    return { kind: 'frac', q: 'Welcher Bruch ist gefärbt?', pic, fa: [k, n], sol: `${k} von ${n} gleichen Teilen sind gefärbt: ${F(k, n)}`, hint: 'Zähle zuerst alle gleichen Teile (Nenner), dann die gefärbten (Zähler). Schreibe zum Beispiel 3/4.',
      steps: [{ q: 'In wie viele gleiche Teile ist das Ganze geteilt?', a: n }, { q: 'Wie viele Teile sind gefärbt?', a: k }],
      sach: ['Die Eichhörnchen im Bruchwald haben einen Kuchen geteilt. Welcher Teil ist schon weg?'] };
  }
});
skill('anteilMenge', {
  short: 'von', unit: '6.1.1', name: 'Anteil einer Menge', lz: 'Du bestimmst den Anteil einer Menge oder einer Zahl.', merk: ['Nenner teilt, Zähler vervielfacht.', '3/4 von 12: 12 : 4 = 3, dann 3 · 3 = 9.', 'Frage immer: Wovon?'],
  gen(L) {
    const d = L === 1 ? pick([2, 3, 4, 5]) : pick([3, 4, 5, 6, 8, 10]); const n = L === 1 ? (Math.random() < .5 ? 1 : ri(1, d - 1)) : ri(2, d - 1); const g = d * (L === 3 ? ri(5, 15) : ri(2, 9));
    const e = g / d, r = e * n;
    return { q: `${F(n, d)} von ${g} = ?`, a: r, sol: `${g} : ${d} = ${e}, ${e} · ${n} = ${r}`, hint: `Teile zuerst durch den Nenner: ${g} : ${d}. Nimm das Ergebnis dann ${n}-mal.`,
      steps: [{ q: `1/${d} von ${g}: ${g} : ${d} = ?`, a: e }, { q: `${F(n, d)} von ${g}: ${e} · ${n} = ?`, a: r }],
      sach: [`Im Bruchwald stehen ${g} Bäume. ${F(n, d)} davon sind Eichen. Wie viele Eichen sind es?`, `Die Eichhörnchen haben ${g} Nüsse gesammelt. ${F(n, d)} davon sind Haselnüsse. Wie viele Haselnüsse sind es?`] };
  }
});
skill('anteilGroesse', {
  short: 'Grösse', unit: '6.1.1', name: 'Bruchteil einer Grösse', lz: 'Du berechnest den Bruchteil einer Grösse (z. B. 1/4 von 2 m = 50 cm).', merk: ['Zuerst in eine kleinere Einheit umwandeln: 1/4 von 2 m = 200 cm : 4 = 50 cm.', '1 h = 60 min, 1 kg = 1000 g, 1 m = 100 cm, 1 km = 1000 m, 1 l = 1000 ml.', 'Dann: durch den Nenner teilen, mal den Zähler.'],
  gen(L) {
    const U = [['h', 'min', 60, [2, 3, 4, 5, 6, 10, 12]], ['kg', 'g', 1000, [2, 4, 5, 8, 10]], ['m', 'cm', 100, [2, 4, 5, 10, 20, 25]], ['km', 'm', 1000, [2, 4, 5, 8, 10]], ['l', 'ml', 1000, [2, 4, 5, 8, 10]]];
    const [big, small, f, ds] = pick(U); const d = pick(ds); const n = L === 1 ? 1 : ri(1, d - 1); const q = L === 3 ? ri(2, 5) : 1;
    const tot = q * f; if (tot % d) return SK.anteilGroesse.gen(L); const e = tot / d, r = e * n;
    return { q: `${F(n, d)} von ${q} ${big} = ? ${small}`, a: r, sol: `${q} ${big} = ${tot} ${small}, ${tot} : ${d} = ${e}, ${e} · ${n} = ${r} ${small}`, hint: `Wandle zuerst um: ${q} ${big} = ${tot} ${small}. Dann durch ${d} und mal ${n}.`,
      steps: [{ q: `${q} ${big} = ? ${small}`, a: tot }, { q: `${tot} : ${d} = ?`, a: e }, { q: `${e} · ${n} = ?`, a: r }].filter((s, i) => i !== 2 || n !== 1),
      sach: [{ h: `Ein Waldspaziergang dauert ${q} h. Nach ${F(n, d)} der Zeit machst du Pause. Wie viele Minuten sind das?`, kg: `Ein Sack Nüsse wiegt ${q} kg. ${F(n, d)} davon werden verkauft. Wie viele Gramm sind das?`, m: `Ein Seil ist ${q} m lang. Du schneidest ${F(n, d)} davon ab. Wie viele cm sind das?`, km: `Der Waldweg ist ${q} km lang. Du hast ${F(n, d)} davon geschafft. Wie viele Meter sind das?`, l: `Ein Krug enthält ${q} l Saft. ${F(n, d)} davon werden getrunken. Wie viele ml sind das?` }[big]] };
  }
});
skill('ggT', {
  short: 'ggT', unit: '6.1.2', name: 'Grösster gemeinsamer Teiler', lz: 'Du findest den grössten gemeinsamen Teiler (ggT) von zwei Zahlen.', merk: ['Teiler gehen ohne Rest auf und kommen immer in Paaren: 12 = 1 · 12 = 2 · 6 = 3 · 4.', 'Schreibe alle Teiler beider Zahlen auf.', 'ggT = der grösste Teiler, der in beiden Listen steht. T(12) und T(18) → ggT = 6.'],
  gen(L) {
    const g = L === 1 ? pick([2, 3, 4, 5]) : L === 2 ? pick([3, 4, 6, 7, 8]) : pick([6, 8, 9, 12, 14, 15]);
    let x = ri(2, L === 3 ? 9 : 6), y = ri(2, L === 3 ? 9 : 6); if (x === y || gcd(x, y) !== 1) return SK.ggT.gen(L);
    const a = g * x, b = g * y, T = n => [...Array(n).keys()].map(i => i + 1).filter(i => n % i === 0);
    return { q: `ggT(${a}, ${b}) = ?`, a: g, sol: `T(${a}) = ${T(a).join(', ')} · T(${b}) = ${T(b).join(', ')} → ggT = ${g}`, hint: `Schreibe die Teiler von ${Math.min(a, b)} auf. Welcher grösste davon teilt auch ${Math.max(a, b)}?`,
      steps: [{ q: `Teiler von ${Math.min(a, b)}: ${T(Math.min(a, b)).join(', ')}. Teste: ${Math.max(a, b)} : ${g} = ?`, a: Math.max(a, b) / g }, { q: `${g} teilt beide Zahlen. Also ggT(${a}, ${b}) = ?`, a: g }] };
  }
});
skill('kgV', {
  short: 'kgV', unit: '6.1.2', name: 'Kleinstes gemeinsames Vielfaches', lz: 'Du findest das kleinste gemeinsame Vielfache (kgV) von zwei Zahlen.', merk: ['Vielfache = die Einmaleins-Reihe: V(4) = 4, 8, 12, 16, …', 'Schreibe die Vielfachen beider Zahlen auf.', 'kgV = die kleinste Zahl, die in beiden Reihen vorkommt: kgV(4, 6) = 12.'],
  gen(L) {
    const P = L === 1 ? [[2, 3], [3, 4], [2, 5], [4, 6], [3, 5]] : L === 2 ? [[4, 6], [6, 8], [4, 10], [6, 9], [5, 6], [8, 12]] : [[6, 10], [8, 12], [9, 12], [10, 15], [12, 18], [6, 15], [12, 16]];
    const [a, b] = shuffle(pick(P)); const k = lcm(a, b), big = Math.max(a, b), sm = Math.min(a, b);
    const V = (n, m) => [...Array(m)].map((_, i) => n * (i + 1));
    return { q: `kgV(${a}, ${b}) = ?`, a: k, sol: `V(${big}) = ${V(big, k / big).join(', ')} … ${k} ist auch in V(${sm}) → kgV = ${k}`, hint: `Zähle in ${big}er-Schritten: ${big}, ${2 * big}, ${3 * big}, … Welche Zahl ist auch durch ${sm} teilbar?`,
      steps: [{ q: `Vielfache von ${big}: ${V(big, 4).join(', ')}, … Die erste, die durch ${sm} teilbar ist, ist das wievielte Vielfache?`, a: k / big }, { q: `Also kgV(${a}, ${b}) = ?`, a: k }],
      sach: [`Der Specht klopft alle ${a} Sekunden, die Eule ruft alle ${b} Sekunden. Gerade passieren beide gleichzeitig. Nach wie vielen Sekunden passiert das wieder?`] };
  }
});
const PRIM = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
skill('prim', {
  short: 'Prim', unit: '6.1.2', name: 'Primzahlen', lz: 'Du weisst, was eine Primzahl ist, und findest Primzahlen bis 100.', merk: ['Eine Primzahl hat genau zwei Teiler: 1 und sich selbst.', '1 ist keine Primzahl (nur ein Teiler)!', '2 ist die einzige gerade Primzahl.', 'Primzahlen bis 30: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29.'],
  gen(L) {
    const lim = L === 1 ? 30 : L === 2 ? 60 : 100; const p = pick(PRIM.filter(x => x <= lim && x > 2));
    const non = shuffle([...Array(lim).keys()].map(i => i + 1).filter(x => !PRIM.includes(x) && (x % 2 || L === 1) && x > 3 && (L < 3 || x % 5)));
    const wrong = [1, ...non].filter(x => x !== 1 || L === 1).slice(0, 3); const T = n => [...Array(n).keys()].map(i => i + 1).filter(i => n % i === 0);
    return choice('Welche Zahl ist eine Primzahl?', p, wrong, { sol: `${p} hat nur die Teiler 1 und ${p}. ` + wrong.map(w => `${w}: ${T(w).join(', ')}`).join(' · '), hint: 'Prüfe bei jeder Zahl: Gibt es ausser 1 und der Zahl selbst noch einen Teiler? Teste 2, 3, 5, 7.',
      steps: [{ q: `Wie viele Teiler hat ${p}?`, a: 2 }, { q: `Wie viele Teiler hat ${wrong[0]}?`, a: T(wrong[0]).length }] });
  }
});
skill('teilbar', {
  short: 'Teilbar', unit: '6.1.2', ext: true, name: 'Teilbarkeitsregeln', lz: 'Du prüfst mit der Quersumme und der Endziffer, ob eine Zahl teilbar ist.', merk: ['Durch 2: Endziffer gerade. Durch 5: Endziffer 0 oder 5. Durch 10: Endziffer 0.', 'Durch 3: Quersumme durch 3 teilbar (315 → 3 + 1 + 5 = 9 ✔).', 'Durch 9: Quersumme durch 9 teilbar.'],
  gen(L) {
    const t = pick(L === 1 ? [2, 5, 3] : [3, 9, 4, 6]); const yes = t * ri(12, L === 3 ? 333 : 111); const no = () => { let x; do { x = ri(100, 999); } while (x % t === 0); return x; };
    const qs = String(yes).split('').reduce((a, b) => a + +b, 0);
    return choice(`Welche Zahl ist durch ${t} teilbar?`, yes, [no(), no(), no()], { sol: `${yes} : ${t} = ${yes / t}` + (t === 3 || t === 9 ? ` (Quersumme ${qs})` : ''), hint: t === 3 || t === 9 ? `Bilde die Quersumme. Ist sie durch ${t} teilbar?` : t === 4 ? 'Durch 4: Die letzten zwei Ziffern bilden eine Zahl, die durch 4 teilbar ist.' : t === 6 ? 'Durch 6: gerade UND durch 3 teilbar.' : `Schau die letzte Ziffer an.`,
      steps: [{ q: `${yes} : ${t} = ?`, a: yes / t }] });
  }
});
skill('erweitern', {
  short: 'Erw.', unit: '6.1.3', name: 'Erweitern', lz: 'Du erweiterst einen Bruch auf einen vorgegebenen Nenner oder Zähler.', merk: ['Zähler und Nenner mit der gleichen Zahl multiplizieren.', '3/4 = ?/20: 20 : 4 = 5 (Faktor finden), 3 · 5 = 15.', 'Nie addieren! Nur · oder :.'],
  gen(L) {
    const d = pick([2, 3, 4, 5, 6, 8]), n = ri(1, d - 1); const g = fr(n, d); const k = L === 1 ? ri(2, 5) : ri(3, 12); const N = g.n * k, Dd = g.d * k;
    if (L === 3 && Math.random() < .5) return { q: `${F(g.n, g.d)} = ${N}/?`, a: Dd, sol: `${N} : ${g.n} = ${k}, ${g.d} · ${k} = ${Dd}`, hint: `Mit welcher Zahl wird der Zähler ${g.n} zu ${N}? Mit der gleichen Zahl den Nenner multiplizieren.`, steps: [{ q: `${N} : ${g.n} = ?`, a: k }, { q: `${g.d} · ${k} = ?`, a: Dd }] };
    return { q: `${F(g.n, g.d)} = ?/${Dd}`, a: N, sol: `${Dd} : ${g.d} = ${k}, ${g.n} · ${k} = ${N} → ${F(N, Dd)}`, hint: `Mit welcher Zahl wird der Nenner ${g.d} zu ${Dd}? Mit der gleichen Zahl den Zähler multiplizieren.`,
      steps: [{ q: `Faktor finden: ${Dd} : ${g.d} = ?`, a: k }, { q: `Zähler: ${g.n} · ${k} = ?`, a: N }] };
  }
});
skill('kuerzen', {
  short: 'Kürzen', unit: '6.1.3', name: 'Kürzen', lz: 'Du kürzt Brüche so weit wie möglich.', merk: ['Zähler und Nenner durch die gleiche Zahl teilen.', 'Mit dem ggT kürzt du in einem Schritt vollständig: 12/18 = 2/3 (durch 6).', 'Der gefärbte Teil bleibt gleich gross: weniger, aber grössere Stücke.'],
  gen(L) {
    const d = pick(L === 1 ? [2, 3, 4, 5] : [3, 4, 5, 6, 7, 8, 9]), n = ri(1, d - 1); if (gcd(n, d) !== 1) return SK.kuerzen.gen(L);
    const k = L === 1 ? pick([2, 3, 4, 5]) : L === 2 ? pick([4, 6, 8, 9, 10]) : pick([12, 14, 15, 16, 18, 24]); const N = n * k, Dd = d * k;
    return { kind: 'frac', lowest: true, q: `Kürze vollständig: ${F(N, Dd)} = ?`, fa: [n, d], sol: `ggT(${N}, ${Dd}) = ${k} → ${N} : ${k} = ${n}, ${Dd} : ${k} = ${d} → ${F(n, d)}`, hint: `Suche den ggT von ${N} und ${Dd}. Teile Zähler und Nenner durch ihn. Schreibe als Bruch, z. B. 2/3.`,
      steps: [{ q: `ggT(${N}, ${Dd}) = ?`, a: k }, { q: `Zähler: ${N} : ${k} = ?`, a: n }, { q: `Nenner: ${Dd} : ${k} = ?`, a: d }] };
  }
});
skill('gleichwertig', {
  short: 'Gleich', unit: '6.1.3', name: 'Gleichwertige Brüche', lz: 'Du findest zu jedem Bruch gleichwertige Brüche.', merk: ['Gleichwertig = gleich viel wert, nur anders eingeteilt: 1/2 = 2/4 = 3/6.', 'Zähler und Nenner immer mit der gleichen Zahl multiplizieren oder dividieren.', 'Stolperfalle: 1/2 → 2/3 (+1) ist falsch!'],
  gen(L) {
    const d = pick([3, 4, 5, 6, 8]), n = ri(1, d - 1); if (gcd(n, d) !== 1) return SK.gleichwertig.gen(L); const k = ri(2, L === 1 ? 4 : 9);
    const right = F(n * k, d * k); const wrong = [F(n + k, d + k), F(n * k, d + k), F(n + 1, d + 1), F(n * k + 1, d * k), F(n * (k + 1), d * k)].filter(w => w !== right);
    return choice(`Welcher Bruch ist gleich viel wert wie ${F(n, d)}?`, right, shuffle(wrong), { sol: `${F(n, d)} = ${F(n * k, d * k)} (beide mal ${k})`, hint: 'Prüfe: Wurden Zähler UND Nenner mit der gleichen Zahl multipliziert?',
      steps: [{ q: `${d * k} : ${d} = ?`, a: k }, { q: `${n} · ${k} = ?`, a: n * k }] });
  }
});
skill('kuerzenGross', {
  short: 'Kürzen+', unit: '6.1.3', ext: true, pre: 'kuerzen', name: 'Grosse Brüche kürzen', lz: 'Du kürzt Brüche mit dreistelligen Zahlen, auch in mehreren Schritten.', merk: ['Kürze in Schritten: zuerst durch 2, 3, 5 …, bis es nicht mehr geht.', 'Oder direkt mit dem ggT.', 'Probe: Zähler und Nenner haben keinen gemeinsamen Teiler mehr.'],
  gen(L) {
    const d = pick([3, 4, 5, 7, 8, 9, 11]), n = ri(1, d - 1); if (gcd(n, d) !== 1) return SK.kuerzenGross.gen(L); const k = pick([12, 14, 15, 18, 21, 24, 25, 27]); const N = n * k, Dd = d * k;
    return { kind: 'frac', lowest: true, q: `Kürze vollständig: ${F(N, Dd)} = ?`, fa: [n, d], sol: `ggT = ${k}: ${F(N, Dd)} = ${F(n, d)}`, hint: 'Kürze zuerst durch eine kleine Zahl (2, 3 oder 5) und dann weiter, bis es nicht mehr geht.',
      steps: [{ q: `ggT(${N}, ${Dd}) = ?`, a: k }, { q: `${N} : ${k} = ?`, a: n }, { q: `${Dd} : ${k} = ?`, a: d }] };
  }
});

/* ===================== 6.2 Raster und Koordinaten (Kartenturm) ===================== */
const M_KOORD = ['Koordinaten (x | y): zuerst nach rechts (x), dann nach oben (y).', 'Erst über den Flur, dann die Treppe hoch.', 'Stolperfalle: (2 | 5) ist nicht (5 | 2)!', 'Der Punkt (0 | 0) heisst Ursprung.'];
skill('koordLesen', {
  short: '(x|y)', unit: '6.2.1', name: 'Koordinaten lesen', lz: 'Du liest die Koordinaten eines Punktes im Raster ab.', merk: M_KOORD,
  gen(L) {
    const mx = L === 1 ? 6 : 9, x = ri(1, mx), y = ri(1, L === 1 ? 5 : 7); if (x === y) return SK.koordLesen.gen(L); const l = pick(['A', 'B', 'P', 'Q', 'K']);
    return choice(`Welche Koordinaten hat der Punkt ${l}?`, `(${x} | ${y})`, [`(${y} | ${x})`, `(${x + 1} | ${y})`, `(${x} | ${y - 1})`, `(${x - 1} | ${y + 1})`], { pic: gridPic(mx, L === 1 ? 6 : 8, [{ x, y, l }]), sol: `${x} nach rechts, ${y} nach oben → ${l}(${x} | ${y})`, hint: 'Gehe vom Ursprung zuerst nach rechts bis unter den Punkt, dann nach oben.',
      steps: [{ q: `Wie weit nach rechts liegt ${l}? x = ?`, a: x }, { q: `Wie weit nach oben liegt ${l}? y = ?`, a: y }], sach: ['Auf der Karte des Kartenturms ist ein Schatz markiert.'] });
  }
});
skill('koordZehntel', {
  short: 'Zehntel', unit: '6.2.1', name: 'Koordinaten mit Zehnteln', lz: 'Du bestimmst Koordinaten zwischen zwei Rasterlinien auf Zehntel genau.', merk: ['Zwischen zwei Linien liegen 10 Zehntel.', 'Abstand zuerst in Zehntel einteilen, dann zählen.', 'Q(3.2 | 1.6): 3 ganze und 2 Zehntel nach rechts.'],
  gen(L) {
    const a = ri(0, 8), t = ri(1, 9); if (t === 5 && L > 1) return SK.koordZehntel.gen(L);
    return { q: 'Welche x-Koordinate hat der Punkt?', pic: zoomPic(a, t, 'P'), a: a + t / 10, sol: `${a} und ${t} Zehntel = ${fmt(a + t / 10)}`, hint: `Zwischen ${a} und ${a + 1} sind 10 kleine Striche, jeder ist 0.1. Zähle die Striche ab ${a}.`,
      steps: [{ q: `Wie viele Zehntel-Striche liegt P rechts von ${a}?`, a: t }, { q: `${a} + ${t} Zehntel = ?`, a: a + t / 10 }] };
  }
});
skill('massstab', {
  short: '1:x', unit: '6.2.1', name: 'Massstab', lz: 'Du rechnest mit dem Massstab Längen auf der Karte in wirkliche Längen um.', merk: ['Massstab 1 : 25 000 heisst: 1 cm auf der Karte = 25 000 cm in Wirklichkeit.', '25 000 cm = 250 m.', 'Auf der Karte messen, dann umrechnen.'],
  gen(L) {
    const M = L === 1 ? pick([1000, 10000, 100000]) : pick([25000, 50000, 20000, 5000]); const c = L === 1 ? ri(2, 9) : ri(2, 12);
    const real = c * M / 100; // m
    if (L === 3 && Math.random() < .5) { const km = real / 1000; if (!Number.isInteger(km * 10)) return SK.massstab.gen(L); return { q: `Massstab 1 : ${gr(M)}. ${c} cm auf der Karte sind wie viele km?`, a: km, sol: `${c} · ${gr(M)} cm = ${gr(c * M)} cm = ${gr(real)} m = ${fmt(km)} km`, hint: '1 km = 1000 m = 100 000 cm.', steps: [{ q: `${c} · ${gr(M)} = ? cm`, a: c * M }, { q: `${gr(c * M)} cm = ? m`, a: real }, { q: `${gr(real)} m = ? km`, a: km }] }; }
    return { q: `Massstab 1 : ${gr(M)}. ${c} cm auf der Karte sind wie viele m?`, a: real, sol: `${c} · ${gr(M)} cm = ${gr(c * M)} cm = ${gr(real)} m`, hint: `Rechne zuerst in cm: ${c} · ${gr(M)}. Dann : 100 für Meter.`,
      steps: [{ q: `${c} · ${gr(M)} = ? cm`, a: c * M }, { q: `${gr(c * M)} cm = ? m`, a: real }], sach: ['Der Kartenturm-Wächter misst auf seiner Karte den Weg zum Bergsee.'] };
  }
});
skill('rasterFigur', {
  short: 'Figur', unit: '6.2.1', name: 'Figuren im Raster', lz: 'Du zeichnest Figuren mit Koordinaten und berechnest ihren Umfang und ihre Fläche.', merk: ['Rechteck A(1|1) B(5|1) C(5|3) D(1|3): Länge 5 − 1 = 4, Breite 3 − 1 = 2.', 'Fläche = Länge · Breite, Umfang = 2 · (Länge + Breite).'],
  gen(L) {
    const x1 = ri(0, 3), y1 = ri(0, 2), w = ri(2, L === 1 ? 4 : 6), hh = ri(1, 4); const x2 = x1 + w, y2 = y1 + hh; const area = Math.random() < .5;
    const pts = [{ x: x1, y: y1, l: 'A' }, { x: x2, y: y1, l: 'B' }, { x: x2, y: y2, l: 'C' }, { x: x1, y: y2, l: 'D' }]; pts.poly = true;
    const r = area ? w * hh : 2 * (w + hh);
    return { q: `A(${x1}|${y1}) B(${x2}|${y1}) C(${x2}|${y2}) D(${x1}|${y2}). ${area ? 'Fläche' : 'Umfang'} des Rechtecks (1 Häuschen = 1 cm)?`, pic: gridPic(Math.max(8, x2 + 1), Math.max(6, y2 + 1), pts), a: r,
      sol: `Länge ${x2} − ${x1} = ${w}, Breite ${y2} − ${y1} = ${hh}, ${area ? `A = ${w} · ${hh} = ${r} cm²` : `U = 2 · (${w} + ${hh}) = ${r} cm`}`, hint: 'Rechne die Länge (Unterschied der x-Werte) und die Breite (Unterschied der y-Werte) aus.',
      steps: [{ q: `Länge: ${x2} − ${x1} = ?`, a: w }, { q: `Breite: ${y2} − ${y1} = ?`, a: hh }, { q: area ? `Fläche: ${w} · ${hh} = ?` : `Umfang: 2 · (${w} + ${hh}) = ?`, a: r }] };
  }
});

/* ===================== 6.3 Dezimalzahlen und Brüche (Kommahafen) ===================== */
skill('stellenwert', {
  short: 'Stelle', unit: '6.3.1', name: 'Stellenwerte', lz: 'Du kennst die Stellenwerte von Dezimalzahlen (Zehntel, Hundertstel, Tausendstel).', merk: ['Der Punkt trennt Einer und Zehntel.', '3.407 = 3 + 0.4 + 0.007 (Einer, Zehntel, Hundertstel, Tausendstel).', 'Jede Stelle nach rechts ist zehnmal kleiner.'],
  gen(L) {
    const e = ri(0, 9), z = ri(0, 9), hh = ri(0, 9), t = ri(1, 9); const n = D(e * 1000 + z * 100 + hh * 10 + t, 3);
    if (L === 1 || Math.random() < .5) { const [nm, dg] = pick([['Zehntel', z], ['Hundertstel', hh], ['Tausendstel', t], ['Einer', e]]);
      return { q: `Welche Ziffer steht in ${S(n)} an der ${nm}stelle?`, a: dg, sol: `${S(n)}: Einer ${e}, Zehntel ${z}, Hundertstel ${hh}, Tausendstel ${t}`, hint: 'Nach dem Punkt: 1. Stelle Zehntel, 2. Stelle Hundertstel, 3. Stelle Tausendstel.', steps: [{ q: `Welche Ziffer steht an der ${nm}stelle von ${S(n)}?`, a: dg }] }; }
    const r = val(n); const parts = [e ? e : null, z ? '0.' + z : null, hh ? '0.0' + hh : null, '0.00' + t].filter(x => x !== null);
    return { q: `${shuffle(parts).join(' + ')} = ?`, a: r, sol: `${parts.join(' + ')} = ${S(n)}`, hint: 'Schreibe jede Zahl an ihre Stelle: Einer, Zehntel, Hundertstel, Tausendstel.', steps: [{ q: 'Wie viele Tausendstel?', a: t }, { q: `Die ganze Zahl = ?`, a: r }] };
  }
});
skill('mal10teil', {
  short: '·10 :10', unit: '6.3.1', name: 'Mal und durch 10, 100, 1000', lz: 'Du multiplizierst und dividierst Dezimalzahlen mit 10, 100 und 1000.', merk: ['· 10: Punkt eine Stelle nach rechts (3.7 → 37).', ': 10: Punkt eine Stelle nach links (37 → 3.7).', '· 100 / : 100: zwei Stellen, · 1000 / : 1000: drei Stellen.', 'Fehlende Stellen mit Nullen füllen: 0.3 · 1000 = 300.'],
  gen(L) {
    const k = L === 1 ? pick([10, 100]) : pick([10, 100, 1000]); const x = dec(0, L === 1 ? 9 : 50, ri(1, 3)); const m = Math.random() < .5; const st = String(k).length - 1;
    const r = m ? mul(x, int(k)) : D(x.n, x.d + st);
    return { q: `${S(x)} ${m ? '·' : ':'} ${k} = ?`, a: val(r), sol: `Punkt ${st} Stelle${st > 1 ? 'n' : ''} nach ${m ? 'rechts' : 'links'}: ${S(r)}`, hint: `${m ? '·' : ':'} ${k}: Der Punkt wandert ${st} Stelle${st > 1 ? 'n' : ''} nach ${m ? 'rechts' : 'links'}.`,
      steps: [{ q: `Um wie viele Stellen wandert der Punkt bei ${m ? '·' : ':'} ${k}?`, a: st }, { q: `${S(x)} ${m ? '·' : ':'} ${k} = ?`, a: val(r) }] };
  }
});
skill('zahlfolge', {
  short: 'Folge', unit: '6.3.1', name: 'Zählen in Schritten', lz: 'Du zählst mit Dezimalzahlen vorwärts und rückwärts und liest Zahlenstrahlen.', merk: ['Erst die Schrittgrösse bestimmen.', 'Beim Wechsel über die Zehntel aufpassen: 2.45 + 0.05 = 2.50.', 'Rückwärts: 1.10 − 0.05 = 1.05.'],
  gen(L) {
    const step = L === 1 ? pick([D(1, 1), D(2, 1), D(5, 1)]) : L === 2 ? pick([D(5, 2), D(2, 2), D(25, 2)]) : pick([D(5, 3), D(25, 3), D(15, 2)]);
    const back = Math.random() < .4; let x = dec(1, 9, step.d); const seq = [x]; for (let i = 0; i < 4; i++) seq.push(back ? sub(seq[i], step) : add(seq[i], step));
    if (seq.some(v => val(v) < 0)) return SK.zahlfolge.gen(L); const ans = seq[3];
    return { q: `${seq.slice(0, 3).map(v => str(v, step.d)).join(', ')}, ?`, a: val(ans), sol: `Schritt ${back ? '−' : '+'}${S(step)}: ${str(seq[2], step.d)} ${back ? '−' : '+'} ${S(step)} = ${str(ans, step.d)}`, hint: 'Wie gross ist der Schritt von einer Zahl zur nächsten?',
      steps: [{ q: `Schrittgrösse: ${str(seq[1], step.d)} − ${str(seq[0], step.d)} = ?`.replace(/(\S+) − (\S+) = \?/, back ? '$2 − $1 = ?' : '$1 − $2 = ?'), a: val(step) }, { q: `${str(seq[2], step.d)} ${back ? '−' : '+'} ${S(step)} = ?`, a: val(ans) }],
      sach: ['Die Wasserstands-Anzeige im Kommahafen springt in gleichen Schritten.'] };
  }
});
skill('dezZuBruch', {
  short: 'Dez→Br', unit: '6.3.2', name: 'Dezimalzahl als Bruch', lz: 'Du schreibst Dezimalzahlen als Brüche und kürzt sie.', merk: ['Stellen nach dem Punkt → Nenner: 1 Stelle → 10, 2 Stellen → 100, 3 Stellen → 1000.', 'Zahl ohne Punkt = Zähler: 0.75 = 75/100.', 'Dann kürzen: 75/100 = 3/4.', 'Die Null zählt mit: 0.04 = 4/100.'],
  gen(L) {
    const dd = L === 1 ? 1 : L === 2 ? 2 : pick([2, 3]); let n; do { n = ri(1, Math.pow(10, dd) - 1); } while (n % 10 === 0);
    const Dd = Math.pow(10, dd), x = D(n, dd), g = fr(n, Dd);
    if (L === 1) return { q: `${S(x)} = ?/10`, a: n, sol: `${S(x)} = ${n} Zehntel = ${F(n, 10)}`, hint: '1 Stelle nach dem Punkt heisst Zehntel.', steps: [{ q: `${S(x)} = ? Zehntel`, a: n }] };
    if (g.d === Dd) return SK.dezZuBruch.gen(L);
    return { kind: 'frac', lowest: true, q: `Schreibe ${S(x)} als vollständig gekürzten Bruch.`, fa: [g.n, g.d], sol: `${S(x)} = ${F(n, Dd)} = ${F(g.n, g.d)}`, hint: `${dd} Stellen nach dem Punkt → Nenner ${Dd}. Dann kürzen.`,
      steps: [{ q: `${S(x)} = ?/${Dd}`, a: n }, { q: `ggT(${n}, ${Dd}) = ?`, a: gcd(n, Dd) }, { q: `Gekürzt: Zähler ${n} : ${gcd(n, Dd)} = ?`, a: g.n }] };
  }
});
skill('bruchZuDez', {
  short: 'Br→Dez', unit: '6.3.2', name: 'Bruch als Dezimalzahl', lz: 'Du schreibst Brüche als Dezimalzahlen.', merk: ['Erweitern auf 10, 100 oder 1000: 3/4 = 75/100 = 0.75.', 'Geht nicht? Zähler : Nenner rechnen: 1/8 = 1 : 8 = 0.125.', 'Wichtige: 1/2 = 0.5, 1/4 = 0.25, 1/5 = 0.2, 1/8 = 0.125, 1/20 = 0.05.'],
  gen(L) {
    const ds = L === 1 ? [2, 5, 10] : L === 2 ? [4, 5, 20, 25, 50] : [8, 40, 125, 250]; const d = pick(ds); const n = ri(1, L === 3 ? d + 3 : d - 1); if (gcd(n, d) !== 1 && L < 3) return SK.bruchZuDez.gen(L);
    const T = d <= 10 ? 10 : d <= 100 ? 100 : 1000; const T2 = T % d ? T * 10 : T; const k = T2 / d;
    return { q: `${F(n, d)} = ?`, a: n / d, sol: `${F(n, d)} = ${F(n * k, T2)} = ${fmt(n / d)}`, hint: `Erweitere auf den Nenner ${T2}: Mit welcher Zahl wird ${d} zu ${T2}?`,
      steps: [{ q: `${d} · ? = ${T2}`, a: k }, { q: `${F(n, d)} = ?/${T2}`, a: n * k }, { q: `${F(n * k, T2)} als Dezimalzahl = ?`, a: n / d }] };
  }
});
const cmpSym = (a, b) => same(a, b) ? '=' : a < b ? '<' : '>';
skill('vergleich', {
  short: '< >', unit: '6.3.3', name: 'Zahlen vergleichen', lz: 'Du vergleichst Brüche und Dezimalzahlen mit <, > und =.', merk: ['Erst vergleichbar machen, dann vergleichen.', 'Dezimalzahlen: gleich viele Stellen machen: 0.5 = 0.50 > 0.45.', 'Mehr Ziffern heisst nicht grösser!', 'Brüche: gleiche Nenner herstellen oder in Dezimalzahlen umwandeln.'],
  gen(L) {
    let A, B, av, bv;
    if (L === 1) { const a = dec(0, 1, ri(1, 2)), b = dec(0, 1, ri(1, 3)); A = S(a); B = S(b); av = val(a); bv = val(b); }
    else if (L === 2) { const d = pick([2, 4, 5, 8, 10]); const n = ri(1, d - 1); const b = dec(0, 1, 2); A = F(n, d); B = S(b); av = n / d; bv = val(b); if (Math.random() < .25) { B = fmt(n / d); bv = av; } }
    else { const d1 = pick([3, 4, 5, 6, 8]), d2 = pick([3, 4, 5, 6, 8, 12]); const n1 = ri(1, d1 - 1), n2 = ri(1, d2 - 1); A = F(n1, d1); B = F(n2, d2); av = n1 / d1; bv = n2 / d2; if (A === B) return SK.vergleich.gen(L); }
    if (Math.abs(av - bv) > .5) return SK.vergleich.gen(L); const r = cmpSym(av, bv);
    const t = choice(`${A}  ?  ${B}`, r, ['<', '>', '='], { n: 3 }); t.opts = ['<', '=', '>']; t.ok = t.opts.indexOf(r);
    return Object.assign(t, { sol: `${A} = ${fmt(Math.round(av * 1000) / 1000)}${same(av * 1000, Math.round(av * 1000)) ? '' : '…'}, ${B} = ${fmt(Math.round(bv * 1000) / 1000)}${same(bv * 1000, Math.round(bv * 1000)) ? '' : '…'} → ${A} ${r} ${B}`, hint: 'Bringe beide Zahlen in die gleiche Form (z. B. beide als Dezimalzahl mit gleich vielen Stellen).',
      steps: [{ q: `${A} als Dezimalzahl (auf 3 Stellen gerundet) = ?`, a: Math.round(av * 1000) / 1000 }, { q: `${B} als Dezimalzahl (auf 3 Stellen gerundet) = ?`, a: Math.round(bv * 1000) / 1000 }] });
  }
});
skill('ordnen', {
  short: 'Ordnen', unit: '6.3.3', name: 'Zahlen ordnen', lz: 'Du ordnest Brüche und Dezimalzahlen der Grösse nach.', merk: ['1. In gleiche Form bringen. 2. Werte vergleichen. 3. Von klein nach gross ordnen.', 'Grösserer Nenner heisst kleinere Stücke: 1/8 < 1/4.', 'Ist der Zähler mehr oder weniger als die Hälfte des Nenners? 3/8 < 1/2 < 5/8.'],
  gen(L) {
    const pool = []; const used = new Set();
    while (pool.length < 4) { let t, v; if (Math.random() < (L === 1 ? .2 : .5)) { const d = pick([2, 3, 4, 5, 8, 10]); const n = ri(1, d - 1); t = F(n, d); v = n / d; } else { const x = dec(0, 1, ri(1, 2)); t = S(x); v = val(x); }
      const key = Math.round(v * 1000); if (used.has(key) || v === 0) continue; used.add(key); pool.push({ t, v }); }
    const big = Math.random() < .5; const s = pool.slice().sort((a, b) => a.v - b.v); const r = big ? s[3] : s[0];
    return choice(`Welche Zahl ist am ${big ? 'grössten' : 'kleinsten'}?`, r.t, pool.filter(p => p !== r).map(p => p.t), { sol: s.map(p => p.t).join(' < '), hint: 'Wandle alle Zahlen in Dezimalzahlen um und vergleiche sie Stelle für Stelle.',
      steps: [{ q: `${r.t} als Dezimalzahl (auf 3 Stellen gerundet) = ?`, a: Math.round(r.v * 1000) / 1000 }], sach: ['Im Kommahafen werden die Kisten nach Gewicht geordnet (in Tonnen).'] });
  }
});

/* ===================== 6.4 Proportionalität (Händlerstrasse) ===================== */
const M_PROP = ['Doppelt so viel → doppelt so viel. Halb so viel → halb so viel.', 'Rechne zuerst auf 1 (1 kg, 1 Stunde …), dann auf die gesuchte Zahl.', 'Links und rechts immer dasselbe rechnen.', 'Nicht alles ist proportional! (z. B. Taxi mit Grundpreis)'];
const WAREN = [['kg Äpfel', 'Franken', [2.5, 3.2, 4.8, 1.6]], ['m Stoff', 'Franken', [6.5, 12, 8.4, 9.5]], ['Hefte', 'Franken', [1.8, 2.4, 3.5]], ['l Milch', 'Franken', [1.6, 1.95, 2.2]], ['kg Käse', 'Franken', [18, 24, 32.5]]];
skill('dreisatz', {
  short: 'Prop.', unit: '6.4.1', name: 'Proportionale Aufgaben', lz: 'Du löst proportionale Aufgaben mit einer Tabelle (zuerst auf 1 rechnen).', merk: M_PROP,
  gen(L) {
    const [w, u, ps] = pick(WAREN); const p = pick(ps); const a = ri(2, L === 1 ? 5 : 9); let b = ri(2, L === 1 ? 10 : 15); if (a === b) b++;
    const pa = Math.round(p * a * 100) / 100, pb = Math.round(p * b * 100) / 100;
    return { q: `${a} ${w} kosten ${chf(pa)} ${u}. Wie viel kosten ${b} ${w} (in ${u})?`, a: pb, sol: `${a} → ${chf(pa)}, 1 → ${chf(p)}, ${b} → ${chf(pb)} ${u}`, hint: `Rechne zuerst den Preis für 1: ${chf(pa)} : ${a}.`,
      steps: [{ q: `Preis für 1: ${chf(pa)} : ${a} = ?`, a: p }, { q: `Preis für ${b}: ${chf(p)} · ${b} = ?`, a: pb }], sach: ['An der Händlerstrasse rechnet die Marktfrau die Preise aus.'] };
  }
});
skill('kmh', {
  short: 'km/h', unit: '6.4.1', name: 'Geschwindigkeit', lz: 'Du verstehst km/h als Wertepaar und berechnest Geschwindigkeiten.', merk: ['24 km/h heisst: In 1 Stunde fährst du 24 km.', '1 h = 60 min. In 30 min die Hälfte, in 15 min ein Viertel.', 'Auf 1 Stunde hochrechnen: 12 km in 30 min → 24 km in 60 min.'],
  gen(L) {
    const v = L === 1 ? pick([12, 15, 18, 20, 24, 30]) : pick([16, 18, 24, 36, 45, 54, 60, 72, 80]);
    const m = L === 1 ? pick([30, 15]) : pick([10, 12, 15, 20, 30]); const dist = v * m / 60; if (!Number.isInteger(dist * 10)) return SK.kmh.gen(L);
    if (L === 3 && Math.random() < .5) { const t = pick([20, 30, 40, 45, 90]); const d2 = v * t / 60; if (!Number.isInteger(d2 * 10)) return SK.kmh.gen(L); return { q: `Ein Wagen fährt mit ${v} km/h. Wie viele km schafft er in ${t} min?`, a: d2, sol: `${v} km in 60 min → ${fmt(v / 60)} km in 1 min → ${fmt(d2)} km in ${t} min`, hint: `Wie viel ist ${t} min von einer Stunde?`, steps: [{ q: `${v} : 60 · ${t} = ?`, a: d2 }] }; }
    return { q: `Ein Velo fährt in ${m} min ${fmt(dist)} km. Wie schnell ist es in km/h?`, a: v, sol: `${m} min → ${fmt(dist)} km, 60 min → ${fmt(dist)} · ${60 / m} = ${v} km/h`, hint: `Wie oft passen ${m} min in 60 min? So oft weiter fährt das Velo in einer Stunde.`,
      steps: [{ q: `60 : ${m} = ?`, a: 60 / m }, { q: `${fmt(dist)} · ${60 / m} = ?`, a: v }] };
  }
});
skill('zusammengesetzt', {
  short: 'l/min', unit: '6.4.1', ext: true, name: 'Zusammengesetzte Grössen', lz: 'Du löst Proportionalitäten mit Grössen wie l/min, m/s oder Fr./Tag.', merk: ['10 l/min heisst: In 1 Minute fliessen 10 Liter.', 'm/s → in 1 Sekunde so viele Meter.', 'Auf 1 rechnen, dann hochrechnen.'],
  gen(L) {
    const k = pick([['l/min', 'l', 'Minute', r => t => `Ein Brunnen liefert ${r} l/min. Wie viele Liter fliessen in ${t} Minuten?`, [8, 12, 15, 20]], ['m/s', 'm', 'Sekunde', r => t => `Ein Pferd galoppiert mit ${r} m/s. Wie viele Meter schafft es in ${t} Sekunden?`, [6, 8, 10, 12]], ['Fr./Tag', 'Fr.', 'Tag', r => t => `Ein Marktstand kostet ${r} Fr./Tag Miete. Wie viele Franken kostet er für ${t} Tage?`, [35, 48, 60]], ['t/h', 't', 'Stunde', r => t => `Ein Kran hebt ${r} t/h. Wie viele Tonnen hebt er in ${t} Stunden?`, [12, 25, 40]]]);
    const r = pick(k[4]), t = ri(3, 15);
    return { q: k[3](r)(t), a: r * t, sol: `${r} · ${t} = ${r * t} ${k[1]}`, hint: `${r} ${k[0]} heisst: ${r} ${k[1]} pro 1 ${k[2]}.`, steps: [{ q: `${r} · ${t} = ?`, a: r * t }] };
  }
});
skill('umgekehrt', {
  short: 'Umgek.', unit: '6.4.2', name: 'Umgekehrt proportional', lz: 'Du löst umgekehrt proportionale Aufgaben (doppelt so viel → halb so viel).', merk: ['Doppelt so viel → halb so viel.', 'Gesamt-Trick: Multipliziere die zwei Werte. Das Ergebnis (Gesamtmenge) bleibt gleich.', '2 Personen · 30 Karten = 60 = 4 · 15 = 12 · 5.', 'Teile die Gesamtmenge durch den neuen Wert. Probe machen!'],
  gen(L) {
    const tot = pick(L === 1 ? [24, 36, 48, 60] : [72, 96, 120, 144, 180]); const ds = [...Array(tot).keys()].map(i => i + 1).filter(i => tot % i === 0 && i > 1 && i < tot && i <= 20);
    const [a, b] = shuffle(ds).slice(0, 2); if (!b) return SK.umgekehrt.gen(L);
    const T = pick([[`${a} Helferinnen brauchen ${tot / a} Stunden, um alle Marktstände aufzubauen. Wie viele Stunden brauchen ${b} Helferinnen?`, 'h'], [`Die Vorräte reichen für ${a} Pferde ${tot / a} Tage. Wie viele Tage reichen sie für ${b} Pferde?`, 'Tage'], [`${tot} Karten werden an ${a} Kinder verteilt, jedes bekommt ${tot / a}. Wie viele bekommt jedes bei ${b} Kindern?`, 'Karten']]);
    return { q: T[0], a: tot / b, sol: `Gesamt: ${a} · ${tot / a} = ${tot}, ${tot} : ${b} = ${tot / b}`, hint: `Mehr ... → weniger. Rechne zuerst die Gesamtmenge: ${a} · ${tot / a}.`,
      steps: [{ q: `Gesamtmenge: ${a} · ${tot / a} = ?`, a: tot }, { q: `${tot} : ${b} = ?`, a: tot / b }] };
  }
});
skill('artErkennen', {
  short: 'Art', unit: '6.4.3', name: 'Proportional oder nicht?', lz: 'Du erkennst, ob Wertepaare proportional, umgekehrt proportional oder nicht proportional sind.', merk: ['1. Teile rechts : links. Immer gleich → proportional.', '2. Sonst: links · rechts. Immer gleich → umgekehrt proportional.', '3. Beides nicht → weder noch.', 'Prüfe alle Paare, nicht nur eines!'],
  gen(L) {
    const type = pick(['p', 'u', 'w']); const xs = shuffle([1, 2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 3).sort((a, b) => a - b); let ys;
    if (type === 'p') { const k = pick([2, 3, 4, 5, 1.5, 2.5]); ys = xs.map(x => x * k); }
    else if (type === 'u') { const T = lcm(lcm(xs[0], xs[1]), xs[2]) * pick([1, 2]); ys = xs.map(x => T / x); }
    else { const g = ri(2, 6), k = ri(1, 4); ys = xs.map(x => g + k * x); }
    const names = { p: 'proportional', u: 'umgekehrt proportional', w: 'weder noch' };
    const head = ['links', 'rechts'], rows = xs.map((x, i) => [x, fmt(ys[i])]);
    return choice('Wie hängen die Werte zusammen?', names[type], Object.values(names), { n: 3, pic: tablePic(head, rows), sol: `rechts : links = ${xs.map((x, i) => r2(ys[i] / x)).join(', ')} · links · rechts = ${xs.map((x, i) => fmt(ys[i] * x)).join(', ')} → ${names[type]}`, hint: 'Rechne bei jedem Paar rechts : links und links · rechts. Was bleibt immer gleich?',
      steps: [{ q: `${xs[0]} · ${fmt(ys[0])} = ?`, a: xs[0] * ys[0] }, { q: `${xs[1]} · ${fmt(ys[1])} = ?`, a: xs[1] * ys[1] }, { q: `Ist links · rechts immer gleich? (1 = ja, 0 = nein)`, a: type === 'u' ? 1 : 0 }, { q: `Ist rechts : links immer gleich? (1 = ja, 0 = nein)`, a: type === 'p' ? 1 : 0 }] });
  }
});
skill('tabelle', {
  short: 'Tabelle', unit: '6.4.3', name: 'Wertetabellen ergänzen', lz: 'Du ergänzt proportionale und umgekehrt proportionale Wertetabellen.', merk: ['Zuerst entscheiden: proportional oder umgekehrt?', 'Proportional: rechts : links ist immer gleich.', 'Umgekehrt: links · rechts ist immer gleich.'],
  gen(L) {
    const u = L > 1 && Math.random() < .5; const xs = shuffle([2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 3).sort((a, b) => a - b); let ys;
    if (u) { const T = lcm(lcm(xs[0], xs[1]), xs[2]); ys = xs.map(x => T / x); } else { const k = pick([3, 4, 6, 1.5, 2.5, 7]); ys = xs.map(x => x * k); }
    const miss = ri(1, 2); const rows = xs.map((x, i) => [x, i === miss ? '?' : fmt(ys[i])]);
    return { q: `Die Tabelle ist ${u ? 'umgekehrt proportional' : 'proportional'}. Welche Zahl gehört ins Feld «?»`, pic: tablePic(['Menge', 'Wert'], rows), a: ys[miss],
      sol: u ? `${xs[0]} · ${fmt(ys[0])} = ${xs[0] * ys[0]}, ${xs[0] * ys[0]} : ${xs[miss]} = ${fmt(ys[miss])}` : `${fmt(ys[0])} : ${xs[0]} = ${fmt(ys[0] / xs[0])}, · ${xs[miss]} = ${fmt(ys[miss])}`, hint: u ? 'Gesamtmenge: links · rechts ausrechnen, dann durch den neuen linken Wert teilen.' : 'Rechne zuerst den Wert für 1.',
      steps: u ? [{ q: `${xs[0]} · ${fmt(ys[0])} = ?`, a: xs[0] * ys[0] }, { q: `${xs[0] * ys[0]} : ${xs[miss]} = ?`, a: ys[miss] }] : [{ q: `Für 1: ${fmt(ys[0])} : ${xs[0]} = ?`, a: ys[0] / xs[0] }, { q: `${fmt(ys[0] / xs[0])} · ${xs[miss]} = ?`, a: ys[miss] }] };
  }
});

/* ===================== 6.6 Formen und Grundkonstruktionen (Formenfels) ===================== */
skill('winkelsumme', {
  short: '180°', unit: '6.6.1', name: 'Winkelsumme', lz: 'Du weisst: Im Dreieck sind alle Winkel zusammen 180°, im Viereck 360°.', merk: ['Dreieck: 180°. Viereck: 360° (= 2 Dreiecke).', 'Fehlender Winkel: 180° − die bekannten Winkel.', 'Beispiel: 50° + 60° + ? = 180° → 70°.'],
  gen(L) {
    if (L === 1 || Math.random() < .5) { const a = ri(3, 12) * 5, b = ri(3, 12) * 5; if (a + b >= 170) return SK.winkelsumme.gen(L); const c = 180 - a - b;
      return { q: `Dreieck: α = ${a}°, β = ${b}°. γ = ?°`, a: c, sol: `180° − ${a}° − ${b}° = ${c}°`, hint: 'Alle drei Winkel im Dreieck ergeben zusammen 180°.', steps: [{ q: `${a} + ${b} = ?`, a: a + b }, { q: `180 − ${a + b} = ?`, a: c }], sach: ['Am Formenfels ist ein Dreieck in den Stein gemeisselt.'] }; }
    const a = ri(10, 25) * 5, b = ri(10, 25) * 5, c = ri(10, 25) * 5; const d = 360 - a - b - c; if (d < 30 || d > 200) return SK.winkelsumme.gen(L);
    return { q: `Viereck: ${a}°, ${b}°, ${c}° und ? °`, a: d, sol: `360° − ${a}° − ${b}° − ${c}° = ${d}°`, hint: 'Alle vier Winkel im Viereck ergeben zusammen 360°.', steps: [{ q: `${a} + ${b} + ${c} = ?`, a: a + b + c }, { q: `360 − ${a + b + c} = ?`, a: d }] };
  }
});
const FORMEN = [
  ['Quadrat', '4 gleich lange Seiten und 4 rechte Winkel.', 'Diagonalen gleich lang, stehen senkrecht aufeinander und halbieren sich.'],
  ['Rechteck', '4 rechte Winkel, nur die Gegenseiten sind gleich lang.', 'Diagonalen gleich lang und halbieren sich, stehen aber nicht senkrecht.'],
  ['Rhombus', '4 gleich lange Seiten, aber keine rechten Winkel.', 'Diagonalen stehen senkrecht aufeinander und halbieren sich, sind aber verschieden lang.'],
  ['Parallelogramm', 'Gegenseiten parallel und gleich lang, Nachbarseiten verschieden lang, keine rechten Winkel.', 'Diagonalen halbieren sich, sind aber verschieden lang und nicht senkrecht.'],
  ['gleichseitiges Dreieck', '3 gleich lange Seiten und 3 Winkel von 60°.', null],
  ['gleichschenkliges Dreieck', 'genau 2 gleich lange Seiten (Schenkel) und 2 gleich grosse Winkel.', null],
  ['rechtwinkliges Dreieck', 'ein Winkel von genau 90°.', null]];
skill('formen', {
  short: 'Formen', unit: '6.6.1', name: 'Eigenschaften von Formen', lz: 'Du kennst die Eigenschaften von Dreiecken und Vierecken und ihren Diagonalen.', merk: FORMEN.slice(0, 4).map(f => f[0] + ': ' + f[1]).concat(['Diagonalen verbinden gegenüberliegende Ecken.']),
  gen(L) {
    const diag = L > 1 && Math.random() < .5; const pool = diag ? FORMEN.slice(0, 4) : (L === 1 ? FORMEN.slice(0, 4).concat(FORMEN.slice(4, 5)) : FORMEN); const f = pick(pool);
    const q = diag ? `Welche Form hat diese Diagonalen? ${f[2]}` : `Welche Form hat: ${f[1]}`;
    return choice(q, f[0], shuffle(pool.filter(x => x !== f).map(x => x[0])), { sol: `${f[0]}: ${f[1]}${f[2] ? ' ' + f[2] : ''}`, hint: diag ? 'Denk an die zwei Fragen: Sind die Diagonalen gleich lang? Stehen sie senkrecht?' : 'Lies genau: Wie viele gleiche Seiten? Gibt es rechte Winkel?',
      steps: [{ q: `Wie viele Ecken hat ein ${f[0]}?`, a: f[0].includes('Dreieck') ? 3 : 4 }], sach: ['Der Steinmetz vom Formenfels hat eine Form beschrieben.'] });
  }
});
skill('winkelart', {
  short: 'Winkel', unit: '6.6.1', name: 'Winkel bis 360°', lz: 'Du benennst Winkel und rechnest mit überstumpfen Winkeln (bis 360°).', merk: ['spitz < 90°, recht = 90°, stumpf zwischen 90° und 180°, gestreckt = 180°, überstumpf > 180°.', 'Überstumpfer Winkel: 360° − kleiner Winkel (360° − 120° = 240°).', 'Geodreieck: Nullpunkt auf den Scheitel!'],
  gen(L) {
    if (L === 1 || Math.random() < .5) { const d = pick([ri(2, 17) * 5, 90, ri(19, 35) * 5, 180, ri(37, 70) * 5]); const art = d < 90 ? 'spitz' : d === 90 ? 'recht' : d < 180 ? 'stumpf' : d === 180 ? 'gestreckt' : 'überstumpf';
      return choice(`Ein Winkel misst ${d}°. Wie heisst er?`, art, ['spitz', 'recht', 'stumpf', 'gestreckt', 'überstumpf'].filter(x => x !== art).slice(0, 3), { pic: anglePic(d), sol: `${d}° ist ${art}.`, hint: 'Vergleiche mit 90° (rechter Winkel) und 180° (gestreckt).', steps: [{ q: `Ist ${d} grösser als 90? (1 = ja, 0 = nein)`, a: d > 90 ? 1 : 0 }] }); }
    const k = ri(3, 33) * 5;
    return { q: `Der kleine Winkel misst ${k}°. Wie gross ist der überstumpfe Winkel daneben?`, pic: anglePic(360 - k), a: 360 - k, sol: `360° − ${k}° = ${360 - k}°`, hint: 'Beide Winkel zusammen ergeben einen ganzen Kreis: 360°.', steps: [{ q: `360 − ${k} = ?`, a: 360 - k }] };
  }
});
skill('mittelsenkrechte', {
  short: 'Mittels.', unit: '6.6.2', name: 'Mittelsenkrechte', lz: 'Du weisst, wie man mit Zirkel und Geodreieck eine Mittelsenkrechte konstruiert.', merk: ['Die Mittelsenkrechte halbiert die Strecke AB und steht senkrecht (90°) darauf.', 'Jeder Punkt auf der Mittelsenkrechten ist gleich weit von A und B entfernt.', 'Zirkelöffnung grösser als die halbe Strecke, sonst schneiden sich die Bögen nicht!'],
  gen(L) {
    const ab = ri(4, 14) + (L === 3 ? pick([0, .4, .6]) : 0); const t = pick(L === 1 ? [0, 1] : [0, 1, 2, 3]);
    if (t === 0) return { q: `AB = ${fmt(ab)} cm. Wie weit ist der Mittelpunkt M von A entfernt (in cm)?`, a: ab / 2, sol: `${fmt(ab)} : 2 = ${fmt(ab / 2)} cm`, hint: 'Die Mittelsenkrechte halbiert die Strecke.', steps: [{ q: `${fmt(ab)} : 2 = ?`, a: ab / 2 }] };
    if (t === 1) { const p = ri(3, 12); return { q: `Punkt P liegt auf der Mittelsenkrechten von AB und ist ${p} cm von A entfernt. Wie weit ist P von B entfernt (in cm)?`, a: p, sol: `Gleich weit: ${p} cm`, hint: 'Jeder Punkt auf der Mittelsenkrechten ist gleich weit von A und B entfernt.', steps: [{ q: 'Abstand von B = ?', a: p }] }; }
    if (t === 2) return { q: 'Welchen Winkel bildet die Mittelsenkrechte mit der Strecke AB (in °)?', a: 90, sol: 'Senkrecht = 90°', hint: '«Senkrecht» heisst: rechter Winkel.', steps: [{ q: 'Ein rechter Winkel hat wie viele Grad?', a: 90 }] };
    return choice(`AB = ${fmt(ab)} cm. Welche Zirkelöffnung funktioniert für die Mittelsenkrechte?`, `${fmt(Math.ceil(ab / 2 + 1))} cm`, [`${fmt(Math.floor(ab / 2 - 1))} cm`, `${fmt(Math.max(1, Math.floor(ab / 4)))} cm`, '1 cm'], { sol: `Der Radius muss grösser sein als die halbe Strecke (${fmt(ab / 2)} cm).`, hint: 'Die Bögen müssen sich schneiden. Dazu muss der Radius grösser sein als die Hälfte von AB.', steps: [{ q: `Halbe Strecke: ${fmt(ab)} : 2 = ?`, a: ab / 2 }] });
  }
});
skill('zwoelfeck', {
  short: '12-Eck', unit: '6.6.2', name: 'Formen im Zwölfeck', lz: 'Du zeichnest Dreiecke und Vierecke in ein regelmässiges Zwölfeck.', merk: ['Ein regelmässiges Zwölfeck hat 12 gleich weit entfernte Ecken auf einem Kreis.', 'Jede 4. Ecke verbinden → 3 Ecken → gleichseitiges Dreieck.', 'Jede 3. Ecke → 4 Ecken → Quadrat. Jede 2. Ecke → Sechseck.'],
  gen(L) {
    const k = pick(L === 1 ? [3, 4] : [2, 3, 4]); const n = 12 / k; const name = { 4: 'Quadrat', 3: 'gleichseitiges Dreieck', 6: 'regelmässiges Sechseck' }[n];
    if (Math.random() < .5) return { q: `Du verbindest im Zwölfeck jede ${k}. Ecke. Wie viele Ecken hat die neue Form?`, a: n, sol: `12 : ${k} = ${n} Ecken → ${name}`, hint: 'Wie oft passt der Schritt in 12 Ecken?', steps: [{ q: `12 : ${k} = ?`, a: n }] };
    return choice(`Du verbindest im Zwölfeck jede ${k}. Ecke. Welche Form entsteht?`, name, ['Quadrat', 'gleichseitiges Dreieck', 'regelmässiges Sechseck', 'Rechteck', 'Rhombus'].filter(x => x !== name), { sol: `12 : ${k} = ${n} Ecken → ${name}`, hint: 'Rechne zuerst 12 : Schritt = Anzahl Ecken.', steps: [{ q: `12 : ${k} = ?`, a: n }] });
  }
});

/* ===================== 6.7 Flächen und Volumen (Baumeisterdorf) ===================== */
skill('rechteckAU', {
  short: 'A / U', unit: '6.7.1', name: 'Fläche und Umfang', lz: 'Du berechnest Fläche und Umfang von Rechtecken.', merk: ['Fläche: A = Länge · Breite (z. B. cm²).', 'Umfang: U = 2 · (Länge + Breite) (z. B. cm).', 'Fläche misst den Inhalt, Umfang misst den Rand.'],
  gen(L) {
    const l = L === 1 ? ri(3, 9) : L === 2 ? ri(6, 25) : D(ri(25, 95), 1), b = L === 1 ? ri(2, 8) : L === 2 ? ri(3, 15) : int(ri(3, 12)); const lv = typeof l === 'number' ? l : val(l), bv = typeof b === 'number' ? b : val(b);
    const t = pick(L === 3 ? ['A', 'U', 'l'] : ['A', 'U']); const u = pick(['cm', 'm']);
    if (t === 'l') { const A = Math.round(lv * bv * 100) / 100; return { q: `Ein Rechteck hat die Fläche ${fmt(A)} ${u}² und die Breite ${fmt(bv)} ${u}. Wie lang ist es (in ${u})?`, a: lv, sol: `${fmt(A)} : ${fmt(bv)} = ${fmt(lv)} ${u}`, hint: 'Fläche = Länge · Breite, also Länge = Fläche : Breite.', steps: [{ q: `${fmt(A)} : ${fmt(bv)} = ?`, a: lv }] }; }
    const r = t === 'A' ? lv * bv : 2 * (lv + bv);
    return { q: `Rechteck: ${fmt(lv)} ${u} lang, ${fmt(bv)} ${u} breit. ${t === 'A' ? 'Fläche (in ' + u + '²)' : 'Umfang (in ' + u + ')'} = ?`, a: Math.round(r * 100) / 100, sol: t === 'A' ? `A = ${fmt(lv)} · ${fmt(bv)} = ${fmt(r)} ${u}²` : `U = 2 · (${fmt(lv)} + ${fmt(bv)}) = ${fmt(r)} ${u}`, hint: t === 'A' ? 'Fläche = Länge · Breite.' : 'Umfang = 2 · (Länge + Breite).',
      steps: t === 'A' ? [{ q: `${fmt(lv)} · ${fmt(bv)} = ?`, a: Math.round(r * 100) / 100 }] : [{ q: `${fmt(lv)} + ${fmt(bv)} = ?`, a: lv + bv }, { q: `2 · ${fmt(lv + bv)} = ?`, a: Math.round(r * 100) / 100 }], sach: ['Im Baumeisterdorf wird ein neuer Gartenplatz geplant.'] };
  }
});
const FL = ['m²', 'dm²', 'cm²', 'mm²'];
skill('flaecheUmw', {
  short: 'm²→cm²', unit: '6.7.1', name: 'Flächenmasse umwandeln', lz: 'Du wandelst Flächenmasse um (mm², cm², dm², m²) mit 100er-Schritten.', merk: ['m² → dm² → cm² → mm²: jeder Schritt · 100 (denn 10 · 10 = 100).', 'Zurück: jeder Schritt : 100.', 'Stolperfalle: 1 m² = 10 000 cm², nicht 100!', 'Einheit kleiner → Zahl grösser.'],
  gen(L) {
    const i = ri(0, 2), j = L === 1 ? i + 1 : Math.min(3, i + ri(1, 2)); const down = Math.random() < .6; const [from, to] = down ? [FL[i], FL[j]] : [FL[j], FL[i]]; const k = Math.pow(100, j - i);
    const x = down ? (L === 1 ? int(ri(2, 9)) : dec(1, 20, ri(0, 1))) : int(ri(1, 9) * k * (L === 1 ? 1 : pick([1, .5, .25, 3]))); const xv = val(x);
    const r = down ? xv * k : xv / k;
    return { q: `${fmt(xv)} ${from} = ? ${to}`, a: r, sol: `${j - i} Schritt${j - i > 1 ? 'e' : ''} ${down ? '· 100' : ': 100'} → ${fmt(r)} ${to}`, hint: `Von ${from} zu ${to} sind es ${j - i} Schritt${j - i > 1 ? 'e' : ''}. Jeder Schritt ${down ? '· 100' : ': 100'}.`,
      steps: [{ q: `Wie viele Schritte von ${from} zu ${to}?`, a: j - i }, { q: `${fmt(xv)} ${down ? '·' : ':'} ${k} = ?`, a: r }] };
  }
});
skill('massstabFl', {
  short: 'Plan', unit: '6.7.1', ext: true, name: 'Flächen im Massstab', lz: 'Du bestimmst Fläche und Umfang von Formen, die im Massstab verkleinert sind.', merk: ['Zuerst die wirklichen Längen ausrechnen, dann die Fläche.', 'Massstab 1 : 100 → 1 cm auf dem Plan = 1 m in Wirklichkeit.', 'Nicht die Planfläche mit dem Massstab multiplizieren!'],
  gen(L) {
    const M = pick([100, 200, 500]); const a = ri(2, 9), b = ri(2, 8); const ra = a * M / 100, rb = b * M / 100; const A = Math.random() < .6;
    return { q: `Plan im Massstab 1 : ${M}: Ein Zimmer ist ${a} cm × ${b} cm gross. Wie gross ist ${A ? 'die wirkliche Fläche (in m²)' : 'der wirkliche Umfang (in m)'}?`, a: A ? ra * rb : 2 * (ra + rb), sol: `${a} cm → ${fmt(ra)} m, ${b} cm → ${fmt(rb)} m → ${A ? `A = ${fmt(ra * rb)} m²` : `U = ${fmt(2 * (ra + rb))} m`}`, hint: `1 cm auf dem Plan = ${M / 100} m in Wirklichkeit. Zuerst die Längen umrechnen.`,
      steps: [{ q: `${a} cm auf dem Plan = ? m`, a: ra }, { q: `${b} cm auf dem Plan = ? m`, a: rb }, { q: A ? `${fmt(ra)} · ${fmt(rb)} = ?` : `2 · (${fmt(ra)} + ${fmt(rb)}) = ?`, a: A ? ra * rb : 2 * (ra + rb) }] };
  }
});
skill('quaderV', {
  short: 'V', unit: '6.7.2', name: 'Volumen von Quader und Würfel', lz: 'Du berechnest das Volumen von Quadern und Würfeln.', merk: ['Volumen = Länge · Breite · Höhe (z. B. cm³).', 'Würfel: alle Kanten gleich lang: V = 3 · 3 · 3 = 27 cm³.', 'Grundfläche · Anzahl Schichten: 4 · 3 = 12 Würfel pro Schicht, 12 · 2 = 24.'],
  gen(L) {
    const cube = Math.random() < .3; const l = ri(2, L === 1 ? 6 : 12), b = cube ? l : ri(2, L === 1 ? 5 : 10), hh = cube ? l : ri(2, L === 1 ? 5 : 9); const u = pick(['cm', 'dm', 'm']);
    const V = l * b * hh;
    return { q: cube ? `Würfel mit Kantenlänge ${l} ${u}. Volumen (in ${u}³) = ?` : `Quader: ${l} ${u} lang, ${b} ${u} breit, ${hh} ${u} hoch. Volumen (in ${u}³) = ?`, a: V, sol: `V = ${l} · ${b} · ${hh} = ${V} ${u}³`, hint: 'Rechne zuerst die Grundfläche (Länge · Breite), dann mal die Höhe.',
      steps: [{ q: `Grundfläche: ${l} · ${b} = ?`, a: l * b }, { q: `${l * b} · ${hh} = ?`, a: V }], sach: ['Im Baumeisterdorf wird eine Kiste für Bausteine gezimmert.'] };
  }
});
skill('volZusammen', {
  short: 'V zus.', unit: '6.7.2', name: 'Zusammengesetzte Körper', lz: 'Du berechnest das Volumen von zusammengesetzten Quadern.', merk: ['In Quader zerlegen (ohne Überlappung), Teilvolumen addieren.', 'Oder: grossen Quader rechnen und das Loch abziehen.', 'Beide Wege müssen dasselbe ergeben.'],
  gen(L) {
    const a = [ri(3, 8), ri(2, 6), ri(2, 5)], b = [ri(2, 6), ri(2, 5), ri(1, 4)]; const va = a[0] * a[1] * a[2], vb = b[0] * b[1] * b[2];
    if (Math.random() < .5 || L === 1) return { q: `Ein Bau besteht aus zwei Quadern: ${a.join(' cm × ')} cm und ${b.join(' cm × ')} cm. Gesamtvolumen (in cm³)?`, a: va + vb, sol: `${va} cm³ + ${vb} cm³ = ${va + vb} cm³`, hint: 'Rechne jedes Volumen einzeln und addiere.', steps: [{ q: `${a.join(' · ')} = ?`, a: va }, { q: `${b.join(' · ')} = ?`, a: vb }, { q: `${va} + ${vb} = ?`, a: va + vb }] };
    const big = [a[0] + 2, a[1] + 1, a[2]], vB = big[0] * big[1] * big[2], hole = [ri(1, a[0]), ri(1, a[1]), a[2]], vh = hole[0] * hole[1] * hole[2];
    return { q: `Ein Block ${big.join(' cm × ')} cm hat ein durchgehendes Loch ${hole.join(' cm × ')} cm. Volumen (in cm³)?`, a: vB - vh, sol: `${vB} cm³ − ${vh} cm³ = ${vB - vh} cm³`, hint: 'Grossen Quader rechnen, dann das Loch abziehen.', steps: [{ q: `${big.join(' · ')} = ?`, a: vB }, { q: `${hole.join(' · ')} = ?`, a: vh }, { q: `${vB} − ${vh} = ?`, a: vB - vh }] };
  }
});
const VL = ['m³', 'dm³', 'cm³', 'mm³'];
skill('volUmw', {
  short: 'm³→l', unit: '6.7.2', ext: true, name: 'Volumenmasse und Liter', lz: 'Du wandelst Volumenmasse um (1000er-Schritte) und rechnest mit Litern.', merk: ['m³ → dm³ → cm³ → mm³: jeder Schritt · 1000 (10 · 10 · 10).', '1 dm³ = 1 l, 1 cm³ = 1 ml, 1 m³ = 1000 l.', 'Stolperfalle: 1 dm³ = 1000 cm³, nicht 100!'],
  gen(L) {
    if (Math.random() < .4) { const [q, a, sol] = pick([[`${ri(2, 9)} m³ = ? l`, null, 'm3l'], [`${ri(2, 9)} dm³ = ? l`, null, 'dm3l'], [`${ri(2, 9) * 500} ml = ? cm³`, null, 'ml']]); const n = parseFloat(q); const r = sol === 'm3l' ? n * 1000 : n;
      return { q, a: r, sol: sol === 'm3l' ? `1 m³ = 1000 l → ${r} l` : sol === 'dm3l' ? `1 dm³ = 1 l → ${r} l` : `1 ml = 1 cm³ → ${r} cm³`, hint: '1 dm³ = 1 l, 1 cm³ = 1 ml, 1 m³ = 1000 l.', steps: [{ q, a: r }] }; }
    const i = ri(0, 2), j = i + 1; const down = Math.random() < .6; const x = down ? ri(2, 9) : ri(1, 9) * 1000 * pick([1, 2, .5]); const r = down ? x * 1000 : x / 1000;
    return { q: `${fmt(x)} ${down ? VL[i] : VL[j]} = ? ${down ? VL[j] : VL[i]}`, a: r, sol: `1 Schritt ${down ? '· 1000' : ': 1000'} → ${fmt(r)}`, hint: `Volumen: jeder Schritt ${down ? '· 1000' : ': 1000'}.`, steps: [{ q: `${fmt(x)} ${down ? '·' : ':'} 1000 = ?`, a: r }] };
  }
});
skill('textaufgabe', {
  short: 'Text', unit: '6.7.3', name: 'Textaufgaben lösen', lz: 'Du findest zu Textaufgaben einen Lösungsweg und eine Skizze.', merk: ['1. Lesen und markieren: Was ist gegeben? Was ist gesucht?', '2. Skizze machen. 3. Rechnen. 4. Antwort mit Einheit und Probe.', 'Einheiten nicht mischen: 2 m + 50 cm = 250 cm.', 'Überschlag: Kann das Ergebnis stimmen?'],
  gen(L) {
    const T = [
      () => { const l = ri(8, 20), b = ri(5, 12), p = pick([12, 15, 18, 25]); const U = 2 * (l + b); return { q: `Ein Garten ist ${l} m lang und ${b} m breit. Ein Zaun kostet ${p} Fr. pro m. Was kostet der Zaun rundherum (in Fr.)?`, a: U * p, steps: [{ q: `Umfang: 2 · (${l} + ${b}) = ?`, a: U }, { q: `${U} · ${p} = ?`, a: U * p }], sol: `U = ${U} m, ${U} · ${p} = ${U * p} Fr.` }; },
      () => { const n = ri(3, 6), w = pick([1.2, 1.5, 2.4, 3.5, 0.8]); const tot = Math.round(n * w * 10) / 10; return { q: `${n} gleich lange Bretter liegen hintereinander und sind zusammen ${fmt(tot)} m lang. Wie lang ist ein Brett (in cm)?`, a: w * 100, steps: [{ q: `${fmt(tot)} : ${n} = ? m`, a: w }, { q: `${fmt(w)} m = ? cm`, a: w * 100 }], sol: `${fmt(tot)} m : ${n} = ${fmt(w)} m = ${fmt(w * 100)} cm` }; },
      () => { const l = ri(4, 9), b = ri(3, 6), p = pick([24, 32, 45]); const A = l * b; return { q: `Ein Boden ist ${l} m × ${b} m gross. 1 m² Parkett kostet ${p} Fr. Was kostet das Parkett (in Fr.)?`, a: A * p, steps: [{ q: `Fläche: ${l} · ${b} = ?`, a: A }, { q: `${A} · ${p} = ?`, a: A * p }], sol: `A = ${A} m², ${A} · ${p} = ${A * p} Fr.` }; },
      () => { const m = ri(2, 4), c = pick([20, 30, 40, 50, 60, 75]); return { q: `Ein Seil ist ${m} m lang. Davon schneidest du ${c} cm ab. Wie viele cm bleiben?`, a: m * 100 - c, steps: [{ q: `${m} m = ? cm`, a: m * 100 }, { q: `${m * 100} − ${c} = ?`, a: m * 100 - c }], sol: `${m * 100} cm − ${c} cm = ${m * 100 - c} cm` }; },
      () => { const l = ri(4, 10), b = ri(3, 8), hh = ri(1, 3); const V = l * b * hh; return { q: `Ein Becken ist ${l} dm lang, ${b} dm breit und ${hh} dm tief. Wie viele Liter passen hinein?`, a: V, steps: [{ q: `${l} · ${b} · ${hh} = ? dm³`, a: V }, { q: `${V} dm³ = ? l`, a: V }], sol: `V = ${V} dm³ = ${V} l` }; },
      () => { const k = ri(3, 8), w = ri(2, 6); const tot = 3 * k + 2 * w; return { q: `Eine Baumeisterin kauft 3 Kisten Nägel zu je ${k} Fr. und 2 Hämmer zu je ${w} Fr. Wie viel bezahlt sie (in Fr.)?`, a: tot, steps: [{ q: `3 · ${k} = ?`, a: 3 * k }, { q: `2 · ${w} = ?`, a: 2 * w }, { q: `${3 * k} + ${2 * w} = ?`, a: tot }], sol: `${3 * k} + ${2 * w} = ${tot} Fr.` }; }
    ];
    const t = pick(L === 1 ? [T[0], T[3], T[5]] : T)(); return Object.assign({ hint: 'Was ist gegeben, was ist gesucht? Mach eine kleine Skizze und rechne Schritt für Schritt.' }, t);
  }
});

/* ===================== 6.8 Anteile, Brüche, Prozente (Marktplatz) ===================== */
skill('anteilDez', {
  short: 'Anteil', unit: '6.8.1', pre: 'anteilMenge', name: 'Anteile von Dezimalzahlen', lz: 'Du bestimmst Anteile von ganzen Zahlen und Dezimalzahlen.', merk: ['Ganzes : Nenner, dann · Zähler.', '1/4 von 2.4 = 2.4 : 4 = 0.6. Probe: 4 · 0.6 = 2.4 ✔', 'Immer zuerst durch den Nenner!'],
  gen(L) {
    const d = pick([2, 4, 5, 8, 10]); const n = L === 1 ? 1 : ri(1, d - 1); const e = dec(0, L === 1 ? 2 : 5, ri(1, 2)); if (val(e) === 0) return SK.anteilDez.gen(L); const g = mul(e, int(d)); const r = mul(e, int(n));
    return { q: `${F(n, d)} von ${S(g)} = ?`, a: val(r), sol: `${S(g)} : ${d} = ${S(e)}, · ${n} = ${S(r)}`, hint: `Teile ${S(g)} zuerst durch ${d}.`, steps: [{ q: `${S(g)} : ${d} = ?`, a: val(e) }, { q: `${S(e)} · ${n} = ?`, a: val(r) }].slice(0, n === 1 ? 1 : 2),
      sach: [`Auf dem Marktplatz liegen ${S(g)} kg Kirschen. ${F(n, d)} davon sind schon verkauft. Wie viele kg sind das?`] };
  }
});
skill('ganzes', {
  short: 'Ganzes', unit: '6.8.1', name: 'Vom Anteil zum Ganzen', lz: 'Mit einem bekannten Anteil berechnest du das Ganze.', merk: ['3/5 sind 12. Dann ist 1/5 = 12 : 3 = 4.', 'Das Ganze (5/5) = 4 · 5 = 20.', 'Rückwärts rechnen zeigt, ob es stimmt: 3/5 von 20 = 12 ✔'],
  gen(L) {
    const d = pick([3, 4, 5, 6, 8, 10]); const n = L === 1 ? 1 : ri(2, d - 1); if (gcd(n, d) !== 1) return SK.ganzes.gen(L); const one = ri(2, L === 3 ? 25 : 12); const part = one * n, all = one * d;
    return { q: `${F(n, d)} sind ${part}. Wie viel ist das Ganze?`, a: all, sol: `1/${d} = ${part} : ${n} = ${one}, Ganzes = ${one} · ${d} = ${all}`, hint: `Rechne zuerst, wie viel 1/${d} ist.`, steps: [{ q: `1/${d} = ${part} : ${n} = ?`, a: one }, { q: `${d}/${d} = ${one} · ${d} = ?`, a: all }].slice(n === 1 ? 1 : 0),
      sach: [`${F(n, d)} der Marktstände verkaufen Gemüse. Das sind ${part} Stände. Wie viele Stände gibt es insgesamt?`] };
  }
});
const lcmS = (a, b) => lcm(a, b);
skill('bruchPlus', {
  short: '½+⅓', unit: '6.8.2', pre: 'erweitern', name: 'Brüche addieren und subtrahieren', lz: 'Du addierst und subtrahierst Brüche mit verschiedenen Nennern.', merk: ['Vor Plus und Minus gleichnamig machen (gleiche Nenner).', 'Nur die Zähler rechnen, der Nenner bleibt.', 'Ergebnis immer kürzen.', 'Stolperfalle: Nenner nie addieren! 1/3 + 1/6 ≠ 2/9.'],
  gen(L) {
    const d1 = pick(L === 1 ? [2, 4, 8] : [2, 3, 4, 5, 6]), d2 = pick(L === 1 ? [4, 8] : [3, 4, 6, 8, 10, 12]); const n1 = ri(1, d1 - 1), n2 = ri(1, d2 - 1); const k = lcmS(d1, d2);
    const minus = Math.random() < .45 && n1 / d1 > n2 / d2; const z1 = n1 * k / d1, z2 = n2 * k / d2, z = minus ? z1 - z2 : z1 + z2; if (z === 0) return SK.bruchPlus.gen(L); const g = fr(z, k);
    return { kind: 'frac', lowest: true, q: `${F(n1, d1)} ${minus ? '−' : '+'} ${F(n2, d2)} = ?`, fa: [g.n, g.d], sol: `${F(z1, k)} ${minus ? '−' : '+'} ${F(z2, k)} = ${F(z, k)}${g.d !== k ? ' = ' + fs(g) : ''}`, hint: `Gemeinsamer Nenner: ${k}. Erweitere beide Brüche, rechne die Zähler, kürze am Schluss. Schreibe z. B. 5/6.`,
      steps: [{ q: `Gemeinsamer Nenner von ${d1} und ${d2} = ?`, a: k }, { q: `${F(n1, d1)} = ?/${k}`, a: z1 }, { q: `${F(n2, d2)} = ?/${k}`, a: z2 }, { q: `Zähler: ${z1} ${minus ? '−' : '+'} ${z2} = ?`, a: z }] };
  }
});
skill('bruchMalZahl', {
  short: '·÷ Zahl', unit: '6.8.2', name: 'Brüche mal und durch ganze Zahlen', lz: 'Du multiplizierst Brüche mit ganzen Zahlen und teilst Brüche durch ganze Zahlen.', merk: ['Mal Zahl: Zähler mal Zahl, Nenner bleibt: 3 · 2/5 = 6/5.', 'Durch Zahl: Nenner mal Zahl: 3/4 : 2 = 3/8.', 'Ergebnis kürzen. Probe: 2 · 3/8 = 6/8 = 3/4 ✔'],
  gen(L) {
    const d = pick([3, 4, 5, 6, 7, 8, 9]), n = ri(1, d - 1), k = ri(2, L === 1 ? 4 : 6); const div = Math.random() < .5;
    const g = div ? fr(n, d * k) : fr(n * k, d);
    return { kind: 'frac', lowest: true, q: div ? `${F(n, d)} : ${k} = ?` : `${k} · ${F(n, d)} = ?`, fa: [g.n, g.d], sol: div ? `Nenner · ${k}: ${F(n, d * k)}${fs(g) !== F(n, d * k) ? ' = ' + fs(g) : ''}` : `Zähler · ${k}: ${F(n * k, d)}${fs(g) !== F(n * k, d) ? ' = ' + fs(g) : ''}`, hint: div ? 'Beim Teilen durch eine Zahl wird der Nenner mal die Zahl genommen. Kürzen nicht vergessen.' : 'Nur der Zähler wird mal die Zahl genommen. Kürzen nicht vergessen.',
      steps: div ? [{ q: `Neuer Nenner: ${d} · ${k} = ?`, a: d * k }, { q: `Gekürzt: Zähler = ?`, a: g.n }] : [{ q: `Neuer Zähler: ${n} · ${k} = ?`, a: n * k }, { q: `Gekürzt: Zähler = ?`, a: g.n }] };
  }
});
skill('gemischt', {
  short: '1½', unit: '6.8.2', ext: true, pre: 'bruchPlus', name: 'Gemischte Zahlen', lz: 'Du rechnest mit gemischten Zahlen (z. B. 2 1/4 + 1/2).', merk: ['2 1/4 = 2 Ganze + 1 Viertel = 8/4 + 1/4 = 9/4.', 'In unechte Brüche umwandeln, rechnen, kürzen.', 'Du darfst als unechten Bruch (9/4) antworten.'],
  gen(L) {
    const d = pick([2, 3, 4, 5, 6, 8]), w = ri(1, 3), n = ri(1, d - 1), d2 = pick([2, 4, d]), n2 = ri(1, d2 - 1); const k = lcm(d, d2); const z = (w * d + n) * k / d + n2 * k / d2; const g = fr(z, k);
    return { kind: 'frac', lowest: true, q: `${w} ${F(n, d)} + ${F(n2, d2)} = ?`, fa: [g.n, g.d], sol: `${w} ${F(n, d)} = ${F(w * d + n, d)}; ${F((w * d + n) * k / d, k)} + ${F(n2 * k / d2, k)} = ${F(z, k)}${fs(g) !== F(z, k) ? ' = ' + fs(g) : ''}`, hint: 'Wandle die gemischte Zahl in einen unechten Bruch um und mache die Nenner gleich.',
      steps: [{ q: `${w} ${F(n, d)} = ?/${d}`, a: w * d + n }, { q: `Gemeinsamer Nenner = ?`, a: k }, { q: 'Zähler zusammen = ?', a: z }] };
  }
});
skill('bruchMalBruch', {
  short: '⅔·¾', unit: '6.8.2', ext: true, name: 'Bruch mal Bruch', lz: 'Du multiplizierst zwei Brüche miteinander.', merk: ['Zähler mal Zähler, Nenner mal Nenner: 2/3 · 3/4 = 6/12 = 1/2.', 'Kürzen vor oder nach dem Rechnen.', '«von» heisst mal: 1/2 von 3/4 = 3/8.'],
  gen(L) {
    const d1 = pick([2, 3, 4, 5]), d2 = pick([3, 4, 5, 6, 8]), n1 = ri(1, d1 - 1), n2 = ri(1, d2 - 1); const g = fr(n1 * n2, d1 * d2);
    return { kind: 'frac', lowest: true, q: `${F(n1, d1)} · ${F(n2, d2)} = ?`, fa: [g.n, g.d], sol: `${F(n1 * n2, d1 * d2)}${fs(g) !== F(n1 * n2, d1 * d2) ? ' = ' + fs(g) : ''}`, hint: 'Zähler mal Zähler, Nenner mal Nenner, dann kürzen.', steps: [{ q: `${n1} · ${n2} = ?`, a: n1 * n2 }, { q: `${d1} · ${d2} = ?`, a: d1 * d2 }] };
  }
});
const PROZ = [[50, 1, 2], [25, 1, 4], [75, 3, 4], [10, 1, 10], [20, 1, 5], [40, 2, 5], [60, 3, 5], [80, 4, 5], [5, 1, 20], [30, 3, 10], [70, 7, 10], [90, 9, 10], [1, 1, 100], [12, 3, 25], [35, 7, 20], [45, 9, 20]];
skill('prozentForm', {
  short: '%↔', unit: '6.8.3', name: 'Prozent, Bruch und Dezimalzahl', lz: 'Du schreibst Prozente als Hundertstelbruch, als gekürzten Bruch und als Dezimalzahl.', merk: ['Prozent heisst «von hundert»: 25 % = 25/100 = 1/4 = 0.25.', 'Prozent → Dezimalzahl: zwei Stellen nach dem Punkt: 5 % = 0.05.', 'Bekannte Brüche: 10 % = 1/10, 20 % = 1/5, 25 % = 1/4, 50 % = 1/2, 75 % = 3/4.'],
  gen(L) {
    const [p, n, d] = pick(L === 1 ? PROZ.slice(0, 5) : PROZ); const t = pick(L === 1 ? ['dez', 'proz'] : ['dez', 'proz', 'bruch']);
    if (t === 'dez') return { q: `${p} % = ? (als Dezimalzahl)`, a: p / 100, sol: `${p} % = ${p}/100 = ${fmt(p / 100)}`, hint: 'Prozent heisst Hundertstel: zwei Stellen nach dem Punkt.', steps: [{ q: `${p} % = ?/100`, a: p }, { q: `${p}/100 als Dezimalzahl = ?`, a: p / 100 }] };
    if (t === 'proz') return { q: `${fmt(p / 100)} = ? %`, a: p, sol: `${fmt(p / 100)} = ${p}/100 = ${p} %`, hint: 'Wie viele Hundertstel sind es?', steps: [{ q: `${fmt(p / 100)} = ?/100`, a: p }] };
    return { kind: 'frac', lowest: true, q: `${p} % als vollständig gekürzter Bruch = ?`, fa: [n, d], sol: `${p} % = ${p}/100 = ${F(n, d)}`, hint: `Schreibe ${p}/100 und kürze so weit wie möglich.`, steps: [{ q: `ggT(${p}, 100) = ?`, a: gcd(p, 100) }, { q: `Zähler: ${p} : ${gcd(p, 100)} = ?`, a: n }] };
  }
});
skill('prozentWert', {
  short: '% von', unit: '6.8.3', pre: 'anteilMenge', name: 'Prozentwert berechnen', lz: 'Du berechnest den Wert einer Prozentangabe (z. B. 20 % von 80).', merk: ['Ganzes : 100 · Prozentzahl: 20 % von 80 = 80 : 100 · 20 = 16.', 'Bekannte Brüche helfen im Kopf: 25 % von 60 = 1/4 von 60 = 15.', '10 % von 70 = 7.'],
  gen(L) {
    const [p, n, d] = pick(L === 1 ? PROZ.filter(x => [50, 25, 10, 20, 75].includes(x[0])) : PROZ.filter(x => x[0] !== 1)); const g = d * ri(2, L === 3 ? 40 : 15) * (L === 1 ? pick([1, 2]) : 1); const r = g * n / d;
    return { q: `${p} % von ${g} = ?`, a: r, sol: `${p} % = ${F(n, d)} → ${g} : ${d} · ${n} = ${r}`, hint: `${p} % = ${F(n, d)}. Teile ${g} durch ${d} und nimm ${n}-mal.`, steps: [{ q: `${g} : ${d} = ?`, a: g / d }, { q: `${g / d} · ${n} = ?`, a: r }].slice(0, n === 1 ? 1 : 2),
      sach: [`Ein Pullover kostet ${g} Fr. Heute gibt es ${p} % Rabatt. Wie viele Franken Rabatt sind das?`, `Von ${g} Marktbesuchern kaufen ${p} % Käse. Wie viele Personen sind das?`] };
  }
});
skill('prozentGanzes', {
  short: '% → 100', unit: '6.8.3', ext: true, name: 'Vom Prozentwert zum Ganzen', lz: 'Mit dem Wert einer Prozentangabe berechnest du das Ganze.', merk: ['30 % sind 12. Dann ist 10 % = 4, und 100 % = 40.', 'Zuerst auf 1 % oder 10 % rechnen, dann auf 100 %.'],
  gen(L) {
    const p = pick([10, 20, 25, 30, 40, 50, 60, 75]); const all = pick([20, 40, 60, 80, 120, 200, 240]); const v = all * p / 100; if (!Number.isInteger(v)) return SK.prozentGanzes.gen(L);
    const g = gcd(p, 100);
    return { q: `${p} % sind ${v}. Wie viel sind 100 %?`, a: all, sol: `${g} % = ${v} : ${p / g} = ${v / (p / g)}, 100 % = ${v / (p / g)} · ${100 / g} = ${all}`, hint: `Rechne zuerst ${g} %: ${v} : ${p / g}.`, steps: [{ q: `${g} % = ${v} : ${p / g} = ?`, a: v / (p / g) }, { q: `100 % = ${fmt(v / (p / g))} · ${100 / g} = ?`, a: all }] };
  }
});
function pfz(n) { const f = []; let x = n, p = 2; while (x > 1) { while (x % p === 0) { f.push(p); x /= p; } p++; } return f; }
skill('primfaktor', {
  short: 'PFZ', unit: '6.8.4', pre: 'prim', name: 'Primfaktorzerlegung', lz: 'Du zerlegst eine Zahl in Primfaktoren.', merk: ['Schrittweise durch Primzahlen teilen: 60 = 2 · 30 = 2 · 2 · 15 = 2 · 2 · 3 · 5.', '2² heisst 2 · 2.', 'Probe: Alle Faktoren wieder multiplizieren.'],
  gen(L) {
    const n = pick(L === 1 ? [12, 18, 20, 28, 30, 45, 50] : L === 2 ? [36, 48, 60, 72, 84, 90, 100] : [120, 126, 150, 168, 180, 210, 252]); const f = pfz(n);
    if (Math.random() < .5) { const miss = f.length - 1; return { q: `${n} = ${f.slice(0, miss).join(' · ')} · ?`, a: f[miss], sol: `${n} = ${f.join(' · ')}`, hint: `Rechne ${f.slice(0, miss).join(' · ')} aus und teile ${n} durch das Ergebnis.`, steps: [{ q: `${f.slice(0, miss).join(' · ')} = ?`, a: f.slice(0, miss).reduce((a, b) => a * b, 1) }, { q: `${n} : ${f.slice(0, miss).reduce((a, b) => a * b, 1)} = ?`, a: f[miss] }] }; }
    const wrong = [f.slice(0, -1).concat([f[f.length - 1] * 2]), [2].concat(f.slice(1)).concat([2]), f.slice(1).concat([1, f[0]])].map(x => x.join(' · '));
    return choice(`Welche Primfaktorzerlegung von ${n} stimmt?`, f.join(' · '), wrong.filter(w => w !== f.join(' · ')).concat([(n / 2) + ' · 2']), { sol: `${n} = ${f.join(' · ')}`, hint: 'Prüfe zwei Dinge: Sind alle Faktoren Primzahlen? Ergibt das Produkt genau die Zahl?', steps: [{ q: `${f.join(' · ')} = ?`, a: n }] });
  }
});
skill('grosseZahlen', {
  short: 'Mrd.', unit: '6.8.4', name: 'Grosse und kleine Zahlen', lz: 'Du kennst die Zahlen bis zu einer Milliarde und die Dezimalzahlen bis zu den Milliardsteln.', merk: ['Dreiergruppen von rechts: 1 234 000 000 = 1 Milliarde 234 Millionen.', '1 Million = 1 000 000 (6 Nullen), 1 Milliarde = 1 000 000 000 (9 Nullen).', 'Nach dem Punkt: Zehntel … Tausendstel … Millionstel … Milliardstel.'],
  gen(L) {
    const t = pick(['nullen', 'wert', 'stelle']);
    if (t === 'nullen') { const [nm, z] = pick([['Tausend', 3], ['Million', 6], ['Milliarde', 9], ['Hunderttausend', 5], ['zehn Millionen', 7]]); return { q: `Wie viele Nullen hat eine ${nm}?`.replace('eine zehn', 'zehn').replace('eine Tausend', 'Tausend').replace('eine Hunderttausend', 'Hunderttausend'), a: z, sol: `${nm}: 1${' 000'.repeat(Math.floor(z / 3))}${z % 3 ? '' : ''} → ${z} Nullen`, hint: 'Tausend hat 3 Nullen, jede neue Dreiergruppe bringt 3 dazu.', steps: [{ q: 'Anzahl Nullen = ?', a: z }] }; }
    if (t === 'wert') { const m = ri(1, 9), k = ri(1, 999); const n = m * 1e9 + k * 1e6; return choice(`Wie liest man ${n.toLocaleString('de-CH').replace(/[’']/g, ' ')}?`, `${m} Milliarde${m > 1 ? 'n' : ''} ${k} Millionen`, [`${m} Million${m > 1 ? 'en' : ''} ${k} Tausend`, `${m}${String(k).padStart(3, '0')} Millionen Tausend`, `${m} Milliarde${m > 1 ? 'n' : ''} ${k} Tausend`], { sol: `Dreiergruppen von rechts: ${m} | ${String(k).padStart(3, '0')} | 000 | 000`, hint: 'Bilde von rechts Dreiergruppen: Einer, Tausender, Millionen, Milliarden.', steps: [{ q: 'Wie viele Dreiergruppen nach der ersten Ziffer?', a: 3 }] }); }
    const [nm, st] = pick([['Tausendstel', 3], ['Millionstel', 6], ['Milliardstel', 9], ['Hundertstel', 2]]);
    return { q: `Wie viele Stellen nach dem Punkt hat ein ${nm}?`, a: st, sol: `1 ${nm} = 0.${'0'.repeat(st - 1)}1`, hint: 'Zehntel: 1 Stelle, Hundertstel: 2, Tausendstel: 3. Dann wieder je 3 mehr: Millionstel 6, Milliardstel 9.', steps: [{ q: 'Stellen = ?', a: st }] };
  }
});
skill('zehnerpotenz', {
  short: '10ⁿ', unit: '6.8.4', ext: true, name: 'Zehnerpotenzen', lz: 'Du schreibst grosse Zahlen mit Zehnerpotenzen.', merk: ['10³ = 1000, 10⁶ = 1 000 000 (Million), 10⁹ = Milliarde.', 'Die Hochzahl sagt, wie viele Nullen.', '3 · 10⁶ = 3 000 000.'],
  gen(L) {
    const e = pick([2, 3, 4, 5, 6, 9]), m = ri(2, 9); const sup = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 9: '⁹' }[e];
    if (Math.random() < .5) return { q: `${m} · 10${sup} = ?`, a: m * Math.pow(10, e), sol: `${m} mit ${e} Nullen`, hint: `10${sup} hat ${e} Nullen.`, steps: [{ q: `Wie viele Nullen hat 10${sup}?`, a: e }, { q: `${m} · 10${sup} = ?`, a: m * Math.pow(10, e) }] };
    return { q: `${(m * Math.pow(10, e)).toLocaleString('de-CH').replace(/[’']/g, ' ')} = ${m} · 10 hoch ?`, a: e, sol: `${e} Nullen → 10${sup}`, hint: 'Zähle die Nullen.', steps: [{ q: 'Anzahl Nullen = ?', a: e }] };
  }
});

/* ===================== 6.9 Terme und Gleichungen (Rätselbrücke) ===================== */
skill('punktStrich', {
  short: '·vor+', unit: '6.9.1', name: 'Punkt vor Strich', lz: 'Du wendest die Regeln «Klammern vor Punkt vor Strich» an.', merk: ['1. Klammern zuerst. 2. Punktrechnungen (· und :). 3. Strichrechnungen (+ und −).', '3 + 4 · 2 = 3 + 8 = 11 (nicht 14!).', 'Strich am Schluss von links nach rechts.'],
  gen(L) {
    const a = ri(2, 20), b = ri(2, 9), c = ri(2, 9), d = ri(2, 6), e = ri(2, 6);
    const forms = [
      () => ({ q: `${a} + ${b} · ${c} = ?`, a: a + b * c, steps: [{ q: `Punkt zuerst: ${b} · ${c} = ?`, a: b * c }, { q: `${a} + ${b * c} = ?`, a: a + b * c }] }),
      () => ({ q: `(${a} + ${b}) · ${c} = ?`, a: (a + b) * c, steps: [{ q: `Klammer zuerst: ${a} + ${b} = ?`, a: a + b }, { q: `${a + b} · ${c} = ?`, a: (a + b) * c }] }),
      () => { const x = b * c * pick([1, 2]); return { q: `${x + a} − ${x} : ${b} = ?`, a: x + a - x / b, steps: [{ q: `Punkt zuerst: ${x} : ${b} = ?`, a: x / b }, { q: `${x + a} − ${x / b} = ?`, a: x + a - x / b }] }; },
      () => { const y = c * d; const s = 30 + a; return { q: `${s} − ${y} : ${c} + ${d} · ${e} = ?`, a: s - d + d * e, steps: [{ q: `${y} : ${c} = ?`, a: d }, { q: `${d} · ${e} = ?`, a: d * e }, { q: `${s} − ${d} + ${d * e} = ?`, a: s - d + d * e }] }; },
      () => ({ q: `${b} · (${a} − ${c}) + ${d} = ?`, a: b * (a - c) + d, steps: [{ q: `${a} − ${c} = ?`, a: a - c }, { q: `${b} · ${a - c} = ?`, a: b * (a - c) }, { q: `${b * (a - c)} + ${d} = ?`, a: b * (a - c) + d }] })
    ];
    if (a <= c) return SK.punktStrich.gen(L);
    const t = (L === 1 ? pick(forms.slice(0, 2)) : L === 2 ? pick(forms.slice(0, 4)) : pick(forms.slice(2)))();
    return Object.assign(t, { sol: t.steps.map(s => s.q.replace(/^[^:]*: /, '').replace('?', fmt(s.a))).join(' → '), hint: 'Klammern zuerst, dann · und :, zuletzt + und −.' });
  }
});
skill('zeichen', {
  short: '+−·:', unit: '6.9.1', name: 'Rechenzeichen einsetzen', lz: 'Du setzt fehlende Rechenzeichen und Klammern so ein, dass die Gleichung stimmt.', merk: ['Probiere jedes Zeichen aus und rechne nach.', 'Denke an Punkt vor Strich!', 'Einsetzen und nachrechnen.'],
  gen(L) {
    const a = ri(3, 12), b = ri(2, 6), c = ri(2, 6); const ops = { '+': (x, y) => x + y, '−': (x, y) => x - y, '·': (x, y) => x * y, ':': (x, y) => x / y };
    const o = pick(['+', '−', '·']); const r = o === '·' ? a * b * c : ops[o](a, b * c); if (r < 0) return SK.zeichen.gen(L);
    const res = Object.keys(ops).map(k => ({ k, v: k === '·' ? a * b * c : k === ':' ? a / (b * c) : ops[k](a, b * c) })); if (res.filter(x => same(x.v, r)).length !== 1) return SK.zeichen.gen(L);
    const t = choice(`${a}  ?  ${b} · ${c} = ${r}`, o, ['+', '−', '·', ':'], { n: 4 }); t.opts = ['+', '−', '·', ':']; t.ok = t.opts.indexOf(o);
    return Object.assign(t, { sol: `${a} ${o} ${b} · ${c} = ${a} ${o} ${b * c} = ${r}`, hint: `Rechne zuerst ${b} · ${c} = ${b * c}. Welches Zeichen gibt mit ${a} und ${b * c} genau ${r}?`, steps: [{ q: `${b} · ${c} = ?`, a: b * c }] });
  }
});
skill('gleichung', {
  short: 'x = ?', unit: '6.9.2', name: 'Gleichungen lösen', lz: 'Du stellst Gleichungen mit Umkehraufgaben um und findest die Unbekannte.', merk: ['Umkehroperationen: + ↔ −, · ↔ :.', 'x + 7 = 15 → x = 15 − 7 = 8.', 'Stolperfalle: x − 5 = 9 → x = 9 + 5 = 14!', 'Immer die Probe machen: Lösung einsetzen.'],
  gen(L) {
    const x = ri(2, L === 1 ? 20 : 40), b = ri(2, L === 1 ? 9 : 25), k = ri(2, 9); const t = pick(L === 1 ? ['+', '−'] : ['+', '−', '·', ':']);
    const Q = { '+': [`x + ${b} = ${x + b}`, `x = ${x + b} − ${b}`, x + b - b], '−': [`x − ${b} = ${x}`, `x = ${x} + ${b}`, x + b], '·': [`${k} · x = ${k * x}`, `x = ${k * x} : ${k}`, x], ':': [`x : ${k} = ${x}`, `x = ${x} · ${k}`, x * k] }[t];
    return { q: `${Q[0]}   x = ?`, a: Q[2], sol: `${Q[1]} = ${Q[2]}`, hint: 'Mach die Rechnung mit x rückgängig: Umkehraufgabe!', steps: [{ q: `${Q[1]} = ?`, a: Q[2] }], sach: ['Der Brückenwächter flüstert ein Zahlenrätsel.'] };
  }
});
skill('umkehrgleichung', {
  short: 'Umkehr', unit: '6.9.2', name: 'Gleichwertige Gleichungen', lz: 'Du bildest mit den Zahlen einer Gleichung zwei weitere gleichwertige Gleichungen.', merk: ['3 · 4 = 12 → 12 : 3 = 4 und 12 : 4 = 3.', '5 + 8 = 13 → 13 − 5 = 8 und 13 − 8 = 5.', 'Die Zahlenbeziehung bleibt gleich.'],
  gen(L) {
    const a = ri(3, 12), b = ri(3, 12); const mul = Math.random() < .5;
    const base = mul ? `${a} · ${b} = ${a * b}` : `${a} + ${b} = ${a + b}`; const right = mul ? `${a * b} : ${a} = ${b}` : `${a + b} − ${a} = ${b}`;
    const wrong = mul ? [`${a} : ${b} = ${a * b}`, `${a * b} · ${a} = ${b}`, `${b} : ${a} = ${a * b}`] : [`${a} − ${b} = ${a + b}`, `${b} − ${a} = ${a + b}`, `${a + b} + ${a} = ${b}`];
    return choice(`Welche Gleichung passt zu ${base}?`, right, wrong, { sol: right, hint: mul ? 'Die Umkehrung von · ist :. Das Ergebnis wird zur Startzahl.' : 'Die Umkehrung von + ist −. Das Ergebnis wird zur Startzahl.', steps: [{ q: right.replace(/= \d+$/, '= ?'), a: b }] });
  }
});
skill('gleichung2', {
  short: '3x+4', unit: '6.9.2', ext: true, pre: 'gleichung', name: 'Gleichungen mit zwei Schritten', lz: 'Du löst Gleichungen wie 3 · x + 4 = 19 und Zahlenrätsel.', merk: ['Die letzte Operation zuerst umkehren.', '3 · x + 4 = 19 → 3 · x = 15 → x = 5.', 'Probe: 3 · 5 + 4 = 19 ✔'],
  gen(L) {
    const x = ri(2, 15), k = ri(2, 9), b = ri(1, 20);
    if (Math.random() < .5) return { q: `${k} · x + ${b} = ${k * x + b}   x = ?`, a: x, sol: `${k} · x = ${k * x + b} − ${b} = ${k * x}, x = ${k * x} : ${k} = ${x}`, hint: `Zuerst − ${b}, dann : ${k}.`, steps: [{ q: `${k} · x = ${k * x + b} − ${b} = ?`, a: k * x }, { q: `x = ${k * x} : ${k} = ?`, a: x }] };
    return { q: `Ich denke mir eine Zahl, nehme sie mal ${k} und ziehe ${b} ab. Das gibt ${k * x - b}. Welche Zahl?`, a: x, sol: `(${k * x - b} + ${b}) : ${k} = ${x}`, hint: `Rückwärts: zuerst + ${b}, dann : ${k}.`, steps: [{ q: `${k * x - b} + ${b} = ?`, a: k * x }, { q: `${k * x} : ${k} = ?`, a: x }] };
  }
});
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
skill('saeulen', {
  short: 'Säulen', unit: '6.9.3', name: 'Säulendiagramme lesen', lz: 'Du liest Tabellen und Säulendiagramme und ziehst Schlüsse daraus.', merk: ['1. Achsen, Einheit und Skala lesen.', '2. Säulenhöhen vergleichen.', 'Eine Skala muss gleichmässig eingeteilt sein: 0, 2, 4, 6, 8.'],
  gen(L) {
    const st = L === 1 ? 1 : pick([2, 5]); const v = TAGE.map(() => ri(1, L === 1 ? 8 : 9) * st); const i = ri(0, 4); let j = ri(0, 4); if (j === i) j = (i + 1) % 5;
    const pic = barPic(TAGE, v, st, 'gelesene Bücher');
    const t = pick(L === 1 ? ['eins', 'diff'] : ['diff', 'sum', 'max']);
    if (t === 'eins') return { q: `Wie viele Bücher wurden am ${TAGE[i]} gelesen?`, pic, a: v[i], sol: `${TAGE[i]}: ${v[i]}`, hint: 'Gehe von der Säulenspitze waagrecht zur Skala.', steps: [{ q: `${TAGE[i]} = ?`, a: v[i] }] };
    if (t === 'diff') return { q: `Wie viele Bücher wurden am ${TAGE[i]} ${v[i] >= v[j] ? 'mehr' : 'weniger'} gelesen als am ${TAGE[j]}?`, pic, a: Math.abs(v[i] - v[j]), sol: `${v[i]} und ${v[j]} → Unterschied ${Math.abs(v[i] - v[j])}`, hint: 'Lies beide Säulen ab und rechne den Unterschied.', steps: [{ q: `${TAGE[i]} = ?`, a: v[i] }, { q: `${TAGE[j]} = ?`, a: v[j] }, { q: 'Unterschied = ?', a: Math.abs(v[i] - v[j]) }] };
    if (t === 'sum') { const s = v.reduce((a, b) => a + b, 0); return { q: 'Wie viele Bücher wurden in der ganzen Woche gelesen?', pic, a: s, sol: v.join(' + ') + ' = ' + s, hint: 'Lies jede Säule ab und zähle alles zusammen.', steps: [{ q: `${TAGE[0]} + ${TAGE[1]} = ?`, a: v[0] + v[1] }, { q: 'Alle zusammen = ?', a: s }] }; }
    const mx = Math.max(...v); if (v.filter(x => x === mx).length > 1) return SK.saeulen.gen(L);
    return choice('An welchem Tag wurden die meisten Bücher gelesen?', TAGE[v.indexOf(mx)], TAGE.filter((_, k) => k !== v.indexOf(mx)), { pic, sol: `${TAGE[v.indexOf(mx)]}: ${mx}`, hint: 'Suche die höchste Säule.', steps: [{ q: 'Höchster Wert = ?', a: mx }] });
  }
});
skill('datenDeuten', {
  short: 'Deuten', unit: '6.9.3', name: 'Daten deuten', lz: 'Du unterscheidest, was die Daten zeigen und was nur vermutet wird.', merk: ['Daten zeigen, wie viel. Sie zeigen nicht automatisch den Grund.', '«Am Dienstag wurden die meisten Bücher gelesen» ✔ durch Daten gedeckt.', '«… weil es geregnet hat» ✘ steht nicht in den Daten.'],
  gen(L) {
    const v = TAGE.map(() => ri(1, 9)); const mx = Math.max(...v), mn = Math.min(...v); if (v.filter(x => x === mx).length > 1 || v.filter(x => x === mn).length > 1) return SK.datenDeuten.gen(L);
    const iM = v.indexOf(mx), im = v.indexOf(mn);
    return choice('Welche Aussage zeigen die Daten wirklich?', `Am ${TAGE[iM]} wurden ${mx - mn} Bücher mehr gelesen als am ${TAGE[im]}.`, [`Am ${TAGE[iM]} hat es geregnet, darum wurde viel gelesen.`, `Am ${TAGE[im]} waren die Bücher langweilig.`, `Am ${TAGE[iM]} wurden ${mx + mn} Bücher mehr gelesen als am ${TAGE[im]}.`], { pic: barPic(TAGE, v, 1, 'gelesene Bücher'), sol: `${mx} − ${mn} = ${mx - mn}. Gründe (Regen, langweilig) stehen nicht in den Daten.`, hint: 'Eine Aussage über Gründe steht nicht im Diagramm. Prüfe die Zahlen nach.', steps: [{ q: `${mx} − ${mn} = ?`, a: mx - mn }] });
  }
});

/* ===================== 6.10 Körper und Ansichten (Würfelwerkstatt) ===================== */
const MOVES = { 'nach rechts kippen': s => ({ o: s.l, r: s.o, u: s.r, l: s.u, v: s.v, h: s.h }), 'nach links kippen': s => ({ o: s.r, l: s.o, u: s.l, r: s.u, v: s.v, h: s.h }), 'nach vorne kippen': s => ({ o: s.h, v: s.o, u: s.v, h: s.u, l: s.l, r: s.r }), 'nach hinten kippen': s => ({ o: s.v, h: s.o, u: s.h, v: s.u, l: s.l, r: s.r }), 'Vierteldrehung nach rechts': s => ({ o: s.o, u: s.u, r: s.v, h: s.r, l: s.h, v: s.l }) };
skill('wuerfelKippen', {
  short: 'Kippen', unit: '6.10.1', name: 'Würfel kippen und drehen', lz: 'Du stellst dir vor, wo eine Würfelfläche liegt, nachdem er höchstens 4-mal gekippt oder gedreht wurde.', merk: ['Gegenüberliegende Augenzahlen ergeben immer 7: 1 + 6, 2 + 5, 3 + 4.', 'Kippe nach rechts: links wird oben, oben wird rechts.', 'Drehen auf dem Tisch: oben und unten bleiben gleich (vorne wird rechts).', 'Bewegung für Bewegung notieren.'],
  gen(L) {
    let s = { o: 1, v: 2, r: 3, u: 6, h: 5, l: 4 }; const st = shuffle([{ o: 1, v: 2, r: 3 }, { o: 2, v: 3, r: 1 }, { o: 3, v: 1, r: 2 }, { o: 5, v: 4, r: 1 }])[0]; s = { o: st.o, v: st.v, r: st.r, u: 7 - st.o, h: 7 - st.v, l: 7 - st.r };
    const n = L === 1 ? 1 : L === 2 ? 2 : ri(3, 4); const keysM = Object.keys(MOVES); const seq = []; for (let i = 0; i < n; i++) seq.push(pick(L === 1 ? keysM.slice(0, 4) : keysM));
    const states = [s]; seq.forEach(m => states.push(MOVES[m](states[states.length - 1]))); const end = states[states.length - 1];
    return { q: `Oben ${s.o}, vorne ${s.v}, rechts ${s.r}. Bewegung${n > 1 ? 'en' : ''}: ${seq.join(' → ')}. Welche Zahl ist danach oben?`, a: end.o, sol: states.slice(1).map((x, i) => `${i + 1}. oben ${x.o}`).join(' · '), hint: 'Gegenüber ergibt immer 7. Notiere nach jeder Bewegung, welche Zahl oben ist.',
      steps: states.slice(1).map((x, i) => ({ q: `Nach Bewegung ${i + 1} (${seq[i]}): oben = ?`, a: x.o })), sach: ['In der Würfelwerkstatt rollt ein grosser Holzwürfel über den Tisch.'] };
  }
});
const NETS = [[[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], [[2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]], [[1, 0], [0, 1], [1, 1], [2, 1], [2, 2], [3, 2]]];
function foldNet(cells) { // rollt einen Würfel über das Netz und merkt, welche Fläche unten liegt
  const key = c => c[0] + ',' + c[1]; const idx = {}; cells.forEach((c, i) => idx[key(c)] = i); const pos = {}; const seen = new Set([0]);
  const R = { E: o => ({ D: o.E, E: o.U, U: o.W, W: o.D, N: o.N, S: o.S }), W: o => ({ D: o.W, W: o.U, U: o.E, E: o.D, N: o.N, S: o.S }), S: o => ({ D: o.S, S: o.U, U: o.N, N: o.D, E: o.E, W: o.W }), N: o => ({ D: o.N, N: o.U, U: o.S, S: o.D, E: o.E, W: o.W }) };
  const st = [[0, { D: 'D', U: 'U', N: 'N', S: 'S', E: 'E', W: 'W' }]]; pos[0] = 'D';
  while (st.length) { const [i, o] = st.pop(); const c = cells[i]; for (const [dir, dx, dy] of [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]]) { const j = idx[key([c[0] + dx, c[1] + dy])]; if (j == null || seen.has(j)) continue; seen.add(j); const o2 = R[dir](o); pos[j] = o2.D; st.push([j, o2]); } }
  const opp = { D: 'U', U: 'D', N: 'S', S: 'N', E: 'W', W: 'E' }; const out = {}; for (const i in pos) for (const j in pos) if (pos[j] === opp[pos[i]]) out[i] = +j; return out;
}
skill('netz', {
  short: 'Netz', unit: '6.10.1', name: 'Netze von Würfel und Quader', lz: 'Du erkennst Würfel- und Quadernetze und weisst, welche Flächen sich gegenüberliegen.', merk: ['Ein Würfelnetz hat 6 Quadrate.', 'Gegenüberliegende Flächen berühren sich im Netz nie.', 'In einer Reihe von drei liegt zwischen zwei Gegenüber-Flächen genau eine Fläche.', 'Quader 3 × 2 × 1: jede Fläche kommt zweimal vor.'],
  gen(L) {
    if (L === 3 && Math.random() < .5) { const a = ri(2, 6), b = ri(2, 5), c = ri(1, 4); const O = 2 * (a * b + a * c + b * c); return { q: `Quader ${a} cm × ${b} cm × ${c} cm. Wie gross ist die Oberfläche des Netzes (in cm²)?`, a: O, sol: `2 · (${a * b} + ${a * c} + ${b * c}) = ${O} cm²`, hint: 'Jede der drei Rechteck-Sorten kommt zweimal vor.', steps: [{ q: `${a} · ${b} + ${a} · ${c} + ${b} · ${c} = ?`, a: a * b + a * c + b * c }, { q: `2 · ${a * b + a * c + b * c} = ?`, a: O }] }; }
    const cells = pick(NETS), lab = shuffle([1, 2, 3, 4, 5, 6]); const opp = foldNet(cells); const i = ri(0, 5);
    return { q: `Das Netz wird zu einem Würfel gefaltet. Welche Zahl liegt gegenüber der ${lab[i]}?`, pic: netPic(cells, lab), a: lab[opp[i]], sol: `${lab[i]} liegt gegenüber von ${lab[opp[i]]}`, hint: 'Gegenüberliegende Flächen berühren sich nie. In einer geraden Reihe liegt genau eine Fläche dazwischen.',
      steps: [{ q: `Welche Zahl liegt gegenüber der ${lab[i]}?`, a: lab[opp[i]] }] };
  }
});
function plan(L) { const R = L === 1 ? 2 : 3, C = L === 1 ? 2 : 3; let g; do { g = [...Array(R)].map(() => [...Array(C)].map(() => Math.random() < .2 ? 0 : ri(1, L === 1 ? 2 : 3))); } while (g.flat().filter(x => x).length < 3); return g; }
skill('bauplan', {
  short: 'Bauplan', unit: '6.10.2', name: 'Baupläne und Ansichten', lz: 'Du liest Baupläne von Würfelgebäuden und bestimmst Ansichten.', merk: ['Im Bauplan sagt die Zahl, wie viele Würfel aufeinander stehen.', 'Von oben siehst du die belegten Plätze, von vorne die Höhen.', 'In der Vorderansicht zählt nur der höchste Turm jeder Spalte.', 'Verdeckte Würfel sieht man nicht – aber sie sind da!'],
  gen(L) {
    const g = plan(L), R = g.length, C = g[0].length; const tot = g.flat().reduce((a, b) => a + b, 0); const front = [...Array(C).keys()].map(c => Math.max(...g.map(r => r[c]))); const side = g.map(r => Math.max(...r)); const top = g.flat().filter(x => x).length;
    const t = pick(L === 1 ? ['tot', 'top'] : ['tot', 'front', 'side', 'top', 'col']); const pic = planPic(g);
    if (t === 'tot') return { q: 'Aus wie vielen Würfeln besteht das Gebäude?', pic, a: tot, sol: g.flat().filter(x => x).join(' + ') + ' = ' + tot, hint: 'Zähle alle Zahlen im Bauplan zusammen.', steps: [{ q: 'Summe der vordersten Reihe = ?', a: g[R - 1].reduce((a, b) => a + b, 0) }, { q: 'Alle zusammen = ?', a: tot }] };
    if (t === 'top') return { q: 'Wie viele Quadrate siehst du in der Aufsicht (von oben)?', pic, a: top, sol: `${top} belegte Felder`, hint: 'Von oben siehst du jedes belegte Feld genau einmal.', steps: [{ q: 'Belegte Felder = ?', a: top }] };
    if (t === 'col') { const c = ri(0, C - 1); return { q: `Wie hoch ist die Vorderansicht in der ${c + 1}. Spalte von links?`, pic, a: front[c], sol: `Höchster Turm der Spalte: ${front[c]}`, hint: 'Von vorne siehst du in jeder Spalte nur den höchsten Turm.', steps: [{ q: 'Höchste Zahl in dieser Spalte = ?', a: front[c] }] }; }
    if (t === 'front') { const s = front.reduce((a, b) => a + b, 0); return { q: 'Wie viele Quadrate siehst du in der Vorderansicht (von vorne)?', pic, a: s, sol: `Spaltenhöhen ${front.join(' + ')} = ${s}`, hint: 'Suche in jeder Spalte die höchste Zahl und zähle diese zusammen.', steps: front.map((f, i) => ({ q: `Höchster Turm in Spalte ${i + 1} = ?`, a: f })).concat([{ q: 'Zusammen = ?', a: s }]) }; }
    const s = side.reduce((a, b) => a + b, 0); return { q: 'Wie viele Quadrate siehst du in der Seitenansicht (von rechts)?', pic, a: s, sol: `Reihenhöhen ${side.join(' + ')} = ${s}`, hint: 'Von der Seite zählt in jeder Reihe nur der höchste Turm.', steps: side.map((f, i) => ({ q: `Höchster Turm in Reihe ${i + 1} (von hinten) = ?`, a: f })).concat([{ q: 'Zusammen = ?', a: s }]) };
  }
});
skill('minmax', {
  short: 'min/max', unit: '6.10.2', ext: true, name: 'Würfel zählen aus zwei Ansichten', lz: 'Mit zwei Ansichten findest du heraus, aus wie vielen Würfeln ein Gebäude mindestens und höchstens besteht.', merk: ['Höchstens: In jedes Feld so viele Würfel, wie beide Ansichten erlauben (das Kleinere).', 'Mindestens: Jede Höhe muss irgendwo vorkommen, so wenige Türme wie möglich.'],
  gen(L) {
    const f = [ri(1, 3), ri(1, 3)], s = [ri(1, 3), ri(1, 3)]; if (Math.max(...f) !== Math.max(...s)) return SK.minmax.gen(L);
    let mx = 0; for (const a of f) for (const b of s) mx += Math.min(a, b);
    // Minimum: jede Spalten- und Reihenhöhe muss erreicht werden
    let best = 1e9; const opts = [0, 1, 2, 3]; for (const a of opts) for (const b of opts) for (const c of opts) for (const d of opts) { const g = [[a, b], [c, d]]; if (Math.max(a, c) === f[0] && Math.max(b, d) === f[1] && Math.max(a, b) === s[0] && Math.max(c, d) === s[1]) best = Math.min(best, a + b + c + d); }
    const askMax = Math.random() < .5;
    return { q: `Ein Gebäude steht auf 2 × 2 Feldern. Von vorne: Spalten ${f[0]} und ${f[1]} hoch. Von rechts: Reihen ${s[0]} und ${s[1]} hoch. Wie viele Würfel sind es ${askMax ? 'höchstens' : 'mindestens'}?`, a: askMax ? mx : best, sol: `höchstens ${mx}, mindestens ${best}`, hint: askMax ? 'In jedes Feld: die kleinere der beiden erlaubten Höhen.' : 'Versuche, mit möglichst wenigen Türmen alle Höhen zu zeigen.', steps: [{ q: askMax ? 'höchstens = ?' : 'mindestens = ?', a: askMax ? mx : best }] };
  }
});

/* ===================== 6.11 Kombinatorik und Zufall (Glücksjahrmarkt) ===================== */
const fac = n => n <= 1 ? 1 : n * fac(n - 1);
skill('anordnen', {
  short: '3·2·1', unit: '6.11.1', name: 'Anordnungen zählen', lz: 'Du bildest mit Ziffern alle möglichen Zahlen und schreibst sie geordnet auf.', merk: ['Feste Reihenfolge hilft: erste Stelle festlegen, dann die anderen der Reihe nach ändern.', 'Ohne Wiederholung: 3 Ziffern → 3 · 2 · 1 = 6 Zahlen.', 'Mit Wiederholung: 3 · 3 · 3 = 27.', 'Zuerst die Regel lesen: Wiederholung erlaubt?'],
  gen(L) {
    const n = L === 1 ? 3 : ri(3, 4); const rep = L === 3 && Math.random() < .5; const digs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n).sort();
    const len = rep ? pick([2, 3]) : n; const r = rep ? Math.pow(n, len) : fac(n);
    return { q: `Wie viele ${len}-stellige Zahlen kannst du aus den Ziffern ${digs.join(', ')} bilden${rep ? ' (Ziffern dürfen sich wiederholen)' : ' (jede Ziffer genau einmal)'}?`, a: r, sol: rep ? `${Array(len).fill(n).join(' · ')} = ${r}` : `${[...Array(n).keys()].map(i => n - i).join(' · ')} = ${r}`, hint: rep ? `Für jede Stelle gibt es ${n} Möglichkeiten.` : `Für die 1. Stelle hast du ${n} Möglichkeiten, für die 2. noch ${n - 1} …`,
      steps: rep ? [{ q: 'Möglichkeiten pro Stelle = ?', a: n }, { q: `${Array(len).fill(n).join(' · ')} = ?`, a: r }] : [{ q: '1. Stelle: Möglichkeiten = ?', a: n }, { q: '2. Stelle: Möglichkeiten = ?', a: n - 1 }, { q: `${[...Array(n).keys()].map(i => n - i).join(' · ')} = ?`, a: r }], sach: ['Am Glücksjahrmarkt hat das Schloss der Schatzkiste einen Zahlencode.'] };
  }
});
skill('kombinieren', {
  short: 'Outfits', unit: '6.11.1', name: 'Kombinationen im Alltag', lz: 'Du findest Lösungen zu alltäglichen Kombinatorik-Aufgaben.', merk: ['3 T-Shirts und 2 Hosen: 3 · 2 = 6 Outfits.', 'Für jede Wahl gibt es alle anderen Möglichkeiten: Baumdiagramm.', 'Jeder Ast ist eine Wahl.'],
  gen(L) {
    if (L === 3 && Math.random() < .5) { const n = ri(4, 8); return { q: `${n} Kinder begrüssen sich. Jedes gibt jedem genau einmal die Hand. Wie viele Händedrücke gibt es?`, a: n * (n - 1) / 2, sol: `${n} · ${n - 1} : 2 = ${n * (n - 1) / 2}`, hint: `Jedes Kind gibt ${n - 1} anderen die Hand. Jeder Händedruck wird so doppelt gezählt.`, steps: [{ q: `${n} · ${n - 1} = ?`, a: n * (n - 1) }, { q: `${n * (n - 1)} : 2 = ?`, a: n * (n - 1) / 2 }] }; }
    const [A, B, C] = pick([['Glacesorten', 'Bechern', 'Saucen'], ['T-Shirts', 'Hosen', 'Mützen'], ['Vorspeisen', 'Hauptgängen', 'Desserts'], ['Losen', 'Preisen', 'Farben']]); const a = ri(2, 5), b = ri(2, 4), c = L > 1 ? ri(2, 3) : 1;
    return { q: `Du wählst aus ${a} ${A} und ${b} ${B}${c > 1 ? ` und ${c} ${C}` : ''}. Wie viele verschiedene Kombinationen gibt es?`, a: a * b * c, sol: `${a} · ${b}${c > 1 ? ' · ' + c : ''} = ${a * b * c}`, hint: 'Für jede erste Wahl gibt es alle zweiten Möglichkeiten: multiplizieren.', steps: [{ q: `${a} · ${b} = ?`, a: a * b }].concat(c > 1 ? [{ q: `${a * b} · ${c} = ?`, a: a * b * c }] : []) };
  }
});
skill('kreisdiagramm', {
  short: 'Kreis', unit: '6.11.2', name: 'Kreis- und Streifendiagramme', lz: 'Du liest und deutest Kreis- und Streifendiagramme.', merk: ['Alle Teile zusammen sind 100 %.', '¼ Kreis = 25 %, ½ Kreis = 50 %.', 'Prozentpunkte sind eine Differenz: 40 % − 25 % = 15 Prozentpunkte.'],
  gen(L) {
    const sets = [[50, 25, 25], [40, 30, 20, 10], [45, 25, 20, 10], [35, 30, 20, 15], [60, 25, 15], [30, 30, 25, 15]]; const ps = shuffle(pick(sets)); const nm = shuffle(['Karussell', 'Riesenrad', 'Geisterbahn', 'Autoscooter', 'Schiffschaukel']).slice(0, ps.length);
    const i = ri(0, ps.length - 1); let j = ri(0, ps.length - 1); if (j === i) j = (i + 1) % ps.length; const N = pick([200, 400, 500, 1000]); const t = pick(L === 1 ? ['miss', 'anz'] : ['miss', 'anz', 'diff']);
    const parts = ps.map((p, k) => ({ l: nm[k], p, show: !(t === 'miss' && k === i) }));
    if (t === 'miss') return { q: `Lieblingsbahnen. Wie viel % hat ${nm[i]}?`, pic: circlePic(parts), a: ps[i], sol: `100 % − ${ps.filter((_, k) => k !== i).join(' % − ')} % = ${ps[i]} %`, hint: 'Alle Teile zusammen ergeben 100 %.', steps: [{ q: `${ps.filter((_, k) => k !== i).join(' + ')} = ?`, a: 100 - ps[i] }, { q: `100 − ${100 - ps[i]} = ?`, a: ps[i] }] };
    if (t === 'anz') return { q: `${N} Kinder wurden befragt. Wie viele mögen ${nm[i]} am liebsten?`, pic: circlePic(parts), a: N * ps[i] / 100, sol: `${ps[i]} % von ${N} = ${N} : 100 · ${ps[i]} = ${N * ps[i] / 100}`, hint: `${ps[i]} % von ${N}: zuerst ${N} : 100.`, steps: [{ q: `1 % von ${N} = ?`, a: N / 100 }, { q: `${ps[i]} % = ${N / 100} · ${ps[i]} = ?`, a: N * ps[i] / 100 }] };
    return { q: `Um wie viele Prozentpunkte ist ${nm[i]} ${ps[i] >= ps[j] ? 'beliebter' : 'weniger beliebt'} als ${nm[j]}?`, pic: circlePic(parts), a: Math.abs(ps[i] - ps[j]), sol: `${ps[i]} % und ${ps[j]} % → ${Math.abs(ps[i] - ps[j])} Prozentpunkte`, hint: 'Lies beide Prozentzahlen ab und rechne den Unterschied.', steps: [{ q: `${Math.max(ps[i], ps[j])} − ${Math.min(ps[i], ps[j])} = ?`, a: Math.abs(ps[i] - ps[j]) }] };
  }
});
skill('streifen', {
  short: 'Streifen', unit: '6.11.2', name: 'Streifendiagramm zeichnen', lz: 'Du stellst Angaben mit einem Streifendiagramm dar.', merk: ['Gesamtlänge wählen, z. B. 10 cm = 100 %.', '30 % von 10 cm = 3 cm, 1 % = 1 mm.', 'Teillängen zusammen = ganze Länge.'],
  gen(L) {
    const len = pick(L === 1 ? [10, 20] : [10, 12, 15, 20, 25]); const p = pick([10, 20, 25, 30, 40, 50, 60, 75]); const r = len * p / 100;
    return { q: `Ein Streifendiagramm ist ${len} cm lang (= 100 %). Wie lang ist der Abschnitt für ${p} % (in cm)?`, a: r, sol: `${len} : 100 · ${p} = ${fmt(r)} cm`, hint: `1 % = ${fmt(len / 100)} cm. Dann mal ${p}.`, steps: [{ q: `1 % = ${len} : 100 = ?`, a: len / 100 }, { q: `${fmt(len / 100)} · ${p} = ?`, a: r }] };
  }
});
skill('wahrsch', {
  short: 'P', unit: '6.11.3', name: 'Wahrscheinlichkeit', lz: 'Du bestimmst Wahrscheinlichkeiten als günstige durch mögliche Ergebnisse.', merk: ['Wahrscheinlichkeit = günstige Ergebnisse : mögliche Ergebnisse.', 'Würfel: P(gerade) = 3/6 = 1/2.', 'Gilt nur, wenn alle Ergebnisse gleich möglich sind.'],
  gen(L) {
    const T = pick(L === 1 ? ['wuerfel', 'muenze', 'rad'] : ['wuerfel', 'rad', 'kugeln']);
    if (T === 'muenze') return { kind: 'frac', q: 'Du wirfst eine Münze. Wie gross ist die Wahrscheinlichkeit für «Kopf»? (als Bruch)', fa: [1, 2], sol: '1 günstiges von 2 möglichen: 1/2', hint: 'Wie viele Seiten hat die Münze? Wie viele davon sind «Kopf»?', steps: [{ q: 'Mögliche Ergebnisse = ?', a: 2 }, { q: 'Günstige Ergebnisse = ?', a: 1 }] };
    if (T === 'wuerfel') { const [txt, g] = pick([['eine 6', 1], ['eine gerade Zahl', 3], ['eine Zahl kleiner als 3', 2], ['höchstens eine 4', 4], ['eine Zahl grösser als 4', 2], ['eine 1 oder eine 2 oder eine 3', 3]]); const f = fr(g, 6);
      return { kind: 'frac', q: `Du würfelst einmal. Wie gross ist die Wahrscheinlichkeit für ${txt}? (als Bruch)`, fa: [f.n, f.d], sol: `${g} günstige von 6 möglichen: ${F(g, 6)}${f.d !== 6 ? ' = ' + fs(f) : ''}`, hint: 'Ein Würfel hat 6 mögliche Ergebnisse. Zähle die günstigen.', steps: [{ q: 'Mögliche Ergebnisse = ?', a: 6 }, { q: 'Günstige Ergebnisse = ?', a: g }] }; }
    if (T === 'rad') { const n = pick([4, 5, 8, 10, 12]), k = ri(1, n - 1); const f = fr(k, n);
      return { kind: 'frac', q: `Ein Glücksrad hat ${n} gleich grosse Felder, ${k} davon sind rot. Wie gross ist die Wahrscheinlichkeit für Rot? (als Bruch)`, pic: piePic(n, k), fa: [f.n, f.d], sol: `${k} von ${n}: ${F(k, n)}${f.d !== n ? ' = ' + fs(f) : ''}`, hint: 'Günstige (rote) Felder durch alle Felder.', steps: [{ q: 'Mögliche Felder = ?', a: n }, { q: 'Rote Felder = ?', a: k }] }; }
    const r = ri(1, 6), b = ri(1, 6), g = ri(0, 4); const n = r + b + g; const f = fr(r, n);
    return { kind: 'frac', q: `In einem Sack sind ${r} rote, ${b} blaue${g ? ` und ${g} grüne` : ''} Kugeln. Du ziehst blind eine. Wahrscheinlichkeit für Rot? (als Bruch)`, fa: [f.n, f.d], sol: `${r} von ${n}: ${F(r, n)}${f.d !== n ? ' = ' + fs(f) : ''}`, hint: 'Zähle zuerst alle Kugeln.', steps: [{ q: 'Alle Kugeln = ?', a: n }, { q: 'Rote Kugeln = ?', a: r }] };
  }
});
skill('zufallDenken', {
  short: 'Zufall', unit: '6.11.3', name: 'Vermutungen zum Zufall begründen', lz: 'Du begründest Vermutungen zu Zufall und Wahrscheinlichkeit.', merk: ['Der Würfel hat kein Gedächtnis! Nach drei Sechsen ist die 6 nicht seltener.', 'Jede Zahl beim fairen Würfel: 1/6.', 'Bei vielen Würfen nähern sich die Häufigkeiten an: 600 Würfe → etwa 100-mal die 6.'],
  gen(L) {
    if (Math.random() < .5) { const n = pick([60, 120, 300, 600, 1200]); const [txt, k] = pick([['eine 6', 6], ['eine gerade Zahl', 2], ['eine 1 oder eine 2', 3]]);
      return { q: `Du würfelst ${n}-mal. Wie oft erwartest du ungefähr ${txt}?`, a: n / k, sol: `P = 1/${k} → ${n} : ${k} = ${n / k}`, hint: `Die Wahrscheinlichkeit ist 1/${k}. Also ungefähr jeder ${k}. Wurf.`, steps: [{ q: `${n} : ${k} = ?`, a: n / k }] }; }
    return choice('Lea hat dreimal hintereinander eine 6 gewürfelt. Was stimmt beim nächsten Wurf?', 'Die 6 ist gleich wahrscheinlich wie jede andere Zahl.', ['Eine 6 ist jetzt sehr unwahrscheinlich.', 'Es kommt sicher wieder eine 6.', 'Jetzt kommt sicher eine 1.'], { sol: 'Der Würfel hat kein Gedächtnis: Jede Zahl hat immer 1/6.', hint: 'Weiss der Würfel, was vorher kam?', steps: [{ q: 'Wie viele Seiten hat der Würfel?', a: 6 }] });
  }
});
})();
