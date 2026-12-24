# B-1102 · Das Spiel zeigt die Geschichte der Sim, Campaign trägt die WorldDef

- **Domäne:** SIM
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** RSU
- **Erstellt:** 2026-11-18
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

In `hud/pending.rs` stehen Platzhalter für die Geschichte einer Welt (`WorldDef::story_*`, `story_done_lines`, `campaign_world`); drei Tests in `hud/story_tests.rs` sind deshalb ausgesetzt. Die Simulation hat die Funktionen längst (`k3c_sim::story`).

## Ziel

k3c-game ruft die Story-Funktionen der Sim (`k3c_sim::story`) statt der Platzhalter in `rust/crates/k3c-game/src/hud/pending.rs` (`WorldDef::story_*`, `story_done_lines`, `campaign_world`); dafür trägt `Campaign` die `WorldDef`. Danach die RU19-ignorierten Tests in `hud/story_tests.rs` aktivieren.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Das Spiel ruft `k3c_sim::story`, die Platzhalter entfallen.
- Die drei Tests laufen wieder.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Klasse A. Regeln der Geschichte in `docs/rules/welten.md`.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/view/**`
- **Abhängig von:** NW9
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Die ausgesetzten Tests in `hud/story_tests.rs` laufen und sind grün.
- **AC-02** `hud/pending.rs` ist entfernt oder enthält keine Geschichte mehr.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter; Vorlagentext durch Kriterien ersetzt.
