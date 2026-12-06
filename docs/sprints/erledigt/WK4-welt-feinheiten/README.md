# WK4 · SIM · Welt-Feinheiten: Wald mit Lichtungen, teures Schiff, Ausbau am Hub

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Drei offene Welt-Regeln aus dem Spieltest und aus WIR: Der Wald ist im Standard noch nicht dicht und die Rodung geht nicht von den Rändern aus (B-1204); das Schiff ist zu billig und wird auf einmal bezahlt (B-1244, `data/ship.json`, `k3c-sim/src/world/ship.rs`); Mauer- und Turmausbau hängen nicht sichtbar am Hub-Ausbau (B-1251).

## Ziel

Die Oberfläche ist ein dichter Wald mit Lichtungen und Rodung von den Rändern; das Schiff kostet deutlich mehr und wird in Stufen bezahlt; Mauer- und Turmausbau nennen ihre Hub-Stufe. Am Ende sichtbar: Wald mit Lichtungen im Standard, Schiffsbau in mehreren Zahlungen, an jedem Turm der Hinweis auf die nötige Hub-Stufe.

## Beteiligte und Zielgruppen

Spieler am PC (Standard-Welt); Claude setzt um; 🧑 nimmt Wald, Schiff und Anzeige am PC ab.

## Anforderungen

B-1204, B-1244, B-1251 › Akzeptanzkriterien (B-1244 und B-1251 hier ergänzt, siehe Tickets).

Geplante Sessions:
- WK4.1 B-1244 Schiff teurer, in Stufen bezahlt (`data/ship.json`, `world/ship.rs`).
- WK4.2 B-1251 Mauer- und Turmausbau an Hub-Stufe binden, Hinweis je Turm.
- WK4.3 B-1204 Wald mit Lichtungen, Rodung vom Rand (`k3c-level`, `k3c-sim`).
- WK4.4 B-1204 Teil 2: Dev-Werkzeuge und Anzeige (`devtools`, `props`) und Review.

## Nicht-Ziele

Stapellauf-Animation (Sichtprüfung 🧑, eigener Punkt), Balancing der Preise, neue Gebäude.

## Regeln und Einschränkungen

Entscheidung 013. Level-Generierung deterministisch (`k3c-rng`). Spielstand und Golden: nur mit Begründung im Ergebnis ändern. Zahlen gehören nach `data/`.

- **Bereich:** `rust/crates/k3c-level/**`, `rust/crates/k3c-sim/src/world/**`, `rust/crates/k3c-sim/src/hub/**`, `rust/crates/k3c-sim/src/building/**`, `rust/crates/k3c-sim/src/state/**`, `rust/crates/k3c-data/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/devtools/**`, `rust/crates/k3c-game/src/hud/**`, `data/ship.json`, `data/hub.json`, `data/buildings.json`, `data/biomes/**`, `testdata/rust/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** golden, spielstand

## Beispiele

Schiff: erste Zahlung bei Baubeginn, weitere bei Fortschritt; erst die letzte Stufe lässt es ablegen. Turm Stufe 2 ohne Hub Stufe 2 → Ausbau gesperrt mit Hinweis „braucht Hub Stufe n“.

## Ausnahme- und Fehlerfälle

Zahlung nicht möglich → Bau pausiert, Anzeige „wartet auf Zahlung“, nichts geht verloren. Alter Spielstand mit fertigem Schiff → bleibt fertig.

## Akzeptanzkriterien

- **AC-01** Das Schiff hat mindestens drei Zahlungsstufen, die Gesamtkosten liegen deutlich über den heutigen (Werte in `data/ship.json`, Test, B-1244).
- **AC-02** Mauer- und Turmausbau prüfen die Hub-Stufe je Gebäudeart (Test `mauer_stufe3_braucht_hub_stufe3`); der Anzeige-Hinweis wandert nach WK6 (B-1251).
- **AC-03** Wald, Lichtungen und Rodung vom Rand nach Ticket (Tests, B-1204).
- **AC-04** `task check:diff` grün, Review ohne schwere Befunde.

## Offene Fragen

keine (autonom entschieden: Zahlungsstufen und Hub-Bindung über Werte in `data/`, Balancing im Abnahme-Ticket)

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WK4.1 | `WK4.1-schiff-teurer.md` | Umsetzung | autonom | fertig |
| WK4.2 | `WK4.2-hub-stufe-hinweis.md` | Umsetzung | autonom | verworfen |
| WK4.3 | `WK4.3-wald-lichtungen.md` | Umsetzung | autonom | fertig |
| WK4.4 | `WK4.4-review.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 (Schiff dreifach, Material x3, Gold auf Münzskala), AC-03 (Wald, vorhandene Tests), AC-04 check:diff grün. AC-02: Hub-Stufen-Prüfung getestet, Anzeige-Hinweis (de/en) nach WK6 verschoben (B-1251). Sicht und Balance der Schiffskosten: 🧑.
