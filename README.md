<div align="center">

# Photogrammetrische Bündelblockausgleichung

**Von Bildpunktmessungen zum nachvollziehbaren 3D-Ergebnis.**

Eine browserbasierte Fachanwendung zur photogrammetrischen Bündelblockausgleichung.
Bildorientierungen und Übertragungspunkte werden gemeinsam geschätzt – mit offenem Rechenmodell, reproduzierbaren Beispieldaten und Java-Referenzvergleich.

[![CI](https://github.com/wm87/triangulation/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/triangulation/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/wm87/triangulation/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/wm87/triangulation/actions/workflows/pages.yml)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Apache 2.0](https://img.shields.io/badge/Lizenz-Apache--2.0-3B6C5A?logo=apache&logoColor=white)](LICENSE)

### [▶ Live-Demo öffnen](https://wm87.github.io/triangulation/)

[![Anwendungsübersicht mit Datensatzauswahl, Modellkennzahlen und Aufnahmegeometrie](docs/screenshots/overview.png)](https://wm87.github.io/triangulation/)

</div>

Die Anwendung verbindet einen archivierten Java-Desktopstand und dessen Musterdaten mit einer modernen React-Oberfläche und einem eigenständigen TypeScript-Solver. Sie macht Eingaben, Modellannahmen, Gleichungsdimensionen und Ergebnisse direkt im Browser prüfbar.

> [!NOTE]
> Das Projekt ist eine technische und akademische Referenzanwendung. Es ist keine zertifizierte Vermessungssoftware und ersetzt weder die fachliche Prüfung der Messdaten noch die unabhängige Beurteilung einer realen Ausgleichung.

**Inhalt:** [Live-Demo](#live-demo) · [Funktionen](#funktionen) · [Schnellstart](#schnellstart) · [Beispielergebnis](#java-referenzbeispiel) · [Technologie](#technologie) · [Architektur](#architektur) · [Entwicklung](#entwicklung) · [Grenzen](#fachliche-grenzen) · [Lizenz](#lizenz)

**Themen:** Photogrammetrie · Bündelblockausgleichung · Geodäsie · Ausgleichungsrechnung · Computer Vision · React · TypeScript · Vite · **Lizenz:** [Apache License 2.0](LICENSE)

## Live-Demo

**<https://wm87.github.io/triangulation/>**

Die Demo läuft vollständig im Browser. Beispieldatensätze wählen, eigene TXT-Dateien laden, die Ausgleichung starten und Ergebnisse als CSV exportieren. Es gibt keinen Anwendungsserver; importierte Dateien werden nicht hochgeladen und beim Neuladen der Seite verworfen.

GitHub Pages stellt den Produktionsbuild aus dem Branch `gh-pages` bereit. Jeder Push nach `main` startet den Pages-Workflow mit Lint, Typecheck, Tests und Produktionsbuild.

## Funktionen

- Drei reproduzierbare Beispieldatensätze, einschließlich des unveränderten Java-Referenzfalls
- Import von Bild-, Passpunkt-, Übertragungspunkt- und Bildkoordinatendateien
- Kollinearitätsmodell für die zentrale Bildprojektion
- Gemeinsame Schätzung der äußeren Bildorientierungen und der 3D-Koordinaten von Übertragungspunkten
- Festwerte für Passpunkte und Kamerakonstante
- Ergebnisansichten für Orientierungen, Koordinaten, Standardabweichungen und angepasste Bildmessungen
- Durchsuchbare Bildmessungen und CSV-Ausgleichungsbericht
- Responsives Layout für Desktop, Tablet und Mobilgeräte
- CI mit ESLint, TypeScript, Vitest, Sphinx und Docker

## Java-Referenzbeispiel

Der gespeicherte Java-Musterdatensatz dient als numerischer Regressionstest für den Browser-Solver:

| Prüfgröße | Referenzfall |
| --- | ---: |
| Bilder | 5 |
| Bildpunktmessungen | 35 |
| Skalare Beobachtungsgleichungen | 70 |
| Unbekannte | 54 |
| Redundanzgrad | 16 |
| A-posteriori-Standardabweichung `σ₀` | `0,0002556916024381353 mm` |
| Ausgewiesene Iterationen | 2 |

![Ergebnisse des Java-Referenzdatensatzes mit Iterationen, Standardabweichung und Ergebnistabellen](docs/screenshots/reference-results.png)

Die beiden weiteren Szenarien sind synthetisch und deterministisch. Sie veranschaulichen größere Netze und mehrstufige Iterationen, sind aber weder reale Befliegungen noch Genauigkeitsnachweise.

## Schnellstart

### Voraussetzungen

- Node.js `>= 22.12.0`
- npm `>= 10.0.0`

### Lokal entwickeln

```powershell
git clone https://github.com/wm87/triangulation.git
Set-Location triangulation
npm ci
npm run dev
```

Vite stellt die Anwendung unter <http://localhost:5173> bereit.

### Mit Docker Compose starten

Voraussetzung ist Docker Engine oder Docker Desktop mit Docker Compose.

```powershell
docker compose up --build -d
docker compose ps
```

Die Anwendung ist unter <http://localhost:8001> erreichbar. Weitere Betriebsbefehle:

```powershell
docker compose logs -f web
docker compose restart web
docker compose down
```

Der Container bindet an die lokale Loopback-Adresse `127.0.0.1` und liefert statische Frontend-Dateien mit Nginx aus. Es gibt keinen Backend-Dienst, keine Datenbank und keine serverseitige Projektspeicherung.

## Technologie

| Bereich | Umsetzung |
| --- | --- |
| Oberfläche | React 19, TypeScript 6, Vite 8 |
| Solver | TypeScript im Browser |
| Projektion | Kollinearitätsgleichungen |
| Least Squares | Spaltennormierte, spaltenpivotierte Householder-QR-Zerlegung |
| Beobachtungsgewichtung | `P = I` |
| Laufzeitcontainer | Nginx 1.31.11 auf Alpine 3.24 |
| Build-Container | Node.js 26.15.1 auf Alpine 3.25 |
| Lokale Auslieferung | Docker Compose auf `127.0.0.1:8001` |

## Bedienablauf

1. Einen Beispieldatensatz laden oder eigene Eingabedateien auswählen.
2. Für eigene Messungen alle vier TXT-Dateien importieren.
3. **Berechnen** starten.
4. Ablauf, Matrizenmodell, Bildmessungen und Ergebnisse prüfen.
5. Den CSV-Bericht bei Bedarf herunterladen.

Die Java-Musterdaten sind beim ersten Laden bereits verfügbar, werden aber nicht automatisch berechnet. Die Beispieltasten starten die jeweilige Berechnung direkt. Nach Änderungen an Eingaben werden vorhandene Ergebnisse als veraltet markiert.

<details>
<summary><strong>Eingabedateien und Format</strong></summary>

Dateien haben die Endung `.txt`. Jede Zeile enthält ausschließlich numerische, leerzeichengetrennte Werte. Kopfzeilen, Kommentare und leere Zeilen sind nicht zulässig. Verwende den Punkt als Dezimaltrennzeichen. Eine abschließende neue Zeile ist zulässig.

| Datei | Spaltenreihenfolge | Einheiten |
| --- | --- | --- |
| `Bilder.txt` | Bildnummer, `X₀`, `Y₀`, `Z₀`, `κ`, `φ`, `ω`, `c` | Positionen in m, Winkel in Grad, Kamerakonstante in mm |
| `PassPunkte.txt` | Punktnummer, `X`, `Y`, `Z` | m |
| `UPunkte.txt` | Punktnummer, Näherungswert `X`, `Y`, `Z` | m |
| `Bildkoordinaten.txt` | Bildnummer, Punktnummer, `x`, `y` | mm |

Beispielzeile in `Bilder.txt`:

```text
1 4205 3200 800 0 0 0 -120.013
```

Beispielzeile in `PassPunkte.txt`:

```text
1 4206.258 3385.680 200.139
```

Beispielzeile in `UPunkte.txt`:

```text
1000 4365 3380 200
```

Beispielzeile in `Bildkoordinaten.txt`:

```text
1 1000 32.093 35.720
```

### Nummerierung und Zuordnungen

- Bildnummern sind eindeutige Ganzzahlen, fortlaufend ab `1`.
- Punktnummern sind eindeutig.
- Passpunktnummern liegen im Bereich `1` bis `999`.
- Übertragungspunktnummern beginnen bei `1000`.
- Jede Bildnummer in den Beobachtungen muss in `Bilder.txt` vorkommen.
- Jede beobachtete Punktnummer muss genau einer Punktdatei zugeordnet sein.
- Jeder Passpunkt und jeder Übertragungspunkt muss mindestens einmal beobachtet sein.
- Die Anzahl der Beobachtungsgleichungen muss größer als die Anzahl der Unbekannten sein.
- Die Designmatrix muss vollen Rang besitzen.

</details>

<details>
<summary><strong>Rechenmodell und numerische Umsetzung</strong></summary>

### Parameter und Matrixdimensionen

Für `n` Bilder, `u` Übertragungspunkte und `m` Bildpunktmessungen gilt:

```text
Unbekannte q                    = 6n + 3u
Skalare Beobachtungsgleichungen = 2m
Redundanzgrad r                 = 2m − q
Designmatrix A                  = 2m × q
Gewichtsmatrix P                = 2m × 2m
Normalmatrix N                  = q × q
Zuschlagsvektor δx              = q × 1
```

Jedes Bild trägt sechs Orientierungsunbekannte bei: `X₀`, `Y₀`, `Z₀`, `κ`, `φ` und `ω`. Jeder Übertragungspunkt trägt drei Koordinatenunbekannte bei: `X`, `Y` und `Z`. Passpunktkoordinaten und Kamerakonstante `c` bleiben Festwerte.

### Kollinearitätsgleichungen

Mit `ΔX = X − X₀`, `ΔY = Y − Y₀` und `ΔZ = Z − Z₀` berechnet die Zentralprojektion:

```text
x′ = c · R / T
y′ = c · S / T
```

`R`, `S` und `T` sind die Komponenten des mit der Rotationsmatrix transformierten Objektvektors. Rotation und Winkelkonvention entsprechen dem Java-Rechenkern. Winkel werden aus Dateien in Grad eingelesen, intern in Radiant verarbeitet und in Ergebnissen wieder in Grad ausgegeben.

### Gauß-Markow-Ausgleichung

Das nichtlineare Projektionsmodell wird um den aktuellen Näherungsvektor linearisiert:

```text
A · δx ≈ l
N = Aᵀ P A
h = Aᵀ P l
N · δx = h
σ₀ = √(vᵀ P v / r)
```

`l` ist der Beobachtungswiderspruch, `δx` der Zuschlagsvektor und `v` der Verbesserungsvektor. Die Gewichtsmatrix ist die Einheitsmatrix `P = I`. Alle Bildkoordinaten erhalten das gleiche Gewicht; Korrelationen und individuelle Beobachtungsvarianzen werden nicht modelliert.

### Numerik und Abbruchkriterien

- Designmatrix durch zentrale numerische Differenzen
- Schrittweite für Koordinatenparameter: `1 × 10⁻³`
- Schrittweite für Winkelparameter: `1 × 10⁻⁶` Radiant
- Least Squares mit spaltennormierter und spaltenpivotierter Householder-QR-Zerlegung
- Die Normalmatrix wird im TypeScript-Solver nicht explizit gebildet.
- Standardabweichungen der Unbekannten werden aus der Kovarianzinformation der finalen QR-Zerlegung und `σ₀` berechnet.
- Parameterupdates werden verworfen, wenn `σ₀` gegenüber dem vorherigen akzeptierten Lauf steigt.
- Abbruch bei einer relativen Änderung von `σ₀` kleiner oder gleich `2 × 10⁻⁵`
- Der abschließende Stabilisierungsschritt wird nicht zur angezeigten Iterationszahl addiert.
- Iterationslimit: 50
- Rangdefiziente und unbeobachtbare Parameterblöcke führen zu einer Fehlermeldung.

</details>

<details>
<summary><strong>Ergebnisse und CSV-Bericht</strong></summary>

Die Ergebnisansicht enthält:

- äußere Orientierung je Bild mit `X₀`, `Y₀`, `Z₀`, `κ`, `φ`, `ω` und fester Kamerakonstante
- Standardabweichungen der Orientierungsparameter
- ausgeglichene Koordinaten und Standardabweichungen der Übertragungspunkte
- angepasste Bildkoordinaten
- `σ₀`, Iterationszahl sowie Anzahl der Gleichungen und Unbekannten
- Passpunkte als Festwerte

**CSV-Bericht** erstellt `bba_ausgleichungsbericht.csv` mit Matrixdimensionen sowie fachlich zugeordneten Beobachtungs-, Orientierungs-, Punkt- und Ergebnistabellen. Der Export enthält die Matrixdimensionen, nicht die vollständigen Einträge von `A`, `P` oder `N`. Die CSV-Datei verwendet Semikolon als Feldtrenner und UTF-8 mit BOM.

</details>

## Entwicklung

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

| Befehl | Prüfumfang |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript im strikten Modus |
| `npm test` | Vitest und Java-Referenzvergleich |
| `npm run build` | Typecheck und Vite-Produktionsbuild |
| `npm run preview` | Lokale Vorschau des Produktionsbuilds |

### CI und Dokumentation

GitHub Actions führt bei Pushes und Pull Requests `npm ci`, Lint, Typecheck, Tests, Produktionsbuild, Sphinx-HTML-Build, Compose-Konfigurationsprüfung und Docker-Build aus. Der Pages-Workflow veröffentlicht den geprüften Produktionsbuild nach `gh-pages`.

Die technische Dokumentation und ihre Quellen liegen unter [`docs/`](docs/). Mit installierten Abhängigkeiten lässt sie sich so bauen:

```powershell
python -m pip install -r docs\requirements.txt
python -m sphinx -W --keep-going -b html docs docs\_build\html
```

### Java-Regressionstest

`tests/solver.test.ts` lädt Eingaben aus `Muster/` und vergleicht den TypeScript-Solver mit den Referenzausgaben unter `Ergebnisse/`. Geprüft werden äußere Orientierungen, Übertragungspunktkoordinaten, angepasste Bildmessungen, Standardabweichungen, `σ₀` und Iterationszahl. Die gedruckte Dezimalgenauigkeit der Java-Dateien wird im Vergleich berücksichtigt. Für Standardabweichungen gilt zusätzlich eine relative Toleranz von `10⁻⁶`, da der Java-Rechenkern Normalgleichungen invertiert und der Browser-Solver QR verwendet. Der Test belegt den Vergleich für den gespeicherten Musterdatensatz, nicht für beliebige externe Projekte.

## Architektur

Die React-Einstiegskomponente bindet das Markup aus `src/legacy-view.html` ein. `app.js` behandelt Oberfläche, Dateiimport, Beispieldatensätze und Export. `src/solver.ts` enthält die aktive numerische Ausgleichung. Der frühere Java-Desktopstand liegt archiviert unter `legacy/java/`; er wird weder gebaut noch von der Webanwendung ausgeführt.

```mermaid
flowchart LR
  Inputs["Java-Musterdaten oder lokale TXT-Dateien"] --> UI["React-Oberfläche"]
  UI --> Solver["TypeScript-Solver"]
  Solver --> Results["Ergebnisansicht"]
  Results --> CSV["CSV-Bericht"]
  UI <--> Memory["Browser-Arbeitsspeicher"]

  Main["Branch main"] --> Actions["GitHub Actions<br/>Lint · Typecheck · Tests · Build"]
  Actions --> Build["Vite-Produktionsbuild"]
  Build --> DeployBranch["Branch gh-pages"]
  DeployBranch --> Pages["GitHub Pages"]
  Pages --> UI

  Java["Archivierte Java-Referenzausgaben"] --> Regression["Vitest-Regressionstest"]
  Solver --> Regression
```

GitHub Pages liefert die statischen Dateien aus. Import, Berechnung und Ergebnisanzeige laufen im Browser; Messdateien werden nicht an einen Anwendungsserver übertragen.

<details>
<summary><strong>Projektstruktur</strong></summary>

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
app.js                        UI, Import, Beispiele und CSV-Export
styles.css                    Responsives Anwendungsdesign
Dockerfile                    Build- und Nginx-Laufzeitimage
compose.yaml                  Lokaler Compose-Dienst
nginx.conf                    Statische Auslieferung und Sicherheitsheader
docs/                         Sphinx-Quellen und Screenshots
```

</details>

## Fachliche Grenzen

- Keine Selbstkalibrierung, Verzeichnungsparameter oder zusätzlichen inneren Orientierungsparameter
- Keine individuellen Gewichte, Beobachtungskovarianzen oder robusten Schätzer
- Passpunkte und Kamerakonstante werden als Festwerte behandelt
- Keine serverseitige Speicherung; importierte Daten verbleiben im Browserarbeitsspeicher
- Strukturelle Validierung ersetzt keine fachliche Prüfung der Quelldaten, des Datums oder der Messgeometrie

Für reale Messkampagnen sind Einheiten, Winkelkonvention, Koordinatenbezug, Festpunktdatum, Beobachtungsqualität und Ausgleichungsergebnisse unabhängig zu prüfen.

## Fachliche Referenzen

1. Bill Triggs, Philip McLauchlan, Richard Hartley und Andrew Fitzgibbon. [Bundle Adjustment — A Modern Synthesis](https://doi.org/10.1007/3-540-44480-7_21).
2. Pix4D. [Image acquisition planning](https://support.pix4d.com/hc/en-us/articles/202557459). Allgemeine Hinweise zur Bildüberdeckung, keine projektspezifischen Messwerte.
3. Java-Referenzdaten: [`Muster/`](Muster/), [`Ergebnisse/`](Ergebnisse/) und [`legacy/`](legacy/).

## Lizenz

Der Quellcode wird unter der [Apache License 2.0](LICENSE) veröffentlicht. Sie erlaubt Nutzung, Änderung und Weitergabe unter den Bedingungen des Lizenztexts. Der vollständige Lizenztext liegt in [`LICENSE`](LICENSE).
