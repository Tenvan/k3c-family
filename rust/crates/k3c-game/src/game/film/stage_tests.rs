//! Was auf der Bühne der Filme steht: Lager und Portale samt ihrem Bild.

use std::rc::Rc;

use super::set::{camp_x, portal_x};
use super::tale::tale_tests::world_def;
use super::tales::TALES;
use super::{Film, Phase};
use crate::game::layout;
use crate::props::nature::entity_look;
use crate::props::plan::{Item, Planner, Sheets};
use crate::view::cell::rect;
use crate::view::frame::Frame;
use crate::view::simview::LiveSimView;

/// Jedes Blatt ist geladen.
struct AllSheets;

impl Sheets for AllSheets {
    fn size_of(&self, _asset: &str, _anim: &str) -> Option<(f64, f64)> {
        Some((1.0, 1.0))
    }
}

/// Was die Bauten im Fenster 1920 × 1080 zeichnen, und Mitte und halbe Breite des Bilds.
fn drawn(film: &Film) -> (Vec<Item>, f64, f64) {
    let mut f = Frame::default();
    film.fill(&mut f);
    let mut cells = Vec::new();
    layout::cells(&mut cells, rect(0, 0, 1920, 1080), &f);
    f.cells.clone_from(&cells);
    let cam = film.camera(&f, &cells[0], 1.0);
    let mut p = Planner::new(Some(Rc::new(AllSheets)));
    p.plan(f.stages[0].world.as_deref(), None, &cam, 0.0, &LiveSimView);
    (p.body, cam.x, cam.half / cam.scale)
}

/// „An einem kleinen Feuer findet er Menschen“: Zelt und Feuer stehen im Bild, die Landstreicher daran.
#[test]
fn lagerszene_zeigt_das_lager() {
    let mut film = Film::open(true).expect("Film");
    let look = entity_look("recruitCamp", "forest").expect("Bild des Lagers").0;
    let (mut seen, mut all) = (0, 0);
    while film.shot <= 1 {
        film.step();
        if film.shot != 1 || film.flight.is_some() {
            continue;
        }
        let (body, x, half) = drawn(&film);
        let camp = camp_x(film.world());
        all += 1;
        seen += usize::from(
            body.iter()
                .any(|i| i.look == look && i.x == camp && (i.x - x).abs() < half - 3.0),
        );
        if film.tick == 1 {
            let folk: Vec<_> = film.world().troops.iter().map(|t| (&t.kind, t.x - camp)).collect();
            let near = folk.iter().filter(|(_, dx)| dx.abs() < 7.0);
            assert!(near.count() >= 3, "Landstreicher am Lager: {folk:?}");
        }
    }
    assert!(all > 200 && seen == all, "Lager in {seen} von {all} Takten im Bild");
}

/// Verrückt der Bühnenbau ein Lager oder Portal, geht sein Bild mit: Keins steht ohne Bild, kein Bild ohne seins.
#[test]
fn lager_und_portale_stehen_bei_ihrem_bild() {
    let tales = TALES.iter().map(|t| Film::tale(&world_def(t.world)).expect(t.world));
    for film in std::iter::once(Film::open(true)).chain(tales) {
        let film = film.expect("Film");
        assert_eq!(film.phase(), Phase::Rolling);
        let w = film.world();
        let sorted = |mut xs: Vec<f64>| {
            xs.sort_by(f64::total_cmp);
            xs
        };
        let looks = |kind: &str| {
            let of = w.level.entities.iter().filter(|e| e.kind == kind);
            sorted(of.map(|e| e.x).collect())
        };
        assert_eq!(looks("portal"), sorted(w.portals.clone()), "{} Portale", w.world_id);
        let camps = sorted(w.camps.iter().map(|c| c.x).collect());
        assert_eq!(looks("recruitCamp"), camps, "{} Lager", w.world_id);
    }
}

/// „Tief im Wald wartet der Häuptling“: Vom Portal bis zum Häuptling steht weder Mauer noch Turm, auch keine Mauer im
/// Hintergrund.
#[test]
fn hinter_dem_portal_ist_nur_wald() {
    let mut film = Film::open(true).expect("Film");
    while film.phase() == Phase::Rolling {
        film.step();
        let w = film.world();
        let forts = w.sites.iter().filter(|s| matches!(s.kind.as_str(), "wall" | "tower"));
        let far: Vec<f64> = forts.map(|s| s.x).filter(|x| *x > portal_x(w)).collect();
        assert!(far.is_empty(), "Einstellung {}: {far:?}", film.shot);
    }
}
