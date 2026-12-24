# B-1328 · Der e2e-Ablauf deckt Niederlage und Rückkehr ins Hauptmenü wieder ab

- **Domäne:** INF
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-12-08
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

NW1.5 (B-1258) hat die e2e-Referenz am heutigen Stand neu aufgenommen. Die Stationen `niederlage` und `ende` entfielen: Mit der heutigen Verteidigung (Wellen 1 und 2 bis Takt 60000 ohne Kronenraub, gemessen 2026-12-08) endet die Eingabe-Folge nicht mehr in einer Niederlage.

## Ziel

Der e2e-Ablauf prüft wieder den Weg Niederlage, Spielende, Hauptmenü.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Eine Eingabe-Folge oder ein Aufbau, der die Niederlage deterministisch auslöst (z. B. Spieler verlassen die Burg, schwache Verteidigung).
- Stationen `niederlage` und `ende` mit Takt und Welt-Hash in `testdata/rust/e2e/flow.json` (Golden: braucht dieses Ticket als Freigabe).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`; Golden `testdata/rust/` ist eingefroren, dieses Ticket ist die Freigabe.

- **Bereich:** `rust/crates/k3c-game/tests/e2e_flow.rs`, `rust/crates/k3c-game/tests/e2e_canon.rs`, `testdata/rust/e2e/flow.json`
- **Abhängig von:** B-1258
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** golden

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Der Ablauf endet in `Outcome::Lost` und im Hauptmenü, zwei Läufe gleich.
- **AC-02** Laufzeit des Tests unter 60 s.

## Offene Fragen

keine.

## Notizen

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter: `tests/e2e_flow.rs` deckt die Niederlage nicht ab. `testdata/rust/` ist eingefroren, der neue Ablauf bekommt eine eigene Datei.
