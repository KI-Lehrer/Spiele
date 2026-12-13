# Expedition Mensch

3D-Lernspiel zum menschlichen Körper für die 5. und 6. Klasse (NMG, Zyklus 2, LP21 NMG.1). Läuft im Browser auf PC, Tablet und Handy.

## Spielidee

Die Kinder steuern eine winzige Nano-Kapsel über einen durchsichtigen Körper. Roboter Nano begleitet sie. Bei 15 Stationen lesen sie einen Steckbrief (mit drehendem 3D-Bild) und lösen ein Quiz mit 5 Fragen. Mit 4 richtigen Antworten beim ersten Versuch gibt es einen Stern. Alles Gelesene steht danach im Forscherheft.

Stationen: Herz, Blut und Adern, Lunge, Mund und Zähne, Magen, Darm, Leber, Nieren, Gehirn und Nerven, Auge, Ohr, Nase und Zunge, Haut, Skelett, Muskeln und Gelenke.

Im Nano-Labor warten:
- Experimente: Herz und Puls, Atmen mit dem Zwerchfell, Muskeln im Arm (je 3 Aufträge und 3 Fragen)
- Missionen: Weg der Nahrung, Weg der Luft, Der Blutkreislauf (Reihenfolge antippen), Organe sortieren (Organsysteme)
- Themen (Infokarte und Quiz): Zellen, Gesund bleiben, Abwehr
- Puls-Quiz: 60 Sekunden gemischte Fragen

## Lehrperson

- «Für die Lehrperson» (mit Zahlencode geschützt, gleicher Code wie in den anderen Spielen): Stationen, Experimente, Missionen und Themen freigeben, Expertenfragen ein- oder ausschalten. Daraus entstehen Link, QR-Code und Klassen-Code (`ME-…`).
- Kinder zeigen im Menü ihren Punkte-Code (`MK1.…`). In der Klassenübersicht einfügen oder scannen.
- Kein Server, alles bleibt im Browser.

## Dateien

- `daten.js`: Steckbriefe, Themen und Fragen (hier lassen sich Fragen ergänzen, die erste Antwort ist die richtige)
- `spiel.js`: Körper, Steuerung, Quiz, Labor, Missionen, Lehrer-Ansicht
- `grafik-plus.js`: Grafikstufen (gleich wie in den anderen Spielen)
- `three.min.js`, `qr.js`, `jsqr.js`: Bibliotheken (MIT), `lehrer-code.js`: Code-Schutz
