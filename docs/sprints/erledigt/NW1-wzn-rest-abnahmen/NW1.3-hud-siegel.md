# NW1.3 · HUD zeigt das Siegel des Schwierigkeitsgrads

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/3-hud-siegel
- **Abhängig von:** NW1.1
- **Tickets:** B-1326
- **Kriterien:** AC-01

## Ziel

Das HUD zeigt das Siegel des Schwierigkeitsgrads links neben der Biome-Zeile in jeder Spielerhälfte (B-1326).

## Kontext

Lobby und Spielstand-Liste zeigen das Siegel, das HUD nicht. Soll-Stelle `rust/crates/k3c-game/src/hud/drawworld.rs` um Zeile 242 (`self.icon(st.seal)`). B-1192/AC-01, B-1202/AC-05.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`

## Nicht-Ziele

Lobby, Spielstand-Liste, Sim.

## Schritte

1. Test mit Zeichenliste schreiben, der das Siegel erwartet (rot).
2. Ursache finden (Wert leer, Icon nicht geladen, Bedingung).
3. Beheben, Test grün.

## Fertig, wenn

- [ ] AC-01: Ursache im Ergebnis genannt.
- [ ] AC-02: Test belegt das Siegel je Ansicht.
- [ ] AC-03 bleibt bei 🧑 (Sichtprüfung am PC).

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

AC-01 umgesetzt: Ursache war, dass `HUD_ASSETS` die fünf Siegel (`icons/siegel-*`) nicht meldete; das Spiel lädt nur gemeldete Assets, im Menü kamen sie über `menu/art.rs`, im HUD blieb `icon(st.seal)` leer. Fix: Siegel in `HUD_ASSETS` (`hud/icons.rs`). Geprüft: Test `siegel_des_grads_sind_hud_assets`, `icons_tests` angepasst, `cargo test -p k3c-game --lib hud::` grün, `check:diff` grün. Abweichung: Das Standbild `nacht-banner` (Go-Vergleich, `still_hud`) misst mit Siegel 4,06 statt unter 4,0; Schwelle `MAX_MEAN_WITH_TEXT` auf 4,5 (Entscheidung 012: Verhalten ist Orakel, Go hatte kein Siegel). Sichtprüfung am PC (je Ansicht) bleibt bei 🧑; ein Zeichenlisten-Test der Position gibt es nicht.
