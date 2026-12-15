/* Klassenübersicht: liest die Punkte-Codes aller Spiele ein und zeigt sie in einer Tabelle.
   Kein Server: alles bleibt im Browser der Lehrperson (localStorage «klasse_uebersicht_v1»).
   Neues Spiel ergänzen: unten in SPIELE einen Eintrag mit Muster (re), Prüfung und lies() anfügen. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'klasse_uebersicht_v1';

  /* ---------- Prüfsummen wie in den Spielen ---------- */
  const chk11 = s => { let h = 11; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2003; return (h % 36).toString(36); };
  const chk7 = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1679; return (h % 36).toString(36); };
  const fnv = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).slice(0, 5); };
  const b64d = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  const ziffern = s => [...String(s || '')].filter(c => /\d/.test(c)).map(Number);
  const bits = n => { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; };
  const pz = x => Math.max(0, Math.min(100, Math.round(x * 100)));

  /* ---------- Namen aus den Spieldaten (falls geladen) ---------- */
  const PH = window.PH_DATEN || null, ZT = window.ZT || null, SO = window.SONNE_DATEN || null, ME = window.MENSCH_DATEN || null;
  const nameVon = (liste, id) => { const x = (liste || []).find(k => k.id === id); return x ? x.n : id; };

  const SPIELE = [
    {
      id: 'palmhafen', titel: 'Palmhafen-Akten', fach: 'Deutsch', symbol: '🔍', farbe: '#ff5fa2',
      re: /PH-([A-Za-z0-9_-]+)\.([a-z0-9]{1,5})\b/g, ok: m => fnv(m[1] + 'palm') === m[2],
      lies(m) {
        const o = JSON.parse(b64d(m[1])); if (typeof o.n !== 'string' || !Array.isArray(o.b)) return null;
        const NL = PH ? PH.faelle.length : Math.max(o.b.length, 10);
        const best = o.b.map(x => +x || 0), sterne = (o.s || []).map(x => Math.min(3, +x || 0));
        const geloest = best.filter(x => x > 0).length, summe = best.reduce((a, b) => a + b, 0);
        const st = o.e && typeof o.e === 'object' ? o.e : {};
        const schwer = Object.entries(st).filter(([, a]) => Array.isArray(a) && (+a[0] || 0) + (+a[1] || 0) >= 3 && (+a[1] || 0) / ((+a[0] || 0) + (+a[1] || 0)) >= .3)
          .sort((a, b) => b[1][1] / (b[1][0] + b[1][1]) - a[1][1] / (a[1][0] + a[1][1]))
          .map(([t]) => PH ? (PH.wortarten[t] ? PH.wortarten[t].mehrzahl : PH.satz && PH.satz[t] ? PH.satz[t].name : t) : t);
        return { n: o.n, stand: pz(sterne.reduce((a, b) => a + b, 0) / (3 * NL)), info: `${geloest} von ${NL} Fällen · ${summe} Punkte · ${sterne.reduce((a, b) => a + b, 0)} ⭐`, schwer };
      }
    },
    {
      id: 'zahlental', titel: 'Zahlental', fach: 'Mathematik', symbol: '🏰', farbe: '#f2b632',
      re: /ZP1\.([A-Za-z0-9_-]+)\.([0-9a-z])(?![0-9A-Za-z_-])/g, ok: m => chk7(m[1]) === m[2],
      lies(m) {
        const o = JSON.parse(b64d(m[1])); if (!o || !o.n) return null;
        const s = o.s && typeof o.s === 'object' ? o.s : {}, ids = Object.keys(s);
        const mittel = ids.length ? ids.reduce((a, id) => a + (+s[id][0] || 0), 0) / ids.length / 100 : 0;
        const schwer = ids.filter(id => (+s[id][3] || 0) >= 3 && (s[id][1] || (+s[id][0] || 0) < 45)).sort((a, b) => s[a][0] - s[b][0])
          .map(id => ZT && ZT.SK[id] ? ZT.SK[id].name : id);
        const kap = ZT ? ZT.CHAPTERS.length : 11;
        return { n: o.n, stand: pz(mittel), info: `${+o.b || 0} von ${kap} Kapiteln geschafft · ${ids.length} Fertigkeiten geübt · ${+o.x || 0} EP`, schwer, tag: o.d ? o.d * 864e5 : 0 };
      }
    },
    {
      id: 'malmeer', titel: 'Malmeer', fach: 'Mathematik', symbol: '🌉', farbe: '#23c3d8',
      re: /EP1\.([A-Za-z0-9_-]+)\.([0-9a-z])(?![0-9A-Za-z_-])/gi, ok: m => chk11(m[1]) === m[2].toLowerCase(),
      lies(m) {
        const [n, lv, st, rec, weak] = b64d(m[1]).split('~'); if (!n || !lv || lv.length !== 20) return null;
        const gesehen = [...lv].map((c, i) => c === '-' ? null : { r: i + 1, l: +c }).filter(Boolean);
        const mittel = gesehen.length ? gesehen.reduce((a, x) => a + x.l, 0) / gesehen.length / 9 : 0;
        const sterne = ziffern(st).reduce((a, x) => a + bits(x), 0);
        const schwer = gesehen.filter(x => x.l <= 3).sort((a, b) => a.l - b.l).map(x => x.r + 'er-Reihe')
          .concat(String(weak || '').split(',').filter(Boolean).map(x => x.replace('x', ' · ')));
        return { n, stand: pz(mittel), info: `${gesehen.length} Reihen geübt · ${sterne} ⭐ · Blitz-Rekord ${+rec || 0}`, schwer };
      }
    },
    {
      id: 'sonnensystem', titel: 'Sonnensystem', fach: 'NMG', symbol: '🪐', farbe: '#3a6fe0',
      re: /SP1\.([A-Za-z0-9_-]+)\.([0-9a-z])(?![0-9A-Za-z_-])/gi, ok: m => chk11(m[1]) === m[2].toLowerCase(),
      lies(m) {
        const [n, bs, mb, rec, weak] = b64d(m[1]).split('~'); if (!n || !bs) return null;
        const NB = SO ? SO.KOERPER.length : bs.length, EX = 6 + (SO ? SO.THEMEN.length : 4);
        const quiz = [...bs].reduce((a, c) => a + (c === '-' ? 0 : +c / 5), 0), x = bits(parseInt(mb, 36) || 0);
        return {
          n, stand: pz((quiz + x) / (NB + EX)),
          info: `${[...bs].filter(c => c !== '-').length} von ${NB} Himmelskörpern · ${x} Labor/Missionen · Kometen ${+rec || 0}`,
          schwer: String(weak || '').split(',').filter(Boolean).map(id => SO ? nameVon(SO.KOERPER, id) : id)
        };
      }
    },
    {
      id: 'mensch', titel: 'Mensch', fach: 'NMG', symbol: '🫀', farbe: '#3fe0c5',
      re: /MK1\.([A-Za-z0-9_-]+)\.([0-9a-z])(?![0-9A-Za-z_-])/gi, ok: m => chk11(m[1]) === m[2].toLowerCase(),
      lies(m) {
        const [n, bs, mb, rec, weak] = b64d(m[1]).split('~'); if (!n || !bs) return null;
        const NB = ME ? ME.STATIONEN.length : bs.length, EX = 7 + (ME ? ME.THEMEN.length : 3);
        const quiz = [...bs].reduce((a, c) => a + (c === '-' ? 0 : +c / 5), 0), x = bits(parseInt(mb, 36) || 0);
        return {
          n, stand: pz((quiz + x) / (NB + EX)),
          info: `${[...bs].filter(c => c !== '-').length} von ${NB} Stationen · ${x} Labor/Missionen · Puls-Quiz ${+rec || 0}`,
          schwer: String(weak || '').split(',').filter(Boolean).map(id => ME ? nameVon(ME.STATIONEN, id) : id)
        };
      }
    }
  ];
  const SP = Object.fromEntries(SPIELE.map(s => [s.id, s]));

  /* ---------- Speicher ---------- */
  let daten = { e: {} }; // e[spiel][nameKey] = { code, t }
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.e) daten = s; } catch (e) { }
  const speichern = () => { try { localStorage.setItem(KEY, JSON.stringify(daten)); } catch (e) { } };
  const nkey = n => String(n).trim().replace(/\s+/g, ' ').toLowerCase();

  function auswerten(spiel, code) {
    const s = SP[spiel]; s.re.lastIndex = 0; const m = s.re.exec(code); s.re.lastIndex = 0;
    if (!m || !s.ok(m)) return null; try { return s.lies(m); } catch (e) { return null; }
  }

  // Sucht in beliebigem Text (auch Links und QR-Inhalten) alle gültigen Codes
  function einlesen(text) {
    const namen = [], neuSpiele = new Set(); let falsch = 0;
    const t = String(text || '').replace(/%2E/gi, '.');
    for (const s of SPIELE) {
      s.re.lastIndex = 0; let m;
      while ((m = s.re.exec(t))) {
        let r = null; if (s.ok(m)) try { r = s.lies(m); } catch (e) { r = null; }
        if (!r || !r.n) { falsch++; continue; }
        const k = nkey(r.n); daten.e[s.id] = daten.e[s.id] || {};
        daten.e[s.id][k] = { code: m[0], t: Date.now() };
        namen.push(r.n); neuSpiele.add(s.titel);
      }
      s.re.lastIndex = 0;
    }
    speichern(); zeichne();
    return { namen, falsch, spiele: [...neuSpiele] };
  }
  function melden(text, gut) { const f = $('#fb'); f.textContent = text; f.className = 'fb ' + (gut ? 'ok' : 'bad'); }
  function rueckmeldung(r) {
    if (!r.namen.length) { melden(r.falsch ? 'Diese Codes stimmen nicht. Sind sie vollständig kopiert?' : 'Ich habe keinen Punkte-Code gefunden.', false); return; }
    melden(`✓ ${r.namen.length} Code${r.namen.length > 1 ? 's' : ''} eingelesen (${r.spiele.join(', ')})` + (r.falsch ? ` · ${r.falsch} fehlerhaft` : ''), true);
  }

  /* ---------- Tabelle ---------- */
  let sortiere = { nach: 'name', ab: false };
  function sammeln() {
    const kinder = {};
    for (const s of SPIELE) for (const [k, v] of Object.entries(daten.e[s.id] || {})) {
      const r = auswerten(s.id, v.code); if (!r) continue;
      const kind = kinder[k] = kinder[k] || { n: r.n, sp: {} };
      kind.sp[s.id] = Object.assign(r, { t: v.t });
    }
    const liste = Object.values(kinder);
    liste.forEach(k => { const w = Object.values(k.sp).map(x => x.stand); k.gesamt = w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : -1; });
    const wert = k => sortiere.nach === 'name' ? k.n.toLowerCase() : sortiere.nach === 'gesamt' ? k.gesamt : (k.sp[sortiere.nach] ? k.sp[sortiere.nach].stand : -1);
    liste.sort((a, b) => { const x = wert(a), y = wert(b); const c = typeof x === 'string' ? x.localeCompare(y, 'de') : x - y; return sortiere.ab ? -c : c; });
    return liste;
  }
  const farbe = p => p >= 75 ? '#5fd38d' : p >= 45 ? '#ffc93c' : '#ff8a65';
  const datum = t => t ? new Date(t).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' }) : '';
  function zeichne() {
    const liste = sammeln(), aktiv = SPIELE.filter(s => Object.keys(daten.e[s.id] || {}).length);
    $('#spielListe').innerHTML = SPIELE.map(s => `<span>${s.symbol} ${esc(s.titel)}: ${Object.keys(daten.e[s.id] || {}).length}</span>`).join('');
    if (!liste.length) { $('#tabelle').innerHTML = '<p class="mut">Noch keine Codes eingelesen.</p>'; $('#hilfe').innerHTML = '<p class="mut">Sobald Codes da sind, siehst du hier die schwierigsten Themen.</p>'; return; }
    const pfeil = id => sortiere.nach === id ? (sortiere.ab ? ' ▼' : ' ▲') : '';
    let h = `<table><thead><tr><th scope="col" data-s="name" aria-sort="${sortiere.nach === 'name' ? (sortiere.ab ? 'descending' : 'ascending') : 'none'}">Kind${pfeil('name')}</th>`;
    for (const s of aktiv) h += `<th scope="col" data-s="${s.id}"><span class="sym" aria-hidden="true">${s.symbol}</span>${esc(s.titel)}${pfeil(s.id)}<div class="alt">${esc(s.fach)}</div></th>`;
    h += `<th scope="col" data-s="gesamt">Ø alle${pfeil('gesamt')}</th><th class="nodruck"><span class="sr" style="position:absolute;left:-9999px">Löschen</span></th></tr></thead><tbody>`;
    for (const k of liste) {
      h += `<tr><th scope="row">${esc(k.n)}</th>`;
      for (const s of aktiv) {
        const r = k.sp[s.id];
        if (!r) { h += '<td class="zelle leer">–</td>'; continue; }
        h += `<td class="zelle"><span class="pz">${r.stand} %</span> <span class="alt">${datum(r.t)}</span><div class="balken" role="img" aria-label="${r.stand} Prozent"><i style="width:${r.stand}%;background:${farbe(r.stand)}"></i></div><div class="info">${esc(r.info)}</div>${r.schwer.length ? `<div class="schwer">Schwer: ${esc(r.schwer.slice(0, 3).join(', '))}</div>` : ''}</td>`;
      }
      h += `<td><span class="pz">${k.gesamt >= 0 ? k.gesamt + ' %' : '–'}</span></td><td class="nodruck"><button class="mini" data-weg="${esc(nkey(k.n))}" aria-label="${esc(k.n)} entfernen">✕</button></td></tr>`;
    }
    h += '</tbody></table>';
    $('#tabelle').innerHTML = h;
    $('#tabelle').querySelectorAll('th[data-s]').forEach(th => {
      th.tabIndex = 0;
      const los = () => { const s = th.dataset.s; sortiere = { nach: s, ab: sortiere.nach === s ? !sortiere.ab : s !== 'name' }; zeichne(); };
      th.onclick = los; th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); los(); } };
    });
    $('#tabelle').querySelectorAll('[data-weg]').forEach(b => b.onclick = () => {
      const k = b.dataset.weg; if (!confirm('Alle Codes dieses Kindes aus der Übersicht entfernen?')) return;
      SPIELE.forEach(s => { if (daten.e[s.id]) delete daten.e[s.id][k]; }); speichern(); zeichne();
    });
    // Hilfe: häufigste schwierige Themen je Spiel
    let hh = '';
    for (const s of aktiv) {
      const z = {}; let kinder = 0;
      liste.forEach(k => { const r = k.sp[s.id]; if (!r) return; kinder++; new Set(r.schwer).forEach(t => { z[t] = (z[t] || 0) + 1; }); });
      const top = Object.entries(z).sort((a, b) => b[1] - a[1]).slice(0, 5);
      hh += `<div class="k"><h3>${s.symbol} ${esc(s.titel)}</h3>` + (top.length ? `<ol>${top.map(([t, n]) => `<li>${esc(t)} <span class="alt">(${n} von ${kinder})</span></li>`).join('')}</ol>` : '<p class="mut sm" style="margin:0">Keine auffälligen Themen.</p>') + '</div>';
    }
    $('#hilfe').innerHTML = hh;
  }

  /* ---------- Export ---------- */
  function csv() {
    const liste = sammeln(), aktiv = SPIELE.filter(s => Object.keys(daten.e[s.id] || {}).length);
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const zeilen = [['Kind'].concat(...aktiv.map(s => [s.titel + ' %', s.titel + ' Stand', s.titel + ' schwer']), ['Ø alle %'])];
    liste.forEach(k => zeilen.push([k.n].concat(...aktiv.map(s => { const r = k.sp[s.id]; return r ? [r.stand, r.info.replace(/⭐/g, 'Sterne'), r.schwer.join(', ')] : ['', '', '']; }), [k.gesamt >= 0 ? k.gesamt : ''])));
    const blob = new Blob(['﻿' + zeilen.map(z => z.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'klassenuebersicht-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- Start ---------- */
  function oeffnen() {
    $('#gesperrt').hidden = true; $('#inhalt').hidden = false; zeichne();
    if (window.BildImport) BildImport.binden({ knopf: $('#bBild'), bereich: $('#eingabe'), melden, einlesen: texte => { const r = einlesen(texte.join('\n')); return { namen: r.namen, falsch: r.falsch }; } });
    $('#tIn').focus();
  }
  $('#bLesen').onclick = () => { const r = einlesen($('#tIn').value); rueckmeldung(r); if (r.namen.length) $('#tIn').value = ''; };
  $('#tIn').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#bLesen').click(); });
  $('#bCsv').onclick = csv;
  $('#bDruck').onclick = () => print();
  $('#bLeer').onclick = () => { if (confirm('Wirklich alle eingelesenen Codes aus dieser Übersicht löschen? Die Spielstände der Kinder bleiben erhalten.')) { daten = { e: {} }; speichern(); zeichne(); melden('Liste geleert.', true); } };
  const tor = f => window.LehrerCode ? LehrerCode.pruefen(f) : f();
  $('#bOffen').onclick = () => tor(oeffnen);
  tor(oeffnen);

  // Für Tests: window.__klasse.einlesen(text)
  window.__klasse = { einlesen, SPIELE };
})();
