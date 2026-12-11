# Die Chroniken von Zahlental

3D-Mathe-Rollenspiel für die 6. Klasse, eng an den Kapiteln des Lehrmittels (Themenbuch und Arbeitshefte 6.1 bis 6.11).
Erstes spielbares Gebiet: **Rechenmühle, Kapitel 6.5** (Addieren und Subtrahieren, Malnehmen und Teilen, Überschlagen und geschickt rechnen).

## So funktioniert es

- Die Lehrperson schaltet unter «Für die Lehrperson» die Teilkapitel frei und wählt das aktuelle. Daraus entsteht ein Link, ein QR-Code und ein Code (`ZT-…`). Die Kinder öffnen den Link einmal oder geben den Code ein.
- Das aktuelle Teilkapitel hat in der Geschichte Vorrang (Auftrag mit «Neu»). Die Nebelwesen bringen etwa drei von fünf Aufgaben aus dem aktuellen Kapitel, dazu Wiederholung und Lernziele, die noch wackeln.
- Hilfe-Stufen bei Fehlern: Tipp, dann Erklärung von Meisterin Tikka (wie auf dem Merkblatt) mit vorgerechnetem Beispiel, dann gemeinsam in Teilschritten lösen, dann eine ähnliche Aufgabe allein. Ein Lernziel gilt erst wieder als sicher, wenn zwei Aufgaben hintereinander ohne Hilfe stimmen. Bei grossen Lücken übt das Spiel zuerst das Vorwissen.
- Am Ende des Gebiets prüft der Mühlengeist mit acht Aufgaben ohne Hilfe (sechs richtig zum Bestehen).
- Kinder zeigen im Logbuch ihren Punkte-Code (`ZP1.…`). Die Lehrperson liest ihn in der Klassenübersicht ein und sieht pro Kind und Lernziel, wo es sicher oder unsicher ist. Kein Server, keine Namen im Netz.

## Dateien

- `aufgaben.js`: Kapitel, Lernziele und Aufgaben-Generatoren (alle Aufgaben werden zufällig erzeugt, nichts aus dem Buch kopiert)
- `spiel.js`: 3D-Welt (three.js), Erzähl-Leiter, Hilfe-Stufen, Logbuch, Lehrer-Ansicht
- Neue Gebiete: Lernziele in `aufgaben.js` ergänzen und das Kapitel dort auf `ready: true` setzen. Die Reihenfolge von `UNITS` nie ändern (steckt im Freischalt-Code).
