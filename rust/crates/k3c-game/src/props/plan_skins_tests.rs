//! Welt-Skins der Bauten und Objekte (B-994, WN2.5): Ausgang, Portal, Natur samt Varianten, Turm und Farm zeigen das
//! Ersatz-Asset der Welt; ohne Auflösung, mit fremder Tabelle oder bei unpassendem Ersatz das Basis-Asset.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;
use std::sync::Arc;

use k3c_level::types::Entity;
use k3c_sim::state::{ResourceNode, Site, World, WorldValues};

use super::plan::{Item, Planner, Shape, Sheets};
use super::testutil::{FixedSimView, camera};
use crate::art::skins::Probe;
use crate::art::skins::skins_tests::{PaintedDir, world_of};

/// Jedes Sheet ist geladen; der Torii ist höher als der Ausgang (Schild darüber misst das Ersatz-Asset).
struct AllSheets;

impl Sheets for AllSheets {
    fn size_of(&self, asset: &str, _anim: &str) -> Option<(f64, f64)> {
        Some((2.0, if asset == "objekte/torii" { 9.0 } else { 4.0 }))
    }
}

/// Probe: jedes Asset hat `idle` und die Gebäude-Stufen; „objekte/kaputt“ fehlt.
struct OkProbe;

impl Probe for OkProbe {
    fn anims(&self, asset: &str) -> Option<BTreeSet<String>> {
        if asset == "objekte/kaputt" {
            return None;
        }
        Some(
            ["idle", "stand", "stand.s2", "stand.s3", "stand.s4", "stand.s5"]
                .iter()
                .map(|s| (*s).to_string())
                .collect(),
        )
    }
    fn rig(&self, _asset: &str) -> bool {
        false
    }
}

fn table() -> BTreeMap<String, String> {
    [
        ("objekte/ausgang", "objekte/torii"),
        ("objekte/portal", "objekte/samurai-lager"),
        ("objekte/tanne", "objekte/palme"),
        ("objekte/pappel", "objekte/palme"),
        ("objekte/birke", "objekte/palme"),
        ("objekte/felsen", "objekte/obelisk"),
        ("gebaeude-paper/turm", "gebaeude-paper/pagode"),
        ("gebaeude-paper/farm", "gebaeude-paper/rundhaus"),
        ("objekte/busch", "objekte/kaputt"),
    ]
    .iter()
    .map(|(a, b)| ((*a).to_string(), (*b).to_string()))
    .collect()
}

fn site(kind: &str, x: f64) -> Site {
    Site {
        id: x as i64,
        kind: kind.to_string(),
        x,
        state: "built".to_string(),
        level: 2,
        ..Default::default()
    }
}

fn world(skins: BTreeMap<String, String>) -> World {
    let mut w = World {
        nodes: [
            ("tree", 1.0),
            ("tree", 3.0),
            ("tree", 5.0),
            ("rock", 7.0),
            ("rock", 9.0),
            ("bush", 11.0),
        ]
        .iter()
        .map(|(k, x)| ResourceNode {
            kind: (*k).to_string(),
            x: *x,
            ..Default::default()
        })
        .collect(),
        sites: vec![site("tower", 4.0), site("nursery", 8.0)],
        vals: Some(Arc::new(WorldValues {
            skins,
            ..Default::default()
        })),
        ..World::default()
    };
    w.level.entities = ["exit", "portal"]
        .iter()
        .zip([2.0, 6.0])
        .map(|(k, x)| Entity {
            kind: (*k).to_string(),
            x,
            ..Default::default()
        })
        .collect();
    w
}

fn sprites(p: &Planner) -> BTreeSet<&'static str> {
    p.body
        .iter()
        .chain(&p.top)
        .filter(|it: &&Item| matches!(it.shape, Shape::Sprite | Shape::Tiles))
        .map(|it| it.look.asset)
        .collect()
}

fn planned(w: &World, prepared: &BTreeMap<String, String>) -> Planner {
    let mut p = Planner::new(Some(Rc::new(AllSheets) as Rc<dyn Sheets>));
    p.skins.prepare(prepared, &super::skin_rules(&OkProbe));
    p.plan(Some(w), None, &camera(6.0), 0.0, &FixedSimView::default());
    p
}

/// AC-08: Ausgang, Portal, Bäume samt Höhen-Varianten, Felsen samt Formen, Turm und Farm tauschen; der unpassende
/// Busch-Skin (Ersatz fehlt) fällt auf den Busch zurück.
#[test]
fn bauten_objekte_und_natur_zeigen_die_skins_der_welt() {
    let w = world(table());
    let got = sprites(&planned(&w, &table()));
    for want in [
        "objekte/torii",
        "objekte/samurai-lager",
        "objekte/palme",
        "objekte/obelisk",
        "gebaeude-paper/pagode",
        "gebaeude-paper/rundhaus",
        "objekte/busch",
    ] {
        assert!(got.contains(want), "{want} fehlt: {got:?}");
    }
    for base in [
        "objekte/ausgang",
        "objekte/portal",
        "gebaeude-paper/turm",
        "gebaeude-paper/farm",
    ] {
        assert!(!got.contains(base), "{base} bleibt: {got:?}");
    }
    assert!(
        !got.iter().any(|a| a.starts_with("objekte/tanne")
            || a.starts_with("objekte/pappel")
            || a.starts_with("objekte/birke")
            || a.starts_with("objekte/felsen")),
        "Varianten tauschen mit: {got:?}"
    );
}

/// Das Schild über dem Ausgang steht über dem Ersatz-Asset (Höhe des Torii, nicht des Ausgangs).
#[test]
fn ausgangs_schild_misst_das_ersatz_asset() {
    let label_y = |p: &Planner| {
        p.top
            .iter()
            .filter(|it| it.shape == Shape::Text && it.x == 2.0)
            .map(|it| it.y)
            .fold(0.0, f64::max)
    };
    let mit = label_y(&planned(&world(table()), &table()));
    let ohne = label_y(&planned(&world(BTreeMap::new()), &BTreeMap::new()));
    assert!(mit > ohne + 4.0, "Schild über dem Torii: {mit} gegen {ohne}");
}

/// Nicht aufgelöst oder für eine andere Welt aufgelöst (Weltwechsel vor dem Laden): Basis-Assets.
#[test]
fn ohne_passende_aufloesung_bleiben_die_basis_assets() {
    let w = world(table());
    let fremd: BTreeMap<String, String> = [("objekte/ausgang".to_string(), "objekte/stern".to_string())].into();
    for prepared in [BTreeMap::new(), fremd] {
        let got = sprites(&planned(&w, &prepared));
        assert!(
            got.contains("objekte/ausgang") && got.contains("gebaeude-paper/turm"),
            "{got:?}"
        );
        assert!(
            !got.contains("objekte/torii") && !got.contains("objekte/stern"),
            "{got:?}"
        );
    }
}

/// Texturbudget: geladen werden die Ersatz-Assets nur mit den Skins der aktiven Welt.
#[test]
fn level_assets_nennen_nur_die_skins_der_aktiven_welt() {
    let mut s = crate::art::skins::Skins::default();
    s.prepare(&table(), &super::skin_rules(&OkProbe));
    let mit = super::assets::skinned_assets("forest", Some(&s));
    for want in [
        "objekte/torii",
        "objekte/palme",
        "gebaeude-paper/pagode",
        "gebaeude-paper/rundhaus",
    ] {
        assert!(mit.iter().any(|a| a == want), "{want} fehlt");
    }
    assert!(
        !mit.iter().any(|a| a == "objekte/kaputt"),
        "unpassender Ersatz wird nicht geladen"
    );
    let ohne = super::assets::skinned_assets("forest", None);
    assert_eq!(ohne, super::assets::level_assets("forest"));
}

/// Baum-Höhen und Fels-Formen erben den Skin ihrer Art; andere Objekte haben keine Varianten.
#[test]
fn varianten_der_baum_und_fels_arten() {
    use super::nature::skin_variants;
    assert_eq!(
        skin_variants("objekte/tanne"),
        ["objekte/tanne-mittel", "objekte/tanne-hoch", "objekte/tanne-dunkel"]
    );
    assert_eq!(
        skin_variants("objekte/pappel"),
        [
            "objekte/pappel-niedrig",
            "objekte/pappel-hoch",
            "objekte/pappel-dunkel",
            "objekte/pappel-2"
        ]
    );
    assert_eq!(
        skin_variants("objekte/felsen"),
        ["objekte/felsen-b", "objekte/felsen-c", "objekte/felsen-gross"],
        "der kleine Findling bleibt Fels"
    );
    assert!(skin_variants("objekte/ausgang").is_empty() && skin_variants("gebaeude-paper/turm").is_empty());
}

/// B-1383: In Ägypten steht der große Findling als Obelisk da, der kleine bleibt gemalter Fels. Die Tabelle löst der Takt
/// auf, ohne dass jemand die Asset-Listen fragt.
#[test]
fn findlinge_in_aegypten_ueber_den_takt() {
    use super::nature::painted_rock_look;
    use crate::view::frame::{Frame, Stage};
    use crate::view::layer::Listener;
    let dir = PaintedDir::new(
        "findlinge",
        &[
            ("objekte/obelisk", &["idle"]),
            ("objekte/felsen-gross", &["idle"]),
            ("objekte/felsen-klein", &["idle"]),
        ],
    );
    let mut props = super::new(Some(Rc::new(dir.library())), Box::new(FixedSimView::default()));
    let egypt = world_of(&[("objekte/felsen", "objekte/obelisk")]);
    props.listen(&Frame {
        stages: vec![Stage {
            level: "forest".into(),
            world: Some(Rc::new(egypt.clone())),
            ..Stage::default()
        }],
        ..Frame::default()
    });
    let plan = &mut props.state.get_mut().plan;
    assert!(plan.skins.active(crate::art::skins::world_skins(&egypt)));
    plan.skin_on = true;
    let mut seen: BTreeSet<&str> = BTreeSet::new();
    for i in 0..40 {
        let base = painted_rock_look(f64::from(i) * 3.7);
        let shown = plan.skin(base).asset;
        let want = if base.asset == "objekte/felsen-gross" {
            "objekte/obelisk"
        } else {
            base.asset
        };
        assert_eq!(shown, want);
        seen.insert(shown);
    }
    assert_eq!(seen, BTreeSet::from(["objekte/felsen-klein", "objekte/obelisk"]));
}
