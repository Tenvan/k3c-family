# data/

## Responsibility

Configuration Data: einzige Quelle der Spielwerte (Balancing, Welten, Grafik-/Sound-Zuordnung, Werkzeug-Daten) als
JSON für natives Spiel, Simulation und Studio. Werte gehören hierher, nicht in den Code.

## Design

- Laden: `rust/crates/k3c-data/src/source.rs` liest aus dem Ordner in `K3C_DATA_DIR`, sonst `data/` neben der EXE, sonst
  die eingebetteten Dateien. Eigene Welten unter `worlds/` bleiben lokal, eingebettet wird nur `standard.json`.
- Spielregeln und Balancing:
  - `building-texts.json` (Name, Zweck und Wirkung je Gebäude, deutsch und englisch: Schilder, Tafel, Meldungen, Vorschau; B-1432),
  - `buildings.json` (Gebäude mit `hp`, `buildSeconds`, `cost`, Stufen, Spezialfelder je Art), `troops.json`,
    `enemies.json` (Gegner mit Tiefe, Stufe, Kampfwerten, Traits), `waves.json` (Wellentabelle, Mehrspieler-Zuschläge,
    `depthScaling`, `stealGold`), `bosses.json` (`bosses`, `endBosses`), `events.json` (Nacht-Events).
  - `economy.json` (Börse, Zahlziele `payRangeUnits`, Morgengold je Spieler und Tiefe, Sammelbares, Adern, Lager,
    Händler), `monarch.json` (Basiswerte, Reittier, Skill-Linien, `skills`, `presets`), `hub.json` (Hub-Stufen, `sites`,
    `islandSites`, `sitePlacement`, Händler, Startvorrat, Reisen), `difficulty.json` (`grades`), `goals.json`
    (Siegvarianten), `island-sizes.json` (erlaubte Chunk-Anzahlen), `guards.json` (Gegnerlager), `ruins.json`
    (`hpShare`, `kinds`), `ship.json` (Ausbau-Abschnitte des Schiffs), `light.json` (Plätze der Fackeln).
  - `biomes/` (eigene codemap) und `worlds/standard.json` (Standard-Welt mit Inseln, Tiefen, Planung).
- Kataloge zu den Welt-Schaltern (welche Welt was hat, steht in `features` der Welt-Datei; alle Zahlen vorläufig):
  - `cargo.json` (Fracht auf dem Schiff: Börse, Kiste, Plätze, drei Ladeplätze `bays`, Abschnitt `hold`), `coop.json` (Koop-Aktion Doppel-Truhe: `everyNth`, `goldFactor`), `companion.json` (Begleiter der Spieler 3 und 4, B-1333),
    `festival.json` (friedliche Insel und Fest nach dem Endboss, `fleeSpeedFactor`, `exitMarginUnits`), `hermits.json` (Einsiedler mit Hütte und Hub-Platz `hubSite`),
    `mounts.json` (Welt-Reittiere mit `sprite`-Schlüssel aus `paper.json`, `mountGate`), `weather.json` (Wetter je Welt, z. B. `taifun`, `flut`).
- Gemalte Welt: `painted/<ebene>.json` je Ebene (Farbtafeln der Tageszeiten, Licht, Verschattung, Zeilen der Stücke; Leser `k3c-data/src/painted*.rs`). Welche Ebenen es gibt, sagt `PAINTED_LEVELS` in `painted.rs`, nicht mehr `painted` in `look.json`. `sengoku`, `nil` und `britannien` sind die Oberwelt ihrer Welt (statt `forest`, B-1417) mit den gemeinsamen Stücknamen.
- Gegenden und Wahrzeichen in `painted/<ebene>.json`: `regions` am Kopf nennt die Gegenden mit Stimmung (`mood`; `home` = steht immer um die Siedlung, höchstens eine), `regions` an einer Zeile beschränkt sie auf diese Gegenden. Die erste Gegend hat keine Stimmung. `landmarks` nennt je Wahrzeichen seine Zeilen. Leser und Prüfung: `k3c-data/src/painted_regions.rs`.
- `painted-packs.json`: welche Quellgruppe der gemalten Grafik zum Paket welcher Ebenen gehört; `shared` nennt die mit Absicht gemeinsamen, `dress` den Ordner der eigenen Bilder je Welt, `levels` die Stücke einer Welt, die nur eine Ebene braucht, `pieces` jedes Stück, das der Start verlangt (Leser `k3c-game/src/art/pack_homes.rs`, Prüfung `art/complete.rs`, Abgleich mit `tools/paint` in `registry.test.ts`).
- Darstellung und Grenzen: `look.json` (Look-Profil `k2c` des Spiels), `sizes.json` (Größenstufen als Vielfaches der Monarchen-Höhe; `gemalteHaeuser`: Bildbreiten je Welt für die Orte der Häuser, B-1437),
  `story.json` (Obergrenzen der Geschichte in Welt-Dateien: `maxLineChars`, `maxLexicon`).
- Balancing-Tester: `balance-targets.json` (`margin`, `frozen`, `seedMode`, `seeds`, `targets`), `balance-hints.json`
  (Richtwerte von Kennzahlen und Hebeln).
- Natives Spiel und Darstellung: `paper.json` (Zuordnung Spielrolle → Bild `gruppe/id`, Höhen der Figuren; `weltbilder`, `leitmotive`, `seekarte` nur fürs Studio), `sounds.json`
  (Sound-Slots), `native.json` (`stepBudgetMs`, `slowLogEverySeconds`, `voyage.seconds`), `stresstests.json` (`presets` des
  Testing-Menüs).
- Asset-Werkzeuge: `asset-prompts.json` (Prompt-Vorlagen), `assets-recherche.json` (Recherche-Treffer je Slot),
  `assets-vorschlaege.json` (Asset-Vorschläge).

## Flow

1. Prozess-Start: Die Quelle wird gewählt (`K3C_DATA_DIR`, `data/` neben der EXE oder Einbettung).
2. `k3c-data` lädt die Dateien typisiert; Simulation, Level-Generator und Raum rechnen damit (Overrides einer Welt legt
   `rust/crates/k3c-sim/src/world` darüber).
3. Das native Spiel liest Darstellungswerte (`paper.json`, `sounds.json`, `light.json`, `native.json`,
   `stresstests.json`).
4. Das Studio schreibt Asset-Daten (`assets-recherche.json`, `asset-prompts.json`) und liest Werte für Doku und
   Welten-Editor.

## Integration

- Spiel: `rust/crates/k3c-data`, `k3c-sim`, `k3c-level`, `k3c-room`, `k3c-game`.
- Tests: `rust/crates/k3c-data` (`cargo test`).
