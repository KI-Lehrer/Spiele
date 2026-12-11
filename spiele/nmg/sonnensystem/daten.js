/* Expedition Sonnensystem – Inhalte: Himmelskörper, Steckbriefe und Fragen.
   Schweizer Rechtschreibung (ss statt ß). Zahlen gerundet, kindgerecht.
   Fragen: q = Frage, a = Antworten (die erste ist richtig, sie werden gemischt), w = Erklärung, e = Expertenfrage. */
window.SONNE_DATEN = (function () {
  'use strict';
  // Reihenfolge = Bit im Klassen-Code. r = Bahnradius im Spiel, s = Grösse im Spiel, p = Umlaufzeit im Spiel (Sekunden)
  const KOERPER = [
    { id: 'sonne', n: 'Sonne', art: 'Stern', icon: '☀️', farbe: ['#fff3a0', '#ffb300', '#ff6a00'], r: 0, s: 5.2, p: 0,
      steck: [['Art', 'Stern (eine riesige, leuchtende Gaskugel)'], ['Durchmesser', '1,4 Millionen km (109-mal die Erde)'], ['Temperatur', 'Oberfläche etwa 5500 °C, innen 15 Millionen °C'], ['Alter', 'etwa 4,6 Milliarden Jahre'], ['Licht zur Erde', 'etwa 8 Minuten']],
      fakten: ['Die Sonne ist ein <b>Stern</b>. Sie ist der einzige Stern in unserem Sonnensystem.', 'Alle Planeten kreisen um die Sonne. Sie gibt uns <b>Licht und Wärme</b>.', 'Die Erde würde etwa <b>1,3 Millionen Mal</b> in die Sonne passen.', '⚠️ Schau nie direkt in die Sonne, auch nicht mit Fernrohr oder Sonnenbrille!'] },
    { id: 'merkur', n: 'Merkur', art: 'Gesteinsplanet', icon: '🪨', farbe: ['#d9d4cc', '#9a948c', '#5f5a54'], r: 10, s: .62, p: 40,
      steck: [['Art', 'Gesteinsplanet'], ['Platz', '1. Planet, am nächsten bei der Sonne'], ['Durchmesser', '4900 km (gut ein Drittel der Erde)'], ['Abstand zur Sonne', '58 Millionen km'], ['Ein Jahr', '88 Erdtage'], ['Monde', 'keine'], ['Temperatur', 'am Tag 430 °C, in der Nacht −180 °C']],
      fakten: ['Merkur ist der <b>kleinste Planet</b> und der Sonne am nächsten.', 'Er hat fast keine Lufthülle. Darum wird es am Tag glühend heiss und in der Nacht eisig kalt.', 'Seine Oberfläche ist voller <b>Krater</b> und sieht ähnlich aus wie unser Mond.'] },
    { id: 'venus', n: 'Venus', art: 'Gesteinsplanet', icon: '🌕', farbe: ['#fff0c8', '#e8c27a', '#b5823a'], r: 14, s: .95, p: 62,
      steck: [['Art', 'Gesteinsplanet'], ['Platz', '2. Planet'], ['Durchmesser', '12 100 km (fast gleich gross wie die Erde)'], ['Abstand zur Sonne', '108 Millionen km'], ['Ein Jahr', '225 Erdtage'], ['Eigendrehung', '243 Erdtage, und zwar rückwärts'], ['Monde', 'keine'], ['Temperatur', 'etwa 465 °C']],
      fakten: ['Venus ist der <b>heisseste Planet</b>, obwohl Merkur näher bei der Sonne ist. Ihre dicke Lufthülle hält die Wärme fest wie ein Treibhaus.', 'Nach dem Mond ist sie das <b>hellste Licht am Nachthimmel</b>. Man nennt sie «Morgenstern» oder «Abendstern», obwohl sie kein Stern ist.', 'Venus dreht sich so langsam, dass ein Tag dort länger dauert als ein Jahr.'] },
    { id: 'erde', n: 'Erde', art: 'Gesteinsplanet', icon: '🌍', farbe: ['#9fe0ff', '#2f7fd6', '#2e8b3e'], r: 19, s: 1, p: 90,
      steck: [['Art', 'Gesteinsplanet'], ['Platz', '3. Planet'], ['Durchmesser', '12 700 km'], ['Abstand zur Sonne', '150 Millionen km'], ['Ein Tag', '24 Stunden'], ['Ein Jahr', '365 Tage'], ['Monde', '1 (der Mond)'], ['Temperatur', 'im Durchschnitt etwa 15 °C']],
      fakten: ['Die Erde ist unser Zuhause und der einzige Planet, auf dem wir <b>Leben</b> kennen.', 'Etwa <b>zwei Drittel</b> der Oberfläche sind mit Wasser bedeckt. Darum sieht sie aus dem All blau aus.', 'In <b>24 Stunden</b> dreht sich die Erde einmal um sich selbst (Tag und Nacht). In <b>365 Tagen</b> kreist sie einmal um die Sonne (ein Jahr).'] },
    { id: 'mond', n: 'Mond', art: 'Mond der Erde', icon: '🌙', farbe: ['#f4f4f0', '#bdbdb6', '#7c7c76'], r: 3.4, s: .3, p: 16, um: 'erde',
      steck: [['Art', 'Mond (Begleiter der Erde)'], ['Durchmesser', '3500 km (etwa ein Viertel der Erde)'], ['Abstand zur Erde', '384 000 km'], ['Umlauf um die Erde', 'etwa 27 Tage, von Vollmond zu Vollmond 29,5 Tage'], ['Lufthülle', 'keine'], ['Temperatur', 'am Tag 120 °C, in der Nacht −170 °C']],
      fakten: ['Der Mond <b>leuchtet nicht selbst</b>. Er wird von der Sonne angestrahlt und wirft das Licht zurück.', 'Er zeigt der Erde <b>immer dieselbe Seite</b>.', '1969 betraten mit Apollo 11 zum ersten Mal Menschen den Mond: Neil Armstrong und Buzz Aldrin.'] },
    { id: 'mars', n: 'Mars', art: 'Gesteinsplanet', icon: '🔴', farbe: ['#ffb08a', '#d9572b', '#8a2f14'], r: 25, s: .68, p: 130,
      steck: [['Art', 'Gesteinsplanet'], ['Platz', '4. Planet'], ['Durchmesser', '6800 km (etwa halb so gross wie die Erde)'], ['Abstand zur Sonne', '228 Millionen km'], ['Ein Tag', '24 Stunden 37 Minuten'], ['Ein Jahr', '687 Erdtage'], ['Monde', '2 (Phobos und Deimos)'], ['Temperatur', 'im Durchschnitt etwa −60 °C']],
      fakten: ['Mars heisst der <b>rote Planet</b>. Sein Staub enthält viel Eisenoxid, also Rost.', 'Dort steht der <b>höchste Vulkan</b> im Sonnensystem, der Olympus Mons. Er ist etwa 22 km hoch.', 'Roboter-Fahrzeuge (Rover) erforschen den Mars. Menschen waren noch nie dort.'] },
    { id: 'jupiter', n: 'Jupiter', art: 'Gasplanet', icon: '🟠', farbe: ['#f6e2c0', '#d9a066', '#9a5b2e'], r: 42, s: 3.3, p: 240,
      steck: [['Art', 'Gasplanet (Gasriese)'], ['Platz', '5. Planet'], ['Durchmesser', '140 000 km (11-mal die Erde)'], ['Abstand zur Sonne', '778 Millionen km'], ['Ein Tag', 'etwa 10 Stunden'], ['Ein Jahr', 'etwa 12 Erdjahre'], ['Monde', 'über 90'], ['Temperatur', 'etwa −110 °C (Wolken)']],
      fakten: ['Jupiter ist der <b>grösste Planet</b>. Alle anderen Planeten zusammen hätten in ihm Platz.', 'Der <b>Grosse Rote Fleck</b> ist ein riesiger Wirbelsturm. Er ist grösser als die ganze Erde.', 'Jupiter hat keinen festen Boden. Er besteht vor allem aus <b>Gas</b>. Sein Mond Ganymed ist der grösste Mond im Sonnensystem.'] },
    { id: 'saturn', n: 'Saturn', art: 'Gasplanet', icon: '🪐', farbe: ['#fff2c4', '#e3c27e', '#a8874a'], r: 54, s: 2.8, p: 320,
      steck: [['Art', 'Gasplanet (Gasriese)'], ['Platz', '6. Planet'], ['Durchmesser', '116 000 km (9-mal die Erde)'], ['Abstand zur Sonne', '1,4 Milliarden km'], ['Ein Tag', 'etwa 10,5 Stunden'], ['Ein Jahr', 'etwa 29 Erdjahre'], ['Monde', 'über 200, so viele wie bei keinem anderen Planeten'], ['Temperatur', 'etwa −140 °C']],
      fakten: ['Saturn hat die schönsten <b>Ringe</b>. Sie bestehen aus unzähligen Eis- und Gesteinsbrocken.', 'Saturn ist so leicht, dass er in einer riesigen Badewanne <b>schwimmen</b> würde.', 'Sein grösster Mond <b>Titan</b> hat eine dicke Lufthülle.'] },
    { id: 'uranus', n: 'Uranus', art: 'Gasplanet', icon: '🔵', farbe: ['#dcfbff', '#8fdfe8', '#4fa9b8'], r: 64, s: 1.8, p: 400,
      steck: [['Art', 'Gasplanet (Eisriese)'], ['Platz', '7. Planet'], ['Durchmesser', '51 000 km (4-mal die Erde)'], ['Abstand zur Sonne', '2,9 Milliarden km'], ['Ein Tag', 'etwa 17 Stunden'], ['Ein Jahr', '84 Erdjahre'], ['Monde', 'über 25'], ['Temperatur', 'etwa −195 °C']],
      fakten: ['Uranus <b>liegt auf der Seite</b>. Er rollt wie eine Kugel um die Sonne.', 'Das Gas Methan in seiner Lufthülle macht ihn <b>blaugrün</b>.', 'Er hat dünne, dunkle Ringe, die man kaum sieht.'] },
    { id: 'neptun', n: 'Neptun', art: 'Gasplanet', icon: '🔷', farbe: ['#9cc4ff', '#3a6fe0', '#1d3a9a'], r: 73, s: 1.75, p: 480,
      steck: [['Art', 'Gasplanet (Eisriese)'], ['Platz', '8. Planet, am weitesten von der Sonne'], ['Durchmesser', '49 000 km (knapp 4-mal die Erde)'], ['Abstand zur Sonne', '4,5 Milliarden km'], ['Ein Tag', 'etwa 16 Stunden'], ['Ein Jahr', '165 Erdjahre'], ['Monde', 'über 10, der grösste heisst Triton'], ['Temperatur', 'etwa −200 °C']],
      fakten: ['Neptun ist der <b>äusserste Planet</b>. Das Sonnenlicht braucht etwa 4 Stunden bis zu ihm.', 'Auf Neptun wehen die <b>stärksten Winde</b> im Sonnensystem, über 2000 km/h.', 'Man hat ihn zuerst <b>berechnet</b> und erst dann im Fernrohr gefunden (1846).'] },
    { id: 'pluto', n: 'Pluto', art: 'Zwergplanet', icon: '⚪', farbe: ['#fff1e0', '#d8b99a', '#8f6f55'], r: 81, s: .36, p: 560,
      steck: [['Art', 'Zwergplanet'], ['Durchmesser', '2400 km (kleiner als unser Mond)'], ['Abstand zur Sonne', 'etwa 5,9 Milliarden km'], ['Ein Jahr', '248 Erdjahre'], ['Monde', '5, der grösste heisst Charon'], ['Temperatur', 'etwa −230 °C']],
      fakten: ['Pluto galt lange als 9. Planet. Seit <b>2006</b> zählt er zu den <b>Zwergplaneten</b>.', 'Er ist sogar <b>kleiner als unser Mond</b>.', 'Die Raumsonde New Horizons fand 2015 auf ihm eine grosse helle Fläche in Form eines <b>Herzens</b>.'] }
  ];

  const F = [
    // Sonne
    { b: 'sonne', q: 'Was ist die Sonne?', a: ['Ein Stern', 'Ein Planet', 'Ein Mond', 'Ein Komet'], w: 'Die Sonne ist ein Stern: eine riesige, heisse Gaskugel, die selbst leuchtet.' },
    { b: 'sonne', q: 'Was kreist um die Sonne?', a: ['Alle Planeten', 'Nur die Erde', 'Nichts, die Sonne kreist um die Erde', 'Nur der Mond'], w: 'Alle acht Planeten kreisen um die Sonne. Darum heisst es Sonnensystem.' },
    { b: 'sonne', q: 'Wie lange braucht das Sonnenlicht bis zur Erde?', a: ['Etwa 8 Minuten', 'Etwa 1 Sekunde', 'Etwa 1 Tag', 'Etwa 1 Jahr'], w: 'Licht ist sehr schnell, aber die Sonne ist 150 Millionen km entfernt. Es braucht etwa 8 Minuten.' },
    { b: 'sonne', q: 'Warum darf man nie direkt in die Sonne schauen?', a: ['Das helle Licht schädigt die Augen', 'Die Sonne wird sonst dunkler', 'Man wird davon müde', 'Das ist kein Problem'], w: 'Das Sonnenlicht ist so stark, dass es die Augen für immer schädigen kann.' },
    { b: 'sonne', q: 'Wie viel grösser ist der Durchmesser der Sonne als der Durchmesser der Erde?', a: ['Etwa 109-mal', 'Etwa 2-mal', 'Etwa 10-mal', 'Gleich gross'], w: 'Die Sonne ist riesig: 109 Erden passen nebeneinander über ihren Durchmesser.' },
    { b: 'sonne', q: 'Woraus besteht die Sonne vor allem?', a: ['Aus heissem Gas (Wasserstoff und Helium)', 'Aus Gestein', 'Aus brennendem Holz', 'Aus Eis'], w: 'Die Sonne ist eine Gaskugel. Im Innern verschmilzt Wasserstoff zu Helium, dabei entsteht Licht und Wärme.', e: 1 },
    { b: 'sonne', q: 'Wie alt ist die Sonne ungefähr?', a: ['4,6 Milliarden Jahre', '2000 Jahre', '1 Million Jahre', '100 Milliarden Jahre'], w: 'Die Sonne und die Planeten sind vor etwa 4,6 Milliarden Jahren entstanden.', e: 1 },
    // Merkur
    { b: 'merkur', q: 'Welcher Planet ist der Sonne am nächsten?', a: ['Merkur', 'Venus', 'Erde', 'Mars'], w: 'Merkur ist der 1. Planet. Danach kommen Venus, Erde und Mars.' },
    { b: 'merkur', q: 'Welcher Planet ist der kleinste?', a: ['Merkur', 'Mars', 'Venus', 'Neptun'], w: 'Merkur ist der kleinste der acht Planeten. Pluto ist noch kleiner, zählt aber als Zwergplanet.' },
    { b: 'merkur', q: 'Wie viele Monde hat Merkur?', a: ['Keinen', 'Einen', 'Zwei', 'Viele'], w: 'Merkur und Venus haben als einzige Planeten keinen Mond.' },
    { b: 'merkur', q: 'Warum ist es auf Merkur in der Nacht eisig kalt?', a: ['Er hat fast keine Lufthülle, die Wärme entweicht', 'Er ist weit weg von der Sonne', 'Dort schneit es jede Nacht', 'Er dreht sich sehr schnell'], w: 'Ohne Lufthülle wird die Wärme nicht festgehalten. Am Tag 430 °C, in der Nacht −180 °C.' },
    { b: 'merkur', q: 'Wie lange dauert ein Jahr auf Merkur?', a: ['88 Erdtage', '365 Erdtage', '12 Erdjahre', '1 Erdtag'], w: 'Merkur ist nahe bei der Sonne und hat eine kurze Bahn. Er braucht nur 88 Tage für eine Runde.', e: 1 },
    { b: 'merkur', q: 'Wie sieht die Oberfläche von Merkur aus?', a: ['Grau und voller Krater', 'Blau mit Meeren', 'Rot mit Sandstürmen', 'Gestreift mit Wolken'], w: 'Merkur hat viele Einschlagkrater und sieht ähnlich aus wie unser Mond.' },
    // Venus
    { b: 'venus', q: 'Welcher Planet ist der heisseste?', a: ['Venus', 'Merkur', 'Mars', 'Jupiter'], w: 'Venus hat eine dicke Lufthülle aus Kohlendioxid. Sie hält die Wärme fest wie ein Treibhaus: etwa 465 °C.' },
    { b: 'venus', q: 'Welcher Planet heisst auch «Morgenstern» oder «Abendstern»?', a: ['Venus', 'Mars', 'Jupiter', 'Merkur'], w: 'Venus leuchtet am Morgen- oder Abendhimmel sehr hell. Sie ist aber kein Stern, sondern ein Planet.' },
    { b: 'venus', q: 'Welcher Planet ist ungefähr gleich gross wie die Erde?', a: ['Venus', 'Mars', 'Merkur', 'Uranus'], w: 'Venus ist nur ein bisschen kleiner als die Erde. Man nennt sie manchmal «Schwester der Erde».' },
    { b: 'venus', q: 'Warum ist Venus heisser als Merkur, obwohl Merkur näher an der Sonne ist?', a: ['Ihre dicke Lufthülle hält die Wärme fest', 'Sie hat Vulkane, die immer brennen', 'Sie ist grösser', 'Sie dreht sich schneller'], w: 'Die dicke Lufthülle wirkt wie eine Decke (Treibhauseffekt). Merkur hat fast keine Lufthülle.' },
    { b: 'venus', q: 'Was ist auf Venus besonders?', a: ['Ein Tag dauert länger als ein Jahr', 'Sie hat drei Monde', 'Sie hat Ringe', 'Dort gibt es Meere'], w: 'Venus dreht sich sehr langsam (243 Tage), aber umkreist die Sonne in 225 Tagen.', e: 1 },
    { b: 'venus', q: 'In welche Richtung dreht sich Venus um sich selbst?', a: ['Rückwärts, anders als die meisten Planeten', 'Gleich wie die Erde', 'Sie dreht sich gar nicht', 'Mal so, mal anders'], w: 'Auf Venus geht die Sonne im Westen auf und im Osten unter.', e: 1 },
    // Erde
    { b: 'erde', q: 'Der wievielte Planet von der Sonne aus ist die Erde?', a: ['Der 3.', 'Der 1.', 'Der 4.', 'Der 5.'], w: 'Merkur, Venus, dann die Erde als 3. Planet.' },
    { b: 'erde', q: 'Wie lange braucht die Erde für eine Runde um die Sonne?', a: ['Etwa 365 Tage (1 Jahr)', '24 Stunden', '1 Monat', '1 Woche'], w: 'Eine Runde um die Sonne dauert ein Jahr: 365 Tage (und ein Viertel).' },
    { b: 'erde', q: 'Warum gibt es Tag und Nacht?', a: ['Die Erde dreht sich um sich selbst', 'Die Sonne geht am Abend aus', 'Der Mond verdeckt die Sonne', 'Die Erde kreist um die Sonne'], w: 'In 24 Stunden dreht sich die Erde einmal um sich selbst. Die Seite zur Sonne hat Tag, die andere Nacht.' },
    { b: 'erde', q: 'Warum sieht die Erde aus dem All blau aus?', a: ['Etwa zwei Drittel sind mit Wasser bedeckt', 'Sie ist aus blauem Gestein', 'Sie ist sehr kalt', 'Wegen des Mondes'], w: 'Die Ozeane bedecken etwa zwei Drittel der Erde. Darum heisst sie auch «blauer Planet».' },
    { b: 'erde', q: 'Was hat die Erde, das wir von keinem anderen Planeten kennen?', a: ['Leben', 'Einen Mond', 'Eine Lufthülle', 'Vulkane'], w: 'Monde, Lufthüllen und Vulkane gibt es auch anderswo. Leben kennen wir bis heute nur von der Erde.' },
    { b: 'erde', q: 'Wie weit ist die Erde ungefähr von der Sonne entfernt?', a: ['150 Millionen km', '150 km', '150 000 km', '150 Milliarden km'], w: 'Etwa 150 Millionen km. Ein Flugzeug bräuchte dafür fast 20 Jahre.', e: 1 },
    { b: 'erde', q: 'Wo geht die Sonne bei uns auf?', a: ['Im Osten', 'Im Westen', 'Im Norden', 'Im Süden'], w: 'Weil sich die Erde von Westen nach Osten dreht, geht die Sonne im Osten auf und im Westen unter.' },
    // Mond
    { b: 'mond', q: 'Warum leuchtet der Mond?', a: ['Er wird von der Sonne angestrahlt', 'Er brennt wie die Sonne', 'Auf ihm gibt es Lampen', 'Er leuchtet von innen'], w: 'Der Mond leuchtet nicht selbst. Er wirft das Sonnenlicht zurück wie ein Spiegel.' },
    { b: 'mond', q: 'Wie lange dauert es von Vollmond zu Vollmond?', a: ['Etwa 29,5 Tage (einen Monat)', 'Einen Tag', 'Eine Woche', 'Ein Jahr'], w: 'In etwa einem Monat zeigt der Mond alle Phasen. Das Wort «Monat» kommt von «Mond».' },
    { b: 'mond', q: 'Wer betrat 1969 als erster Mensch den Mond?', a: ['Neil Armstrong', 'Albert Einstein', 'Juri Gagarin', 'Galileo Galilei'], w: 'Neil Armstrong landete 1969 mit Apollo 11. Juri Gagarin war der erste Mensch im All (1961).' },
    { b: 'mond', q: 'Warum sehen wir von der Erde aus immer dieselbe Seite des Mondes?', a: ['Er dreht sich genau so schnell um sich selbst, wie er die Erde umkreist', 'Er dreht sich gar nicht', 'Die Rückseite ist durchsichtig', 'Die Erde verdeckt sie'], w: 'Eigendrehung und Umlauf dauern gleich lang (etwa 27 Tage). Darum zeigt er uns immer dieselbe Seite.', e: 1 },
    { b: 'mond', q: 'Wie heissen die dunklen Flecken auf dem Mond?', a: ['Mare (Meere), aber ohne Wasser', 'Seen mit Wasser', 'Wälder', 'Schatten von Wolken'], w: 'Man nennt sie «Meere», doch sie sind erstarrte Lava. Wasser in Seen gibt es dort nicht.', e: 1 },
    { b: 'mond', q: 'Was gibt es auf dem Mond NICHT?', a: ['Luft zum Atmen', 'Krater', 'Staub', 'Steine'], w: 'Der Mond hat keine Lufthülle. Darum brauchten die Astronauten Raumanzüge.' },
    { b: 'mond', q: 'Wie gross ist der Mond im Vergleich zur Erde?', a: ['Etwa ein Viertel so gross', 'Gleich gross', 'Doppelt so gross', 'Etwa ein Hundertstel so gross'], w: 'Der Durchmesser des Mondes ist etwa ein Viertel des Erddurchmessers.' },
    { b: 'mond', q: 'Wann sehen wir Vollmond?', a: ['Wenn die Erde zwischen Sonne und Mond steht', 'Wenn der Mond zwischen Sonne und Erde steht', 'Immer am Sonntag', 'Wenn keine Wolken da sind'], w: 'Bei Vollmond ist die ganze uns zugewandte Seite des Mondes beleuchtet. Dazu steht er gegenüber der Sonne.' },
    // Mars
    { b: 'mars', q: 'Warum ist Mars rot?', a: ['Sein Staub enthält viel Rost (Eisenoxid)', 'Er ist glühend heiss', 'Er ist mit roten Pflanzen bedeckt', 'Die Sonne färbt ihn rot'], w: 'Der Boden und der Staub enthalten Eisenoxid, also Rost. Darum heisst er «roter Planet».' },
    { b: 'mars', q: 'Der wievielte Planet ist Mars?', a: ['Der 4.', 'Der 2.', 'Der 5.', 'Der 6.'], w: 'Merkur, Venus, Erde, dann Mars als 4. Planet.' },
    { b: 'mars', q: 'Wie viele Monde hat Mars?', a: ['Zwei', 'Keinen', 'Einen', 'Über 90'], w: 'Die zwei kleinen Monde heissen Phobos und Deimos.' },
    { b: 'mars', q: 'Wer erforscht heute den Mars direkt vor Ort?', a: ['Roboter-Fahrzeuge (Rover)', 'Astronautinnen und Astronauten', 'Niemand', 'Tiere'], w: 'Rover wie «Perseverance» fahren auf dem Mars herum. Menschen waren noch nie dort.' },
    { b: 'mars', q: 'Was steht auf dem Mars?', a: ['Der höchste Vulkan im Sonnensystem', 'Der grösste Ozean', 'Ein grosser Ring', 'Ein Wald'], w: 'Der Olympus Mons ist etwa 22 km hoch, mehr als doppelt so hoch wie der Mount Everest.' },
    { b: 'mars', q: 'Wie lange dauert ein Tag auf dem Mars?', a: ['Etwas mehr als 24 Stunden', 'Etwa 10 Stunden', '243 Erdtage', '1 Erdjahr'], w: 'Ein Marstag dauert 24 Stunden und 37 Minuten, also fast gleich lang wie bei uns.', e: 1 },
    { b: 'mars', q: 'Was liegt zwischen Mars und Jupiter?', a: ['Der Asteroidengürtel', 'Die Erde', 'Die Sonne', 'Nichts'], w: 'Im Asteroidengürtel kreisen sehr viele Gesteinsbrocken um die Sonne.', e: 1 },
    // Jupiter
    { b: 'jupiter', q: 'Welcher Planet ist der grösste?', a: ['Jupiter', 'Saturn', 'Erde', 'Neptun'], w: 'Jupiter ist riesig: Sein Durchmesser ist 11-mal so gross wie der der Erde.' },
    { b: 'jupiter', q: 'Was ist der Grosse Rote Fleck auf Jupiter?', a: ['Ein riesiger Wirbelsturm', 'Ein Vulkan', 'Ein Meer', 'Ein Mond'], w: 'Der Sturm tobt seit Hunderten von Jahren und ist grösser als die ganze Erde.' },
    { b: 'jupiter', q: 'Kann man auf Jupiter landen?', a: ['Nein, er hat keinen festen Boden', 'Ja, auf seinem Sandboden', 'Ja, auf dem Eis', 'Ja, im Wasser'], w: 'Jupiter ist ein Gasplanet. Er besteht vor allem aus Wasserstoff und Helium.' },
    { b: 'jupiter', q: 'Wie viele Monde hat Jupiter ungefähr?', a: ['Über 90', 'Einen', 'Zwei', 'Keinen'], w: 'Jupiter hat sehr viele Monde. Die vier grossen heissen Io, Europa, Ganymed und Kallisto.' },
    { b: 'jupiter', q: 'Welcher Mond ist der grösste im ganzen Sonnensystem?', a: ['Ganymed (bei Jupiter)', 'Unser Mond', 'Titan (bei Saturn)', 'Phobos (bei Mars)'], w: 'Ganymed ist sogar grösser als der Planet Merkur.', e: 1 },
    { b: 'jupiter', q: 'Welcher Planet hat den kürzesten Tag?', a: ['Jupiter (etwa 10 Stunden)', 'Erde', 'Venus', 'Merkur'], w: 'Jupiter dreht sich sehr schnell: in knapp 10 Stunden einmal um sich selbst.', e: 1 },
    // Saturn
    { b: 'saturn', q: 'Woran erkennt man Saturn sofort?', a: ['An seinen grossen Ringen', 'An seiner roten Farbe', 'An seinen Meeren', 'An seinem Schweif'], w: 'Saturn hat die grössten und hellsten Ringe im Sonnensystem.' },
    { b: 'saturn', q: 'Woraus bestehen die Ringe des Saturn?', a: ['Aus Eis- und Gesteinsbrocken', 'Aus Metall', 'Aus Gas', 'Aus Licht'], w: 'Unzählige Brocken, von Staubkorn bis Hausgrösse, kreisen um den Planeten.' },
    { b: 'saturn', q: 'Was würde mit Saturn in einer riesigen Badewanne passieren?', a: ['Er würde schwimmen', 'Er würde sinken', 'Er würde schmelzen', 'Er würde explodieren'], w: 'Saturn ist leichter als Wasser gleicher Grösse (geringe Dichte). Er würde schwimmen.' },
    { b: 'saturn', q: 'Welcher Planet ist der zweitgrösste?', a: ['Saturn', 'Erde', 'Uranus', 'Mars'], w: 'Nach Jupiter ist Saturn der grösste Planet.' },
    { b: 'saturn', q: 'Wie heisst der grösste Mond des Saturn?', a: ['Titan', 'Ganymed', 'Triton', 'Charon'], w: 'Titan ist besonders: Er hat eine dicke Lufthülle und Seen aus flüssigem Methan.', e: 1 },
    { b: 'saturn', q: 'Welcher Planet hat die meisten bekannten Monde?', a: ['Saturn', 'Erde', 'Mars', 'Merkur'], w: 'Saturn hat über 200 bekannte Monde, mehr als jeder andere Planet.', e: 1 },
    // Uranus
    { b: 'uranus', q: 'Was ist besonders an Uranus?', a: ['Er liegt auf der Seite', 'Er ist der heisseste Planet', 'Er hat Leben', 'Er ist rot'], w: 'Seine Achse ist so stark gekippt, dass er wie eine Kugel um die Sonne rollt.' },
    { b: 'uranus', q: 'Welche Farbe hat Uranus?', a: ['Blaugrün', 'Rot', 'Gelb', 'Grau'], w: 'Das Gas Methan in seiner Lufthülle lässt ihn blaugrün aussehen.' },
    { b: 'uranus', q: 'Der wievielte Planet ist Uranus?', a: ['Der 7.', 'Der 5.', 'Der 6.', 'Der 8.'], w: 'Nach Jupiter (5.) und Saturn (6.) kommt Uranus als 7. Planet.' },
    { b: 'uranus', q: 'Wie lange braucht Uranus für eine Runde um die Sonne?', a: ['84 Erdjahre', '1 Erdjahr', '12 Erdjahre', '365 Erdjahre'], w: 'Ein Mensch erlebt höchstens etwa eine Uranus-Runde.', e: 1 },
    { b: 'uranus', q: 'Zu welcher Art von Planeten gehört Uranus?', a: ['Zu den Gasplaneten (Eisriesen)', 'Zu den Gesteinsplaneten', 'Zu den Zwergplaneten', 'Er ist ein Stern'], w: 'Uranus und Neptun nennt man Eisriesen. Sie gehören zu den äusseren Gasplaneten.' },
    // Neptun
    { b: 'neptun', q: 'Welcher Planet ist am weitesten von der Sonne entfernt?', a: ['Neptun', 'Uranus', 'Saturn', 'Jupiter'], w: 'Neptun ist der 8. und äusserste Planet. Pluto ist weiter weg, aber ein Zwergplanet.' },
    { b: 'neptun', q: 'Was gibt es auf Neptun?', a: ['Die stärksten Winde im Sonnensystem', 'Grosse Wälder', 'Den höchsten Vulkan', 'Warme Meere'], w: 'Auf Neptun wehen Stürme mit über 2000 km/h.' },
    { b: 'neptun', q: 'Welche Farbe hat Neptun?', a: ['Tiefblau', 'Rot', 'Gelb', 'Weiss'], w: 'Neptun ist ein tiefblauer Eisriese.' },
    { b: 'neptun', q: 'Wie wurde Neptun entdeckt?', a: ['Zuerst berechnet, dann im Fernrohr gefunden', 'Von Astronauten besucht', 'Mit blossem Auge gesehen', 'Durch Zufall bei einem Flug'], w: '1846 berechneten Forschende, wo ein unbekannter Planet sein muss. Dort fanden sie Neptun.', e: 1 },
    { b: 'neptun', q: 'Wie lange dauert ein Jahr auf Neptun?', a: ['165 Erdjahre', '1 Erdjahr', '29 Erdjahre', '88 Erdtage'], w: 'Neptun hat eine riesige Bahn. Seit seiner Entdeckung hat er erst etwa eine Runde geschafft.', e: 1 },
    // Pluto
    { b: 'pluto', q: 'Was ist Pluto heute?', a: ['Ein Zwergplanet', 'Der 9. Planet', 'Ein Stern', 'Ein Mond der Erde'], w: 'Seit 2006 zählt Pluto zu den Zwergplaneten. Er ist zu klein und teilt seine Bahn mit vielen anderen Körpern.' },
    { b: 'pluto', q: 'Wie gross ist Pluto?', a: ['Kleiner als unser Mond', 'Grösser als die Erde', 'So gross wie Jupiter', 'Gleich gross wie Mars'], w: 'Pluto hat nur etwa 2400 km Durchmesser. Unser Mond hat 3500 km.' },
    { b: 'pluto', q: 'Welche Form hat die grosse helle Fläche auf Pluto?', a: ['Ein Herz', 'Ein Stern', 'Ein Dreieck', 'Ein Ring'], w: 'Die Raumsonde New Horizons fotografierte 2015 eine riesige herzförmige Ebene.', e: 1 },
    // Allgemein (Sonnensystem)
    { b: 'all', q: 'Wie viele Planeten hat unser Sonnensystem?', a: ['8', '9', '7', '12'], w: 'Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus, Neptun. Pluto ist ein Zwergplanet.' },
    { b: 'all', q: 'Welche Planeten sind Gesteinsplaneten?', a: ['Merkur, Venus, Erde, Mars', 'Jupiter, Saturn, Uranus, Neptun', 'Erde, Jupiter, Neptun, Mars', 'Alle acht'], w: 'Die vier inneren Planeten haben einen festen Boden aus Gestein.' },
    { b: 'all', q: 'Was ist der Unterschied zwischen einem Stern und einem Planeten?', a: ['Ein Stern leuchtet selbst, ein Planet wird angestrahlt', 'Planeten sind immer grösser', 'Sterne kreisen um Planeten', 'Es gibt keinen Unterschied'], w: 'Sterne wie die Sonne erzeugen ihr eigenes Licht. Planeten und Monde werfen nur Licht zurück.' },
    { b: 'all', q: 'Warum gibt es bei uns Jahreszeiten?', a: ['Weil die Erdachse schief steht', 'Weil die Erde im Sommer näher bei der Sonne ist', 'Weil die Sonne im Winter schwächer leuchtet', 'Weil der Mond die Sonne verdeckt'], w: 'Die schiefe Erdachse sorgt dafür, dass die Sonne im Sommer steiler auf uns scheint und die Tage länger sind. Der Abstand zur Sonne ist nicht der Grund.' },
    { b: 'all', q: 'Was hilft dir, die Reihenfolge der Planeten zu merken?', a: ['«Mein Vater erklärt mir jeden Sonntag unseren Nachthimmel.»', '«Alle Kinder lieben Schokolade.»', '«Morgens ist es kalt.»', '«Eins, zwei, drei, vier.»'], w: 'Die Anfangsbuchstaben: Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus, Neptun.' },
    { b: 'all', q: 'Sind die Abstände in diesem Spiel echt?', a: ['Nein, in Wirklichkeit sind die Planeten viel weiter voneinander entfernt', 'Ja, genau so', 'Nein, in Wirklichkeit sind sie viel näher', 'Es gibt keine Abstände'], w: 'Wäre die Sonne ein Fussball, wäre die Erde ein Pfefferkorn etwa 25 Meter entfernt, und Neptun wäre über 700 Meter weit weg.', e: 1 },
    { b: 'all', q: 'Was ist ein Komet?', a: ['Ein Brocken aus Eis und Staub, der in Sonnennähe einen Schweif bekommt', 'Ein kleiner Stern', 'Ein Planet mit Ringen', 'Ein Mond der Sonne'], w: 'Kommt ein Komet der Sonne nahe, verdampft Eis und es entsteht ein leuchtender Schweif.', e: 1 }
  ];

  return { KOERPER, F };
})();
