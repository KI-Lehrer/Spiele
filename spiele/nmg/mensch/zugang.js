/* Zugang: Schriftgrösse und Vorlesen für alle Spiele.
   Gleiche Datei in jedem Spielordner (Vorlage: spiele/zugang.js, wird beim Veröffentlichen
   auch auf die Startseite kopiert). Die Einstellung gilt für alle Spiele auf derselben
   Seite (gemeinsamer Speicher «spiele_zugang_v1»), man stellt sie also nur einmal ein.

   Einbinden im Spiel (vor spiel.js):
     <script src="zugang.js?v=1"></script>
     <script>Zugang.an({ knopfVor: '#bTeach' });</script>

   Optionen für Zugang.an:
     knopfVor:      Selektor; davor kommt der Knopf «Aa Schrift und Vorlesen» (z. B. «Für die Lehrperson»)
     knopfIn:       Selektor; Knopf wird am Ende dieses Elements angefügt (statt knopfVor)
     knopfKlasse:   Klasse für den Knopf (Standard «sec», wie die anderen Knöpfe im Spiel)
     karten:        Selektor der Fenster, die vorgelesen werden (Standard '.scr.on .card')
     eigeneStimme:  true, wenn das Spiel selbst vorliest (Palmhafen). Dann setzt Zugang nur die Schrift
                    und meldet Änderungen über onVorlesen(an).
     clips:         true, wenn im Ordner stimme/ Aufnahmen liegen: stimme/index.json ordnet jedem Satz
                    (Schlüssel wie vkey unten) eine Datei stimme/<name>.mp3 zu. Jede Datei wird erst
                    beim Vorlesen geladen. Fehlt ein Satz, liest die Gerätestimme. Erzeugt werden die
                    Aufnahmen mit werkzeug/stimme (ElevenLabs, Stimme Katja).

   Vorlesen: Ist es eingeschaltet, erscheint in jedem offenen Fenster ein Lautsprecher-Knopf 🔈.
   Mit «Automatisch vorlesen» wird jedes neue Fenster gleich vorgelesen. Gelesen wird mit
   aufgenommenen Clips (falls vorhanden), sonst mit der deutschen Stimme des Geräts. */
(function () {
  'use strict';
  const KEY = 'spiele_zugang_v1';
  const STUFEN = [{ n: 'Normal', z: 1 }, { n: 'Gross', z: 1.15 }, { n: 'Sehr gross', z: 1.3 }];
  let E = { schrift: 0, vorlesen: false, auto: false };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') E = Object.assign(E, s); } catch (e) { }
  const speichern = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); } catch (e) { } };
  let O = { karten: '.scr.on .card', knopfKlasse: 'sec' };
  const hoerer = [];

  /* ---------- Aussehen ---------- */
  const css = `
  :root{--zg-z:1}
  .zg-gross :is(ZGKARTEN){zoom:var(--zg-z)}
  .zg-gross :is(ZGKARTEN){max-height:calc((100dvh - 24px) / var(--zg-z))}
  .zg-gross #toast{zoom:var(--zg-z)}
  .zg-lesen{float:right;position:relative;z-index:2;width:44px;height:44px;min-height:44px!important;padding:0!important;margin:-6px -6px 6px 10px;border-radius:50%!important;font-size:20px!important;line-height:44px;display:grid;place-items:center}
  .zg-lesen.zg-abs{position:absolute;float:none;top:8px;right:8px;margin:0}
  .zg-lesen.zg-flex{float:none;order:9;margin:0 0 0 auto;flex:none}
  .zg-lesen.spricht{animation:zgPuls 1s ease-in-out infinite}
  @keyframes zgPuls{50%{transform:scale(1.12)}}
  #zgDlg{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(10,8,30,.6);padding:16px;font-family:Nunito,"Trebuchet MS",system-ui,sans-serif}
  #zgDlg.on{display:flex}
  #zgDlg .zgk{background:#fffaf0;color:#1d1a3a;border-radius:22px;padding:22px;width:min(460px,100%);box-shadow:0 20px 60px #0008;max-height:calc(100dvh - 32px);overflow:auto}
  #zgDlg h2{margin:0 0 4px;font:700 24px Fredoka,Nunito,sans-serif;color:#1d1a3a}
  #zgDlg h3{margin:16px 0 8px;font:800 17px Nunito,sans-serif;color:#1d1a3a}
  #zgDlg p{margin:0;font-size:15px;color:#4a4560}
  #zgDlg .zgr{display:flex;gap:8px;flex-wrap:wrap}
  #zgDlg .zgr button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;padding:10px 16px;border-radius:14px;border:2px solid #c9c2e6;background:#fff;font:800 17px Nunito,sans-serif;color:#1d1a3a;text-align:center;flex:1 1 auto}
  #zgDlg .zgr button[aria-pressed="true"]{background:#ffc93c;border-color:#e0a800}
  #zgDlg .zgr button:focus-visible{outline:3px solid #6a3cff;outline-offset:2px}
  #zgDlg .zgok{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:20px;min-height:50px;padding:12px;border-radius:16px;background:#6a3cff;color:#fff;font:800 18px Nunito,sans-serif;text-align:center}
  #zgDlg .zgok:focus-visible{outline:3px solid #ffc93c;outline-offset:2px}
  #zgDlg .zgprobe{font-size:calc(16px * var(--zg-z));margin-top:10px;padding:10px 12px;border-radius:12px;background:#f1ecff}
  `;
  function stil() {
    if (document.getElementById('zgStil')) return;
    const s = document.createElement('style'); s.id = 'zgStil';
    s.textContent = css.replace(/ZGKARTEN/g, O.karten.replace(/\.scr\.on /g, '.scr '));
    document.head.appendChild(s);
  }
  function anwenden() {
    const z = (STUFEN[E.schrift] || STUFEN[0]).z;
    document.documentElement.style.setProperty('--zg-z', String(z));
    document.documentElement.classList.toggle('zg-gross', z !== 1);
    if (!E.vorlesen) stopp();
    if (!O.eigeneStimme) setTimeout(knoepfe, 0);
  }

  /* ---------- Stimme ---------- */
  let stimme = null, tok = 0, quelle = null, AC = null, VOX = null;
  const puffer = {}, pakete = {};
  function waehleStimme() {
    if (stimme || !('speechSynthesis' in window)) return stimme;
    const vs = speechSynthesis.getVoices();
    stimme = vs.find(v => /de-CH/i.test(v.lang)) || vs.find(v => /^de/i.test(v.lang) && /google|premium|enhanced|anna|petra|helena/i.test(v.name)) || vs.find(v => /^de/i.test(v.lang)) || null;
    return stimme;
  }
  if ('speechSynthesis' in window) { waehleStimme(); speechSynthesis.onvoiceschanged = () => { stimme = null; waehleStimme(); }; }
  function sprichGeraet(text) {
    return new Promise(res => {
      if (!('speechSynthesis' in window)) return res();
      const v = waehleStimme(), u = new SpeechSynthesisUtterance(text);
      u.lang = v ? v.lang : 'de-DE'; if (v) u.voice = v; u.rate = .92;
      let fertig = false; const ende = () => { if (!fertig) { fertig = true; res(); } };
      u.onend = u.onerror = ende; speechSynthesis.speak(u); setTimeout(ende, 2000 + text.length * 140);
    });
  }
  // Schlüssel eines Satzes im Stimm-Verzeichnis (gleiche Regel wie das Bauskript werkzeug/stimme)
  const vkey = s => s.replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u200D⭐★☆✓✔✗✘]/gu, '').replace(/[«»"„“‹›()]/g, '').replace(/\s+/g, ' ').trim().replace(/^[\s.,!?:;…–·•-]+|[\s.,!?:;…·•–-]+$/g, '').toLowerCase();
  const ABK = /(?:^|[\s(])(?:z\.|z\. ?B\.|B\.|ca\.|bzw\.|usw\.|etc\.|Nr\.|Min\.|Std\.|Sek\.|evtl\.|d\.|h\.|u\.|a\.|v\.|Chr\.|Mio\.|Mrd\.|km\.|Jh\.|St\.|\d{1,2}\.)$/;
  function dekodiere(buf) {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    return new Promise((ok, no) => AC.decodeAudioData(buf, ok, no));
  }
  function clip(text) {
    if (!VOX) return null; const f = VOX[vkey(text)]; if (!f) return null;
    if (!puffer[f] && f.indexOf('/') < 0) {
      // eine Datei pro Satz: stimme/<f>.mp3, wird erst beim Vorlesen geladen
      puffer[f] = fetch('stimme/' + f + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b ? dekodiere(b) : null).catch(() => null);
    }
    if (!puffer[f]) {
      const [p, n] = f.split('/');
      if (!pakete[p]) pakete[p] = fetch('stimme/p' + p + '.json').then(r => r.json()).catch(() => { delete pakete[p]; return {}; });
      puffer[f] = pakete[p].then(j => {
        const s = atob(j[n] || ''), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        if (!u.length) return null;
        AC = AC || new (window.AudioContext || window.webkitAudioContext)();
        return new Promise((ok, no) => AC.decodeAudioData(u.buffer, ok, no));
      }).catch(() => null);
    }
    return puffer[f];
  }
  function spieleClip(buf) {
    return new Promise(res => { try { if (AC.state === 'suspended') AC.resume(); const s = AC.createBufferSource(); s.buffer = buf; s.connect(AC.destination); s.onended = res; quelle = s; s.start(); } catch (e) { res(); } });
  }
  // Rechenzeichen und Zeichen so umschreiben, dass die Stimme sie richtig ausspricht
  function sprechbar(t) {
    return t
      .replace(/(\d)\s*[·×*]\s*(?=\d|\?|_)/g, '$1 mal ')
      .replace(/(\d)\s*:\s*(?=\d|\?|_)/g, '$1 durch ')
      .replace(/(\d)\s*[−–-]\s*(?=\d|\?)/g, '$1 minus ')
      .replace(/(\d)\s*\+\s*(?=\d|\?)/g, '$1 plus ')
      .replace(/\s=\s*\?/g, ' gleich wie viel?').replace(/\?\s*=\s*/g, 'wie viel gleich ').replace(/\s=\s/g, ' gleich ')
      .replace(/(^|\s)\?(\s|$)/g, '$1wie viel$2')
      .replace(/(\d)\s*°C/g, '$1 Grad').replace(/(\d)\s*km\b/g, '$1 Kilometer').replace(/(\d)\s*%/g, '$1 Prozent')
      .replace(/[«»„“]/g, '"').replace(/[⭐★☆✓✔✗✘🔈🔊]/gu, ' ')
      .replace(/\p{Extended_Pictographic}/gu, ' ').replace(/[ \t]+/g, ' ').trim();
  }
  function saetze(text) {
    const out = [];
    for (const zeile of text.split(/\n+/)) {
      const z = zeile.trim(); if (!z) continue;
      const teile = [];
      for (const s of z.split(/(?<=[.!?:…])\s+/)) { if (teile.length && ABK.test(teile[teile.length - 1])) teile[teile.length - 1] += ' ' + s; else teile.push(s); }
      for (const s of teile) { const t = s.trim(); if (t && /[\p{L}\d]/u.test(t)) out.push(t); }
    }
    return out;
  }
  function stopp() {
    tok++; if (quelle) { try { quelle.stop(); } catch (e) { } quelle = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    document.querySelectorAll('.zg-lesen.spricht').forEach(b => b.classList.remove('spricht'));
  }
  async function sprich(text, knopf) {
    stopp(); const t = tok; if (!text) return;
    if (knopf) knopf.classList.add('spricht');
    for (const s of saetze(text)) {
      if (t !== tok) return;
      const c = clip(s), buf = c ? await c : null;
      if (t !== tok) return;
      if (buf) await spieleClip(buf); else await sprichGeraet(sprechbar(s));
    }
    if (knopf && t === tok) knopf.classList.remove('spricht');
  }

  /* ---------- Text eines Fensters ---------- */
  const NAV = /^(weiter|zurück|schliessen|schließen|ok|okay|abbrechen|fertig|los|menü|×|✕|x|←|→|‹|›|«|»)$/i;
  function textVon(karte) {
    const k = karte.cloneNode(true);
    k.querySelectorAll('script,style,svg,canvas,input,textarea,select,.zg-lesen,.qr,.code,[aria-hidden="true"],.tts').forEach(e => e.remove());
    // versteckte Teile nicht vorlesen
    const orig = karte.querySelectorAll('*'), kopie = k.querySelectorAll('*');
    if (orig.length === kopie.length) orig.forEach((e, i) => { if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') kopie[i].setAttribute('data-zg-weg', ''); });
    k.querySelectorAll('[data-zg-weg]').forEach(e => e.remove());
    k.querySelectorAll('button').forEach(b => { const t = b.textContent.trim(); if (!t || NAV.test(t.replace(/[^\p{L}×✕←→‹›«»]/gu, ''))) b.remove(); else b.textContent = '\n' + t + '\n'; });
    k.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    k.querySelectorAll('p,div,h1,h2,h3,h4,li,tr').forEach(e => { e.insertAdjacentText('beforebegin', '\n'); e.insertAdjacentText('afterend', '\n'); });
    return k.textContent.split('\n').map(z => z.replace(/\s+/g, ' ').trim()).filter(z => /[\p{L}\d]/u.test(z))
      .map(z => /[.!?:…]$/.test(z) ? z : z + '.').join('\n');
  }

  /* ---------- Lautsprecher-Knöpfe in offenen Fenstern ---------- */
  let gesehen = new WeakSet(), lauf = false;
  function knoepfe() {
    lauf = false;
    if (O.eigeneStimme) return;
    document.querySelectorAll('.zg-lesen').forEach(b => { if (!E.vorlesen) b.remove(); });
    if (!E.vorlesen) return;
    document.querySelectorAll(O.karten).forEach(k => {
      if (k.offsetParent === null || k.querySelector(':scope > .zg-lesen')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'zg-lesen ' + (O.knopfKlasse || '');
      b.textContent = '🔈'; b.title = 'Vorlesen'; b.setAttribute('aria-label', 'Vorlesen');
      b.addEventListener('click', e => { e.stopPropagation(); if (b.classList.contains('spricht')) stopp(); else sprich(textVon(k), b); });
      const d = getComputedStyle(k).display;
      if (d.includes('grid')) { if (getComputedStyle(k).position === 'static') k.style.position = 'relative'; b.classList.add('zg-abs'); }
      else if (d.includes('flex')) b.classList.add('zg-flex');
      k.insertBefore(b, k.firstChild);
      if (E.auto && !gesehen.has(k)) { gesehen.add(k); setTimeout(() => { if (k.offsetParent !== null) sprich(textVon(k), b); }, 250); }
    });
    // Fenster zu → Vorlesen stoppen, beim nächsten Öffnen wieder automatisch lesen
    document.querySelectorAll('.zg-lesen.spricht').forEach(b => { if (b.offsetParent === null) stopp(); });
    if (E.auto) document.querySelectorAll('.zg-lesen').forEach(b => { if (b.offsetParent === null) { gesehen.delete(b.parentElement); b.remove(); } });
  }
  function beobachten() {
    new MutationObserver(() => { if (!lauf && E.vorlesen && !O.eigeneStimme) { lauf = true; requestAnimationFrame(knoepfe); } })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  }

  /* ---------- Einstellungs-Fenster ---------- */
  let dlg = null;
  function fenster() {
    if (dlg) return dlg;
    dlg = document.createElement('div'); dlg.id = 'zgDlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'zgT');
    dlg.innerHTML = `<div class="zgk"><h2 id="zgT">Schrift und Vorlesen</h2><p>Gilt für alle Spiele auf diesem Gerät.</p>
      <h3>Schriftgrösse</h3><div class="zgr" id="zgS"></div><div class="zgprobe">So gross ist die Schrift in den Fenstern.</div>
      <h3>Vorlesen</h3><div class="zgr" id="zgV"></div>
      <h3>Automatisch vorlesen</h3><p style="margin-bottom:8px">Jedes neue Fenster wird gleich vorgelesen.</p><div class="zgr" id="zgA"></div>
      <button class="zgok" id="zgOk">Fertig</button></div>`;
    document.body.appendChild(dlg);
    const gruppe = (id, werte, lies, setz) => {
      const g = dlg.querySelector(id); g.setAttribute('role', 'group');
      werte.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.onclick = () => { setz(i); E.gesetzt = true; speichern(); anwenden(); zeigen(); melden(); }; g.appendChild(b); });
      g.zeig = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', String(lies() === i)));
      return g;
    };
    const gS = gruppe('#zgS', STUFEN.map(s => s.n), () => E.schrift, i => { E.schrift = i; });
    const gV = gruppe('#zgV', ['Aus', 'An'], () => E.vorlesen ? 1 : 0, i => { E.vorlesen = !!i; if (i) setTimeout(() => sprichTest(), 50); });
    const gA = gruppe('#zgA', ['Aus', 'An'], () => E.auto ? 1 : 0, i => { E.auto = !!i; if (i) E.vorlesen = true; });
    if (O.eigeneStimme) { gA.previousElementSibling.remove(); gA.previousElementSibling.remove(); gA.remove(); }
    const zeigen = () => { gS.zeig(); gV.zeig(); gA.zeig(); };
    dlg.zeigen = zeigen;
    const zu = () => { dlg.classList.remove('on'); if (dlg.zurueck) dlg.zurueck.focus(); };
    dlg.querySelector('#zgOk').onclick = zu;
    dlg.addEventListener('click', e => { if (e.target === dlg) zu(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); zu(); } });
    ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(ev => dlg.addEventListener(ev, e => e.stopPropagation()));
    return dlg;
  }
  function sprichTest() { if (O.eigeneStimme) return; sprich('Vorlesen ist eingeschaltet. Tippe auf den Lautsprecher, dann lese ich dir vor.'); }
  function oeffnen() { const d = fenster(); d.zurueck = document.activeElement; d.zeigen(); d.classList.add('on'); d.querySelector('#zgS button[aria-pressed="true"]').focus(); }
  function melden() { hoerer.forEach(f => { try { f(Object.assign({}, E)); } catch (e) { } }); if (O.onVorlesen) try { O.onVorlesen(E.vorlesen); } catch (e) { } }
  function knopf() {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'zg-knopf ' + (O.knopfKlasse || '');
    b.innerHTML = '<span aria-hidden="true">Aa 🔈</span> Schrift und Vorlesen';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); oeffnen(); });
    return b;
  }

  window.Zugang = {
    an(opts) {
      O = Object.assign(O, opts || {});
      const start = () => {
        stil(); anwenden();
        if (O.knopfVor) { const z = document.querySelector(O.knopfVor); if (z) z.parentNode.insertBefore(knopf(), z); }
        else if (O.knopfIn) { const z = document.querySelector(O.knopfIn); if (z) z.appendChild(knopf()); }
        if (O.clips) fetch('stimme/index.json').then(r => r.ok ? r.json() : null).then(j => { VOX = j; }).catch(() => { });
        beobachten(); knoepfe();
      };
      if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
    },
    knopf, oeffnen, sprich, stopp,
    lies: () => Object.assign({}, E),
    setze(neu) { E = Object.assign(E, neu || {}); speichern(); anwenden(); },
    beiAenderung(f) { hoerer.push(f); },
    _text: textVon, _sprechbar: sprechbar, _saetze: saetze, _vkey: vkey // für Tests
  };
})();
