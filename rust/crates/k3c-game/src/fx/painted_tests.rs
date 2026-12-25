//! Gemalte Effekte: Auswahl der Blätter, Dauer, Gedränge, feste Streuung, Flugbahn; der Papierschnitt bleibt, wie er war.

use std::cell::RefCell;
use std::rc::Rc;

use serde_json::json;

use k3c_data::look::with_profile;
use k3c_platform::{Frame as Sheet, Scene, TexId};
use k3c_sim::state::{Enemy, Player, Projectile, Troop, WarnZone};

use super::super::effects::{BODY_PX, Look, Motion, config, look};
use super::super::painted_bars::BAR;
use super::super::painted_leaves::{Leaf, body_px, dress};
use super::super::painted_shots::{Flights, shot_of};
use super::super::stage::StageFx;
use super::super::testutil::{event_of, stage_of};
use super::super::{Fx, new};
use super::*;
use crate::art::Config;
use crate::art::Library;
use crate::view::cell::{new_camera, rect};
use crate::view::frame::{Scenery, Seat, Stage};
use crate::view::layer::{Drawer, Listener};

const KINDS: [Kind; 12] = [
    Kind::Hit,
    Kind::Kill,
    Kind::Coin,
    Kind::CoinGive,
    Kind::Build,
    Kind::Built,
    Kind::Down,
    Kind::Swing,
    Kind::NoTarget,
    Kind::Skill,
    Kind::Damage,
    Kind::CoinLoss,
];

fn clip(frames: i64, fps: f64) -> Clip {
    Clip {
        tex: TexId(0),
        glow: Some(TexId(1)),
        frames,
        fps,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 5.0),
        density: UNIT,
        stride: 0.0,
    }
}

fn art() -> Painted {
    Painted::of([
        (GLOW, IDLE, clip(1, 1.0)),
        (SPARK, IDLE, clip(6, 12.0)),
        (NO_TARGET, IDLE, clip(1, 1.0)),
        (SWING, IDLE, clip(7, 28.0)),
        ("effekte/bodenring", IDLE, clip(6, 8.0)),
        ("effekte/funken", "schlag-1", clip(11, 26.0)),
        ("effekte/funken", "schlag-2", clip(11, 26.0)),
        ("effekte/sturz", IDLE, clip(12, 20.0)),
        ("effekte/baustaub", IDLE, clip(13, 15.0)),
        ("effekte/baufertig", IDLE, clip(17, 15.0)),
        ("effekte/muenzglanz", IDLE, clip(9, 22.0)),
        ("effekte/pfeil", IDLE, clip(1, 1.0)),
        ("effekte/goblinpfeil", IDLE, clip(1, 1.0)),
        ("effekte/splitter", IDLE, clip(1, 1.0)),
        (BAR, "rahmen", clip(1, 1.0)),
        (BAR, "schild", clip(1, 1.0)),
        (BAR, "ausdauer", clip(1, 1.0)),
        (BAR, "erschoepft", clip(1, 1.0)),
        ("icons/muenze", IDLE, clip(12, 12.0)),
    ])
}

fn effect(kind: Kind, x: f64) -> Effect {
    Effect::new(kind, x, BODY_PX)
}

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, 5.0, f64::from(UNIT)),
        ..Cell::default()
    }
}

/// Zeichenfläche mit laufender Szene.
fn sheet() -> Sheet {
    let mut f = Sheet::new();
    f.set_scene_support(true);
    f.begin();
    for _ in 0..2 {
        f.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
    }
    f.clip(Some(cell().rect.to_rect()));
    f.scene(&Scene::default());
    f
}

/// Fx mit gemalter Bibliothek (`painted`) oder nur mit Papier.
fn fx(painted: bool) -> Fx {
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    lib.painted = painted.then(|| Rc::new(art()));
    new(Some(Rc::new(RefCell::new(lib))), Rc::new(|_, _| Vec::new()))
}

fn frame(w: &World) -> Frame {
    Frame {
        stages: vec![Stage {
            level: "forest".into(),
            ..stage_of(0, w)
        }],
        seats: vec![Seat::default()],
        clock: 1.0,
        ..Frame::default()
    }
}

#[test]
fn jedes_ereignis_hat_blatt_oder_eigenes_licht() {
    let ids = |k: Kind| leaves(k).iter().map(|l: &Leaf| (l.id, l.part)).collect::<Vec<_>>();
    assert_eq!(ids(Kind::Hit), [("effekte/funken", Part::Light)]);
    assert_eq!(
        ids(Kind::Damage),
        [("effekte/funken", Part::Dust)],
        "Splitter statt Zahl"
    );
    assert_eq!(ids(Kind::Kill), [("effekte/sturz", Part::Dust)]);
    assert_eq!(ids(Kind::Built), [("effekte/baufertig", Part::Dust)]);
    assert_eq!(ids(Kind::Coin), [("effekte/muenzglanz", Part::Light)]);
    let art = art();
    for k in KINDS {
        for l in leaves(k) {
            assert!(l.anims.iter().all(|a| art.clip(l.id, a).is_some()), "{k:?}: {}", l.id);
        }
    }
}

#[test]
fn dauer_kommt_aus_dem_blatt() {
    let art = art();
    let long = |k: Kind| dress(effect(k, 1.0), &art, &[]).expect("Platz").look;
    assert!((long(Kind::Hit).duration - 11.0 / 26.0).abs() < 1e-9);
    assert!((long(Kind::Kill).duration - 1.0).abs() < 1e-9, "samt Verzögerung");
    assert!(
        long(Kind::Built).duration >= SPARK_SECONDS,
        "Funken steigen länger als der Staub"
    );
    assert_eq!(long(Kind::Built).particles, 0, "zählt als ein Teil");
    assert_eq!(
        long(Kind::Skill),
        config(Kind::Skill).look,
        "Zauber behalten Lage und Dauer"
    );
}

#[test]
fn gedraenge_an_einer_stelle_ist_begrenzt() {
    let art = art();
    let mut living: Vec<Effect> = Vec::new();
    for _ in 0..8 {
        living.extend(dress(effect(Kind::Coin, 3.0), &art, &living));
    }
    assert_eq!(living.iter().map(|e| e.nth).collect::<Vec<_>>(), [0, 1]);
    assert!(
        dress(effect(Kind::Coin, 6.0), &art, &living).is_some(),
        "anderswo ist Platz"
    );
    assert!(dress(effect(Kind::Kill, 3.0), &art, &living).is_some(), "andere Art");
}

#[test]
fn streuung_haengt_nur_an_takt_und_stelle() {
    let roll = |start: f64, x: f64, kind: Kind| {
        let mut e = effect(kind, x);
        e.start = start;
        luck_of(&e).roll()
    };
    assert_eq!(roll(2.0, 3.0, Kind::Hit), roll(2.0, 3.0, Kind::Hit));
    assert_eq!(
        roll(2.0, 3.0, Kind::Hit),
        roll(2.0, 3.0, Kind::Damage),
        "Splitter folgen den Funken"
    );
    assert_ne!(roll(2.0, 3.0, Kind::Hit), roll(2.1, 3.0, Kind::Hit));
    assert_ne!(roll(2.0, 3.0, Kind::Hit), roll(2.0, 3.4, Kind::Hit));
}

#[test]
fn treffer_sitzen_auf_dem_koerper_und_ausbau_staubt() {
    let mut s = StageFx::new(0);
    let hit = json!({"type": "hit", "x": 2.0, "target": "enemy", "damage": 3.0});
    s.event("de", &event_of(0, hit.clone()), &World::default(), 1.0);
    assert!(s.effects.iter().all(|e| e.y != body_px("enemy")), "Papier bleibt");
    assert!(s.effects.iter().any(|e| e.kind == Kind::Damage && e.text == "3"));
    let step = json!({"type": "buildProgress", "x": 9.0, "kind": "wall", "percent": 75});
    let up = json!({"type": "upgraded", "kind": "wall", "level": 2});
    let mut kinds = Vec::new();
    for painted in [false, true] {
        let mut s = StageFx::new(0);
        s.painted = painted.then(|| Rc::new(art()));
        for d in [&step, &up, &hit] {
            s.event("de", &event_of(0, d.clone()), &World::default(), 1.0);
        }
        if painted {
            assert!(s.effects.iter().any(|e| e.y == body_px("enemy")));
        }
        kinds.push(s.effects.iter().filter(|e| e.kind == Kind::Built).count());
    }
    assert_eq!(kinds, [0, 1], "nur gemalt zeigt ein Ausbau den fertigen Bau");
}

#[test]
fn pfeil_fliegt_im_bogen_vom_schuetzen() {
    let mut w = World::default();
    w.enemies.push(Enemy {
        id: 9,
        x: 12.0,
        hp: 5.0,
        ..Enemy::default()
    });
    w.troops.push(Troop {
        id: 4,
        x: 2.0,
        ..Troop::default()
    });
    w.projectiles.push(Projectile {
        id: 7,
        x: 2.8,
        target_id: 9,
        team: "player".into(),
        ..Projectile::default()
    });
    let shot = event_of(
        0,
        json!({"type": "arrow", "from": 4, "to": 9, "x": 2.0, "team": "player"}),
    );
    let mut f = Flights::default();
    f.update(&w, &[shot], 0);
    let at = |f: &Flights, w: &mut World, x: f64| {
        w.projectiles[0].x = x;
        f.pose(w, &w.projectiles[0])
    };
    let (up, top, down) = (at(&f, &mut w, 2.8), at(&f, &mut w, 7.0), at(&f, &mut w, 11.5));
    assert!(top.up > up.up && top.up > down.up, "Bogen: {up:?} {top:?} {down:?}");
    assert!(up.lean < 0.0 && down.lean > 0.0, "Spitze hebt und senkt sich");
    assert!(!up.left);
    w.projectiles.clear();
    f.update(&w, &[], 0);
    assert!(f.is_empty(), "gelandete Geschosse sind vergessen");
}

#[test]
fn geschoss_nach_seite() {
    let p = |team: &str, splash: f64| Projectile {
        team: team.into(),
        splash,
        ..Projectile::default()
    };
    assert_eq!(shot_of(&p("player", 0.0)).0, "effekte/pfeil");
    assert_eq!(shot_of(&p("enemy", 0.0)).0, "effekte/goblinpfeil");
    assert_eq!(shot_of(&p("enemy", 2.0)).0, "effekte/splitter");
}

/// Alle Ereignisse, Zeichen und Geschosse einmal gemalt: nichts davon geht über die Vorlagen des Papierschnitts.
#[test]
fn gemalte_stufe_zeichnet_nur_gemalt() {
    with_profile("k2c", || {
        let mut w = World::default();
        w.players.push(Player {
            facing: 1,
            ..Player::default()
        });
        w.enemies.push(Enemy {
            x: 6.0,
            hp: 5.0,
            stun: 1.0,
            slow_for: 1.0,
            taunt_for: 1.0,
            warn: Some(WarnZone {
                x: 7.0,
                r: 2.0,
                r#in: 1.0,
            }),
            ..Enemy::default()
        });
        w.projectiles.push(Projectile {
            x: 5.0,
            ..Projectile::default()
        });
        let mut f = frame(&w);
        f.events = [
            json!({"type": "hit", "x": 5.0, "target": "player", "damage": 2.0}),
            json!({"type": "kill", "x": 4.0}),
            json!({"type": "built", "x": 3.0, "kind": "wall"}),
            json!({"type": "castFailed", "x": 5.0}),
            json!({"type": "strike", "from": 0, "x": 5.0, "hit": true}),
            json!({"type": "skillCast", "skill": "meteor", "x": 6.0, "radius": 3.0}),
        ]
        .map(|d| event_of(0, d))
        .into();
        let mut d = fx(true);
        d.listen(&f);
        f.clock = 1.12;
        let mut dst = sheet();
        d.draw(&mut dst, &f, &cell());
        dst.finish();
        assert!(
            dst.paint_calls().len() > 20,
            "{} gemalte Stücke",
            dst.paint_calls().len()
        );
        assert!(!dst.lamps().is_empty(), "Treffer und Zauber leuchten");
        assert!(d.paint.borrow().st.is_none(), "keine Papier-Vorlage angelegt");
        assert_eq!(
            d.paint.borrow().measured(),
            0,
            "keine Schadenszahl, „kein Ziel“ ist ein Zeichen"
        );
    });
}

/// Der Startfilm und die Kulisse des Menüs zeigen keine Balken und Zeichen, Treffer schon.
#[test]
fn film_ohne_status_zeichen() {
    let mut w = World::default();
    w.players.push(Player {
        stamina_used: 1.0,
        ..Player::default()
    });
    for (scenery, marks) in [(Scenery::None, 1), (Scenery::Film, 0), (Scenery::None, 1)] {
        let mut f = frame(&w);
        f.scenery = scenery;
        f.events = vec![event_of(0, json!({"type": "kill", "x": 5.0}))];
        let mut d = fx(true);
        d.listen(&f);
        let s = d.stage(0).expect("Stufe");
        assert_eq!((s.marks.len(), s.effects.len()), (marks, 1), "{scenery:?}");
    }
}

/// Fehlt auch nur ein Blatt, bleibt alles beim Papierschnitt statt halb unsichtbar.
#[test]
fn ein_fehlendes_blatt_schaltet_auf_papier() {
    assert_eq!(missing(&art()), None);
    let part = Painted::of([(GLOW, IDLE, clip(1, 1.0)), (SPARK, IDLE, clip(6, 12.0))]);
    assert_eq!(missing(&part), Some(NO_TARGET));
    with_profile("k2c", || {
        let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
        lib.painted = Some(Rc::new(part));
        assert!(art_for(&lib, "forest").is_none());
        lib.painted = Some(Rc::new(art()));
        assert!(art_for(&lib, "forest").is_some());
    });
}

#[test]
fn papier_bleibt_ohne_gemalte_grafik_und_im_profil_go() {
    for (profile, painted) in [("k2c", false), ("go", true)] {
        with_profile(profile, || {
            let w = World::default();
            let mut f = frame(&w);
            f.events = vec![event_of(0, json!({"type": "kill", "x": 5.0}))];
            let mut d = fx(painted);
            d.listen(&f);
            let own: Look = d.stage(0).expect("Stufe").effects[0].look;
            assert_eq!(own, look(0xff5533, 34.0, 0.38, 6, Motion::Burst), "{profile}");
            f.clock = 1.1;
            let mut dst = sheet();
            d.draw(&mut dst, &f, &cell());
            dst.finish();
            assert!(dst.paint_calls().is_empty(), "{profile}: nichts Gemaltes");
            assert!(dst.instance_count() >= 7, "{profile}: Ring und Partikel");
        });
    }
}

/// Die Blattliste liegt in `art` mit eigenen Namen; sie muss zu denen der Effekte passen.
#[test]
fn blattliste_nennt_die_namen_der_effekte() {
    use crate::fx::painted_leaves::SWING;
    for id in [GLOW, SPARK, NO_TARGET, SWING, BAR] {
        assert!(NEEDED.iter().any(|(n, _)| *n == id), "{id}");
    }
}
