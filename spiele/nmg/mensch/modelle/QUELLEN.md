# 3D-Modelle: Quelle und Lizenz

Die Organe, Knochen, Muskeln, Adern und die Haut in `koerper.glb`, `koerper-leicht.glb`, `koerper-detail.glb` und `koerper-detail-leicht.glb` stammen aus

**BodyParts3D, © The Database Center for Life Science (DBCLS), Japan, lizenziert unter Creative Commons Namensnennung 4.0 International (CC BY 4.0).**

- Lizenz der Datenbank: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (Stand 27.02.2025)
- Lizenztext: https://creativecommons.org/licenses/by/4.0/deed.de
- Daten: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Artikel: Mitsuhashi N. et al. (2009), BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Research 37, D782–D785. https://doi.org/10.1093/nar/gkn613

BodyParts3D beruht auf MRT-Aufnahmen eines erwachsenen Mannes (Referenzmodell «TARO»), von Fachleuten nachbearbeitet.

## Woher die Dateien genau kommen

- Fast alle Teile: BodyParts3D 4.0, in der für den Browser aufbereiteten Fassung des Projekts «Human Atlas» (https://github.com/ashemag/human-atlas, Datei `public/models/`, Code unter MIT-Lizenz).
- Lunge (5 Lappen) und Leber: BodyParts3D 3.0, aus der STL-Sammlung https://github.com/Kevin-Mattheus-Moerman/BodyParts3D (FMA7197, FMA7333, FMA7337, FMA7370, FMA7371, FMA7383). Diese Teile fehlen in der 4.0-Auswahl. Die Dateien von Version 3.0 nannten früher die Lizenz CC BY-SA 2.1 Japan; die heutige Lizenzseite der Datenbank erlaubt die Weitergabe und Bearbeitung unter CC BY 4.0.

## Was verändert wurde

- Teile ausgewählt und pro Spielstation zusammengefasst (z. B. alle Zähne, alle Knochen).
- Stark vereinfacht (rund 140 000 Dreiecke, einfache Stufe rund 70 000), damit es auf Handy und iPad flüssig läuft. Sehr kleine Teile weggelassen.
- In die Koordinaten des Spiels gedreht und skaliert (der Körper liegt auf dem Rücken).
- Gespeichert als glTF (GLB) mit Kompression (KHR_mesh_quantization, EXT_meshopt_compression).
- Im Spiel eingefärbt. Nicht aus BodyParts3D stammen: Innenohr (Schnecke, Gehörknöchelchen), Hautstück mit Schichten und die gelben Nerven. Diese sind schematisch gezeichnet.

Die Skripte `werkzeug/baue-modelle.mjs` und `werkzeug/baue-detail.mjs` (feines Modell mit deutschen Teilnamen) zeigen, wie die Dateien entstanden sind (braucht Node.js und die Pakete `meshoptimizer` und `@gltf-transform`).

## Weitere Bibliotheken

- `GLTFLoader.js`: three.js r128, MIT-Lizenz
- `meshopt_decoder.js`: meshoptimizer 1.3 von Arseny Kapoulkine, MIT-Lizenz
