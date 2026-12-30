Mathematisches Modell
=====================

Notation und Dimensionen
------------------------

Es seien ``n`` die Zahl der Bilder, ``u`` die Zahl der Übertragungspunkte,
``p`` die Zahl der Festpasspunkte und ``m`` die Zahl der
Bildpunktmessungen. Jede Messung liefert eine x- und eine y-Koordinate.

.. list-table::
   :header-rows: 1
   :widths: 29 43 28

   * - Größe
     - Definition
     - Dimension
   * - Beobachtungsvektor
     - Zwei gemessene Bildkoordinaten je Messung
     - ``2m × 1``
   * - Unbekanntenvektor
     - Sechs Orientierungsparameter je Bild, drei Koordinaten je
       Übertragungspunkt
     - ``q = 6n + 3u``
   * - Redundanzgrad
     - Skalarbeobachtungen minus Unbekannte
     - ``r = 2m − q``
   * - Designmatrix ``A``
     - Ableitungen der projizierten Bildkoordinaten nach den Unbekannten
     - ``2m × q``
   * - Gewichtsmatrix ``P``
     - Gleiche Einheitsgewichte
     - ``2m × 2m``
   * - Normalmatrix ``N``
     - ``Aᵀ P A`` als Modellgröße
     - ``q × q``
   * - Parameterkorrektur ``δx``
     - Korrekturen für einen Linearisierungsschritt
     - ``q × 1``

Ein positiver Redundanzgrad ist notwendig, aber allein nicht hinreichend:
Zusätzlich muss ``A`` vollen Spaltenrang besitzen.

Unbekannte und Festwerte
------------------------

Der Unbekanntenvektor ist nach Bildern und danach nach Übertragungspunkten
geordnet:

.. math::

   \boldsymbol{x} =
   [X_{0,1},Y_{0,1},Z_{0,1},\kappa_1,\phi_1,\omega_1,\ldots,
   X_{0,n},Y_{0,n},Z_{0,n},\kappa_n,\phi_n,\omega_n,
   X_1,Y_1,Z_1,\ldots,X_u,Y_u,Z_u]^\mathsf{T}

Die sechs Größen je Bild sind die äußere Orientierung. Die drei Größen je
Übertragungspunkt sind dessen Objektkoordinaten. Passpunktkoordinaten werden
als Festwerte verwendet und gehen nicht in ``q`` ein. Die
Kamerakonstante ``c_i`` ist ebenfalls je Bild ein Festwert und keine
Unbekannte. Sie kann in der Eingabe je Bild angegeben werden.

Dateikoordinaten und Objektkoordinaten werden in Metern geführt;
Bildkoordinaten und Kamerakonstante in Millimetern. Importwinkel liegen in
Grad vor und werden vor dem Rechnen nach Radiant konvertiert. Ergebnisse
weisen Winkel in Grad aus.

Kollinearitätsmodell
--------------------

Für einen Objektpunkt ``(X, Y, Z)`` und ein Projektionszentrum
``(X₀, Y₀, Z₀)`` definiert der Solver:

.. math::

   \Delta X = X-X_0,\qquad
   \Delta Y = Y-Y_0,\qquad
   \Delta Z = Z-Z_0

Mit ``cκ = cos(κ)``, ``sκ = sin(κ)`` und analog für ``φ`` und ``ω``:

.. math::

   R = c_\kappa c_\phi \Delta X
       + (c_\kappa s_\phi s_\omega + s_\kappa c_\omega)\Delta Y
       + (-c_\kappa s_\phi c_\omega + s_\kappa s_\omega)\Delta Z

   S = -s_\kappa c_\phi \Delta X
       + (-s_\kappa s_\phi s_\omega + c_\kappa c_\omega)\Delta Y
       + (s_\kappa s_\phi c_\omega + c_\kappa s_\omega)\Delta Z

   T = s_\phi \Delta X - c_\phi s_\omega \Delta Y
       + c_\phi c_\omega \Delta Z

   x' = c_i \frac{R}{T},\qquad
   y' = c_i \frac{S}{T}

Die Rotationskonvention und Vorzeichen folgen ``predict`` in
``src/solver.ts`` sowie der Java-Referenz. Im Musterdatensatz beträgt die
Kamerakonstante ``−120.013 mm``. Der Solver prüft, dass ``T`` endlich ist und
``|T| ≥ 10⁻¹²``; er prüft nicht die fachliche Eignung des Koordinatensystems
oder die Qualität der Orientierung.

Linearisierung und Ausgleichung
-------------------------------

Für den aktuellen Näherungsvektor ``x₀`` sei ``f(x₀)`` der Vektor der
projizierten Bildkoordinaten und ``l_gem`` der Vektor der gemessenen
Bildkoordinaten. Der Widerspruch lautet:

.. math::

   \boldsymbol{w} = \boldsymbol{l}_{gem} - \boldsymbol{f}(\boldsymbol{x}_0)

Die Jacobi-Matrix ``A`` enthält die partiellen Ableitungen von ``f`` nach
``x``. Der linearisierte Schritt bestimmt ``δx`` durch:

.. math::

   A\,\delta\boldsymbol{x} \approx \boldsymbol{w}

   P = I,\qquad
   \min_{\delta\boldsymbol{x}}
   \left\|A\,\delta\boldsymbol{x}-\boldsymbol{w}\right\|_2^2

In der klassischen Normalgleichungsdarstellung entspricht dies:

.. math::

   N = A^\mathsf{T} P A,\qquad
   \boldsymbol{h}=A^\mathsf{T}P\boldsymbol{w},\qquad
   N\,\delta\boldsymbol{x}=\boldsymbol{h}

Diese Darstellung beschreibt das Modell. Der TypeScript-Solver bildet
``N`` nicht explizit, sondern löst das Least-Squares-Problem mit QR.

Alle skalaren Bildkoordinaten erhalten dasselbe Einheitsgewicht. Individuelle
Varianzen, Kovarianzen und Korrelationen sind nicht Bestandteil des Modells.
Nach dem Update ``x₁ = x₀ + δx`` berechnet der Solver die Bildraumresiduen aus
den aktualisierten Projektionen. Mit ``r = 2m − q`` lautet die
a-posteriori-Standardabweichung:

.. math::

   \sigma_0 =
   \sqrt{\frac{\sum_{i=1}^{2m}
   (l_{gem,i}-f_i(x_1))^2}{r}}

Da die Bildkoordinaten in Millimetern und ``P = I`` angesetzt werden, hat
``σ₀`` die Einheit Millimeter.

Referenzdimensionen
-------------------

Für Beispiel 1 gilt ``n = 5``, ``p = 5``, ``u = 8`` und ``m = 35``:

.. list-table::
   :header-rows: 1
   :widths: 40 30 30

   * - Größe
     - Rechnung
     - Ergebnis
   * - Skalarbeobachtungen
     - ``2 × 35``
     - 70
   * - Unbekannte
     - ``6 × 5 + 3 × 8``
     - 54
   * - Redundanzgrad
     - ``70 − 54``
     - 16
   * - Designmatrix
     - ``70 × 54``
     - 3 780 Elemente
   * - Modellnormalmatrix
     - ``54 × 54``
     - 2 916 Elemente
