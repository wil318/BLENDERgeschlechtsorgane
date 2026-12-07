// Vergleich: weibliches und männliches Modell nebeneinander. Entsprechende Organe (aus derselben Anlage entstanden)
// werden gemeinsam markiert. w / m: id der Struktur im weiblichen / männlichen Modell (content.js / content_m.js).

export const PAIRS = [
  {
    id: 'v_keimdruesen', w: 'eierstock', m: 'hoden', title: 'Eierstock ↔ Hoden', kicker: 'Keimdrüsen', color: '#f3c46e',
    text: 'Beide entstehen aus derselben Anlage, der Keimdrüse. Eierstöcke bilden Eizellen und die Hormone Östrogen und Progesteron, Hoden bilden Spermien und Testosteron. Die Hoden wandern vor der Geburt aus dem Bauchraum in den Hodensack, die Eierstöcke bleiben im Becken.',
    facts: [['Keimzellen', 'Eizellen ↔ Spermien'], ['Hormone', 'Östrogen, Progesteron ↔ Testosteron'], ['Lage', 'im Becken ↔ im Hodensack']],
  },
  {
    id: 'v_eichel', w: 'eichel', m: 'eichel', title: 'Kitzlereichel ↔ Eichel', kicker: 'aus dem Genitalhöcker', color: '#d46ad8',
    text: 'Kitzler und Penis entwickeln sich aus demselben Höcker. Die Eichel ist bei beiden besonders dicht mit Nervenenden besetzt. Beim Penis mündet an ihrer Spitze die Harn-Spermien-Röhre, beim Kitzler liegt die Harnröhrenöffnung getrennt im Scheidenvorhof.',
    facts: [['Nervenenden', 'sehr viele ↔ sehr viele'], ['Harnröhre', 'getrennt ↔ mündet in der Eichel']],
  },
  {
    id: 'v_schwell', w: 'schenkel', w2: ['schaft'], m: 'schwellkoerper', title: 'Kitzlerschaft und -schenkel ↔ Penisschwellkörper', kicker: 'Schwellkörper', color: '#8e63da',
    text: 'Bei beiden setzen zwei Schenkel aus Schwellgewebe am Schambogen an und vereinigen sich zu einem Schaft. Bei Erregung füllen sie sich mit Blut. Beim Kitzler liegen sie fast ganz unter der Haut, beim Penis bilden sie den größten Teil des Schafts.',
    facts: [['Ansatz', 'Schambogen ↔ Schambogen'], ['bei Erregung', 'schwellen an ↔ Penis wird steif']],
  },
  {
    id: 'v_vorhof', w: 'schwellkoerper', m: 'harnroehrenschwellkoerper', title: 'Vorhofschwellkörper ↔ Harnröhrenschwellkörper', kicker: 'Schwellkörper', color: '#7273e0',
    text: 'Die Vorhofschwellkörper liegen beiderseits von Scheiden- und Harnröhrenöffnung. Beim Mann sind die entsprechenden Anlagen zu einem Schwellkörper verschmolzen, der die Harn-Spermien-Röhre umgibt.',
    facts: [['Anzahl', '2 ↔ 1 (verschmolzen)'], ['umgibt', 'Scheidenvorhof ↔ Harn-Spermien-Röhre']],
  },
  {
    id: 'v_vorhaut', w: 'vorhaut', m: 'vorhaut', title: 'Kitzlervorhaut ↔ Vorhaut', kicker: 'schützende Hautfalte', color: '#eaa6cf',
    text: 'Bei beiden bedeckt eine Hautfalte die Eichel und schützt sie.',
    facts: [['bedeckt', 'Kitzlereichel ↔ Eichel']],
  },
  {
    id: 'v_lippen', w: 'grosse', m: 'hodensack', title: 'Äußere Vulvalippen ↔ Hodensack', kicker: 'aus den Genitalwülsten', color: '#d6a58e',
    text: 'Aus denselben Hautwülsten entstehen die äußeren Vulvalippen – oder sie verwachsen in der Mitte zum Hodensack. Die Naht ist am Hodensack noch als Linie zu sehen.',
    facts: [['Form', 'zwei Wülste ↔ verwachsen'], ['enthält', 'Fettgewebe ↔ die Hoden']],
  },
  {
    id: 'v_innen', w: 'kleine', m: 'harnroehrenschwellkoerper', title: 'Innere Vulvalippen ↔ Unterseite des Penis', kicker: 'aus den Genitalfalten', color: '#e889ad',
    text: 'Die Falten, aus denen bei der Frau die inneren Vulvalippen werden, schließen sich beim Mann zur Unterseite des Penis – und umhüllen dabei die Harn-Spermien-Röhre.',
    facts: [['bei der Frau', 'zwei Falten um den Vorhof'], ['beim Mann', 'verschlossen, Harnröhre im Penis']],
  },
  {
    id: 'v_harnroehre', w: 'harnroehre', m: 'harnsamenroehre', title: 'Harnröhre ↔ Harn-Spermien-Röhre', kicker: 'Vergleich (keine Entsprechung im engeren Sinn)', color: '#e5b443',
    text: 'Bei der Frau ist die Harnröhre kurz und nur für den Urin da. Beim Mann ist sie lang und führt Urin und Sperma.',
    facts: [['Länge', '≈ 3–4 cm ↔ ≈ 20 cm'], ['führt', 'Urin ↔ Urin und Sperma']],
  },
];

export const TOUR = [
  {
    id: 'v_anlage', title: 'Aus gleicher Anlage', kicker: 'Vergleich',
    text: 'Bis etwa zur 8. Schwangerschaftswoche sehen die Anlagen der Geschlechtsorgane bei allen Embryonen gleich aus. Danach entwickeln sie sich – vor allem durch Hormone gesteuert – zu weiblichen oder männlichen Organen. Deshalb hat fast jedes Organ eine Entsprechung im anderen Geschlecht.',
    notes: [['info', 'Klicke in der Liste ein Paar an: Beide Organe leuchten gleichzeitig auf.'],
      ['info', 'Bei manchen Menschen entwickeln sich die Geschlechtsmerkmale nicht eindeutig weiblich oder männlich. Auch das ist eine natürliche Variante.']],
    aufgabe: 'Links siehst du das weibliche, rechts das männliche Modell.',
    aufgabeNotes: [['frage', 'Welche Organe sehen ähnlich aus? Vermute, welche einander entsprechen.']],
    view: { az: 180, el: 6, d: 70, t: [0, -8, -2] }, cut: 'G', umg: false, becken: false, highlight: [],
  },
  {
    id: 'v_keimdruesen', title: 'Eierstock und Hoden', kicker: 'Keimdrüsen',
    text: 'Eierstöcke und Hoden entstehen aus derselben Anlage. Beide bilden Keimzellen und Geschlechtshormone.',
    aufgabe: 'Markiert ist ein Paar einander entsprechender Organe.',
    aufgabeNotes: [['frage', 'Vergleiche Lage und Aufgabe der beiden markierten Organe.']],
    view: { az: 180, el: 6, d: 62, t: [0, -7, -2] }, cut: 'G', umg: false, becken: false, highlight: ['v_keimdruesen'],
  },
  {
    id: 'v_kitzler', title: 'Kitzler und Penis', kicker: 'Eichel und Schwellkörper',
    text: 'Kitzler und Penis entstehen aus derselben Anlage: Eichel, Schaft und Schenkel aus Schwellgewebe gibt es bei beiden. Beim Kitzler liegen die meisten Teile unter der Haut.',
    aufgabe: 'Markiert sind zwei Paare. Vergleiche!',
    aufgabeNotes: [['frage', 'Welche Teile des Kitzlers entsprechen welchen Teilen des Penis?']],
    view: { az: 160, el: -12, d: 60, t: [0, -10, -4] }, cut: 'G', umg: false, becken: false, highlight: ['v_eichel', 'v_schwell'],
    hide: ['grosse', 'kleine', 'hodensack'],
  },
  {
    id: 'v_vorhof', title: 'Vorhofschwellkörper und Harnröhrenschwellkörper', kicker: 'Schwellkörper',
    text: 'Zwei Schwellkörper neben dem Scheidenvorhof – ein Schwellkörper um die Harn-Spermien-Röhre: Auch sie gehören zusammen.',
    aufgabe: 'Markiert ist ein Paar einander entsprechender Organe.',
    aufgabeNotes: [['frage', 'Was haben die markierten Organe gemeinsam?']],
    view: { az: 160, el: -12, d: 60, t: [0, -10, -4] }, cut: 'G', umg: false, becken: false, highlight: ['v_vorhof'],
    hide: ['grosse', 'kleine', 'hodensack'],
  },
  {
    id: 'v_lippen', title: 'Vulvalippen, Hodensack und Penis', kicker: 'äußere Geschlechtsorgane',
    text: 'Aus den Genitalwülsten werden die äußeren Vulvalippen oder der Hodensack. Aus den Genitalfalten werden die inneren Vulvalippen oder die Unterseite des Penis. Die Vorhaut gibt es bei beiden.',
    aufgabe: 'Markiert sind drei Paare.',
    aufgabeNotes: [['frage', 'Welche äußeren Geschlechtsorgane entsprechen einander?']],
    view: { az: 175, el: -20, d: 60, t: [0, -11, -3.5] }, cut: 'G', umg: false, becken: false, highlight: ['v_lippen', 'v_innen', 'v_vorhaut'],
  },
  {
    id: 'v_harnroehre', title: 'Harnröhre', kicker: 'Unterschied',
    text: 'Ein wichtiger Unterschied: Bei der Frau gibt es drei getrennte Öffnungen (Harnröhre, Scheide, After), beim Mann zwei (Harn-Spermien-Röhre, After).',
    aufgabe: 'Markiert sind die Harnröhren. Schalte auf „Seite“.',
    aufgabeNotes: [['frage', 'Vergleiche Länge und Aufgaben der beiden Harnröhren.']],
    view: { az: 90, el: 4, d: 64, t: [0, -8, -2] }, cut: 'S', umg: true, becken: false, highlight: ['v_harnroehre'],
  },
  {
    id: 'v_ohne', title: 'Was keine Entsprechung hat', kicker: 'Unterschiede',
    text: 'Gebärmutter, Eileiter und der obere Teil der Scheide entstehen aus Anlagen, die beim Mann zurückgebildet werden. Umgekehrt bilden sich Spermienleiter und Bläschendrüsen bei der Frau zurück.',
    aufgabe: 'Suche Organe, die es nur in einem der beiden Modelle gibt.',
    aufgabeNotes: [['frage', 'Nenne je zwei Organe, die es nur bei Frauen bzw. nur bei Männern gibt.']],
    view: { az: 180, el: 6, d: 70, t: [0, -8, -2] }, cut: 'G', umg: false, becken: false, highlight: [],
  },
];
