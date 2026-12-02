# LM9.1 · Ganze Spec (neu, komplett) und Claude CLI als Modell

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm9/1-ganze-spec-und-claude-cli
- **Abhängig von:** LM8
- **Tickets:** B-1313
- **Kriterien:** AC-01

## Ziel

Der Katalog erzeugt eine neue Figur (Art `new`) oder baut ein Asset komplett um (Art `rewrite`), jeweils als ganze Spec, mit llama.cpp oder dem Claude CLI als Modell.

## Kontext

Umbau im Studio: `rust/tools/crates/k3c-studio/src/revise/` (`change.rs`, `derive.rs`, `model.rs`, `run.rs`), Oberfläche `tools/k3c-studio/frontend/src/assets/redraw/`. Spec B-1313; Entscheidung 005 (Papierschnitt aus Specs).

## Erlaubte Dateien

- `rust/tools/crates/k3c-kit/src/llm/mod.rs`
- `rust/tools/crates/k3c-studio/src/app/revise.rs`
- `rust/tools/crates/k3c-studio/src/revise/**`
- `tools/k3c-studio/frontend/src/api/**`
- `tools/k3c-studio/frontend/src/assets/redraw/**`

## Nicht-Ziele

Messung von Qualität und Dauer; Review und PR (LM9.2).

## Schritte

1. `revise/whole.rs`: ganze Spec erzeugen, prüfen, rendern; anlegen bzw. ersetzen erst auf Knopfdruck.
2. `revise/model.rs`: Claude CLI als Modell (`claude -p`, nur Tool Read, ohne Shell), llama.cpp mit 32k Kontext für ganze Specs.
3. Oberfläche: Arten „neu“ und „komplett“, Modellwahl „Claude CLI“, Modal zur Verarbeitung.
4. Tests `whole_tests.rs` und `Whole.test.tsx` mit Attrappen-Modell.

## Fertig, wenn

- [x] AC-01: Art `new` liefert eine ganze Spec, geprüft und gerendert, „anlegen“ schreibt das neue Asset (B-1313/AC-01).
- [x] AC-01: Art `rewrite` ersetzt die Spec desselben Assets (B-1313/AC-02).
- [x] AC-01: Modellwahl llama.cpp (32k) oder Claude CLI, fehlender CLI wird gemeldet (B-1313/AC-03).
- [x] AC-01: Oberfläche bietet beide Arten und „Claude CLI“ (B-1313/AC-04).
- [x] AC-01: Tests mit Attrappen-Modell für beide Arten und die Fehlerfälle (B-1313/AC-05).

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

- AC-01 (B-1313/AC-01, AC-02) umgesetzt in `revise/whole.rs`; Rahmen ganzer Specs aus den Formen (Commit b7f844bab); geprüft: `whole_tests.rs`.
- AC-01 (B-1313/AC-03) umgesetzt in `revise/model.rs`, Timeout 15 min; geprüft: `whole_tests.rs`.
- AC-01 (B-1313/AC-04) umgesetzt in `RedrawPanel.tsx`, `Variations.tsx`, `Verarbeitung.tsx`; geprüft: `Whole.test.tsx`, `Redraw.test.tsx`.
- AC-01 (B-1313/AC-05) geprüft: `whole_tests.rs`, `Whole.test.tsx`.
- Commits caaedaf4e, b7f844bab. Session- und Sprint-Dateien standen bis 2026-12-02 noch auf der Vorlage und wurden nachgetragen.
