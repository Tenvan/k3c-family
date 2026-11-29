# LM1.3 · Review LM1

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm1/3-review
- **Abhängig von:** LM1.2
- **Tickets:** –
- **Kriterien:** alle

## Ziel

LM1 ist geprüft und per PR in `main`.

## Kontext

Diff `origin/main...origin/sprint/lm1`; Pfad- und Eingabe-Code aus LM1.2.

## Erlaubte Dateien

- `tools/k3c-studio/frontend/**`
- `rust/tools/crates/k3c-studio/**`
- `rust/tools/crates/k3c-kit/**`
- `rust/tools/crates/k3c-assetkit/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev` nacheinander, Diff lesen.
2. Abnahme eintragen, PR.

## Fertig, wenn

- [ ] AC-01, AC-02: Nachweise aus LM1.1 und LM1.2 geprüft.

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

- AC-01, AC-02 geprüft: Nachweise aus LM1.1 und LM1.2; `task check:dev` grün.
- `task check`: 4, beim zweiten Lauf 2 Tests in `tools/paper` rot (`EPERM` beim Umbenennen, vermutet Virenscanner; LM1 ändert dort nichts), die drei Dateien einzeln grün (42 Tests).
- Abnahme-Ticket: B-1301.
