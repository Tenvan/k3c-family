# rust/crates/k3c-game/src/actors/

## Responsibility

Zeichnet die Figuren aus dem Spielzustand: Monarchen auf dem Reittier, Truppen je Beruf, Gegner und Bosse, dazu
Lebensbalken, Markierungen und Kampfzeichen. Figuren mit Teile-Baum laufen als Rig, `requisite`-Figuren als Sheet.
Port von `native/k3c-game/actors/*.go`.

## Design

- `mod.rs`: `Actors` (Drawer, Listener, `AssetSource`) mit `figs: BTreeMap<Key, Figure>`, `Catalog`, `Painter`, `Ink`;
  `new(lib)` lädt den Katalog (Fehler → Log, keine Figuren), `check_rigs` prüft die Rigs mit der Zeichenfläche.
  `lib` ist `Rc<RefCell<Library>>` (Abweichung von Go).
- `catalog.rs`: Zuordnung Rolle → Asset aus den Daten (`Catalog`, `Look`, `BossEntry`, `load_catalog`; `player`,
  `mount_of`, `enemy`, `sheet_assets`). `sizes.rs`: Größenstufen aus `data/sizes.json`. `levels.rs`: Sheets je Tiefe. `placeholder.rs`: nicht ladbares Boss-Sheet wird Platzhalter (B-1322).
- `anim.rs`: reine Funktionen Zustand → Animation und Gangart (`Want`, `Motion`, `figure_want`, `monarch_want`,
  `anim_time`, `sheet_frame`, `mount_gait`).
- `figures.rs` / `figures_pose.rs`: `Figure`, `Key`, Anlegen (`figure`, `ensure_actors`), `apply`, Warnungen;
  `riders.rs`: Reiterblatt des Monarchen, bis zum Laden das bisherige;
  `pose.rs`: Pose im Takt fortschreiben (`advance_all`, `MAX_POSE_STEP`).
- `painted.rs`: gemalte Figuren (Entscheidung 015): Blatt mit dem Namen des Papier-Assets statt Rig oder Sheet, Gangart nach
  Strecke (`stride`), Krone, Last, zweiter Spieler, Glut; fehlt es, bleibt die alte Figur.
- `jobmarks.rs`: Tätigkeits-Blase im Papierschnitt; gemalt nur Goldpunkte für Wartende und das Icon, das einer holt.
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
- `towers.rs`: Schützen auf gemalten Türmen (Merkpunkt `platz`, Brüstung `+brust` über den Figuren). `gauge.rs`: Lebens- und
  Baubalken in Goldfassung, auch für `props`.
- `draw.rs`: `ActorsDrawer`, `draw_figure`, Tönung. `marks.rs`, `markdraw.rs`, `combatmarks.rs`, `painted_signs.rs` (`Badge`, `ground_sign`: alle Zeichen einer gemalten Figur, nie Papier): Balken, Beute- und
  Last-Anzeigen, Spielermarker, Krone, Banner, Schild; Ringe der Spieler und Kränze der Gruppen liegen am Boden unter den Figuren, nichts davon im Startfilm und in der Kulisse. `festival.rs`: tanzende Bürger und jubelnde Truppen im Hub
  (`festival_want`).

## Flow

Je Frame: `listen` gleicht die Figuren über stabile IDs mit der Welt ab, wählt Pose und Animation und schreibt
Animation und Umhang aller Rig-Figuren fort; `draw` zeichnet nur (Rig über `art::Actor`/`Painter`, sonst Sheet), danach
die Marken. Rigs gibt es nur in Standbildern (`still/`), dort lädt der Aufrufer ihre Bilder vorher (`Library::load_rigs`);
das Spiel lädt keine (`rig_dir` leer) und zeichnet gemalte Figuren.

## Integration

- Abhängigkeiten: `art` (Library, Painter, Actor), `view` (`Frame`, `Layer`, `Drawer`, `Listener`, `roles::AssetSource`), `k3c-sim` (`state::World`), `k3c-data` (`Source`), `k3c-platform` (`Canvas`, Log).
- Konsumenten: `game` (Paketbildung), `props`, `replay`, `still`.
