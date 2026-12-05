# WN2.5 · Skins im Spiel laden und den Welten zuordnen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** live
- **Branch:** wn2/5-skins
- **Abhängig von:** WN2.3
- **Tickets:** B-994, B-996
- **Kriterien:** AC-08, AC-07

## Ziel

Das Spiel lädt und zeichnet Welt-Skins überall, mit Rückfall auf das Basis-Asset; die drei Welten setzen ihre Skins.

## Kontext

Review WN2.3: `actors/figures.rs` (um 232) tauscht nur den Asset-Namen, Ersatz-Gegner gibt es nur als Sheets unter `public/grafik/gegner/`, nicht als Rig → unsichtbar. `actors/levels.rs` lädt nur Basis-Sheets. `props/assets.rs` `level_assets` ignoriert die Welt. `props/plan_entities.rs` und `props/buildings.rs` wenden Skins nicht auf Ausgang, Portal, Gebäude an. Baum- und Fels-Varianten (`tanne-mittel`, `felsen-b`, …) brauchen eigene Schlüssel oder Basis-Abgleich (`props/nature.rs`). Soll-Zuordnung: B-996 › Anforderungen; Barke bleibt weg (B-989). Specs B-994, B-996.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`
- `data/worlds/**`

## Nicht-Ziele

Neue Assets, Barken-Skin, Sim-Änderungen.

## Schritte

1. Test über alle Welten: jeder Skin ist angewandt, ladbar und hat bei Fehlen den Basis-Rückfall.
2. Laden und Anwenden umsetzen.
3. Skins über `world_set` setzen, `world_check`.

## Fertig, wenn

- [x] AC-08 mit Tests grün; Sichtprüfung 🧑 offen.

## Prüfen

```bash
task check:diff
```

## Ergebnis

- AC-08 umgesetzt, geprüft (`task:check:diff` grün; `art/skins_tests.rs`, `props/plan_skins_tests.rs`, `game/skins_worlds_tests.rs`, `levels_tests.rs`). B-994/AC-03 verschoben (B-1320): das Spiel zeigt keine Gegner-Namen.
- B-996/AC-01, AC-02: Skins gesetzt, `world_check` ohne Fehler; Pagode nicht (B-1321), Barke nicht (B-989).
- AC-07: B-994 und B-996 warten nur auf Ralfs Sichtprüfung. Review (k3c-grafik): Pagode, Weltwechsel im Fensterpfad, falsche Fehler-Logs, Jungbaum behoben.
- Nebenbei: `runs_ref` seit WN2.3 rot (B-1319, behoben).
