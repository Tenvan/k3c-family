# rust/crates/k3c-game/src/world/

## Responsibility

Welt je Spielerzelle: Kamera mit Totzone und Stufengrenzen, die gemalte Welt (Himmel, Kulisse, Boden, Wald, Fluss, Licht), Fackeln, Himmel des Taifuns und Schleier der Nacht. Eine andere Grafik gibt es nicht: Ohne gemalte Ebene bleibt die Zelle leer.

## Design

- Paketkopf: `mod.rs` (`World` als Zustand, `Parts`, `new`, `register_look`, `stage_of`, `Part`, `LayerDrawer`, `Far` als `CameraRule`); `fx.rs` (`EFFECTS`, `on`, `set`: Bitmaske zum Abschalten einzelner Effekte, Start über `K3C_FX_OFF`; es gibt nur `haze`).
- Kamera (reine Rechnung): `camera.rs` (`Cameras`, `follow`, `enter`, `fade`, `target_x`, `chase`, `clamp_x`, `half_units`, `DEAD_ZONE`, `FOLLOW_RATE`).
- Gemalte Welt (Entscheidung 015): `painted/`, je Ebene aus `data/painted/<ebene>.json`. `mod.rs` hält je Ebene Tabelle, Stücke und Bestand je Spieler (`Levels`; eine Ebene mit kaputter Datei bleibt allein leer) und baut die Szene; `pieces.rs` sucht die Stücke der Zeilen, `ready.rs` nennt sie dem Lader und wählt den eigenen Fluss der Ebene (`river`; fehlt ihm ein Bild, bleibt der bisherige); `heaven.rs` Farbtafel der Stunde und Hauptquelle (Sonne, Mond, Loch, ferne Glut); `cover.rs` Verschattung und der Schleier, über den Waldgrund und Strahlen am Waldrand auslaufen (unter Tage überall 1); `scenery.rs` zeichnet die Zeilen, `scatter.rs` die Streuung und ihre Lampen, `trees.rs` und `woods.rs` die Bäume der Simulation; `lamps.rs` Punktlichter und Fackeln; `places.rs` Orte je Chunk-Art (`places`: einzeln mit Abstand zu Bauplätzen und Rohstoffen, Strecken wie Gleise über Nachbarchunks), `lava.rs` Lavastreifen auf dem Weg (`places.lava`); `tide.rs` Stand der Flut (Uferlinie, Tiefe und Kante der Sperre aus Tageszeit und `flood_zones`, reine Rechnung), `flood.rs` zeichnet sie (Hub des Flusses, Schaum, Halme, Kräuseln). Liegt das Gebiet des Endbosses (`props/boss_ground.rs`) im Paket der Ebene, steht dort keine Deko mit `clear` (`Keep` in `mod.rs`, `ground_tests.rs`). `World::draw_painted` zeichnet je `Part` und ergänzt fern `draw_weather_sky`, vorn `draw_painted_veil` (Sandsturm halb, wenn `effect_sheets::covers` den gemalten Staub meldet). Fehlende Ebenen und Blätter melden sich im Test über `art::asked::lack`. Regen, Wind und Sand malt `fx/painted_weather.rs`. `draw_painted_veil` deckt die ganze Zelle. `seal_tests.rs` prüft, dass der Wald genau gleich zeichnet.
- Gegenden und Wahrzeichen (B-1393, B-1394): `painted/regions.rs` (Lage je Insel nur aus dem Weltseed, weicher Übergang, Stimmung je Bildhälfte; `K3C_REGION=<Nr>` erzwingt eine Gegend), `painted/landmarks.rs` (große Stücke, Nachbarn verschieden), `painted/keep.rs` (`fixed`: Plätze, denen sie ausweichen). Buntes Laub wird nachts gedämpft (`Mood::after_dark`).
- Wetter: `event_veil.rs` (`draw_painted_veil`: Schleier von Sandsturm und Nebel über die ganze Zelle), `water_weather.rs` (`draw_weather_sky`: gemalte Wolkenbank `effekte/taifun-bank` und Schleier des Taifuns); welche Wetterlage gilt, sagt `view/weather.rs`.
- Licht: `light.rs` (`LightData`, `load_light`, `for_each_torch_at`, `daylight`, `torch_flicker`, `light_asset`: Fackelbild je Gebäude, die Welt tauscht ihr eigenes über `dress`, `TORCH_LIFT`), `tint.rs` (`event_tint`, `weather_haze`). Gezeichnet wird das Licht in der Szene der gemalten Welt, die Fackeln in `painted/lamps.rs`.

## Flow

- Kamera: `Far::follow` (`CameraRule`) ruft `Cameras::follow`: Ziel aus `target_x` (Monarch), weiches Nachziehen mit Totzone, Klemmen auf die Stufenbreite; beim ersten Bild und bei Stufen- oder Inselwechsel (`enter`, `StageKey`) springt sie, `fade` liefert das Abblenden danach.
- Ebenen: `new` meldet sechs Drawer in fester Reihenfolge: fern, mitte, nah, Boden (`Layer::FAR`, `MID`, `NEAR`, `GROUND`), Fackeln auf `ACTORS` und der Vordergrund mit Ufer und Wasser auf `HUD`, damit sich auch Effekte spiegeln. `Layer::RIVER` hat keinen Zeichner mehr.

## Integration

- Abhängigkeiten: `view` (`Frame`, `Cell`, `Camera`, `Layer`, `Drawer`, `CameraRule`, `weather`), `k3c_platform` (`Canvas`, `Scene`, `Flow`), `k3c_sim` (`World`, `CycleInfo`, Wetter-Ansicht), `k3c_data` (`look::current`, `painted_tables`, `light.json`), `art::Library` und `art::Painted`.
- Konsumenten: `game` (Anmeldung von `world::new` als Drawer und Kamera-Regel, siehe `Parts`), `replay` und Aufrufer, die `world::register_look` brauchen.
