# Expedition Sonnensystem

3D-Lernspiel zum Sonnensystem für die 5. und 6. Klasse (NMG, Zyklus 2). Läuft im Browser auf PC, Tablet und Handy.

## Spielidee

Die Kinder starten bei der Raumstation Polaris und fliegen mit einem kleinen Raumschiff durch das Sonnensystem. Bordroboter Kiko begleitet sie. Bei Sonne, Merkur, Venus, Erde, Mond, Mars, Jupiter, Saturn, Uranus, Neptun und Pluto lesen sie einen Steckbrief (Daten wie im Planeten-Reisepass und Fakten) und lösen ein Quiz mit 5 Fragen. Mit 4 richtigen Antworten beim ersten Versuch gibt es einen Stern. Alles Gelesene steht danach im Logbuch.

In der Raumstation warten:
- Missionen: Planeten-Parade (Reihenfolge ab Sonne), Riesen und Zwerge (nach Grösse), Drei Familien (Gesteinsplanet, Gasriese oder Eisriese)
- Labor: Tag und Nacht (Erde drehen), Mondphasen (Mond auf der Bahn verschieben), Jahreszeiten (Erde um die Sonne bewegen, Tageslänge beobachten), je 3 Aufträge und 3 Fragen
- Forscherposten (Infokarte und Quiz): Leben im All, Finsternisse und Gezeiten, Raumfahrt, Lichtjahre und Galaxie
- Mission «Monde und Zwergplaneten»: 8 Monde und Zwergplaneten zuordnen (zu welchem Planeten, Asteroidengürtel oder hinter Neptun), danach 4 Fragen
- Bilder-Quiz: 8 Fragen mit Bildern (Planeten erkennen, Planetenfamilie, Platz ab Sonne, Mondphase, Sonnen- oder Mondfinsternis, Grösse im Vergleich zur Erde), Stern ab 6 richtigen
- Kometen-Quiz: 60 Sekunden gemischte Fragen, auch mit Bildern

Im All fliegen ausserdem die ISS, Starlink und wichtige Raumsonden (Parker, Webb, Rosetta, Juno, JUICE, Europa Clipper, Cassini, New Horizons, Voyager 1 und 2). Sie haben eine Infokarte, aber kein Quiz und zählen nicht für Sterne. Ebenso kreisen 12 Monde (Phobos, Deimos, Io, Europa, Ganymed, Kallisto, Titan, Enceladus, Titania, Miranda, Triton, Charon) um ihre Planeten, dazu die Zwergplaneten Ceres, Haumea, Makemake und Eris, je mit Infokarte. Die Planeten drehen sich um die eigene Achse (Venus, Uranus und Pluto rückwärts), auch im Bild des Steckbriefs.

Grössen und Abstände sind stark verkleinert. Das Spiel sagt das den Kindern.

## Unterrichtsmaterial

Die Inhalte folgen dem Forscherheft «Unser Sonnensystem» (Level 1 bis 5), dem Begleitdossier (Level 6 Raumfahrt, Station E) und dem Planeten-Reisepass. Die Steckbriefe enthalten die Werte aus den Lösungen des Reisepasses, die Planeten sind wie im Heft in Gesteinsplaneten, Gasriesen und Eisriesen eingeteilt.

## Lehrperson

- «Für die Lehrperson» (mit Zahlencode geschützt): Himmelskörper, Labor, Missionen und Forscherposten freigeben, Expertenfragen ein- oder ausschalten. Daraus entstehen Link, QR-Code und Klassen-Code (`SO-…`).
- Klassen-Code: Monde und Bilder-Quiz sind Bits 21 und 22 (Flag M). Ältere Codes ohne M geben beides frei, alte Punkte-Codes bleiben gültig.
- Kinder zeigen im Menü ihren Punkte-Code (`SP1.…`). In der Klassenübersicht einfügen oder scannen: bestes Quiz je Himmelskörper, Missionen, Labor und Forscherposten, Sterne, Kometen-Rekord und Themen mit den meisten Fehlern.
- Kein Server, alles bleibt im Browser.

## Dateien

- `daten.js`: Steckbriefe und Fragen (hier lassen sich Fragen ergänzen)
- `spiel.js`: Welt, Steuerung, Quiz, Missionen, Labor, Lehrer-Ansicht
- `grafik.js`: Grafik (Qualitätsstufen, gezeichnete Planeten-Oberflächen, Milchstrasse, Sonne, Atmosphären, Asteroiden)
- `nachbearbeitung.js`: Leuchten (Bloom) aus three.js r128 (MIT)
- `three.min.js`, `qr.js`, `jsqr.js`: Bibliotheken (MIT), `lehrer-code.js`: Code-Schutz (gleich wie in den anderen Spielen)

## Grafik

Im Menü unter Einstellungen: Automatisch (empfohlen), Hoch, Mittel, Einfach.
- Automatisch: Computer bekommen «Hoch» (mit Leuchten), Tablets und Handys «Mittel», sehr schwache Geräte «Einfach». Ruckelt das Spiel, schaltet es zuerst das Leuchten aus, dann die Auflösung herunter, und merkt sich das.
- Die feinen Planeten-Oberflächen und der Sternenhimmel werden nach dem Start Schritt für Schritt gezeichnet, darum ist das Spiel sofort bereit.
- Die alte Einstellung «Einfache Grafik» wird als «Einfach» übernommen. Spielstand und Codes ändern sich nicht.
