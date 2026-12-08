# NW1.2 · Spieltest aus Workbench, MCP, Frontend und Doku entfernen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/2-spieltest-workbench
- **Abhängig von:** –
- **Tickets:** B-1327
- **Kriterien:** AC-01

## Ziel

Workbench-Backend, MCP-Tools `playtest_*`, Frontend-Reiter, Doku und Taskfile kennen den Spieltest nicht mehr (B-1327, Teil Werkzeuge).

## Kontext

Backend `rust/tools/crates/k3c-workbench/src/playtest`, `app/playtest*.rs`, `mcp/playtest*.rs`; Frontend `tools/k3c-workbench/frontend/src/playtest`; Verweise in `checkout_policy.rs`, `resources_tests.rs`, `window.rs`; Doku, Codemaps, CLAUDE.md. Aufnahmen unter `playtests/` bleiben als Daten.

## Erlaubte Dateien

- `rust/tools/**`
- `tools/k3c-workbench/**`
- `docs/**`
- `CLAUDE.md`
- `Taskfile.yml`
- `codemap.md`

## Nicht-Ziele

Spiel-Code (NW1.1); neue Funktionen.

## Schritte

1. Treffer in Backend, MCP, Frontend, Doku zählen.
2. Module, Tools, Prompts, Reiter samt Tests entfernen.
3. Nur-Spieltest-Abhängigkeiten (ffmpeg, Whisper) entfernen.
4. Doku, Codemaps, CLAUDE.md bereinigen.
5. `check_run task:check:dev`.

## Fertig, wenn

- [ ] AC-01: kein `playtest` in `rust/` und `tools/` (außer Historie).
- [ ] AC-02: kein Reiter, `tools/list` ohne `playtest_*`.
- [ ] AC-04: `check:diff` und `check:dev` grün.
- [ ] AC-05: Doku ohne Spieltest-Verweise.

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

AC-01 umgesetzt: Backend `playtest/`, `app/playtest*`, `mcp/playtest*`, `rpc/playtest.rs`, Frontend `playtest/`, Reiter Spieltest, MCP-Tools `playtest_*` (Werkzeugliste 45 auf 40), Hooks, Protokoll `k3c`, Abhängigkeiten `tokio-stream` und `Win32_System_Registry` entfernt; Doku, Codemaps, CLAUDE.md bereinigt. Geprüft: `check:dev` grün (nach Anpassung Test `tools_wie_go` und fmt), `check:diff` grün. Verbleibende Treffer sind allgemeine Worte (Playtest = Spielabend in docs, Hinweistext in Agenten) und `.gitignore /playtests/` (Daten bleiben). Abweichung: Studio-Hinweis „nutzt die Workbench im Spieltest“ entfernt.
