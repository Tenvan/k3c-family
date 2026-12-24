# NW9.3 · Fließender Waldrand

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** –
- **Tickets:** B-1390
- **Kriterien:** AC-04

## Ziel

Der Wald öffnet sich weich ins Licht.

## Kontext

`world/painted/woods.rs` (Waldgrund, Licht am Rand), `cover.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-game/src/render/**`
- `tools/paint/assets/**`
- `data/painted/**`

## Nicht-Ziele

Neue Bäume.

## Schritte

1. Ursache der Kante belegen.
2. Ausblenden und Strahlen am Rand neu, in allen Tageszeiten ansehen.

## Fertig, wenn

- [ ] AC-04: Test und Vergleichsbilder.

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
