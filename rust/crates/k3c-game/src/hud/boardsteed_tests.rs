//! Die Tafel am Gatter: matt bis zum eigenen Tier, Gold darüber hinaus, alles innerhalb des Rands.

use super::*;
use crate::hud::boardsheet::boardsheet_tests::faults;
use crate::view::board::{Gauge, Next, Price};

/// Der Schimmel aus der Vorlage B661.
fn schimmel(iron: bool) -> Board {
    let gauge = |label: &str, value, own| Gauge {
        label: label.into(),
        value,
        own,
    };
    Board {
        title: "Schimmel".into(),
        purpose: "Hält doppelt so lange durch".into(),
        next: Next {
            price: vec![Price {
                res: "gold",
                text: "40".into(),
                lacks: true,
            }],
            note: "Dir fehlen 26 Gold".into(),
            ..Next::default()
        },
        steed: Some(Steed {
            gauges: [gauge("Tempo", 0.5, 0.5), gauge("Ausdauer", 1.0, 0.5)],
            legend: "dein Pferd".into(),
            iron,
            ..Steed::default()
        }),
        ..Board::default()
    }
}

#[test]
fn die_vorlagen_passen_auf_tuch_und_eisen() {
    for iron in [false, true] {
        assert_eq!(faults(&schimmel(iron)), Vec::<String>::new(), "Eisen {iron}");
    }
}

#[test]
fn das_hufeisen_sitzt_auf_dem_wert_des_eigenen_tiers() {
    let b = schimmel(false);
    let wide = |_: Face, s: &str, px: f64| 0.45 * px * s.chars().count() as f64;
    for flat in [false, true] {
        let s = steed_sheet(&b, b.steed.as_ref().unwrap(), flat, &wide);
        let bars: Vec<_> = s.stamps.iter().filter(|s| matches!(s.mark, Mark::Bar(..))).collect();
        assert_eq!(bars.len(), 2);
        assert_eq!([bars[0].mark, bars[1].mark], [Mark::Bar(0.5, 0.5), Mark::Bar(1.0, 0.5)]);
        for bar in bars {
            assert!(bar.size.0 > 90.0, "flach {flat}: Balken nur {:.0} lang", bar.size.0);
            let shoe = (bar.at.0 + 0.5 * bar.size.0, bar.at.1);
            assert!(s.stamps.iter().any(|s| s.mark == Mark::Shoe && s.at == shoe));
        }
    }
}
