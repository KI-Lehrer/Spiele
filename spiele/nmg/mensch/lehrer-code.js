/* Lehrer-Code: schützt den Bereich für die Lehrperson mit einem Zahlencode.
   Der Code steht nirgends im Klartext, nur als SHA-256-Hash mit Salt.
   Nach richtiger Eingabe bleibt der Bereich offen, bis der Tab bzw. das Spiel geschlossen wird (sessionStorage).
   Hinweis: Alles läuft im Browser. Das hält Kinder zuverlässig ab, ist aber kein Schutz gegen technisch versierte Personen.
   Code ändern: neuen Hash bilden mit  printf '%s' "SALT:NEUERCODE" | sha256sum  und unten bei HASH eintragen.
   Diese Datei ist in allen Spielen gleich (deutsch, mathe/zahlental, mathe/malmeer). */
(function () {
  'use strict';
  const SALT = '8fe3e0fc82a28cb812296954';
  const HASH = 'a0a8ba65134b2d54cfa37403a0fda24460ce318987a1bd475e83587aadfd9ea3';
  const LEN = 4;
  const SKEY = 'lehrer_offen_' + HASH.slice(0, 8);
  const MAX_FEHLER = 5, SPERRE_S = 30;

  /* SHA-256 in reinem JavaScript (funktioniert auch ohne https, z. B. als Datei geöffnet) */
  function sha256(str) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const b = Array.from(new TextEncoder().encode(str)), l = b.length * 8;
    b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    const r = (x, n) => (x >>> n) | (x << (32 - n)), w = new Array(64);
    for (let o = 0; o < b.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, bb, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return ss.m[k] || null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { ss.m[k] = v; } },
    m: {}
  };
  const offen = () => ss.get(SKEY) === '1';

  const CSS = `
#lcBox{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(10,20,35,.72);
  -webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
  padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));touch-action:manipulation;-webkit-user-select:none;user-select:none}
#lcBox .lcK{background:#fffdf7;color:#1d2b3a;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.35);width:min(340px,100%);
  max-height:100%;overflow:auto;padding:20px 20px 16px;text-align:center}
#lcBox h3{margin:0 0 4px;font-size:21px}
#lcBox p{margin:0 0 12px;font-size:15px;color:#4a5866}
#lcBox .lcD{display:flex;justify-content:center;gap:14px;margin:6px 0 8px}
#lcBox .lcD i{width:18px;height:18px;border-radius:50%;border:2px solid #2d6a8f;display:block}
#lcBox .lcD i.v{background:#2d6a8f}
#lcBox .lcF{min-height:22px;font-size:15px;font-weight:600;color:#c0392b;margin-bottom:6px}
#lcBox .lcG{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#lcBox .lcG button{font:600 26px system-ui,-apple-system,sans-serif;height:clamp(52px,9vh,66px);border-radius:16px;border:0;
  background:#e6eef4;color:#1d2b3a;cursor:pointer;touch-action:manipulation}
#lcBox .lcG button:active{background:#c9dbe7;transform:scale(.97)}
#lcBox .lcG button.lcX{font-size:20px;background:#f1e6e1}
#lcBox .lcG button:disabled{opacity:.4}
#lcBox .lcZ{margin-top:12px;width:100%;font:600 17px system-ui,-apple-system,sans-serif;padding:12px;border-radius:14px;border:0;background:#d9dde1;color:#1d2b3a;cursor:pointer}
#lcBox.lcW .lcD{animation:lcW .35s}
@keyframes lcW{0%,100%{transform:translateX(0)}25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}
@media (max-height:520px){#lcBox .lcK{width:min(560px,100%);display:grid;grid-template-columns:1fr 1.2fr;gap:14px;align-items:center;text-align:left}
  #lcBox .lcD{justify-content:flex-start}#lcBox .lcG button{height:46px}}`;

  let box = null, eingabe = '', fehler = 0, sperreBis = 0, timer = 0, weiter = null;

  function zeige() {
    const d = box.querySelectorAll('.lcD i');
    d.forEach((x, i) => x.classList.toggle('v', i < eingabe.length));
    const rest = Math.ceil((sperreBis - Date.now()) / 1000);
    box.querySelectorAll('.lcG button').forEach(b => { b.disabled = rest > 0; });
    if (rest > 0) box.querySelector('.lcF').textContent = 'Zu viele Versuche. Bitte ' + rest + ' s warten.';
  }
  function pruefe() {
    if (sha256(SALT + ':' + eingabe) === HASH) {
      ss.set(SKEY, '1'); fehler = 0; const f = weiter; zu(); if (f) f();
      return;
    }
    fehler++; eingabe = '';
    box.classList.remove('lcW'); void box.offsetWidth; box.classList.add('lcW');
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) { }
    if (fehler >= MAX_FEHLER) {
      fehler = 0; sperreBis = Date.now() + SPERRE_S * 1000; clearInterval(timer);
      timer = setInterval(() => { if (!box) return clearInterval(timer); zeige(); if (Date.now() >= sperreBis) { clearInterval(timer); box.querySelector('.lcF').textContent = ''; zeige(); } }, 500);
    } else box.querySelector('.lcF').textContent = 'Falscher Code. Bitte nochmals versuchen.';
    zeige();
  }
  function taste(t) {
    if (Date.now() < sperreBis) return;
    if (t === 'del') eingabe = eingabe.slice(0, -1);
    else if (/^\d$/.test(t) && eingabe.length < LEN) {
      eingabe += t; box.querySelector('.lcF').textContent = '';
    }
    zeige();
    if (eingabe.length === LEN) setTimeout(pruefe, 120);
  }
  function tastatur(e) {
    if (!box) return;
    e.stopPropagation();
    if (/^\d$/.test(e.key)) { e.preventDefault(); taste(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); taste('del'); }
    else if (e.key === 'Escape') { e.preventDefault(); zu(); }
  }
  function stopp(e) { e.stopPropagation(); }
  function zu() {
    if (!box) return;
    window.removeEventListener('keydown', tastatur, true);
    window.removeEventListener('keyup', stopp, true);
    box.remove(); box = null; eingabe = ''; weiter = null;
  }
  function frage(f) {
    if (box) return;
    weiter = f; eingabe = '';
    if (!document.getElementById('lcCss')) { const s = document.createElement('style'); s.id = 'lcCss'; s.textContent = CSS; document.head.appendChild(s); }
    box = document.createElement('div'); box.id = 'lcBox';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Lehrer-Code eingeben');
    let g = '';
    for (const t of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) g += `<button type="button" data-t="${t}">${t}</button>`;
    g += `<button type="button" class="lcX" data-t="del" aria-label="Löschen">⌫</button><button type="button" data-t="0">0</button><span></span>`;
    box.innerHTML = `<div class="lcK"><div><h3>🔒 Für die Lehrperson</h3><p>Bitte den Lehrer-Code eingeben.</p>
      <div class="lcD">${'<i></i>'.repeat(LEN)}</div><div class="lcF" aria-live="polite"></div></div>
      <div><div class="lcG">${g}</div><button type="button" class="lcZ">Abbrechen</button></div></div>`;
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-t]'); if (b && !b.disabled) { e.preventDefault(); taste(b.dataset.t); } });
    box.querySelector('.lcZ').addEventListener('click', zu);
    ['touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(n => box.addEventListener(n, stopp));
    window.addEventListener('keydown', tastatur, true);
    window.addEventListener('keyup', stopp, true);
    document.body.appendChild(box);
    zeige();
  }

  /* Öffentliche Schnittstelle: LehrerCode.schuetze(button, aktion) */
  window.LehrerCode = {
    offen,
    pruefen(f) { if (offen()) f(); else frage(f); },
    schuetze(el, f) {
      if (!el) return;
      el.onclick = null;
      el.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); window.LehrerCode.pruefen(() => f(e)); });
    }
  };
})();
