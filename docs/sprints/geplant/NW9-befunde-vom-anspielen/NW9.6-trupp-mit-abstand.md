# NW9.6 · Trupp mit Abstand

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.5
- **Tickets:** B-1396, B-1397
- **Kriterien:** AC-06, AC-11, AC-12

## Ziel

Viele Leute sehen aus wie ein Trupp und kämpfen sich zum Endboss durch.

## Kontext

Posten: `unit/warrior.rs` › `step_warrior`, `warrior_post`, `unit/archer.rs`; Weg zum Boss: `unit/escort.rs`; Gruppe hinter dem Banner: `combat/squad.rs`; Cheat: `dev/`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-game/src/actors/**`
- `docs/rules/kampf.md`

## Nicht-Ziele

Kampfwerte.

## Schritte

1. Eigener Standplatz mit Streuung je Figur, Tests zuerst; Laufen bleibt frei.
2. Posten, Banner, Burg und Cheat „Armee“ darauf umstellen.
3. Auf dem Weg zum Endboss bei Gegnern in Reichweite stehen bleiben und kämpfen.
4. Takt mit 200 Leuten messen.

## Fertig, wenn

- [ ] AC-11, AC-12: Tests.
- [ ] AC-06: Goldens unverändert grün.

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
