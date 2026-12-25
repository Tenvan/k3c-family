//! NW8.4 (B-1384/AC-01): Jede Ebene hat ihre Anordnung, der Kampfplatz bleibt frei; der Ordner lädt auch andere Szenen.

use super::*;
use crate::testutil::data_dir;

fn grounds() -> BossGrounds {
    boss_grounds_from(&Source::Dir(data_dir())).expect("boss-grounds.json")
}

#[test]
fn jede_ebene_hat_eine_anordnung_mit_freiem_kampfplatz() {
    let g = grounds();
    let levels: Vec<&str> = g.levels.keys().map(String::as_str).collect();
    assert_eq!(levels, ["cave", "crystal", "forest", "ironhold", "mine"]);
    assert!(g.clear >= 4.0, "Platz für Boss und zwei Könige");
    for (level, list) in &g.levels {
        assert!(list.len() >= 8, "{level}: {}", list.len());
        for p in list {
            assert!(p.asset.starts_with(&format!("bossplatz/{level}-")), "{}", p.asset);
            assert!(p.dx.abs() >= g.clear, "{}: dx {} im Kampfplatz", p.asset, p.dx);
            assert!(p.dy <= 1.0, "{}: tief unter der Gehlinie", p.asset);
        }
        assert!(list.iter().any(|p| p.light.is_some()), "{level}: kein Licht");
    }
}

fn with(piece: &str) -> Result<BossGrounds, Fehler> {
    let raw = format!(r#"{{"clear":5,"lamp":{{"k":0.5,"day":0.4,"flicker":0.2}},"levels":{{"forest":[{piece}]}}}}"#);
    let files = [(file(BOSS_GROUNDS), raw)].into_iter().collect();
    boss_grounds_from(&Source::Mem(files))
}

#[test]
fn falsche_anordnung_wird_abgelehnt() {
    let ok = r##"{"asset":"a/b","dx":-6,"scale":1,"layer":"vorn","light":{"color":"#ff8000","radius":3,"y":1}}"##;
    let p = &with(ok).expect("gültig").levels["forest"][0];
    assert_eq!(p.light.map(|l| l.color), Some(Hex([1.0, 128.0 / 255.0, 0.0])));
    for bad in [
        r#"{"asset":"a/b","dx":1,"scale":1,"layer":"vorn"}"#,
        r#"{"asset":"a/b","dx":-6,"scale":0,"layer":"vorn"}"#,
        r#"{"asset":"a/b","dx":-6,"scale":1,"layer":"oben"}"#,
        r##"{"asset":"a/b","dx":-6,"scale":1,"layer":"vorn","light":{"color":"rot","radius":3,"y":1}}"##,
    ] {
        assert!(with(bad).is_err(), "{bad}");
    }
}

#[test]
fn der_ordner_dient_auch_anderen_szenen() {
    let sea: serde_json::Value = load(&Source::Embedded, "sea-chart").expect("sea-chart.json");
    assert!(sea.is_object());
    let e = load::<serde_json::Value>(&Source::Embedded, "fehlt").expect_err("fehlt");
    assert!(e.to_string().starts_with("data/painted-scenes/fehlt.json"), "{e}");
}
