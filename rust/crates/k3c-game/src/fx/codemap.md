# rust/crates/k3c-game/src/fx/

## Responsibility

Gemalte Effekte der Welt (NG6, B-799; seit NW14 nur noch gemalt): Funken, Staub und Licht zu Sim-Ereignissen (Treffer, Tod,
Münzen, Bau, gefallen, Schlag, „kein Ziel“), Zauber, Status-Zeichen an Figuren, Warnflächen, Geschosse und der Himmels-Effekt
des Fests (Laternen, Fackeln, Blüten). Ohne geladene Blätter rechnet `fx` nur; ein fehlendes Blatt lässt nur sein Stück weg.

## Design

- `mod.rs`: `Fx` (Drawer auf `Layer::EFFECTS`, Listener), `Fx::new(lib, AuraSource)`, `Learned`
  (Lern-Ring passiver Skills), `default_aura_source`.
- Rechnen (rein, getestet): `effects.rs` (`Kind`, `Look`, `Motion`, `Effect`, `MAX_LIVE_PIECES`),
  `looks.rs` (Skill-Looks, `Piece`), `status.rs` (`StatusKind`, `Mark`, Farben und Höhen), `stage.rs` (`StageFx`: laufende
  Effekte und Marken einer Stufe; `event`, `expire`, `spawn`; `land` zeigt, was mit einem Zauber einschlägt; `enter` räumt bei anderer Welt auf), `texts.rs`, `pending.rs` (`aura_of` als Platzhalter).
- Zeichnen (Entscheidung 015): `painted.rs` (`Show`: Pinsel, Licht, Punktlichter; `leaf_of` holt ein Blatt und meldet ein
  fehlendes an `art::asked`; `Fx::draw_painted`; `luck_of` streut fest aus Takt und Stelle), `painted_ambush.rs` (Laub und Klinge beim Hinterhalt des Ninjas, B-1431), `painted_leaves.rs` (`leaves`: Ereignis → Blatt unter
  `gemalt/effekte`; `dress`: Dauer aus dem Blatt, Grenze je Stelle), `painted_marks.rs` (Warnring, Zauber, Status als
  Lichtschein), `painted_shots.rs` (`Flights`: Pfeile im Bogen vom Schützen, Münzen aus dem Geldsack, Fest). Statt einer
  Schadenszahl fliegen Splitter, „kein Ziel“ ist ein Zeichen. Die Blätter malt `tools/paint/assets/effects`. Welche es
  geben muss, prüft der Start (`art/effect_sheets.rs` › `NEEDED`). `painted_bars.rs`: Goldbalken für Schild (über der Krone) und Ausdauer (unter den Hufen).
- Gemalte Zauber: `spells_recipes.rs` (`RECIPES`: Fertigkeit → Blatt unter `gemalt/zauber`, Ablauf `Act`, Glut), `spells.rs`
  (`Spells`: aus `skillCast` ein `Cast`; Dauerzauber enden mit Schild, letztem Gefecht, Sturm oder Dauer; `wait` verzögert Treffer bis
  zum Einschlag, `flash` fragt das Blitz-Kontingent, `hush` nimmt den Marken den alten Schein und sagt den Kronen des Spotts ihren Beginn), `spells_light.rs` (`glows`:
  Punktlichter als Tafel), `spells_draw.rs` (Sammeln, Flug, Einschlag, Gewitter; höchstens `LAMPS` Lichter je Bildhälfte).
  Zeiten und Umkreis kommen aus `art::spelltime`, Blitze zählt `art::flashes` gemeinsam mit den Todesblitzen aus `actors`. `Behind` ist der zweite Zeichner hinter den Figuren (Flammen des letzten Gefechts, brennender Boden).
  Fehlt ein Zauberblatt, bleibt der Lichtschein aus `painted_marks::skill`.
- Warnflächen (B-1370): `warnzones.rs` liest sie aus der Welt (`Enemy::warn`, verwaister Splitter aus `projectiles[].ground`, Flammenflächen mit
  `warn_in`): Ort, Halbmesser und Fortschritt, zwischen zwei Takten fließend (`Effects::lag`). `painted_hazards.rs`
  zeichnet sie (rote Fläche, anschwellender Ring, Pfosten an beiden Rändern; nichts blitzt).
- Brennender Boden der Bosse: `hazards.rs` rechnet aus der Welt des Frames (`blaze`, `burning`); `painted_hazards.rs` malt ihn:
  `effekte/glutriss` deckt genau den Schadensbereich, `effekte/bodenfeuer` brennt vor und hinter den Figuren.
  Blätter aus `tools/paint/assets/depths` (Paket der Tiefen), ohne sie ein Glutring.
- Flächenschlag: `slams.rs` nimmt Ort und Halbmesser aus den Ereignissen `strike` (`ability: aoe`) und `splash` (`slam_of`), Stoff je Boss.
  `painted_weather.rs` malt Taifun und Sandsturm (die Flut gehört zum Fluss: `world/painted/flood.rs`, Wasserstand `tide.rs`, Linie im Shader `water.wgsl`); den Himmel dahinter verdunkelt `world::water_weather`.
  `painted_slams.rs` malt Riss (genau bis zum Halbmesser), Staubwelle und Brocken als Funktion der Zeit.
  Dasselbe `slam_of` nutzt `game/quake.rs` für das Beben der Kamera (alle Stufen, „Blitze aus“ schaltet es ab).
- `festival.rs` rechnet das Fest (`Sky`, `sky_of`, Orte von Laternen, Fackeln, Blüten), gemalt in `painted_shots.rs`.
- `paint.rs`: aufsteigende Texte (`rising`, z. B. „voll“ am Ladeplatz) mit gemerkten Breiten, `at`, `rgba`.

## Flow

`listen` (je Frame): `outline.sweep`, je Stufe `StageFx` holen, `expire`, Ereignisse des Frames
(`Frame::events_of`) per `event` anlegen, Lern-Ringe und Auren ergänzen; Zeit nur aus `ShowClock` (`Frame::clock` ohne Pausen), kein Zufall. `stage.painted`
gibt die Blätter vor (`dress` in `spawn`), `flights.update` merkt neue Geschosse. `draw` ändert nichts außer gemessenen Textbreiten und zeichnet Effekte, Status und Geschosse in die Zellen.

## Integration

- Abhängigkeiten: `view` (`Frame`, `Cell`, `Layer`, `Drawer`, `Listener`, `settings`), `art::Library` (Schrift, gemalte Blätter), `k3c-sim` (`World`, `Player`), `k3c-platform`.
- Konsument: `game` (u. a. `devwinhost`, `packages`).
