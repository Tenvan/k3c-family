# rust/crates/k3c-game/src/fx/

## Responsibility

Effekte der Welt (NG6, B-799): Ring und Partikel zu Sim-Ereignissen (Treffer, Tod, Münzen, Bau, gefallen, Schlag,
„kein Ziel“), Skill-Wirkungen, Status-Markierungen an Figuren, Warnkreise, Geschosse, Schadenszahlen und der Himmels-
Effekt des Fests (Laternen, Fackeln, Blüten).

## Design

- `mod.rs`: `Fx` (Drawer auf `Layer::EFFECTS`, Listener, `AssetSource`), `Fx::new(lib, AuraSource)`, `Learned`
  (Lern-Ring passiver Skills), `COIN_ASSET`/`COIN_ANIM`, `default_aura_source`.
- Rechnen (rein, getestet): `effects.rs` (`Kind`, `Look`, `Motion`, `Effect`, Blitz-Grenzen `MAX_FLASHES_PER_SECOND`),
  `looks.rs` (Skill-Looks, `Piece`), `status.rs` (`StatusKind`, `Mark`, Farben und Höhen), `stage.rs` (`StageFx`: laufende
  Effekte und Marken einer Stufe; `event`, `expire`, `spawn`; `land` zeigt, was mit einem Zauber einschlägt; `enter` räumt bei anderer Welt auf), `texts.rs`, `pending.rs` (`aura_of` als Platzhalter).
- Gemalte Stufen (Entscheidung 015): `painted.rs` (`Show`: Pinsel, Licht, Punktlichter; `Fx::draw_painted`; `art_for`
  entscheidet, `luck_of` streut fest aus Takt und Stelle), `painted_leaves.rs` (`leaves`: Ereignis → Blatt unter
  `gemalt/effekte`; `dress`: Dauer aus dem Blatt, Grenze je Stelle), `painted_marks.rs` (Warnring, Zauber, Status als
  Lichtschein), `painted_shots.rs` (`Flights`: Pfeile im Bogen vom Schützen, Münzen aus dem Geldsack, Fest). Schadenszahlen
  entfallen dort, „kein Ziel“ ist ein Zeichen. Die Blätter malt `tools/paint/assets/effects`. `NEEDED` nennt die Blätter, ohne
  die alle Effekte beim Papierschnitt bleiben. `painted_bars.rs`: Goldbalken für Schild (über der Krone) und Ausdauer (unter den Hufen).
- Gemalte Zauber: `spells_recipes.rs` (`RECIPES`: Fertigkeit → Blatt unter `gemalt/zauber`, Ablauf `Act`, Glut), `spells.rs`
  (`Spells`: aus `skillCast` ein `Cast`; Dauerzauber enden mit Schild, letztem Gefecht, Sturm oder Dauer; `wait` verzögert Treffer bis
  zum Einschlag, `flash` fragt das Blitz-Kontingent, `hush` nimmt den Marken den alten Schein und sagt den Kronen des Spotts ihren Beginn), `spells_light.rs` (`glows`:
  Punktlichter als Tafel), `spells_draw.rs` (Sammeln, Flug, Einschlag, Gewitter; höchstens `LAMPS` Lichter je Bildhälfte).
  Zeiten und Umkreis kommen aus `art::spelltime`, Blitze zählt `art::flashes` gemeinsam mit den Todesblitzen aus `actors`. `Behind` ist der zweite Zeichner hinter den Figuren (Flammen des letzten Gefechts, brennender Boden).
  Fehlt ein Zauberblatt, bleibt der Lichtschein aus `painted_marks::skill`.
- Brennender Boden der Bosse: `hazards.rs` rechnet aus der Welt des Frames (`blaze`: Zustand einer Fläche aus `World::hazards`; `herald`:
  Glutschein aus `Enemy::aoe_in`, weil die Simulation Flächen ohne Vorwarnung legt; `stands`) und zeichnet ihn im Papierschnitt.
  `painted_hazards.rs` malt ihn: `effekte/glutriss` deckt genau den Schadensbereich, `effekte/bodenfeuer` brennt vor und hinter den Figuren;
  derselbe Riss kündigt den Flächenschlag stehender Bosse an. Blätter aus `tools/paint/assets/depths` (Paket der Tiefen), ohne sie ein Glutring.
- Flächenschlag: `slams.rs` erkennt ihn am Ereignis `strike` ohne `hit` und daran, dass `Enemy::aoe_in` eben wieder voll ist (`slam_of`:
  Ort, Halbmesser der Fähigkeit, Stoff je Boss; Elite kleiner, weil das Ereignis ihren Bereich nicht nennt; `Watch` verwirft je Ebene den zweiten Hieb und Hiebe kurz nach
  `bossSpawned` und `bossPhase`, die die Wartezeit ohne Schlag auf voll stellen).
  `painted_slams.rs` malt Riss (genau bis zum Halbmesser), Staubwelle und Brocken als Funktion der Zeit, nur in gemalten Stufen.
  Dasselbe `Watch` nutzt `game/quake.rs` für das Beben der Kamera (alle Stufen, „Blitze aus“ schaltet es ab).
- Zeichnen im Papierschnitt: `paint.rs` (`Painter`: Vorlagen, gemessene Textbreiten; `ring_at`, `line`, `stamp`, `projectile_color`),
  `paintmarks.rs` (Marken: Betäubung, Sturm, Letztes Gefecht), `festival.rs` (`Sky`, `sky_of`, `draw`).

## Flow

`listen` (je Frame): `outline.sweep`, je Stufe `StageFx` holen, `expire`, Ereignisse des Frames
(`Frame::events_of`) per `event` anlegen, Lern-Ringe und Auren ergänzen; Zeit nur aus `ShowClock` (`Frame::clock` ohne Pausen), kein Zufall. In gemalten Stufen gibt `stage.painted`
die Blätter vor (`dress` in `spawn`), `flights.update` merkt neue Geschosse. `draw` ändert nichts außer gemessenen Textbreiten und zeichnet Effekte, Status und Geschosse in die Zellen.

## Integration

- Abhängigkeiten: `view` (`Frame`, `Cell`, `Layer`, `Drawer`, `Listener`, `settings`), `art::Library` (Schrift, Münz-Sheet), `k3c-sim` (`World`, `Player`), `k3c-platform`.
- Konsument: `game` (u. a. `devwinhost`, `packages`).
