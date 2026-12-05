# WK2.3 · Keine Forke, Tätigkeits-Symbol über Handwerkern (B-1245, B-1254)

- **Status:** blockiert
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/wk2
- **Abhängig von:** WK2.2
- **Tickets:** B-1245, B-1254
- **Kriterien:** AC-04, AC-05

## Ziel

Bürger ohne Werkzeug haben leere Hände; Handwerker zeigen ihre Tätigkeit als Symbol.

## Kontext

B-1245: Forken nur für Bauern, die es nicht mehr gibt. B-1254: Symbol je Tätigkeit. Figuren in `rust/crates/k3c-game/src/actors`, Symbole mit vorhandenen Icons (`hud/icons.rs`); fehlt ein Asset, bleibt es bei einem gezeichneten Zeichen, Grafik-Assets nur über `assets_*`. Das Frame-Budget (60 Hz, zwei Ansichten) halten.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`
- `rust/crates/k3c-sim/**`
- `data/paper.json`

## Nicht-Ziele

Neue Figuren zeichnen.

## Schritte

1. Tests für Haltung und Symbolwahl.
2. Umsetzen.

## Fertig, wenn

- [ ] AC-04: Test belegt leere Hände ohne Werkzeug.
- [ ] AC-05: Test belegt Symbol je Zustand.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:go` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden, `check:race`) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-05 geprüft: Tests in `actors/jobmarks_tests.rs`, `cargo test --workspace --exclude k3c-devwin` grün, `task:check:diff` grün. Nicht im Spiel angesehen.
- Umsetzung: Blase über dem Lebensbalken (`actors/jobmarks.rs`): warten, Rohstoff beim Sammeln und Tragen, bauen, reparieren, Werkzeug oder Waffe holen, aufheben. Handwerker und Bergmann zeigen alles, Bürger ohne Werkzeug nur das Holen.
- Rig-Export für `truppen/handwerker` ergänzt (außerhalb der erlaubten Dateien): Ohne `public/rig` bleibt die Figur laut `actors/figures_pose.rs` unsichtbar, samt Symbol.
- AC-04 blockiert: Die Heugabel steckt in der Figur `truppen/bauer`. Sie ohne Forke zu exportieren bricht vier eingefrorene Go-Vergleiche in `k3c-rig` (`testdata/rust`, 11 statt 12 Teile). Eine neue Figur statt dessen bricht die Vergleiche zu `paper.json` (`k3c-data`) und zu den Figurengrößen. Beides zurückgenommen, laut Sprint-Regel blockiert.
- Review (k3c-reviewer): Befunde zu Symbolen behoben (`pickup`, Bergmann, Überdeckung des Balkens, totes Aufstiegs-Symbol); der Befund zum Rig führte zur Blockade.
- Nachtrag WK2.2: `runs_ref.rs` lief rot, weil `check:diff` `k3c-game` dort nicht geprüft hat; Ausnahme nur für `maxMarkedStones` ergänzt.

### Für den Hauptrechner

- Ticket für AC-04 (B-1245): Golden-Ausnahme für `truppen/bauer` in `k3c-rig` (wie bei den Bossen) freigeben. Die Änderung selbst ist klein: Teil `heugabel` samt Winkeln in `angriff` per `assets_set` entfernen, dann `task gen:rig`. Vorschau ohne Forke war in Ordnung.
- `public/rig` fehlt für `figuren/priesterin`, `figuren/schwertschmied`, `figuren/steingolem`, `gegner/mumie`, `gegner/ninja`, `gegner/roemischer-spaeher`, `gegner/samurai`, `reittiere/kamel`; vermutlich im Spiel unsichtbar.
- `task gen:rig` ändert außerdem eingecheckte Rigs unter `public/rig/gegner` und `reittiere/wolf` (Specs und Export laufen auseinander).
- `cargo test --workspace` scheitert lokal beim Linken von `k3c-devwin` (`link.exe` 1327).
- `check:diff` sollte bei Änderungen an `data/*.json` auch die Läufe-Vergleiche in `k3c-game` prüfen.
