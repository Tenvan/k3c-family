# WK4.3 · B-1204 Wald mit Lichtungen und Rodung vom Rand

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk4/3-wald-lichtungen
- **Abhängig von:** –
- **Tickets:** B-1204
- **Kriterien:** AC-03

## Ziel

B-1204 mit vorhandenen Tests belegt und geschlossen.

## Kontext

Waldstücke und Rodungsregel: `world/stands.rs`, `world/stands_tests.rs`; Dichte: `k3c-level` `forest_density_tests`.

## Erlaubte Dateien

- `docs/backlog/**`

## Nicht-Ziele

Keine Sicht am PC.

## Schritte

1. Tests laufen lassen.

## Fertig, wenn

- [x] AC-03: Tests zu Waldstücken, äußeren fünf, kleinen Gruppen, zwei Spielern und Dichte grün.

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

AC-03 geprüft: stands_tests (4) und forest_density_tests (3) grün. Anzeige-AC-05 des Tickets (Debug-Overlay, F4) und Sicht: 🧑 in NW1.
