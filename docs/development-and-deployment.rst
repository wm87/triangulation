Entwicklung und Deployment
==========================

Voraussetzungen
---------------

.. list-table::
   :header-rows: 1
   :widths: 32 68

   * - Werkzeug
     - Anforderung
   * - Node.js
     - ``>= 22.12.0``; CI verwendet Node.js 26, der Container-Build
       ``26.15.1-alpine3.25``.
   * - npm
     - ``>= 10.0.0``
   * - Python
     - Für Sphinx; die CI verwendet Python 3.15.
   * - Docker
     - Docker Engine oder Docker Desktop mit Docker Compose für den
       Containerbetrieb.

Die Java-Laufzeit ist für Entwicklung und Ausführung der Webanwendung nicht
erforderlich. Die Java-Quellen werden als Referenzmaterial verwendet.

Lokale Webentwicklung
---------------------

Im Projektstamm unter PowerShell:

.. code-block:: powershell

   npm ci
   npm run dev

Der Vite-Server bindet standardmäßig an ``0.0.0.0:5173``. ``strictPort`` ist
aktiviert; ist Port 5173 belegt, schlägt der Start fehl, statt still auf einen
anderen Port auszuweichen.

Qualitätsprüfungen und Build:

.. code-block:: powershell

   npm run lint
   npm run typecheck
   npm test
   npm run build
   npm run preview

``npm run build`` führt zuerst den TypeScript-Typecheck und danach den
Vite-Produktionsbuild aus. ``npm run preview`` startet eine lokale Vorschau
des erzeugten ``dist/``-Verzeichnisses; auch dafür ist ``strictPort``
aktiviert.

Sphinx-Dokumentation
--------------------

Die HTML-Dokumentation verwendet Sphinx mit dem Theme
``sphinx_rtd_theme``. Aus dem Projektstamm:

.. code-block:: powershell

   python -m venv .venv
   .venv\Scripts\Activate.ps1
   python -m pip install -r docs\requirements.txt
   python -m sphinx -W --keep-going -b html docs docs\_build\html

Der Einstieg ist ``docs\_build\html\index.html``. ``-W`` behandelt
Dokumentationswarnungen als Fehler; ``--keep-going`` sammelt nach Möglichkeit
weitere Fehler im selben Lauf. Der Ordner ``docs/_build/`` enthält generierte
Dateien und ist nicht Teil der Quelldokumentation.

Containerbetrieb
----------------

.. code-block:: powershell

   docker compose up --build -d
   docker compose ps
   docker compose logs -f web
   docker compose down

Compose bindet ``127.0.0.1:8001`` auf den Containerport 80. Das Dockerfile
verwendet einen mehrstufigen Build: Node.js 26.15.1 Alpine 3.25 installiert
Abhängigkeiten und erstellt ``dist/``; Nginx 1.31.11 Alpine 3.24 liefert die
statischen Dateien aus. Der Laufzeitcontainer enthält weder Node.js noch
Java.

Nginx setzt ``X-Content-Type-Options``, ``Referrer-Policy`` und eine
Content-Security-Policy. Der Container besitzt einen HTTP-Healthcheck.
Statische Dateien unter ``/assets/`` werden mit langfristigem immutable
Cache-Control ausgeliefert; übrige Pfade fallen auf ``index.html`` zurück.

GitHub-Pages-Veröffentlichung
-----------------------------

Der Workflow ``.github/workflows/pages.yml`` veröffentlicht den
Vite-Produktionsbuild bei Pushes auf ``main`` und manuell über
``workflow_dispatch``. Vor der Veröffentlichung laufen Lint, Typecheck,
Vitest und der Produktionsbuild. Vite erhält für das Projektverzeichnis
``/triangulation/`` die entsprechende Asset-Basis. Der Workflow überträgt
nur ``dist/`` in den Branch ``gh-pages``. Einmalig muss in den
Repository-Einstellungen unter **Settings → Pages → Build and deployment**
die Quelle **Deploy from a branch**, Branch ``gh-pages`` und Verzeichnis
``/(root)`` ausgewählt werden. Die öffentliche URL lautet danach
``https://wm87.github.io/triangulation/``.

Continuous Integration
----------------------

Der Workflow ``.github/workflows/ci.yml`` wird bei Pushes und Pull Requests
ausgeführt. Er installiert Node.js 26 und Python 3.15 und führt folgende
Schritte aus:

#. ``npm ci``;
#. ESLint, TypeScript-Typecheck und Vitest;
#. Produktionsbuild mit Vite;
#. Installation von ``docs/requirements.txt`` und strikter Sphinx-Build;
#. Compose-Konfigurationsprüfung und Docker-Build.

Die Python-Dokumentationsabhängigkeiten sind in ``docs/requirements.txt``
getrennt von den npm-Abhängigkeiten festgehalten.

Fehlerbehebung
--------------

.. list-table::
   :header-rows: 1
   :widths: 31 69

   * - Symptom
     - Prüfung oder Maßnahme
   * - Vite meldet belegten Port 5173
     - Lokalen Prozess auf diesem Port beenden oder ``vite.config.ts``
       kontrolliert anpassen; ``strictPort`` verhindert automatischen
       Portwechsel.
   * - Import wird abgewiesen
     - Dateiendung, Spaltenzahl, Zahlenformat, Leerzeichen und leere
       Datensatzzeilen prüfen. Tabulatoren und Kopfzeilen sind nicht erlaubt.
   * - Berechnung meldet zu wenige Gleichungen
     - Prüfen, ob ``2m > 6n + 3u`` gilt und alle Datensätze der vier Rollen
       geladen wurden.
   * - Designmatrix wird als rangdefizient gemeldet
     - Bildüberdeckung, Punktverteilung, Festpunkte und
       Bildpunktzuordnungen prüfen. Die Fehlermeldung ist kein automatischer
       Vorschlag für eine konkrete Datenkorrektur.
   * - Sphinx-Modul fehlt
     - Virtuelle Umgebung aktivieren und
       ``python -m pip install -r docs\requirements.txt`` ausführen.
   * - Änderungen im Container sind nicht sichtbar
     - Mit ``docker compose up --build -d`` neu bauen und anschließend den
       Browser neu laden.
