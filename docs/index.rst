Technische Dokumentation
========================

Photogrammetrische Bündelblockausgleichung

Diese Referenz beschreibt die implementierte Browseranwendung, ihr
Eingabeformat, das mathematische Modell, die numerische Lösung und die
verifizierten Grenzen. Aussagen zu Laufzeitverhalten und Ergebnissen beziehen
sich auf den Quellstand dieses Projekts, nicht auf beliebige
Bündelblockausgleichungen.

.. note::

   Die Anwendung ist ein nachvollziehbares Lehr- und Referenzsystem. Sie
   behandelt Passpunkte und Kamerakonstanten als fehlerfreie Festwerte und
   gewichtet alle Bildkoordinaten gleich. Eine erfolgreiche Berechnung ist
   daher kein unabhängiger Nachweis geodätischer Genauigkeit.

Inhalt
------

.. toctree::
   :maxdepth: 1

   system-overview
   mathematical-model
   solver
   input-data
   results-and-validation
   development-and-deployment
