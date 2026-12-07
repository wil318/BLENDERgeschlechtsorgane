# Geschlechtsorgane – interaktives 3D-Modell

Interaktives 3D-Lehrmodell der **weiblichen und männlichen Geschlechtsorgane** für die Sexualerziehung (Blender → Three.js), im Stil des Gehirnmodells. Oben links schaltet man um: **Weiblich · Männlich · Vergleich**.

**Weiblich** (Weg der Eizelle): Eierstöcke mit Follikeln und Gelbkörper, Eileiter mit Trichter und Fransen, Gebärmutter mit Schleimhaut, Gebärmutterhals, Scheide, Scheidenkranz, Scheidenvorhof, innere und äußere Vulvalippen (kleine und große Schamlippen) und der **vollständige Kitzler** (Eichel, Vorhaut, Schaft, Schenkel, Vorhofschwellkörper). Zur Orientierung kommen Harnblase, Harnröhre, Enddarm und ein schematisches Becken dazu.

**Männlich** (Weg der Spermien): Hoden mit Läppchen und Kanälchen, Nebenhoden, Spermienleiter (durch den Leistenkanal), Bläschendrüsen, Prostata, Cowper-Drüsen, Harn-Spermien-Röhre, Penis mit Eichel, Vorhaut, zwei Penisschwellkörpern und Harnröhrenschwellkörper, Hodensack; dazu Blase, Enddarm, männliches Becken. **Erektions-Regler** (entspannt ↔ versteift). Rundgang in 14 Stationen bis zum Spermienerguss, mit Sprung zur Station „Befruchtung“ im weiblichen Modell, Hoden abtasten und zwei Mythen.

**Vergleich**: beide Modelle nebeneinander (weiblich links, männlich rechts). Die Strukturliste zeigt Paare aus derselben Anlage (z. B. Eierstock ↔ Hoden, Kitzler ↔ Penisschwellkörper, äußere Vulvalippen ↔ Hodensack); ein Klick markiert beide.

**Online:** https://wil318.github.io/BLENDERgeschlechtsorgane/ · Aufgabenfassung: https://wil318.github.io/BLENDERgeschlechtsorgane/?aufgabe

## Bedienung

- **Ziehen** dreht, **Pinch/Mausrad** zoomt, **zwei Finger/Rechtsklick** verschiebt.
- **Strukturen** (links oben) oder Organ im Modell anklicken → Beschreibung und Kennwerte.
- **▶** startet den Rundgang (15 Stationen). Roter Faden ist der **Weg der Eizelle**: Reifung → Eisprung → Eileiter → Befruchtung → Einnistung bzw. Menstruation. Danach folgen Gebärmutterhals, Scheide, Vulva, Kitzler, Scheidenkranz („Jungfernhäutchen“-Mythos), Zyklus und Modellkritik.
- **‹ ›** bzw. Pfeiltasten springen zwischen den Stationen, Leertaste = Pause.
- **Schnitt**: *Ganz* · *Frontal* (vordere Hälfte entfernt, wie die Schulbuch-Zeichnung von vorn) · *Seite* (Längsschnitt durch die Körpermitte). Taste S wechselt.
- **Zyklus** (rechts unten): Regler Tag 1–28 oder ▶. Follikel wächst, Eisprung, Gelbkörper, Schleimhaut baut sich auf und wird abgestoßen, Menstruationsblut. Die fruchtbaren Tage sind schraffiert.
- **Nachbarn** (Blase, Harnröhre, Darm), **Becken**, **Körper** (sehr leichter Körperumriss vom Bauchnabel bis zur Oberschenkelmitte, in den Übersichts-Stationen automatisch an), **Röntgen** (Organwände durchsichtig, X), **Natur** (Gewebefarben statt Lehrfarben), **Labels**, **Ansicht**.

- **Figur** (rechts unten): kleine Figur mit markiertem Ausschnitt, dreht sich mit und zeigt die Blickrichtung an („Blick von vorn-links“; links/rechts = Körperseite). Auf schmalen Handys ausgeblendet.

## Zwei Fassungen

| Aufruf | Inhalt |
| --- | --- |
| `index.html` | **Lösung**: Stationen mit Erklärtexten und Hinweisen |
| `index.html?m=m` / `?m=v` | männliches Modell / Vergleich (kombinierbar mit `&aufgabe`) |
| `index.html?aufgabe` | **Aufgabenfassung**: dieselben Stationen mit Beobachtungsaufträgen und Fragen; Phasennamen und fruchtbare Tage im Zyklus ausgeblendet, an der Eizelle steht nur „stark vergrößert“ |

Die Strukturliste mit Beschreibungen ist in beiden Fassungen verfügbar (Nachschlagen beim Bearbeiten der Fragen).

## Lokal ansehen

```bash
python3 serve.py
```

Dann http://127.0.0.1:5178 öffnen (männlich: `?m=m`, Vergleich: `?m=v`) (kein Build, kein npm; Three.js kommt per Import-Map von jsDelivr).

## Das Modell bauen

```bash
./build.sh                          # beide Modelle + Vorschaubilder + Icons (≈ 4 min)
./build.sh --no-render              # nur die Modelle
./build.sh maennlich --no-render    # nur ein Modell (weiblich | maennlich)
./build.sh maennlich --no-render --check   # zusätzlich Kontrollbilder in blender/check/
NUR_PRUEFEN=1 ./build.sh --no-render       # nur Abstandsprüfungen (Sekunden)
```

Läuft mit dem Blender aus Ubuntu (4.0). Diese Version hat weder Draco noch einen Entrauscher; deshalb sind die GLBs unkomprimiert (weiblich ≈ 10 MB, männlich ≈ 11 MB). Ein Modell wird erst geladen, wenn man es auswählt. Beim Veröffentlichen sollte – wie beim Gehirn – in der Cloud mit einem offiziellen Blender und Draco gebaut werden (dann ≈ 1–2 MB).

- `blender/sdf.py` – **Distanzfelder** wie beim Gehirnmodell: Röhren mit veränderlichem Querschnitt, Ellipsoide, weiches Verschmelzen (smooth min), Perlin-Rauschen für organische Unregelmäßigkeit, Vernetzung mit „Surface Nets“ und Glättung.
- `blender/gemeinsam.py` – gemeinsame Bausteine beider Modelle: Farben, Vernetzen und Aufteilen der Felder, Enddarm, Becken und Körperumriss (je nach Geschlecht), Export, Render-Hilfen.
- `blender/build_maennlich.py` – männliche Anatomie; der Penis als Röhren in drei Stellungen (Shape Keys „Halb“, „Steif“ → Morph-Targets).
- `blender/build_weiblich.py` – Anatomie als Felder: Gebärmutter, Gebärmutterhals, Scheide und Eileiter mit Trichter und Fransen bilden **ein** verschmolzenes Feld (keine Nähte, weiche Übergänge); ebenso Vulva, Kitzler, Blase mit Harnröhre, Enddarm, Becken. Danach Netzreduktion in Blender, Aufteilen in Organe (Farbgrenzen an definierten Ebenen), Normalen aus dem Feld.
- `blender/helpers.py` – ältere Sweep-Bausteine; noch genutzt für Schleimhaut (Morph-Target), Follikel, Leitfollikel, Gelbkörper und Scheidenkranz.
- Jedes Organ gibt es bis zu dreimal: ganz (`__G`), frontal geschnitten (`__F`), seitlich geschnitten (`__S`). Schnitt = Feld ∩ Halbraum; die Schnittflächen sind eigene Objekte (`_Schnitt`) in hellerer Farbe. Der Viewer blendet je nach Schnitt-Modus um.
- Die Gebärmutterschleimhaut steckt in `weiblich_morph.glb` mit dem Morph-Target „Dick“ (der Zyklus-Regler steuert die Dicke).
- Leitfollikel und Gelbkörper haben ihren Ursprung im Mittelpunkt und werden im Viewer skaliert.

## Aufbau

- `web/` – statische Seite: `index.html`, `src/main.js` (Viewer), `src/content.js` (weiblich), `src/content_m.js` (männlich), `src/content_v.js` (Vergleich), `src/style.css`
- `web/manifest.webmanifest`, `web/sw.js` – PWA (installierbar, offline)
- `docs/PROTOKOLL.md` – Arbeitsprotokoll mit den bewussten Vereinfachungen
- `lokal/` – für Arbeitsblätter (nicht im Repo)
