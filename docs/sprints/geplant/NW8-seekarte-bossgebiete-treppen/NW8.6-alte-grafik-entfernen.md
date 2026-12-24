# NW8.6 · Alte Grafik entfernen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.3, NW8.4, NW8.5
- **Tickets:** B-1383
- **Kriterien:** AC-04, AC-08

## Ziel

Was niemand mehr zeichnet, ist weg.

## Kontext

Liste der Stellen aus der Bestandsaufnahme vom 2026-12-24.

## Erlaubte Dateien

- `public/grafik/**`
- `data/paper.json`
- `tools/paper/**`
- `tools/k3c-studio/**`
- `rust/tools/**`
- `rust/crates/k3c-game/src/**`
- `tests/**`

## Nicht-Ziele

Eingefrorene Vergleichsdaten.

## Schritte

1. Liste abarbeiten, Rest mit Ticket.
2. Alte Bilder, Zuordnungen und Zeichenwege löschen.

## Fertig, wenn

- [ ] AC-04: Test.
- [ ] AC-08: Goldens unverändert grün.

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
