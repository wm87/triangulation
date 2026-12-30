Ergebnisse und Validierung
==========================

Ergebnisumfang
--------------

Ein erfolgreicher Lauf liefert:

* äußere Orientierung je Bild: ``X₀``, ``Y₀``, ``Z₀``, ``κ``, ``φ`` und
  ``ω``;
* Standardabweichungen dieser sechs Parameter;
* ausgeglichene Koordinaten und Standardabweichungen je Übertragungspunkt;
* projizierte Bildkoordinaten je Bildpunktmessung;
* ``σ₀`` und die vom Solver ausgewiesene Iterationszahl.

Passpunktkoordinaten und Kamerakonstanten bleiben Festwerte. Für Beispiel 1
umfasst das Resultat 30 Orientierungs- und 24 Objektkoordinaten unbekannter
Größen. Die Oberflächenansicht zeigt die Matrixdimensionen und stellt die
Passpunkte separat als Festwerte dar.

CSV-Bericht
-----------

Der Download ``bba_ausgleichungsbericht.csv`` enthält Abschnitte für:

* Matrixdimensionen von ``A``, ``P``, ``N`` und ``δx``;
* Eingabebeobachtungen und ihre Punktart;
* äußere Orientierungen samt Kamerakonstante und
  Orientierungsstandardabweichungen;
* ausgeglichene Übertragungspunkte samt Standardabweichungen;
* angepasste Bildmesswerte;
* Passpunktkoordinaten als Festwerte.

Die CSV-Datei enthält die Matrixdimensionen, nicht die Matrixelemente. Sie
enthält außerdem weder die vollständigen Kovarianzmatrizen noch einen
separaten Zahlenwert für ``σ₀`` oder die Iterationszahl. Numerische
Ergebnisfelder stammen aus den bereits gerundeten Ergebnisarrays. Der Export
verwendet Semikolon als Feldtrenner, CRLF-Zeilenenden und UTF-8 mit BOM.
Dezimalwerte werden als JavaScript-Zahlstrings mit Dezimalpunkt geschrieben.

Nach einer Eingabeänderung markiert die Oberfläche alte Berechnungsergebnisse
als veraltet. Ein dann erzeugter CSV-Bericht kennzeichnet den Ergebnisabschnitt
als ``Veralteter Lauf``. Für einen Bericht zu den aktuellen Eingaben muss
zuerst erneut gerechnet werden.

Java-Referenzvergleich
----------------------

``tests/solver.test.ts`` liest Eingaben aus ``Muster/`` und gespeicherte
Ausgaben aus ``Ergebnisse/``. Der Test vergleicht:

* äußere Orientierungen;
* Übertragungspunktkoordinaten;
* angepasste Bildmessungen;
* Standardabweichungen der Orientierungen und Übertragungspunkte;
* ``σ₀`` und Iterationszahl.

Die Java-Referenztabellen sind dezimal gerundet. Der Test berücksichtigt die
gedruckte Stellenzahl; für Standardabweichungen gilt zusätzlich eine relative
Toleranz von ``10⁻⁶``. ``σ₀`` wird mit der festgelegten numerischen
Jest-Toleranz verglichen, die Iterationszahl exakt. Der Java-Rechenkern bildet
Normalgleichungen; der TypeScript-Solver verwendet QR. Der Test belegt die
Übereinstimmung für diesen gespeicherten Datensatz, nicht für beliebige
externe Daten oder Messkampagnen.

Der archivierte Java-Desktopstand unter
``legacy/java/com/htw/Triangulation/`` wird vom Test weder kompiliert noch
ausgeführt. Geprüft wird ausschließlich gegen die eingecheckten
Referenzdateien.

Referenzkennzahlen für Beispiel 1
---------------------------------

.. list-table::
   :header-rows: 1
   :widths: 45 25 30

   * - Kennzahl
     - Wert
     - Einheit oder Bedeutung
   * - Bildpunktmessungen
     - 35
     - Messpaare
   * - Skalarbeobachtungen
     - 70
     - Bildkoordinaten
   * - Unbekannte
     - 54
     - ``6 × 5 + 3 × 8``
   * - Redundanzgrad
     - 16
     - ``70 − 54``
   * - A-posteriori-Standardabweichung
     - ``0.0002556916024381353``
     - mm
   * - Ausgewiesene Iterationen
     - 2
     - Browser- und Java-Referenz

Testumfang
----------

Die aktuelle Solver-Testdatei enthält einen Test für ein leeres Projekt,
einen Test für ein unterbestimmtes Netz und einen Regressionstest gegen die
Java-Referenztabellen. Diese Tests decken nicht jede Import-, UI-,
Rangdefizienz- oder Konvergenzvariante ab.

Gültigkeitsbereich
------------------

Der Parser und Solver prüfen strukturelle und numerische Voraussetzungen. Sie
prüfen nicht unabhängig:

* Koordinatenreferenzsystem, Datum oder geodätischen Bezug;
* fachliche Identität und Genauigkeit der Passpunkte;
* Qualität, Unabhängigkeit oder grobe Fehler der Messungen;
* Eignung der Bildüberdeckung und räumlichen Punktverteilung;
* die Zulässigkeit der Ergebnisse für einen konkreten Produktionszweck.

Das Modell verwendet ``P = I``, fehlerfreie Passpunktkoordinaten und feste
Kamerakonstanten. Nicht implementiert sind individuelle Gewichte,
Beobachtungskovarianzen, robuste Schätzer, Selbstkalibrierung und
Verzeichnungsparameter. ``σ₀`` und die ausgegebenen Standardabweichungen sind
Ergebnisse dieses Modells; sie ersetzen keine unabhängige fachliche Prüfung.
