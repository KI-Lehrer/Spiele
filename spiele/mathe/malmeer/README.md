# Die Brücken von Malmeer

3D-Einmaleins-Spiel für die 3. und 4. Klasse (kleines Einmaleins 1–10, grosses Einmaleins 11–20 mal 1–10). Läuft im Browser auf PC, Tablet und Handy.

## Spielidee

Ein Sturm hat alle Brücken im Inselreich Malmeer weggeweht. Jede Insel gehört zu einer Einmaleins-Reihe und hat ein Tier als Wächter. Jede richtige Rechnung legt ein Brett, 12 Bretter ergeben eine Brücke (1. Stern). Auf der Insel warten der Reihen-Lauf (Vielfache der Reihe nach einsammeln, 2. Stern) und die Meister-Probe (10 Aufgaben ohne Hilfe, 9 richtig, 3. Stern). Die Inseln des grossen Einmaleins liegen hinter den kleinen (13er hinter der 3er-Insel, weil 13 = 10 + 3). Im Blitz-Turm rechnen die Kinder 60 Sekunden gemischt. Mit «🎯 Üben» kreuzen sie mehrere Reihen an und üben sie gemischt (10, 20 oder 30 Rechnungen, mit Hilfe am Punktfeld).

## Üben (🎯)

- **Reihen:** mehrere Reihen gemischt üben (Schnellwahl auch «7er und 8er»).
- **🔥 Knacknüsse:** nur die harten Rechnungen (mal 3 bis mal 9 der 3er-, 4er-, 6er-, 7er-, 8er- und 9er-Reihe, voreingestellt 7er und 8er), auf Wunsch mit den wackligen Rechnungen des Kindes. Gewichtet nach Lernkiste, mit Merktricks (z. B. 5, 6, 7, 8 → 56 = 7 · 8).
- **⏱️ Tempo-Runden:** 10 Rechnungen einer Reihe (oder kleines/grosses 1×1 gemischt) auf Zeit, Fehler +5 s. Bestzeit und letzte fünf Zeiten je Reihe, das Kind misst sich nur mit sich selbst. Auch im Blitz-Turm und beim Inseltier erreichbar. Der Blitz-Turm zeigt die letzten fünf Runden.
- **➗ Teilen:** Teilen ohne Rest und Teilen mit Rest (4. Klasse, z. B. 38 : 7 = 5 Rest 3). Mit Klassen-Code nur, wenn die Lehrperson «Teilen mit Rest» freigibt (Option `R`). Eingabe: Ergebnis, OK, Rest. Teilen mit Rest wird separat gezählt und ändert die Lernkisten nicht.

## Lernen

- Aufgabenarten: Malaufgaben (auch Tauschaufgaben), Umkehraufgaben mit Teilen, Lückenaufgaben.
- Erster Fehler: kurzer Tipp (Kernaufgabe, Tauschaufgabe, Nachbaraufgabe). Zweiter Fehler: Erklärung am Punktfeld (z. B. 7 · 8 = 5 · 8 + 2 · 8, beim grossen 1×1 6 · 14 = 6 · 10 + 6 · 4). Die Aufgabe kommt drei Rechnungen später nochmals.
- Jede Rechnung hat eine Lernkiste 0–4; schwache Rechnungen kommen öfter. Die Tafel zeigt dem Kind seinen Stand.

## Lehrperson

- «Für die Lehrperson»: Reihen und Aufgabenarten wählen (Teilen, Lücken, Zeit, Teilen mit Rest), daraus entstehen Link, QR-Code und Klassen-Code (`EM-…`). Alte Codes gelten weiter.
- Kinder zeigen im Menü ihren Punkte-Code (`EP1.…`). In der Klassenübersicht einfügen oder scannen: Stand je Reihe, Sterne, Blitz-Rekord, Tempo-Bestzeiten, Teilen mit Rest und die Rechnungen, die noch wackeln. Der Punkte-Code bleibt `EP1`; neue Angaben hängen hinten an, ältere Codes lassen sich weiter einlesen.
- Kein Server, alles bleibt im Browser.

## Dateien

- `spiel.js`: Welt, Aufgaben, Hilfe, Lehrer-Ansicht
- `three.min.js`, `qr.js`, `jsqr.js`: Bibliotheken (MIT)
