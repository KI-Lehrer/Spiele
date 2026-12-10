/* Die Palmhafen-Akten – Wortlisten und Fälle
   Schweizer Rechtschreibung (ohne ß). Wortarten nach dem Schweizer 5-Wortarten-Modell:
   N = Nomen, V = Verb, A = Adjektiv, P = Pronomen (inkl. Artikel), T = Partikel.
   Hier kann man Wörter ergänzen oder durch Wörter aus dem eigenen Lehrmittel ersetzen. */
window.PH_DATEN = {
  wortarten: {
    N: { name: 'Nomen',    mehrzahl: 'Nomen',    farbe: '#ff5fa2' },
    V: { name: 'Verb',     mehrzahl: 'Verben',    farbe: '#23d5ff' },
    A: { name: 'Adjektiv', mehrzahl: 'Adjektive', farbe: '#ffc53d' },
    P: { name: 'Pronomen', mehrzahl: 'Pronomen',  farbe: '#a98bff' },
    T: { name: 'Partikel', mehrzahl: 'Partikeln', farbe: '#5ee38a' }
  },

  woerter: {
    N: ['Hafen','Leuchtturm','Velo','Glace','Möwe','Palme','Strand','Detektivin','Spur','Lupe','Rätsel',
        'Schlüssel','Brücke','Welle','Sonnenbrille','Koffer','Zeugin','Fussabdruck','Notizbuch','Bahnhof',
        'Kiosk','Muschel','Boot','Ferien','Freundschaft','Mut','Angst','Idee','Geheimnis','Taschenlampe',
        'Trottinett','Znüni','Schule','Hund','Katze','Freude','Abend','Zeitung','Fenster','Bäckerei'],
    V: ['rennen','suchen','finden','entdecken','schwimmen','flüstern','beobachten','verstecken','lachen',
        'springen','fragen','antworten','notieren','klettern','glauben','wissen','denken','schleichen',
        'untersuchen','verfolgen','öffnen','schliessen','lesen','schreiben','träumen','fahren','sehen',
        'hören','sitzt','läuft','rief','fand','kennt','isst','hilft','spielen','tauchen','bauen','kaufen','verlieren'],
    A: ['schnell','leise','geheimnisvoll','hell','dunkel','rot','nass','warm','mutig','klug','neugierig',
        'freundlich','gross','klein','alt','jung','laut','müde','glücklich','spannend','seltsam','schmal',
        'breit','süss','salzig','lustig','schlau','verdächtig','sonnig','ruhig','frech','schwer','leicht',
        'bunt','ehrlich','wichtig','fröhlich','kalt','blau','eng'],
    P: ['ich','du','er','sie','es','wir','ihr','mich','dich','ihm','uns','euch','mein','dein','sein',
        'unser','euer','dieser','jene','der','die','das','ein','eine','man','niemand','jemand','alle',
        'welcher','wer','was','mir','dir','ihnen','deine','keiner','etwas','jeder'],
    T: ['und','oder','aber','weil','dass','wenn','auf','unter','neben','hinter','mit','ohne','für','nach',
        'bei','heute','morgen','gestern','hier','dort','sehr','nicht','immer','nie','schon','noch',
        'vielleicht','gern','leider','darum','trotzdem','zwischen','über','damit','ja','doch','sofort',
        'überall','dann','denn','sondern','obwohl']
  },

  /* Sätze für die Verhöre: Wort/Wortart, getrennt durch Leerzeichen */
  saetze: [
    'Die/P Detektivin/N findet/V heute/T eine/P alte/A Spur./N',
    'Ein/P neugieriger/A Hund/N schnüffelt/V am/T Strand./N',
    'Wir/P suchen/V den/P verlorenen/A Schlüssel/N unter/T der/P Brücke./N',
    'Der/P Kioskbesitzer/N verkauft/V süsse/A Glace/N und/T kalte/A Getränke./N',
    'Am/T Abend/N leuchtet/V der/P hohe/A Leuchtturm/N hell./A',
    'Mein/P Freund/N fährt/V schnell/A mit/T dem/P Velo/N zum/T Bahnhof./N',
    'Sie/P erzählt/V mir/P ein/P grosses/A Geheimnis./N',
    'Die/P Möwen/N kreischen/V laut/A über/T dem/P Hafen./N',
    'Niemand/P hat/V den/P geheimnisvollen/A Koffer/N gesehen./V',
    'Unsere/P Lehrerin/N liest/V gern/T spannende/A Krimis./N',
    'Das/P kleine/A Boot/N schaukelt/V auf/T den/P Wellen./N',
    'Ich/P notiere/V jede/P Spur/N in/T mein/P Notizbuch./N',
    'Die/P Zeugin/N war/V sehr/T müde,/A aber/T ehrlich./A',
    'Wir/P essen/V unser/P Znüni/N auf/T der/P Mauer./N',
    'Die/P schwarze/A Katze/N schläft/V ruhig/A hinter/T dem/P Kiosk./N',
    'Ihr/P findet/V die/P Lösung/N vielleicht/T morgen./T',
    'Jemand/P hat/V nachts/T laut/A gepfiffen./V',
    'Er/P wartet/V geduldig/A neben/T der/P roten/A Palme./N',
    'Dieser/P Fussabdruck/N ist/V nicht/T sehr/T gross./A',
    'Du/P hörst/V die/P Wellen/N und/T das/P Lachen/N der/P Kinder./N'
  ],

  /* Morpheme: VS = Vorsilbe, ST = Wortstamm, NS = Nachsilbe, EN = Endung */
  morpheme: [
    [['ver','VS'],['kauf','ST'],['en','EN']],
    [['un','VS'],['glaub','ST'],['lich','NS']],
    [['Freund','ST'],['lich','NS'],['keit','NS']],
    [['Ent','VS'],['deck','ST'],['ung','NS'],['en','EN']],
    [['Schön','ST'],['heit','NS']],
    [['er','VS'],['zähl','ST'],['t','EN']],
    [['Ver','VS'],['käuf','ST'],['er','NS']],
    [['lös','ST'],['bar','NS']],
    [['mut','ST'],['ig','NS']],
    [['zer','VS'],['brech','ST'],['lich','NS']],
    [['un','VS'],['trink','ST'],['bar','NS']],
    [['Ge','VS'],['heim','ST'],['nis','NS']],
    [['Ent','VS'],['scheid','ST'],['ung','NS']],
    [['spiel','ST'],['st','EN']],
    [['Les','ST'],['er','NS'],['in','NS']],
    [['Be','VS'],['weis','ST'],['e','EN']],
    [['ent','VS'],['spann','ST'],['t','EN']],
    [['Frei','ST'],['heit','NS']],
    [['ver','VS'],['such','ST'],['en','EN']],
    [['Glück','ST'],['lich','NS'],['keit','NS']]
  ],
  morphemNamen: { VS: 'Vorsilbe', ST: 'Wortstamm', NS: 'Nachsilbe', EN: 'Endung' },

  faelle: [
    { typ: 'N', titel: 'Die verschwundenen Namen', ort: 0, zeuge: 'Frau Moretti',
      story: 'Über Nacht sind in Palmhafen Wörter auf die Strassen gefallen. Sammle die Nomen, bevor der Abendwind sie ins Meer weht!',
      regel: 'Nomen bezeichnen Lebewesen, Dinge und Gedachtes wie Gefühle oder Ideen. Man schreibt sie gross.',
      probe: 'Probe: Passt ein Artikel davor? der Hafen, die Freude, das Geheimnis.' },
    { typ: 'V', titel: 'Stillstand im Hafen', ort: 1, zeuge: 'Kapitän Bo',
      story: 'Nichts bewegt sich mehr in Palmhafen: Die Boote stehen, die Möwen schweigen. Finde die Verben, damit die Stadt wieder in Bewegung kommt.',
      regel: 'Verben sagen, was jemand tut oder was geschieht. Man kann sie konjugieren.',
      probe: 'Probe: ich renne, du rennst, sie rannte. Auch läuft, fand und ist sind Verben.' },
    { typ: 'A', titel: 'Die graue Stadt', ort: 2, zeuge: 'Kioskbesitzer Ruedi',
      story: 'Palmhafen hat seine Eigenschaften verloren: Nichts ist mehr warm, bunt oder spannend. Bring die Adjektive zurück!',
      regel: 'Adjektive sagen, wie etwas ist. Man kann sie meistens steigern.',
      probe: 'Probe: schnell, schneller, am schnellsten. Sie passen zwischen Artikel und Nomen: das schnelle Velo.' },
    { typ: 'P', titel: 'Wer ist wer?', ort: 3, zeuge: 'Frau Keller vom Bahnhof',
      story: 'In Palmhafen weiss niemand mehr, wer gemeint ist. Sammle die Pronomen, die Nomen begleiten oder ersetzen.',
      regel: 'Pronomen begleiten oder ersetzen ein Nomen. Auch die Artikel gehören dazu.',
      probe: 'Beispiele: ich, du, sie, wir, mein, dieser, jemand, der, die, das, ein, eine.' },
    { typ: 'T', titel: 'Die kleinen Helfer', ort: 4, zeuge: 'Leuchtturmwärterin Ada',
      story: 'Ohne die unscheinbaren Partikeln fallen alle Sätze auseinander. Finde sie, bevor die Nacht kommt!',
      regel: 'Partikeln sind unveränderlich: Man kann sie weder konjugieren noch deklinieren noch steigern.',
      probe: 'Beispiele: und, aber, weil, auf, unter, heute, hier, sehr, nicht.' },
    { typ: 'M', titel: 'Der Silbendieb', ort: 0, zeuge: 'der Silbendieb', boss: true,
      story: 'Bosslevel! Ein geheimnisvoller Silbendieb hat Botschaften in der Stadt versteckt. Zerlege jedes Wort in seine Bausteine und stell ihn am Pier.',
      regel: 'Morpheme sind die kleinsten Bausteine eines Wortes, die eine Bedeutung tragen.',
      probe: 'Vorsilbe: ver-, un-, ent-. Wortstamm: kauf, glaub. Nachsilbe: -lich, -ung, -heit, -keit, -bar. Endung: -en, -st, -t, -e.' },
    { typ: 'X', titel: 'Die grosse Akte', ort: 2, zeuge: 'Kommissarin Sol',
      story: 'Finale! Alle Spuren führen zusammen. Bestimme bei jeder Spur die Wortart und schliesse die grosse Akte.',
      regel: 'Jetzt kommt alles gemischt: Nomen, Verben, Adjektive, Pronomen und Partikeln.',
      probe: 'Tipp: Mach die Proben aus den früheren Fällen (Artikel? konjugieren? steigern? unveränderlich?).' }
  ]
};
