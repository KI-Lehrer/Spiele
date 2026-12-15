# Expedition Mensch

3D-Lernspiel zum menschlichen Körper für die 5. und 6. Klasse (NMG, Zyklus 2, LP21 NMG.1). Läuft im Browser auf PC, Tablet und Handy.

## 3D-Körper

Haut, Skelett, Organe, Muskeln und Adern sind echte anatomische 3D-Modelle aus der Forschungsdatenbank BodyParts3D (Database Center for Life Science, Japan, CC BY 4.0). Sie wurden aus MRT-Aufnahmen eines Menschen erstellt und für Handy und iPad stark verkleinert.

## Körper drehen

Oben rechts wechselt «♂ Mann / ♀ Frau» die Figur (auch im Spiel). Die weibliche Hülle stammt aus MakeHuman (CC0), innen sind Organe und Skelett gleich.

Über «🧍 Körper in 3D drehen» (Startbild) oder den Knopf «3D-Körper» im Spiel steht der Mensch aufrecht und lässt sich mit Maus oder Finger frei in alle Richtungen drehen, zoomen und verschieben (zwei Finger ziehen, rechte Maustaste, Pfeiltasten hoch/runter, Shift + Pfeiltasten links/rechts oder der Knopf «✥ Schieben»). Haut, Skelett, Organe, Adern, Muskeln, Nerven und Namen lassen sich ein- und ausschalten. Ein Tipp auf ein Organ zoomt hin und öffnet den Steckbrief.

Beim Öffnen lädt die Ansicht ein feineres Modell nach (`koerper-detail.glb`). Dann gibt es eigene Ebenen für Haut, Skelett, Muskeln, Nerven, Arterien und Venen sowie für jedes Organ (Gehirn, Augen, Ohren, Nase, Mund und Zähne, Herz, Lunge, Magen, Leber und Galle, Darm, Nieren und Blase, weitere Organe), dazu «Alle» und «Keine». Wer ein Teil antippt, sieht «Organ › Teil» (zum Beispiel «Herz › Linker Vorhof»). «Nur Herz» zeigt nur dieses Organ gross; seine Teile lassen sich dann einzeln ein- und ausblenden («Nur dieses Teil», «Alles zeigen»). Auf kleinen Handys klappt die Ebenen-Liste zu und öffnet sich mit «☰ Ebenen».

## Spielidee

Die Kinder steuern eine winzige Nano-Kapsel über einen durchsichtigen Körper. Roboter Nano begleitet sie. Bei 15 Stationen lesen sie einen Steckbrief (mit drehendem 3D-Bild) und lösen ein Quiz mit 5 Fragen. Mit 4 richtigen Antworten beim ersten Versuch gibt es einen Stern. Alles Gelesene steht danach im Forscherheft.

Stationen: Herz, Blut und Adern, Lunge, Mund und Zähne, Magen, Darm, Leber, Nieren, Gehirn und Nerven, Auge, Ohr, Nase und Zunge, Haut, Skelett, Muskeln und Gelenke.

Im Nano-Labor warten:
- Experimente: Herz und Puls, Atmen mit dem Zwerchfell, Muskeln im Arm, Das Auge stellt scharf (Pupille und Linse einstellen), Reaktion (Reaktionstest mit dem Weg des Signals vom Auge über Gehirn und Rückenmark zum Muskel), je 3 Aufträge und 3 Fragen
- Missionen: Weg der Nahrung, Weg der Luft, Der Blutkreislauf (Reihenfolge antippen), Organe sortieren (Organsysteme), Gelenk-Paare (Körperstelle und Alltagsgegenstand mit gleicher Gelenkart verbinden, 2 Runden), Nano-Notfall (6 Fälle zu Verletzungen und Krankheiten: Was ist passiert? Was hilft?), Was passiert wo? (Vorgänge der Verdauung dem Organ zuordnen)
- Themen (Infokarte und Quiz): Zellen, Gesund bleiben, Abwehr, Verletzungen und Erste Hilfe, Krankheiten, Die Sinne im Detail, Verdauung im Detail. Alle Texte sind selbst geschrieben.
- Gelenk-Werkstatt (auch im Steckbrief «Muskeln und Gelenke»): Aufbau eines Gelenks und 6 Gelenkarten mit echten Knochen (oder Modell) und je 3 Alltagsbeispielen (Kugel-, Scharnier-, Sattel-, Dreh-, Ei- und flaches Gelenk), je mit Beispiel am Körper, Beispiel aus dem Alltag (z. B. Joystick, Laptop, Reiter, Bürostuhl, Eierbecher, Schublade) als Animation und einem Selbstversuch, dazu ein Gelenk-Quiz (ohne Stern, zählt nicht im Klassen-Code)
- Puls-Quiz: 60 Sekunden gemischte Fragen

## Lehrperson

- «Für die Lehrperson» (mit Zahlencode geschützt, gleicher Code wie in den anderen Spielen): Stationen, Experimente, Missionen und Themen freigeben, Expertenfragen ein- oder ausschalten. Daraus entstehen Link, QR-Code und Klassen-Code (`ME2-…`). Ältere Codes (`ME-…`) gelten weiter, die neuen Inhalte sind dann offen.
- Kinder zeigen im Menü ihren Punkte-Code (`MK1.…`). In der Klassenübersicht einfügen oder scannen.
- Kein Server, alles bleibt im Browser.

## Dateien

- `daten.js`: Steckbriefe, Themen und Fragen (hier lassen sich Fragen ergänzen, die erste Antwort ist die richtige)
- `spiel.js`: Körper, Steuerung, Quiz, Labor, Missionen, Lehrer-Ansicht
- `grafik-plus.js`: Grafikstufen (gleich wie in den anderen Spielen)
- `modelle/koerper.glb` (0.86 MB) und `modelle/koerper-leicht.glb` (0.48 MB, für die einfache Grafikstufe): echte 3D-Modelle aus BodyParts3D (CC BY 4.0). Quelle, Lizenz und Bearbeitung: `modelle/QUELLEN.md`. Fehlen sie, zeichnet das Spiel einfache Formen.
- `modelle/koerper-detail.glb` (2.3 MB) und `modelle/koerper-detail-leicht.glb` (1.2 MB): feines Modell nur für «Körper in 3D», wird erst beim Öffnen geladen. Jedes Teil trägt seinen deutschen Namen.
- `three.min.js`, `GLTFLoader.js`, `meshopt_decoder.js`, `qr.js`, `jsqr.js`: Bibliotheken (MIT), `lehrer-code.js`: Code-Schutz
