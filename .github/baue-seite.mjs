// Stellt die Webseite für GitHub Pages zusammen: jedes Spiel aus spiele/spiele.json
// kommt in einen eigenen Unterordner, dazu die Startseite mit allen Kacheln.
import fs from 'node:fs';
import path from 'node:path';

const ziel = process.argv[2] || '_site';
const spiele = JSON.parse(fs.readFileSync('spiele/spiele.json', 'utf8'));
fs.rmSync(ziel, { recursive: true, force: true });
fs.mkdirSync(ziel, { recursive: true });

const gesehen = new Set();
for (const s of spiele) {
  if (!/^[a-z0-9-]+$/.test(s.pfad)) throw new Error(`Ungültiger pfad: ${s.pfad}`);
  if (gesehen.has(s.pfad)) throw new Error(`pfad doppelt: ${s.pfad}`);
  gesehen.add(s.pfad);
  if (!fs.existsSync(path.join(s.ordner, 'index.html'))) throw new Error(`Keine index.html in ${s.ordner}`);
  fs.cpSync(s.ordner, path.join(ziel, s.pfad), { recursive: true });
  fs.rmSync(path.join(ziel, s.pfad, 'README.md'), { force: true });
}

// Klassenübersicht (Punkte aller Spiele) und gemeinsame Einstellung «Schrift und Vorlesen»
fs.cpSync('spiele/klasse', path.join(ziel, 'klasse'), { recursive: true });
fs.copyFileSync('spiele/zugang.js', path.join(ziel, 'zugang.js'));
for (const s of spiele) {
  const z = path.join(s.ordner, 'zugang.js');
  if (fs.existsSync(z) && fs.readFileSync(z, 'utf8') !== fs.readFileSync('spiele/zugang.js', 'utf8')) console.warn(`Hinweis: ${z} weicht von spiele/zugang.js ab`);
}

const html = fs.readFileSync('spiele/startseite/index.html', 'utf8')
  .replace('/*SPIELE*/[]', JSON.stringify(spiele.map(({ ordner, ...rest }) => rest)).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(ziel, 'index.html'), html);
fs.writeFileSync(path.join(ziel, '.nojekyll'), '');
console.log(`${spiele.length} Spiele: ${spiele.map(s => '/' + s.pfad + '/').join(' ')}`);
