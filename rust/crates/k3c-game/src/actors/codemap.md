# rust/crates/k3c-game/src/actors/

## Responsibility

Zeichnet die Figuren aus dem Spielzustand: Monarchen auf dem Reittier, Truppen je Beruf, Gegner und Bosse, dazu
Lebensbalken, Markierungen und Kampfzeichen, alles aus gemalten Blättern (Entscheidung 015). Fehlt ein Blatt, bleibt die Stelle leer.

## Design

- `mod.rs`: `Actors` (Drawer, Listener) mit `figs: BTreeMap<Key, Figure>` und `Catalog`; `new(lib)` lädt den
  Katalog (Fehler → Log, keine Figuren), `assets` löst nur die Welt-Skins auf. `lib` ist `Rc<RefCell<Library>>`.
- `catalog.rs`: Zuordnung Rolle → Blatt aus den Daten (`Catalog`, `Look`, `BossEntry`, `load_catalog`; `player`, `enemy`,
  `world_mounts`, `depth_kinds`). `sizes.rs`: Größenstufen aus `data/sizes.json`.
- `anim.rs`: reine Funktionen Zustand → Animation (`Want`, `Motion`, `figure_want`, `anim_time`).
- `figures.rs` / `figures_pose.rs`: `Figure`, `Key`, Anlegen (`figure`), `apply`, Warnungen;
  `riders.rs`: Reiterblatt des Monarchen, bis zum Laden das bisherige, ohne eigenes Blatt das Pferd.
- `painted.rs`: das Blatt der Figur zeichnen (`draw_painted`), Gangart nach Tempo (`painted_gait`) und Strecke (`stride`),
  Krone, Last, zweiter Spieler, Glut.
- `lurk.rs`: Ninja von Sengoku (B-1431): Hocke hinter dem Busch, der mit ihm kommt und vergeht, Glut der Augen nach Dunkelheit, Treffer; verliert er die Ausrüstung, zuckt er und verblasst über dem Bauern.
- `jobmarks.rs`: Zeichen der Handwerker: Goldpunkte für Wartende und das Icon, das einer holt.
- `gestures.rs`: Schwerthieb des Königs aus `strike`, Gesten der Zauber und Schilde aus `skillCast` (Höhepunkt nach
  `art/spelltime.rs`), eigene Blätter und Blick der Bosse. `fallen.rs`: Sturz gefallener Gegner und Bosse aus `kill` und
  `bossDefeated`, nach einem Zauber erst beim Einschlag, volle Todesblitze nur aus dem Kontingent `art::flashes`, das `fx` mitbenutzt; leer bei neuer Welt.
- `walk.rs`: vier Bewegungen der gemalten Leute (B-1420): stehen, gehen (`gang`), schnell gehen (`eilig`), laufen (`lauf`, Feind in
  Hörweite oder auf der Flucht; bei Bürgern nach `Troop::near_foe`, damit Bild und Fluchttempo zusammen wechseln); derselbe Fuß bleibt beim Wechsel, Umdrehen und Anhalten auf seiner Stelle.
  `halt.rs`: Anhalten nur nach vorn, höchstens 0,3 Units, und kurzes Überblenden zwischen Gang und Stand. `footing.rs`: Fußpunkte `nah` und `fern` der Blätter.
- `windup.rs`: Ausholen zu angekündigten Schlägen (B-1370): Das Blatt `angriff` bzw. `ruf` wird so gestreckt, dass sein Treffermoment auf den Schlag fällt.
- `foes.rs`: Gegner je Takt; der Schlag steigt so ein, dass er im Treffermoment des Manifests sitzt (`Painted::hit`, ohne Angabe
  `painted::lead`), Schatten schwebender Wesen. `swarm.rs`: Platz, Takt und Helligkeit im Schwarm. `call.rs`: Bewegung `ruf` der Bosse aus `Enemy::aoe_in` und
  der Lebensphase; der Boss steht dabei im Bild still und holt danach auf (`Figure::place`).
- `towers.rs`: Schützen auf gemalten Türmen (Merkpunkt `platz`, Brüstung `+brust` über den Figuren).
- `draw.rs`: `ActorsDrawer`, `draw_figure`. `marks.rs`, `markdraw.rs`, `combatmarks.rs`, `painted_signs.rs` (`Badge`, `ground_sign`: alle Zeichen einer Figur): Balken, Beute- und
  Last-Anzeigen, Spielermarker, Krone, Banner, Schild; Ringe der Spieler und Kränze der Gruppen liegen am Boden unter den Figuren, nichts davon im Startfilm und in der Kulisse. `festival.rs`: tanzende Bürger und jubelnde Truppen im Hub
  (`festival_want`).

## Flow

Je Frame: `listen` gleicht die Figuren über stabile IDs mit der Welt ab, wählt Pose und Animation; `draw` zeichnet
nur, danach die Marken.

## Integration

- Abhängigkeiten: `art` (Library, Painted, Brush), `view` (`Frame`, `Layer`, `Drawer`, `Listener`), `k3c-sim` (`state::World`), `k3c-data` (`Source`), `k3c-platform` (`Canvas`, Log).
- Konsumenten: `game` (Paketbildung), `props`, `replay`.
