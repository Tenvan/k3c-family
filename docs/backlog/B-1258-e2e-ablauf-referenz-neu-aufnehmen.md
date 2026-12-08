# B-1258 · e2e-Ablauf ablauf_wie_go_zwei_laeufe_gleich ist ausgesetzt, weil die Referenz aus RU32 veraltet ist

- **Domäne:** INF
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW1
- **Projekt:** NAC
- **Erstellt:** 2026-11-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der Test `ablauf_wie_go_zwei_laeufe_gleich` in `rust/crates/k3c-game/tests/e2e_flow.rs` ist rot, auch auf `main`. Die Referenz `testdata/rust/e2e/flow.json` stammt aus RU32 (#751), als das Go-Spiel noch Vorlage war. Seitdem hat sich das Spiel absichtlich geändert (fünf Inseln B-1215, dichterer Wald RU36.7, Truhen-Gold RU36.3, EQ1, FG1). Gemessen: Spieler 2 findet den Skill-Punkt bei Takt 16354, die Referenz erwartet 535. Die festen Takte des Ablaufs (Pause 15900, Verlassen 15912, Mauer bis 3000) passen ebenfalls nicht mehr. Der Test ist deshalb mit `#[ignore]` ausgesetzt (Begründung im Attribut).

## Ziel

Der rote Test `ablauf_wie_go_zwei_laeufe_gleich` soll wieder die heutige Spielwelt prüfen statt einer Go-Zeit-Referenz. Nutzen: Die Prüfkette wird wieder grün, ohne Verhalten zu prüfen, das es nicht mehr gibt.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

1. Referenz `testdata/rust/e2e/flow.json` aus dem heutigen Rust-Stand neu aufnehmen.
2. Feste Takte des Ablaufs an den heutigen Stand anpassen.
3. Den `#[ignore]`-Marker entfernen; der Test läuft wieder in `task check:diff`.
4. Kein Go-Orakel mehr: Die neue Referenz beschreibt das heutige Verhalten, nicht die Go-Zeit.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Golden unter `testdata/rust/` ist eingefroren; dieses Ticket ist die geforderte Vorab-Freigabe für genau diese eine Referenz.

- **Bereich:** `rust/crates/k3c-game/tests/e2e_flow.rs`, `testdata/rust/e2e/flow.json`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** golden

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01**: `ablauf_wie_go_zwei_laeufe_gleich` läuft ohne `#[ignore]` und ist grün.
- **AC-02**: Die Referenz nennt Takte und Stationen des heutigen Stands; die Begründung steht im Commit.
- **AC-03**: Kein Spielverhalten und keine Standbilder ändern sich durch diese Arbeit.

## Offene Fragen

keine.

## Notizen

Entstanden bei der Untersuchung des roten Tests auf `fix/alloc-ratsche` (2026-11-24). Ursache und Messung stehen in der Ausgangslage. Ausgesetzt auf Ralfs Entscheidung.
