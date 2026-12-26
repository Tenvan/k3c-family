use super::*;
use crate::game::film::{Film, Phase};

/// B-1462: Hinter dem Menü treten nacheinander alle Einlagen auf, und danach ist die Kulisse wieder wie vorher.
#[test]
fn hinter_dem_menue_spielen_die_einlagen_und_raeumen_wieder_auf() {
    let mut f = Film::open(false).expect("Film");
    assert_eq!(f.phase(), Phase::Backdrop);
    let cast = |f: &Film| (f.isl.stages[0].troops.len(), f.isl.stages[0].enemies.len());
    f.step();
    let before = cast(&f);
    let mut seen = [false; 3];
    let mut crowned = false;
    for _ in 0..3 * (PAUSE + LENGTH[0]) {
        f.step();
        if let Some(g) = &f.gag {
            seen[g.which] = true;
            crowned |= f.isl.stages[0].enemies.iter().any(|e| e.crown.is_some());
        }
        if seen == [true; 3] && f.gag.is_none() {
            break;
        }
    }
    assert_eq!(seen, [true; 3]);
    assert!(crowned, "ein Gierling trägt die Krone");
    assert_eq!(cast(&f), before);
    assert!(f.isl.stages[0].players[0].crown.is_none());
}

/// B-1462: „Intro“ im Hauptmenü spielt den Film von vorn; eine Taste bringt wieder die Kulisse.
#[test]
fn das_intro_laesst_sich_neu_starten_und_abbrechen() {
    let mut f = Film::open(false).expect("Film");
    f.step();
    f.replay();
    assert_eq!(f.phase(), Phase::Rolling);
    f.step();
    f.skip();
    for _ in 0..90 {
        f.step();
    }
    assert!(f.ready());
}
