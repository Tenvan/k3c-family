# B-1409 · Stillgelegte Tests laufen wieder oder sind entfernt

- **Domäne:** INF
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Dreizehn Tests warten laut Vermerk auf Sprints, die längst erledigt sind: fünf in `props` (RU10), einer in `audio/atlas_tests.rs` (RU17), zwei in `k3c-balance` (RU28, davon einer leer) und fünf in `k3c-sim` (B-1103). Drei weitere in `hud/story_tests.rs` gehören zu B-1102.

## Ziel

Ein stillgelegter Test bedeutet wieder etwas.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Jeder der dreizehn Tests läuft und ist grün, oder er ist mit Grund entfernt.
- Vergleiche mit Go und leere Rümpfe entfallen.

## Nicht-Ziele

Lange Läufe und Messungen (Vermerk `lang`, `Messung`).

## Regeln und Einschränkungen

Klasse A. Findet ein geweckter Test einen Fehler, bekommt der ein eigenes Ticket.

- **Bereich:** `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/audio/atlas_tests.rs`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-sim/src/{building,combat}/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

`plan_nur_sichtbares` läuft mit der heutigen Insel.

## Ausnahme- und Fehlerfälle

keine

## Akzeptanzkriterien

- **AC-01** Suche: Kein Test trägt mehr den Vermerk „wartet auf RU“ oder „Port offen“.
- **AC-02** `cargo test --workspace` ist grün.

## Offene Fragen

keine

## Notizen

–
