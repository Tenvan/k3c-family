# AU1.1 · Ausdauer: Regel, Daten, Spielstand, Anzeige und Regeltext

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** au1/1-regel-daten
- **Abhängig von:** –
- **Tickets:** B-1228
- **Kriterien:** AC-01, AC-02, AC-03, AC-04

## Ziel

Der Galopp verbraucht Ausdauer, lädt auf, sperrt bis zum Mindestwert; Daten, Spielstand, Leiste und Regeltext.

## Kontext

`mounts/mod.rs` (`stamina_of`, `step_stamina`), `economy/players.rs` (`move_player`, nur native Regeln), `k3c-data/src/mounts.rs`, `data/mounts.json`, Spielstand `island/save*.rs` (optionale Felder, alte Stände laden voll), Leiste `k3c-game/src/fx/status.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/mounts/**`
- `rust/crates/k3c-sim/src/economy/players.rs`
- `rust/crates/k3c-sim/src/state/types.rs`
- `rust/crates/k3c-sim/src/island/save.rs`
- `rust/crates/k3c-sim/src/island/save_load.rs`
- `rust/crates/k3c-sim/src/monarch/mount_tests.rs`
- `rust/crates/k3c-data/src/mounts.rs`
- `rust/crates/k3c-game/src/fx/**`
- `data/mounts.json`
- `docs/rules/monarch.md`

## Nicht-Ziele

Kein Balancing, kein Versions-Sprung des Spielstands (nur optionale Felder).

## Schritte

1. Daten und Prüfung. 2. Regel. 3. Spielstand. 4. Leiste. 5. Regeltext.

## Fertig, wenn

- [x] AC-01: `mounts::stamina_tests` (4) grün.
- [x] AC-02: `mounts_ausdauer_aus_daten_und_pruefung` grün.
- [x] AC-03: `ausdauer_leiste_je_spieler` und Spielstand-Test grün.
- [x] AC-04: monarch.md § 7 beschreibt die Regel.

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

AC-01..04 umgesetzt und geprüft (k3c-sim 1242, k3c-data, k3c-game fx::status grün). Der Go-Test `mount_geschwindigkeit` sprintet nun 3 s statt 5 s (sonst leer). Sicht und Gefühl: 🧑 in NW1; Werte sind Startwerte.
