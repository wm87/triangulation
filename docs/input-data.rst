Eingabedaten und Importvertrag
==============================

Dateien und Spalten
-------------------

Die Oberfläche weist jede ausgewählte TXT-Datei einer Datenrolle zu. Der
ausgewählte Dateiname muss nicht dem unten genannten Beispielnamen
entsprechen; maßgeblich sind Dateiendung, Spaltenzahl und die Rolle, über die
die Datei geladen wird.

.. list-table::
   :header-rows: 1
   :widths: 20 57 23

   * - Rolle und Beispielname
     - Spalten in exakter Reihenfolge
     - Einheiten
   * - Bilder, ``Bilder.txt``
     - Bildnummer, ``X₀``, ``Y₀``, ``Z₀``, ``κ``, ``φ``, ``ω``, ``c``
     - Koordinaten m, Winkel Grad, ``c`` mm
   * - Passpunkte, ``PassPunkte.txt``
     - Punktnummer, ``X``, ``Y``, ``Z``
     - m
   * - Übertragungspunkte, ``UPunkte.txt``
     - Punktnummer, Näherungswert ``X``, ``Y``, ``Z``
     - m
   * - Bildmessungen, ``Bildkoordinaten.txt``
     - Bildnummer, Punktnummer, ``x``, ``y``
     - ``x`` und ``y`` in mm

Jede Zeile enthält genau acht numerische Werte für ein Bild und genau vier
Werte für jede der übrigen Rollen. Die Mustereingaben liegen im Ordner
``Muster/``.

Textsyntax
----------

Der Importer in ``app.js`` setzt diese Regeln um:

* Die ausgewählte Datei muss mit ``.txt`` enden; die Endungsprüfung ignoriert
  Groß- und Kleinschreibung.
* Werte werden durch ein oder mehrere gewöhnliche Leerzeichen getrennt.
  Tabulatoren sind kein gültiger Feldtrenner.
* Führende und abschließende Leerzeichen einer Zeile werden entfernt.
* Kopfzeilen, Kommentare und leere Datensatzzeilen sind unzulässig.
* Eine einzelne abschließende Zeilenumbruchsequenz ist zulässig; eine
  zusätzliche Leerzeile wird abgewiesen.
* Dezimalwerte verwenden den Punkt, nicht das deutsche Dezimalkomma.
* Jeder Feldwert muss sich in eine endliche JavaScript-Zahl umwandeln lassen;
  wissenschaftliche Schreibweise wird akzeptiert.
* Fehler nennen den ausgewählten Dateinamen und die Zeilennummer, soweit der
  Fehler einer Zeile zugeordnet werden kann.

Beispielzeile aus ``Bilder.txt``:

.. code-block:: text

   1 4205 3200 800 0 0 0 -120.013

Die Spalten sind Bildnummer, ``X₀``, ``Y₀``, ``Z₀``, ``κ``, ``φ``, ``ω`` und
``c``. Kommentarzeilen sind in Eingabedateien nicht zulässig.

Einheiten und Umrechnung
------------------------

Kamera- und Objektkoordinaten bleiben in Metern. Die Bildmesskoordinaten und
die Kamerakonstante bleiben in Millimetern. Die Winkel ``κ``, ``φ`` und
``ω`` werden beim Import von Grad nach Radiant konvertiert; die in der
Ergebnisansicht ausgegebenen Winkel und Winkelstandardabweichungen werden
wieder in Grad umgerechnet.

Eine Kamerakonstante steht je Bildzeile und wird als Festwert behandelt.
Beispiel 1 verwendet für alle fünf Bilder ``−120.013 mm``. Das Vorzeichen
folgt der Rotations- und Bildkoordinatenkonvention des Java-Referenzdatensatzes.

Kennungen und Netzbedingungen
-----------------------------

.. list-table::
   :header-rows: 1
   :widths: 32 68

   * - Bedingung
     - Prüfung
   * - Bildnummern
     - Eindeutige Ganzzahlen in lückenloser Folge ab 1.
   * - Passpunktnummern
     - Eindeutige Ganzzahlen von 1 bis 999.
   * - Übertragungspunktnummern
     - Eindeutige Ganzzahlen ab 1000; eine fortlaufende Folge ist nicht
       erforderlich.
   * - Messungsreferenzen
     - Jedes Bild und jeder Punkt muss in der zugehörigen Eingaberolle
       definiert sein.
   * - Punktabdeckung
     - Jeder definierte Pass- und Übertragungspunkt muss mindestens einmal
       beobachtet werden.
   * - Gleichungszahl
     - ``2m`` muss größer als ``6n + 3u`` sein.
   * - Rang
     - Die Designmatrix muss numerisch vollen Spaltenrang besitzen.

Die Punktnummernbereiche trennen Pass- und Übertragungspunkte. Doppelte
Messungszeilen werden nicht als Duplikate erkannt. Der Importer validiert
Format und Zahlenwerte; der Solver ergänzt Prüfungen zu IDs, Zuordnungen,
Projektionsnennern und Rang.

Importablauf und Fehlerverhalten
--------------------------------

Die vier Importrollen sind unabhängig auswählbar. Sobald mindestens eine
eigene Datei geladen wurde, verlangt die Oberfläche für den Start einer
Ausgleichung eigene Dateien für alle vier Rollen. Noch nicht importierte
Rollen werden nicht stillschweigend mit Beispieldaten ergänzt.

Ein fehlgeschlagener Import zeigt eine Fehlermeldung; die ungültige Zeile
wird nicht als neue Rolle übernommen. Nach einer erfolgreichen Berechnung
führt ein weiterer Import zur Kennzeichnung der vorhandenen Resultate als
veraltet. Erst eine erneute Berechnung erzeugt Resultate zu den geänderten
Eingaben. Importierte Dateien verbleiben im Browserarbeitsspeicher und
werden nicht serverseitig gespeichert.
