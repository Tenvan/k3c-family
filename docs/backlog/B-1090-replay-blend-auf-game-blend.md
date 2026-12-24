# B-1090 · replay/blend.rs auf game/blend.rs umstellen

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** RSU
- **Erstellt:** 2026-11-18
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

RU38.2 legte `rust/crates/k3c-game/src/replay/blend.rs` an: ein Port von `blend.go` für die Wiedergabe, der auf einer einzelnen Welt (`World`) und einer Kamera-Liste arbeitet. RU26.2 legt `game/blend.rs` an, der wie Go auf `Frame` und `Cell` arbeitet (mehrere Stufen, Rc<World>, Kamera je Zelle). `glide` und `JUMP_UNITS` sind geteilt (`pub use crate::replay::blend::{JUMP_UNITS, glide}`); die Zustandstypen `Blend` sind zwei verschiedene Kopien der Idee.

## Ziel

Eine einzige Implementierung der Zwischenbilder: die Wiedergabe (`replay/`) nutzt `game::blend::Blend`, `replay/blend.rs` entfällt oder schrumpft auf `glide` und `JUMP_UNITS`.

## Beteiligte und Zielgruppen

Entwicklung: Ralf und Claude.

## Anforderungen

- `replay` ruft `Blend::capture/apply/restore` mit Frame und Zellen auf.
- Das Verhalten der Wiedergabe bleibt gleich (Tests `replay/blend_tests.rs` laufen weiter oder gehen in `game/blend_tests.rs` auf).

## Nicht-Ziele

Änderungen am Verhalten der Zwischenbilder.

## Regeln und Einschränkungen

Klasse A. Zwei Läufe der Wiedergabe bleiben gleich.

- **Bereich:** `rust/crates/k3c-game/src/replay/**`, `rust/crates/k3c-game/src/game/blend.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Eine aufgezeichnete Nacht zeigt zwischen zwei Takten dieselben Zwischenbilder wie das Spiel.

## Ausnahme- und Fehlerfälle

Stufenwechsel in der Aufnahme: kein Gleiten zwischen zwei Stufen, wie im Spiel.

## Akzeptanzkriterien

- **AC-01** `cargo test -p k3c-game` grün; `replay/blend.rs` enthält keinen zweiten `Blend` mehr.

## Offene Fragen

keine

## Notizen

Entstanden in RU26.2. `replay/` lag dort nicht im Bereich (läuft parallel in RU38).

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter: `replay/blend.rs` hat noch den zweiten `Blend`.
