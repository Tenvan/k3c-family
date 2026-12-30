//! Zeichenliste einer Zelle, auf der ersten Insel der Standard-Welt und auf Literal-Welten über `castle`, `entities` und `nodes`.

use k3c_level::types::Entity;
use k3c_sim::state::{Player, ResourceNode, Site, World};

use super::building_texts::site_name;
use super::buildings::{DAMAGE_SHADE, site_look};
use super::listen::{HubState, StageInfo};
use super::listen_tests::island;
use super::nature::{entity_look, object};
use super::plan::{Item, Planner, Shape, px};
use super::plan_castle::bits_arr;
use super::sites::Candidate;
use super::testutil::{FixedSimView, StubSheets, camera};
use super::words::Lang;

fn assets_of(items: &[Item]) -> Vec<String> {
    items
        .iter()
        .filter(|it| matches!(it.shape, Shape::Sprite | Shape::Tiles))
        .map(|it| format!("{}:{}", it.look.asset, it.look.anim))
        .collect()
}

/// Planer mit allen Blättern für den ersten König.
fn planner() -> Planner {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.viewer = Some(0);
    p
}

/// Ein König bei `x`.
fn king(x: f64) -> Vec<Player> {
    vec![Player {
        x,
        ..Default::default()
    }]
}

fn has_text(items: &[Item], part: &str) -> bool {
    items.iter().any(|it| it.shape == Shape::Text && it.text.contains(part))
}

fn labels_of(items: &[Item]) -> Vec<String> {
    items
        .iter()
        .filter(|it| it.shape == Shape::Text)
        .map(|it| it.text.clone())
        .collect()
}

#[test]
fn plan_burg_und_plaetze_aus_der_simulation() {
    let w = island();
    let v = FixedSimView::default();
    let mut p = planner();
    let mut info = StageInfo::default();
    info.update(&w, 0.0, &v);
    p.plan(Some(&w), Some(&info), &camera(w.castle.x), 0.0, &v);
    let got = assets_of(&p.body).join(" ");
    assert!(
        got.contains("gebaeude-paper/lagerfeuer:stand"),
        "Burg der Hub-Stufe 1 fehlt: {got}"
    );
}

#[test]
fn plan_gebaute_stufen_schaden_und_ruine() {
    let mut w = island();
    let v = FixedSimView::default();
    let mut p = planner();
    let wall = w
        .sites
        .iter_mut()
        .find(|s| s.kind == "wall")
        .expect("keine Mauer im Hub");
    *wall = Site {
        id: wall.id,
        kind: "wall".to_string(),
        x: wall.x,
        state: "built".to_string(),
        level: 3,
        hp: 100.0,
        max_hp: 600.0,
        ruin: true,
        ..Default::default()
    };
    let wx = wall.x;
    p.plan(Some(&w), None, &camera(wx), 0.0, &v);
    let sprite = p
        .body
        .iter()
        .rfind(|it| it.shape == Shape::Sprite && it.look.asset == "gebaeude-paper/mauer")
        .expect("Mauer Stufe 3, schwer beschädigt");
    assert_eq!(sprite.look.anim, "stand.s3");
    assert_eq!(sprite.shade, DAMAGE_SHADE[3]);
    let body = assets_of(&p.body);
    for part in ["objekte/riss-3:idle", "objekte/schutt:idle"] {
        assert!(body.iter().any(|a| a == part), "{part} fehlt: {body:?}");
    }
    assert_eq!(p.top.iter().filter(|it| it.shape == Shape::Gauge).count(), 1, "Balken");
}

#[test]
fn plan_nur_sichtbares() {
    let w = island();
    let v = FixedSimView::default();
    let mut p = planner();
    p.plan(Some(&w), None, &camera(-10000.0), 0.0, &v);
    assert_eq!(p.body.len() + p.top.len(), 0, "weit außerhalb der Welt");
    p.plan(Some(&w), None, &camera(w.castle.x), 0.0, &v);
    assert!(!p.body.is_empty());
    p.plan(None, None, &camera(0.0), 0.0, &v);
    assert_eq!(p.body.len() + p.top.len(), 0, "ohne Welt nichts");
}

#[test]
fn plan_baustelle_mit_preis_und_geruest() {
    let mut w = island();
    let v = FixedSimView {
        payable: true,
        gold_left: (10, true),
        ..Default::default()
    };
    let mut p = planner();
    let mut info = StageInfo::default();
    info.update(&w, 0.0, &v);
    let i = info
        .flags
        .iter()
        .position(|f| f.payable)
        .expect("kein bezahlbarer Platz");
    let (x, kind) = (w.sites[i].x, w.sites[i].kind.clone());
    w.players = king(x);
    p.plan(Some(&w), Some(&info), &camera(x), 0.0, &v);
    assert!(
        has_text(&p.top, site_name(Lang::De, &kind)),
        "Preis-Anzeige von {kind} fehlt"
    );
    w.sites[i].state = "waitingWorker".to_string();
    w.sites[i].build_progress = 0.5;
    info.update(&w, 0.0, &v);
    p.plan(Some(&w), Some(&info), &camera(x), 0.0, &v);
    assert!(assets_of(&p.body).join(" ").contains("geruest"), "Gerüst im Bau fehlt");
}

/// Nach dem zweiten Planen bleibt die Kapazität der Puffer unverändert.
#[test]
fn plan_ohne_allokation_nach_dem_ersten_bild() {
    let w = island();
    let v = FixedSimView::default();
    let mut p = planner();
    let mut info = StageInfo::default();
    info.update(&w, 0.0, &v);
    let k = camera(w.castle.x);
    p.plan(Some(&w), Some(&info), &k, 0.0, &v);
    p.plan(Some(&w), Some(&info), &k, 1.0, &v);
    let caps = (
        p.body.capacity(),
        p.top.capacity(),
        p.walls.capacity(),
        p.backs.capacity(),
        p.roots.capacity(),
    );
    p.plan(Some(&w), Some(&info), &k, 1.0, &v);
    let after = (
        p.body.capacity(),
        p.top.capacity(),
        p.walls.capacity(),
        p.backs.capacity(),
        p.roots.capacity(),
    );
    assert_eq!(caps, after, "Puffer wachsen je Bild");
}

#[test]
fn plan_ausbau_schild_der_burg() {
    let mut w = island();
    w.players = king(w.castle.x);
    let v = FixedSimView::default();
    let mut p = planner();
    let mut info = StageInfo {
        hub_level: 2,
        hub_step: 2,
        stock: [0, 10, 0, 0, 0],
        hub: HubState {
            has: true,
            gold: 50,
            paid: 10,
            steps: 3,
            material: [0, 100, 0, 0, 0],
            ..Default::default()
        },
        ..Default::default()
    };
    info.cands = vec![Candidate {
        id: w.castle.id,
        x: w.castle.x,
    }];
    p.plan(Some(&w), Some(&info), &camera(w.castle.x), 0.0, &v);
    let coins = assets_of(&p.top);
    assert_eq!(coins.iter().filter(|a| *a == "icons/muenze-platz:voll").count(), 10);
    assert_eq!(coins.iter().filter(|a| *a == "icons/muenze-platz:idle").count(), 40);
    for part in ["Steinburg 2/3", "100"] {
        assert!(has_text(&p.top, part), "{part} fehlt: {:?}", labels_of(&p.top));
    }
    assert!(assets_of(&p.top).iter().any(|a| a == "icons/icon-stein:idle"), "Stein");
    info.hub.state = "waitingNextIsland".to_string();
    info.hub.paid = 50;
    p.plan(Some(&w), Some(&info), &camera(w.castle.x), 0.0, &v);
    assert!(
        has_text(&p.top, "Steinburg 2/3: Tor-Material fehlt (Stein)"),
        "Wartegrund fehlt: {:?}",
        labels_of(&p.top)
    );
}

// ---- Literal-Welten: Burg, Objekte und Natur ohne Insel ----

fn node(kind: &str, x: f64) -> ResourceNode {
    ResourceNode {
        kind: kind.to_string(),
        x,
        ..Default::default()
    }
}

fn entity(kind: &str, x: f64) -> Entity {
    Entity {
        kind: kind.to_string(),
        x,
        ..Default::default()
    }
}

#[test]
fn castle_entities_nodes_nur_sichtbares() {
    let mut w = World::default();
    w.level.entities = vec![entity("exit", 10.0), entity("portal", 14.0)];
    w.nodes = vec![node("tree", 5.0), node("rock", 8.0)];
    let mut p = planner();
    let far = camera(-10000.0);
    p.castle(&w, None, &far);
    p.entities(&w, &far, "forest");
    p.nodes(&w, &far, "forest");
    assert_eq!(p.body.len() + p.top.len(), 0, "weit außerhalb der Welt");
    let near = camera(8.0);
    p.castle(&w, None, &near);
    p.entities(&w, &near, "forest");
    p.nodes(&w, &near, "forest");
    assert!(!p.body.is_empty(), "in der Kamera stehen sie");
}

/// Bäume malt die gemalte Welt nur, wo ihre Datei es sagt: In der Höhle bleibt der Knoten `tree` eine Wurzel als Objekt.
#[test]
fn baum_bleibt_objekt_wo_die_ebene_keine_baeume_malt() {
    let w = World {
        nodes: vec![node("tree", 5.0)],
        ..World::default()
    };
    let drawn = |biome: &str| {
        let mut p = planner();
        p.nodes(&w, &camera(6.0), biome);
        assets_of(&p.body)
    };
    assert_eq!(drawn("cave")[0], "objekte/wurzel:idle");
    assert!(drawn("forest").is_empty(), "den Baum im Wald zeichnet die Welt");
}

#[test]
fn entities_und_nodes_stehen_an_den_positionen() {
    let mut w = World::default();
    w.level.entities = vec![entity("exit", 20.0), entity("portal", 30.0), entity("unbekannt", 40.0)];
    w.portals_down = vec![30.0];
    w.vals = Some(Default::default()); // Go-Werte: mit Tiefen-Eingang
    w.nodes = vec![node("tree", 5.0), node("rock", 8.0)];
    w.nodes[0].marked = true;
    w.nodes[0].progress = 0.5;
    let mut p = planner();
    let at = |p: &Planner, x: f64, id: &str| p.body.iter().any(|it| it.look == object(id) && (it.x - x).abs() < 1e-9);
    p.entities(&w, &camera(20.0), "forest");
    assert_eq!(p.body.len(), 1, "Portal ist zerstört, unbekannte Art fehlt");
    assert!(at(&p, 20.0, "ausgang"));
    p.hang_boards();
    assert!(has_text(&p.top, "alle hierher") && has_text(&p.top, "Tiefe 1"));
    p = planner();
    p.nodes(&w, &camera(6.0), "cave");
    assert!(at(&p, 5.0, "wurzel"));
    assert!(at(&p, 5.0 - px(24.0), "schild-axt"), "Abbau-Schild am markierten Baum");
    let rock = super::nature::painted_rock_look(8.0);
    assert!(p.body.iter().any(|it| it.look == rock && it.x == 8.0));
    let bars: Vec<f64> = p.top.iter().map(|it| it.size).collect();
    assert_eq!(bars, [0.5], "Fortschrittsbalken");
}

/// Ohne tiefere Stufe ist der Ausgang verschüttet.
#[test]
fn ausgang_der_tiefsten_ebene_ist_verschuettet() {
    let mut w = World::default();
    w.biome.depth = 4;
    let mut p = planner();
    p.exit_sign(&w, 20.0);
    p.hang_boards();
    assert_eq!(labels_of(&p.top), ["verschüttet"]);
}

#[test]
fn verletzte_burg_mit_balken() {
    let mut w = World::default();
    w.castle.x = 3.0;
    w.castle.hp = 50.0;
    w.castle.max_hp = 100.0;
    let mut p = planner();
    p.castle(&w, None, &camera(3.0));
    assert_eq!(assets_of(&p.body), ["gebaeude-paper/lagerfeuer:stand"]);
    let bars: Vec<_> = p.top.iter().map(|it| (it.shape, it.size)).collect();
    assert_eq!(bars, [(Shape::Gauge, 0.5)]);
    assert_eq!(bits_arr([0, 100, 0, 0, 1]), 0b10010);
}

/// Bild der Burg je Hub-Stufe und Ausbauschritt; im Ausbau steht das Gerüst davor statt des Schmucks.
#[test]
fn burg_je_hub_stufe_und_ausbauschritt() {
    let burg = |level: i64, step: i64, state: &str| {
        let mut w = World::default();
        (w.hub_level, w.hub_step) = (level, step);
        let mut info = StageInfo::default();
        info.hub.state = state.to_string();
        let mut p = planner();
        p.castle(&w, Some(&info), &camera(0.0));
        assets_of(&p.body)
    };
    let of = |id: &str| format!("gebaeude-paper/{id}");
    assert_eq!(burg(1, 2, ""), [of("lagerfeuer:stand.s2")]);
    assert_eq!(burg(2, 1, ""), [of("burg:stand.s2")]);
    assert_eq!(burg(4, 3, ""), [of("burg:stand.s4"), of("burg-ausbau:stand.s3")]);
    assert_eq!(
        burg(4, 3, "waitingWorker"),
        [of("burg:stand.s4"), of("hub-geruest:stand")]
    );
}

/// B-1385 AC-04: Mit den nativen Regeln zeichnet der Tiefen-Eingang weder Bild noch Schild.
#[test]
fn tiefen_eingang_wird_nicht_gezeichnet() {
    let mut w = World::default();
    w.level.entities = vec![entity("exit", 20.0)];
    let mut p = planner();
    p.entities(&w, &camera(20.0), "forest");
    assert!(p.body.is_empty() && p.top.is_empty(), "{:?}", p.body);
}

/// B-1392, B-1391: Ein gefallenes Landstreicher-Lager verschwindet, ein stehendes bleibt; die Lager beider Seiten
/// erscheinen dort, wo die Simulation sie hinstellt, auch nach einem Umzug.
#[test]
fn plan_zeigt_lager_nur_wo_die_simulation_sie_hat() {
    let mut w = island();
    let v = FixedSimView::default();
    let (tent, _) = entity_look("recruitCamp", "forest").expect("Lager");
    let tents = |w: &World, x: f64| {
        let mut p = planner();
        p.entities(w, &camera(x), "forest");
        p.body.iter().filter(|it| it.look == tent && it.x == x).count()
    };
    let x = w.camps.first().expect("Landstreicher-Lager").x;
    assert_eq!(tents(&w, x), 1, "es steht");
    w.camps.retain(|c| c.x != x);
    assert_eq!(tents(&w, x), 0, "gefallen");
    let mut isl = k3c_sim::island::Island {
        stages: vec![w],
        ..Default::default()
    };
    assert!(
        k3c_sim::dev::dev_build_all(&mut isl, 3),
        "erst eine ausgebaute Stufe hat Lager (B-1448)"
    );
    let mut w = isl.stages.remove(0);
    let mut storages: Vec<usize> = (0..w.sites.len()).filter(|&i| w.sites[i].kind == "storage").collect();
    storages.retain(|&i| !w.sites[i].ruin);
    assert_eq!(storages.len(), 2, "eins je Seite");
    for (i, to) in storages.into_iter().zip([-3.0, 3.0]) {
        w.sites[i].x += to;
        let x = w.sites[i].x;
        let mut p = planner();
        p.plan(Some(&w), None, &camera(x), 0.0, &v);
        let look = site_look("storage", "built", 3);
        assert!(p.body.iter().any(|it| it.x == x && it.look == look), "Lager bei {x}");
    }
}
