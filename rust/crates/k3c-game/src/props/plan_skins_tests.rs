//! Welt-Skins der Bauten und Objekte (B-994, WN2.5): Ausgang, Portal, Natur samt Varianten, Turm und Farm zeigen das
//! Ersatz-Asset der Welt; ohne Auflösung, mit fremder Tabelle oder bei unpassendem Ersatz das Basis-Asset.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;
use std::sync::Arc;

use k3c_level::types::Entity;
use k3c_sim::state::{ResourceNode, Site, World, WorldValues};

use super::plan::{Item, Planner, Shape, Sheets};
use super::testutil::{FixedSimView, StubSheets, camera};
use crate::art::skins::Probe;
use crate::art::skins::skins_tests::{PaintedDir, world_of};

/// Jedes Blatt ist geladen; die Ersatz-Assets der Welt sind höher und breiter als ihre Basis.
struct TallSkins;

impl Sheets for TallSkins {
    fn size_of(&self, asset: &str, _anim: &str) -> Option<(f64, f64)> {
        let own = table().values().any(|to| to == asset);
        Some(if own { (6.0, 9.0) } else { (2.0, 4.0) })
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
            ("rock", 10.0),
            ("rock", 12.0),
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
    w.biome.id = "forest".to_string();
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
    planned_with(StubSheets::rc(), w, prepared)
}

fn planned_with(art: Rc<dyn Sheets>, w: &World, prepared: &BTreeMap<String, String>) -> Planner {
    let mut p = Planner::new(Some(art));
    p.skins.prepare(prepared, &super::skin_rules(&OkProbe));
    p.plan(Some(w), None, &camera(6.0), 0.0, &FixedSimView::default());
    p
}

/// AC-08: Ausgang, Portal, der große Findling, Turm und Farm tauschen (die Bäume zeichnet die Welt); der unpassende
/// Busch-Skin (Ersatz fehlt) fällt auf den Busch zurück.
#[test]
fn bauten_objekte_und_natur_zeigen_die_skins_der_welt() {
    let w = world(table());
    let got = sprites(&planned(&w, &table()));
    for want in [
        "objekte/torii",
        "objekte/samurai-lager",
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
    assert!(!got.contains("objekte/felsen-gross"), "{got:?}");
}

/// Die Lebensbalken von Portal, Turm und Farm stehen über dem Ersatz-Asset, nicht auf der Höhe der Basis.
#[test]
fn balken_messen_das_ersatz_asset() {
    let bars = |skins: &BTreeMap<String, String>| -> Vec<(f64, f64)> {
        let mut w = world(skins.clone());
        w.level.entities.clear(); // das Schild des Ausgangs verdeckte den Balken des Turms
        (w.portals, w.portal_hp, w.portal_max_hp) = (vec![6.0], vec![5.0], 10.0);
        for s in &mut w.sites {
            (s.hp, s.max_hp) = (5.0, 10.0);
        }
        let p = planned_with(Rc::new(TallSkins), &w, skins);
        let gauges = p.top.iter().filter(|it| it.shape == Shape::Gauge);
        gauges.map(|it| (it.x, it.y)).collect()
    };
    let (base, own) = (bars(&BTreeMap::new()), bars(&table()));
    for x in [6.0, 4.0, 8.0] {
        let y = |list: &[(f64, f64)]| list.iter().find(|b| b.0 == x).expect("Balken").1;
        let up = y(&own) - y(&base);
        assert!((up - 5.0).abs() < 1e-9, "Balken bei {x} steht {up} statt 5 Units höher");
    }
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
