# WK2.4 · Review WK2

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** sprint/wk2
- **Abhängig von:** WK2.3
- **Tickets:** B-1245, B-1246, B-1252, B-1253, B-1254
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05

## Ziel

WK2 ist geprüft und per PR auf `main`.

## Kontext

Review nach `docs/arbeitsweise.md`. Abnahme-Ticket ist B-1292 (schon angelegt); die Prüfliste für Ralf dort ins Ergebnis dieser Session schreiben. Der Second Worker legt keine Tickets an.

## Erlaubte Dateien

- `rust/crates/k3c-sim/**`
- `rust/crates/k3c-game/**`
- `data/**`
- `docs/rules/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff prüfen, schwere Befunde beheben.
2. Abnahme in der Sprint-README, PR, Merge.

## Fertig, wenn

- [ ] AC-01 bis AC-05 nachgewiesen, Prüfliste im Ergebnis.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:go` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden, `check:race`) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-01, AC-02 geprüft: Nachweis in WK2.1 (schon auf `main`).
- AC-03 geprüft: Nachweis in WK2.2. AC-04, AC-05 geprüft: Nachweis in WK2.3.
- `task:check` grün. `task:check:dev` rot an `k3c-workbench` › `tool_liste::tools_wie_go` (`plan_digest` weicht von der Go-Fassung ab, seit `81f66862c` auf `main`; der Sprint ändert keine Werkzeuge). Frontends (356 und 341 Tests) und `tools-rust:lint` grün.
- Review (k3c-reviewer, ganzer Sprint-Diff): keine schweren Befunde.
- Manuell nicht geprüft.

### Prüfliste für Ralf (B-1292)

- Standard-Welt: zwei neue Bürger je Tag; Handwerker arbeiten ab Sonnenaufgang.
- Sechster Stein: Wird abgelehnt; wohin geht die Münze (nächste markierbare Ressource oder Boden)?
- Volles Lager eines Rohstoffs: Halten markierte Steine ihre Plätze zu lange?
- Bürger ohne Werkzeug: leere Hände, Schlag-Animation ohne Forke.
- Handwerker sichtbar, Symbole über dem Kopf in beiden Bildhälften lesbar; kein Ruckeln bei vielen Handwerkern.

### Für den Hauptrechner

- `main` ist rot: `tool_liste::tools_wie_go` seit `81f66862c` (`plan_digest`: `older_than`), Ticket anlegen.
- Weitere Punkte in WK2.2 und WK2.3.
