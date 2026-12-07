// Inhalte des männlichen Modells: Strukturen, Rundgang (Weg der Spermien), Aufgabenfassung.
// Gleiche Konventionen wie content.js. Begriffe nach Natura Biologie 7–10 (Klett); deutsche Namen.
// erect: [von, bis] Erektion 0 = entspannt … 1 = versteift (wird in der Station abgespielt)
// sperm: [von, bis, Tempo] Abschnitt des Spermienwegs (Marken aus meta_maennlich.json), in dem Spermien wandern
// link: Sprung in das andere Modell (z. B. zur Befruchtung im weiblichen Modell)

export const GROUPS = [
  ['Innere Geschlechtsorgane', ['hoden', 'hodenkanaelchen', 'nebenhoden', 'samenleiter', 'blaeschendruese', 'prostata', 'cowper', 'harnsamenroehre']],
  ['Äußere Geschlechtsorgane', ['penis', 'eichel', 'vorhaut', 'schwellkoerper', 'harnroehrenschwellkoerper', 'hodensack']],
  ['Nachbarorgane', ['blase', 'enddarm', 'becken']],
];

export const ANNOTATIONS = [
  // ------------------------------------------------------------- innere Geschlechtsorgane
  {
    id: 'hoden', title: 'Hoden', kicker: 'paarig · Bildungsort der Spermien', color: '#f3c46e',
    meshes: ['M_Hoden_', 'M_Hodenkanaelchen_'], anchor: 'M_Hoden_L',
    text:
      'Die beiden Hoden sind etwa pflaumengroß und liegen außerhalb des Bauchraums im Hodensack. Dort ist es 2–3 °C kühler als im Körperinneren – das brauchen die Spermien zu ihrer Entwicklung. ' +
      'Ab der Pubertät entstehen in den Hoden ständig neue Spermien. Außerdem bilden sie das Hormon Testosteron, das Bartwuchs, tiefe Stimme und Muskelaufbau mit steuert.',
    facts: [['Größe', '≈ 4–5 × 3 × 2,5 cm'], ['Temperatur', '2–3 °C unter Körpertemperatur'], ['neue Spermien', 'rund 1000 pro Sekunde'], ['Hormon', 'Testosteron']],
  },
  {
    id: 'hodenkanaelchen', title: 'Hodenkanälchen', kicker: 'in den Hodenläppchen', color: '#eeb457', parent: 'hoden', layer: 'inner', cut: 'S',
    meshes: ['M_Hodenkanaelchen_'], anchor: 'M_Hodenkanaelchen_L',
    text:
      'Bindegewebige Scheidewände teilen jeden Hoden in viele Läppchen. Darin liegen eng aufgeknäuelte Hodenkanälchen. In ihrer Wand entwickeln sich aus Vorläuferzellen die Spermien – das dauert gut zwei Monate.',
    facts: [['Läppchen je Hoden', '≈ 250'], ['Länge aller Kanälchen', 'mehrere hundert Meter'], ['Entwicklung eines Spermiums', '≈ 64–74 Tage']],
  },
  {
    id: 'nebenhoden', title: 'Nebenhoden', kicker: 'Reifung und Speicher', color: '#e8954f',
    meshes: ['M_Nebenhoden_'], anchor: 'M_Nebenhoden_L',
    text:
      'Der Nebenhoden liegt wie eine Haube hinten auf dem Hoden. Er besteht aus einem einzigen, stark gewundenen Gang. Hier reifen die Spermien weiter, werden beweglich und bis zum Spermienerguss gespeichert. ' +
      'Beim Abtasten fühlt er sich wie ein weicher Strang an – das ist normal.',
    facts: [['Länge des Gangs', '≈ 6 m (aufgeknäuelt)'], ['Aufgabe', 'Reifung, Speicherung'], ['Durchlauf', 'einige Tage bis zwei Wochen']],
  },
  {
    id: 'samenleiter', title: 'Spermienleiter', kicker: 'paarig · Weg der Spermien', color: '#f08a5d',
    meshes: ['M_Spermienleiter_'], anchor: 'M_Spermienleiter_L',
    text:
      'Ein dünner, muskulöser Schlauch führt die Spermien vom Nebenhoden durch den Leistenkanal in den Bauchraum, seitlich an der Harnblase vorbei nach hinten. Sein erweitertes Ende (Ampulle) mündet in der Prostata in die Harn-Spermien-Röhre. ' +
      'Beim Spermienerguss ziehen sich seine Muskeln wellenförmig zusammen und schieben die Spermien vorwärts.',
    facts: [['Länge', '≈ 30–45 cm'], ['Weg', 'Leistenkanal → Blase → Prostata'], ['Antrieb', 'Muskelwellen']],
  },
  {
    id: 'blaeschendruese', title: 'Bläschendrüse', kicker: 'paarig · Teil des Spermas', color: '#8cc66a',
    meshes: ['M_Blaeschendruese_'], anchor: 'M_Blaeschendruese_L',
    text:
      'Die beiden gelappten Drüsen liegen hinter der Harnblase. Sie bilden den größten Teil der Flüssigkeit im Sperma. Sie enthält Fruchtzucker – Energie für die Spermien auf ihrem langen Weg.',
    facts: [['Anteil am Sperma', '≈ 60–70 %'], ['enthält', 'Fruchtzucker'], ['Lage', 'hinter der Harnblase']],
  },
  {
    id: 'prostata', title: 'Prostata', kicker: 'Vorsteherdrüse', color: '#4fb3a6',
    meshes: ['M_Prostata'], anchor: 'M_Prostata',
    text:
      'Die kastaniengroße Drüse umschließt die Harn-Spermien-Röhre direkt unter der Harnblase. Ihre dünnflüssige Absonderung macht die Spermien beweglicher. Ihre Muskeln helfen beim Spermienerguss mit.',
    facts: [['Größe', '≈ 4 × 3 × 2 cm (Kastanie)'], ['Anteil am Sperma', '≈ 20–30 %'], ['Lage', 'unter der Harnblase, vor dem Enddarm']],
  },
  {
    id: 'cowper', title: 'Cowper-Drüse', kicker: 'paarig · erbsengroß', color: '#7fd3c3',
    meshes: ['M_CowperDruese_'], anchor: 'M_CowperDruese_L',
    text:
      'Zwei erbsengroße Drüsen geben bei sexueller Erregung schon vor dem Spermienerguss einen klaren Tropfen ab (Lusttropfen). Er reinigt die Harn-Spermien-Röhre und macht die Eichel feucht. ' +
      'Auch dieser Tropfen kann Spermien enthalten – „Aufpassen“ schützt deshalb nicht sicher vor einer Schwangerschaft.',
    facts: [['Größe', 'erbsengroß'], ['Absonderung', 'Lusttropfen'], ['Wichtig', 'kann Spermien enthalten']],
  },
  {
    id: 'harnsamenroehre', title: 'Harn-Spermien-Röhre', kicker: 'gemeinsamer Weg', color: '#e5b443',
    meshes: ['M_HarnSamenRoehre'], anchor: 'M_HarnSamenRoehre',
    text:
      'Die Röhre führt von der Harnblase durch Prostata und Penis bis zur Öffnung an der Eichel. Durch sie fließt Urin – oder beim Spermienerguss Sperma, aber nie beides gleichzeitig: Bei einer Erektion verschließt ein Muskel den Ausgang der Blase.',
    facts: [['Länge', '≈ 20 cm'], ['bei der Frau', 'Harnröhre ≈ 3–4 cm, getrennt von der Scheide'], ['Mündung', 'an der Spitze der Eichel']],
  },
  // ------------------------------------------------------------- äußere Geschlechtsorgane
  {
    id: 'penis', title: 'Penis', kicker: 'Glied', color: '#dba596',
    meshes: ['M_Penis_', 'M_Eichel', 'M_Vorhaut', 'M_Penisschwellkoerper', 'M_Harnroehrenschwellkoerper'], anchor: 'M_Penis',
    text:
      'Der Penis besteht aus Schaft und Eichel. Im Inneren liegen drei Schwellkörper: zwei Penisschwellkörper oben und der Harnröhrenschwellkörper unten, der die Harn-Spermien-Röhre umgibt. ' +
      'Bei sexueller Erregung füllen sich die Schwellkörper mit Blut und der Penis wird steif. Länge, Dicke, Form und Krümmung sind sehr verschieden – das ist normal.',
    facts: [['entspannt', 'sehr unterschiedlich lang'], ['versteift (Durchschnitt)', '≈ 13 cm'], ['Schwellkörper', '3'], ['entspricht bei der Frau', 'dem Kitzler']],
  },
  {
    id: 'eichel', title: 'Eichel', kicker: 'vorderes Ende des Penis', color: '#d46ad8', parent: 'penis',
    meshes: ['M_Eichel'], anchor: 'M_Eichel',
    text: 'Die Eichel ist das verdickte vordere Ende des Harnröhrenschwellkörpers. Sie ist besonders dicht mit Nervenenden besetzt. An ihrer Spitze mündet die Harn-Spermien-Röhre.',
    facts: [['Rand', 'Eichelkranz'], ['entspricht bei der Frau', 'der Kitzlereichel']],
  },
  {
    id: 'vorhaut', title: 'Vorhaut', kicker: 'bewegliche Hautfalte', color: '#eaa6cf', parent: 'penis',
    meshes: ['M_Vorhaut'], anchor: 'M_Vorhaut',
    text:
      'Eine bewegliche Hautfalte bedeckt die Eichel und schützt sie. Bei einer Erektion gleitet sie zurück. Darunter sammelt sich ein weißlicher Talg (Smegma) – deshalb die Vorhaut beim Waschen täglich zurückschieben. ' +
      'Lässt sie sich nach der Pubertät nicht zurückschieben (Vorhautverengung), sollte man zum Arzt oder zur Ärztin gehen. Bei einer Beschneidung wird die Vorhaut entfernt.',
    facts: [['Aufgabe', 'Schutz der Eichel'], ['Pflege', 'täglich zurückschieben und waschen'], ['entspricht bei der Frau', 'der Kitzlervorhaut']],
  },
  {
    id: 'schwellkoerper', title: 'Penisschwellkörper', kicker: 'paarig · im Inneren', color: '#8e63da', parent: 'penis', layer: 'inner', cut: 'S',
    meshes: ['M_Penisschwellkoerper'], anchor: 'M_Penisschwellkoerper_L',
    text:
      'Zwei Schwellkörper liegen oben im Penis. Sie bestehen aus einem schwammartigen Gewebe mit vielen Hohlräumen. Bei Erregung erweitern sich die zuführenden Blutgefäße, die Hohlräume füllen sich mit Blut, und der Abfluss wird abgedrückt – der Penis wird steif. ' +
      'Hinten setzen die Schwellkörper mit zwei Schenkeln am Schambein an.',
    facts: [['Anzahl', '2'], ['Füllung', 'Blut'], ['Ansatz', 'Schambogen'], ['entspricht bei der Frau', 'Kitzlerschaft und -schenkeln']],
  },
  {
    id: 'harnroehrenschwellkoerper', title: 'Harnröhrenschwellkörper', kicker: 'umgibt die Harn-Spermien-Röhre', color: '#7273e0', parent: 'penis', layer: 'inner', cut: 'S',
    meshes: ['M_Harnroehrenschwellkoerper'], anchor: 'M_Harnroehrenschwellkoerper',
    text:
      'Der dritte Schwellkörper liegt unten im Penis und umschließt die Harn-Spermien-Röhre. Er wird bei der Erektion weniger prall, damit die Röhre für das Sperma offen bleibt. Vorn bildet er die Eichel, hinten eine Verdickung im Damm.',
    facts: [['Anzahl', '1'], ['umschließt', 'die Harn-Spermien-Röhre'], ['entspricht bei der Frau', 'den Vorhofschwellkörpern']],
  },
  {
    id: 'hodensack', title: 'Hodensack', kicker: 'Haut mit Muskelschicht', color: '#d6a58e',
    meshes: ['M_Hodensack'], anchor: 'M_Hodensack',
    text:
      'Der Hodensack ist eine Hauttasche mit einer dünnen Muskelschicht, durch eine Scheidewand in zwei Fächer geteilt. Bei Kälte zieht er sich zusammen und holt die Hoden näher an den Körper, bei Wärme wird er schlaff – so bleibt die Temperatur für die Spermien richtig. Oft hängt ein Hoden etwas tiefer als der andere.',
    facts: [['Aufgabe', 'Hoden kühl halten und schützen'], ['entspricht bei der Frau', 'den äußeren Vulvalippen']],
  },
  // ------------------------------------------------------------- Nachbarorgane
  {
    id: 'blase', title: 'Harnblase', kicker: 'Nachbarorgan', color: '#f2cf5b',
    meshes: ['U_Blase'], anchor: 'U_Blase',
    text: 'Sie sammelt den Urin aus den Nieren. Beim Mann liegt sie vor dem Enddarm, direkt auf der Prostata.',
    facts: [['Fassungsvermögen', '≈ 300–500 ml']],
  },
  {
    id: 'enddarm', title: 'Enddarm mit After', kicker: 'Nachbarorgan', color: '#a9744f',
    meshes: ['U_Enddarm'], anchor: 'U_Enddarm',
    text: 'Der letzte Abschnitt des Darms liegt hinter Harnblase, Bläschendrüsen und Prostata und endet am After.',
    facts: [['Länge', '≈ 15 cm']],
  },
  {
    id: 'becken', title: 'Becken', kicker: 'knöcherner Schutz', color: '#e8dfc8',
    meshes: ['U_Kreuzbein', 'U_Steissbein', 'U_Darmbein_', 'U_Schambein_', 'U_Sitzbein_'], anchor: 'U_Darmbein_L',
    text: 'Das männliche Becken ist schmaler und höher als das weibliche, der Schambogen unter der Schambeinfuge ist enger.',
    facts: [['im Modell', 'stark vereinfacht']],
  },
];

export const ERECTION_LABELS = [[0.25, 'entspannt'], [0.75, 'halb versteift'], [1.01, 'versteift']];

export const TOUR = [
  {
    id: 'm_lage', title: 'Wo liegen die Organe?', kicker: 'Überblick',
    text: 'Die Hoden liegen außerhalb des Bauchraums im Hodensack, der Penis vor dem Schambein. Im Becken liegen Bläschendrüsen und Prostata – direkt an der Harnblase und vor dem Enddarm. Spermienleiter verbinden Hoden und Prostata.',
    aufgabe: 'Drehe das Modell und schaue es von allen Seiten an.',
    aufgabeNotes: [
      ['beobachte', 'Welche Geschlechtsorgane liegen außerhalb des Körpers, welche im Becken?'],
      ['frage', 'Welche Organe gehören nicht zu den Geschlechtsorganen? Nutze die Liste „Strukturen“.'],
    ],
    view: { az: -140, el: 12, d: 56, t: [0, -8.5, -3] }, koerper: true, cut: 'G', umg: true, becken: true, erect: [0, 0], highlight: [],
    show: ['hoden', 'samenleiter', 'blaeschendruese', 'prostata', 'penis', 'blase', 'enddarm', 'becken'],
  },
  {
    id: 'm_schnitt', title: 'Harnweg und Spermienweg', kicker: 'Seitenschnitt',
    text: 'Im Schnitt durch die Körpermitte sieht man: Urin und Sperma verlassen den Körper durch dieselbe Röhre, die Harn-Spermien-Röhre. Dahinter liegen Prostata und Enddarm.',
    aufgabe: 'Das Modell ist in der Mitte durchgeschnitten. Du blickst von rechts auf die Schnittfläche.',
    aufgabeNotes: [
      ['beobachte', 'Verfolge die markierte Röhre von der Harnblase bis zur Spitze des Penis.'],
      ['frage', 'Vergleiche mit dem weiblichen Modell: Wie viele Öffnungen gibt es dort?'],
    ],
    view: { az: 90, el: 4, d: 44, t: [0, -9, -3] }, koerper: true, cut: 'S', umg: true, becken: true, erect: [0, 0],
    highlight: ['harnsamenroehre', 'prostata', 'blase'],
  },
  {
    id: 'm_hoden', title: 'Im Hoden entstehen Spermien', kicker: 'Hoden · Hodenkanälchen',
    text: 'Der Hoden ist in viele Läppchen geteilt. In den aufgeknäuelten Hodenkanälchen entstehen ab der Pubertät ständig neue Spermien – rund 1000 in jeder Sekunde. Die Entwicklung eines Spermiums dauert gut zwei Monate. Weil das bei Körpertemperatur nicht gut gelingt, liegen die Hoden außen im kühleren Hodensack.',
    notes: [['modell', 'Der linke Hoden ist längs aufgeschnitten. Die Spermien sind stark vergrößert (in Wirklichkeit ≈ 0,06 mm lang).']],
    aufgabe: 'Der linke Hoden ist aufgeschnitten. Die hellblauen Punkte sind stark vergrößerte Spermien.',
    aufgabeNotes: [
      ['beobachte', 'Wie ist der Hoden innen aufgebaut? Wohin wandern die Spermien?'],
      ['frage', 'Warum liegen die Hoden außerhalb des Bauchraums?'],
    ],
    view: { az: 92, el: 6, d: 15, t: [-1.75, -15.2, -4.4] }, cut: 'S', umg: false, becken: false, erect: [0, 0],
    highlight: ['hoden', 'nebenhoden'], sperm: ['start', 'nebenhoden', 0.05], hide: ['hodensack'],
  },
  {
    id: 'm_nebenhoden', title: 'Reifung im Nebenhoden', kicker: 'Nebenhoden',
    text: 'Aus dem Hoden gelangen die Spermien in den Nebenhoden – einen einzigen, etwa 6 m langen, stark gewundenen Gang. Hier werden sie beweglich und reifen weiter. Bis zum Spermienerguss werden sie dort gespeichert.',
    aufgabe: 'Markiert ist der Nebenhoden. Verfolge die Spermien.',
    aufgabeNotes: [
      ['beobachte', 'Wo liegt der Nebenhoden im Vergleich zum Hoden?'],
      ['frage', 'Welche Aufgaben hat der Nebenhoden? Lies in der Liste nach.'],
    ],
    view: { az: -50, el: 10, d: 15, t: [-2.2, -15.0, -3.6] }, cut: 'G', umg: false, becken: false, erect: [0, 0],
    highlight: ['nebenhoden'], sperm: ['nebenhoden', 'samenleiter', 0.04], hide: ['hodensack'], xray: true,
  },
  {
    id: 'm_samenleiter', title: 'Der lange Weg durch den Spermienleiter', kicker: 'Spermienleiter · Leistenkanal',
    text: 'Vom Nebenhoden führt der Spermienleiter nach oben, durch den Leistenkanal in den Bauchraum, seitlich an der Harnblase vorbei nach hinten bis zur Prostata – insgesamt 30–45 cm. Beim Spermienerguss schieben Muskelwellen die Spermien hindurch.',
    aufgabe: 'Verfolge den markierten Spermienleiter vom Hoden bis zur Prostata.',
    aufgabeNotes: [
      ['beobachte', 'Beschreibe den Weg des Spermienleiters. An welchen Organen läuft er vorbei?'],
      ['frage', 'Warum ist der Weg der Spermien so lang? (Tipp: Wo entstehen sie, wo verlassen sie den Körper?)'],
    ],
    view: { az: -150, el: 14, d: 40, t: [0, -6.5, -3] }, koerper: true, cut: 'G', umg: true, becken: true, erect: [0, 0],
    highlight: ['samenleiter'], sperm: ['samenleiter', 'harnroehre', 0.06], xray: true,
  },
  {
    id: 'm_druesen', title: 'Aus Spermien wird Sperma', kicker: 'Bläschendrüsen · Prostata · Cowper-Drüsen',
    text: 'Kurz vor der Prostata kommen Flüssigkeiten dazu: Die Bläschendrüsen liefern den größten Teil, mit Fruchtzucker als Energie. Die Prostata macht die Spermien beweglicher. Spermien sind nur ein winziger Teil des Spermas. Die Cowper-Drüsen geben schon vorher einen klaren Tropfen ab – auch er kann Spermien enthalten.',
    notes: [['info', 'Bei einem Spermienerguss werden etwa 2–6 ml Sperma ausgestoßen, darin meist 40 bis über 200 Millionen Spermien.']],
    aufgabe: 'Markiert sind drei Drüsen. Sie geben Flüssigkeit zu den Spermien.',
    aufgabeNotes: [
      ['beobachte', 'Wo liegen die markierten Drüsen? Wo münden die Spermienleiter?'],
      ['frage', 'Woraus besteht Sperma? Lies bei den Drüsen nach.'],
    ],
    view: { az: -160, el: 6, d: 22, t: [0, -6.6, -1.8] }, cut: 'G', umg: true, becken: false, erect: [0, 0],
    highlight: ['blaeschendruese', 'prostata', 'cowper'], sperm: ['ampulle', 'harnroehre', 0.05], xray: true,
  },
  {
    id: 'm_harnroehre', title: 'Ein Weg für Urin und Sperma', kicker: 'Harn-Spermien-Röhre',
    text: 'Die etwa 20 cm lange Harn-Spermien-Röhre führt durch Prostata und Penis bis zur Eichel. Urin und Sperma nutzen denselben Weg, aber nie gleichzeitig: Bei einer Erektion verschließt ein Muskel am Blasenausgang die Blase.',
    aufgabe: 'Das Modell ist in der Mitte durchgeschnitten. Markiert ist eine lange Röhre.',
    aufgabeNotes: [
      ['beobachte', 'Durch welche Organe führt die markierte Röhre?'],
      ['frage', 'Warum kann beim Spermienerguss kein Urin austreten?'],
    ],
    view: { az: 96, el: 6, d: 30, t: [0, -10, -4.6] }, koerper: true, cut: 'S', umg: true, becken: false, erect: [0, 0],
    highlight: ['harnsamenroehre', 'harnroehrenschwellkoerper'],
  },
  {
    id: 'm_erektion', title: 'Die Erektion', kicker: 'Schwellkörper',
    text: 'Bei sexueller Erregung erweitern sich die Blutgefäße, die in die Schwellkörper führen. Ihre schwammartigen Hohlräume füllen sich mit Blut, der Abfluss wird abgedrückt – der Penis wird größer, steif und richtet sich auf. In der Pubertät kommen Erektionen oft auch ohne Anlass vor, auch nachts im Schlaf. Das ist normal.',
    notes: [['info', 'Mit dem Regler „Erektion“ rechts unten kannst du selbst einstellen, wie stark die Schwellkörper gefüllt sind.']],
    aufgabe: 'Der Regler „Erektion“ läuft von „entspannt“ bis „versteift“. Du kannst ihn auch selbst bewegen.',
    aufgabeNotes: [
      ['beobachte', 'Was verändert sich an den Schwellkörpern, am Penis und an der Vorhaut?'],
      ['frage', 'Erkläre mit dem Begriff „Schwellkörper“, wie eine Erektion entsteht.'],
    ],
    view: { az: 100, el: 6, d: 34, t: [0, -9, -6.5] }, koerper: true, cut: 'S', umg: false, becken: true, erect: [0, 1], dur: 16,
    highlight: ['schwellkoerper', 'harnroehrenschwellkoerper'],
  },
  {
    id: 'm_erguss', title: 'Der Spermienerguss', kicker: 'Ejakulation',
    text: 'Auf dem Höhepunkt der Erregung ziehen sich die Muskeln von Spermienleitern, Bläschendrüsen, Prostata und Beckenboden rhythmisch zusammen. Das Sperma wird in Schüben durch die Harn-Spermien-Röhre nach außen gepresst. Den ersten Spermienerguss erleben viele Jungen in der Pubertät nachts im Schlaf (feuchter Traum).',
    notes: [['modell', 'Die Spermien sind stark vergrößert und viel weniger als in Wirklichkeit.']],
    aufgabe: 'Beobachte den Weg der Spermien beim Spermienerguss.',
    aufgabeNotes: [
      ['beobachte', 'Wo starten die Spermien, wo verlassen sie den Körper?'],
      ['frage', 'Nenne die Stationen, die die Spermien vom Hoden bis nach außen durchlaufen.'],
    ],
    view: { az: 100, el: 8, d: 40, t: [0, -8, -5] }, koerper: true, cut: 'S', umg: false, becken: false, erect: [1, 1], dur: 14,
    highlight: ['samenleiter', 'harnsamenroehre'], sperm: ['ampulle', 'ende', 0.35],
  },
  {
    id: 'm_befruchtung', title: 'Und dann? Die Befruchtung', kicker: 'Verbindung zum weiblichen Modell',
    text: 'Nach dem Geschlechtsverkehr schwimmen die Spermien durch Scheide, Gebärmutter und Eileiter. Nur wenige Hundert erreichen die Eizelle. Im Körper der Frau können Spermien bis zu fünf Tage überleben. Wie es weitergeht, zeigt das weibliche Modell.',
    aufgabe: 'Wechsle in das weibliche Modell und beobachte die Station „Befruchtung“.',
    aufgabeNotes: [['frage', 'Wo treffen Spermium und Eizelle aufeinander?']],
    view: { az: -150, el: 10, d: 46, t: [0, -8, -3] }, cut: 'G', umg: false, becken: false, erect: [0, 0], highlight: [],
    sperm: ['start', 'ende', 0.04],
    link: { model: 'w', station: 'befruchtung', label: 'Weiter im weiblichen Modell: Befruchtung →' },
  },
  {
    id: 'm_vorhaut', title: 'Vorhaut und Hygiene', kicker: 'Eichel · Vorhaut',
    text: 'Die Vorhaut schützt die empfindliche Eichel. Darunter bildet sich Talg (Smegma). Deshalb gehört zur täglichen Hygiene, die Vorhaut zurückzuschieben und die Eichel mit Wasser zu waschen. Lässt sich die Vorhaut nach der Pubertät nicht zurückschieben, hilft eine Ärztin oder ein Arzt.',
    notes: [['info', 'Bei einer Beschneidung wird die Vorhaut entfernt – aus medizinischen oder religiösen Gründen.']],
    aufgabe: 'Markiert sind Eichel und Vorhaut. Bewege den Regler „Erektion“.',
    aufgabeNotes: [
      ['beobachte', 'Was passiert mit der Vorhaut, wenn der Penis steif wird?'],
      ['frage', 'Warum ist es wichtig, die Vorhaut beim Waschen zurückzuschieben?'],
    ],
    view: { az: 150, el: 4, d: 18, t: [0, -14, -8.4] }, cut: 'G', umg: false, becken: false, erect: [0, 0.6], dur: 14,
    highlight: ['eichel', 'vorhaut'],
  },
  {
    id: 'm_tasten', title: 'Hoden abtasten', kicker: 'Vorsorge',
    text: 'Hodenkrebs ist bei jungen Männern zwischen 20 und 40 Jahren die häufigste Krebsart – und gut heilbar, wenn er früh entdeckt wird. Ab der Pubertät kann man einmal im Monat nach dem warmen Duschen jeden Hoden zwischen Daumen und Fingern abtasten. Ein harter, schmerzloser Knoten sollte ärztlich untersucht werden. Der Nebenhoden fühlt sich wie ein weicher Strang an – das ist normal.',
    aufgabe: 'Markiert sind Hoden und Nebenhoden.',
    aufgabeNotes: [
      ['beobachte', 'Wo liegt der Nebenhoden? Wie würde er sich beim Abtasten anfühlen?'],
      ['frage', 'Warum ist es sinnvoll, die Hoden regelmäßig abzutasten?'],
    ],
    view: { az: 140, el: 4, d: 20, t: [0, -15.2, -4.6] }, cut: 'G', umg: false, becken: false, erect: [0, 0], xray: true,
    highlight: ['hoden', 'nebenhoden'],
  },
  {
    id: 'm_mythen', title: 'Zwei Mythen', kicker: 'Mythos geklärt',
    text: 'Über Penis und Spermien kursieren viele falsche Vorstellungen. Zwei davon:',
    notes: [
      ['mythos', '„Ein großer Penis zeigt Männlichkeit und Fruchtbarkeit.“ – Falsch. Größe und Form sind sehr verschieden und sagen nichts über Männlichkeit oder Fruchtbarkeit aus. Entspannt sehr unterschiedlich große Penisse sind versteift oft ähnlich groß (im Durchschnitt ≈ 13 cm).'],
      ['mythos', '„Spermienstau macht krank.“ – Falsch. Spermien, die nicht ausgestoßen werden, baut der Körper ab, oder sie gehen bei einem nächtlichen Spermienerguss ab. Es entsteht kein Schaden – und es ist nie ein Grund, jemanden zu Sex zu drängen.'],
    ],
    aufgabe: 'Lies die beiden Aussagen. Stimmen sie?',
    aufgabeNotes: [
      ['frage', '„Ein großer Penis zeigt Männlichkeit und Fruchtbarkeit.“ – Stimmt das? Begründe mit dem Modell (Wo entstehen Spermien?).'],
      ['frage', '„Spermienstau macht krank.“ – Was passiert mit Spermien, die nicht ausgestoßen werden? Recherchiere.'],
    ],
    view: { az: -150, el: 10, d: 40, t: [0, -10, -4] }, cut: 'G', umg: false, becken: false, erect: [0, 0], highlight: [], hideHotspots: true,
  },
  {
    id: 'm_kritik', title: 'Modellkritik', kicker: 'Was dieses Modell (nicht) zeigt',
    text: 'Prüfe das Modell kritisch: Was zeigt es richtig – und was ist vereinfacht?',
    notes: [
      ['modell', 'Größen und Lage sind angenähert. Jeder Körper ist anders – Penis und Hoden unterscheiden sich stark in Größe und Form.'],
      ['modell', 'Die Spermien sind stark vergrößert und viel zu wenige. Die Hodenkanälchen sind nur angedeutet.'],
      ['modell', 'Es fehlen Haut, Blutgefäße, Nerven, Muskeln des Beckenbodens und der Spermienstrang (Gefäße zum Hoden).'],
      ['modell', 'Die Erektion ist als Überblendung zwischen drei Stellungen gezeigt.'],
    ],
    aufgabe: 'Prüfe das Modell kritisch: Was zeigt es richtig – und was ist vereinfacht?',
    aufgabeNotes: [
      ['frage', 'Wie groß ist ein echtes Spermium? Warum ist es im Modell so viel größer?'],
      ['frage', 'Welche Teile des Körpers fehlen im Modell?'],
      ['frage', 'Sehen die Geschlechtsorgane bei allen Menschen genau so aus?'],
    ],
    view: { az: -140, el: 12, d: 56, t: [0, -8.5, -3] }, koerper: true, cut: 'G', umg: true, becken: true, erect: [0, 0],
    highlight: [], hideHotspots: true,
  },
];
