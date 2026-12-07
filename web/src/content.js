// Inhalte: Strukturen (Annotationen), Zyklus-Phasen und Rundgang-Stationen.
// Koordinaten: 1 Einheit = 1 cm, three.js: +x = rechts (Patientin), +y = oben, -z = vorn.
// meshes: Namens-Präfixe der Objekte (z. B. 'W_Eierstock_' passt auf W_Eierstock_L__GS, W_Eierstock_R_Schnitt__F …).
// Fassungen: index.html = Lösung (mit Erklärungen), index.html?aufgabe = Aufgabenfassung (Beobachtungsaufträge).
// Begriffe nach Natura Biologie 7–10 (Klett); deutsche Namen, keine lateinischen.

export const GROUPS = [
  ['Innere Geschlechtsorgane', ['eierstock', 'follikel', 'gelbkoerper', 'eileiter', 'trichter', 'band', 'gebaermutter', 'schleimhaut', 'hals', 'scheide']],
  ['Äußere Geschlechtsorgane (Vulva)', ['vorhof', 'scheidenkranz', 'kleine', 'grosse', 'kitzler', 'eichel', 'vorhaut', 'schaft', 'schenkel', 'schwellkoerper']],
  ['Nachbarorgane', ['blase', 'harnroehre', 'enddarm', 'becken']],
];

// layer 'inner': liegt im Inneren → beim Anklicken wird der Frontalschnitt eingeschaltet
// day: Zyklustag, an dem die Struktur gut sichtbar ist (wird beim Anklicken eingestellt)
export const ANNOTATIONS = [
  // ------------------------------------------------------------- innere Geschlechtsorgane
  {
    id: 'eierstock', title: 'Eierstock', kicker: 'paarig · Bildungsort der Eizellen', color: '#f3c46e',
    meshes: ['W_Eierstock_'], anchor: 'W_Eierstock_L',
    text:
      'Die beiden Eierstöcke sind etwa so groß wie eine Pflaume. In ihnen liegen schon bei der Geburt alle Eizellen, die ein Mensch je haben wird – unreif, jede in einem Eibläschen. ' +
      'Ab der Pubertät reift in jedem Zyklus meist eine Eizelle heran. Außerdem bilden die Eierstöcke die Hormone Östrogen und Progesteron.',
    facts: [['Größe', '≈ 3–4 × 2 × 1 cm'], ['Eizellen bei Geburt', '≈ 1 Million'], ['zu Beginn der Pubertät', '≈ 300 000'], ['reifen im Leben heran', '≈ 400–500'], ['Hormone', 'Östrogen, Progesteron']],
  },
  {
    id: 'follikel', title: 'Follikel (Eibläschen)', kicker: 'Hülle der Eizelle', color: '#fff1c4', layer: 'inner', day: 12,
    meshes: ['W_Follikel_', 'W_Leitfollikel'], anchor: 'W_Leitfollikel',
    text:
      'Jede unreife Eizelle liegt in einem Bläschen aus Hüllzellen. In jedem Zyklus beginnen mehrere Follikel zu wachsen, meist wird aber nur einer reif. ' +
      'Dieser sprungreife Follikel füllt sich mit Flüssigkeit, wird etwa 2 cm groß und wölbt die Oberfläche des Eierstocks vor. Seine Zellen bilden das Hormon Östrogen.',
    facts: [['unreifer Follikel', 'unter 0,1 mm'], ['sprungreifer Follikel', '≈ 2 cm'], ['Eizelle darin', '≈ 0,1 mm'], ['Hormon', 'Östrogen']],
  },
  {
    id: 'gelbkoerper', title: 'Gelbkörper', kicker: 'entsteht nach dem Eisprung', color: '#f2b42c', layer: 'inner', day: 20,
    meshes: ['W_Gelbkoerper'], anchor: 'W_Gelbkoerper',
    text:
      'Nach dem Eisprung bleibt die leere Follikelhülle im Eierstock zurück und wird zum Gelbkörper. Er bildet das Hormon Progesteron, das die Gebärmutterschleimhaut auf eine Einnistung vorbereitet. ' +
      'Kommt es nicht zu einer Schwangerschaft, bildet er sich nach etwa zwei Wochen zurück – dann wird die Schleimhaut abgestoßen.',
    facts: [['entsteht aus', 'der leeren Follikelhülle'], ['Hormon', 'Progesteron (Gelbkörperhormon)'], ['ohne Schwangerschaft', 'bildet sich nach ≈ 12–14 Tagen zurück'], ['Farbe', 'gelb durch fettreiche Zellen']],
  },
  {
    id: 'eileiter', title: 'Eileiter', kicker: 'paarig · Weg der Eizelle', color: '#f08a5d',
    meshes: ['W_Eileiter_', 'W_Trichter_', 'W_Fransen_'], anchor: 'W_Eileiter_L',
    text:
      'Ein 10–15 cm langer, dünner Muskelschlauch zwischen Eierstock und Gebärmutter. Innen tragen seine Zellen Flimmerhärchen. Sie und wellenförmige Muskelbewegungen schieben die Eizelle zur Gebärmutter. ' +
      'Im äußeren, erweiterten Abschnitt trifft die Eizelle auf Spermien – hier findet die Befruchtung statt.',
    facts: [['Länge', '≈ 10–15 cm'], ['engste Stelle', '≈ 1 mm'], ['Transport zur Gebärmutter', '≈ 3–5 Tage'], ['Ort der Befruchtung', 'erweiterter äußerer Teil']],
  },
  {
    id: 'trichter', title: 'Eileitertrichter', kicker: 'mit Fransen', color: '#ff9f73', parent: 'eileiter',
    meshes: ['W_Trichter_', 'W_Fransen_'], anchor: 'W_Trichter_L',
    text:
      'Das Ende des Eileiters ist trichterförmig und trägt fingerförmige Fransen. Um den Eisprung herum legen sie sich über den Eierstock und fangen die Eizelle auf. ' +
      'Eileiter und Eierstock sind nicht fest miteinander verbunden – dazwischen liegt ein kleiner Spalt.',
    facts: [['Fransen', '≈ 1 cm lang'], ['Aufgabe', 'Eizelle auffangen'], ['Besonderheit', 'offen zur Bauchhöhle']],
  },
  {
    id: 'band', title: 'Eierstockband', kicker: 'Halteband', color: '#e3cdb6',
    meshes: ['W_Band_'], anchor: 'W_Band_L',
    text:
      'Ein kurzes Band aus Bindegewebe hält den Eierstock an der Gebärmutter fest. Weitere Bänder, die Gebärmutter und Eierstöcke im Becken verankern, sind im Modell nicht dargestellt.',
    facts: [['Länge', '≈ 3 cm']],
  },
  {
    id: 'gebaermutter', title: 'Gebärmutter', kicker: 'Muskelschicht', color: '#e05a78',
    meshes: ['W_Gebaermutter_'], anchor: 'W_Gebaermutter',
    text:
      'Ein birnenförmiges Hohlorgan mit einer dicken Wand aus Muskeln. Sie liegt nach vorn geneigt über der Harnblase. In einer Schwangerschaft wächst darin das Kind heran; die Gebärmutter wird dabei von etwa 7 cm auf über 30 cm Länge gedehnt. ' +
      'Bei der Geburt ziehen sich ihre Muskeln in Wehen zusammen. Auch während der Menstruation zieht sie sich zusammen – das kann als Unterleibsschmerz spürbar sein.',
    facts: [['Länge', '≈ 7–8 cm'], ['Masse', '≈ 50–70 g'], ['Wand', '≈ 1–2 cm Muskulatur'], ['Lage', 'nach vorn über die Harnblase geneigt']],
  },
  {
    id: 'schleimhaut', title: 'Gebärmutterschleimhaut', kicker: 'baut sich jeden Zyklus auf', color: '#d1385a', layer: 'inner', day: 22,
    meshes: ['W_Schleimhaut'], anchor: 'W_Schleimhaut',
    text:
      'Die innere Auskleidung der Gebärmutter wird in jedem Zyklus dicker und stärker durchblutet – ein Nährboden für eine befruchtete Eizelle. ' +
      'Nistet sich keine ein, wird ihre obere Schicht abgestoßen und mit etwas Blut ausgeschieden: Das ist die Menstruation (Regelblutung, Periode).',
    facts: [['nach der Menstruation', '≈ 1–2 mm dick'], ['vor der Menstruation', 'bis ≈ 1 cm dick'], ['Blutverlust je Periode', '≈ 30–80 ml'], ['Dauer der Blutung', 'meist 3–7 Tage']],
  },
  {
    id: 'hals', title: 'Gebärmutterhals', kicker: 'mit Muttermund', color: '#f28ca3',
    meshes: ['W_Gebaermutterhals'], anchor: 'W_Gebaermutterhals',
    text:
      'Der untere, schmale Teil der Gebärmutter ragt in die Scheide hinein. Seine Öffnung zur Scheide heißt Muttermund. Der enge Kanal ist meist durch zähen Schleim verschlossen und schützt so vor Krankheitserregern. ' +
      'Nur um den Eisprung herum wird der Schleim dünnflüssig – dann können Spermien hindurchschwimmen. Bei der Geburt weitet sich der Muttermund auf etwa 10 cm.',
    facts: [['Länge', '≈ 3 cm'], ['Kanal', 'wenige Millimeter weit'], ['bei der Geburt', 'weitet sich auf ≈ 10 cm']],
  },
  {
    id: 'scheide', title: 'Scheide', kicker: 'Verbindung nach außen', color: '#f6b3c6',
    meshes: ['W_Scheide_'], anchor: 'W_Scheide',
    text:
      'Ein 8–10 cm langer, sehr dehnbarer Muskelschlauch vom Gebärmutterhals bis zum Scheidenvorhof. In Ruhe liegen Vorder- und Hinterwand aneinander. ' +
      'Durch die Scheide fließt das Menstruationsblut ab, beim Geschlechtsverkehr nimmt sie den Penis auf, und bei der Geburt wird sie zum Geburtskanal. Milchsäurebakterien halten sie leicht sauer – das schützt vor Krankheitserregern.',
    facts: [['Länge', '≈ 8–10 cm'], ['Wand', 'Muskeln und Schleimhaut, sehr dehnbar'], ['Milieu', 'sauer (pH ≈ 4)']],
  },
  // ------------------------------------------------------------- äußere Geschlechtsorgane
  {
    id: 'vorhof', title: 'Scheidenvorhof', kicker: 'zwei getrennte Öffnungen', color: '#f7c9d3',
    meshes: ['W_Vorhof'], anchor: 'W_Vorhof',
    text:
      'Der Bereich zwischen den inneren Vulvalippen. Hier münden vorn die Harnröhre und dahinter die Scheide – zwei getrennte Öffnungen. Drüsen am Rand halten den Bereich feucht.',
    facts: [['vorn', 'Harnröhrenöffnung'], ['dahinter', 'Scheidenöffnung'], ['weiter hinten, getrennt', 'After']],
  },
  {
    id: 'scheidenkranz', title: 'Scheidenkranz', kicker: '„Jungfernhäutchen“ – ein Mythos', color: '#fff0f5',
    meshes: ['W_Scheidenkranz'], anchor: 'W_Scheidenkranz',
    text:
      'Am Scheideneingang liegt ein dünner, elastischer Saum aus Schleimhaut. Er ist keine Haut, die die Scheide verschließt – sonst könnte kein Menstruationsblut abfließen. Form und Dehnbarkeit sind sehr verschieden. ' +
      'Beim ersten Geschlechtsverkehr reißt er oft nicht und blutet häufig nicht. Man kann an ihm nicht erkennen, ob jemand schon Sex hatte. Der alte Name „Jungfernhäutchen“ ist deshalb irreführend.',
    facts: [['Form', 'kranz-, halbmond- oder fransenförmig'], ['Gewebe', 'dehnbare Schleimhaut'], ['Hinweis auf Sex?', 'nein, keine Aussage möglich'], ['sehr selten', 'ganz verschlossen → ärztliche Behandlung']],
  },
  {
    id: 'kleine', title: 'Innere Vulvalippen', kicker: 'alt: kleine Schamlippen', color: '#e889ad',
    meshes: ['W_KleineLippe_'], anchor: 'W_KleineLippe_L',
    text:
      'Zwei dünne, unbehaarte Hautfalten umschließen den Scheidenvorhof. Vorn gehen sie in die Vorhaut des Kitzlers über. Sie sind gut durchblutet und berührungsempfindlich. ' +
      'Größe, Form und Farbe sind bei jedem Menschen anders: Oft sind sie unterschiedlich groß oder ragen über die äußeren Vulvalippen hinaus. Das ist normal.',
    facts: [['Haut', 'unbehaart, empfindlich'], ['Form', 'sehr verschieden']],
  },
  {
    id: 'grosse', title: 'Äußere Vulvalippen', kicker: 'alt: große Schamlippen', color: '#d6a58e',
    meshes: ['W_GrosseLippe_'], anchor: 'W_GrosseLippe_L',
    text:
      'Zwei Hautwülste mit Fettgewebe umschließen die Vulva von außen und schützen die empfindlicheren inneren Teile. Ab der Pubertät wachsen auf ihrer Außenseite Schamhaare.',
    facts: [['enthalten', 'Fettgewebe, Schweiß- und Talgdrüsen'], ['entsprechen beim Mann', 'dem Hodensack']],
  },
  {
    id: 'kitzler', title: 'Kitzler', kicker: 'größer, als man sieht', color: '#b05fd1',
    meshes: ['W_Kitzler', 'W_Schwellkoerper_'], anchor: 'W_Kitzlerschaft',
    text:
      'Von außen ist nur die kleine Kitzlereichel zu sehen. Der größte Teil liegt unter der Haut: ein Schaft, zwei lange Schenkel und zwei Schwellkörper neben Scheide und Harnröhre. ' +
      'Bei sexueller Erregung füllen sich die Schwellkörper mit Blut. Der Kitzler hat sehr viele Nervenenden und ist besonders empfindlich. Seine vollständige Form wurde erst 1998 genau beschrieben – ältere Abbildungen zeigen oft nur die Eichel.',
    facts: [['sichtbar', 'nur die Eichel, ≈ 0,5–1 cm'], ['Gesamtgröße', '≈ 9–11 cm'], ['Gewebe', 'Schwellkörper'], ['entspricht beim Mann', 'den Schwellkörpern des Penis']],
  },
  {
    id: 'eichel', title: 'Kitzlereichel', kicker: 'sichtbarer Teil', color: '#d46ad8', parent: 'kitzler',
    meshes: ['W_Kitzlereichel'], anchor: 'W_Kitzlereichel',
    text: 'Der sichtbare Teil vorn, wo die inneren Vulvalippen zusammenlaufen. Sie ist besonders dicht mit Nervenenden besetzt und daher sehr berührungsempfindlich.',
    facts: [['Größe', '≈ 0,5–1 cm']],
  },
  {
    id: 'vorhaut', title: 'Kitzlervorhaut', kicker: 'schützende Hautfalte', color: '#eaa6cf', parent: 'kitzler',
    meshes: ['W_Kitzlervorhaut'], anchor: 'W_Kitzlervorhaut',
    text: 'Eine Hautfalte, die die Kitzlereichel ganz oder teilweise bedeckt und schützt. Nach hinten geht sie in die inneren Vulvalippen über.',
    facts: [],
  },
  {
    id: 'schaft', title: 'Kitzlerschaft', kicker: 'unter der Haut', color: '#b05fd1', parent: 'kitzler',
    meshes: ['W_Kitzlerschaft'], anchor: 'W_Kitzlerschaft',
    text: 'Der Schaft verläuft unter der Haut von der Eichel nach oben bis vor das Schambein. Dort knickt er ab und teilt sich in die beiden Schenkel.',
    facts: [['Länge', '≈ 2–4 cm']],
  },
  {
    id: 'schenkel', title: 'Kitzlerschenkel', kicker: 'paarig · unter der Haut', color: '#8e63da', parent: 'kitzler',
    meshes: ['W_Kitzlerschenkel_'], anchor: 'W_Kitzlerschenkel_L',
    text: 'Zwei Schenkel aus Schwellgewebe ziehen vom Schaft nach hinten und außen. Sie liegen innen an den Schambeinästen des Beckens.',
    facts: [['Länge', 'bis ≈ 9 cm']],
  },
  {
    id: 'schwellkoerper', title: 'Vorhofschwellkörper', kicker: 'paarig · unter der Haut', color: '#7273e0', parent: 'kitzler',
    meshes: ['W_Schwellkoerper_'], anchor: 'W_Schwellkoerper_L',
    text: 'Zwei längliche Schwellkörper liegen beiderseits von Harnröhren- und Scheidenöffnung unter den inneren Vulvalippen. Bei Erregung füllen sie sich mit Blut und schwellen an.',
    facts: [['Länge', '≈ 3–7 cm']],
  },
  // ------------------------------------------------------------- Nachbarorgane
  {
    id: 'blase', title: 'Harnblase', kicker: 'Nachbarorgan', color: '#f2cf5b',
    meshes: ['U_Blase'], anchor: 'U_Blase',
    text: 'Sie sammelt den Urin aus den Nieren und liegt vor der Gebärmutter direkt hinter dem Schambein. Ist sie voll, drückt sie die Gebärmutter etwas nach hinten.',
    facts: [['Fassungsvermögen', '≈ 300–500 ml'], ['Harndrang ab', '≈ 250 ml']],
  },
  {
    id: 'harnroehre', title: 'Harnröhre', kicker: 'eigene Öffnung', color: '#e5b443',
    meshes: ['U_Harnroehre'], anchor: 'U_Harnroehre',
    text:
      'Die kurze Harnröhre führt den Urin aus der Blase nach außen. Ihre Öffnung liegt im Scheidenvorhof zwischen Kitzler und Scheidenöffnung. ' +
      'Weil sie so kurz ist, gelangen Bakterien leicht in die Blase – Frauen bekommen daher häufiger eine Blasenentzündung als Männer.',
    facts: [['Länge', '≈ 3–4 cm'], ['beim Mann', '≈ 20 cm']],
  },
  {
    id: 'enddarm', title: 'Enddarm mit After', kicker: 'Nachbarorgan', color: '#a9744f',
    meshes: ['U_Enddarm'], anchor: 'U_Enddarm',
    text: 'Der letzte Abschnitt des Darms liegt hinter Scheide und Gebärmutter und endet am After – einer dritten, eigenen Öffnung, getrennt von Harnröhre und Scheide.',
    facts: [['Länge', '≈ 15 cm']],
  },
  {
    id: 'becken', title: 'Becken', kicker: 'knöcherner Schutz', color: '#e8dfc8',
    meshes: ['U_Kreuzbein', 'U_Steissbein', 'U_Darmbein_', 'U_Schambein_', 'U_Sitzbein_'], anchor: 'U_Darmbein_L',
    text:
      'Das Becken aus den beiden Hüftbeinen (Darm-, Sitz- und Schambein), dem Kreuzbein und dem Steißbein umschließt die inneren Geschlechtsorgane. ' +
      'Das weibliche Becken ist breiter und flacher als das männliche: Bei der Geburt muss der Kopf des Kindes hindurchpassen.',
    facts: [['Beckeneingang quer', '≈ 13 cm'], ['vorn', 'Schambeinfuge'], ['im Modell', 'stark vereinfacht']],
  },
];

// Zyklus (28 Tage im Modell)
export const PHASES = [
  { from: 1, to: 6, name: 'Menstruation', color: '#d6455d' },
  { from: 6, to: 13.5, name: 'Follikel reift', color: '#5aa7d8' },
  { from: 13.5, to: 15, name: 'Eisprung', color: '#ffd166' },
  { from: 15, to: 29, name: 'Gelbkörperphase', color: '#f39a2e' },
];
export const FERTILE = [9, 15.5]; // fruchtbare Tage (Spermien überleben bis zu 5 Tage, Eizelle ≈ 1 Tag)

export const TAGS = {
  beobachte: 'Beobachte', frage: 'Frage', modell: 'Modell', info: 'Gut zu wissen', mythos: 'Mythos',
};

// ------------------------------------------------------------------ Rundgang
// view: az (0 = von hinten, 180 = von vorn, -90 = von links), el, d (Abstand cm), t (Zielpunkt)
// koerper: Körperumriss;  cut: 'G' ganz · 'F' Frontalschnitt · 'S' Seitenschnitt;  umg: Blase/Harnröhre/Darm;  becken
// cycle: [Tag von, Tag bis] wird während der Station abgespielt;  scene: 'zyklus' | 'befruchtung' | 'einnistung'
// hide: Strukturen ausblenden;  dur: Dauer in s
export const TOUR = [
  {
    id: 'lage', title: 'Wo liegen die Organe?', kicker: 'Überblick',
    text: 'Die inneren Geschlechtsorgane liegen geschützt im knöchernen Becken – zwischen der Harnblase vorn und dem Enddarm hinten. Die Gebärmutter ist nach vorn über die Blase geneigt. Von außen sichtbar sind nur die äußeren Geschlechtsorgane, zusammen Vulva genannt.',
    aufgabe: 'Drehe das Modell mit dem Finger oder der Maus und schaue es von allen Seiten an.',
    aufgabeNotes: [
      ['beobachte', 'Wo liegt die Gebärmutter im Vergleich zur Harnblase und zum Enddarm?'],
      ['frage', 'Welche der farbigen Organe gehören nicht zu den Geschlechtsorganen? Nutze die Liste „Strukturen“.'],
    ],
    view: { az: -140, el: 14, d: 54, t: [0, -3.2, -1] }, koerper: true, cut: 'G', umg: true, becken: true, cycle: [10, 10], highlight: [],
    show: ['eierstock', 'eileiter', 'gebaermutter', 'scheide', 'blase', 'enddarm', 'grosse', 'becken'],
  },
  {
    id: 'oeffnungen', title: 'Drei getrennte Öffnungen', kicker: 'Seitenschnitt',
    text: 'Im Schnitt durch die Körpermitte sieht man drei getrennte Wege nach außen: vorn die Harnröhre aus der Harnblase, in der Mitte die Scheide, hinten den Enddarm mit dem After.',
    aufgabe: 'Das Modell ist jetzt in der Mitte durchgeschnitten, du blickst von rechts auf die Schnittfläche. Drei Röhren sind markiert.',
    aufgabeNotes: [
      ['beobachte', 'Verfolge jede markierte Röhre von innen nach außen.'],
      ['frage', 'Benenne die drei Öffnungen von vorn nach hinten. Woher kommt jeweils, was dort austritt?'],
    ],
    view: { az: 90, el: 4, d: 40, t: [0, -5, -0.6] }, koerper: true, cut: 'S', umg: true, becken: true, cycle: [10, 10],
    highlight: ['harnroehre', 'scheide', 'enddarm'],
  },
  {
    id: 'reifung', title: 'Eine Eizelle reift heran', kicker: 'Eierstock · Tag 3 bis 13',
    text: 'Im Eierstock liegen viele unreife Eizellen, jede in einem Eibläschen (Follikel). In jedem Zyklus wächst – gesteuert durch Hormone – meist ein Follikel heran, bis er etwa 2 cm groß ist und sich an der Oberfläche des Eierstocks vorwölbt. Gleichzeitig wird die Schleimhaut der Gebärmutter dicker.',
    notes: [['modell', 'Der Eierstock ist aufgeschnitten. Die Eizellen sind so klein (0,1 mm), dass man sie hier nicht sieht.']],
    aufgabe: 'Der Eierstock ist aufgeschnitten. Der Zyklus-Regler läuft von Tag 3 bis Tag 13.',
    aufgabeNotes: [
      ['beobachte', 'Was verändert sich im Eierstock? Was verändert sich gleichzeitig in der Gebärmutter?'],
      ['frage', 'Wie viele Eibläschen werden in diesem Zyklus groß?'],
    ],
    view: { az: 180, el: 6, d: 15, t: [-3.6, -0.9, -0.6] }, cut: 'F', umg: false, becken: false, cycle: [3, 13], dur: 14,
    highlight: ['eierstock', 'follikel'],
  },
  {
    id: 'eisprung', title: 'Der Eisprung', kicker: 'um Tag 14',
    text: 'Etwa in der Mitte des Zyklus platzt der reife Follikel. Die Eizelle wird mit der Follikelflüssigkeit aus dem Eierstock gespült – das ist der Eisprung. Die Fransen des Eileitertrichters liegen schon bereit und fangen sie auf. Die leere Hülle wird zum Gelbkörper.',
    notes: [['modell', 'Die Eizelle (leuchtender Punkt) ist stark vergrößert. In Wirklichkeit ist sie so groß wie der Punkt am Ende dieses Satzes.']],
    aufgabe: 'Beobachte den Eierstock und den Trichter des Eileiters. Der leuchtende Punkt ist stark vergrößert.',
    aufgabeNotes: [
      ['beobachte', 'Was geschieht mit dem großen Eibläschen? Wohin bewegt sich der leuchtende Punkt?'],
      ['frage', 'Was bleibt im Eierstock zurück? Wähle die gelbe Struktur in der Liste aus.'],
    ],
    view: { az: 172, el: 8, d: 12, t: [-5.1, -0.3, -0.4] }, cut: 'G', umg: false, becken: false, cycle: [13.4, 14.7], dur: 13,
    highlight: ['follikel', 'trichter'],
  },
  {
    id: 'eileiter', title: 'Unterwegs im Eileiter', kicker: 'Tag 14 bis 16',
    text: 'Die Eizelle kann sich nicht selbst bewegen. Flimmerhärchen und Muskelbewegungen des Eileiters schieben sie Richtung Gebärmutter. Befruchtet werden kann sie nur etwa 12–24 Stunden lang, und zwar im äußeren, erweiterten Teil des Eileiters. Geschieht das nicht, stirbt sie ab und löst sich auf.',
    aufgabe: 'Der Eileiter ist aufgeschnitten. Verfolge den leuchtenden Punkt.',
    aufgabeNotes: [
      ['beobachte', 'Wie bewegt sich die Eizelle im Eileiter? Was passiert nach einiger Zeit mit ihr?'],
      ['frage', 'Die Eizelle hat keinen Schwanz wie ein Spermium. Wie kann sie trotzdem weitertransportiert werden? Lies bei „Eileiter“ nach.'],
    ],
    view: { az: 172, el: 10, d: 22, t: [-3.6, 0.6, -2.4] }, cut: 'F', umg: false, becken: false, cycle: [14.3, 16.8], dur: 14,
    highlight: ['eileiter'],
  },
  {
    id: 'befruchtung', title: 'Die Befruchtung', kicker: 'Spermien treffen die Eizelle',
    text: 'Nach dem Geschlechtsverkehr schwimmen Spermien durch Scheide, Gebärmutterhals und Gebärmutter bis in die Eileiter. Von vielen Millionen kommen nur einige Hundert so weit. Dringt ein Spermium in die Eizelle ein, verschmelzen die Zellkerne: Die Eizelle ist befruchtet. Spermien können im Körper der Frau bis zu fünf Tage überleben.',
    notes: [['modell', 'Spermien und Eizelle sind stark vergrößert, die Zahl der Spermien ist verringert.']],
    aufgabe: 'Die hellblauen Punkte stehen für Spermien, der gelbe Punkt für die Eizelle. Beide sind stark vergrößert.',
    aufgabeNotes: [
      ['beobachte', 'Beschreibe den Weg der Spermien. Durch welche Organe schwimmen sie?'],
      ['frage', 'Wo treffen Spermien und Eizelle aufeinander?'],
    ],
    view: { az: 180, el: 6, d: 34, t: [-1.6, -2.4, -1.8] }, cut: 'F', umg: false, becken: false, cycle: [14.8, 15.1], scene: 'befruchtung', dur: 16,
    highlight: [], show: ['scheide', 'hals', 'gebaermutter', 'eileiter'],
  },
  {
    id: 'einnistung', title: 'Die Einnistung', kicker: 'Beginn einer Schwangerschaft',
    text: 'Auf dem Weg zur Gebärmutter teilt sich die befruchtete Eizelle immer wieder. Nach etwa 5–6 Tagen erreicht der Keim als winziges Bläschen die Gebärmutter und nistet sich in die dicke, gut durchblutete Schleimhaut ein. Damit beginnt eine Schwangerschaft: Der Gelbkörper bleibt erhalten und die Menstruation bleibt aus.',
    aufgabe: 'Verfolge die befruchtete Eizelle. Achte auch auf die Schleimhaut der Gebärmutter (dunkelrot).',
    aufgabeNotes: [
      ['beobachte', 'Was verändert sich an der befruchteten Eizelle auf ihrem Weg? Wo kommt sie zur Ruhe?'],
      ['frage', 'Warum ist eine dicke Schleimhaut für die Einnistung wichtig?'],
    ],
    view: { az: 176, el: 8, d: 22, t: [-1.4, -0.4, -2.6] }, cut: 'F', umg: false, becken: false, cycle: [15.1, 21.5], scene: 'einnistung', dur: 16,
    highlight: ['schleimhaut'],
  },
  {
    id: 'menstruation', title: 'Ohne Befruchtung: die Menstruation', kicker: 'Tag 24 bis Tag 5',
    text: 'Bleibt die Eizelle unbefruchtet, bildet sich der Gelbkörper zurück. Ohne sein Hormon Progesteron löst sich die dicke Schleimhaut ab und wird mit etwas Blut durch Gebärmutterhals und Scheide ausgeschieden. Diese Regelblutung dauert meist 3–7 Tage. Ihr erster Tag ist Tag 1 des nächsten Zyklus.',
    notes: [['info', 'Binden, Tampons, Menstruationstassen oder Periodenunterwäsche fangen das Blut auf. Ein Tampon passt durch die Öffnung im Scheidenkranz.']],
    aufgabe: 'Der Zyklus-Regler läuft von Tag 24 über Tag 28 bis Tag 5 des nächsten Zyklus.',
    aufgabeNotes: [
      ['beobachte', 'Was geschieht mit dem Gelbkörper und mit der Schleimhaut der Gebärmutter?'],
      ['frage', 'Welchen Weg nimmt das Menstruationsblut nach außen?'],
    ],
    view: { az: 180, el: 4, d: 34, t: [-0.8, -3.2, -1.6] }, cut: 'F', umg: false, becken: false, cycle: [24, 33], dur: 16,
    highlight: ['schleimhaut', 'gelbkoerper'],
  },
  {
    id: 'hals', title: 'Gebärmutterhals und Muttermund', kicker: 'Seitenschnitt',
    text: 'Der Gebärmutterhals ragt in die Scheide hinein. Sein enger Kanal ist meist durch zähen Schleim verschlossen und schützt die Gebärmutter vor Krankheitserregern. Nur um den Eisprung herum wird der Schleim dünnflüssig – dann können Spermien hindurchschwimmen. Bei der Geburt weitet sich der Muttermund auf etwa 10 cm.',
    aufgabe: 'Das Modell ist in der Mitte durchgeschnitten. Markiert ist der untere Teil der Gebärmutter.',
    aufgabeNotes: [
      ['beobachte', 'Wie liegt der Gebärmutterhals zur Scheide? Wie weit ist sein Kanal?'],
      ['frage', 'Welche Aufgaben hat der Gebärmutterhals? Lies in der Liste nach.'],
    ],
    view: { az: 98, el: 8, d: 20, t: [0, -3.0, 0.8] }, koerper: true, cut: 'S', umg: true, becken: false, cycle: [12, 12],
    highlight: ['hals'],
  },
  {
    id: 'scheide', title: 'Die Scheide', kicker: 'Seitenschnitt',
    text: 'Die Scheide ist ein dehnbarer Muskelschlauch, der vom Gebärmutterhals schräg nach vorn unten bis zum Scheidenvorhof zieht. Sie ist Abflussweg für das Menstruationsblut, nimmt beim Geschlechtsverkehr den Penis auf und wird bei der Geburt zum Geburtskanal.',
    aufgabe: 'Markiert sind die Scheide und der Saum an ihrem Eingang.',
    aufgabeNotes: [
      ['beobachte', 'In welche Richtung verläuft die Scheide? Wie liegen Vorder- und Hinterwand zueinander?'],
      ['frage', 'Nenne drei Aufgaben der Scheide.'],
    ],
    view: { az: 96, el: 6, d: 26, t: [0, -5.6, -0.6] }, koerper: true, cut: 'S', umg: true, becken: false, cycle: [12, 12],
    highlight: ['scheide', 'scheidenkranz'],
  },
  {
    id: 'vulva', title: 'Die Vulva', kicker: 'Äußere Geschlechtsorgane',
    text: 'Alles, was man außen sieht, heißt Vulva: äußere und innere Vulvalippen, die Kitzlereichel mit ihrer Vorhaut und der Scheidenvorhof mit Harnröhren- und Scheidenöffnung. Jede Vulva sieht anders aus – Form, Größe und Farbe der Vulvalippen sind sehr verschieden.',
    notes: [['modell', 'Die Ansicht ist von unten. Haut und Schamhaare sind weggelassen, die Formen sind vereinfacht.']],
    aufgabe: 'Du blickst von unten auf die äußeren Geschlechtsorgane. Markiert sind vier Strukturen.',
    aufgabeNotes: [
      ['beobachte', 'Wie viele Öffnungen erkennst du? Welche gehören zu den Geschlechtsorganen?'],
      ['frage', 'Benenne die markierten Strukturen mithilfe der Liste.'],
    ],
    view: { az: 180, el: -64, d: 22, t: [0, -10.2, -2.4] }, koerper: true, cut: 'G', umg: true, becken: false, cycle: [12, 12],
    highlight: ['grosse', 'kleine', 'eichel', 'vorhof'],
  },
  {
    id: 'kitzler', title: 'Der Kitzler – größer als gedacht', kicker: 'Äußere Geschlechtsorgane',
    text: 'Sichtbar ist nur die Kitzlereichel. Der größte Teil des Kitzlers liegt unter der Haut: ein Schaft, zwei lange Schenkel entlang der Schambeinäste und zwei Schwellkörper neben Scheide und Harnröhre. Seine vollständige Form wurde erst 1998 genau beschrieben – viele ältere Abbildungen zeigen nur die Eichel.',
    notes: [['modell', 'Die Vulvalippen sind hier ausgeblendet, damit man die verborgenen Teile sieht.']],
    aufgabe: 'Die Vulvalippen sind ausgeblendet. Markiert sind alle Teile des Kitzlers.',
    aufgabeNotes: [
      ['beobachte', 'Welcher Teil ist von außen sichtbar? Welche Teile liegen verborgen?'],
      ['frage', 'Vergleiche die sichtbare Größe mit der Gesamtgröße.'],
    ],
    view: { az: 180, el: -24, d: 20, t: [0, -8.3, -3.4] }, cut: 'G', umg: false, becken: false, cycle: [12, 12],
    highlight: ['kitzler'], hide: ['grosse', 'kleine'],
  },
  {
    id: 'kranz', title: 'Der Scheidenkranz – ein Mythos', kicker: '„Jungfernhäutchen“',
    text: 'Am Scheideneingang sitzt ein dünner, dehnbarer Saum. Er wurde früher „Jungfernhäutchen“ genannt – der Name ist irreführend: Er verschließt die Scheide nicht, reißt beim ersten Sex oft nicht und blutet häufig nicht. Ob jemand schon Sex hatte, kann man an ihm nicht erkennen – auch nicht bei einer ärztlichen Untersuchung.',
    notes: [['mythos', '„Beim ersten Mal muss es bluten.“ – Falsch. Ob es blutet, sagt nichts über frühere Erfahrungen aus. Schmerzen oder Blutungen lassen sich oft durch Zeit, Entspannung und Gleitmittel vermeiden.']],
    aufgabe: 'Markiert ist der Saum am Eingang der Scheide. Schaue ihn aus verschiedenen Richtungen an.',
    aufgabeNotes: [
      ['beobachte', 'Ist die Scheidenöffnung verschlossen?'],
      ['frage', 'Warum ist der alte Name „Jungfernhäutchen“ irreführend? Lies in der Liste unter „Scheidenkranz“ nach.'],
    ],
    view: { az: 180, el: -58, d: 12, t: [0, -10.2, -1.2] }, cut: 'G', umg: false, becken: false, cycle: [12, 12],
    highlight: ['scheidenkranz'],
  },
  {
    id: 'zyklus', title: 'Der Zyklus im Überblick', kicker: 'Tag 1 bis 28',
    text: 'Ein Zyklus dauert meist 21–35 Tage, im Modell 28. Zuerst die Menstruation, dann reift ein Follikel und die Schleimhaut wächst, um Tag 14 folgt der Eisprung, danach bereitet der Gelbkörper die Schleimhaut auf eine Einnistung vor. In den ersten Jahren nach der ersten Periode ist der Zyklus oft noch unregelmäßig.',
    notes: [['info', 'Mit dem Regler „Zyklus“ rechts unten kannst du jeden Tag selbst einstellen.']],
    aufgabe: 'Der Zyklus-Regler läuft einmal von Tag 1 bis Tag 28. Du kannst ihn auch selbst bewegen.',
    aufgabeNotes: [
      ['beobachte', 'Notiere, an welchen Tagen sich Follikel, Gelbkörper und Schleimhaut deutlich verändern.'],
      ['frage', 'An welchem Tag ungefähr findet der Eisprung statt? Woran erkennst du ihn?'],
    ],
    view: { az: 180, el: 6, d: 32, t: [-1.2, -1.6, -1.8] }, cut: 'F', umg: false, becken: false, cycle: [1, 28.95], dur: 30,
    highlight: [], show: ['follikel', 'gelbkoerper', 'schleimhaut'],
  },
  {
    id: 'kritik', title: 'Modellkritik', kicker: 'Was dieses Modell (nicht) zeigt',
    text: 'Prüfe das Modell kritisch: Was zeigt es richtig – und was ist vereinfacht?',
    notes: [
      ['modell', 'Größen und Lage sind angenähert. Jeder Körper ist anders.'],
      ['modell', 'Eizelle, Keim und Spermien sind stark vergrößert, die Zahl der Spermien ist verringert.'],
      ['modell', 'Die Farben sind Lehrfarben. Mit „Natur“ siehst du Gewebefarben.'],
      ['modell', 'Es fehlen Haut, Blutgefäße, Nerven, die meisten Haltebänder und die Muskeln des Beckenbodens. Das Becken ist stark vereinfacht.'],
      ['modell', 'Hormone, die den Zyklus steuern, kann das Modell nicht zeigen.'],
    ],
    aufgabe: 'Prüfe das Modell kritisch: Was zeigt es richtig – und was ist vereinfacht?',
    aufgabeNotes: [
      ['frage', 'Wie groß ist eine echte Eizelle? Warum ist sie im Modell so viel größer?'],
      ['frage', 'Welche Teile des Körpers fehlen im Modell?'],
      ['frage', 'Sehen die Geschlechtsorgane bei allen Menschen genau so aus?'],
      ['frage', 'Was kann ein 3D-Modell besser zeigen als ein Bild im Buch – und was nicht?'],
    ],
    view: { az: -140, el: 14, d: 54, t: [0, -3.2, -1] }, koerper: true, cut: 'G', umg: true, becken: true, cycle: [10, 10],
    highlight: [], hideHotspots: true,
  },
];
