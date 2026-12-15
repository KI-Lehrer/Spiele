/* Bild-Import: Punkte-Codes aus Screenshots oder Fotos einlesen (für die Lehrperson).
   Gleiche Datei in jedem Spielordner. Braucht jsqr.js im selben Ordner (wird bei Bedarf geladen).
   Drei Wege: Knopf «Screenshot einfügen» (auch mehrere Bilder auf einmal), Bild hineinziehen,
   oder Bild kopieren und mit Ctrl+V / Cmd+V einfügen. Ein Bild darf mehrere QR-Codes enthalten.

   Aufruf im Spiel (nach jedem Neuzeichnen der Lehrer-Ansicht erneut erlaubt):
     BildImport.binden({
       knopf: Element,            // Knopf, der die Bildauswahl öffnet
       bereich: Element,          // Fläche, auf die man Bilder ziehen kann (und die sichtbar sein muss, damit Einfügen wirkt)
       melden: (text, gut) => {}, // Rückmeldung anzeigen
       einlesen: texte => ({ namen: [...], falsch: Zahl })  // erkannte QR-Texte übernehmen
     });
*/
(function () {
  let cfg = null, input = null, busy = false;

  function loadJsQR() {
    return window.jsQR ? Promise.resolve() : new Promise((ok, no) => {
      const sc = document.createElement('script'); sc.src = 'jsqr.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc);
    });
  }

  async function toBitmap(blob) {
    if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch (e) { /* weiter mit <img> */ } }
    return new Promise((ok, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('bild')); }; im.src = u; });
  }

  // Sucht alle QR-Codes in einer Zeichenfläche: gefundene Codes werden weiss übermalt, dann wird weitergesucht.
  function scanAll(cv, found) {
    const g = cv.getContext('2d', { willReadFrequently: true });
    for (let n = 0; n < 40; n++) {
      const d = g.getImageData(0, 0, cv.width, cv.height);
      const r = window.jsQR(d.data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' });
      if (!r || !r.location) return;
      if (r.data) found.add(r.data);
      const L = r.location, P = [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner];
      const cx = P.reduce((s, p) => s + p.x, 0) / 4, cy = P.reduce((s, p) => s + p.y, 0) / 4;
      g.fillStyle = '#fff'; g.beginPath();
      P.forEach((p, i) => { const x = cx + (p.x - cx) * 1.25, y = cy + (p.y - cy) * 1.25; i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.closePath(); g.fill();
      if (!r.data) return;
    }
  }

  function draw(img, cv, sx, sy, sw, sh, max) {
    const k = Math.min(1, max / Math.max(sw, sh));
    cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  }

  // Liest alle QR-Texte aus einem Bild (Blob/File).
  async function lesen(blob) {
    await loadJsQR();
    const img = await toBitmap(blob), W = img.width, H = img.height, cv = document.createElement('canvas'), found = new Set();
    for (const mx of [1600, 1000, 2400]) { draw(img, cv, 0, 0, W, H, mx); scanAll(cv, found); if (found.size) break; }
    // Mehrere QR-Codes nebeneinander verwirren die Erkennung: zusätzlich Hälften und Viertel einzeln absuchen
    const teile = [[0, 0, .6, 1], [.4, 0, .6, 1], [0, 0, 1, .6], [0, .4, 1, .6], [0, 0, .6, .6], [.4, 0, .6, .6], [0, .4, .6, .6], [.4, .4, .6, .6]];
    if (!found.size) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) teile.push([x * .3, y * .3, .4, .4]);
    for (const [fx, fy, fw, fh] of teile) { draw(img, cv, W * fx, H * fy, W * fw, H * fh, 1200); scanAll(cv, found); }
    if (img.close) img.close();
    return [...found];
  }

  async function verarbeiten(files) {
    if (!cfg || busy) return;
    const bilder = [...files].filter(f => f && /^image\//.test(f.type || 'image/'));
    if (!bilder.length) { cfg.melden('Das ist kein Bild. Wähle einen Screenshot (PNG oder JPG).', false); return; }
    busy = true; const c = cfg;
    c.melden(bilder.length > 1 ? 'Ich lese ' + bilder.length + ' Bilder …' : 'Ich suche den QR-Code im Bild …', true);
    let texte = [], leer = 0, kaputt = 0;
    for (const f of bilder) {
      try { const t = await lesen(f); if (t.length) texte = texte.concat(t); else leer++; } catch (e) { kaputt++; }
    }
    busy = false;
    let msg = '', gut = false;
    if (texte.length) {
      const r = c.einlesen(texte) || {}; const namen = r.namen || [];
      if (namen.length) { gut = true; msg = '✓ ' + namen.length + (namen.length === 1 ? ' Code' : ' Codes') + ' aus Screenshot eingelesen: ' + namen.join(', ') + '.'; }
      if (r.falsch) msg += (msg ? ' ' : '') + r.falsch + (r.falsch === 1 ? ' QR-Code ist' : ' QR-Codes sind') + ' kein Punkte-Code.';
    }
    if (leer) msg += (msg ? ' ' : '') + (leer === 1 && bilder.length === 1 ? 'Im Bild habe ich keinen QR-Code gefunden.' : 'In ' + leer + ' Bild' + (leer === 1 ? '' : 'ern') + ' war kein QR-Code.') + ' Der QR-Code muss ganz auf dem Screenshot sein.';
    if (kaputt) msg += (msg ? ' ' : '') + kaputt + (kaputt === 1 ? ' Bild konnte' : ' Bilder konnten') + ' nicht geöffnet werden.';
    c.melden(msg || 'Nichts gefunden.', gut);
  }

  function sichtbar() { const k = cfg && (cfg.knopf || cfg.bereich); return !!k && k.isConnected && k.offsetParent !== null; }

  function bilderAus(dt) {
    if (!dt) return [];
    const out = [...(dt.files || [])].filter(f => /^image\//.test(f.type));
    if (!out.length && dt.items) [...dt.items].forEach(it => { if (it.kind === 'file' && /^image\//.test(it.type)) { const f = it.getAsFile(); if (f) out.push(f); } });
    return out;
  }

  document.addEventListener('paste', e => {
    if (!sichtbar()) return;
    const f = bilderAus(e.clipboardData); if (!f.length) return;
    e.preventDefault(); verarbeiten(f);
  });

  function binden(o) {
    cfg = o;
    if (!input) {
      input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true; input.style.display = 'none';
      input.onchange = () => { const f = [...input.files]; input.value = ''; if (f.length) verarbeiten(f); };
      document.body.appendChild(input);
    }
    if (o.knopf) o.knopf.onclick = () => input.click();
    const b = o.bereich;
    if (b && !b.dataset.bildImport) {
      b.dataset.bildImport = '1';
      b.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); b.classList.add('bild-ziel'); } });
      b.addEventListener('dragleave', e => { if (!b.contains(e.relatedTarget)) b.classList.remove('bild-ziel'); });
      b.addEventListener('drop', e => { if (!sichtbar()) return; const f = bilderAus(e.dataTransfer); b.classList.remove('bild-ziel'); if (!f.length) return; e.preventDefault(); verarbeiten(f); });
    }
    if (!document.getElementById('bildImportCss')) {
      const st = document.createElement('style'); st.id = 'bildImportCss';
      st.textContent = '.bild-ziel{outline:3px dashed #3fb6e0;outline-offset:4px;border-radius:12px}';
      document.head.appendChild(st);
    }
  }

  window.BildImport = { binden, lesen };
})();
