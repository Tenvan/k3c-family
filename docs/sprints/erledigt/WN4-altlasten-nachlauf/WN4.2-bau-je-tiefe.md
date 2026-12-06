# WN4.2 · Bau wird in jeder Tiefe gezeichnet

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn4/2-bau-je-tiefe
- **Abhängig von:** –
- **Tickets:** B-993
- **Kriterien:** AC-02

## Ziel

Der Bau wird in jeder Tiefe gezeichnet; der Ersatz-Boss hat seine Größe aus den Daten.

## Kontext

`rust/crates/k3c-game` (`props`, `actors`, `hud`), Ticket B-993.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`
- `data/paper.json`

## Nicht-Ziele

Eigene Bau-Grafik (B-1323), Sim.

## Schritte

1. Lücken prüfen und mit Tests schließen.

## Fertig, wenn

- [x] AC-02: Rust-Tests grün.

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

- AC-02 umgesetzt, geprüft (`props/plan_lair_tests.rs`, Tiefen 0–4). Außerdem: Faktor des Ersatz-Bosses in `data/paper.json`, Boss-Sheets des Insel-Endbosses werden geladen, Bossname im Hinweis.
- Nebenbei (aus B-971-Bericht): Markierungs-Pfeil erscheint auch, wenn alle Spieler tiefer stehen (`view/bottle.rs`, Test in `hud/bottle_tests.rs`).
- Offen: Sichtprüfung 🧑 (B-993/AC-03); fehlendes Boss-Sheet B-1322, Grafik und englische Namen B-1323.
