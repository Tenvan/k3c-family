//! Port von `native/k3c-game/actors/figures_test.go`.

use std::rc::Rc;

use k3c_sim::state::{Enemy, Player, Site, Troop, World as SimWorld};

use super::*;
use crate::actors::anim::{ANIM_ATTACK, ANIM_IDLE, ANIM_RUN, GAIT_GALLOP, GAIT_STAND, GAIT_WALK};
use crate::actors::catalog::UNIT_PX;
use crate::actors::new;
use crate::view::frame::Stage;

/// newTestDrawer: Drawer ohne Grafik (lib `None`); Listen rechnet die Posen trotzdem.
fn new_test_drawer() -> Actors {
    let d = new(None);
    assert!(d.cat.is_some(), "kein Katalog");
    d
}

fn frame_of(clock: f64, w: &SimWorld) -> Frame {
    Frame {
        clock,
        stages: vec![Stage {
            index: 0,
            level: "wald".to_string(),
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        ..Frame::default()
    }
}

fn key(class: Class, id: i64) -> Key {
    Key { stage: 0, class, id }
}

fn player(id: i64, index: i64, x: f64) -> Player {
    Player {
        id,
        index,
        x,
        ..Player::default()
    }
}

// Beispiel B-796: Zwei Monarchen reiten in entgegengesetzte Richtungen; jeder blickt in seine Richtung, Gangart je
// Monarch eigen.
#[test]
fn two_monarchs_own_gait_and_facing() {
    let mut d = new_test_drawer();
    let mut w = SimWorld {
        players: vec![
            Player {
                vx: 5.0,
                facing: 1,
                ..player(1, 0, 10.0)
            },
            Player {
                vx: -1.0,
                facing: -1,
                ..player(2, 1, 12.0)
            },
        ],
        ..SimWorld::default()
    };
    d.listen(&frame_of(1.0, &w));
    let (a, b) = (&d.figs[&key(Class::Player, 1)], &d.figs[&key(Class::Player, 2)]);
    assert!(!a.left && b.left, "Blickrichtung: {} {}", a.left, b.left);
    assert!(
        a.pose.gait == GAIT_GALLOP && b.pose.gait == GAIT_WALK,
        "Gangarten {:?} {:?}",
        a.pose.gait,
        b.pose.gait
    );
    assert!(
        a.look.variant.is_empty() && b.look.variant == "spieler2" && a.shift != b.shift,
        "Variante oder Versatz gleich: {:?} {:?}",
        a.look,
        b.look
    );
    w.players[0].vx = 0.0; // steht: Blick bleibt
    w.players[0].facing = 0;
    d.listen(&frame_of(1.1, &w));
    let a = &d.figs[&key(Class::Player, 1)];
    assert!(!a.left && a.pose.gait == GAIT_STAND, "stehender Monarch: {:?}", a.pose);
}

// Smoke Bomb: Der unsichtbare Monarch wird fast durchsichtig, danach wieder deckend.
#[test]
fn monarch_stealth_alpha() {
    let mut d = new_test_drawer();
    let mut w = SimWorld {
        players: vec![Player {
            stealth_for: 2.0,
            ..player(1, 0, 10.0)
        }],
        ..SimWorld::default()
    };
    d.listen(&frame_of(1.0, &w));
    let fg = &d.figs[&key(Class::Player, 1)];
    assert!(
        fg.alpha == STEALTH_MAX,
        "unsichtbar: alpha {}, erwartet {STEALTH_MAX}",
        fg.alpha
    );
    w.players[0].stealth_for = 0.0;
    d.listen(&frame_of(1.1, &w));
    let fg = &d.figs[&key(Class::Player, 1)];
    assert!(fg.alpha == 1.0, "sichtbar: alpha {}, erwartet 1", fg.alpha);
}

// Truppen und Gegner: Richtung aus der Bewegung, Turm hebt die Truppe, Fliehen blendet, Fledermaus fliegt,
// verschwundene Figuren fallen heraus, ein Berufswechsel legt die Figur neu an.
#[test]
#[allow(clippy::too_many_lines)]
fn troops_and_enemies() {
    let mut d = new_test_drawer();
    let troop = |id: i64, kind: &str, x: f64, tower_id: Option<i64>| Troop {
        id,
        kind: kind.to_string(),
        x,
        tower_id,
        ..Troop::default()
    };
    let enemy = |id: i64, kind: &str, x: f64, fleeing: bool| Enemy {
        id,
        kind: kind.to_string(),
        x,
        fleeing,
        ..Enemy::default()
    };
    let mut w = SimWorld {
        sites: vec![Site {
            id: 7,
            x: 20.0,
            ..Site::default()
        }],
        troops: vec![troop(1, "archer", 20.0, Some(7)), troop(2, "vagrant", 5.0, None)],
        enemies: vec![enemy(3, "goblin", 30.0, true), enemy(4, "bat", 15.0, false)],
        ..SimWorld::default()
    };
    d.listen(&frame_of(1.0, &w));
    w.enemies[0].x = 30.5;
    d.listen(&frame_of(1.1, &w));
    let archer = &d.figs[&key(Class::Troop, 1)];
    let gob = &d.figs[&key(Class::Enemy, 3)];
    let bat = &d.figs[&key(Class::Enemy, 4)];
    assert!(
        archer.lift == TOWER_LIFT && archer.left, // nächster Gegner: Fledermaus links
        "Bogenschütze auf dem Turm: lift {}, links {}",
        archer.lift,
        archer.left
    );
    assert!(
        !gob.left && gob.pose.anim == ANIM_RUN && gob.alpha == FLEE_ALPHA,
        "fliehender Goblin: {:?} left {} alpha {}",
        gob.pose,
        gob.left,
        gob.alpha
    );
    assert!(
        bat.lift == 130.0 / UNIT_PX && bat.look.sheet,
        "Fledermaus: lift {}",
        bat.lift
    );
    let old_look = d.figs[&key(Class::Troop, 2)].look.clone();
    w.troops[1].serve();
    w.enemies.truncate(1);
    d.listen(&frame_of(1.2, &w));
    assert!(
        !d.figs.contains_key(&key(Class::Enemy, 4)),
        "verschwundene Fledermaus bleibt"
    );
    let nw = &d.figs[&key(Class::Troop, 2)];
    assert!(
        nw.look != old_look && nw.look.asset == "truppen/bauer",
        "Bauer nicht neu angelegt: {:?}",
        nw.look
    );
}

// Unbekannte Arten erscheinen nicht (Meldung einmal), die Pause hält die Darstellungszeit an.
#[test]
fn unknown_kind_and_pause() {
    let mut d = new_test_drawer();
    let w = SimWorld {
        enemies: vec![Enemy {
            id: 1,
            kind: "gibtsnicht".to_string(),
            ..Enemy::default()
        }],
        ..SimWorld::default()
    };
    d.listen(&frame_of(1.0, &w));
    d.listen(&frame_of(2.0, &w));
    let wk = WarnKey {
        what: "gegner".to_string(),
        name: "gibtsnicht".to_string(),
    };
    assert!(
        d.figs.is_empty() && d.warned.get(&wk).copied().unwrap_or(false),
        "unbekannter Gegner: {} Figuren",
        d.figs.len()
    );
    let mut f = frame_of(3.0, &w);
    f.paused = true;
    d.listen(&f);
    assert!(d.now == 1.0, "Zeit läuft in der Pause: {}", d.now);
}

// RU62.9 (B-1000): Jeder Monarch reitet das Reittier aus seinem Zustand, auch zwei verschiedene Tiere nebeneinander;
// ohne gekauftes Tier das Standard-Pferd.
#[test]
fn each_monarch_rides_the_mount_of_its_state() {
    let mut d = new_test_drawer();
    let w = SimWorld {
        players: vec![
            Player {
                mount: "camel".to_string(),
                ..player(1, 0, 10.0)
            },
            Player {
                mount: "sengokuHorse".to_string(),
                ..player(2, 1, 12.0)
            },
            player(3, 2, 14.0),
        ],
        ..SimWorld::default()
    };
    d.listen(&frame_of(0.0, &w));
    let cat = d.cat.as_ref().unwrap().clone();
    let m = |id| d.figs[&key(Class::Player, id)].mount.clone();
    assert_eq!(m(1), "reittiere/kamel");
    assert_eq!(m(2), "reittiere/rappe");
    assert_eq!(m(3), cat.mount, "ohne Kauf das Standard-Pferd");
    // der Kauf im nächsten Bild wechselt das Tier
    let mut w2 = w.clone();
    w2.players[2].mount = "camel".to_string();
    d.listen(&frame_of(0.1, &w2));
    assert_eq!(d.figs[&key(Class::Player, 3)].mount, "reittiere/kamel");
}

// RU62.13 (B-1002): Im Fest tanzen freie Bürger im Hub (Schlag-Pose in Schleife), arbeitende Bauern arbeiten weiter; ohne
// Fest stehen sie in der Ruhe-Pose.
#[test]
fn festival_makes_free_citizens_dance_in_the_hub() {
    use k3c_sim::state::festival_view::FestivalState;
    let mk = |festival: bool| {
        let mut w = SimWorld {
            hub_x: 10.0,
            troops: vec![
                Troop {
                    id: 1,
                    kind: "peasant".to_string(),
                    x: 11.0,
                    ..Troop::default()
                },
                Troop {
                    id: 2,
                    kind: "peasant".to_string(),
                    x: 12.0,
                    target_x: 12.0,
                    job: Some(k3c_sim::state::Job {
                        r#type: "build".to_string(),
                        ..Default::default()
                    }),
                    ..Troop::default()
                },
            ],
            ..SimWorld::default()
        };
        if festival {
            w.festival = Some(FestivalState {
                effect: "lanterns".to_string(),
            });
        }
        w
    };
    let anim = |d: &Actors, id: i64| d.figs[&key(Class::Troop, id)].pose.anim.clone();
    let mut d = new_test_drawer();
    d.listen(&frame_of(0.0, &mk(true)));
    assert_eq!(anim(&d, 1), ANIM_ATTACK, "freier Bürger tanzt");
    assert_eq!(
        anim(&d, 2),
        ANIM_ATTACK,
        "arbeitender Bauer arbeitet weiter (Schlag-Schleife)"
    );
    let mut d = new_test_drawer();
    d.listen(&frame_of(0.0, &mk(false)));
    assert_eq!(anim(&d, 1), ANIM_IDLE, "ohne Fest steht er");
}

/// FG1.3: Der Handwerker (Bürger mit Hammer) hat im Katalog eine eigene Figur, alle anderen Bürger nicht.
#[test]
fn handwerker_hat_eine_eigene_figur() {
    let d = new_test_drawer();
    let cat = d.cat.as_ref().unwrap();
    assert!(
        cat.troops.contains_key("craftsman"),
        "craftsman fehlt in data/paper.json"
    );
    let mut t = Troop {
        kind: "citizen".to_string(),
        wild: true,
        ..Troop::default()
    };
    assert_eq!(
        look_kind(&t, true),
        "vagrant",
        "wilder Bürger bleibt Landstreicher-Figur"
    );
    t.wild = false;
    assert_eq!(look_kind(&t, true), "peasant", "Bürger ohne Hammer");
    t.hammer = true;
    assert_eq!(look_kind(&t, true), "craftsman", "Bürger mit Hammer");
    assert_eq!(
        look_kind(&t, false),
        "peasant",
        "ohne Figur im Katalog bleibt es beim Bauern"
    );
}

/// B-994 (WN2.5): Mit der aufgelösten Skin-Tabelle der Welt erscheint der Wolf als Ninja (Sheet, kein Rig); eine andere
/// Welt (andere Tabelle, Weltwechsel ohne neues Laden) zeigt wieder den Wolf.
#[test]
fn gegner_mit_welt_skin_und_weltwechsel() {
    use std::collections::BTreeMap;
    use std::sync::Arc;
    let mut d = new_test_drawer();
    let skins = |to: &str| BTreeMap::from([("gegner/wolf".to_string(), to.to_string())]);
    let world = |raw: BTreeMap<String, String>| SimWorld {
        enemies: vec![Enemy {
            id: 1,
            kind: "wolf".to_string(),
            ..Enemy::default()
        }],
        vals: Some(Arc::new(k3c_sim::state::WorldValues {
            skins: raw,
            ..Default::default()
        })),
        ..SimWorld::default()
    };
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public");
    let probe = crate::art::skins::FileProbe {
        grafik: root.join("grafik"),
        rig: root.join("rig"),
    };
    // Ersatz mit Rig (Zombie): gilt auch ohne gerenderte Grafik
    let sengoku = world(skins("gegner/zombie"));
    d.prepare_skins(&sengoku, &probe);
    d.listen(&frame_of(1.0, &sengoku));
    let fg = &d.figs[&key(Class::Enemy, 1)];
    assert_eq!((fg.look.asset.as_str(), fg.look.sheet), ("gegner/zombie", false));
    let andere = world(skins("gegner/skelett"));
    d.listen(&frame_of(2.0, &andere));
    assert_eq!(
        d.figs[&key(Class::Enemy, 1)].look.asset,
        "gegner/wolf",
        "nicht aufgelöst: Basis"
    );
    d.prepare_skins(&andere, &probe);
    d.listen(&frame_of(3.0, &andere));
    assert_eq!(
        d.figs[&key(Class::Enemy, 1)].look.asset,
        "gegner/skelett",
        "Weltwechsel tauscht"
    );
}
