# Protokoll – 3D-Modell „Geschlechtsorgane“ (weiblich)

Laufendes Arbeitsprotokoll (neueste Einträge unten).

## 06.12.2026

### Auftrag
- Blender-Modell der weiblichen primären Geschlechtsorgane für die Sexualerziehung, Stil wie das Gehirnmodell.
- Aufgaben- und Lösungsfassung wie beim Gehirn (`?aufgabe`).
- Roter Faden: Weg der Eizelle. Später Erweiterung um die männlichen Organe.
- Vorgaben: Texte für die Mittelstufe (Klassenstufe nicht nennen), Bezug Natura Biologie 7–10 (Klett, G9 NRW), deutsche statt lateinischer Namen.
- Kitzler in der anatomisch vollständigen Darstellung. Scheidenkranz mit Klarstellung des „Jungfernhäutchen“-Mythos.
- Zyklus-Regler mit Strukturliste links oben. Vorerst nur Modell, nur lokal (kein Arbeitsblatt, kein GitHub).

### Aufbau
- Neuer Ordner `BLENDERgeschlechtsorgane` (Port 5178), Struktur wie die anderen Modelle.
- Lokaler Blender 4.0.2 (Ubuntu): ohne Draco und ohne OpenImageDenoise → GLB unkomprimiert, Renderings ohne Entrauschen.
- `helpers.py`: Sweep mit elliptischem Querschnitt, Hohlraum und optionalem Aufschneiden. Schnittflächen werden als eigene Objekte erzeugt, damit sie wie in Schulbuch-Zeichnungen heller erscheinen.
- Drei Ansichten pro Organ (ganz / frontal / seitlich) statt Clipping im Browser: so gibt es echte, geschlossene Schnittflächen.
- Schleimhaut als Morph-Target in eigener Datei (Morph-Targets und Draco vertragen sich im Blender-Exporter nicht).

### Bewusste Vereinfachungen (für die Modellkritik)
| Bereich | Vereinfachung |
| --- | --- |
| Maße | Größen nach Lehrbuchwerten angenähert, nicht aus Bilddaten rekonstruiert. 1 Einheit = 1 cm. |
| Gebärmutter | Querschnitte elliptisch; Gebärmutterhöhle als flaches Dreieck. Der Eileiter beginnt in der Höhlenecke, der Kanal durch die Wand ist im Schnitt nur angedeutet. |
| Schleimhaut | Dünn ≈ 1 mm, dick ≈ 5–7 mm (real bis ≈ 10 mm); im dicken Zustand bleibt von der Höhle nur ein Spalt. Abstoßung nur als Farbwechsel + Blutstropfen. |
| Eierstock | Follikel liegen in der Schnittebene (damit man sie im Frontalschnitt sieht). Leitfollikel und Gelbkörper links an derselben Stelle. |
| Eizelle, Keim, Spermien | Als leuchtende Sprites stark vergrößert; Zahl der Spermien stark verringert. |
| Unbefruchtete Eizelle | Löst sich nach dem Eisprung im Eileiter auf (Tag 15–16,5). |
| Zyklus | 28 Tage, Eisprung an Tag 14. Hormone werden nicht dargestellt. Zeitverläufe von Follikel, Gelbkörper und Schleimhaut sind glatte Modellkurven. |
| Scheide | In Ruhe flach (Vorder- und Hinterwand liegen fast aneinander); keine Falten. |
| Vulva | Ohne Haut, Schamhaare und Venushügel; Scheidenvorhof als dünne Platte mit zwei Öffnungen. |
| Kitzler | Schematisch nach O'Connell (1998/2005): Eichel, Schaft, Schenkel, Vorhofschwellkörper. |
| Becken | Stark vereinfacht (Röhren und Platten), durchscheinend. |
| Fehlend | Bänder (außer Eierstockband), Blutgefäße, Nerven, Beckenboden-Muskeln, Bauchfell. |

### Viewer
- Grundlage `BLENDERgehirn/web` (Aufbau, Stil, Hotspots, Rundgang, PWA).
- Neu: Schnitt-Schalter (Ganz/Frontal/Seite), Zyklus-Panel mit Phasen und fruchtbaren Tagen, Sprites für Eizelle/Keim (Teilungsstadien), Spermien (mit Schwimmrichtung), Blutstropfen; Beschriftung „Eizelle (stark vergrößert)“ folgt der Eizelle.
- Stationen können den Zyklus abspielen (`cycle: [von, bis]`) und Szenen wählen (`befruchtung`, `einnistung`).
- Strukturen mit `layer: 'inner'` schalten beim Anklicken den Frontalschnitt ein; Strukturen mit `day` stellen den passenden Zyklustag ein (z. B. Gelbkörper → Tag 20).
- Für Tests in der Konsole: `window.__modell` (`goToStep`, `setDay`, `setCut`, `select`, `state`).

### Geprüft (lokal im Browser)
- Alle Stationen einzeln angesteuert: Lage, Seitenschnitt (drei Öffnungen), Reifung, Eisprung, Eileiter, Befruchtung (Spermienweg), Einnistung, Menstruation, Vulva, Kitzler, Scheidenkranz, Zyklus, Natur-Farben, Aufgabenfassung.
- Korrigiert nach Sichtprüfung: zu wulstige große Schamlippen, stachelige Fransen, Blase als „Lutscher“, Artefakt am Gebärmuttergrund, Beckenschaufel-Kanten, verdeckter Leitfollikel (Trichter weiter weg), verdeckter Keim bei der Einnistung, Beschriftungsüberlappung Follikel/Gelbkörper.

### Neuaufbau der Geometrie (Rückmeldung: „wirkt wie aus Kugeln und Röhren zusammengesetzt“)
- Ursache: jedes Organ war ein eigener Sweep mit perfekt elliptischem Querschnitt; Organe steckten nur ineinander, keine Oberflächendetails.
- Neu: Distanzfelder wie beim Gehirn (`blender/sdf.py`).
  - Gebärmutter, Gebärmutterhals, Scheide, Eileiter, Trichter und Fransen sind ein gemeinsames Feld: Wände verschmelzen weich (Eileiterabgang, Scheidengewölbe um den Muttermund), alle Hohlräume hängen zusammen (Gebärmutterhöhle – Eileiter, Halskanal – Scheide).
  - Vorderwand der Gebärmutter flacher als die Rückwand; Scheide in Ruhe H-förmig mit Querfalten; Eierstöcke höckerig; Enddarm mit Ausbuchtungen; Blase mit breitem Grund; leichtes Rauschen auf allen Oberflächen.
  - Vulva (Vorhof, Schamlippen, Vorhaut) und Kitzler (Eichel, Schaft, Schenkel, Schwellkörper) jeweils als ein verschmolzenes Feld; Becken aus weich verbundenen Grundformen.
  - Schnitte: Feld ∩ Halbraum. Der Frontalschnitt folgt einer gekrümmten Fläche durch Gebärmutter, Scheide und Eileiter (gewichtet nach Nähe), damit alle Hohlräume offen liegen.
- Technische Stolpersteine: (1) Röhrenfeld anfangs mit „nächstem Kurvenpunkt“ → Knicke an der Innenseite von Krümmungen → fleckige Normalen; jetzt Projektion aufs Kurvensegment mit Interpolation. (2) Netzreduktion klappt einzelne Dreiecke um → nach dem Feldgradienten neu ausgerichtet. (3) Normalen aus dem Feldgradienten (nahtlos zwischen Organen), wo sie stark abweichen Geometrie-Normalen.
- Viewer: Materialien mit leichter Farbmaserung (3D-Rauschen), weichem Randschimmer (wirkt wie durchscheinendes Gewebe) und feuchtem Glanz; einseitiges Rendern.
- Größe: ≈ 390 000 Dreiecke, GLB ≈ 7,8 MB + 0,5 MB (ohne Draco). Bauzeit ≈ 2 Minuten.
- Unverändert: Rundgang, Texte, Aufgabenfassung, Zyklus, Wege von Eizelle/Spermien/Blut.

### Eileiter ragte ins Becken
- Rückmeldung: Der Bogen des Eileiters vor dem Trichter ragte in die Darmbeinschaufel.
- Korrektur: Trichter liegt jetzt über dem Eierstock statt seitlich davon, Eileiterbogen weiter innen; Becken etwas breiter (Innenweite vorher ≈ 11,5 cm, real ≈ 13 cm) und Darmbeinschaufel flacher gewölbt.
- Der Build prüft jetzt automatisch den Abstand zwischen Eileiter/Trichter/Fransen und Becken (Punkte auf den Oberflächen) und schreibt ihn ins Log: derzeit mindestens 4,6 mm.
- Schnelltest ohne Vernetzen: `NUR_PRUEFEN=1 ./build.sh --no-render`.

## 07.12.2026

### Veröffentlicht
- Öffentliches Repo github.com/wil318/BLENDERgeschlechtsorgane, GitHub Pages (erster Deploy schlug fehl, Neustart des Laufs half).

### Orientierung: Körperumriss und Figur-Symbol
- Rückmeldung: Ohne Körperumriss finden sich Schülerinnen und Schüler schwer zurecht.
- Körperumriss als Distanzfeld (Rumpf, Gesäß, Oberschenkelansätze, weich verschmolzen), Bauchnabel bis Oberschenkelmitte, oben/unten offen und im Viewer ausgeblendet. Heller Hautton, Glas-Shader (Mitte fast unsichtbar, Ränder hell), nicht anklickbar. Im Seitenschnitt halbiert, im Frontalschnitt aus. Schalter „Körper“; an in den Stationen Lage, drei Öffnungen, Gebärmutterhals, Scheide, Vulva, Modellkritik.
- Build prüft den Abstand Körperhülle ↔ Organe (Becken ≥ 4 mm, Blase/Darm ≥ 3 mm; die Vulva liegt an der Oberfläche, die Hülle schneidet sie bewusst leicht).
- Fehler unterwegs: Gerade Kanten im Umriss kamen von den Begrenzungsboxen der Röhrenfelder (außerhalb nur Ersatzwert). Der Sicherheitsrand der Boxen ist jetzt einstellbar und muss größer sein als der Verschmelzungsradius.
- Figur-Symbol (eigener kleiner Renderer): Figur mit Nase und Füßen nach vorn, orange Box = gezeigter Ausschnitt; dreht sich mit der Kamera, darunter „Blick von …“.
- Begriffe: „Kleine/Große Schamlippen“ → „Innere/Äußere Vulvalippen“ (Untertitel „alt: kleine/große Schamlippen“), auch in allen Texten.
- Größe: GLB ≈ 9 MB.
- Rückmeldung: Umriss kantig (v. a. seitlich) und mit einer Rille rundherum. Ursachen: Rumpf war eine fast gerade Röhre, die unten abrupt schmaler wurde (Stufe/Rille am Übergang zu den Oberschenkeln); bei so großen, stark gerundeten Röhren ist die Abstandsnäherung ungenau. Eine Hüft-Ellipse, die breiter als die Taille ist, erzeugt einen Wulst, weil weiches Verschmelzen nur Mulden füllt.
- Jetzt: Rumpf als Stapel von 34 flachen, überlappenden Ellipsoiden; Breite, Tiefe und Lage folgen glatten S-Kurven (Taille → breiteste Stelle in Hüftgelenkhöhe → Schritt). Dazu Gesäß, Unterbauch und Oberschenkel weich verschmolzen. Offene Ränder sauber an Ebenen geschnitten.

## 07.12.2026 – Männliches Modell

### Planung (mit der Lehrkraft abgestimmt)
- Ein Projekt, ein Viewer: Umschalter Weiblich · Männlich · Vergleich; Modelle werden erst bei Bedarf geladen.
- Erektions-Regler (entspannt ↔ versteift), Mythen: Penisgröße/Männlichkeit, „Spermienstau macht krank“; Vergleich nebeneinander; Arbeitsblatt später.

### Umsetzung
- `blender/gemeinsam.py`: gemeinsame Bausteine aus dem weiblichen Skript ausgelagert (Ergebnis des weiblichen Modells unverändert: gleiche Dateigröße, gleiche Abstände). Becken und Körperumriss mit Schalter `maennlich` (schmaleres, höheres Becken mit engerem Schambogen; weniger Taille, schmalere Hüfte).
- `blender/build_maennlich.py`:
  - Blase + Prostata + Harn-Spermien-Röhre + Cowper-Drüsen + gelappte Bläschendrüsen als ein Feld; Frontalschnitt durch die Prostata.
  - Hoden: weiße Hülle, Läppchen durch fächerförmige Scheidewände vom Mittelfell aus, gewundene Kanälchen als Oberflächenstruktur; Nebenhoden als gewundener Gang. Im Seitenschnitt wird der linke Hoden längs durch seine Mitte geschnitten (Schulbuchansicht).
  - Hodensack: dünne Haut mit Scheidewand (im Seitenschnitt ohne, damit der Hoden sichtbar bleibt), oben offen.
  - Spermienleiter: Nebenhoden → Spermienstrang → Leistenkanal → über den Beckenrand → seitlich der Blase → Ampulle → Spritzkanälchen in der Prostata.
  - Penis-Wurzel fest (Schwellkörper-Schenkel am Schambogen, Zwiebel des Harnröhrenschwellkörpers); beweglicher Teil als Röhren in drei Stellungen mit gleicher Topologie → Shape Keys. Vorhaut liegt entspannt eng an der Eichel (kleine Öffnung), versteift zurückgeschoben.
  - Abstandsprüfungen im Build: Spermienleiter ↔ Becken ≥ 4 mm (zuerst lief er durch den Schambeinast → über den Beckenrand geführt), Nebenhoden ↔ Hodensack.
- Viewer: Modell-Register, Paare im Vergleich, Erektions-Panel (Morph-Targets stückweise linear zwischen drei Stellungen, Schwellkörper färben sich dunkler), Spermien-Sprites entlang des Wegs (bei Erektion der Weg durch den versteiften Penis), Beschriftungsanker wandern mit der Erektion, Sprung-Knopf zwischen Modellen.

### Bewusste Vereinfachungen (männlich)
| Bereich | Vereinfachung |
| --- | --- |
| Erektion | Überblendung zwischen drei Stellungen, keine echte Simulation des Blutflusses |
| Hoden | Läppchen schematisch (≈ 10 statt ≈ 250), Kanälchen nur als Struktur angedeutet |
| Spermienstrang | nur der Spermienleiter, ohne Blutgefäße und Muskel |
| Spermien | stark vergrößert, viel zu wenige |
| Drüsen | Spritzkanälchen nicht einzeln dargestellt; Lusttropfen nur im Text |
| Vergleich | Entsprechungen nach der Embryonalentwicklung; „Harnröhre ↔ Harn-Spermien-Röhre“ ist ein Vergleich, keine Entsprechung im engeren Sinn |
