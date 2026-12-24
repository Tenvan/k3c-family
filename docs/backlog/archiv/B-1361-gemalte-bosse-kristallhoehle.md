# B-1361 · Miniboss und Endboss der Kristallhöhle sind gemalt

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der Miniboss der Kristallhöhle ist Papierschnitt, der Endboss hat teils gar kein eigenes Blatt.

## Ziel

Splitter-Titan und Kristallherz-Wächter stehen gemalt im Spiel und überragen den König.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Splitter-Titan: alle Bewegungen und seine Fähigkeit.
- Kristallherz-Wächter: `idle`, `angriff`, `death` und `ruf` für das Beschwören.
- Maßstab 30 statt 45,3 Punkte je Unit, wenn das Budget es verlangt.

## Nicht-Ziele

Neue Fähigkeiten oder Werte.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/foes-crystal/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Kristallherz-Wächter beschwört Gegner: Die Bewegung `ruf` läuft.

## Ausnahme- und Fehlerfälle

Blatt fehlt: Der Ersatz bleibt sichtbar.

## Akzeptanzkriterien

- **AC-01** Test: Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen.
- **AC-02** Test: Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB.
- **AC-03** Test: Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest.
- **AC-04** Beobachtung: Beide Bosse stehen in der Vorschau neben dem König.

## Offene Fragen

keine

## Notizen

Darf schon vor TI1 beginnen (nur neuer Ordner). Größen (`data/sizes.json`) und `treffer` im Manifest folgen nach TI1.5; nach `main` erst mit TI1, weil jedes neue Blatt sonst beim Start geladen wird. Ein Wesen kostet 290 bis 610 Zeilen Malcode.
