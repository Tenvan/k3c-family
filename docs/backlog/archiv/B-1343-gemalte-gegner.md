# B-1343 · Gemalte Gegner in stimmigen Größen

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** GM4
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Gegner sind noch Papierschnitt. Ralf hat die Entwürfe der Vorschau gelobt und will klare Größenverhältnisse: klein, stärker, Boss, gemessen am Monarchen.

## Ziel

Die Gegner der Oberwelt laufen gemalt, ihre Größe zeigt ihre Stärke.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Ralf entscheidet nach dem Blick in die Vorschau, wann sie ins Spiel kommen.

## Anforderungen

- Gemalte Blätter mit Laufen, Angriff, Treffer und Tod.
- Höhe je Gegner als Vielfaches der Monarchenhöhe, Reihenfolge klein, stärker, Boss.

## Nicht-Ziele

Gegner anderer Welten, Werte und Verhalten.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung.

- **Bereich:** `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-data/**`, `data/paper.json`, `tools/paint/assets/foes/**`
- **Abhängig von:** B-1342
- **Braucht 🧑:** Freigabe
- **Größe:** M
- **Sperre:** –

## Beispiele

Gierling hüfthoch zum König, Goblin brusthoch, Troll deutlich über ihm.

## Ausnahme- und Fehlerfälle

Ein Blatt fehlt: das Papierbild.

## Akzeptanzkriterien

- **AC-01** Test: Größen steigen von klein über stärker zu Boss.
- **AC-02** Test: Jeder Gegner der Oberwelt hat Blätter für Laufen, Angriff, Treffer und Tod.
- **AC-03** Beobachtung: Die Gegner stehen in der Vorschau nebeneinander, mit dem König als Maß.

## Offene Fragen

keine

## Notizen

Ralf hat die gemalten Gegner am 2026-12-23 im Spiel gesehen und nichts bemängelt („so passt es jetzt“). Claude nimmt sie darum mit ins Spiel; ein ausdrückliches Ja zu den Gegnern allein gibt es nicht.
