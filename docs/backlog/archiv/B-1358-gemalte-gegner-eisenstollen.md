# B-1358 · Die drei Gegner des Eisenstollens sind gemalt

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

Die Gegner des Eisenstollens sind Papierschnitt und stünden vor gemalter Welt.

## Ziel

Eisenkäfer, Lavaschleim und Feuergeist laufen gemalt, neben dem König als Maß.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- `idle`, `lauf`, `angriff`, `death` mit 12 bis 16 Bildern; beim Feuergeist ist `idle` das Schweben, er greift aus der Ferne an.
- Quellen unter `tools/paint/assets/foes-ironhold/`; `foes/rig.ts`, `keys.ts`, `stage.ts` nur lesen, sonst in den eigenen Ordner kopieren.

## Nicht-Ziele

Werte und Verhalten; Miniboss und Endboss (eigenes Ticket).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/foes-ironhold/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Eisenkäfer greift an: Der Schaden sitzt auf dem gemalten Schlag.

## Ausnahme- und Fehlerfälle

Blatt fehlt: Der Ersatz bleibt sichtbar.

## Akzeptanzkriterien

- **AC-01** Test: Jeder der drei Gegner hat alle Bewegungen.
- **AC-02** Test: Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB.
- **AC-03** Test: Die Größe steigt von klein zu stärker.
- **AC-04** Test: Der Treffermoment steht im Manifest.
- **AC-05** Beobachtung: Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Darf schon vor TI1 beginnen (nur neuer Ordner). Größen (`data/sizes.json`) und `treffer` im Manifest folgen nach TI1.5; nach `main` erst mit TI1, weil jedes neue Blatt sonst beim Start geladen wird. Ein Wesen kostet 290 bis 610 Zeilen Malcode.
