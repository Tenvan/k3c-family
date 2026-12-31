//! B-1577: Am Schild liest der König, vor dem Gebäude zahlt er; nie beides zugleich, geprüft in den echten Welten.

use std::collections::BTreeSet;

use k3c_sim::building::special::is_special;
use k3c_sim::dev::dev_build_all;
use k3c_sim::economy::{PayTarget, find_pay_target};
use k3c_sim::state::{Player, Site, World};

use super::boards_tests::{WORLDS, island};
use crate::props::board::SiteBoards;
use crate::props::signs::{castle_sign_of, has_sign, sign_of};
use crate::view::board::{Boards, Sign};
use crate::view::simview::{LiveSimView, SimView};

/// So viel Platz (Units) bleibt mindestens zum Anhalten am Schild; ein Pferd ist rund drei lang.
const ROOM: f64 = 0.8;
const STEP: f64 = 0.1;
/// Abstand zweier Plätze, zwischen denen kein Schritt zum Lesen bleibt: zweimal die Reichweite der Münze und ein Unit.
const TOUCHING: f64 = 5.0;

fn reads(w: &World, x: f64) -> Option<i64> {
    let p = Player {
        x,
        ..w.players[0].clone()
    };
    let s = SiteBoards::default().read(w, &p, (x - 30.0, x + 30.0), &LiveSimView);
    s.map(|s| s.id)
}

/// Alle Welten und Tiefen am hellen Tag ohne Gegner: neu und wie mit „alles ausbauen“ bis Burg 1, 3 und 5, samt aller Häuser
/// und besonderen Bauten; dazu dieselben Orte mit noch leeren Mauer- und Turmplätzen.
fn towns() -> Vec<World> {
    let mut all = Vec::new();
    for id in WORLDS {
        let isl = island(id);
        all.extend(isl.stages.clone());
        for level in [1, 3, 5] {
            let mut isl = isl.clone();
            assert!(dev_build_all(&mut isl, level), "{id} {level}");
            all.extend(isl.stages.clone());
            for w in &mut isl.stages {
                let plots = w
                    .sites
                    .iter_mut()
                    .filter(|s| matches!(s.kind.as_str(), "wall" | "tower"));
                plots.for_each(|s| (s.state, s.level) = ("unpaid".into(), 0));
            }
            all.extend(isl.stages);
        }
    }
    for w in &mut all {
        w.cycle.phase = "day".into();
        w.enemies.clear();
        w.nodes.clear();
        w.troops.clear();
    }
    all
}

fn target(w: &World, x: f64) -> Option<PayTarget> {
    let p = Player {
        x,
        ..w.players[0].clone()
    };
    find_pay_target(w, w.vals.as_ref().expect("Werte"), None, &p)
}

fn signs(w: &World) -> Vec<Sign> {
    let shown = |s: &&Site| has_sign(w, s) && LiveSimView.site_visible(w, s);
    let sites = w.sites.iter().filter(shown).map(|s| sign_of(w, s));
    sites.chain(castle_sign_of(w)).collect()
}

/// AC-01: Vor einem Gebäude und überall, wo eine Münze etwas bezahlt, bleibt die Tafel zu.
#[test]
fn wo_eine_muenze_zahlt_ist_keine_tafel() {
    let (mut paid, mut kinds) = (0, BTreeSet::new());
    for w in towns() {
        for s in signs(&w) {
            let site = w.sites.iter().find(|t| t.id == s.id);
            kinds.extend(site.map(|t| t.kind.clone()));
            let special = site.is_some_and(|t| t.state == "built" && is_special(&t.kind));
            for i in -60..=60 {
                let x = s.at + f64::from(i) * STEP;
                let pays = target(&w, x).is_some();
                paid += usize::from(pays);
                let front = !special && (x - s.at).abs() < 2.0;
                let at = format!("{} {} Schild {} bei {x:.1}", w.world_id, w.biome.id, s.id);
                assert!(!pays || reads(&w, x).is_none(), "{at}: zahlt und liest zugleich");
                assert!(!front || reads(&w, x) != Some(s.id), "{at}: Tafel vor dem Gebäude");
            }
        }
    }
    for want in ["workshop", "armory", "sunTemple", "roundTable", "ninjaDojo"] {
        assert!(kinds.contains(want), "{want} nicht geprüft: {kinds:?}");
    }
    assert!(paid > 1000, "zu wenig Zahlstellen geprüft: {paid}");
}

/// AC-01: Steht der König irgendwo vor einem Haus, liest er nie das Schild eines Nachbarn (Werkstatt neben dem Bogner).
#[test]
fn vor_einem_haus_schweigen_die_nachbarn() {
    let mut seen = 0;
    for w in towns() {
        let house = |s: &Sign| {
            w.sites
                .iter()
                .any(|t| t.id == s.id && !matches!(t.kind.as_str(), "wall" | "tower"))
        };
        let houses: Vec<Sign> = signs(&w).into_iter().filter(house).collect();
        for h in &houses {
            let half = (h.x - h.at).abs() - 0.35 - 0.5;
            for x in [
                h.at - half + 0.01,
                h.at - half / 2.0,
                h.at,
                h.at + half / 2.0,
                h.at + half - 0.01,
            ] {
                let read = reads(&w, x);
                let overlap = |o: &&Sign| o.id != h.id && (x - o.at).abs() <= (o.x - o.at).abs() - 0.35;
                let alone = !houses.iter().any(|o| overlap(&o));
                let at = format!("{} {} vor {} bei {x:.1}", w.world_id, w.biome.id, h.id);
                assert!(!alone || read.is_none_or(|id| id == h.id), "{at}: liest {read:?}");
                seen += 1;
            }
        }
    }
    assert!(seen > 1000, "{seen}");
}

/// AC-02: Fertige besondere Bauten ohne Preis liest der König auch von vorn; ein offener Turmplatz daneben geht vor.
#[test]
fn besondere_bauten_ohne_preis_liest_man_von_vorn() {
    let mut w = towns()
        .into_iter()
        .find(|w| w.world_id == "nil" && w.hub_level == 5 && w.biome.depth == 0)
        .expect("Nil");
    let mut temple = w.sites[0].clone();
    (temple.id, temple.kind, temple.state) = (900_001, "sunTemple".into(), "built".into());
    let mut tower = w.sites[0].clone();
    (tower.id, tower.kind, tower.state) = (900_002, "tower".into(), "unpaid".into());
    let at = w.hub_x - 50.0;
    (temple.x, tower.x, tower.level) = (at, at + 3.0, 0);
    w.sites = vec![temple, tower];
    assert_eq!(reads(&w, at), Some(900_001), "vor dem Tempel");
    assert_eq!(reads(&w, at + 1.5), None, "am Turmplatz zählt die Münze");
    w.sites[0].state = "unpaid".into();
    assert_ne!(reads(&w, at), Some(900_001), "als Bauplatz nicht von vorn");
}

/// AC-02: Jedes Schild lässt sich lesen, auch zwischen eng stehenden Häusern. Ausnahme: Stoßen zwei Zahlplätze fast
/// lückenlos aneinander (Mauern und Türme im Wald), gehen dort die Münzen vor.
#[test]
fn jedes_schild_laesst_sich_lesen() {
    let mut tight = Vec::new();
    for w in towns() {
        for s in signs(&w) {
            let hits = (-40..=40).filter(|i| reads(&w, s.x + f64::from(*i) * STEP) == Some(s.id));
            let room = hits.count() as f64 * STEP;
            // Nur ein Zahlplatz direkt nebenan, der hier wirklich Münzen nimmt, darf den Platz kosten
            let near = |id: i64| w.sites.iter().any(|t| t.id == id && (t.x - s.at).abs() <= TOUCHING);
            let taken = |i: i32| matches!(target(&w, s.x + f64::from(i) * STEP), Some(PayTarget::Site(id)) if id != s.id && near(id));
            // Mauer und Turm zwischen zwei Häusern: Ihren Preis nennen die Münzplätze, dem Schild genügt ein schmaler Streifen
            let plot = |t: &Site| t.id == s.id && matches!(t.kind.as_str(), "wall" | "tower");
            let least = if w.sites.iter().any(plot) { STEP } else { ROOM };
            if room < least && !(-20..=20).any(taken) {
                let kind = w.sites.iter().find(|t| t.id == s.id).map_or("burg", |t| &t.kind);
                let state = w.sites.first().map_or("", |t| &t.state);
                tight.push(format!(
                    "{} {} {kind} {state} {}: {room:.1}",
                    w.world_id, w.biome.id, w.hub_level
                ));
            }
        }
    }
    assert!(tight.is_empty(), "{} zu eng: {tight:#?}", tight.len());
}

/// B-1578: Im Wald steht kein Schild für Mauer oder Turm, bis um den Platz gerodet ist; eine Ruine sieht man immer.
#[test]
fn mauer_und_turm_erst_nach_dem_roden() {
    let mut hidden = 0;
    for mut w in WORLDS.into_iter().flat_map(|id| island(id).stages) {
        w.hub_level = 5;
        let plots: Vec<usize> = (0..w.sites.len())
            .filter(|i| w.sites[*i].state == "unpaid" && matches!(w.sites[*i].kind.as_str(), "wall" | "tower"))
            .collect();
        let near = |w: &World, x: f64| {
            w.nodes
                .iter()
                .any(|n| matches!(n.kind.as_str(), "tree" | "rock") && (n.x - x).abs() < 6.0)
        };
        for i in &plots {
            let s = w.sites[*i].clone();
            let wood = near(&w, s.x);
            assert_eq!(
                LiveSimView.site_visible(&w, &s),
                !wood,
                "{} {} bei {}",
                w.world_id,
                s.kind,
                s.x
            );
            let ruin = Site { fallen: 2, ..s };
            assert!(LiveSimView.site_visible(&w, &ruin), "Ruine");
            hidden += usize::from(wood);
        }
        w.nodes.clear();
        assert!(
            plots.iter().all(|i| LiveSimView.site_visible(&w, &w.sites[*i])),
            "nach dem Roden"
        );
    }
    assert!(hidden > 20, "{hidden}");
}
