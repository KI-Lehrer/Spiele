#!/usr/bin/env python3
"""Schneidet eine Aufnahme an den <break>-Pausen in Einzelsätze und legt sie im Spiel ab.
Aufruf: python3 schneide.py <aufnahme.mp3> <paket.json> <spielordner/stimme>
Speichert je Satz <hash>.mp3 (22 kHz mono, 32 kbit/s) und ergänzt index.json."""
import hashlib, json, os, re, subprocess, sys

mp3, keys_f, ziel = sys.argv[1:4]
keys = json.load(open(keys_f))
os.makedirs(ziel, exist_ok=True)

def stillen(d):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', mp3, '-af', f'silencedetect=n=-40dB:d={d}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return list(zip(st, en))

dauer = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3],
                             capture_output=True, text=True).stdout)
for d in (0.8, 0.75, 0.85, 0.7, 0.9, 0.65, 0.95):
    sil = [(a, b) for a, b in stillen(d) if a > 0.05 and b < dauer - 0.05]
    if len(sil) == len(keys) - 1: break
else:
    # Ersatz: die n-1 längsten Pausen sind die <break>-Pausen
    alle = [(a, b) for a, b in stillen(0.5) if a > 0.05 and b < dauer - 0.05]
    if len(alle) < len(keys) - 1:
        print(f'FEHLER {keys_f}: {len(alle)} Pausen gefunden, {len(keys) - 1} erwartet'); sys.exit(1)
    alle.sort(key=lambda x: x[1] - x[0], reverse=True)
    sil = sorted(alle[:len(keys) - 1])
    rest = alle[len(keys) - 1:]
    print(f'Hinweis {keys_f}: längste Pausen gewählt (kürzeste gewählte {min(b - a for a, b in sil):.2f} s, längste übrige {max([b - a for a, b in rest] or [0]):.2f} s)')

idx_f = os.path.join(ziel, 'index.json')
idx = json.load(open(idx_f)) if os.path.exists(idx_f) else {}
grenzen = [0.0] + [x for a, b in sil for x in (a, b)] + [dauer]
for i, k in enumerate(keys):
    a = max(0.0, grenzen[2 * i] - (0.05 if i else 0)); b = min(dauer, grenzen[2 * i + 1] + 0.12)
    h = hashlib.sha1(k.encode()).hexdigest()[:10]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', mp3,
                    '-ac', '1', '-ar', '22050', '-b:a', '32k', '-af', 'afade=t=out:st=%.3f:d=0.05' % max(0, b - a - 0.05),
                    os.path.join(ziel, h + '.mp3')], check=True)
    idx[k] = h
json.dump(idx, open(idx_f, 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
print(f'OK {keys_f}: {len(keys)} Sätze')
