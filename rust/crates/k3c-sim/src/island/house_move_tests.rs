//! B-1437 AC-02, AC-03 und B-1448 AC-01, AC-02, AC-06: Umzug, Entstehen und Stufen der Häuser, je zwei Könige auf zwei Ebenen.

use super::super::house_testutil::*;
use super::super::houses::missing_houses;
use super::*;
use crate::economy::{PayTarget, find_pay_target, site_payable};
use crate::enemies::traits::aoe_targets;
use crate::hub::level::{finish_upgrade, upgrade_payable};
use crate::island::step_island;
use crate::island::testutil::*;
use crate::island::victory::all_built;
use crate::state::Job;
use crate::state::common::{apply_damage, destroy_site};
use crate::world::castle_losses;
use crate::world::hub_of;

pub(super) fn steps(isl: &mut Island, seconds: f64) {
    let data = test_data();
    for _ in 0..(seconds / DT) as usize {
        step_island(isl, &[], &data.difficulty, DT);
    }
}

/// Hebt die Hub-Stufe wie ein fertiger Ausbau.
fn raise_hub(w: &mut World) {
    let level = w.hub_level;
    while w.hub_level == level {
        finish_upgrade(w, w.castle.id);
    }
}

pub(super) fn at(w: &World, kind: &str, side: f64) -> f64 {
    out(w, side, house(w, kind, side).expect(kind).x)
}

pub(super) fn load(amount: i64) -> Job {
    Job {
        r#type: "carry".into(),
        resource: "wood".into(),
        amount,
        ..Job::default()
    }
}

/// B-1448 AC-01, AC-02: Nach jedem Hub-Ausbau stehen genau die freigeschalteten Häuser mit Platz, fertig, kostenlos und auf
/// der Hub-Stufe, in jeder Welt; die andere Ebene merkt nichts. Kaufen und ausbauen kann man kein Haus.
#[test]
fn haeuser_entstehen_und_steigen_mit_der_hub_stufe() {
    for id in WORLDS {
        let (data, world) = game_world(id);
        let mut isl = game_island(&data, &world, "entstehen");
        for w in &mut isl.stages {
            build_walls(w);
            let v = vals(w);
            for level in 1..=5 {
                assert_eq!(w.hub_level, level);
                settle(w);
                let before = (w.stock.clone(), w.players.clone());
                let sites = hub_of(w).sites.clone();
                let all = sites
                    .iter()
                    .chain(&hub_of(w).island_sites)
                    .filter(|s| is_house(&s.kind));
                let all = all.filter(|s| w.biome.depth == 0 || !s.top_only);
                let mut want: Vec<&str> = all.filter(|s| s.hub_level <= level).map(|s| s.kind.as_str()).collect();
                let mut now: Vec<&str> = w
                    .sites
                    .iter()
                    .map(|s| s.kind.as_str())
                    .filter(|k| is_house(k))
                    .collect();
                let gone = missing_houses(w);
                now.extend(gone.iter().map(String::as_str));
                want.sort_unstable();
                now.sort_unstable();
                assert_eq!(now, want, "{id} Tiefe {} Stufe {level}", w.biome.depth);
                for s in w.sites.iter().filter(|s| is_house(&s.kind)) {
                    let levels = v.buildings[&s.kind].levels.len() as i64;
                    assert_eq!(s.state, "built");
                    let own = s.kind == "barracks"; // B-1557: baut man selbst aus
                    let want = if own { 1 } else { level.min(levels) };
                    assert!(levels == 0 || s.level == want, "{}: {}", s.kind, s.level);
                    assert!(s.hp > 0.0 && s.hp == s.max_hp);
                    assert!(own || !upgrade_payable(w, s), "{} lässt sich ausbauen", s.kind);
                }
                assert_eq!(before, (w.stock.clone(), w.players.clone()), "kostenlos");
                if level < 5 {
                    raise_hub(w);
                }
            }
        }
    }
}

fn build_walls(w: &mut World) {
    for ids in both_sides(w, "wall") {
        build(w, *ids.last().expect("Mauern"));
    }
}

/// B-1448 AC-02, B-1557: Ausbaubar sind nur Burg, Mauern, Türme und die Kaserne, die gekaufte Baumschule steigt mit dem Hub; ihr Bau und die
/// Treppen kosten weiter.
#[test]
fn nur_burg_mauern_und_tuerme_lassen_sich_ausbauen() {
    let mut isl = island();
    let v = vals(&isl.stages[0]);
    let w = &mut isl.stages[0];
    let nursery = w
        .sites
        .iter()
        .find(|s| s.kind == "nursery")
        .map(|s| s.id)
        .expect("Baumschule");
    let site = w.site(nursery).expect("Baumschule");
    assert!(site.state == "unpaid" && v.buildings["nursery"].cost.gold > 0);
    build(w, nursery);
    w.hub_level = 3;
    for kind in ["wall", "tower"] {
        for ids in both_sides(w, kind) {
            build(w, ids[0]);
        }
    }
    settle(w);
    assert_eq!(w.site(nursery).expect("Baumschule").level, 3);
    let mut open: Vec<&str> = w
        .sites
        .iter()
        .filter(|s| upgrade_payable(w, s))
        .map(|s| s.kind.as_str())
        .collect();
    open.sort_unstable();
    open.dedup();
    assert_eq!(open, ["barracks", "tower", "wall"]);
    assert!(upgrade_payable(w, w.hub_site.as_ref().expect("Burg")));
}

/// B-1448 AC-02: Zwei Könige zahlen gleichzeitig, einer an der Werkstatt, einer beim Bogner; der Umzug eines Hauses wartet,
/// bis seine Zahlung vorbei ist, das andere rückt schon.
#[test]
fn wer_zahlt_haelt_das_haus_fest_zwei_koenige() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    let v = vals(w);
    crate::world::add_player_at(w, 7);
    let shops = ["workshop", "bowyer"].map(|kind| {
        let s = house(w, kind, -1.0).expect(kind);
        assert!(site_payable(w, &v, None, s), "Waren kaufbar");
        (s.id, s.x)
    });
    for (pi, (id, x)) in shops.into_iter().enumerate() {
        w.players[pi].x = x;
        assert_eq!(find_pay_target(w, &v, None, &w.players[pi]), Some(PayTarget::Site(id)));
        crate::economy::pay_one_coin(w, &v, None, pi);
        assert_eq!(w.site(id).expect("Laden").bow_paid_gold, 1);
    }
    let xs = |w: &World| shops.map(|(id, _)| w.site(id).expect("Laden").x);
    w.hub_level = 2; // die breitere Burg schiebt die Häuser nach außen
    settle(w);
    assert_eq!(xs(w), shops.map(|s| s.1), "beide bleiben");
    for p in &mut w.players {
        crate::economy::clear_pending(p);
    }
    settle(w);
    assert!(xs(w)[0] < shops[0].1 && xs(w)[1] < shops[1].1, "beide ziehen um");
}

/// B-1437 AC-02: Mit dem Hub-Ausbau und einer neuen Mauer wandern die Häuser; Regale, Kennung und Vorrat bleiben.
#[test]
fn haeuser_wandern_mit_hub_und_mauer() {
    let mut isl = island();
    for si in [0, 1] {
        let w = &mut isl.stages[si];
        w.hub_level = 2;
        settle(w);
        for (i, s) in w.sites.iter_mut().filter(|s| is_house(&s.kind)).enumerate() {
            (s.hammers, s.bows) = (i as i64 % 3, 1 + i as i64 % 2);
        }
    }
    let shelf = |w: &World| -> Vec<(i64, i64, i64)> {
        let own = w.sites.iter().filter(|s| is_house(&s.kind));
        own.map(|s| (s.id, s.hammers, s.bows)).collect()
    };
    for si in [0, 1] {
        let before = shelf(&isl.stages[si]);
        let other = standing(&isl.stages[1 - si]);
        let stock = isl.stock.clone();
        for side in SIDES {
            let w = &mut isl.stages[si];
            let walls = plots(w, "wall", side);
            build(w, walls[0]);
            settle(w);
            let near = at(w, "storage", side);
            build(w, *walls.last().expect("Mauern"));
            steps(&mut isl, 1.1);
            let far = at(&isl.stages[si], "storage", side);
            assert!(far > near + 20.0, "Lager {near} → {far}");
        }
        assert_eq!(shelf(&isl.stages[si]), before);
        assert_eq!(isl.stock, stock);
        assert_eq!(standing(&isl.stages[1 - si]), other, "die andere Ebene bleibt");
    }
}

/// B-1437 AC-03: Fällt nachts die äußerste Mauer, bewegt sich bis zum Morgen nichts; dann rücken die Häuser hinter die
/// nächste Mauer.
#[test]
fn gefallene_mauer_rueckt_die_haeuser_erst_am_morgen() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    w.hub_level = 2;
    let walls = plots(w, "wall", 1.0);
    let outer = *walls.last().expect("Mauern");
    build(w, walls[0]);
    build(w, outer);
    settle(w);
    let before = standing(w);
    w.cycle.phase = "night".into();
    destroy_site(w, outer);
    settle(w);
    assert_eq!(standing(w), before, "nachts steht alles");
    crate::world::preview::preview_cycle(w, "dawn", 0.1).expect("Morgen");
    w.cycle.phase = "night".into();
    crate::world::cycle::step_cycle(w, None, DT);
    settle(w);
    assert!(at(w, "storage", 1.0) < 44.0, "am Morgen hinter der innersten Mauer");
}

/// B-1448 AC-06: Kein Angriff nimmt Häusern HP, kein Flächenangriff wählt sie; Mauern und Türme fallen weiter.
#[test]
fn haeuser_sind_unzerstoerbar() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    w.hub_level = 4;
    build_walls(w);
    settle(w);
    let v = vals(w);
    for (id, kind, x) in w.sites.iter().map(|s| (s.id, s.kind.clone(), s.x)).collect::<Vec<_>>() {
        if !is_house(&kind) {
            continue;
        }
        let hp = w.site(id).expect("Haus").hp;
        apply_damage(w, id, 1e6);
        destroy_site(w, id);
        let s = w.site(id).expect("Haus");
        assert_eq!((s.state.as_str(), s.hp), ("built", hp), "{kind}");
        assert!(
            !aoe_targets(w, &v, x, 3.0).iter().any(|t| t.id == id),
            "{kind} ist kein Ziel"
        );
    }
    let wall = *plots(w, "wall", 1.0).last().expect("Mauer");
    apply_damage(w, wall, 1e6);
    assert_eq!(w.site(wall).expect("Mauer").state, "unpaid");
}

/// B-1448: Auch nach dem Burgfall stehen die Häuser, ihre Regale sind leer.
#[test]
fn nach_dem_burgfall_stehen_die_haeuser_mit_leerem_regal() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    w.hub_level = 2;
    settle(w);
    let id = house(w, "bowyer", -1.0).expect("Bogner").id;
    w.site_mut(id).expect("Bogner").bows = 2;
    let n = standing(w).len();
    castle_losses(w);
    assert_eq!(standing(w).len(), n);
    assert_eq!(w.site(id).expect("Bogner").bows, 0);
}

/// B-1448 AC-04: „Alles ausbauen“ ist erreichbar, auch wenn ein Haus keinen Platz hat; ein freier Kauf-Platz verhindert es.
#[test]
fn alles_gebaut_zaehlt_nur_was_man_kauft() {
    let mut isl = island();
    for w in &mut isl.stages {
        for d in [12.0, 18.0, 24.0, 30.0, 36.0, 42.0] {
            wall_at(w, 1.0, d);
        }
        w.hub_level = 2;
        settle(w);
        assert!(!missing_houses(w).is_empty(), "ein Haus fehlt");
        for id in w.sites.iter().map(|s| s.id).collect::<Vec<_>>() {
            build(w, id);
        }
    }
    assert!(all_built(&isl));
    let wall = plots(&isl.stages[1], "wall", 1.0)[0];
    isl.stages[1].site_mut(wall).expect("Mauer").state = "unpaid".into();
    assert!(!all_built(&isl));
}
