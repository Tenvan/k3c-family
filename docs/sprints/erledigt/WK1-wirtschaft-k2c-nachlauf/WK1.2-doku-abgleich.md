# WK1.2 · Doku und Kriterien der Handwerker-Tickets abgleichen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk1/2-doku-abgleich
- **Abhängig von:** –
- **Tickets:** B-1193, B-1194, B-1195, B-1199, B-1200, B-1205, B-1206, B-1208
- **Kriterien:** AC-02, AC-03, AC-04, AC-05

## Ziel

Doku der Handwerker-Regeln (Gürtel, Reparaturkosten) und Codekommentare stimmen mit dem Stand überein.

## Kontext

`docs/rules/buerger.md` § 1, `materialien-gebaeude.md` § 4 und das Glossar nennen Gürtel, Handwerker und Reparaturkosten bereits; nur der Kopfkommentar in `building/repair.rs` sagte noch „kostenlos“.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/building/repair.rs`

## Nicht-Ziele

Der Gürtelpreis bleibt im Code (`belt_cost`), weil `data/buildings.json` im eingefrorenen Golden liegt; offene Frage im Abschluss.

## Schritte

1. Kommentar anpassen. 2. Ticketstand dokumentieren.

## Fertig, wenn

- [x] AC-01: Kopfkommentar nennt die native Reparaturregel.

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

AC-02..05: bereits durch WK2/ECO umgesetzt, Belege: `island/limit_tests.rs`, `building/repair_tests.rs`, `unit/combo_tests.rs`, `unit/hammer_tests.rs`, `building/barracks_tests.rs`; Doku in `buerger.md`, `materialien-gebaeude.md` § 4, Glossar stimmt; Kommentar in `repair.rs` korrigiert. Verschoben: Gürtelpreis nach `data/` (eingefrorenes Golden), Frage in der Abnahme.
