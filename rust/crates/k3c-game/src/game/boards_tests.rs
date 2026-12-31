//! Tafeln am Schild (B-1432) mit den echten Welten: `props` füllt sie, `hud` zeichnet sie; der Test kennt beide.

use std::collections::BTreeSet;

use k3c_data::buildings::Cost;
use k3c_sim::building::barracks::island_limit;
use k3c_sim::hub::{locked_by_hub, next_level};
use k3c_sim::island::founding::FOUNDATION;
use k3c_sim::island::{CreateOptions, Island, add_island_player, create_island_in};
use k3c_sim::state::{Player, Site, World};
use k3c_sim::world::ship::ship_base_stages;

use crate::hud::boardsheet::boardsheet_tests::faults;
use crate::local::route::load_world_def;
use crate::props::board::SiteBoards;
use crate::props::signs::{castle_sign_of, has_sign, sign_asset, sign_of};
use crate::view::board::{Board, Boards};
use crate::view::simview::{LiveSimView, SimView};

pub(super) const WORLDS: [&str; 4] = ["standard", "nil", "sengoku", "britannien"];
pub(super) const LANGS: [&str; 2] = ["de", "en"];

/// Alle Ebenen der ersten Insel der Welt `id`, in jeder ein König.
pub(super) fn stages(id: &str) -> Vec<World> {
    island(id).stages
}

/// Die erste Insel der Welt `id`, in jeder Ebene ein König.
pub(super) fn island(id: &str) -> Island {
    let data = k3c_data::load_all(&k3c_data::Source::Embedded).expect("Daten");
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    let def = load_world_def(Some(&dir), id).expect("Welt");
    let depths: Vec<i64> = data.biomes.iter().map(|b| b.depth).collect();
    let mut isl = create_island_in(&data, &def, "tafel", &depths, 1.0, CreateOptions::default()).expect("Insel");
    for at in 0..isl.stages.len() {
        add_island_player(&mut isl, at);
    }
    isl
}

pub(super) fn board(lang: &str, w: &World, id: i64) -> Board {
    let b = SiteBoards::default().board(lang, w, id, &w.players[0], &LiveSimView);
    b.unwrap_or_else(|| panic!("{} {}: keine Tafel für {id}", w.world_id, w.biome.id))
}

pub(super) fn check(b: &Board, at: &str) {
    for (what, s) in [
        ("Name", &b.title),
        ("Stufe", &b.level),
        ("Zweck", &b.purpose),
        ("rechts", &b.next.title),
    ] {
        assert!(!s.is_empty() && !s.contains('{'), "{at}: {what} „{s}“");
    }
    assert!(
        !b.next.effect.is_empty() && !b.next.effect.contains('{'),
        "{at}: Wirkung {:?}",
        b.next
    );
    assert_eq!(faults(b), Vec::<String>::new(), "{at}");
}

/// Jeden Platz unbezahlt, gebaut in jeder Stufe, als Ruine und im Warten.
fn states(s: &Site, levels: i64) -> Vec<Site> {
    let mut all = Vec::new();
    for state in ["unpaid", "waitingWorker", "waitingMaterial"] {
        all.push(Site {
            state: state.into(),
            level: 0,
            ..s.clone()
        });
    }
    all.push(Site {
        state: "unpaid".into(),
        fallen: 2,
        ..s.clone()
    });
    for level in 1..=levels.max(1) {
        for upgrade in ["", "waitingWorker", "waitingMaterial"] {
            all.push(Site {
                state: "built".into(),
                upgrade: upgrade.into(),
                level,
                hp: 300.0,
                max_hp: 300.0,
                ..s.clone()
            });
        }
    }
    all
}

/// Die Plätze der Ebene und je Bauart ohne Platz (spätere Burgstufe oder Insel) einen gedachten.
fn all_sites(w: &World) -> Vec<Site> {
    let mut all = w.sites.clone();
    let built: Vec<String> = w
        .vals
        .as_ref()
        .map(|v| v.buildings.keys().cloned().collect())
        .unwrap_or_default();
    let built = built.into_iter().chain([FOUNDATION.to_string()]);
    for (i, kind) in built.enumerate() {
        if kind != "castle" && !all.iter().any(|s| s.kind == kind) {
            all.push(Site {
                id: 900_000 + i as i64,
                kind,
                ..w.sites[0].clone()
            });
        }
    }
    all
}

/// Prüft die Tafeln eines Platzes in allen Zuständen und Sprachen; gleiche Tafeln (`seen`) nur einmal.
fn check_site(at: &mut World, s: &Site, seen: &mut BTreeSet<String>) {
    let kinds = at.vals.as_ref().map(|v| &v.buildings);
    let levels = kinds.and_then(|k| k.get(&s.kind)).map_or(1, |b| b.levels.len());
    for hub in [1, 5] {
        at.hub_level = hub;
        for state in states(s, levels as i64) {
            if !has_sign(at, &state) {
                let hall = at.hermit_cfg.is_some() && state.state != "built";
                assert!(hall, "{} ohne Schild", s.kind);
                continue; // Das Bauwerk des Einsiedlers bekommt seins, wenn es steht
            }
            let name = format!(
                "{} {} {} {} {}",
                at.world_id, at.biome.id, s.kind, state.state, state.level
            );
            at.sites = vec![state];
            check_once(at, s.id, &format!("{name} hub {hub}"), seen);
        }
    }
}

fn check_once(at: &World, id: i64, name: &str, seen: &mut BTreeSet<String>) {
    for lang in LANGS {
        let b = board(lang, at, id);
        if seen.insert(format!("{b:?}")) {
            check(&b, &format!("{name} {lang}"));
        }
    }
}

/// AC-01: Jeder Platz jeder Welt und Tiefe hat ein Schild und in beiden Sprachen einen Text, der auf die Tafel passt.
#[test]
fn jedes_gebaeude_jeder_welt_und_tiefe_hat_schild_und_text() {
    let (mut kinds, mut seen) = (BTreeSet::new(), BTreeSet::new());
    for mut w in WORLDS.into_iter().flat_map(stages) {
        assert!(sign_asset(&w.world_id, &w.biome.id).starts_with("objekte/infoschild-"));
        if let Some(c) = castle_sign_of(&w) {
            for hub in 1..=5 {
                w.hub_level = hub;
                check_once(&w, c.id, &format!("{} Burg {hub}", w.world_id), &mut seen);
            }
        }
        let mut done = BTreeSet::new();
        for s in all_sites(&w) {
            assert!((sign_of(&w, &s).x - s.x).abs() > 1.0, "Schild steht im Gebäude");
            if done.insert(s.kind.clone()) {
                check_site(&mut w, &s, &mut seen);
            }
        }
        kinds.append(&mut done);
    }
    let texts: serde_json::Value =
        serde_json::from_str(include_str!("../../../../../data/building-texts.json")).expect("Texte");
    for want in texts["buildings"].as_object().expect("Bauten").keys() {
        // Burg oben geprüft; Dojo und Schrein sind Namen für das Bauwerk des Einsiedlers
        if !["castle", "dojo", "shrine"].contains(&want.as_str()) {
            assert!(kinds.contains(want), "{want} nicht geprüft: {kinds:?}");
        }
    }
}

fn amount(b: &Board, res: &str) -> i64 {
    let p = b.next.price.iter().find(|p| p.res == res);
    p.map_or(0, |p| p.text.rsplit('/').next().unwrap_or("").parse().expect("Zahl"))
}

fn is_price(b: &Board, c: &Cost, at: &str) {
    let want = [c.wood, c.stone, c.copper, c.iron, c.crystal, c.gold];
    let have = ["wood", "stone", "copper", "iron", "crystal", "gold"].map(|r| amount(b, r));
    assert_eq!(have, want, "{at}");
}

/// Eine Insel mit gebautem Turm der Stufe `level`, Hub-Stufe `hub` und einem König mit `gold`.
fn tower(level: i64, hub: i64, gold: i64) -> (World, Site) {
    let mut w = stages("standard").swap_remove(0);
    let mut s = w.sites.iter().find(|s| s.kind == "tower").expect("Turm").clone();
    (s.state, s.level, s.max_hp, s.hp) = ("built".into(), level, 100.0, 100.0);
    w.hub_level = hub;
    w.sites = vec![s.clone()];
    (w.players[0].x, w.players[0].gold) = (s.x, gold);
    (w, s)
}

/// AC-03: Stufe, Preis und was fehlt sind die Zahlen der Simulation.
#[test]
fn preis_stufe_und_grund_wie_in_der_simulation() {
    let mut seen = [0; 2];
    for (level, hub) in (1..=5).flat_map(|l| (1..=5).map(move |h| (l, h))) {
        let (w, s) = tower(level, hub, 3);
        let (b, at) = (board("de", &w, s.id), format!("Turm {level}, Hub {hub}"));
        assert_eq!(b.level, format!("Stufe {level}"));
        assert_eq!(b.steps.0, level);
        if let Some(l) = next_level(&w, None, &s) {
            is_price(&b, &l.cost, &at);
            assert!(b.next.note.is_empty(), "{at}: {}", b.next.note);
            assert_eq!(LiveSimView.site_gold_left(&w, &s), (l.cost.gold, true), "{at}");
            seen[0] += 1;
        } else if let Some(n) = locked_by_hub(&w, &s) {
            assert_eq!(b.next.note, format!("Erst ab Burg Stufe {n}"), "{at}");
            assert!(amount(&b, "gold") > 0, "{at}: auch gesperrt mit Preis");
            seen[1] += 1;
        } else {
            assert_eq!((b.next.title.as_str(), b.next.price.len()), ("Fertig", 0), "{at}");
        }
    }
    assert!(seen[0] > 2 && seen[1] > 2, "{seen:?}");
}

#[test]
fn rot_ist_was_zahler_und_vorrat_nicht_haben() {
    let (mut w, s) = tower(1, 5, 0);
    w.stock = Default::default();
    let b = board("de", &w, s.id);
    assert!(
        !b.next.price.is_empty() && b.next.price.iter().all(|p| p.lacks),
        "{:?}",
        b.next.price
    );
    w.players[0].gold = 999;
    (
        w.stock.wood,
        w.stock.stone,
        w.stock.copper,
        w.stock.iron,
        w.stock.crystal,
    ) = (999, 999, 999, 999, 999);
    assert!(board("de", &w, s.id).next.price.iter().all(|p| !p.lacks));
    // Der andere König hat kein Gold: Seine Tafel zeigt es, meine nicht
    let poor = Player {
        x: s.x,
        ..Player::default()
    };
    let his = SiteBoards::default()
        .board("de", &w, s.id, &poor, &LiveSimView)
        .expect("Tafel");
    assert!(his.next.price.iter().any(|p| p.res == "gold" && p.lacks));
}

/// Bauer läuft hin oder hämmert schon: Es wird gebaut, auch beim Ausbau, der bis zum Ende auf `waitingWorker` steht.
#[test]
fn ein_laufender_ausbau_wartet_nicht_auf_bauer() {
    let mut w = stages("standard").swap_remove(0);
    let peasant = w.troops.first().expect("Volk").id;
    w.cycle.phase = "day".into();
    let all = std::mem::take(&mut w.sites);
    for kind in ["wall", "tower", "barracks"] {
        let mut s = Site {
            kind: kind.into(),
            state: "built".into(),
            upgrade: "waitingWorker".into(),
            level: 1,
            max_hp: 100.0,
            ..all[0].clone()
        };
        w.hub_level = 5;
        for (crew, progress, want) in [
            (None, 0.0, "Wartet auf Bauer"),
            (Some(peasant), 0.0, "Wird gerade gebaut"),
            (None, 0.4, "Wird gerade gebaut"),
        ] {
            (s.worker_id, s.build_progress) = (crew, progress);
            w.sites = vec![s.clone()];
            assert_eq!(board("de", &w, s.id).next.note, want, "{kind} {crew:?} {progress}");
        }
    }
    let castle = castle_sign_of(&w).expect("Burg").id;
    w.hub_level = 1;
    for (progress, want) in [(0.0, "Wartet auf Bauer"), (0.4, "Wird gerade gebaut")] {
        let h = w.hub_site.as_mut().expect("Platz der Burg");
        (h.upgrade, h.build_progress, h.worker_id) = ("waitingWorker".into(), progress, None);
        assert_eq!(board("de", &w, castle).next.note, want);
    }
}

/// Der Ausbau der Kaserne nennt das Limit vorher und nachher, wie es die Simulation rechnet.
#[test]
fn kaserne_nennt_das_neue_limit() {
    let mut w = tower(1, 5, 60).0;
    w.sites[0].kind = "barracks".into();
    for level in 1..5 {
        w.sites[0].level = level;
        let now = island_limit(&w);
        let b = board("de", &w, w.sites[0].id);
        check(&b, "Kaserne");
        check(&board("en", &w, w.sites[0].id), "barracks");
        w.sites[0].level = level + 1;
        let then = island_limit(&w);
        assert!(then > now);
        assert_eq!(b.next.effect, format!("{then} statt {now} Kämpfer"));
    }
}

/// Fahrbereit ist das Schiff erst mit dem letzten Bauabschnitt; der Laderaum danach nimmt Fracht mit.
#[test]
fn schiff_nennt_abschnitt_fahrt_und_laderaum() {
    let all = WORLDS.into_iter().flat_map(stages);
    let mut w = all.into_iter().find(|w| w.cargo_hold).expect("Welt mit Fracht");
    w.sites.truncate(1);
    (w.sites[0].kind, w.sites[0].fallen) = ("ship".into(), 0);
    let base = ship_base_stages(&w);
    assert_eq!(base, 3);
    for (level, want) in [
        (0, "Bauabschnitt 1 von 3"),
        (1, "Bauabschnitt 2 von 3"),
        (2, "bereit zur Fahrt"),
        (3, "lädt Truppen und Material"),
    ] {
        let state = if level == 0 { "unpaid" } else { "built" };
        (w.sites[0].level, w.sites[0].state) = (level, state.into());
        for lang in LANGS {
            let b = board(lang, &w, w.sites[0].id);
            check(&b, &format!("Schiff {level} {lang}"));
            assert!(lang == "en" || b.next.effect == want, "{level}: {}", b.next.effect);
        }
    }
}

/// Die langen Hinweise „Limit n/m“ und „Gebaut wird erst am Tag“ passen in beiden Sprachen auf beide Fassungen.
#[test]
fn limit_und_nacht_passen_auf_die_tafel() {
    let (mut w, s) = tower(1, 5, 3);
    w.cycle.phase = "night".into();
    w.sites[0].upgrade = "waitingWorker".into();
    for (lang, want) in [("de", "Gebaut wird erst am Tag"), ("en", "Work resumes by day")] {
        let b = board(lang, &w, s.id);
        assert_eq!(b.next.note, want);
        check(&b, lang);
    }
    let mut warriors = Vec::new();
    for i in 0..120 {
        let mut t = w.troops[0].clone();
        (t.id, t.kind) = (800_000 + i, "archer".into());
        warriors.push(t);
    }
    w.troops.append(&mut warriors);
    for (kind, goods) in [("bowyer", 1), ("smithy", 1)] {
        let mut shop = s.clone();
        (shop.kind, shop.bows, shop.swords) = (kind.into(), goods, goods);
        w.sites = vec![shop];
        for (lang, want) in [("de", "Limit "), ("en", "Limit ")] {
            let b = board(lang, &w, s.id);
            assert!(b.next.note.starts_with(want), "{kind} {lang}: {}", b.next.note);
            check(&b, &format!("{kind} {lang}"));
        }
    }
}
