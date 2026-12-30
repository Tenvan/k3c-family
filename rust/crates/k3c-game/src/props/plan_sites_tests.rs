//! Bauplätze, Hintergrundmauer, Truhen und Münzen auf Literal-Welten.

use k3c_sim::state::{Coin, Pickup, Player, Site, World};

use super::building_texts::site_name;
use super::buildings::DAMAGE_SHADE;
use super::listen::{HubState, Opening, SiteFlags, StageInfo};
use super::plan::{Item, POOR_RED, Planner, Shape};
use super::sites::Candidate;
use super::testutil::{StubSheets, camera, wall_at};
use super::words::Lang;

fn has_text(items: &[Item], part: &str) -> bool {
    items.iter().any(|it| it.shape == Shape::Text && it.text.contains(part))
}

fn assets_of(items: &[Item]) -> String {
    items
        .iter()
        .filter(|it| matches!(it.shape, Shape::Sprite | Shape::Tiles))
        .map(|it| format!("{}:{}", it.look.asset, it.look.anim))
        .collect::<Vec<_>>()
        .join(" ")
}

/// Zustand mit den Plätzen `priced` (alle bei x = 10) als Ziele mit Preis.
fn info_for(flags: Vec<SiteFlags>, priced: Vec<i64>) -> StageInfo {
    StageInfo {
        flags,
        cands: priced.into_iter().map(|id| Candidate { id, x: 10.0 }).collect(),
        stock: [50, 50, 50, 50, 50],
        hub: HubState::default(),
        ..Default::default()
    }
}

/// Welt mit dem Platz `s` und einem König davor.
fn world(s: Site) -> World {
    World {
        players: vec![Player {
            x: 10.0,
            ..Default::default()
        }],
        sites: vec![s],
        ..Default::default()
    }
}

/// Plan der Bauplätze samt aufgehängten Schildern für den König von [`world`].
fn planned(w: &World, info: Option<&StageInfo>) -> Planner {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.viewer = Some(0);
    p.clear_boards(w, info);
    p.sites(w, info, &camera(10.0));
    p.hang_boards();
    p
}

fn open_site(state: &str, kind: &str) -> Site {
    Site {
        id: 7,
        kind: kind.to_string(),
        x: 10.0,
        state: state.to_string(),
        ..Default::default()
    }
}

#[test]
fn baustelle_mit_preis_und_geruest() {
    let flags = SiteFlags {
        visible: true,
        payable: true,
        gold_left: 4,
        ..Default::default()
    };
    let mut w = world(open_site("unpaid", "tower"));
    let info = info_for(vec![flags], vec![7]);
    let p = planned(&w, Some(&info));
    assert!(has_text(&p.top, site_name(Lang::De, "tower")), "Preis-Anzeige fehlt");
    assert_eq!(
        p.top.iter().filter(|it| it.look.asset == "icons/muenze-platz").count(),
        4,
        "4 Münz-Plätze"
    );
    assert!(!assets_of(&p.body).contains("geruest"), "vor dem Bezahlen kein Gerüst");
    w.sites[0].state = "waitingWorker".to_string();
    w.sites[0].build_progress = 0.5;
    let p = planned(&w, Some(&info));
    assert!(assets_of(&p.body).contains("geruest"), "Gerüst im Bau fehlt");
    let bars: Vec<f64> = gauges(&p);
    assert_eq!(bars, [0.5], "Fortschrittsbalken");
}

fn gauges(p: &Planner) -> Vec<f64> {
    let bars = p.top.iter().filter(|it| it.shape == Shape::Gauge);
    bars.map(|it| it.size).collect()
}

/// Fehlt Material, steht der Preis rot da; je Rohstoff ein Zeichen mit Zahl.
#[test]
fn preis_nennt_material_und_wird_rot() {
    let flags = SiteFlags {
        visible: true,
        payable: true,
        gold_left: 4,
        ..Default::default()
    };
    let w = world(open_site("unpaid", "tower"));
    let mut info = info_for(vec![flags], vec![7]);
    let name = |info: &StageInfo| {
        let p = planned(&w, Some(info));
        assert!(assets_of(&p.top).contains("icons/icon-"), "Zeichen des Rohstoffs");
        let label = p.top.iter().find(|it| it.text == site_name(Lang::De, "tower"));
        label.expect("Name").clr
    };
    assert_eq!(name(&info), super::plan::GOLD);
    info.stock = [0; 5];
    assert_eq!(name(&info), POOR_RED);
}

/// Stehen Bäume im Freiraum, steht statt des Preises, dass erst gerodet wird.
#[test]
fn erst_roden_statt_preis() {
    let flags = SiteFlags {
        visible: true,
        clearing: true,
        ..Default::default()
    };
    let p = planned(
        &world(open_site("unpaid", "tower")),
        Some(&info_for(vec![flags], vec![7])),
    );
    assert!(has_text(&p.top, "roden"));
    assert!(!assets_of(&p.top).contains("icons/muenze-platz"));
}

#[test]
fn baustelle_nennt_den_wartegrund() {
    let p = planned(&world(open_site("waitingMaterial", "tower")), None);
    assert!(assets_of(&p.body).contains("geruest"));
    assert!(has_text(&p.top, site_name(Lang::De, "tower")), "Wartegrund-Text fehlt");
    assert!(assets_of(&p.top).contains("icons/icon-"), "Zeichen des Materials fehlt");
}

#[test]
fn gebaute_stufe_schaden_und_ruine() {
    let mut wall = wall_at(1, 10.0, 3, "built");
    wall.hp = 100.0;
    wall.max_hp = 600.0;
    wall.ruin = true;
    let w = World {
        sites: vec![wall],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.sites(&w, None, &camera(10.0));
    let sprite = p
        .body
        .iter()
        .rfind(|it| it.shape == Shape::Sprite && it.look.asset == "gebaeude-paper/mauer")
        .expect("Mauer Stufe 3, schwer beschädigt");
    assert_eq!(sprite.look.anim, "stand.s3");
    assert_eq!(sprite.shade, DAMAGE_SHADE[3]);
    assert!(assets_of(&p.body).ends_with("objekte/riss-3:idle objekte/schutt:idle"));
    assert_eq!(gauges(&p), [100.0 / 600.0], "Lebensbalken");
}

/// B-1448: Ein Haus aus einer Ruine ist Kulisse: dunkles Bild und Trümmer, kein Balken, kein Name, kein Preis.
#[test]
fn ruinen_haus_ist_kulisse() {
    let mut w = world(open_site("unpaid", "barracks"));
    w.scenery = std::mem::take(&mut w.sites);
    let p = planned(&w, Some(&info_for(vec![], vec![7])));
    let sprites: Vec<_> = p.body.iter().filter(|it| it.shape == Shape::Sprite).collect();
    assert_eq!(
        (sprites[0].look.asset, sprites[0].shade),
        ("gebaeude-paper/kaserne", DAMAGE_SHADE[3])
    );
    assert!(assets_of(&p.body).ends_with("objekte/schutt:idle"));
    assert!(gauges(&p).is_empty() && !has_text(&p.top, site_name(Lang::De, "barracks")));
}

#[test]
fn nur_sichtbare_plaetze() {
    let w = World {
        sites: vec![wall_at(1, 10.0, 1, "built")],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.sites(&w, None, &camera(-10000.0));
    assert!(p.body.is_empty() && p.top.is_empty(), "weit außerhalb der Welt");
    let hidden = info_for(vec![SiteFlags::default()], vec![]);
    p.sites(&w, Some(&hidden), &camera(10.0));
    assert!(p.body.is_empty() && p.top.is_empty(), "Platz nicht sichtbar gemeldet");
}

#[test]
fn hintergrundmauer_zwischen_zwei_gebauten_mauern() {
    let w = World {
        hub_x: 0.0,
        sites: vec![wall_at(1, 10.0, 1, "built"), wall_at(2, 20.0, 2, "built")],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.back_walls(&w, &camera(15.0));
    let tiles: Vec<&Item> = p.body.iter().filter(|it| it.shape == Shape::Tiles).collect();
    assert_eq!(tiles.len(), 1);
    assert_eq!((tiles[0].x, tiles[0].x2), (10.0, 20.0));
}

#[test]
fn pickups_und_muenzen_an_den_positionen() {
    let w = World {
        pickups: vec![Pickup {
            id: 1,
            kind: "chest".to_string(),
            x: 5.0,
        }],
        coins: vec![Coin {
            x: 6.0,
            ..Default::default()
        }],
        ..Default::default()
    };
    let info = StageInfo {
        openings: vec![Opening { x: 7.0, start: 0.0 }],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.pickups(&w, Some(&info), &camera(5.0), 0.1);
    p.heaped_coins(&w, &camera(5.0));
    let xs: Vec<f64> = p.body.iter().map(|it| it.x).collect();
    assert_eq!(xs, vec![5.0, 7.0, 6.0], "Truhe, offene Truhe, Münze");
    assert_eq!(p.body[1].alpha, 1.0, "frisch geöffnet: voll sichtbar");
}

/// EQ1.2: Das Regal der vier Hersteller zeigt je Stück ein Icon des Gegenstands; ein leeres Regal zeigt keins.
#[test]
fn regal_zeigt_je_stueck_ein_icon() {
    let cases = [
        ("workshop", "icons/icon-guertel", 3),
        ("bowyer", "icons/icon-bogen", 2),
        ("smithy", "icons/icon-schwert", 1),
        ("armory", "icons/icon-ruestung", 3),
    ];
    for (kind, icon, n) in cases {
        let mut site = Site {
            id: 7,
            kind: kind.to_string(),
            x: 10.0,
            state: "built".to_string(),
            ..Default::default()
        };
        match kind {
            "workshop" => site.hammers = n,
            "bowyer" => site.bows = n,
            "smithy" => site.swords = n,
            _ => site.armors = n,
        }
        let w = World {
            sites: vec![site.clone()],
            ..Default::default()
        };
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.sites(&w, None, &camera(10.0));
        // B-1519: in der Ebene des Baus (hinter den Figuren), nach dem Gebäude, mit Abstand zum Zählen
        let house = p.body.iter().position(|it| it.look.asset != icon).expect("Gebäude");
        let ware: Vec<(usize, &Item)> = p.body.iter().enumerate().filter(|i| i.1.look.asset == icon).collect();
        assert_eq!(ware.len() as i64, n, "{kind}: Icons im Regal");
        assert!(ware.iter().all(|(at, _)| *at > house), "{kind}: vor dem Gebäude");
        assert!(
            ware.windows(2).all(|w| w[1].1.x - w[0].1.x >= w[0].1.w),
            "{kind}: zählbar"
        );
        assert!(
            !p.top.iter().any(|it| it.look.asset == icon),
            "{kind}: nicht über den Figuren"
        );
        site.hammers = 0;
        site.bows = 0;
        site.swords = 0;
        site.armors = 0;
        let w = World {
            sites: vec![site],
            ..Default::default()
        };
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.sites(&w, None, &camera(10.0));
        assert!(
            !p.body.iter().any(|it| it.look.asset == icon),
            "{kind}: leeres Regal ohne Icon"
        );
    }
}

/// WL1.4 (B-1213) AC-03: Die gebaute Mauer wird je Stufe in der Höhe des Stufen-Faktors gezeichnet (Zaun halb, Kristall voll).
#[test]
fn mauer_zeigt_die_hoehe_der_stufe() {
    for (level, sy) in [(1, 0.5), (3, 0.75), (5, 1.0)] {
        let w = World {
            sites: vec![wall_at(1, 10.0, level, "built")],
            hub_level: 5,
            ..Default::default()
        };
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.sites(&w, None, &camera(10.0));
        let it = p.body.iter().find(|it| it.shape == Shape::Sprite).expect("Mauer-Bild");
        assert!((it.sy - sy).abs() < 1e-9, "Stufe {level}: sy {}", it.sy);
    }
}

/// B-1411/AC-04: Jede Ebene fragt je Richtung ihr eigenes Treppentor an; fehlt es, steht das gemeinsame da.
#[test]
fn treppentor_je_ebene_und_richtung() {
    use crate::art::{Clip, Painted};
    let clip = Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 100.0,
        h: 150.0,
        columns: 1,
        foot: (50.0, 150.0),
        density: 45.3,
        stride: 0.0,
    };
    let gates = [
        ("forest", "stairsDown", "treppe-runter"),
        ("cave", "stairsDown", "treppe-runter-cave"),
        ("mine", "stairsDown", "treppe-runter-mine"),
        ("ironhold", "stairsDown", "treppe-runter-ironhold"),
        ("cave", "stairsUp", "treppe-hoch"),
        ("mine", "stairsUp", "treppe-hoch-mine"),
        ("ironhold", "stairsUp", "treppe-hoch-ironhold"),
        ("crystal", "stairsUp", "treppe-hoch-crystal"),
    ];
    let id = |name: &str| format!("gebaeude-paper/{name}");
    let ids = gates.map(|g| id(g.2));
    let all = std::rc::Rc::new(Painted::of(ids.each_ref().map(|i| (i.as_str(), "stand", clip))));
    let drawn = |biome: &str, kind: &str, art: &std::rc::Rc<Painted>| {
        let mut w = World {
            sites: vec![open_site("built", kind)],
            ..Default::default()
        };
        w.biome.id = biome.to_string();
        let mut p = Planner::new(Some(art.clone()));
        let flags = SiteFlags {
            visible: true,
            ..Default::default()
        };
        p.sites(&w, Some(&info_for(vec![flags], vec![7])), &camera(10.0));
        assets_of(&p.body)
    };
    for (biome, kind, name) in gates {
        assert_eq!(
            drawn(biome, kind, &all),
            format!("{}:stand", id(name)),
            "{biome} {kind}"
        );
    }
    let base = std::rc::Rc::new(Painted::of([(ids[0].as_str(), "stand", clip)]));
    let fallback = format!("{}:stand", id("treppe-runter"));
    assert_eq!(drawn("mine", "stairsDown", &base), fallback, "ohne eigenes Tor");
}
