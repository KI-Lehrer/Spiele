#!/usr/bin/env python3
"""Teilt die Sätze eines Spiels in Aufnahme-Pakete für ElevenLabs.
Aufruf: python3 batches.py <saetze.json> <ausgabeordner> [<stimme/index.json>]
Schreibt NNN.txt (Prompt mit <break>-Pausen) und NNN.json (Schlüssel in derselben Reihenfolge).
Sätze, die schon im index.json stehen, werden übersprungen."""
import json, os, re, sys

BLACK = {'space', 'enter', 'escape', 'tab', 'backspace', 'arrowright', 'arrowleft', 'arrowup', 'arrowdown',
         'keye', 'keyw', 'keya', 'keys', 'keyd', 'shift', 'fb bad', 'fb ok', 'use strict'}
MAX = int(os.environ.get('MAX', '2400'))

def sprechbar(t):
    t = t.replace('1×1', 'Einmaleins').replace('1x1', 'Einmaleins')
    t = re.sub(r'(\d)\s*[·×*]\s*(?=\d|\?|_)', r'\1 mal ', t)
    t = re.sub(r'(\d)\s*:\s*(?=\d|\?|_)', r'\1 durch ', t)
    t = re.sub(r'(\d)–(?=\d)', r'\1 bis ', t)
    t = re.sub(r'(\d)\s*[−–-]\s*(?=\d|\?)', r'\1 minus ', t)
    t = re.sub(r'(\d)\s*\+\s*(?=\d|\?)', r'\1 plus ', t)
    t = re.sub(r'\s=\s*\?', ' gleich wie viel?', t)
    t = re.sub(r'\s=\s', ' gleich ', t)
    t = re.sub(r'(^|\s)\?(\s|$)', r'\1wie viel\2', t)
    t = re.sub(r'(\d)\s*°C', r'\1 Grad Celsius', t)
    t = re.sub(r'(\d)\s*°', r'\1 Grad', t)
    t = re.sub(r'(\d)\s*km/h', r'\1 Kilometer pro Stunde', t)
    t = re.sub(r'(\d)\s*km\b', r'\1 Kilometer', t)
    t = re.sub(r'(\d)\s*%', r'\1 Prozent', t)
    t = t.replace('1×1', 'Einmaleins').replace('z. B.', 'zum Beispiel').replace('z.B.', 'zum Beispiel')
    t = re.sub(r'\bca\.', 'circa', t)
    t = re.sub(r'\bStd\.', 'Stunden', t); t = re.sub(r'\bMin\.', 'Minuten', t); t = re.sub(r'\bSek\.', 'Sekunden', t)
    t = t.replace('CO₂', 'C O 2').replace('H₂O', 'H 2 O').replace('O₂', 'O 2').replace('¼', ' ein Viertel').replace('½', ' ein halb')
    t = re.sub(r'\bMio\.', 'Millionen', t); t = re.sub(r'\bMrd\.', 'Milliarden', t)
    t = re.sub(r'°C\b', 'Grad Celsius', t); t = re.sub(r'(\d)\s*°', r'\1 Grad', t)
    t = re.sub(r'\bkm/h\b', 'Kilometer pro Stunde', t); t = re.sub(r'\bkm/s\b', 'Kilometer pro Sekunde', t)
    t = re.sub(r'\bkm²', 'Quadratkilometer', t); t = re.sub(r'\bkm\b', 'Kilometer', t)
    t = re.sub(r'(\d)\s*cm\b', r'\1 Zentimeter', t); t = re.sub(r'(\d)\s*mm\b', r'\1 Millimeter', t)
    t = re.sub(r'(\d)\s*kg\b', r'\1 Kilogramm', t); t = re.sub(r'(\d)\s*m\b', r'\1 Meter', t)
    t = re.sub(r'(^|[\s(])[−-](?=\d)', r'\1minus ', t); t = re.sub(r'(^|[\s(])\+(?=\d)', r'\1plus ', t)
    t = re.sub(r'[«»„“"]', '', t)
    t = re.sub(r"(\d)[’'](\d{3})", r'\1 \2', t)
    t = re.sub(r'\s*\((?:dB|kg|g|m|cm|mm|km|l|ml)\)', '', t)
    t = re.sub(r'(\d)\s*m²', r'\1 Quadratmeter', t); t = re.sub(r'(\d)\s*cm²', r'\1 Quadratzentimeter', t)
    t = re.sub(r'(\d)\s*m³', r'\1 Kubikmeter', t); t = re.sub(r'(\d)\s*cm³', r'\1 Kubikzentimeter', t)
    t = re.sub(r'(\d)\s*g\b', r'\1 Gramm', t); t = re.sub(r'(\d)\s*ml\b', r'\1 Milliliter', t)
    t = re.sub(r'(\d)\s*dl\b', r'\1 Deziliter', t); t = re.sub(r'(\d)\s*l\b', r'\1 Liter', t)
    EIN = {'kg': 'Kilogramm', 'g': 'Gramm', 'mm': 'Millimeter', 'cm': 'Zentimeter', 'dm': 'Dezimeter', 'm': 'Meter', 'km': 'Kilometer',
           'l': 'Liter', 'dl': 'Deziliter', 'cl': 'Zentiliter', 'ml': 'Milliliter', 'm²': 'Quadratmeter', 'cm²': 'Quadratzentimeter',
           'dm²': 'Quadratdezimeter', 'mm²': 'Quadratmillimeter', 'km²': 'Quadratkilometer', 'm³': 'Kubikmeter', 'cm³': 'Kubikzentimeter',
           'dm³': 'Kubikdezimeter', 'a': 'Aren', 'ha': 'Hektaren', 't': 'Tonnen', 'h': 'Stunden', 'min': 'Minuten', 's': 'Sekunden'}
    t = re.sub(r'(\d)\s*(m²|cm²|dm²|mm²|km²|m³|cm³|dm³|dl|cl|ha)(?![\wäöü])', lambda m: m.group(1) + ' ' + EIN[m.group(2)], t)
    t = re.sub(r'\b(in|viele|Wie viele|wie viele|von|auf|pro) (kg|g|mm|cm|dm|m|km|l|dl|cl|ml|m²|cm²|dm²|mm²|km²|m³|cm³|dm³|a|ha|t|h|min|s)(?![\wäöü²³])',
               lambda m: m.group(1) + ' ' + EIN[m.group(2)], t)
    t = re.sub(r'\bl/min\b', 'Liter pro Minute', t); t = re.sub(r'\bm/s\b', 'Meter pro Sekunde', t); t = re.sub(r'\bkm/min\b', 'Kilometer pro Minute', t)
    t = re.sub(r'^(kg|g|mm|cm|m|km|l|dl|ml) (?=[A-ZÄÖÜ])', lambda m: EIN[m.group(1)] + ' ', t)
    t = re.sub(r'\bFr\.', 'Franken', t); t = re.sub(r'(\d)\s*Fr\b', r'\1 Franken', t); t = re.sub(r'\bRp\.', 'Rappen', t)
    t = re.sub(r'\bAB\b', 'A B', t); t = re.sub(r'\bEP\b', 'Erfahrungspunkte', t); t = t.replace(' UND ', ' und ')
    t = re.sub(r'(\d)\s*dB\b', r'\1 Dezibel', t); t = re.sub(r'\bWASD\b', 'W, A, S, D', t); t = re.sub(r'\b3D\b', '3-D', t)
    t = re.sub(r"\b(einen|ein|den|der|dem|keinen|\d+|neue|neuen|Mit) *(⭐|★)\uFE0F?", lambda m: m.group(1) + (" Sterne" if m.group(1)[0].isdigit() and m.group(1) != "1" else " Stern"), t)
    t = re.sub(r'[⭐★☆✓✔✗✘🔈🔊➜→←]', ' ', t)
    t = re.sub('[\U0001F000-\U0001FAFF\u2139\u2190-\u21FF\u2300-\u23FF\u25A0-\u25FF\u2B00-\u2BFF\u2600-\u27BF\uFE0F\u200D]', ' ', t)
    t = re.sub(r'\s+·\s+', ', ', t)
    t = re.sub(r'[<>&]', ' ', t)
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'^[,;·\s]+|[\s·]+$', '', t)
    if t and not re.search(r'[.!?:…]$', t): t += '.'
    return t

def main():
    src, out = sys.argv[1], sys.argv[2]
    have = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else {}
    items = json.load(open(src))
    os.makedirs(out, exist_ok=True)
    todo = []
    for it in items:
        k = it['k']
        if k in have or k in BLACK or re.match(r'^[#.\[(]', it['t']) or re.search(r'\b(vec[234]|uniform|varying|gl_\w+)\b|\d+px\b|^[a-z]{2}-[A-Z]{2}$|^[a-z-]+:[^ ]', it['t']): continue
        sp = sprechbar(it['t'])
        if not re.search(r'[A-Za-zÄÖÜäöü]{2}', sp): continue
        todo.append((k, sp))
    n = 0; cur = []; size = 0
    def flush():
        nonlocal n, cur, size
        if not cur: return
        open(f'{out}/{n:03d}.txt', 'w').write(' <break time="1s"/> '.join(s for _, s in cur))
        json.dump([k for k, _ in cur], open(f'{out}/{n:03d}.json', 'w'), ensure_ascii=False)
        n += 1; cur = []; size = 0
    for k, sp in todo:
        if size + len(sp) > MAX: flush()
        cur.append((k, sp)); size += len(sp) + 20
    flush()
    print(n, 'Pakete,', len(todo), 'Sätze,', sum(len(s) + 20 for _, s in todo), 'Zeichen')

main()
