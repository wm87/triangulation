# Java-Legacy-Archiv

Dieses Verzeichnis enthält den früheren Java-Desktopstand des Projekts. Die
Quellen sind als historische Referenz erhalten und nicht Teil der aktiven
Webanwendung.

## Status

- Die aktive Oberfläche basiert auf React und TypeScript.
- Der aktive Solver ist `../src/solver.ts`.
- Docker und CI kompilieren oder starten den Java-Code nicht.
- Der Solver-Regressionstest führt Java nicht aus. Er liest Eingaben aus
  `../Muster/` und vergleicht TypeScript-Ergebnisse mit den gespeicherten
  Referenzwerten in `../Ergebnisse/`.
- Änderungen am TypeScript-Solver werden nicht automatisch in diesen
  Legacy-Stand übertragen.

## Inhalt

Die Quellen liegen unter `java/com/htw/Triangulation/` und behalten die
ursprünglichen Java-Paketnamen:

- `fachlogik/` – frühere Berechnungslogik
- `nutzerschnittstelle/` – frühere Swing-Oberfläche

Das UML-Modell liegt weiterhin unter `../model/Triangulation.uml`. Die
Projektdateien unter `../Muster/` und `../Ergebnisse/` bleiben separat erhalten,
weil der aktuelle Regressionstest sie benötigt.
