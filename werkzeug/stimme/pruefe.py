#!/usr/bin/env python3
"""Prüft geschnittene Clips: Dauer pro Zeichen, Ausreisser deuten auf falsche Schnitte.
Aufruf: python3 pruefe.py <paket.json> <stimme-ordner> <paket.txt>"""
import hashlib, json, subprocess, sys
keys = json.load(open(sys.argv[1])); z = sys.argv[2]
texte = [t.strip() for t in open(sys.argv[3]).read().split('<break time="1s"/>')]
for i, (k, t) in enumerate(zip(keys, texte)):
    h = hashlib.sha1(k.encode()).hexdigest()[:10]
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{z}/{h}.mp3'], capture_output=True, text=True).stdout)
    r = d / max(len(t), 1)
    if r > 0.13 or r < 0.035: print(f'{i:3d} {d:5.2f}s {len(t):3d}Z {r:.3f} {t[:60]}')
