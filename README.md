# Photogrammetrische Bündelblockausgleichung

Browseranwendung zur gemeinsamen Ausgleichung von Bildorientierungen und dreidimensionalen Übertragungspunkten. Das Projekt führt einen generischen Java-Rechenkern und dessen Eingabedaten mit einer React-Weboberfläche und einem TypeScript-Solver zusammen.

## Motivation

Die Anwendung macht die Bündelblockausgleichung anhand offengelegter Eingaben, Gleichungs- und Unbekanntendimensionen, Konvergenzkriterien und Ergebnistabellen nachvollziehbar. Der Java-Musterdatensatz dient als feste Referenz für die numerische Gegenprüfung. Zwei zusätzliche synthetische Szenarien zeigen größere Netze und mehrstufige Iterationen, ohne reale Messkampagnen vorzutäuschen.

## Screenshots

### Ablauf und Aufnahmegeometrie

![Übersicht mit Datensatzwahl, Modellkennzahlen und schematischem Flugweg](./docs/screenshots/overview.png)

### Ergebnisse des Java-Referenzdatensatzes

![Browserausgleichung mit zwei Iterationen, Standardabweichung und Ergebnistabellen](./docs/screenshots/reference-results.png)

## Funktionen

- Drei wählbare Datensätze, davon zwei deterministisch synthetisch erzeugt
- Import von `Bilder.txt`, `PassPunkte.txt`, `UPunkte.txt` und `Bildkoordinaten.txt`
- Kollinearitätsmodell für die Bildprojektion
- Gemeinsame Schätzung äußerer Orientierungen und Übertragungspunktkoordinaten
- Festhalten der Passpunkte und Kamerakonstante
- Ergebnisansichten für Orientierungen, Standardabweichungen, Punkte und angepasste Bildmessungen
- Durchsuchbare Bildmessungen
- CSV-Ausgleichungsbericht
- Responsives Layout für Desktop, Tablet und Mobilgeräte
- Typecheck, ESLint, Vitest, Java-Referenzvergleich, Sphinx-Dokumentationsbuild und Docker-Build in der CI

## Technischer Überblick

| Bereich | Umsetzung |
| --- | --- |
| UI | React 19, TypeScript, Vite |
| Solver | TypeScript im Browser |
| Projektion | Kollinearitätsgleichungen |
| Least Squares | Spaltennormierte, spaltenpivotierte Householder-QR-Zerlegung |
| Beobachtungsgewichtung | `P = I` |
| Laufzeitcontainer | Nginx 1.31.11 Alpine 3.24 |
| Build-Container | Node.js 26.15.1 Alpine 3.25 |
| Lokale Auslieferung | Docker Compose auf `127.0.0.1:8001` |

Die React-Einstiegskomponente bindet das HTML-Markup aus `src/legacy-view.html` ein. `app.js` behandelt Oberfläche, Dateiimport, Beispieldatensätze und Export. `src/solver.ts` enthält die aktive numerische Ausgleichung. Der frühere Java-Desktopstand liegt unverändert unter `legacy/java/` und ist archiviert; er wird weder gebaut noch von der Webanwendung ausgeführt. Der Regressionstest vergleicht den TypeScript-Solver mit den gespeicherten Dateien in `Ergebnisse/`.

## Veröffentlichung

GitHub Actions veröffentlicht den Produktionsbuild nach Pushes auf `main` im
Branch `gh-pages`. Einmalig muss unter Repository Settings → Pages als Quelle
`Deploy from a branch`, `gh-pages` und `/(root)` gewählt werden. Danach ist
die Projektseite unter
[wm87.github.io/triangulation](https://wm87.github.io/triangulation/)
erreichbar. Der Pages-Workflow führt vor der Veröffentlichung Lint,
Typecheck, Tests und Produktionsbuild aus.

## Schnellstart

### Voraussetzungen

- Node.js `>= 22.12.0`
- npm `>= 10.0.0`

### Entwicklungsserver

```powershell
npm ci
npm run dev
```

Vite: [http://localhost:5173](http://localhost:5173)

### Docker Compose

Voraussetzung: Docker Engine oder Docker Desktop mit Docker Compose.

```powershell
docker compose up --build -d
docker compose ps
```

Anwendung: [http://localhost:8001](http://localhost:8001)

Weitere Befehle:

```powershell
docker compose logs -f web
docker compose restart web
docker compose down
```

Compose bindet den Dienst nur an die lokale Loopback-Adresse `127.0.0.1`. Der Container liefert statische Frontend-Dateien mit Nginx aus. Es gibt keinen Backend-Dienst, keine Datenbank und keine serverseitige Projektspeicherung.

## Bedienablauf

1. Einen der drei Beispieldatensätze auswählen oder eigene Dateien importieren.
2. Für eigene Daten alle vier TXT-Dateien laden.
3. **Berechnen** ausführen.
4. Ablauf, Matrizenmodell, Bildmessungen und Ergebnisansicht prüfen.
5. Den CSV-Bericht bei Bedarf herunterladen.

Die Java-Musterdaten sind beim ersten Laden vorhanden, aber noch nicht berechnet. Die Beispieltasten starten die jeweilige Berechnung unmittelbar. Importierte Dateien verbleiben im Arbeitsspeicher der Browserseite und gehen beim Neuladen verloren. Eine Änderung nach einer Berechnung markiert die bisherigen Ergebnisse als veraltet.

## Beispieldatensätze

| Beispiel | Bilder | Passpunkte | Übertragungspunkte | Herkunft |
| --- | ---: | ---: | ---: | --- |
| 1 | 5 | 5 | 8 | Unveränderte Java-Musterdaten |
| 2 | 8 | 8 | 30 | Synthetischer Block mit zwei Flugstreifen |
| 3 | 12 | 12 | 45 | Synthetischer Block mit drei Flugstreifen und gröberen Näherungswerten |

Beispiel 1 enthält 35 Bildpunktmessungen. Das ergibt 70 skalare Beobachtungsgleichungen, 54 Unbekannte und den Redundanzgrad 16. Der Browser-Solver stimmt mit dem Java-Referenzlauf überein:

| Referenzgröße | Java-Ergebnis |
| --- | ---: |
| A-posteriori-Standardabweichung `σ₀` | `0,0002556916024381353 mm` |
| Ausgewiesene Iterationen | 2 |

Beispiel 2 und 3 sind reproduzierbare synthetische Szenarien. Sie sind keine realen Befliegungen und keine Genauigkeitsnachweise. Die grafische Darstellung zeigt eine physische Kamera am Flugzeug und aufeinanderfolgende Bildaufnahmen. Der dargestellte Rückflug ist schematisch und ergänzt keine Messdaten.

## Eingabedateien

Dateien müssen die Endung `.txt` besitzen. Jede Zeile enthält ausschließlich numerische, leerzeichengetrennte Werte. Es sind keine Kopfzeilen, Kommentare oder leeren Zeilen zulässig. Verwende den Punkt als Dezimaltrennzeichen. Eine abschließende neue Zeile ist zulässig.

| Datei | Spaltenreihenfolge | Einheiten |
| --- | --- | --- |
| `Bilder.txt` | Bildnummer, `X₀`, `Y₀`, `Z₀`, `κ`, `φ`, `ω`, `c` | Positionen in m, Winkel in Grad, Kamerakonstante in mm |
| `PassPunkte.txt` | Punktnummer, `X`, `Y`, `Z` | m |
| `UPunkte.txt` | Punktnummer, Näherungswert `X`, `Y`, `Z` | m |
| `Bildkoordinaten.txt` | Bildnummer, Punktnummer, `x`, `y` | mm |

Beispiele für gültige Datenzeilen:

`Bilder.txt`

```text
1 4205 3200 800 0 0 0 -120.013
```

`PassPunkte.txt`

```text
1 4206.258 3385.680 200.139
```

`UPunkte.txt`

```text
1000 4365 3380 200
```

`Bildkoordinaten.txt`

```text
1 1000 32.093 35.720
```

### Nummerierung und Zuordnungen

- Bildnummern sind eindeutige Ganzzahlen, fortlaufend ab `1`.
- Punktnummern sind eindeutige Ganzzahlen.
- Passpunktnummern liegen im Bereich `1` bis `999`.
- Übertragungspunktnummern beginnen bei `1000`.
- Jede Bildnummer in den Beobachtungen muss in `Bilder.txt` vorkommen.
- Jede Punktnummer in den Beobachtungen muss genau einer Punktdatei zugeordnet sein.
- Jeder Passpunkt und jeder Übertragungspunkt muss mindestens einmal beobachtet sein.
- Die Zahl der Beobachtungsgleichungen muss größer als die Zahl der Unbekannten sein.
- Die Designmatrix muss vollen Rang besitzen.

## Rechenmodell

### Parameter und Matrixdimensionen

Für `n` Bilder, `u` Übertragungspunkte und `m` Bildpunktmessungen gilt:

```text
Unbekannte q                 = 6n + 3u
Skalare Beobachtungsgleichungen = 2m
Redundanzgrad r              = 2m − q
Designmatrix A               = 2m × q
Gewichtsmatrix P             = 2m × 2m
Normalmatrix N                = q × q
Zuschlagsvektor δx            = q × 1
```

Jedes Bild trägt sechs Orientierungsunbekannte bei: `X₀`, `Y₀`, `Z₀`, `κ`, `φ` und `ω`. Jeder Übertragungspunkt trägt drei Koordinatenunbekannte bei: `X`, `Y` und `Z`. Die Passpunktkoordinaten und die Kamerakonstante `c` bleiben Festwerte.

### Kollinearitätsgleichungen

Mit `ΔX = X − X₀`, `ΔY = Y − Y₀` und `ΔZ = Z − Z₀` berechnet die Zentralprojektion:

```text
x′ = c · R / T
y′ = c · S / T
```

`R`, `S` und `T` sind die Komponenten des mit der Rotationsmatrix transformierten Objektvektors. Die Rotation und Winkelkonvention entsprechen dem Java-Rechenkern. Winkel werden aus Dateien in Grad eingelesen, intern in Radiant verarbeitet und in Ergebnissen wieder in Grad ausgegeben.

### Gauß-Markow-Ausgleichung

Das nichtlineare Projektionsmodell wird um den aktuellen Näherungsvektor linearisiert:

```text
A · δx ≈ l
N = Aᵀ P A
h = Aᵀ P l
N · δx = h
σ₀ = √(vᵀ P v / r)
```

`l` ist der Beobachtungswiderspruch, `δx` der Zuschlagsvektor und `v` der Verbesserungsvektor. Die Gewichtsmatrix ist die Einheitsmatrix:

```text
P = I
```

Damit erhalten alle Bildkoordinaten das gleiche Gewicht; Korrelationen und individuelle Beobachtungsvarianzen werden nicht modelliert.

### Numerische Umsetzung und Abbruch

- Designmatrix: zentrale numerische Differenzen
- Schrittweite für Koordinatenparameter: `1 × 10⁻³`
- Schrittweite für Winkelparameter: `1 × 10⁻⁶` Radiant
- Least Squares: spaltennormierte und spaltenpivotierte Householder-QR-Zerlegung
- Die Normalmatrix wird im TypeScript-Solver nicht explizit gebildet.
- Die Standardabweichungen der Unbekannten werden aus der Kovarianzinformation der finalen QR-Zerlegung und `σ₀` berechnet.
- Ein Parameterupdate wird verworfen, wenn `σ₀` gegenüber dem vorherigen akzeptierten Lauf steigt.
- Abbruch bei einer relativen Änderung von `σ₀` kleiner oder gleich `2 × 10⁻⁵`.
- Der abschließende Stabilisierungsschritt wird nicht zusätzlich zur angezeigten Iterationszahl gezählt.
- Iterationslimit: 50.
- Rangdefiziente und unbeobachtbare Parameterblöcke führen zu einer Fehlermeldung.

## Ergebnisbericht

Die Ergebnisansicht stellt dar:

- äußere Orientierung je Bild mit `X₀`, `Y₀`, `Z₀`, `κ`, `φ`, `ω` und fester Kamerakonstante
- Standardabweichungen der Orientierungsparameter
- ausgeglichene Koordinaten und Standardabweichungen der Übertragungspunkte
- angepasste Bildkoordinaten
- `σ₀`, Iterationszahl, Gleichungs- und Unbekanntenzahl
- Passpunkte als Festwerte

Der Button **CSV-Bericht** erstellt `bba_ausgleichungsbericht.csv` mit Matrixdimensionen und fachlich zugeordneten Beobachtungs-, Orientierungs-, Punkt- und Ergebnistabellen. Der Export enthält die Matrixdimensionen, nicht die vollständigen Einträge von `A`, `P` oder `N`. Die CSV-Datei verwendet Semikolon als Feldtrenner und UTF-8 mit BOM.

## Entwicklung und Qualitätssicherung

### Befehle

```powershell
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
docker compose config --quiet
```

| Skript | Prüfumfang |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript im strikten Modus |
| `npm test` | Vitest |
| `npm run build` | Typecheck und Vite-Produktionsbuild |
| `npm run preview` | Lokale Vorschau des Produktionsbuilds |

### Sphinx-Dokumentation

Technische Dokumentation und Quelltexte liegen unter [`docs/`](./docs/).

```powershell
python -m pip install -r docs\requirements.txt
python -m sphinx -W --keep-going -b html docs docs\_build\html
```

HTML-Einstieg: `docs\_build\html\index.html`

### Java-Regressionstest

`tests/solver.test.ts` lädt die Eingaben aus `Muster/` und vergleicht den TypeScript-Solver mit den Ausgaben aus `Ergebnisse/`. Geprüft werden:

- äußere Orientierungen
- Koordinaten der Übertragungspunkte
- angepasste Bildmessungen
- Standardabweichungen der Unbekannten
- `σ₀`
- Iterationszahl

Die gedruckte Dezimalgenauigkeit der Java-Dateien wird im Vergleich berücksichtigt. Für Standardabweichungen gilt zusätzlich eine relative Toleranz von `10⁻⁶`, da der Java-Rechenkern die Normalgleichungen invertiert und der Browser-Solver QR verwendet. Der Test belegt den Vergleich für den gespeicherten Musterdatensatz, nicht für beliebige externe Projekte.

### CI

GitHub Actions führt bei Pushes und Pull Requests `npm ci`, Lint, Typecheck, Tests, Produktionsbuild, Sphinx-HTML-Build, Compose-Konfigurationsprüfung und Docker-Build aus. Workflow: [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Architektur und Dateien

```text
Muster/                       Java-kompatible Mustereingaben
Ergebnisse/                   Java-Referenzausgaben
legacy/                       Archivierter Java-Desktopstand
model/                        UML-Modell
src/App.tsx                   React-Einstieg
src/domain.ts                 Domänentypen
src/solver.ts                 TypeScript-Ausgleichung
src/legacy-view.html          Markup der Anwendungsansicht
tests/solver.test.ts          Solver- und Java-Regressionstests
app.js                        UI-Interaktionen, Import, Beispiele, CSV-Export
styles.css                    Responsives Anwendungsdesign
Dockerfile                    Build- und Nginx-Laufzeitimage
compose.yaml                  Lokaler Compose-Dienst
nginx.conf                    Statische Auslieferung und Sicherheitsheader
docs/                         Sphinx-Quellen, Abhängigkeiten und Screenshots
```

## Modellgrenzen

- Keine Selbstkalibrierung, Verzeichnungsparameter oder zusätzlichen inneren Orientierungsparameter
- Keine individuellen Gewichte, Beobachtungskovarianzen oder robusten Schätzer
- Passpunkte werden als fehlerfreie Festwerte behandelt
- Kamerakonstante wird als Festwert behandelt
- Keine serverseitige Speicherung; importierte Daten verbleiben im Browserarbeitsspeicher
- Strukturelle Validierung ersetzt keine fachliche Prüfung der Quelldaten, des Datums oder der Messgeometrie

Für reale Messkampagnen sind Einheiten, Winkelkonvention, Koordinatenbezug, Festpunktdatum, Beobachtungsqualität und Ausgleichungsergebnisse unabhängig zu prüfen.

## Fachliche Referenzen

1. Bill Triggs, Philip McLauchlan, Richard Hartley und Andrew Fitzgibbon. [Bundle Adjustment — A Modern Synthesis](https://doi.org/10.1007/3-540-44480-7_21).
2. Pix4D. [Image acquisition planning](https://support.pix4d.com/hc/en-us/articles/202557459). Allgemeine Hinweise zur Bildüberdeckung; keine projektspezifischen Messwerte.
3. Java-Referenzdaten: [Muster/](./Muster/), [Ergebnisse/](./Ergebnisse/) und [legacy/](./legacy/).

## Lizenz

Dieses Projekt enthält eine [Apache License 2.0](./LICENSE). Die Lizenzbedingungen stehen vollständig in der Datei `LICENSE`.
