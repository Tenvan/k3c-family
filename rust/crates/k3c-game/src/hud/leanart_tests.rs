//! Füllstufen des Beutels: leer nur ohne Gold, prall nur voll.

use k3c_platform::TexId;

use super::{LeanArt, ROUND_KEYS, purse_level};
use crate::art::Clip;

#[test]
fn stufen_des_beutels() {
    let of = |n| purse_level(n, "14/30");
    assert_eq!(
        [0, 1, 10, 11, 20, 21, 29].map(of),
        ["leer", "wenig", "wenig", "halb", "halb", "viel", "viel"]
    );
    assert_eq!([30, 31].map(of), ["prall", "prall"]);
    let full = crate::hud::data::purse_max_gold();
    assert_eq!(
        [full / 4, full - 1, full].map(|n| purse_level(n, "")),
        ["wenig", "viel", "prall"],
        "ohne Obergrenze gilt der Grundwert der Daten"
    );
}

#[test]
fn jede_pad_glyphe_findet_ihre_gemalte_taste() {
    let clip = Clip {
        tex: TexId(7),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 1.0,
        h: 1.0,
        columns: 1,
        foot: (0.0, 0.0),
        density: 1.0,
        stride: 0.0,
    };
    let art = LeanArt {
        keys: [Some(clip); ROUND_KEYS.len()],
        ..LeanArt::default()
    };
    for name in crate::hud::glyphs::PAD_GLYPHS {
        let round = art.round_key(&format!("pad:{name}"));
        // Schultertasten bleiben Kappen mit ihrem Namen
        assert_eq!(round.is_some(), !crate::hud::drawglyph::is_shoulder(name), "{name}");
    }
    assert!(art.round_key("key:A").is_none());
    assert!(LeanArt::default().round_key("pad:X").is_none());
}
