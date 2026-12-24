# B-1349 · Die Höhle ist im Spiel gemalt begehbar, mit Licht unter Tage

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`rust/crates/k3c-game/src/props/decor.rs` zeichnet die Decke als schwarze Zacken, Fenster und Fackeln leuchten nur nachts, der Treffermoment steht je Blattname im Code (`actors/painted.rs`).

## Ziel

Ralf reitet aus dem Wald in eine gemalte Höhle mit Lichtbahn und zurück; die Stellen, an denen die vier Wesen-Sprints sonst dieselbe Datei ändern müssten, sind vorbereitet.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Höhle in `data/look.json` gemalt; Licht im Loch folgt der Tageszeit.
- Gemalte Decke ersetzt die Zacken; Wurzeln (`tree`) bleiben Wurzeln.
- Lampen, Fenster und Fackeln unter Tage immer an.
- Treffermoment als `treffer` im Manifest; `OWN` (`actors/gestures.rs`) für die drei Endbosse ohne Papierblatt.
- Zeilen für alle 20 Wesen der Tiefen mit Zielgröße in `data/sizes.json`.
- Paketprüfung kennt die neuen Gruppen; die Vorschau zeigt jede Ebene.

## Nicht-Ziele

Gemalte Gegner der Höhle (TI3).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `data/painted/cave.json`, `data/look.json`, `data/sizes.json`, `rust/crates/k3c-game/src/**`, `rust/crates/k3c-data/src/**`, `tools/paint/**`, `tools/preview/**`, `tools/rustpaket/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Nachts fällt ein Mondstrahl durch das Loch, mittags warmes Licht.

## Ausnahme- und Fehlerfälle

Ein Blatt eines Wesens fehlt noch: Der Ersatz bleibt sichtbar.

## Akzeptanzkriterien

- **AC-01** Test: Der Knoten `tree` in der Höhle bleibt eine Wurzel und wird nicht als Waldbaum gezeichnet.
- **AC-02** Test: Fenster und Fackeln sind unter Tage zu jeder Stunde gleich hell.
- **AC-03** Test: Der Treffermoment jedes Wesens kommt aus dem Manifest.
- **AC-04** Test: Die drei Endbosse ohne Papierblatt sind eingetragen und zeigen ohne Blatt den Ersatz.
- **AC-05** Test: `data/sizes.json` hat für alle 20 Wesen der Tiefen eine Zeile, die Größen steigen von klein über stärker zu Boss.
- **AC-06** Test: Die Paketprüfung verlangt die Gruppe der Höhle.
- **AC-07** Beobachtung: Die Höhle steht zu Tag, Abend und Nacht in der Vorschau.

## Offene Fragen

keine

## Notizen

–
