//! Gemalte Zeichen: je Spieler eine eigene Marke; Krone, Banner, Schild, Beute und Last einer gemalten Figur sind nie Papier und
//! nie eine Farbform.

use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::{Affine, Canvas, Filter, FontId, Frame as Sheet, Paint, Rect, Scene, TexId, Vertex};
use k3c_sim::state::shared::{CROWN_ENEMY, CROWN_PLAYER};
use k3c_sim::state::{Crown, Enemy, Job, Player, Troop, World};

use super::super::combatmarks::{BANNER_ASSET, CROWN_ASSET, MARK_ASSETS, SHIELD_ASSET, VARIANT_ANIMS};
use super::super::gestures::gestures_tests::{actors, frame};
use super::*;
use crate::art::packs_testutil::{grafik, png};
use crate::art::{Clip, Config, Levels, Library, Painted};
use crate::view::cell::{new_camera, rect};
use crate::view::frame::{Scenery, Seat};

/// Texturen der gemalten Zeichen im Test; Papierblätter und Formen zählen ab [`PAPER`].
const CROWN: TexId = TexId(1);
const BANNER: TexId = TexId(2);
const SHIELD: TexId = TexId(3);
const GROUP: TexId = TexId(4);
const LOOT: TexId = TexId(5);
const LOAD: TexId = TexId(6);
const RINGS: [TexId; 2] = [TexId(7), TexId(8)];
const BODY: TexId = TexId(9);
const PAPER: u32 = 1000;

fn clip() -> Clip {
    Clip {
        tex: TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 90.0,
        h: 30.0,
        columns: 1,
        foot: (45.0, 15.0),
        density: UNIT,
        stride: 0.0,
    }
}

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, 5.0, f64::from(UNIT)),
        ..Cell::default()
    }
}

/// Zeichenfläche der gemalten Welt, die sich Textur und Lage jedes Zeichens merkt, dazu die Reihenfolge samt der Figuren
/// ([`BODY`]) mit ihrer Ebene.
#[derive(Default)]
struct Seen {
    signs: Vec<(TexId, Affine)>,
    order: Vec<(TexId, u32)>,
    layer: u32,
    forms: usize,
    made: u32,
}

impl Canvas for Seen {
    fn size(&self) -> (f32, f32) {
        (1920.0, 1080.0)
    }
    fn can_paint(&self) -> bool {
        true
    }
    fn texture_with(&mut self, _: &[u8], _: u32, _: u32, _: Filter) -> TexId {
        self.made += 1;
        TexId(PAPER + self.made)
    }
    fn free_texture(&mut self, _: TexId) {}
    fn layer(&mut self, z: u32) {
        self.layer = z;
    }
    fn paint(&mut self, t: Option<TexId>, _: Rect, _: Affine, _: &Paint) {
        self.order.extend(t.map(|t| (t, self.layer)));
    }
    fn sprite(&mut self, t: TexId, _: Rect, _: Rect, _: [f32; 4]) {
        self.signs.push((t, Affine::IDENTITY));
    }
    fn sprite_tf(&mut self, t: TexId, _: Rect, tf: Affine, _: [f32; 4]) {
        self.signs.push((t, tf));
        self.order.push((t, self.layer));
    }
    fn mesh(&mut self, _: TexId, _: &[Vertex], _: &[u16]) {}
    fn rect(&mut self, _: Rect, _: [f32; 4]) {
        self.forms += 1;
    }
    fn stroke_rect(&mut self, _: Rect, _: f32, _: [f32; 4]) {}
    fn fill_circle(&mut self, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_circle(&mut self, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_line(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn fill_path(&mut self, _: &[[f32; 2]], _: [f32; 4]) {}
    fn text(&mut self, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn font(&mut self, _: &[u8]) -> Result<FontId, String> {
        Err("keine Schrift".to_string())
    }
    fn text_font(&mut self, _: FontId, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn text_width(&self, _: FontId, _: &str, _: f32) -> f32 {
        0.0
    }
}

/// Bibliothek, in der Krone, Banner und Schild als Papierblätter geladen sind.
fn paper_library(dst: &mut dyn Canvas) -> Library {
    let root = grafik("zeichen");
    let anims = VARIANT_ANIMS.map(|a| format!(r#""{a}":{{"frames":1,"fps":1,"datei":"idle.png"}}"#));
    for id in MARK_ASSETS {
        let dir = root.join(id);
        std::fs::create_dir_all(&dir).expect("Ordner");
        png(&dir.join("idle.png"), 8, 8);
        let text = format!(
            r#"{{"id":"{id}","rahmen":[-4,-8,8,8],"frameW":8,"frameH":8,"animationen":{{{}}}}}"#,
            anims.join(",")
        );
        std::fs::write(dir.join("manifest.json"), text).expect("Manifest");
    }
    let config = Config {
        grafik_dir: root,
        font_path: "gibt-es-nicht.ttf".into(),
        ..Config::default()
    };
    let mut lib = Library::new(config).expect("Bibliothek");
    let level = Levels::from([("forest".to_string(), MARK_ASSETS.map(String::from).to_vec())]);
    lib.set_levels(&level, dst).expect("Papierblätter");
    let _ = std::fs::remove_dir_all(&lib.config().grafik_dir);
    lib
}

/// Gemalte Figuren und, mit `signs`, die gemalten Blätter ihrer Zeichen.
fn painted(signs: bool) -> Painted {
    let of = |tex| Clip { tex, ..clip() };
    let mut art = Painted::of([
        ("figuren/monarch", "stand", of(BODY)),
        ("gegner/gier", "idle", of(BODY)),
        ("truppen/krieger", "idle", of(BODY)),
        ("truppen/bauer", "idle", of(BODY)),
    ]);
    if signs {
        art.add(CROWN_ASSET, "idle", of(CROWN));
        art.add(BANNER_ASSET, "idle@spieler1", of(BANNER));
        art.add(SHIELD_ASSET, "idle", of(SHIELD));
        art.add(GROUP_SIGN, "idle", of(GROUP));
        art.add(LOOT_SIGN, "idle", of(LOOT));
        art.add(LOAD_SIGN, "idle", of(LOAD));
    }
    art
}

/// Der erste König trägt das Angriffsbanner und die Krone des zweiten, ein Krieger führt eine Gruppe, ein Bauer darin trägt
/// eine Last, ein Gierling Beute und eine geraubte Krone.
fn marked_world(facing: i64) -> World {
    let stolen = |state: &str, carrier| Crown {
        state: state.to_string(),
        carrier,
        ..Crown::default()
    };
    World {
        players: vec![
            Player {
                id: 1,
                x: 5.0,
                facing,
                banner: 1,
                ..Player::default()
            },
            Player {
                id: 2,
                index: 1,
                x: 12.0,
                crown: Some(stolen(CROWN_PLAYER, 1)),
                ..Player::default()
            },
        ],
        troops: vec![
            Troop {
                id: 3,
                kind: "warrior".into(),
                x: 5.0,
                leader: true,
                ..Troop::default()
            },
            Troop {
                id: 5,
                kind: "peasant".into(),
                x: 4.0,
                group: 3,
                job: Some(Job {
                    r#type: "carry".into(),
                    ..Job::default()
                }),
                ..Troop::default()
            },
        ],
        enemies: vec![Enemy {
            id: 4,
            kind: "greed".into(),
            x: 8.0,
            carried_gold: 3,
            crown: Some(stolen(CROWN_ENEMY, 4)),
            ..Enemy::default()
        }],
        ..World::default()
    }
}

/// Zeichnet die Welt einmal ganz; `art` ist die gemalte Grafik, `None` lässt alles auf Papier.
fn draw_all(art: Option<Painted>, facing: i64) -> Seen {
    draw_in(art, facing, Scenery::None)
}

/// Wie [`draw_all`], auch als Startfilm oder Kulisse des Menüs.
fn draw_in(art: Option<Painted>, facing: i64, scenery: Scenery) -> Seen {
    with_profile("k2c", || {
        let mut dst = Seen::default();
        let mut lib = paper_library(&mut dst);
        lib.painted = art.map(Rc::new);
        let mut a = actors();
        a.lib = Some(Rc::new(std::cell::RefCell::new(lib)));
        let mut f = frame(1.0, &marked_world(facing), &[]);
        f.seats = [0, 1]
            .map(|n| Seat {
                player: n,
                monarch: n,
                ..Seat::default()
            })
            .to_vec();
        f.scenery = scenery;
        a.listen(&f);
        a.figs.values_mut().for_each(|fg| fg.pending = false); // Papier ohne Rig: nur die Zeichen zählen
        a.draw(&mut dst, &f, &cell());
        dst
    })
}

/// B-1383: Krone beim Dieb und beim Träger, Angriffsbanner, Schild, Marke, Beute und Last kommen aus dem gemalten Paket.
#[test]
fn gemalte_figur_fragt_kein_papierblatt_an() {
    let seen = draw_all(Some(painted(true)), 1);
    let mut got: Vec<TexId> = seen.signs.iter().map(|s| s.0).collect();
    got.sort_unstable();
    assert_eq!(got, [CROWN, CROWN, BANNER, SHIELD, GROUP, LOOT, LOAD]);
    assert_eq!(seen.forms, 0, "keine Farbform");
}

/// Die Welt mit den gemalten Marken beider Spieler, aus der Sicht des ersten.
fn ringed(scenery: Scenery) -> Vec<(TexId, u32)> {
    let mut art = painted(true);
    for (id, tex) in PLAYER_SIGNS.into_iter().zip(RINGS) {
        art.add(id, "idle", Clip { tex, ..clip() });
    }
    draw_in(Some(art), 1, scenery).order
}

/// Kränze liegen am Boden, in der Szene und hinter jeder Truppe: Der Trupp steht dicht, und keiner hat den Kranz des
/// anderen auf den Beinen. Der eigene Ring liegt ebenso unter dem König.
#[test]
fn marken_am_boden_liegen_hinter_den_figuren() {
    let order = ringed(Scenery::None);
    let at = |tex| order.iter().position(|o| o.0 == tex);
    let body = at(BODY).expect("Figur");
    assert!(at(GROUP).is_some_and(|i| i < body), "{order:?}");
    for ring in RINGS {
        let i = at(ring).expect("Ring");
        assert!(order[i + 1..].iter().any(|o| o.0 == BODY), "der König kommt danach");
    }
    let ground = [GROUP, RINGS[0], RINGS[1]];
    assert!(
        order.iter().filter(|o| ground.contains(&o.0)).all(|o| o.1 == 0),
        "{order:?}"
    );
}

/// Startfilm und Menükulisse zeigen Figuren, aber keine Marke der Spieler oder Gruppen.
#[test]
fn film_und_kulisse_haben_keine_marken() {
    for scenery in [Scenery::Film, Scenery::Menu] {
        let order = ringed(scenery);
        assert!(
            !order.is_empty() && order.iter().all(|o| o.0 == BODY),
            "{scenery:?}: {order:?}"
        );
    }
}

/// Fehlt das gemalte Blatt, bleibt die Stelle leer: weder Papier noch Farbform an einer gemalten Figur.
#[test]
fn ohne_gemaltes_blatt_erscheint_kein_papier() {
    let seen = draw_all(Some(painted(false)), 1);
    assert_eq!((seen.signs, seen.forms), (Vec::new(), 0));
}

/// Der Wimpel weht vom König weg, auch gemalt.
#[test]
fn gemaltes_banner_spiegelt_mit_der_blickrichtung() {
    let banner = |facing| {
        let all = draw_all(Some(painted(true)), facing).signs;
        all.into_iter().find(|s| s.0 == BANNER).expect("Banner").1
    };
    let (right, left) = (banner(1), banner(-1));
    assert!(right.a < 0.0 && left.a > 0.0, "{right:?} {left:?}");
    let pole = |t: Affine| t.tx + t.a * clip().foot.0;
    assert!(pole(right) < pole(left), "der Stock steht hinter dem Rücken");
}

/// Der Papier-Rückfall zeichnet seine Blätter und Formen weiter.
#[test]
fn papierfigur_behaelt_ihre_zeichen() {
    let seen = draw_all(None, 1);
    assert!(seen.signs.iter().all(|s| s.0.0 >= PAPER), "{:?}", seen.signs);
    assert!(seen.signs.len() >= 7 && seen.forms > 0);
}

/// Ob `ground_sign` das Zeichen einer gemalten oder papiernen Figur übernimmt und wie viele Stücke es dafür zeichnet.
fn drawn(art: Painted, painted: bool) -> (bool, usize) {
    let mut a = actors();
    let mut w = World::default();
    w.troops.push(Troop {
        id: 1,
        kind: "archer".into(),
        ..Troop::default()
    });
    with_profile("k2c", || a.listen(&frame(1.0, &w, &[])));
    let lib = a.lib.as_ref().expect("Bibliothek");
    lib.borrow_mut().painted = Some(Rc::new(art));
    let c = cell();
    let mut dst = Sheet::new();
    dst.set_scene_support(true);
    dst.begin();
    dst.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
    dst.scene(&Scene::default());
    let fg = a.figs.values_mut().next().expect("Figur");
    (fg.painted, fg.ui) = (painted, 1.0);
    let fg = a.figs.values().next().expect("Figur");
    let done = a.ground_sign(&mut dst, (&c, fg, 5.0), Badge::new(PLAYER_SIGNS[1], (0.0, 0.0)), 1.0);
    dst.finish();
    (done, dst.instances().count())
}

#[test]
fn marke_nur_gemalt_und_nur_mit_blatt() {
    let art = || Painted::of([(PLAYER_SIGNS[1], "idle", clip())]);
    assert_eq!(drawn(art(), true), (true, 1));
    assert_eq!(drawn(art(), false), (false, 0), "Papierfigur behält den Punkt");
    assert_eq!(
        drawn(Painted::default(), true),
        (true, 0),
        "ohne Blatt bleibt die Stelle leer"
    );
}

#[test]
fn jeder_spieler_hat_seine_marke() {
    let signs: Vec<&str> = (0..5).map(player_sign).collect();
    assert_eq!(signs[..4], PLAYER_SIGNS);
    assert_eq!(signs[4], PLAYER_SIGNS[0]);
}
