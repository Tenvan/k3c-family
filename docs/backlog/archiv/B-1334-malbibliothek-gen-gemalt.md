# B-1334 · Malbibliothek erzeugt alle gemalten Blätter des Spiels aus Code

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** GM2
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die von Ralf gewählten Vorbilder (Vorschau S1 bis S3) entstanden mit Wegwerf-Code unter `.work/`. Das Spiel braucht daraus Einzelbilder ohne fertiges Licht.

## Ziel

`task gen:gemalt` malt alle Blätter des gemalten Looks reproduzierbar aus Code nach `public/grafik/gemalt/`.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Claude und seine Maler liefern die Blätter.

## Anforderungen

- Werkzeug `tools/paint/` (bun): Bibliothek `core/` (Pinselstriche, Formen, Normalen, Rauschen) und je Gruppe ein Ordner unter `assets/`.
- Je Stück ein Ordner mit `manifest.json` (Bewegungen, Bildraster, Fußpunkt, Weg je Umlauf, Merkpunkte) und PNG für Farbe, Normalen und Glut; nicht eingecheckt.
- Ein Schlüssel über die Quellen überspringt Unverändertes; Stücke entstehen parallel.
- `task build` und `task rust:run` rufen es auf, die CI hält die Bilder in einem Cache, `check:diff` malt nicht.

## Nicht-Ziele

Bearbeiten von Bildern von Hand; Abbau des Papierschnitt-Renderers.

## Regeln und Einschränkungen

Kein `Math.random`, kein Datum: gleicher Code, gleiches Bild. Entscheidung 015. Datei höchstens 400, Funktion höchstens 60 Zeilen. Keine neue Abhängigkeit, kein `unsafe`.

- **Bereich:** `tools/paint/**`, `tools/Taskfile.yml`, `rust/Taskfile.yml`, `.github/workflows/ci.yml`, `tools/checkdiff/**`, `tools/rustpaket/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** L
- **Sperre:** taskfile

## Beispiele

Nach einer Änderung am König malt `task gen:gemalt` nur die Gruppe des Königs neu.

## Ausnahme- und Fehlerfälle

Abbruch mitten im Malen: Es liegt nie ein halbes Stück im Zielordner. Ein Stück schlägt fehl: Die übrigen entstehen, der Lauf endet mit Fehler.

## Akzeptanzkriterien

- **AC-01** Test: Dasselbe Stück zweimal gemalt ist bitgleich.
- **AC-02** Test: Der Schlüssel ändert sich nur für die Gruppe mit geänderter Quelle.
- **AC-03** Test: Zusätze (`lauf+last`) haben dieselbe Bildzahl wie ihre Bewegung, Kennungen sind eindeutig.
- **AC-04** `task gen:gemalt` läuft ohne Fehler durch; ein zweiter Lauf malt nichts.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
