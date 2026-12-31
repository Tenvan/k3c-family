//! Port von `native/k3c-game/actors/figures_test.go`.

use std::rc::Rc;

use k3c_sim::state::{Enemy, Player, Site, Troop, World as SimWorld};

use super::*;
use crate::actors::anim::{ANIM_ATTACK, ANIM_IDLE, ANIM_RUN, GAIT_STAND, GAIT_TROT, GAIT_WALK};
use crate::actors::draw::ActorsDrawer;
use crate::actors::new;
use crate::art::skins::skins_tests::{PaintedDir, world_of};
use crate::view::frame::Stage;
use crate::view::layer::Listener;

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
        a.pose.gait == GAIT_TROT && b.pose.gait == GAIT_WALK,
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

// Truppen und Gegner: Richtung aus der Bewegung, Turm hebt die Truppe, Fliehen blendet, die Flughöhe der Fledermaus steckt im Blatt,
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
    assert!(bat.lift == 0.0, "Fledermaus: lift {}", bat.lift);
    let old_look = d.figs[&key(Class::Troop, 2)].look.clone();
    w.troops[1].serve();
    w.enemies.truncate(1);
    d.listen(&frame_of(1.2, &w));
    assert!(
        !d.figs.contains_key(&key(Class::Enemy, 4)),
        "verschwundene Fledermaus bleibt"
    );
    let new_look = &d.figs[&key(Class::Troop, 2)].look;
    assert_ne!(*new_look, old_look, "Bauer nicht neu angelegt");
    assert_eq!(new_look.asset, "truppen/bauer");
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
// ohne gekauftes Tier das Pferd.
#[test]
fn each_monarch_rides_the_mount_of_its_state() {
    let mut d = new_test_drawer();
    let riding = |id, index, mount: &str| Player {
        mount: mount.to_string(),
        ..player(id, index, 10.0)
    };
    let mut w = SimWorld {
        players: vec![riding(1, 0, "camel"), riding(2, 1, "sengokuHorse"), player(3, 2, 14.0)],
        ..SimWorld::default()
    };
    d.listen(&frame_of(0.0, &w));
    let sheet = |d: &Actors, id| d.figs[&key(Class::Player, id)].look.asset.clone();
    assert_eq!(sheet(&d, 1), "figuren/monarch-kamel");
    assert_eq!(sheet(&d, 2), "figuren/monarchin-rappe"); // der zweite Spieler ist die Königin
    assert_eq!(sheet(&d, 3), "figuren/monarch", "ohne Kauf das Pferd");
    w.players[2].mount = "camel".to_string(); // der Kauf wechselt im nächsten Bild das Tier
    d.listen(&frame_of(0.1, &w));
    assert_eq!(sheet(&d, 3), "figuren/monarch-kamel");
    let mut f = frame_of(0.2, &w);
    f.settings.queen_first = true;
    d.listen(&f);
    assert_eq!(sheet(&d, 1), "figuren/monarchin-kamel", "B-1589: getauscht");
    assert_eq!(sheet(&d, 2), "figuren/monarch-rappe");
}

/// Ein Reittier ohne eigenes Reiterblatt zeigt das gemalte Pferd, nie eine leere Stelle; ebenso eins, dessen Blatt fehlt.
#[test]
fn reittier_ohne_blatt_reitet_das_gemalte_pferd() {
    use crate::actors::gestures::gestures_tests::actors;
    let d = new_test_drawer();
    let bare = d.cat.as_ref().unwrap().world_mounts.keys();
    let bare = bare.filter(|m| crate::art::Monarch::King.sheet(m).is_none()).cloned();
    for mount in bare.chain(["gibtsnicht".to_string(), "camel".to_string()]) {
        let w = SimWorld {
            players: vec![Player {
                mount: mount.clone(),
                ..player(1, 0, 10.0)
            }],
            ..SimWorld::default()
        };
        let mut a = actors();
        a.listen(&frame_of(0.0, &w));
        let fg = &a.figs[&key(Class::Player, 1)];
        assert_eq!(fg.look.asset, crate::art::HORSE, "{mount}");
        assert!(a.has_painting(&fg.look.asset), "{mount}");
    }
}

// RU62.13 (B-1002): Im Fest tanzen freie Bürger im Hub (Schlag-Pose in Schleife), arbeitende Bauern bauen weiter; ohne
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
    assert_eq!(anim(&d, 2), "bauen", "arbeitender Bauer baut weiter");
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

/// B-1536: Der Gruppenführer trägt den Setzschild, sein Trupp nicht; beide Figuren stehen im Katalog.
#[test]
fn gruppenfuehrer_hat_seine_eigene_figur() {
    let d = new_test_drawer();
    let cat = d.cat.as_ref().unwrap();
    for (kind, own) in LEADERS {
        let mut t = Troop {
            kind: kind.to_string(),
            ..Troop::default()
        };
        assert_eq!(look_kind(&t, true), kind, "ohne Gruppe");
        t.leader = true;
        assert_eq!(look_kind(&t, true), own);
        assert!(cat.troops.contains_key(own), "{own} fehlt in data/paper.json");
    }
}

/// B-1463: Die Axt nur für Bäume, auch schon auf dem Weg; für Stein und ohne Auftrag nicht.
#[test]
fn axt_nur_fuer_baeume() {
    let node = |id, kind: &str| k3c_sim::state::ResourceNode {
        id,
        kind: kind.to_string(),
        ..Default::default()
    };
    let w = SimWorld {
        nodes: vec![node(1, "tree"), node(2, "rock")],
        ..SimWorld::default()
    };
    let gathers = |node_id| Troop {
        job: Some(k3c_sim::state::Job {
            r#type: "gather".into(),
            node_id,
            ..Default::default()
        }),
        ..Troop::default()
    };
    assert!(fells(&w, &gathers(1)));
    assert!(!fells(&w, &gathers(2)) && !fells(&w, &gathers(9)) && !fells(&w, &Troop::default()));
}

/// B-994 (WN2.5), B-1383: Der Drawer löst die Skin-Tabelle der laufenden Welt im Takt auf, ohne dass jemand die Asset-Listen
/// fragt: Der Wolf erscheint als Skorpion, nach dem Weltwechsel als Mumie. Eine nicht aufgelöste Tabelle zeigt den Wolf.
#[test]
fn gegner_mit_welt_skin_und_weltwechsel() {
    let anims: &[&str] = &["idle", "lauf", "angriff"];
    let dir = PaintedDir::new("weltwechsel", &[("gegner/skorpion", anims), ("gegner/mumie", anims)]);
    let world = |to: &str| SimWorld {
        enemies: vec![Enemy {
            id: 1,
            kind: "wolf".to_string(),
            ..Enemy::default()
        }],
        ..world_of(&[("gegner/wolf", to)])
    };
    let (nil, other) = (world("gegner/skorpion"), world("gegner/mumie"));
    let mut d = new_test_drawer();
    d.lib = Some(Rc::new(dir.library()));
    let a = Rc::new(std::cell::RefCell::new(d));
    let look = || a.borrow().figs[&key(Class::Enemy, 1)].look.asset.clone();
    let mut drawer = ActorsDrawer { a: Rc::clone(&a) };
    drawer.listen(&frame_of(1.0, &nil));
    assert_eq!(look(), "gegner/skorpion");
    a.borrow_mut().listen(&frame_of(2.0, &other));
    assert_eq!(look(), "gegner/wolf", "nicht aufgelöst: Basis");
    drawer.listen(&frame_of(3.0, &other));
    assert_eq!(look(), "gegner/mumie", "Weltwechsel tauscht");
}
