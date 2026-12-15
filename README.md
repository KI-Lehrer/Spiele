# Spiele

Lernspiele für die Primarschule, alle unter einem Link: **https://ki-lehrer.github.io/Spiele/**

| Spiel | Fach | Link |
|---|---|---|
| Die Palmhafen-Akten | Deutsch, 5./6. Klasse | https://ki-lehrer.github.io/Spiele/palmhafen/ |
| Die Chroniken von Zahlental | Mathematik, 6. Klasse | https://ki-lehrer.github.io/Spiele/zahlental/ |
| Die Brücken von Malmeer | Mathematik, 3./4. Klasse | https://ki-lehrer.github.io/Spiele/malmeer/ |
| Expedition Sonnensystem | NMG, 5./6. Klasse | https://ki-lehrer.github.io/Spiele/sonnensystem/ |
| Expedition Mensch | NMG, 5./6. Klasse | https://ki-lehrer.github.io/Spiele/mensch/ |

## Für alle Spiele

- **Klassenübersicht** (https://ki-lehrer.github.io/Spiele/klasse/, Ordner `spiele/klasse/`): Die Lehrperson fügt die Punkte-Codes der Kinder aus allen Spielen ein (Text oder Screenshot mit QR). Eine Tabelle zeigt je Kind und Spiel den Stand und die schwierigen Themen, dazu «Wo braucht die Klasse Hilfe?». Export als CSV, Drucken. Geschützt mit dem Lehrer-Code, die Daten bleiben im Browser.
- **Schrift und Vorlesen** (`spiele/zugang.js`, in jedem Spielordner die gleiche Kopie): Knopf auf dem Startbildschirm jedes Spiels und auf der Startseite. Schriftgrösse Normal, Gross, Sehr gross. Vorlesen mit Lautsprecher-Knopf in jedem Fenster, auf Wunsch automatisch. Die Einstellung gilt für alle Spiele auf dem Gerät. Palmhafen liest mit eigenen Aufnahmen (ElevenLabs), die anderen Spiele mit der deutschen Stimme des Geräts. Aufnahmen lassen sich später ergänzen: `stimme/index.json` und `stimme/p*.json` wie in Palmhafen ablegen und `Zugang.an({ clips: true, … })` setzen.

## Ein neues Spiel ergänzen

1. Spiel in einen eigenen Ordner unter `spiele/` legen (mit `index.html`).
2. In `spiele/spiele.json` einen Eintrag ergänzen: `pfad` (kurzer Name für den Link), `ordner`, `titel`, `fach`, `klasse`, `text`, `symbol` (Emoji) und zwei Farben.
3. `zugang.js` aus `spiele/` in den Ordner kopieren und vor `spiel.js` einbinden: `<script src="zugang.js?v=1"></script><script>Zugang.an({ knopfVor: '#bTeach' });</script>`. Für die Klassenübersicht in `spiele/klasse/uebersicht.js` einen Eintrag in `SPIELE` ergänzen.
4. Auf den Hauptzweig pushen. Die Startseite bekommt automatisch eine neue Kachel und das Spiel ist unter `…/Spiele/<pfad>/` erreichbar.
