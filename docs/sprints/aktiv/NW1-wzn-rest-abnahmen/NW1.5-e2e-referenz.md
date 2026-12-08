# NW1.5 · e2e-Ablauf: Referenz neu aufnehmen, Test wieder aktiv

- **Status:** in Arbeit
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/5-e2e-referenz
- **Abhängig von:** –
- **Tickets:** B-1258
- **Kriterien:** AC-01

## Ziel

`ablauf_wie_go_zwei_laeufe_gleich` läuft ohne `#[ignore]` gegen eine neu aufgenommene Referenz des heutigen Stands (B-1258).

## Kontext

`rust/crates/k3c-game/tests/e2e_flow.rs`, Referenz `testdata/rust/e2e/flow.json` (RU32, veraltet). Golden ist eingefroren; B-1258 ist das Ticket, das die Änderung erlaubt. Spieler 2 findet den Skill-Punkt heute bei Takt 16354, feste Takte (Pause 15900, Verlassen 15912, Mauer bis 3000) passen nicht mehr.

## Erlaubte Dateien

- `rust/crates/k3c-game/tests/e2e_flow.rs`
- `testdata/rust/e2e/flow.json`

## Nicht-Ziele

Spielverhalten, andere Golden.

## Schritte

1. Test lokal mit `--ignored` laufen lassen, Abweichungen lesen.
2. Feste Takte anpassen.
3. Referenz neu aufnehmen, Begründung in den Commit.
4. `#[ignore]` entfernen.

## Fertig, wenn

- [ ] AC-01: Test grün ohne `#[ignore]`.
- [ ] AC-02: Commit begründet die Referenz.
- [ ] AC-03: Diff nur Test und Referenz.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
