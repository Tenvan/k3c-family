# KN1.4 · Review KN1

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** kn1/4-review
- **Abhängig von:** KN1.1, KN1.2, KN1.3
- **Tickets:** –
- **Kriterien:** AC-01, AC-02, AC-03

## Ziel

KN1 ist geprüft und per PR in `main`.

## Kontext

Review nach `docs/arbeitsweise.md` › Review-Session; Diff `origin/main...origin/sprint/kn1`.

## Erlaubte Dateien

- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev` nacheinander.
2. Diff lesen, Abnahme eintragen, PR.

## Fertig, wenn

- [ ] AC-01 bis AC-03 belegt.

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

AC-01 bis AC-03 belegt (Ergebnisse KN1.1 bis KN1.3). `task:check` grün (4 min 47 s); `task:check:dev` zwei Git-Fixture-Tests rot unter Last (`assets_review_test_repo`, `basis_ungueltig`), einzeln grün (B-1324). Reviewer-Agent: keine schweren Befunde, nur Hinweis auf kleine String-Allokation je HUD-Update in der Dämmerung. Dist gebaut (`task build`, Paket vollständig).
