# B-942 · Schilde gibt es erst ab höherer Burgstufe, gestapelt auf einem Gestell neben der Burg

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** AB1
- **Projekt:** RSU
- **Erstellt:** 2026-11-15
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Sichtprüfung 🧑 2026-11-15: Das Schild lässt sich sofort an der Burg bauen (KS4, `engine/sim/combat.go`), die Zahlstelle ist ein Icon.

## Ziel

Schilde gibt es erst ab einer höheren Burgausbaustufe. Gebaute Schilde liegen als Stapel auf einem Gestell neben der Burg; das Gestell erscheint erst, wenn Schilde baubar sind.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Umgehängt auf Rust (B-1143, 2026-11-19): Sim in `rust/crates/k3c-sim`, Anzeige in `rust/crates/k3c-game`; Go-Vorlage nur im Tag `go-referenz-final` (Entscheidung 013).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `rust/crates/k3c-sim/**`, `data/**`, `public/grafik/**`, `rust/crates/k3c-game/src/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** golden

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Mindest-Burgstufe für Schilde in `data/` (Test: darunter keine Zahlstelle).
- **AC-02** Gestell-Asset mit Stapel (Anzahl gebauter, nicht abgeholter Schilde sichtbar), Gestell nur ab der Stufe.
- **AC-03** Sichtprüfung am TV durch 🧑.

## Offene Fragen

Ab welcher Burgstufe? Default: Hub-Stufe 2. Höchstzahl Schilde auf dem Gestell? Default: 5. (🧑)

## Notizen

2026-12-24, AB1/BAL11 aufgeräumt: Schilde erst ab Hub-Stufe, Gestell mit Stapel (`combat/gate_tests.rs`: Mindeststufe und Höchstzahl). Die Abnahme durch Ralf entfällt auf seine Entscheidung (2026-12-24, Dialog) und gilt nicht als bestanden.
