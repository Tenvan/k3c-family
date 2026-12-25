//! NW8.3, Nachbesserungen: Meldungen auf der Karte, Zeilen im Hinweisschild, Wolkenumlauf, Ablegen und Kielwasser.

use k3c_data::scenes_sea::{SeaChart, sea_chart};

use super::drawcell::report_of;
use super::layout::Rect;
use super::seachart_back::cloud_x;
use super::seachart_deco::notice_place;
use super::seachart_draw::notice_lines;
use super::seachart_layout::crossing;
use super::seachart_model::ChartModel;
use super::seachart_state::ChartState;
use super::seachart_view::ChartView;
use super::seachart_voyage::{veil_alpha, wake_spot};
use super::seekarte::SeaView;
use super::state::SeatState;
use super::testutil::{open_switch, painted_hud, sea_route};
use crate::art::packs::Packs;
use crate::art::packs_testutil::{Shelfmark, grafik, need};
use crate::art::testutil::copy_dir;
use crate::art::{STAND, WorldViews};

fn rule() -> &'static SeaChart {
    sea_chart().expect("sea-chart.json")
}

#[test]
fn die_meldung_der_haelfte_kommt_auf_die_karte() {
    let mut st = SeatState::default();
    assert_eq!(report_of(&st, false), "");
    st.banner.add("abgelehnt");
    st.banner.step(0.0);
    assert_eq!(report_of(&st, false), "abgelehnt");
    assert_eq!(report_of(&st, true), "", "knapp zählt nur die knappe Zeile");
    st.lean.notes.say("knapp".to_string(), 2.0);
    st.lean.notes.step(0.1);
    st.lean.notes.step(0.1);
    assert_eq!(report_of(&st, true), "knapp");
    for _ in 0..100 {
        st.lean.notes.step(0.1);
    }
    assert_eq!(report_of(&st, true), "", "ausgeblendet");
}

/// Die Karte bekommt zu einem Andenken die Trophäe ihrer Welt, das Menü die Karte der Welt: Das Spiel fragt die Bewegung an,
/// die das gemalte Blatt hat.
#[test]
fn trophaee_und_weltkarte_jeder_welt_sind_zu_zeichnen() {
    let from = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt");
    if !from.join("weltbilder/trophaee-standard/manifest.json").is_file() {
        let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
        assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    }
    let root = grafik("karte-trophaee");
    let views = ["standard", "sengoku", "nil", "britannien"].map(|w| (w, WorldViews::shared().of(w).expect(w)));
    for id in views.iter().flat_map(|(_, v)| [&v.trophy, &v.card]) {
        copy_dir(&from.join(id), &root.join("gemalt").join(id));
    }
    let c = &mut k3c_platform::Frame::new();
    let mut h = painted_hud();
    let lib = h.lib.clone().expect("Bibliothek");
    lib.borrow_mut().packs = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).expect("Pakete");
    lib.borrow_mut().stills.at_once = true;
    for (world, view) in views {
        h.chart.world = world.to_string();
        assert!(
            h.chart_request(c, false).is_none(),
            "{world}: ohne Andenken keine Trophäe"
        );
        assert!(h.chart_request(c, true).is_some(), "{world}: {}", view.trophy);
        let lib = &mut lib.borrow_mut();
        assert!(
            lib.still(&view.card, c) && lib.still_clip(&view.card, STAND).is_some(),
            "{world}"
        );
    }
}

#[test]
fn warten_und_meldung_stehen_neben_der_chronik() {
    let memo = ["fertig", "3 Tage"];
    assert_eq!(notice_lines("", "", memo, 3), ["fertig", "3 Tage", ""]);
    assert_eq!(notice_lines("Warten", "", memo, 3), ["Warten", "fertig", "3 Tage"]);
    assert_eq!(notice_lines("Warten", "", memo, 2), ["Warten", "3 Tage", ""]);
    assert_eq!(notice_lines("Warten", "Nein", memo, 3), ["Warten", "Nein", "3 Tage"]);
    assert_eq!(notice_lines("Warten", "Nein", memo, 2), ["Warten", "Nein", ""]);
    assert_eq!(notice_lines("Warten", "", ["", ""], 3), ["Warten", "", ""]);
}

/// In der Bildhälfte liegen beide Schilder unter allen Namen, neben der Fußzeile und im Rahmen, auch bei langer Zeile.
#[test]
fn schilder_verdecken_in_der_bildhaelfte_weder_insel_noch_name() {
    let (r, f) = (rule(), &rule().formats.wide);
    let v = ChartView::of(r, Rect::new(0.0, 540.0, 1920.0, 540.0));
    let horizon = r.background.horizon;
    let lowest = r.layout.columns.iter().flat_map(|c| [c.single, c.upper, c.lower]);
    let lowest = lowest
        .map(|[_, y, s]| v.y(horizon + (y - horizon) * v.squash + (113.0 + r.name.below) * s))
        .fold(0.0, f64::max);
    for text in [150.0, 420.0, 900.0] {
        let [left, right] = [0, 1].map(|i| notice_place(&v, f, i, text));
        for ((x, y), wide, shrink) in [left, right] {
            let (from, to, half) = (x - wide / 2.0, x + wide / 2.0, 22.0 * v.title);
            assert!(y - half >= lowest + 8.0, "unter den Namen: {y} zu {lowest}");
            assert!(y + half <= 1080.0 - 12.0, "über der Leiste");
            assert!(from >= 95.0 && to <= 1825.0, "zwischen den Ecken: {from} bis {to}");
            assert!(to <= 960.0 - 304.0 || from >= 960.0 + 304.0, "neben der Fußzeile");
            assert!(text * shrink <= wide, "Text passt");
        }
        assert!(left.0.0 < right.0.0);
    }
}

#[test]
fn wolken_wechseln_nur_ausserhalb_des_bilds_die_seite() {
    for width in [1920.0, 3200.0, 4328.0] {
        for c in &rule().background.clouds {
            let xs: Vec<f64> = (0..20_000).map(|i| cloud_x(c, f64::from(i), 0.0, width)).collect();
            let (lo, hi) = xs.iter().fold((f64::MAX, f64::MIN), |(l, h), x| (l.min(*x), h.max(*x)));
            assert!(lo <= -400.0, "{}: links draußen, {lo}", c.clip);
            assert!(hi >= width + 130.0, "{} bei {width}: rechts draußen, {hi}", c.clip);
        }
    }
}

/// Im vollen Bild gelten die Perioden aus den Daten (wie die Vorschau S488).
#[test]
fn im_vollbild_bleibt_der_umlauf() {
    for c in &rule().background.clouds {
        let x = cloud_x(c, 12.0, 0.0, 1920.0);
        assert_eq!(x, (c.phase * c.period + 12.0 * c.speed).rem_euclid(c.period) - 420.0);
    }
}

#[test]
fn beim_ablegen_blendet_die_fahrt_auf() {
    let fade = rule().voyage.fade;
    assert_eq!(veil_alpha(0.0, fade), 1.0);
    assert!((veil_alpha(fade / 2.0, fade) - 0.5).abs() < 1e-9);
    assert_eq!(veil_alpha(fade, fade), 0.0);
    assert_eq!(veil_alpha(0.0, 0.0), 0.0);
}

#[test]
fn die_wellen_laufen_auf_der_fahrt_weiter() {
    let mut chart = ChartState::default();
    chart.seats[0].time = 7.0;
    chart.seats[1].time = 12.0;
    assert_eq!(chart.sea_time(0.5), 12.5);
}

#[test]
fn nach_der_ankunft_laeuft_das_kielwasser_aus() {
    let r = rule();
    let mut sea = SeaView::default();
    sea.refresh("de", "xbox", Some(&open_switch("")), &sea_route());
    let mut m = ChartModel::default();
    m.sync(r, &sea, "standard", 1.0);
    let c = crossing(&r.voyage, &m.places, 0, 3, 1920.0).expect("Fahrt");
    assert!(wake_spot(r, &c, 5.0, 5.0, 0, 1.0).is_some());
    for i in 0..r.wake.count {
        assert!(
            wake_spot(r, &c, 5.0 + r.wake.life + 0.1, 5.0, i, 1.0).is_none(),
            "Paar {i}"
        );
    }
}
