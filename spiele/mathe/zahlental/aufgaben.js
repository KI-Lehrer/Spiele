/* Die Chroniken von Zahlental – Kapitel, Lernziele und Aufgaben-Generatoren
   Alle Aufgaben werden zufällig erzeugt, passend zu den Lernzielen des Lehrmittels
   (Mathematik 6, Themenbuch und Arbeitshefte). Es werden keine Buchaufgaben kopiert. */
(function () {
'use strict';

/* ---------- Kapitel und Teilkapitel (Reihenfolge NIE ändern, nur hinten anfügen: sie steckt im Freischalt-Code) ---------- */
const UNITS = [
  ['6.1.1', 'Brüche'], ['6.1.2', 'Teiler und Vielfache'], ['6.1.3', 'Erweitern und Kürzen'],
  ['6.2.1', 'Raster und Koordinaten'],
  ['6.3.1', 'Dezimalzahlen'], ['6.3.2', 'Brüche und Dezimalzahlen'], ['6.3.3', 'Zahlen ordnen'],
  ['6.4.1', 'Proportionalität'], ['6.4.2', 'Umgekehrte Proportionalität'], ['6.4.3', 'Wertepaare und Wertetabellen'],
  ['6.5.1', 'Addieren und Subtrahieren'], ['6.5.2', 'Malnehmen und Teilen'], ['6.5.3', 'Überschlagen und geschickt rechnen'],
  ['6.6.1', 'Formen'], ['6.6.2', 'Grundkonstruktionen'],
  ['6.7.1', 'Flächen'], ['6.7.2', 'Volumen'], ['6.7.3', 'Textaufgaben'],
  ['6.8.1', 'Anteile'], ['6.8.2', 'Bruchrechnen'], ['6.8.3', 'Prozente'], ['6.8.4', 'Zahlen untersuchen'],
  ['6.9.1', 'Terme und Klammern'], ['6.9.2', 'Gleichungen'], ['6.9.3', 'Datenauswertung'],
  ['6.10.1', 'Körper'], ['6.10.2', 'Ansichten und Pläne'],
  ['6.11.1', 'Kombinatorik'], ['6.11.2', 'Diagramme'], ['6.11.3', 'Zufall und Chancen']
].map(([id, name], i) => ({ id, name, i }));

const CHAPTERS = [
  { id: '6.1', name: 'Brüche', gebiet: 'Bruchwald' },
  { id: '6.2', name: 'Raster und Koordinaten', gebiet: 'Kartenturm' },
  { id: '6.3', name: 'Dezimalzahlen und Brüche', gebiet: 'Kommahafen' },
  { id: '6.4', name: 'Proportionalität', gebiet: 'Händlerstrasse' },
  { id: '6.5', name: 'Rechenoperationen', gebiet: 'Rechenmühle' },
  { id: '6.6', name: 'Formen und Grundkonstruktionen', gebiet: 'Formenfels' },
  { id: '6.7', name: 'Flächen und Volumen', gebiet: 'Baumeisterdorf' },
  { id: '6.8', name: 'Anteile, Brüche, Prozente', gebiet: 'Marktplatz' },
  { id: '6.9', name: 'Terme und Gleichungen', gebiet: 'Rätselbrücke' },
  { id: '6.10', name: 'Körper und Ansichten', gebiet: 'Würfelwerkstatt' },
  { id: '6.11', name: 'Kombinatorik und Zufall', gebiet: 'Glücksjahrmarkt' }
];
CHAPTERS.forEach(c => { c.ready = true; });
CHAPTERS.forEach(c => { c.units = UNITS.filter(u => u.id.startsWith(c.id + '.')); });
UNITS.forEach(u => { u.chapter = CHAPTERS.find(c => u.id.startsWith(c.id + '.')); u.ready = !!u.chapter.ready; });

/* ---------- Hilfsfunktionen ---------- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const P10 = n => Math.pow(10, n);
// Dezimalzahl als ganze Zahl + Anzahl Stellen nach dem Punkt: {n: 345, d: 2} = 3.45
const D = (n, d) => norm({ n, d });
function norm(x) { let { n, d } = x; while (d > 0 && n % 10 === 0) { n /= 10; d--; } return { n, d }; }
const val = x => x.n / P10(x.d);
function str(x, minD) { const d = Math.max(x.d, minD || 0); const n = x.n * P10(d - x.d); const neg = n < 0; let s = String(Math.abs(n)); if (d > 0) { s = s.padStart(d + 1, '0'); s = s.slice(0, -d) + '.' + s.slice(-d); } return (neg ? '−' : '') + s; }
const S = x => str(x);
function lift(x, d) { return x.n * P10(d - x.d); }
function add(a, b) { const d = Math.max(a.d, b.d); return D(lift(a, d) + lift(b, d), d); }
function sub(a, b) { const d = Math.max(a.d, b.d); return D(lift(a, d) - lift(b, d), d); }
function mul(a, b) { return D(a.n * b.n, a.d + b.d); }
// Zahl mit d Stellen nach dem Punkt, letzte Ziffer nicht 0
function dec(lo, hi, d) { const n = ri(lo * P10(d), hi * P10(d)); if (d > 0 && n % 10 === 0) return dec(lo, hi, d); return D(n, d); }
const int = n => D(n, 0);
const fmtNum = v => { let s = (Math.round(v * 1e9) / 1e9).toString(); return s; };

/* Antwort des Kindes lesen: Komma oder Punkt, Leerzeichen und Apostroph erlaubt */
function parseAnswer(s) {
  if (s == null) return NaN; s = String(s).trim().replace(/[\s'’]/g, '').replace(',', '.').replace('−', '-');
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return NaN; return parseFloat(s);
}
const same = (a, b) => Math.abs(a - b) < 1e-9;
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => a / gcd(a, b) * b;
const fr = (n, d) => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
const fs = f => f.d === 1 ? String(f.n) : f.n + '/' + f.d;
/* Bruch lesen: «3/4», «1 1/2» (gemischt), ganze Zahl oder Dezimalzahl */
function parseFrac(s) {
  if (s == null) return null; s = String(s).trim().replace(/[’']/g, '').replace(',', '.').replace('−', '-').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ');
  let m = s.match(/^(-?\d+) (\d+)\/(\d+)$/); if (m) { const w = +m[1], n = +m[2], d = +m[3]; if (!d) return null; return { n: w * d + n, d, ok: gcd(n, d) === 1 }; }
  m = s.match(/^(-?\d+)\/(\d+)$/); if (m) { const n = +m[1], d = +m[2]; if (!d) return null; return { n, d, ok: gcd(n, d) === 1 }; }
  const v = parseAnswer(s); if (isNaN(v)) return null; return { n: v, d: 1, ok: Number.isInteger(v) };
}

/* ---------- Lernziele (Fähigkeiten) ---------- */
const SK = {};
function skill(id, o) { SK[id] = Object.assign({ id }, o); }

/* 6.5.1 Addieren und Subtrahieren */
const M_ADD = ['Punkt unter Punkt, Stelle unter Stelle.', 'Fehlende Stellen mit Nullen füllen: 0.8 = 0.80.', 'Von rechts nach links rechnen.', 'Stolperfalle: 0.8 heisst 8 Zehntel, nicht 8 Hundertstel!'];
skill('add', {
  short: '+', unit: '6.5.1', name: 'Dezimalzahlen addieren', lz: 'Du addierst Dezimalzahlen im Kopf, halbschriftlich oder schriftlich.', merk: M_ADD,
  gen(L) {
    let a, b;
    if (L === 1) { a = dec(1, 9, 1); b = dec(1, 9, 1); }
    else if (L === 2) { a = dec(1, 9, 2); b = dec(0, 3, 1); if (Math.random() < .5) [a, b] = [b, a]; }
    else { a = dec(10, 60, ri(2, 3)); b = dec(1, 20, a.d === 3 ? 2 : 1); }
    const r = add(a, b); const d = Math.max(a.d, b.d);
    return {
      q: `${S(a)} + ${S(b)} = ?`, a: val(r), sol: `${str(a, d)} + ${str(b, d)} = ${S(r)}`,
      hint: a.d !== b.d ? `Schreibe beide Zahlen mit ${d} Stellen nach dem Punkt: ${str(a, d)} + ${str(b, d)}. Dann Punkt unter Punkt.` : `Rechne ohne Punkt: ${lift(a, d)} + ${lift(b, d)}. Setze danach den Punkt wieder an die gleiche Stelle.`,
      steps: [
        { q: (a.d !== b.d ? `Fülle mit Nullen auf: ${S(a)} + ${S(b)} = ${str(a, d)} + ${str(b, d)}. ` : '') + `Rechne ohne Punkt: ${lift(a, d)} + ${lift(b, d)} = ?`, a: lift(a, d) + lift(b, d) },
        { q: `Beide Zahlen hatten ${d} Stelle${d > 1 ? 'n' : ''} nach dem Punkt. Setze den Punkt: ${S(a)} + ${S(b)} = ?`, a: val(r) }
      ],
      sach: [
        `Ein Mehlsack wiegt ${S(a)} kg. Herr Mahlstein schüttet noch ${S(b)} kg Mehl dazu. Wie viele kg sind jetzt im Sack?`,
        `Der Mühlbach ist am Morgen ${S(a)} m breit. Nach dem Regen ist er ${S(b)} m breiter. Wie breit ist er jetzt (in m)?`,
        `Ein Brot kostet ${str(a, 2)} Fr., ein Zopf ${str(b, 2)} Fr. Wie viel kostet beides zusammen (in Fr.)?`,
        `Am Montag regnet es ${S(a)} mm, am Dienstag ${S(b)} mm. Wie viele mm sind es zusammen?`,
        `Eine Wanderung hat zwei Teile: ${S(a)} km bis zur Mühle und ${S(b)} km bis zum Turm. Wie lang ist sie total (in km)?`
      ].filter((x, i) => d <= 2 || i !== 2)
    };
  }
});
skill('sub', {
  short: '−', unit: '6.5.1', name: 'Dezimalzahlen subtrahieren', lz: 'Du subtrahierst Dezimalzahlen und machst die Probe mit der Umkehraufgabe.', merk: M_ADD.concat(['Probe: Ergebnis + abgezogene Zahl = Startzahl.', 'Oder ergänzen: von der kleinen Zahl in Schritten zur grossen.']),
  gen(L) {
    let a, b;
    if (L === 1) { a = dec(4, 9, 1); b = dec(1, 3, 1); }
    else if (L === 2) { a = dec(3, 9, ri(1, 2)); b = dec(0, 2, a.d === 1 ? 2 : 1); }
    else { a = Math.random() < .5 ? int(ri(5, 30)) : dec(10, 40, 1); b = dec(1, 4, ri(2, 3)); }
    if (val(b) >= val(a)) [a, b] = [b, a];
    const r = sub(a, b); const d = Math.max(a.d, b.d);
    return {
      q: `${S(a)} − ${S(b)} = ?`, a: val(r), sol: `${str(a, d)} − ${str(b, d)} = ${S(r)}   Probe: ${S(r)} + ${S(b)} = ${S(a)} ✔`,
      hint: a.d !== b.d ? `Fülle zuerst mit Nullen auf: ${str(a, d)} − ${str(b, d)}. Dann von rechts nach links.` : `Rechne ohne Punkt: ${lift(a, d)} − ${lift(b, d)}. Setze danach den Punkt wieder. Probe mit der Umkehraufgabe!`,
      steps: [
        { q: (a.d !== b.d ? `Mit Nullen aufgefüllt: ${str(a, d)} − ${str(b, d)}. ` : '') + `Rechne ohne Punkt: ${lift(a, d)} − ${lift(b, d)} = ?`, a: lift(a, d) - lift(b, d) },
        { q: `Setze den Punkt (${d} Stelle${d > 1 ? 'n' : ''} nach dem Punkt): ${S(a)} − ${S(b)} = ?`, a: val(r) }
      ],
      sach: [
        `Im Mehlkasten sind ${S(a)} kg Mehl. Die Bäckerin holt ${S(b)} kg. Wie viele kg bleiben?`,
        `Der Weg zur Mühle ist ${S(a)} km lang. Du bist schon ${S(b)} km gegangen. Wie viele km fehlen noch?`,
        `Herr Mahlstein hat ${str(a, 2)} Fr. im Beutel. Er bezahlt ${str(b, 2)} Fr. für Schmieröl. Wie viel Geld bleibt ihm (in Fr.)?`,
        `Ein Kürbis wiegt ${S(a)} kg, ein Apfelkorb ${S(b)} kg. Wie viel schwerer ist der Kürbis (in kg)?`,
        `Ein Seil ist ${S(a)} m lang. Davon schneidest du ${S(b)} m ab. Wie lang ist der Rest (in m)?`
      ].filter((x, i) => d <= 2 || i !== 2)
    };
  }
});
skill('punkt', {
  short: 'Punkt', unit: '6.5.1', name: 'Dezimalpunkt richtig setzen', lz: 'Du setzt in einer Addition oder Subtraktion die Dezimalpunkte so, dass die Gleichung stimmt.', merk: ['Mach einen Überschlag: Wie gross ist das Ergebnis ungefähr?', 'Prüfe jede Möglichkeit mit Punkt unter Punkt.', '0.8 = 8 Zehntel, 0.08 = 8 Hundertstel.'],
  gen(L) {
    const a = L === 1 ? dec(1, 9, 1) : dec(1, 9, 2), b = L === 1 ? dec(1, 5, 1) : dec(0, 3, 1);
    const minus = L === 3 && val(a) > val(b);
    const r = minus ? sub(a, b) : add(a, b), op = minus ? '−' : '+';
    const variants = [[a, b], [D(a.n, a.d - 1), b], [a, D(b.n, b.d + 1)], [D(a.n, a.d + 1), b], [a, D(b.n, Math.max(0, b.d - 1))]];
    const seen = new Set(); const opts = [];
    variants.forEach(([x, y]) => { const t = `${S(x)} ${op} ${S(y)}`; if (seen.has(t)) return; seen.add(t); const v = minus ? sub(x, y) : add(x, y); opts.push({ t, ok: same(val(v), val(r)) }); });
    const os = shuffle(opts.slice(0, 4)); if (os.filter(o => o.ok).length !== 1) return SK.punkt.gen(L);
    return {
      kind: 'choice', q: `Bei welcher Rechnung ist das Ergebnis ${S(r)}?`, opts: os.map(o => o.t), ok: os.findIndex(o => o.ok),
      sol: `${S(a)} ${op} ${S(b)} = ${S(r)}`, hint: `Überschlag: Das Ergebnis ist etwa ${Math.round(val(r))}. Welche Rechnung gibt ungefähr so viel?`,
      steps: [{ q: `Rechne die erste Möglichkeit genau aus: ${os[0].t} = ?`, a: (() => { const [x, y] = os[0].t.split(` ${op} `).map(parseAnswer); return minus ? x - y : x + y; })() }]
    };
  }
});
skill('mehr', {
  short: 'Mehrere', unit: '6.5.1', ext: true, name: 'Mehrere Zahlen schriftlich rechnen', lz: 'Du addierst und subtrahierst mehrere Dezimalzahlen schriftlich.', merk: M_ADD.concat(['Bei mehreren Zahlen: Schritt für Schritt, oder alles Abzuziehende zuerst zusammenzählen.']),
  gen(L) {
    const a = dec(10, 40, ri(1, 2)), b = dec(1, 9, ri(1, 3)), c = dec(0, 5, ri(1, 2));
    if (L < 3) { const r = add(add(a, b), c); return { q: `${S(a)} + ${S(b)} + ${S(c)} = ?`, a: val(r), sach: [`Auf dem Markt kaufst du Käse für ${str(a, 2)} Fr., Brot für ${str(b, 2)} Fr. und Äpfel für ${str(c, 2)} Fr. Wie viel bezahlst du total (in Fr.)?`, `Drei Säcke wiegen ${S(a)} kg, ${S(b)} kg und ${S(c)} kg. Wie schwer sind alle zusammen (in kg)?`], sol: `= ${S(add(a, b))} + ${S(c)} = ${S(r)}`, hint: 'Zuerst die ersten zwei Zahlen addieren, dann die dritte.', steps: [{ q: `${S(a)} + ${S(b)} = ?`, a: val(add(a, b)) }, { q: `${S(add(a, b))} + ${S(c)} = ?`, a: val(r) }] }; }
    const r = sub(sub(a, b), c);
    return { q: `${S(a)} − ${S(b)} − ${S(c)} = ?`, a: val(r), sach: [`Im Fass sind ${S(a)} Liter Wasser. Am Morgen werden ${S(b)} Liter, am Abend ${S(c)} Liter gebraucht. Wie viele Liter bleiben?`], sol: `${S(a)} − (${S(b)} + ${S(c)}) = ${S(a)} − ${S(add(b, c))} = ${S(r)}`, hint: 'Zähle zuerst alles zusammen, was du abziehen musst.', steps: [{ q: `Was wird total abgezogen? ${S(b)} + ${S(c)} = ?`, a: val(add(b, c)) }, { q: `${S(a)} − ${S(add(b, c))} = ?`, a: val(r) }] };
  }
});

/* 6.5.2 Malnehmen und Teilen */
const M_MAL = ['Erst ohne Punkt rechnen, dann den Punkt setzen.', 'Stellen nach dem Punkt zusammenzählen: 1.2 · 0.3 → 1 + 1 = 2 Stellen → 0.36.', 'Mal eine Zahl kleiner als 1 macht kleiner!', 'Kontrolliere mit einem Überschlag.'];
skill('mal', {
  short: '·', unit: '6.5.2', name: 'Dezimalzahlen multiplizieren', lz: 'Du multiplizierst Dezimalzahlen im Kopf und schriftlich.', merk: M_MAL,
  gen(L) {
    let a, b;
    if (L === 1) { a = dec(0, 3, 1); b = int(ri(2, 9)); }
    else if (L === 2) { a = dec(1, 5, 1); b = dec(0, 0.9, 1); }
    else { a = dec(1, 9, 2); b = dec(0, 3, 1); }
    if (val(a) === 0) a = D(ri(1, 9), 1);
    const r = mul(a, b), dsum = a.d + b.d;
    return {
      q: `${S(a)} · ${S(b)} = ?`, a: val(r), sol: `${a.n} · ${b.n} = ${a.n * b.n} → ${dsum} Stelle${dsum !== 1 ? 'n' : ''} nach dem Punkt → ${S(r)}`,
      hint: `Rechne zuerst ${a.n} · ${b.n}. Zähle dann die Stellen nach dem Punkt.`,
      steps: [
        { q: `Ohne Punkt: ${a.n} · ${b.n} = ?`, a: a.n * b.n },
        { q: `Wie viele Stellen nach dem Punkt haben ${S(a)} und ${S(b)} zusammen?`, a: dsum },
        { q: `Setze den Punkt: ${S(a)} · ${S(b)} = ?`, a: val(r) }
      ],
      sach: b.d === 0 ? [`Ein Säckchen Haferflocken wiegt ${S(a)} kg. Wie viele kg wiegen ${S(b)} Säckchen?`, `Ein Meter Mühlenseil kostet ${str(a, 2)} Fr. Wie viel kosten ${S(b)} m (in Fr.)?`]
        : [`Ein Meter Mühlenseil kostet ${str(a, 2)} Fr. Wie viel kosten ${S(b)} m (in Fr.)?`, `Ein Liter Leinöl wiegt ${S(a)} kg. Wie viele kg wiegen ${S(b)} Liter?`, `Ein Kilogramm Kirschen kostet ${str(a, 2)} Fr. Du kaufst ${S(b)} kg. Wie viel bezahlst du (in Fr.)?`]
    };
  }
});
skill('mal10', {
  short: '· 10er', unit: '6.5.2', name: 'Mal Zehnerzahlen', lz: 'Du rechnest geschickt mit Faktoren wie 60 oder 300 (z. B. 60 · 1.24).', merk: ['Zehnerzahl zerlegen: 60 · 1.24 = 6 · 1.24 · 10.', 'Erst mit der kleinen Zahl rechnen, dann · 10 oder · 100.', '· 10: Punkt eine Stelle nach rechts. · 100: zwei Stellen.'],
  gen(L) {
    const k = ri(2, 9), m = L === 3 ? pick([10, 100]) : L === 2 ? 10 : pick([10, 100]);
    const a = L === 1 ? dec(0, 2, 1) : dec(0, 4, 2); if (val(a) === 0) return SK.mal10.gen(L);
    const f = int(k * m), small = mul(int(k), a), r = mul(f, a);
    return {
      q: `${k * m} · ${S(a)} = ?`, a: val(r), sol: `${k * m} · ${S(a)} = ${k} · ${S(a)} · ${m} = ${S(small)} · ${m} = ${S(r)}`,
      hint: `Zerlege: ${k * m} = ${k} · ${m}. Rechne zuerst ${k} · ${S(a)}.`,
      steps: [{ q: `${k} · ${S(a)} = ?`, a: val(small) }, { q: `${S(small)} · ${m} = ?`, a: val(r) }],
      sach: [`Ein Brötchen kostet ${str(a, 2)} Fr. Die Schule bestellt ${k * m} Brötchen. Wie viel kostet das (in Fr.)?`]
    };
  }
});
skill('teil', {
  short: ':', unit: '6.5.2', name: 'Dezimalzahlen dividieren', lz: 'Du dividierst Dezimalzahlen im Kopf und schriftlich.', merk: ['Punkt bei beiden Zahlen gleich weit schieben, bis der Divisor ganz ist: 4.8 : 0.6 = 48 : 6 = 8.', 'Der Quotient bleibt gleich.', 'Probe mit der Umkehraufgabe: 8 · 0.6 = 4.8 ✔', 'Durch eine Zahl kleiner als 1 teilen macht grösser!'],
  gen(L) {
    let b, q;
    if (L === 1) { b = int(ri(2, 9)); q = dec(0, 2, 1); if (val(q) === 0) q = D(ri(1, 9), 1); }
    else if (L === 2) { b = D(ri(2, 9), 1); q = int(ri(2, 12)); }
    else { b = Math.random() < .5 ? D(ri(11, 25), 2) : D(ri(2, 9), 1); q = Math.random() < .5 ? int(ri(3, 15)) : D(ri(11, 49), 1); }
    const a = mul(b, q);
    const s = b.d; const a2 = D(lift(a, Math.max(a.d, s)) , Math.max(a.d, s) - s), b2 = int(b.n);
    const st = s > 0 ? [{ q: `Schiebe bei beiden Zahlen den Punkt um ${s} Stelle${s > 1 ? 'n' : ''} nach rechts: ${S(a)} : ${S(b)} = ${S(a2)} : ? `, a: val(b2) }, { q: `${S(a2)} : ${S(b2)} = ?`, a: val(q) }]
      : [{ q: `Rechne ohne Punkt: ${a.n} : ${b.n} = ?`, a: a.n / b.n }, { q: `${S(a)} hat ${a.d} Stelle${a.d !== 1 ? 'n' : ''} nach dem Punkt. Setze den Punkt: ${S(a)} : ${S(b)} = ?`, a: val(q) }];
    if (s === 0 && (a.d === 0 || a.n % b.n !== 0)) return SK.teil.gen(L);
    return {
      q: `${S(a)} : ${S(b)} = ?`, a: val(q), sol: (s > 0 ? `${S(a)} : ${S(b)} = ${S(a2)} : ${S(b2)} = ${S(q)}` : `${S(a)} : ${S(b)} = ${S(q)}`) + `   Probe: ${S(q)} · ${S(b)} = ${S(a)} ✔`,
      hint: s > 0 ? `Schiebe den Punkt bei beiden Zahlen gleich weit, bis ${S(b)} eine ganze Zahl ist.` : `Rechne ohne Punkt und setze ihn dann wieder an die gleiche Stelle.`,
      steps: st,
      sach: [`${S(a)} kg Mehl werden in Säckchen zu je ${S(b)} kg abgefüllt. Wie viele Säckchen gibt das?`, `${S(a)} m Seil werden in ${S(b)} m lange Stücke geschnitten. Wie viele Stücke gibt das?`, `${S(a)} Liter Most werden in Flaschen zu ${S(b)} Liter gefüllt. Wie viele Flaschen werden voll?`].slice(s > 0 && Number.isInteger(val(q)) ? 0 : 2)
    };
  }
});
skill('teil10', {
  short: ': 10er', unit: '6.5.2', name: 'Durch Zehnerzahlen teilen', lz: 'Du teilst geschickt durch Zahlen wie 30 oder 300 (z. B. 0.12 : 30).', merk: ['Divisor zerlegen: 0.12 : 30 = 0.12 : 3 : 10.', 'Zuerst durch die kleine Zahl, dann : 10 oder : 100.', ': 10 heisst Punkt eine Stelle nach links.', 'Probe: 0.004 · 30 = 0.12 ✔'],
  gen(L) {
    const k = ri(2, 9), m = L === 3 ? 100 : 10;
    const q = L === 1 ? int(ri(2, 12)) : dec(0, 0.9, ri(1, 2)); if (val(q) === 0) return SK.teil10.gen(L);
    const r = L === 1 ? q : q; const a = mul(int(k * m), r);
    const mid = D(a.n, a.d); const afterK = D(a.n / k, a.d); // a : k
    if (a.n % k !== 0) return SK.teil10.gen(L);
    return {
      q: `${S(a)} : ${k * m} = ?`, a: val(r), sol: `${S(a)} : ${k * m} = ${S(a)} : ${k} : ${m} = ${S(norm(afterK))} : ${m} = ${S(r)}`,
      hint: `Zerlege ${k * m} = ${k} · ${m}. Teile zuerst durch ${k}, dann durch ${m}.`,
      steps: [{ q: `${S(mid)} : ${k} = ?`, a: val(afterK) }, { q: `${S(norm(afterK))} : ${m} = ?`, a: val(r) }],
      sach: L === 1 ? [`Für ${k * m} Kinder gibt es ${S(a)} Äpfel. Wie viele Äpfel bekommt jedes Kind?`] : [`${S(a)} kg Salz werden gerecht auf ${k * m} Säckchen verteilt. Wie viele kg kommen in jedes Säckchen?`]
    };
  }
});

/* 6.5.3 Überschlagen und geschickt rechnen */
skill('ueber', {
  short: '≈', unit: '6.5.3', name: 'Überschlagen', lz: 'Mit einem Überschlag findest du das ungefähre Ergebnis und prüfst, ob der Punkt stimmt.', merk: ['Erst ungefähr, dann genau.', 'Runde so, dass du leicht im Kopf rechnen kannst: 19.8 · 4.9 ≈ 20 · 5 = 100.', 'Wähle Zahlen, die gut zusammenpassen: 48.6 : 6.1 ≈ 48 : 6 = 8.', '0 bis 4 abrunden, 5 bis 9 aufrunden.'],
  gen(L) {
    const r1 = L === 1 ? pick([2, 3, 4, 5, 10, 20]) : L === 2 ? pick([10, 20, 30, 40, 50]) : pick([20, 30, 40, 60, 80]);
    const r2 = L === 1 ? ri(2, 9) : ri(3, 9);
    const a = D(r1 * 10 + pick([-2, -1, 1, 2]), 1), b = D(r2 * 10 + pick([-1, 1]), 1);
    const div = L === 3 && Math.random() < .6;
    const r = mul(a, b); const x = div ? a : r; const qs = div ? `${S(r)} : ${S(b)}` : `${S(a)} · ${S(b)}`;
    const est = div ? r1 : r1 * r2;
    const opts = shuffle([x, D(x.n, x.d + 1), D(x.n * 10, x.d), D(x.n, x.d + 2)].map(norm).map(S));
    const correct = S(x);
    return {
      kind: 'choice', q: `${qs} = ?`, story: 'Mach zuerst einen Überschlag. Welches Ergebnis stimmt?', opts, ok: opts.indexOf(correct),
      sol: div ? `${S(r)} : ${S(b)} ≈ ${r1 * r2} : ${r2} = ${r1} → ${correct}` : `${S(a)} · ${S(b)} ≈ ${r1} · ${r2} = ${est} → ${correct}`,
      hint: div ? `Runde ${S(b)} auf ${r2}. Wie oft passt ${r2} etwa in ${Math.round(val(r))}?` : `Runde: ${S(a)} ≈ ${r1} und ${S(b)} ≈ ${r2}.`,
      steps: div ? [{ q: `Runde ${S(b)} auf Einer:`, a: r2 }, { q: `Überschlag: ${r1 * r2} : ${r2} = ?`, a: r1 }] : [{ q: `Runde ${S(a)} auf eine gut rechenbare Zahl:`, a: r1, alt: [Math.round(val(a))] }, { q: `Runde ${S(b)} auf Einer:`, a: r2 }, { q: `Überschlag: ${r1} · ${r2} = ?`, a: est }]
    };
  }
});
skill('geschickt', {
  short: 'Geschickt', unit: '6.5.3', name: 'Geschickt rechnen', lz: 'Du veränderst die Reihenfolge, damit eine Rechnung einfacher wird.', merk: ['Bei + und bei · darfst du die Reihenfolge ändern.', 'Suche Partner: 25 · 4 = 100, 2 · 5 = 10, 2.5 + 7.5 = 10.', 'Rechne die Partner zuerst.'],
  gen(L) {
    if (L === 1) { const [p, q] = pick([[25, 4], [2, 5], [20, 5], [50, 2], [4, 25]]); const x = ri(3, 19); const ord = shuffle([p, x, q]); return { q: `${ord.join(' · ')} = ?`, a: p * q * x, sol: `${p} · ${q} = ${p * q}, dann · ${x} = ${p * q * x}`, hint: `Welche zwei Zahlen geben zusammen eine runde Zahl? ${p} · ${q}!`, steps: [{ q: `${p} · ${q} = ?`, a: p * q }, { q: `${p * q} · ${x} = ?`, a: p * q * x }] }; }
    if (L === 2) { const a = dec(1, 9, 1); const c = sub(int(Math.ceil(val(a)) + ri(0, 3)), a); const b = dec(1, 9, ri(1, 2)); const ord = shuffle([a, b, c]); const s1 = add(a, c), r = add(s1, b); return { q: `${ord.map(S).join(' + ')} = ?`, a: val(r), sol: `${S(a)} + ${S(c)} = ${S(s1)}, dann + ${S(b)} = ${S(r)}`, hint: `${S(a)} und ${S(c)} ergeben zusammen eine ganze Zahl.`, steps: [{ q: `${S(a)} + ${S(c)} = ?`, a: val(s1) }, { q: `${S(s1)} + ${S(b)} = ?`, a: val(r) }] }; }
    const [p, q] = pick([[D(25, 2), int(4)], [D(125, 1), int(8)], [D(25, 1), int(4)], [D(5, 1), int(2)]]); const x = int(ri(3, 29)); const pq = mul(p, q), r = mul(pq, x); const ord = shuffle([p, x, q]);
    return { q: `${ord.map(S).join(' · ')} = ?`, a: val(r), sol: `${S(p)} · ${S(q)} = ${S(pq)}, dann · ${S(x)} = ${S(r)}`, hint: `Suche die Partner: ${S(p)} · ${S(q)} gibt eine runde Zahl.`, steps: [{ q: `${S(p)} · ${S(q)} = ?`, a: val(pq) }, { q: `${S(pq)} · ${S(x)} = ?`, a: val(r) }] };
  }
});
skill('trick', {
  short: 'Tricks', unit: '6.5.3', name: 'Mal 5, 50, 9, 99', lz: 'Du kennst Tricks, um mit 5, 50, 500, 9, 99 und 999 zu multiplizieren.', merk: ['· 5 = · 10 : 2     · 50 = · 100 : 2', '· 9 = · 10 − 1-mal     · 99 = · 100 − 1-mal', 'Beispiel: 48 · 9 = 480 − 48 = 432'],
  gen(L) {
    const t = L === 1 ? pick([5, 9]) : L === 2 ? pick([5, 50, 9, 99]) : pick([50, 500, 99, 999]);
    const x = t === 5 || t === 50 || t === 500 ? 2 * ri(6, 49) : ri(12, 89);
    const big = t === 5 || t === 9 ? 10 : t === 50 || t === 99 ? 100 : 1000;
    const r = x * t; const sach = [`Ein Eintritt ins Mühlenmuseum kostet ${t} Fr. Es kommen ${x} Kinder. Wie viel kostet das total (in Fr.)?`, `Eine Kiste enthält ${t} Nüsse. Wie viele Nüsse sind in ${x} Kisten?`];
    if (t % 10 === 5 || t === 50 || t === 500) return { q: `${x} · ${t} = ?`, a: r, sach, sol: `${x} · ${big} = ${x * big}, dann : 2 = ${r}`, hint: `· ${t} ist das Gleiche wie · ${big} und dann : 2.`, steps: [{ q: `${x} · ${big} = ?`, a: x * big }, { q: `${x * big} : 2 = ?`, a: r }] };
    return { q: `${x} · ${t} = ?`, a: r, sach, sol: `${x} · ${big} − ${x} = ${x * big} − ${x} = ${r}`, hint: `· ${t} ist · ${big} und dann einmal ${x} weniger.`, steps: [{ q: `${x} · ${big} = ?`, a: x * big }, { q: `${x * big} − ${x} = ?`, a: r }] };
  }
});
skill('klammer', {
  short: '( )', unit: '6.5.3', ext: true, name: 'Rechnungen mit Klammern vereinfachen', lz: 'Du vereinfachst Rechnungen mit gleichen Faktoren.', merk: ['7.5 · 4 + 2.5 · 4 = (7.5 + 2.5) · 4 = 10 · 4 = 40', 'Gleichen Faktor ausklammern, zuerst die Klammer rechnen.'],
  gen(L) {
    const a = dec(1, 9, 1); const tot = int(Math.ceil(val(a)) + ri(1, 5)); const b = sub(tot, a); const c = int(ri(3, 12));
    if (L === 3 && Math.random() < .5) { const big = add(tot, a); const r = mul(sub(big, a), c); return { q: `${S(big)} · ${S(c)} − ${S(a)} · ${S(c)} = ?`, a: val(r), sol: `(${S(big)} − ${S(a)}) · ${S(c)} = ${S(tot)} · ${S(c)} = ${S(r)}`, hint: `Beide Teile haben · ${S(c)}. Rechne zuerst ${S(big)} − ${S(a)}.`, steps: [{ q: `${S(big)} − ${S(a)} = ?`, a: val(tot) }, { q: `${S(tot)} · ${S(c)} = ?`, a: val(r) }] }; }
    const r = mul(tot, c);
    return { q: `${S(a)} · ${S(c)} + ${S(b)} · ${S(c)} = ?`, a: val(r), sol: `(${S(a)} + ${S(b)}) · ${S(c)} = ${S(tot)} · ${S(c)} = ${S(r)}`, hint: `Beide Teile haben · ${S(c)}. Rechne zuerst ${S(a)} + ${S(b)}.`, steps: [{ q: `${S(a)} + ${S(b)} = ?`, a: val(tot) }, { q: `${S(tot)} · ${S(c)} = ?`, a: val(r) }] };
  }
});

/* Vorgerechnetes Beispiel: neue Aufgabe der gleichen Art, mit allen Schritten gelöst */
function example(id, L) { const t = SK[id].gen(Math.max(1, L - 1)); return { q: t.kind === 'choice' ? t.q + '  (' + t.opts.join(' / ') + ')' : t.q, pic: t.pic, steps: t.steps.map(s => s.q.replace(/\?\s*$/, '') + ' ' + fmtNum(s.a)), sol: t.sol }; }
/* Lösung als Text */
function ansText(t) { if (t.kind === 'choice') return t.opts[t.ok]; if (t.kind === 'frac') return fs({ n: t.fa[0], d: t.fa[1] }); return fmtNum(t.a); }

/* ---------- Aufgaben-Varianten: damit sich Aufgaben nicht wiederholen ----------
   Zuletzt gestellte Aufgaben werden gemerkt und nicht gleich wieder gestellt. Dazu wandelt das Spiel
   Rechenaufgaben ab und zu in eine andere Form um:
   «Lücke» (Umkehraufgabe: 3.4 + ? = 5.1), «Wahl» (richtiges Ergebnis unter typischen Fehlern finden)
   und «Detektiv» (ein Nebelwesen hat falsch gerechnet: was ist richtig?). */
const RECENT = []; const RECENT_MAX = 40;
const NUM = "(−?[0-9][0-9'’]*(?:\\.[0-9]+)?)";
const BIN = new RegExp('^' + NUM + ' ([+−·:]) ' + NUM + ' = \\?$');
const num = s => parseAnswer(s);
function lueckeVar(t) {
  const m = t.q.match(BIN); if (!m) return null;
  const [, xs, op, ys] = m, x = num(xs), y = num(ys), r = fmtNum(t.a);
  if (isNaN(x) || isNaN(y) || !isFinite(t.a)) return null;
  const left = Math.random() < .5 && op !== ':' && op !== '−';
  // gesucht: y (rechts) oder bei + und · auch x (links)
  const want = left ? x : y, known = left ? ys : xs;
  const q = left ? `? ${op} ${ys} = ${r}` : `${xs} ${op} ? = ${r}`;
  const inv = { '+': [`${r} − ${known}`, 'Umkehraufgabe: Ergebnis minus die bekannte Zahl.'], '·': [`${r} : ${known}`, 'Umkehraufgabe: Ergebnis geteilt durch die bekannte Zahl.'],
    '−': [`${xs} − ${r}`, 'Wie viel muss man von der ersten Zahl wegnehmen, damit das Ergebnis bleibt?'], ':': [`${xs} : ${r}`, 'Durch welche Zahl teilt man? Erste Zahl geteilt durch das Ergebnis.'] }[op];
  if (op === '·' && same(Number(known.replace(/[’']/g, '')), 0)) return null;
  return { var: 'luecke', q, a: want, story: null,
    sol: `${inv[0]} = ${fmtNum(want)}   Probe: ${t.q.replace('?', r)} ✔`,
    hint: inv[1] + ` Rechne ${inv[0]}.`,
    steps: [{ q: `Umkehraufgabe: ${inv[0]} = ?`, a: want }] };
}
function wrongs(a) {
  const out = [], push = v => { v = Math.round(v * 1e9) / 1e9; if (v > 0 && !same(v, a) && !out.some(w => same(w, v))) out.push(v); };
  const ds = (String(fmtNum(a)).split('.')[1] || '').length, u = Math.pow(10, -ds) * (ds ? 1 : (Math.abs(a) >= 100 ? 10 : 1));
  push(a * 10); push(a / 10); push(a + u); push(a - u); push(a * 100); push(a + 10 * u);
  return shuffle(out);
}
function wahlVar(t) {
  if (!isFinite(t.a) || t.a <= 0) return null;
  const w = wrongs(t.a).slice(0, 3); if (w.length < 3) return null;
  const opts = shuffle([t.a].concat(w)).map(fmtNum);
  return { var: 'wahl', kind: 'choice', opts, ok: opts.indexOf(fmtNum(t.a)), q: t.q, hint: t.hint + ' Ein Überschlag hilft dir beim Auswählen.' };
}
function detektivVar(t) {
  if (!isFinite(t.a) || t.a <= 0) return null;
  const w = wrongs(t.a); if (!w.length) return null; const bad = fmtNum(w[0]);
  return { var: 'detektiv', story: /= \?\s*$/.test(t.q)
    ? `Ein verwirrtes Nebelwesen hat gerechnet: ${t.q.replace(/\?\s*$/, bad)}. Das stimmt nicht! Rechne nach: Was ist richtig?`
    : `Ein verwirrtes Nebelwesen behauptet: «${bad}». Das stimmt nicht! Rechne selbst nach.` };
}
function fracWahl(t) {
  if (t.lowest) return null;
  const [n, d] = t.fa, g = gcd(n, d), N = n / g, Dd = d / g, right = fs({ n: N, d: Dd }), out = [right];
  [[Dd, N], [N + 1, Dd], [N, Dd + 1], [Math.max(1, N - 1), Dd], [N * 2, Dd]].forEach(([a, b]) => { const f = fr(a, b), x = fs(f); if (b > 0 && !same(a / b, N / Dd) && !out.includes(x) && out.length < 4) out.push(x); });
  if (out.length < 4) return null; const opts = shuffle(out);
  return { var: 'wahl', kind: 'choice', opts, ok: opts.indexOf(right), hint: t.hint + ' Prüfe jede Möglichkeit genau.' };
}
/* Bei diesen Lernzielen passen Auswahl und Nebelwesen-Behauptung nicht (Ziffern, Würfelaugen, Höhen) */
const NO_WAHL = ['stellenwert', 'netz', 'wuerfelKippen', 'bauplan', 'minmax', 'zehnerpotenz', 'primfaktor'];
function vary(t, L) {
  if (t.noVar) return t;
  const r = Math.random(); let v = null;
  if (t.kind === 'frac') { if (r < .15 && L <= 2) v = fracWahl(t); return v ? Object.assign(t, v) : t; }
  if (t.kind !== 'num') return t;
  const wahlOk = !NO_WAHL.includes(t.skill);
  if (r < .22 && L >= 2) v = lueckeVar(t);
  if (!v && r < .34 && L <= 2 && wahlOk) v = wahlVar(t);
  else if (!v && r >= .34 && r < .44 && !t.story && wahlOk) v = detektivVar(t);
  return v ? Object.assign(t, v) : t;
}
function task(id, L, sachlich, plain) {
  let t;
  for (let k = 0; k < 8; k++) {
    t = SK[id].gen(L); t.skill = id; t.L = L; t.kind = t.kind || 'num';
    if (t.kind === 'frac') { if (!t.fa) t.fa = [t.a, 1]; t.a = t.fa[0] / t.fa[1]; }
    if (!RECENT.includes(id + '|' + t.q)) break;
  }
  RECENT.push(id + '|' + t.q); if (RECENT.length > RECENT_MAX) RECENT.shift();
  if (sachlich && t.sach && t.sach.length) { t.story = pick(t.sach); }
  else if (!plain) vary(t, L);
  return t;
}
function check(t, input) {
  if (t.kind === 'choice') return input === t.ok;
  if (t.kind === 'frac') { const f = parseFrac(input); if (!f) return false; if (!same(f.n / f.d, t.fa[0] / t.fa[1])) return false; return !t.lowest || f.ok; }
  const v = parseAnswer(input); return !isNaN(v) && same(v, t.a);
}
function checkStep(s, input) { const v = parseAnswer(input); if (isNaN(v)) return false; return same(v, s.a) || (s.alt || []).some(x => same(v, x)); }

window.ZT = { UNITS, CHAPTERS, SK, task, check, checkStep, example, parseAnswer, parseFrac, fmtNum, ansText, ri, pick, shuffle,
  H: { skill, D, norm, val, str, S, lift, add, sub, mul, dec, int, P10, same, gcd, lcm, fr, fs, ri, pick, shuffle, parseAnswer, fmtNum } };
})();
