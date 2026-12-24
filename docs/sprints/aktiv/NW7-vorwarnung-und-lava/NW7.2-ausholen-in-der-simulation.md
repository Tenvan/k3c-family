# NW7.2 · Ausholen in der Simulation

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw7
- **Abhängig von:** NW7.1
- **Tickets:** B-1370
- **Kriterien:** AC-01, AC-02, AC-03, AC-08

## Ziel

Jeder Flächenangriff holt 0,7 Sekunden aus und trifft genau die angekündigte Fläche.

## Kontext

Schläge: `boss_aoe` und `shard_throw` (`rust/crates/k3c-sim/src/boss/`), `flame_trail`, `strike` (`enemies/traits.rs`), Spiegel `world/state_mirror.rs`.

## Erlaubte Dateien

- `data/bosses.json`
- `data/enemies.json`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-sim/src/**`
- `docs/rules/bosse.md`
- `docs/rules/gegner.md`

## Nicht-Ziele

Andere Schadenswerte und Abstände.

## Schritte

1. `windupSeconds` je Fähigkeit in den Daten.
2. Zustand des Ausholens am Gegner, Ort steht beim Beginn fest.
3. Ereignisse `windup`, `strike` mit Fläche und `splash`.
4. Tests und Regeltext.

## Fertig, wenn

- [x] AC-01 nachgewiesen.
- [x] AC-02 nachgewiesen.
- [x] AC-03 nachgewiesen.
- [x] AC-08 nachgewiesen.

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

- AC-01 geprüft: `boss_flaechenschlag_wartet_0_7_s_und_trifft_nur_wer_bleibt`, `splitter_schlaegt_am_angekuendigten_ort_nach_0_7_s_ein`, `flammenspur_liegt_sofort_und_schadet_erst_nach_0_7_s`, `elite_holt_aus_und_trifft_die_angekuendigte_flaeche_nach_0_7_s`.
- AC-02 geprüft: dieselben Tests mit zwei Spielern, einer weicht aus.
- AC-03 geprüft: Ereignisse `windup`, `strike` und `splash` nennen Ort und Halbmesser (`docs/protocol.md`).
- AC-08 geprüft: ohne native Regeln trifft der Schlag sofort (`ohne_native_regeln_trifft_der_schlag_sofort`), Vergleichsdaten unverändert.
- Neues Ticket: B-1408 (Blutmond beim Flächenschlag der Elite-Gegner).
