//! Tests zum Einsiedler (RU62.11, B-1001): vor der Zahlung Hütte mit Figur und Preis, danach leere Hütte; im Hub Gerüst mit
//! Figur, dann das Bauwerk; jedes Bild steht in der Stückliste.

use k3c_sim::state::hermit_view::{HermitHut, HermitPhase, HermitState};
use k3c_sim::state::{Site, World};

use super::listen::SiteFlags;
use super::plan::{Item, Planner, Shape, Sheets};
use super::plan_hermit::{HUT_ASSET, building_asset, figure_asset};
use super::testutil::{StubSheets, camera};

fn hermit(phase: HermitPhase, hut: bool) -> HermitState {
    HermitState {
        hermit: "swordsmith".to_string(),
        building: "dojo".to_string(),
        price: 40,
        hut: hut.then_some(HermitHut { x: 10.0, range: 2.0 }),
        phase,
        progress: 0.5,
        open: true,
        ..Default::default()
    }
}

fn assets(items: &[Item]) -> Vec<&'static str> {
    items
        .iter()
        .filter(|it| it.shape == Shape::Sprite)
        .map(|it| it.look.asset)
        .collect()
}

fn hut_plan(phase: HermitPhase) -> Planner {
    let w = World {
        hermit: Some(hermit(phase, true)),
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.hermit_hut(&w, &camera(10.0));
    p
}

fn hall_plan(phase: HermitPhase, state: &str) -> Planner {
    let s = Site {
        id: 7,
        kind: "hermitHall".to_string(),
        x: 30.0,
        state: state.to_string(),
        hp: 100.0,
        max_hp: 100.0,
        ..Default::default()
    };
    let w = World {
        hermit: Some(hermit(phase, false)),
        sites: vec![s.clone()],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    let fl = SiteFlags {
        visible: true,
        ..Default::default()
    };
    p.hall_site(&w, &s, None, fl);
    p
}

#[test]
fn vor_der_zahlung_steht_huette_mit_figur_und_preis() {
    let p = hut_plan(HermitPhase::Hut);
    assert_eq!(assets(&p.body), vec![HUT_ASSET, "figuren/schwertschmied"]);
    let t = p.top.iter().find(|it| it.shape == Shape::Text).expect("Preis");
    assert_eq!(t.text, "40");
}

#[test]
fn nach_der_zahlung_ist_die_huette_leer() {
    for phase in [HermitPhase::Walking, HermitPhase::Built, HermitPhase::Fallen] {
        let p = hut_plan(phase);
        assert_eq!(assets(&p.body), vec![HUT_ASSET], "{phase:?}");
        assert!(p.top.is_empty(), "kein Preis bei {phase:?}");
    }
}

#[test]
fn ohne_huette_in_der_stufe_wird_nichts_gezeichnet() {
    let w = World {
        hermit: Some(hermit(HermitPhase::Hut, false)),
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.hermit_hut(&w, &camera(10.0));
    assert!(p.body.is_empty() && p.top.is_empty());
}

#[test]
fn im_bau_stehen_geruest_balken_und_figur() {
    let p = hall_plan(HermitPhase::Walking, "hermitBuilding");
    let a = assets(&p.body);
    assert!(a.contains(&"gebaeude-paper/geruest-6"), "Gerüst: {a:?}");
    assert!(a.contains(&"figuren/schwertschmied"), "Figur: {a:?}");
    assert!(!a.contains(&"gebaeude-paper/dojo"));
    assert!(
        p.top.iter().any(|it| it.shape == Shape::Gauge && it.size == 0.5),
        "Baubalken"
    );
}

#[test]
fn fertig_steht_das_bauwerk_ohne_figur() {
    let p = hall_plan(HermitPhase::Built, "built");
    assert_eq!(assets(&p.body), vec!["gebaeude-paper/dojo"]);
}

#[test]
fn vor_der_zahlung_bleibt_der_hub_platz_leer() {
    let p = hall_plan(HermitPhase::Hut, "unpaid");
    assert!(p.body.is_empty() && p.top.is_empty());
}

#[test]
fn huette_figuren_und_bauwerke_sind_gemalt() {
    let pieces = crate::art::complete::wanted();
    let named = ["swordsmith", "priestess"].map(figure_asset);
    let built = ["dojo", "shrine"].map(building_asset);
    for a in named.into_iter().chain(built).chain([Some(HUT_ASSET)]) {
        let a = a.expect("Zuordnung");
        assert!(pieces.contains(a), "{a} fehlt in der Stückliste");
    }
}

/// Blätter einer Welt ohne eigenes Gerüst für den Schrein.
struct Elsewhere;

impl Sheets for Elsewhere {
    fn size_of(&self, asset: &str, _anim: &str) -> Option<(f64, f64)> {
        (asset != "gebaeude-paper/geruest-schrein").then_some((1.0, 1.0))
    }
}

/// B-1574: Der Schrein wächst in Ägypten in seinem eigenen Gerüst, wo es nicht geladen ist, im gemeinsamen.
#[test]
fn schrein_hat_sein_geruest_nur_wo_es_geladen_ist() {
    let plan = |sheets: std::rc::Rc<dyn Sheets>| {
        let site = Site {
            kind: "hermitHall".to_string(),
            state: "hermitBuilding".to_string(),
            ..Default::default()
        };
        let w = World {
            hermit: Some(HermitState {
                hermit: "priestess".to_string(),
                building: "shrine".to_string(),
                ..hermit(HermitPhase::Walking, false)
            }),
            ..Default::default()
        };
        let mut p = Planner::new(Some(sheets));
        p.hall_site(&w, &site, None, SiteFlags::default());
        assets(&p.body)
    };
    let own = plan(StubSheets::rc());
    assert_eq!(own, ["gebaeude-paper/geruest-schrein", "figuren/priesterin"]);
    let common = plan(std::rc::Rc::new(Elsewhere));
    assert_eq!(common, ["gebaeude-paper/geruest-6", "figuren/priesterin"]);
}
