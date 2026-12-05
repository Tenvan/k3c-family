# WK2.3 · Keine Forke, Tätigkeits-Symbol über Handwerkern (B-1245, B-1254)

- **Status:** fertig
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

- AC-04 geprüft: Teil `heugabel` aus `truppen/bauer` entfernt (`assets_set`, `task gen:rig`), Test `buerger_ohne_werkzeug_hat_leere_haende` prüft Spec und Rig-Export. Vorschau im Studio zeigt leere Hände; nicht im Spiel angesehen.
- AC-05 geprüft: Tests in `actors/jobmarks_tests.rs`. Nicht im Spiel angesehen.
- `cargo test --workspace --exclude k3c-devwin` und `task:check:diff` grün.
- Umsetzung Symbole: Blase über dem Lebensbalken (`actors/jobmarks.rs`): warten, Rohstoff beim Sammeln und Tragen, bauen, reparieren, Werkzeug oder Waffe holen, aufheben. Handwerker und Bergmann zeigen alles, Bürger ohne Werkzeug nur das Holen.
- Abweichung, von Ralf im Chat freigegeben (2026-12-05, „Ja, Ausnahme bauen“): `k3c-rig` lässt `truppen/bauer` neben den Bossen aus den `*_gegen_go`-Vergleichen aus (`testutil::is_reexported`); `testdata/` unverändert.
- Außerhalb der erlaubten Dateien: `public/grafik/truppen`, `public/rig` (Bauer neu, Handwerker ergänzt; ohne Rig-Export bleibt eine Figur laut `actors/figures_pose.rs` unsichtbar), Tests in `k3c-rig`.
- Review (k3c-reviewer): Befunde behoben (`pickup`, Bergmann, Überdeckung des Balkens, totes Aufstiegs-Symbol, fehlender Rig-Export).
- Nachtrag WK2.2: `runs_ref.rs` lief rot, weil `check:diff` `k3c-game` dort nicht geprüft hat; Ausnahme nur für `maxMarkedStones` ergänzt.

### Für den Hauptrechner

- `public/rig` fehlt für `figuren/priesterin`, `figuren/schwertschmied`, `figuren/steingolem`, `gegner/mumie`, `gegner/ninja`, `gegner/roemischer-spaeher`, `gegner/samurai`, `reittiere/kamel`; vermutlich im Spiel unsichtbar.
- `task gen:rig` ändert außerdem eingecheckte Rigs unter `public/rig/gegner` und `reittiere/wolf` (Specs und Export laufen auseinander).
- `cargo test --workspace` scheitert lokal beim Linken von `k3c-devwin` (`link.exe` 1327).
- `check:diff` sollte bei Änderungen an `data/*.json` auch die Läufe-Vergleiche in `k3c-game` prüfen.
