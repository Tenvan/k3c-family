//! NW8.3 (B-1382): sea-chart.json lädt typisiert, eingebettet wie aus dem Ordner; falsche Regeln werden abgelehnt.

use super::*;
use crate::testutil::data_dir;

#[test]
fn die_anordnung_laedt_typisiert() {
    let c = sea_chart_from(&Source::Dir(data_dir())).expect("sea-chart.json");
    assert_eq!(sea_chart_from(&Source::Embedded).expect("eingebettet"), c);
    assert_eq!(c.formats.wide.size, [1920.0, 1080.0]);
    assert_eq!((c.layout.per_column, c.layout.columns.len()), (2, 8));
    assert_eq!(c.layout.columns[0].upper, [-40.0, 396.0, 0.76]);
    assert_eq!(c.camera.open_hold, 0.7);
    assert_eq!(c.voyage.fade, 0.35);
    assert_eq!((c.name.max_width, c.name.locked_alpha), (262.0, 0.7));
    assert_eq!(c.more.pulse.travel, 5.0);
    assert_eq!(c.route_look.sailed.clip, "hell");
}

#[test]
fn jede_genannte_insel_hat_einen_umriss() {
    let c = sea_chart().expect("sea-chart.json");
    let named = c.islands.values().flat_map(|w| w.values());
    for art in named.chain(c.fallback.values().flatten()) {
        assert!(c.radius.contains_key(art), "{art}");
    }
}

#[test]
fn unbrauchbare_regeln_werden_abgelehnt() {
    let good: serde_json::Value = load(&Source::Embedded, SEA_CHART).expect("sea-chart.json");
    for (path, value) in [
        ("/layout/columns", serde_json::json!([])),
        ("/layout/perColumn", serde_json::json!(3)),
        ("/camera/seconds", serde_json::json!(0)),
        ("/camera/step", serde_json::json!(0)),
        ("/camera/accel", serde_json::json!(-1)),
        ("/ship/berths", serde_json::json!([])),
    ] {
        let mut bad = good.clone();
        *bad.pointer_mut(path).expect(path) = value;
        let files = [(crate::scenes::file(SEA_CHART), bad.to_string())]
            .into_iter()
            .collect();
        let e = sea_chart_from(&Source::Mem(files)).expect_err(path);
        assert!(e.to_string().starts_with("data/painted-scenes/sea-chart.json"), "{e}");
    }
}
