# NW1.1 · Spieltest aus dem Spiel entfernen (--playtest, REC, Marker)

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/1-spieltest-spiel
- **Abhängig von:** –
- **Tickets:** B-1327
- **Kriterien:** AC-01, AC-02

## Ziel

Das Spiel kennt `--playtest`, REC-Anzeige, Pad-Marker und Fragebogen nicht mehr (B-1327, Teil Spiel).

## Kontext

Spieltest ist beschlossen entfernt (NW1-Abnahme 2026-12-06). Spiel-Code: `rust/crates/k3c-game/src/playtest`, `game/run.rs` (Flag), `hud/rec.rs`. Frame-Messung und Cheat-Fenster bleiben.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/**`
- `rust/crates/k3c-game/tests/**`

## Nicht-Ziele

Workbench, MCP, Frontend und Doku (NW1.2).

## Schritte

1. `grep -ri playtest rust/crates` auflisten.
2. Modul, Flag, REC-Anzeige, Marker, Fragebogen entfernen.
3. Tote Abhängigkeiten in `Cargo.toml` des Spiels entfernen, falls nur der Spieltest sie brauchte.
4. `cargo test -p k3c-game` gezielt.

## Fertig, wenn

- [ ] AC-01: kein `playtest` mehr in `rust/crates/k3c-game`.
- [ ] AC-03: `k3c-game --playtest` ist unbekannt, kein REC im Bild.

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

AC-01 (Teil Spiel) umgesetzt: Modul `playtest/`, `hud/rec.rs` samt Test, Flag `--playtest`, `PlaytestApp` und `run_playtest` entfernt, `run::start` ruft nur noch `launch::parse` und `run`; kein Treffer `playtest` mehr in `rust/crates`. Geprüft: `cargo test -p k3c-game --lib run::` (6 grün), `check:diff` grün. AC-02 (Abnahme-Liste) liegt in der Sprint-README, hier nur zugeordnet. Offen: Workbench, MCP, Frontend, Doku in NW1.2; Sichtprüfung (kein REC im Bild) bleibt bei 🧑. Abweichung: Session-Kriterien auf die Sprint-ACs (AC-01, AC-02) umgestellt, weil der Planungstest nur diese zulässt.
