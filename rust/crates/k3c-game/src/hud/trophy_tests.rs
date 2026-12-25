//! B-1262: Trophäen-Assets im Diorama der Seekarte, geprüft über die Zeichenliste (Textur und Quelle je Sprite).

use k3c_platform::{Affine, Canvas, Filter, FontId, NullCanvas, Rect as PRect, TexId, Vertex};

use super::Hud;
use super::drawsea_paper::{SeaExtra, SeaSheet, sea_paper_plan, sea_sheet};
use super::icons::HUD_ASSETS;
use super::layout::Rect;
use super::seekarte::{SeaKind, SeaView};
use super::seekarte_paper_tests::sea_lib;
use super::testutil::{StubView, open_switch};
use crate::art::trophy_assets;
use crate::view::frame::RouteIsland;
use crate::view::profile::PROFILE_WASD;
use crate::view::roles::AssetSource;

/// Zeichenfläche, die Textur und Quelle jedes Sprites merkt.
#[derive(Default)]
pub(super) struct Sprites(pub(super) Vec<(TexId, PRect)>);

impl Canvas for Sprites {
    fn size(&self) -> (f32, f32) {
        (1920.0, 1080.0)
    }
    fn texture_with(&mut self, _: &[u8], _: u32, _: u32, _: Filter) -> TexId {
        TexId(0)
    }
    fn free_texture(&mut self, _: TexId) {}
    fn sprite(&mut self, t: TexId, src: PRect, _: PRect, _: [f32; 4]) {
        self.0.push((t, src));
    }
    fn sprite_tf(&mut self, t: TexId, src: PRect, _: Affine, _: [f32; 4]) {
        self.0.push((t, src));
    }
    fn mesh(&mut self, _: TexId, _: &[Vertex], _: &[u16]) {}
    fn rect(&mut self, _: PRect, _: [f32; 4]) {}
    fn stroke_rect(&mut self, _: PRect, _: f32, _: [f32; 4]) {}
    fn fill_circle(&mut self, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_circle(&mut self, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_line(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn fill_path(&mut self, _: &[[f32; 2]], _: [f32; 4]) {}
    fn text(&mut self, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn font(&mut self, _: &[u8]) -> Result<FontId, String> {
        Err("keine Schrift".to_string())
    }
    fn text_font(&mut self, _: FontId, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn text_width(&self, _: FontId, _: &str, _: f32) -> f32 {
        0.0
    }
}

/// Route mit der abgeschlossenen Insel `a` (Welt nil) und der offenen Insel `b`.
fn done_view() -> SeaView {
    let isl = |id: &str, etappe, world: &str| RouteIsland {
        id: id.to_string(),
        name: id.to_uppercase(),
        etappe,
        world: world.to_string(),
        ..RouteIsland::default()
    };
    let mut v = SeaView::default();
    v.refresh(
        "de",
        PROFILE_WASD,
        Some(&open_switch("")),
        &[isl("a", 1, "nil"), isl("b", 2, "sengoku")],
    );
    v.rows[0].nodes[0].kind = SeaKind::Done;
    v
}

/// Zeichnet das Diorama und meldet, wie oft das Sheet `t` in der Zeichenliste steht.
fn drawn(h: &mut Hud, v: &mut SeaView, t: &SeaSheet) -> usize {
    let a = h.sea_art_of(v).expect("Diorama");
    let cell = Rect::new(0.0, 0.0, 1920.0, 1080.0);
    let p = sea_paper_plan(&v.sizes, v.rows.len(), cell, 1.0);
    let mut c = Sprites::default();
    h.draw_sea_scene(&mut c, None, v, &a, &p, &SeaExtra::default());
    h.sea_isl = a.isl;
    c.0.iter().filter(|s| **s == (t.frame.tex, t.frame.src)).count()
}

/// AC-01: Das HUD meldet nur die ladbaren Trophäen, jede für sich.
#[test]
fn hud_meldet_ladbare_trophaeen() {
    let mut h = Hud::new(None, Box::new(StubView));
    h.use_trophies(trophy_assets(), &|a| !a.ends_with("-nil"));
    let got = AssetSource::assets(&h, "forest", &Default::default());
    assert_eq!(got.len(), HUD_ASSETS.len() + 3, "{got:?}");
    assert!(got.contains(&"objekte/trophaee-sengoku".to_string()));
    assert!(!got.contains(&"objekte/trophaee-nil".to_string()) && got.is_sorted());
}

/// AC-02: Die abgeschlossene Insel zeigt das Asset ihrer Welt genau einmal; ohne geladenes Sheet gilt die Form. Ohne
/// gerenderte Grafik übersprungen.
#[test]
fn diorama_zeichnet_das_trophaeen_asset() {
    let Some(mut h) = sea_lib() else {
        eprintln!("übersprungen: Grafik fehlt");
        return;
    };
    let lib = h.lib.clone().expect("Bibliothek");
    let nil = sea_sheet(&lib.borrow(), "objekte/trophaee-nil").expect("Trophäe geladen");
    let mut v = done_view();
    assert_eq!(drawn(&mut h, &mut v, &nil), 1);
    // ohne die Trophäen im Level: Diorama bleibt, Trophäe als Form
    let without: Vec<String> = AssetSource::assets(&h, "forest", &Default::default())
        .into_iter()
        .filter(|a| !a.contains("trophaee"))
        .collect();
    lib.borrow_mut()
        .set_levels(&[("forest".to_string(), without)].into(), &mut NullCanvas::default())
        .expect("Level");
    let a = h.sea_art_of(&v).expect("Diorama bleibt");
    assert!(a.isl.iter().all(|i| i.trophy.is_none()), "Rückfall auf die Form");
}
