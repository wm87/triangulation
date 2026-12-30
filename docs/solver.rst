Solver und numerische Umsetzung
===============================

Schnittstelle
-------------

``solveBundleAdjustment`` aus ``src/solver.ts`` nimmt ein
``BundleAdjustmentInput`` aus ``src/domain.ts`` entgegen und liefert ein
``BundleAdjustmentResult``. Das Eingabeobjekt enthält Kameras,
Festpasspunkte, Übertragungspunkte und Bildpunktmessungen. Die Funktion
verändert das Eingabeobjekt nicht; sie baut einen separaten
Parametervektor auf.

Die Lösung läuft synchron im Browser-Hauptthread. Für die Beispiele und
Netze, die in diesem Projekt getestet werden, ist keine serverseitige
Berechnung erforderlich. Große Netze können die Oberfläche während der
Berechnung blockieren; ein Worker, eine sparse QR-Zerlegung und ein
Performance-Limit für Dateigrößen sind nicht implementiert.

Validierung
-----------

Vor der Lösung prüft der Solver:

* dass Bilder, Festpasspunkte, Übertragungspunkte und Messungen vorhanden
  sind;
* dass ``2m > q`` gilt;
* dass Bild- und Punktkennungen innerhalb ihrer Gruppen eindeutige Ganzzahlen
  sind;
* dass Bildnummern lückenlos bei 1 beginnen;
* dass Passpunktnummern zwischen 1 und 999 und
  Übertragungspunktnummern ab 1000 liegen;
* dass jede Messung ein vorhandenes Bild und einen definierten Punkt
  referenziert;
* dass jeder definierte Pass- und Übertragungspunkt mindestens einmal
  gemessen wurde;
* dass Projektionsnenner und Zielfunktion numerisch endlich und gültig sind.

Die Gleichungszahlprüfung ersetzt keine Rangprüfung. Einen unbeobachtbaren
Parameterblock oder ein rangdefizientes Netz erkennt die QR-Lösung anhand der
Designmatrix. Die Prüfung belegt keine fachliche Qualität der Messungen oder
der Netzanlage.

Numerische Linearisierung
-------------------------

Der Solver wertet für jeden Parameter die Projektionsfunktion beidseitig um
den aktuellen Wert aus. Für Spalte ``j`` der Designmatrix gilt:

.. math::

   A_{ij} \approx
   \frac{f_i(x+h_j e_j)-f_i(x-h_j e_j)}{2h_j}

Die festen Schrittweiten sind:

.. list-table::
   :header-rows: 1
   :widths: 38 31 31

   * - Parametertyp
     - Schrittweite
     - Einheit
   * - Kamera- und Objektkoordinaten
     - ``10⁻³``
     - m
   * - Winkel ``κ``, ``φ``, ``ω``
     - ``10⁻⁶``
     - rad

Die Routine unterscheidet Winkel anhand ihrer Position im je sechs
Parameter umfassenden Kamerablock.

Least Squares und Rangprüfung
-----------------------------

Die Lösung von ``A δx ≈ w`` verwendet eine spaltennormierte,
spaltenpivotierte Householder-QR-Zerlegung:

#. Jede Spalte wird durch ihre euklidische Norm skaliert.
#. In jedem Pivot-Schritt wird die verbleibende Spalte mit der größten
   Restnorm gewählt.
#. Householder-Reflektoren überführen die Matrix in obere Dreiecksform.
#. Das transformierte obere Dreieckssystem wird rückwärts gelöst.
#. Pivotpermutation und Spaltenskalierung werden beim Rücktransformieren der
   Parameterkorrektur berücksichtigt.

Eine Spalte mit Norm null oder eine Pivotnorm, die höchstens
``10⁻¹²`` der ersten Pivotnorm beträgt, wird als rangdefizient verworfen.
Diese relative Schwelle ist ein numerisches Abbruchkriterium, keine
geodätische Qualitätsgrenze und kein ausgewiesener Konditionszahltest.

Iterationssteuerung
-------------------

Jeder Iterationsschritt folgt diesem Ablauf:

#. Projektionen und Widersprüche am aktuellen Parametersatz berechnen.
#. Designmatrix durch zentrale Differenzen aufbauen.
#. Parameterkorrektur mit der QR-Zerlegung bestimmen.
#. Kandidatenparameter bilden und deren Projektionen sowie ``σ₀`` berechnen.
#. Ab dem zweiten Kandidaten einen Anstieg von ``σ₀`` gegenüber dem zuletzt
   akzeptierten Kandidaten verwerfen; der vorherige Parametersatz bleibt
   erhalten.
#. Einen nicht verworfenen Kandidaten übernehmen.
#. Bei einer relativen Änderung von ``σ₀`` von höchstens ``2 × 10⁻⁵``
   beenden; andernfalls fortfahren.

Der erste Kandidat hat noch keinen Vorgänger für den Vergleich. Die
ausgewiesene Iterationszahl zählt übernommene Schritte, die nicht bereits das
Konvergenzkriterium erfüllen. Der abschließende konvergente Kandidat wird
übernommen, aber nicht zusätzlich gezählt. Werden 50 nicht konvergente
Schritte erreicht, liefert der Solver einen Fehler. Ein wegen steigendem
``σ₀`` verworfener Kandidat führt dagegen zum Abbruch mit dem letzten
akzeptierten Parametersatz.

Unsicherheiten und Rundung
--------------------------

Nach der Iteration linearisiert der Solver am akzeptierten Parametersatz
erneut. Aus dem oberen Dreieck ``R`` werden die Diagonalelemente der
Kovarianzinformation berechnet; Pivotpermutation und Spaltenskalierung werden
zurückgeführt. Für Parameter ``j`` gilt:

.. math::

   s_j = \sigma_0 \sqrt{C_{jj}}

Es werden Standardabweichungen, aber keine Parameterkorrelationen
ausgegeben. Die zurückgegebenen Orientierungs- und Punktwerte sowie ihre
Standardabweichungen sind bereits gerundet: Koordinaten auf drei und Winkel
auf acht signifikante Stellen. Angepasste Bildkoordinaten werden auf drei
signifikante Stellen gerundet. ``σ₀`` bleibt im Ergebnisobjekt ungerundet;
die Oberfläche formatiert es für die Anzeige.

Fehler und Grenzen
------------------

Validierungs-, Projektions-, Rang- und Konvergenzfehler werden als
``Error`` ausgelöst. Die Oberfläche fängt diese Berechnungsfehler ab und
zeigt ihren Text als Fehlermeldung. Der Solver implementiert keine
robusten Schätzer, individuelle Gewichte, Beobachtungskovarianzen,
Selbstkalibrierung, Objektivverzeichnung oder Schätzung der Kamerakonstante.

Quellcode und Test
------------------

* Eingabe- und Ergebnistypen: ``src/domain.ts``
* Projektion, Linearisierung und Lösung: ``src/solver.ts``
* Java-Referenz- und Validierungstest: ``tests/solver.test.ts``
