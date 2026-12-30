Systemübersicht
===============

Laufzeitmodell
--------------

Die Webanwendung ist eine statische Single-Page-Anwendung. Vite bündelt die
Frontend-Dateien; Nginx liefert sie aus. Es gibt keinen API-Server und keine
Datenbank. Eingabedaten, Berechnungsergebnisse und Exportdaten werden im
Arbeitsspeicher der Browserseite gehalten.

.. list-table::
   :header-rows: 1
   :widths: 23 32 45

   * - Komponente
     - Implementierung
     - Verantwortung
   * - Browser-Einstieg
     - ``src/main.tsx``
     - Erzeugt den React-Root für ``#root``.
   * - React-Hülle
     - ``src/App.tsx``
     - Bindet das Markup ein und lädt ``app.js`` dynamisch; zeigt
       Initialisierungsfehler als Statusmeldung.
   * - Anwendungsansicht
     - ``src/legacy-view.html``
     - Statisches Markup für Ablauf, Modell, Beobachtungen und Ergebnisse.
   * - Interaktionslogik
     - ``app.js``
     - Verwaltet Beispieldaten, Dateiimport, Tabellen, Berechnungsaufruf und
       CSV-Export.
   * - Fachliche Typen
     - ``src/domain.ts``
     - Beschreibt Kameras, Objektpunkte, Bildbeobachtungen, Eingaben und
       Resultate.
   * - Numerischer Solver
     - ``src/solver.ts``
     - Validiert das Netz, projiziert Beobachtungen, linearisiert und löst die
       Ausgleichung.
   * - Anwendungsstil
     - ``styles.css``
     - Definiert responsives Layout und Diagrammdarstellung.

Der frühere Java-Desktopstand ist unter
``legacy/java/com/htw/Triangulation/`` archiviert. Er wird weder im
Web-Laufzeitpfad verwendet noch durch den CI-Build kompiliert. Der
Regressionstest führt den Java-Code nicht aus: Er liest die Mustereingaben
aus ``Muster/`` und vergleicht die TypeScript-Ausgabe mit den gespeicherten
Java-Referenzausgaben in ``Ergebnisse/``.

Rechen- und Datenfluss
----------------------

.. code-block:: text

   Beispiel oder vier TXT-Dateien
       -> Zuordnung zu Kamera-, Passpunkt-, Übertragungspunkt- und Messdaten
       -> strukturelle Validierung
       -> solveBundleAdjustment(BundleAdjustmentInput)
       -> BundleAdjustmentResult
       -> Ergebnisansicht und CSV-Bericht

Die vier Dateien werden durch ihre jeweilige Dateiauswahl einer Datenrolle
zugeordnet. Nach einem eigenen Import muss jede der vier Rollen mit einer
eigenen Datei belegt sein, bevor die Berechnung startet. Ein erneuter Import
nach einer Berechnung markiert deren Resultate als veraltet; er berechnet
nicht automatisch neu.

Beispielzustand
---------------

Beispiel 1 liegt als Datenobjekt in ``app.js`` vor und entspricht dem
Java-Musterdatensatz. Es umfasst fünf Bildstationen derselben Kamera, fünf
Passpunkte, acht Übertragungspunkte und 35 Bildpunktmessungen.

Beispiele 2 und 3 werden deterministisch in ``app.js`` erzeugt:

.. list-table::
   :header-rows: 1
   :widths: 14 16 19 24 27

   * - Beispiel
     - Bilder
     - Passpunkte
     - Übertragungspunkte
     - Charakter
   * - 1
     - 5
     - 5
     - 8
     - Java-Referenzdaten
   * - 2
     - 8
     - 8
     - 30
     - Synthetischer Block mit zwei Streifen
   * - 3
     - 12
     - 12
     - 45
     - Synthetischer Block mit drei Streifen und größeren
       Näherungsfehlern

Die synthetischen Beispiele sind keine realen Befliegungen. Ihre
Bildmessabweichungen und Näherungswerte werden reproduzierbar aus
deterministischen Funktionen erzeugt.

Aufnahmegeometrie
-----------------

Eine Bildnummer steht für eine Aufnahme an einem Projektionszentrum; sie steht
nicht für eine zusätzliche physische Kamera. Die Grafik veranschaulicht
aufeinanderfolgende Aufnahmen derselben Kamera. Ein schematischer Rückflug
erzeugt weder zusätzliche Eingabemessungen noch einen zweiten Kamerakörper.
Verbindungslinien in der Grafik kennzeichnen Bildpunktzuordnungen und keine
dreidimensionalen Sehstrahlen.

.. image:: screenshots/overview.png
   :alt: Browseransicht mit Datensatzwahl, Modellkennzahlen und schematischer Aufnahmegeometrie
   :width: 100 %

.. image:: screenshots/reference-results.png
   :alt: Ergebnisansicht des Java-Referenzdatensatzes
   :width: 100 %

Ausführung und Datenschutz
--------------------------

Der Solver wird synchron im Browser-Hauptthread ausgeführt; ein Web Worker
wird nicht verwendet. Die Anwendung sendet keine Projektdateien an einen
Server. Ein Neuladen der Seite verwirft importierte Dateien und
Berechnungsergebnisse, sofern sie nicht zuvor lokal als CSV exportiert wurden.
Der Export wird im Browser als Datei erzeugt.
