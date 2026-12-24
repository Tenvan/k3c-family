# GM4.4 · Gemalte Effekte, Lichter, Gegner und Preisschilder

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/4-effekte-und-gegner
- **Abhängig von:** GM4.2
- **Tickets:** B-1342, B-1343
- **Kriterien:** AC-16, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22

## Ziel

Treffer, Marken, Preisschilder und Gegner sind gemalt und leuchten in die Szene.

## Kontext

Ralf hat die gemalten Gegner am 2026-12-23 im Spiel gesehen und nichts bemängelt („so passt es jetzt“). Claude nimmt sie darum mit ins Spiel; ein ausdrückliches Ja zu den Gegnern allein gibt es nicht.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/{fx,actors,props,world}/**`, `rust/crates/k3c-platform/src/backend/scene/**`
- `tools/paint/assets/{effects,foes,things,stronghold}/**`, `data/painted.json`, `**/codemap.md`

## Nicht-Ziele

Werte und Verhalten der Gegner.

## Schritte

1. Effekte und Lampen.
2. Gegnerblätter mit Tod und Größen nach Monarchenhöhe.
3. Preisschilder, Balken und Zeichen.
4. Bilder in die Vorschau.

## Fertig, wenn

- [x] AC-16 bis AC-18, AC-20, AC-21: Tests in `k3c-game` und Vitest `tools/paint` grün.
- [x] AC-19, AC-22: Bilder in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-16, AC-18 geprüft: `fx/{painted,flash}_tests.rs` (ein Kontingent von höchstens drei Blitzen je Sekunde für Zauber, Treffer, Schild und Tod).
- AC-17 geprüft: `k3c-platform/src/backend/scene/gpu_tests.rs`.
- AC-19: Gruppen „Effekte“ und „Zauber im Spiel“ (S242 bis S255).
- AC-20, AC-21 geprüft: Vitest `tools/paint/assets/foes`, `actors/{gestures,fallen}_tests.rs`.
- AC-22: F191, F192.
- Dazu: Preisschilder auf einer Höhe mit einem Namen, gemalte Balken, Risse, Münzhaufen, Schützen auf der Plattform der Türme.
