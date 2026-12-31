//! Schild und Tafel am Gatter der Reittiere (B-1433) mit den echten Welten und den Werten aus `data/mounts.json`.

use std::collections::BTreeSet;

use k3c_data::mounts::MountsFile;
use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::{Player, World};

use super::boards_tests::{LANGS, WORLDS, stages};
use crate::hud::boardsheet::boardsheet_tests::faults;
use crate::props::board::SiteBoards;
use crate::props::signs_gate::{GATE, gate_sign_asset, gate_sign_of, price_marks};
use crate::view::board::{Board, Boards, Steed};
use crate::view::simview::LiveSimView;

fn board(lang: &str, w: &World, p: &Player) -> Board {
    let b = SiteBoards::default().board(lang, w, GATE, p, &LiveSimView);
    b.unwrap_or_else(|| panic!("{} {}: keine Tafel am Gatter", w.world_id, w.biome.id))
}

fn steed(b: &Board) -> &Steed {
    b.steed.as_ref().expect("Reittier")
}

fn rider(mount: &str, gold: i64) -> Player {
    Player {
        mount: mount.into(),
        gold,
        ..Player::default()
    }
}

/// Welt mit einem Gatter für `mount` zum Preis aus den Daten.
fn gate(mount: &str) -> World {
    let mut w = stages("standard").swap_remove(0);
    let price = catalog(&w).entry(mount).expect(mount).price;
    w.mount_gate = Some(MountGate {
        x: w.hub_x + 60.0,
        range: 2.5,
        price,
        mount: mount.into(),
        sprite: mount.into(),
        ..MountGate::default()
    });
    w
}

fn catalog(w: &World) -> &MountsFile {
    w.mounts_cfg.as_ref().expect("mounts.json")
}

/// AC-01: Jedes Gatter jeder Welt und Tiefe hat sein Schild, der Preis und die Fähigkeit stimmen mit den Daten.
#[test]
fn jedes_gatter_hat_schild_preis_und_faehigkeit() {
    let mut styles = BTreeSet::new();
    for w in WORLDS.into_iter().flat_map(stages) {
        let at = format!("{} {}", w.world_id, w.biome.id);
        let Some(g) = &w.mount_gate else {
            assert_eq!(w.biome.id, "mine", "nur die Mine hat kein Gatter: {at}");
            continue;
        };
        let sign = gate_sign_of(&w).expect("Schild");
        assert!((sign.x - g.x).abs() > 3.0 && (sign.x - w.hub_x).abs() < (g.x - w.hub_x).abs());
        styles.insert(gate_sign_asset(&w.world_id, &w.biome.id));
        let entry = catalog(&w).entry(&g.mount).expect("Katalog");
        let digits: String = price_marks(g.price).iter().skip(1).map(|m| m.0).collect();
        assert_eq!(digits, entry.price.to_string(), "{at}");
        let b = board("de", &w, &rider("", 0));
        assert_eq!(b.next.price.len(), 1, "{at}");
        assert_eq!((b.next.price[0].res, &b.next.price[0].text), ("gold", &digits), "{at}");
        assert_eq!(b.next.note, format!("Dir fehlen {digits} Gold"), "{at}");
        assert_eq!(steed(&b).iron, w.biome.id == "ironhold", "{at}");
    }
    assert_eq!(styles.len(), 7, "je Welt und Tiefe eine Machart: {styles:?}");
}

/// Jedes Reittier aus dem Katalog hat Namen, Satz und Platz auf der Tafel, vor jedem eigenen Tier und in beiden Sprachen.
#[test]
fn jedes_reittier_hat_namen_und_satz_und_passt() {
    let ids: Vec<String> = {
        let w = &stages("standard")[0];
        catalog(w).mounts.iter().map(|m| m.id.clone()).collect()
    };
    let mut lines = BTreeSet::new();
    for id in &ids {
        let mut w = gate(id);
        for lang in LANGS {
            for p in [rider("", 0), rider(id, 0), rider("stag", 14), rider("pegasus", 99)] {
                let b = board(lang, &w, &p);
                assert!(!b.title.is_empty() && b.title != *id, "{id} ohne Namen");
                assert!(!b.purpose.is_empty() && !b.purpose.contains('{'), "{id}: {}", b.purpose);
                assert_eq!(faults(&b), Vec::<String>::new(), "{id} {lang}");
                lines.insert(b.purpose);
            }
            if let Some(g) = &mut w.mount_gate {
                g.price = 5000;
            }
            let b = board(lang, &w, &rider("", 4999));
            let want = if lang == "de" {
                "Beutel fasst nur"
            } else {
                "Purse holds only"
            };
            assert!(b.next.note.starts_with(want), "{}", b.next.note);
            assert_eq!(faults(&b), Vec::<String>::new(), "{id} {lang} Beutel");
        }
    }
    assert!(lines.len() > 2 * 8, "{lines:?}");
}

/// AC-02: Vor demselben Gatter vergleicht jede Tafel mit dem Tier ihres eigenen Königs.
#[test]
fn zwei_koenige_vergleichen_je_mit_ihrem_tier() {
    let w = gate("sengokuHorse");
    let (horse, camel, own) = (
        board("de", &w, &rider("", 99)),
        board("de", &w, &rider("camel", 14)),
        board("de", &w, &rider("sengokuHorse", 0)),
    );
    let values = |b: &Board| {
        steed(b)
            .gauges
            .clone()
            .map(|g| ((g.value * 100.0).round(), (g.own * 100.0).round()))
    };
    // Rappe: Tempo 1,3 und Ausdauer 780; Pferd 1,0 und 600; Kamel 1,5 und 600
    assert_eq!(values(&horse), [(65.0, 50.0), (65.0, 50.0)]);
    assert_eq!(values(&camel), [(65.0, 75.0), (65.0, 50.0)]);
    assert_eq!(
        (steed(&horse).legend.as_str(), steed(&camel).legend.as_str()),
        ("dein Pferd", "dein Tier")
    );
    assert_eq!(
        (horse.next.note.as_str(), camel.next.note.as_str()),
        ("", "Dir fehlen 26 Gold")
    );
    assert_eq!(steed(&own).owned, "Gehört dir");
    assert!(own.next.price.is_empty() && steed(&horse).owned.is_empty());
}

/// B-1579: Nach dem Tausch zeigt die Tafel das zurückgelassene Tier und dass der Rücktausch nichts kostet.
#[test]
fn das_zurueckgelassene_tier_steht_auf_der_tafel() {
    for left in ["", "camel"] {
        let mut w = gate("stag");
        if let Some(g) = &mut w.mount_gate {
            g.left.insert(0, left.into());
        }
        for lang in LANGS {
            let b = board(lang, &w, &rider("stag", 0));
            assert!(b.next.price.is_empty() && b.next.note.is_empty(), "nichts in Rot");
            assert!(!b.purpose.is_empty() && !steed(&b).owned.is_empty());
            assert_eq!(faults(&b), Vec::<String>::new(), "{left} {lang}");
        }
        let b = board("de", &w, &rider("stag", 0));
        let title = if left.is_empty() { "Pferd" } else { "Kamel" };
        assert_eq!(
            (b.title.as_str(), steed(&b).owned.as_str()),
            (title, "Tausch kostet nichts")
        );
    }
}
