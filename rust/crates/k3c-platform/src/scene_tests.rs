//! Packung der Szene und Verhalten des Bildes bei gemalten Stücken (ohne GPU).

use super::*;
use crate::{Affine, Canvas, Frame, Kind};

#[test]
fn zeilen_liegen_wie_im_shader() {
    let mut s = Scene {
        rect: Rect::new(1.0, 2.0, 3.0, 4.0),
        ground: 626.0,
        ..Scene::default()
    };
    s.source.side = 0.25;
    s.forest[31] = 0.5;
    s.veil[31] = 0.75;
    s.curtains[7].pattern = 9.0;
    s.tones.ramps[15][5] = [0.1, 0.2, 0.3];
    s.surge.x = -7.0;
    s.surge.lift[39] = 12.0;
    let r = s.rows((960.0, 540.0), 1920.0);
    assert_eq!(r[0], [1.0, 2.0, 3.0, 4.0]);
    assert_eq!(r[1][0], 626.0);
    assert_eq!(r[2], [960.0, 540.0, 0.5, 0.5]);
    assert_eq!(r[17][3], 0.25, "fluss.w: wie viel die Lage der Quelle zählt");
    assert_eq!(r[19 + 8 + 7][3], 0.5, "Walddichte rechts außen");
    assert_eq!(r[19 + 24 + 7][3], 9.0, "letzter Vorhang");
    assert_eq!(
        r[19 + 32 + 31][3],
        0.75,
        "Schleier rechts außen im freien Platz der Farben"
    );
    assert_eq!(
        r[SCENE_ROWS - 11],
        [0.1, 0.2, 0.3, 0.0],
        "letzte Farbe der letzten Reihe"
    );
    assert_eq!(r[18][2..], [-7.0, 12.0], "wasserart.zw: erste Stelle und höchster Hub");
    assert_eq!(r[SCENE_ROWS - 1][3], 12.0, "Hub an der letzten Stelle");
    // Szenen liegen auf Vielfachen von 256 Byte: Bis 160 Zeilen kostet das Hochwasser keinen Speicher
    const { assert!(SCENE_ROWS <= 160) }
}

#[test]
fn bild_haelt_reihenfolge_und_buendelt_gleiche_art() {
    let mut f = Frame::new();
    f.begin();
    let t = f.texture_pair(&[255; 16], None, 2, 2);
    let src = Rect::new(0.0, 0.0, 2.0, 2.0);
    assert!(f.scene(&Scene::default()));
    f.paint(Some(t), src, Affine::IDENTITY, &Paint::new(Art::Trunk));
    f.paint(Some(t), src, Affine::IDENTITY, &Paint::new(Art::Trunk));
    f.rect(src, [1.0; 4]);
    f.paint(Some(t), src, Affine::IDENTITY, &Paint::new(Art::Leaf));
    f.lamp(&Lamp::default()); // ohne Stärke: fällt weg
    f.lamp(&Lamp {
        r: 10.0,
        k: 1.0,
        ..Lamp::default()
    });
    f.finish();
    let kinds: Vec<_> = f.runs().iter().map(|r| (r.kind, r.count)).collect();
    assert_eq!(
        kinds,
        [
            (Kind::Scene, 1),
            (Kind::Paint(Art::Trunk), 2),
            (Kind::Quads, 1),
            (Kind::Paint(Art::Leaf), 1)
        ]
    );
    assert_eq!(f.scene_calls().len(), 1);
    assert_eq!(f.scene_calls()[0].lamps, 0..1);
    assert_eq!(f.paint_calls().len(), 3);
}

#[test]
fn ohne_gemalte_flaeche_zeichnet_das_spiel_wie_frueher() {
    let mut f = Frame::new();
    f.set_scene_support(false);
    assert!(!f.can_paint());
    assert!(!f.scene(&Scene::default()));
}

#[test]
fn einfache_sprites_werden_nur_in_der_szene_beleuchtet() {
    let mut f = Frame::new();
    f.begin();
    let t = f.texture(&[255; 16], 2, 2);
    let (src, dst) = (Rect::new(0.0, 0.0, 2.0, 2.0), Rect::new(10.0, 20.0, 40.0, 60.0));
    let cell = Some(Rect::new(0.0, 0.0, 1920.0, 540.0));
    f.shade(true);
    f.sprite(t, src, dst, [1.0; 4]);
    f.clip(cell);
    f.scene(&Scene::default());
    f.sprite(t, src, dst, [1.0; 4]);
    f.shade(false);
    f.sprite(t, src, dst, [1.0; 4]);
    f.shade(true);
    f.layer(800);
    f.sprite(t, src, dst, [1.0; 4]);
    f.finish();
    let kinds: Vec<_> = f.runs().iter().map(|r| r.kind).collect();
    assert_eq!(
        kinds,
        [
            Kind::Quads,
            Kind::Scene,
            Kind::Paint(Art::Body),
            Kind::Quads,
            Kind::Quads
        ],
        "vor der Szene, ausgeschaltet und auf der Ebene der Anzeige bleibt das Sprite einfach"
    );
}
