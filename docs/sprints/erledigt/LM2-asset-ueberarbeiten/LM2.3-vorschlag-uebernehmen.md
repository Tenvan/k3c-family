# LM2.3 · Vorschlag, Übernehmen, Modellanbindung

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm2/3-vorschlag-uebernehmen
- **Abhängig von:** LM2.2
- **Tickets:** B-1298
- **Kriterien:** AC-03

## Ziel

Prompt, Vorschlag und Übernehmen im Katalog mit lokalem Modell.

## Kontext

B-1298 und die Probe aus LM2.2. Schreibweg `paperassets/set.rs`, `set_plan.rs`, `teile.rs`; Modellverwaltung `localmodels`, `k3c_kit::llm`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `rust/tools/crates/k3c-kit/**`
- `tools/k3c-studio/frontend/**`
- `tools/paper/fixtures/ui/**`
- `docs/decisions/005-papierschnitt-assets-mcp.md`
- `docs/standards/paper-mcp.md`
- `docs/glossar.md`

## Nicht-Ziele

Variationen (LM3), Bildmodell (LM4).

## Schritte

1. Glossar, dann Backend mit Attrappen-Modell.
2. Oberfläche nach Design.

## Fertig, wenn

- [ ] AC-03: Tests belegen B-1298/AC-03 bis AC-07 und AC-10; `check_run task:check:diff` grün.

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

AC-03 geprüft: `task check:diff` grün (zweiter Lauf; erster rot durch „Permission denied“ beim `git add` im Testordner); B-1298/AC-03 bis AC-05 in `revise/tests.rs`, AC-06 und AC-10 in `Redraw.test.tsx`, AC-07 in `revise/tests.rs` und `k3c-kit` `llm/tests.rs` (echter Kindprozess).
Echter Lauf mit Qwen3.5-4B: Vorschlag nach 10,6 s, Frame gerendert, nichts geschrieben. Töne ändert der Lauf nur, wenn der Auftrag nach Helligkeit fragt (das Modell änderte sie sonst ungefragt).
Review vor dem Commit: fünf Befunde behoben (Sperre beim Übernehmen, Laufnummer, Bildcache beim Abspielen, zwei Testlücken); Nachprüfung ohne schwere Befunde. Manuelle Abnahme B-1298/AC-09 offen (🧑).
