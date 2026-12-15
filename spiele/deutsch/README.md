# Die Palmhafen-Akten – ein Wortarten-Krimi

3D-Detektivspiel im Browser für die 5. und 6. Klasse. Die Kinder laufen (oder fahren im Cabrio) durch die sonnige Küstenstadt Palmhafen, sammeln Wörter als Spuren, verhören Zeuginnen und Zeugen und zerlegen Wörter in Morpheme. Keine Gewalt, keine Anmeldung, keine Daten auf fremden Servern.

## Fälle

| Fall | Thema | Auftrag |
|---|---|---|
| 1 | Nomen | 8 Nomen finden, dann Verhör |
| 2 | Verben | 8 Verben finden, dann Verhör |
| 3 | Adjektive | 8 Adjektive finden, dann Verhör |
| 4 | Pronomen (inkl. Artikel) | 8 Pronomen finden, dann Verhör |
| 5 | Partikeln | 8 Partikeln finden, dann Verhör |
| 6 | Bosslevel Morpheme | 6 Wörter zerlegen (Vorsilbe, Wortstamm, Nachsilbe, Endung), dann den Silbendieb stellen |
| 7 | Finale gemischt | bei 10 Spuren die Wortart bestimmen, dann Schlussverhör |
| Zusatz | Satzglieder | markiertes Satzglied bestimmen |
| Zusatz | Zeitformen | Zeitform eines Satzes bestimmen |
| Zusatz | Vier Fälle | Fall des markierten Satzglieds bestimmen |
| Zusatz | Satzarten | Aussage-, Frage-, Aufforderungs- oder Ausrufesatz (ab Stufe mittel ohne Satzzeichen) |
| Zusatz | Wörtliche Rede | Begleitsatz vorne, hinten, in der Mitte oder keine wörtliche Rede |
| Zusatz | Textsorten | Erzählung, Bericht, Beschreibung, Anleitung oder Brief erkennen |

Ein Fall wird freigeschaltet, sobald der vorherige gelöst ist. Punkte: richtige Spur +50 (Serienbonus bis +100), falsche Spur −25, Verhör bis 100 pro Satz, dazu ein Zeitbonus. Sterne nach Genauigkeit.

Zusatzakten sind immer offen.

## Stufen (Differenzierung)

- **Leicht:** weniger Spuren, keine kniffligen Wörter (Liste `knifflig` in `daten.js`), in den Zusatzakten weniger Antworten zur Auswahl (Feld `leicht`), Tipps bei Fehlern.
- **Mittel:** die normale Detektivarbeit.
- **Schwer:** mehr Spuren, zusätzliche schwierige Wörter (`woerterSchwer`) und Sätze (Einträge mit `'s'`), Satzarten ohne Satzzeichen.

Die Lehrperson stellt die Stufe für die Klasse ein. Mit «Kinder dürfen ihre Stufe selbst wählen» wählt jedes Kind in seiner Akte selbst und bekommt nach jedem Fall einen Tipp, ob es eine Stufe höher oder tiefer probieren soll. Im Klassen-Code steht das als `-S`.

## Auswertung für die Lehrperson

Aus den Punkte-Codes zeigt die Lehrer-Ansicht: welche Wortart oder Zusatzakte die Klasse am häufigsten falsch hat (mit den Namen der Kinder, die dort Übung brauchen), die Fehlerquote pro Akte, die häufigsten Verwechslungen (z. B. «Adjektive wurden als Partikeln bestimmt») und die Wörter, die am meisten Mühe machen. Ein Knopf erstellt einen Klassen-Code nur für die schwächste Akte, ein anderer übernimmt die schwierigen Wörter als eigene Wörter.

## Steuerung

- **Laptop:** W/S = vor und zurück, A/D oder Maus ziehen = drehen, Shift = rennen, F = auf ein Fahrzeug auf- oder absteigen (Auto, Töff, Velo, E-Bike, E-Scooter), H = hupen oder klingeln, V = Ich-Perspektive, M = Ton aus, Esc = Pause
- **Tablet und Handy:** links ziehen = laufen, rechts wischen = drehen, Knöpfe «Rennen» und Fahrzeug (erscheint in der Nähe eines Fahrzeugs), Lautsprecher-Knopf oben links

Im Fahrzeug geht es auch mit der Maus: linke Taste halten = Gas, ziehen = lenken, rechte Taste = Bremse. Die Leertaste (auf dem Handy der Knopf «Bremse») ist die Handbremse, damit driftest du um die Kurven.

In der Stadt fahren Autos, Töffs und Velos herum und halten an Ampeln. Wer einem Auto in die Quere kommt, verursacht einen harmlosen Zusammenstoss (niemand wird verletzt) und verliert 20 Punkte. Fussgängerinnen und Fussgänger bleiben stehen, wenn du ihnen im Weg stehst. Es gibt keine Gewalt.

Die Stadt ist gross und nicht schachbrettartig: Es gibt schräge Strassen, Kreuzungen mit drei oder vier Armen und Sackgassen mit Wendeplatz (blaues Sackgassen-Schild). Wer mit einem Fahrzeug die Verkehrsregeln bricht, wird von der Polizei gesucht: bei Rot über die Ampel, zu schnell (Auto und Töff), auf der linken Strassenseite, mit dem Motorfahrzeug auf der Promenade oder bei einem Zusammenstoss. Jeder Verstoss gibt einen Stern Fahndungsstufe (höchstens drei). Pro Stern fährt ein Polizeiauto mit Blaulicht und Sirene los. Wer ausser Sichtweite bleibt, hängt die Polizei Stern um Stern ab. Wer anhält oder eingeholt wird, kommt in eine Polizeikontrolle: Die Polizistin erklärt die gebrochenen Regeln, die Busse kostet 25 Punkte pro Stern. Wer lange flüchtet, bekommt einen weiteren Stern. Niemand wird verletzt, es gibt keine Waffen.

Musik und Geräusche lassen sich im Startbildschirm und im Pausenmenü getrennt ein- und ausschalten.

## Speichern und Rangliste

- Der Spielstand wird im Browser gespeichert (localStorage). Auf einem geteilten Gerät können mehrere Kinder je ein eigenes Profil anlegen.
- **Rangliste auf dem Gerät:** zeigt alle Profile dieses Browsers.
- **Klassen-Rangliste:** Jedes Kind kopiert unter «Rangliste → Für die Klasse» seinen Punkte-Code und schickt ihn der Lehrperson. Auf der Startseite unter «Für Lehrpersonen» fügt man alle Codes ein und erhält die Rangliste. Mit dem Code kann ein Kind auch auf einem anderen Gerät weiterspielen.

## Wortlisten anpassen

Alle Wörter, Sätze, Morpheme und Fälle stehen in [`daten.js`](daten.js). Dort kann man Wörter aus dem eigenen Lehrmittel ergänzen. In den Sätzen steht hinter jedem Wort die Wortart: `N` Nomen, `V` Verb, `A` Adjektiv, `P` Pronomen, `T` Partikel.

## Technik

Reines HTML/JavaScript ohne Build-Schritt. `three.min.js` (three.js r128, MIT-Lizenz) liegt im Ordner, damit das Spiel auch funktioniert, wenn die Schule CDNs sperrt. Zum Veröffentlichen genügt jeder statische Webserver, z. B. GitHub Pages.
