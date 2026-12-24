//! Gemalte Wesen der Tiefen: Treffer aus dem Manifest, eigene Blätter der Endbosse und Schweben.

use std::rc::Rc;

use k3c_data::look::with_profile;
use serde_json::json;

use super::super::gestures::gestures_tests::{actors as forest, clip, frame, world};
use super::*;
use crate::actors::anim::{ANIM_ATTACK, ANIM_DEATH, ANIM_RUN};

/// Treffer der Probeblätter in Sekunden.
pub const HIT: f64 = 0.5;
pub const SHOUT: f64 = 0.6;

/// Bosse der Tiefen, die im Papierschnitt nur vergrößerte Gegner sind, mit ihrem gemalten Blatt.
const DEEP: [(&str, &str); 3] = [
    ("caveColossus", "bosse/hoehlen-koloss"),
    ("pitLord", "bosse/gruben-fuerst"),
    ("smeltTitan", "bosse/schmelz-titan"),
];

/// Alle zwanzig Wesen der Tiefen, je Ebene klein, stärker, Miniboss, Endboss.
pub const BEINGS: [[&str; 5]; 4] = [
    [
        "gegner/fledermaus",
        "gegner/skelett",
        "gegner/hoehlentroll",
        "bosse/troll-koenig",
        "bosse/hoehlen-koloss",
    ],
    [
        "gegner/rattenschwarm",
        "gegner/zombie",
        "gegner/grubengeist",
        "bosse/ratten-koenigin",
        "bosse/gruben-fuerst",
    ],
    [
        "gegner/eisenkaefer",
        "gegner/lavaschleim",
        "gegner/feuergeist",
        "bosse/lava-golem",
        "bosse/schmelz-titan",
    ],
    [
        "gegner/splitterling",
        "gegner/kristallspinne",
        "gegner/kristallwaechter",
        "bosse/splitter-titan",
        "bosse/kristallherz-waechter",
    ],
];

/// Figuren mit Probeblättern aller Wesen der Tiefen und des Goblins, der keinen Treffer nennt.
pub fn actors() -> Actors {
    let a = forest();
    let anims = [
        (ANIM_IDLE, 12),
        (ANIM_RUN, 14),
        (ANIM_ATTACK, 14),
        (CALL, 14),
        (ANIM_DEATH, 14),
    ];
    let ids = || BEINGS.into_iter().flatten();
    let mut rows = ids()
        .chain(["gegner/goblin"])
        .flat_map(|id| anims.map(|(anim, n)| (id, anim, clip(n, 10.0))));
    let mut art = Painted::of::<105>(std::array::from_fn(|_| rows.next().expect("Zeile")));
    for id in ids() {
        art.add_hit(id, ANIM_ATTACK, HIT);
        art.add_hit(id, CALL, SHOUT);
    }
    if let Some(l) = &a.lib {
        l.borrow_mut().painted = Some(Rc::new(art));
    }
    a
}

#[allow(clippy::cast_precision_loss)]
pub fn of(i: usize) -> f64 {
    i as f64
}

/// Der einzige Gegner.
pub fn foe(a: &Actors) -> &Figure {
    let mut all = a.figs.iter().filter(|(k, _)| k.class == Class::Enemy);
    all.next().map(|(_, f)| f).expect("Gegner")
}

/// AC-18: Jedes Wesen steigt kurz vor dem Treffer seines Manifests ein; der Goblin ohne Angabe behält seine Zeit.
#[test]
fn schlag_steigt_beim_treffer_des_manifests_ein() {
    with_profile("k2c", || {
        let cat = actors().cat.expect("Katalog");
        let deep = cat
            .enemies
            .iter()
            .filter(|(_, l)| BEINGS.iter().flatten().any(|id| *id == l.asset));
        let kinds: Vec<&String> = deep
            .map(|(k, _)| k)
            .chain(cat.enemies.keys().filter(|k| *k == "goblin"))
            .collect();
        assert_eq!(kinds.len(), 13, "zwölf Gegner der Tiefen und der Goblin");
        for kind in kinds {
            let mut a = actors();
            let mut w = world(0.0, &[(7, kind.as_str(), false, 10.0)]);
            if kind == "fireSpirit" {
                w.enemies[0].traits = vec!["ranged".into()];
            }
            a.listen(&frame(1.0, &w, &[]));
            w.enemies[0].cooldown = 1.0;
            a.listen(&frame(1.1, &w, &[]));
            let fg = foe(&a);
            assert_eq!(fg.pose.anim, ANIM_ATTACK, "{kind}");
            let want = match kind.as_str() {
                "goblin" => None,
                "fireSpirit" => Some(0.45),
                _ => Some(0.39),
            };
            let same = match (fg.entry, want) {
                (Some(a), Some(b)) => (a - b).abs() < 1e-9,
                (a, b) => a == b,
            };
            assert!(same, "{kind}: {:?}", fg.entry);
            assert!((fg.pose.dur - (1.4 - want.unwrap_or(0.2))).abs() < 1e-9, "{kind}");
        }
    });
}

/// Die Art, die das Blatt `asset` zeigt, und ob sie ein Boss ist.
fn wearer(a: &Actors, asset: &str) -> (String, bool) {
    let cat = a.cat.as_ref().expect("Katalog");
    let of = |all: &std::collections::BTreeMap<String, crate::actors::catalog::Look>| {
        all.iter().find(|(_, l)| l.asset == asset).map(|(k, _)| k.clone())
    };
    let own = DEEP
        .iter()
        .find(|(_, sheet)| *sheet == asset)
        .map(|(k, _)| (*k).to_string());
    of(&cat.enemies)
        .map(|k| (k, false))
        .or_else(|| own.or_else(|| of(&cat.bosses)).map(|k| (k, true)))
        .unwrap_or_else(|| panic!("{asset}: keine Art"))
}

/// Treffermoment des Angriffs im echten Manifest; `None`, solange das Blatt nicht gemalt ist.
fn painted_hit(asset: &str) -> Option<Option<f64>> {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt");
    let raw = std::fs::read(root.join(asset).join("manifest.json")).ok()?;
    let m: serde_json::Value = serde_json::from_slice(&raw).ok()?;
    Some(m["animationen"][ANIM_ATTACK]["treffer"].as_f64())
}

/// AC-18: Alle zwanzig Wesen steigen beim Treffer ihres Manifests ein, die acht Bosse auch nach ihrem Auftritt.
#[test]
fn alle_wesen_steigen_beim_treffer_ein() {
    with_profile("k2c", || {
        let mut bosses = 0;
        for asset in BEINGS.into_iter().flatten() {
            assert_ne!(painted_hit(asset), Some(None), "{asset}: Manifest ohne Treffer");
            let mut a = actors();
            let (kind, boss) = wearer(&a, asset);
            bosses += usize::from(boss);
            let mut w = world(0.0, &[(7, kind.as_str(), boss, 10.0)]);
            if kind == "fireSpirit" {
                w.enemies[0].traits = vec!["ranged".into()];
            }
            // Der Ruf zum Auftritt ist lange vorbei, bevor er zuschlägt
            a.listen(&frame(1.0, &w, &[]));
            a.listen(&frame(5.0, &w, &[]));
            w.enemies[0].cooldown = 1.0;
            a.listen(&frame(5.1, &w, &[]));
            let fg = foe(&a);
            assert_eq!((fg.look.asset.as_str(), fg.pose.anim.as_str()), (asset, ANIM_ATTACK));
            let want = HIT - if kind == "fireSpirit" { 0.05 } else { 0.11 };
            let entry = fg.entry.expect("Einstieg");
            assert!((entry - want).abs() < 1e-9, "{asset}: {entry}");
        }
        assert_eq!(bosses, 8);
    });
}

/// AC-19: Die Endbosse ohne Papierblatt nehmen ihr gemaltes; fehlt es, bleibt der vergrößerte Gegner.
#[test]
fn endbosse_mit_eigenem_blatt_oder_ersatz() {
    with_profile("k2c", || {
        for (kind, sheet) in DEEP {
            let w = world(0.0, &[(9, kind, true, 5.0)]);
            let mut a = actors();
            a.listen(&frame(1.0, &w, &[]));
            assert!(foe(&a).painted && foe(&a).look.asset == sheet, "{kind}");
            let mut a = forest();
            a.listen(&frame(1.0, &w, &[]));
            let base = a.cat.as_ref().and_then(|c| c.enemy(kind, true)).expect("Ersatz");
            assert_eq!(foe(&a).look.asset, base.asset, "{kind} ohne Blatt");
            assert!(base.asset.starts_with("gegner/"));
        }
    });
}

/// Die Fledermaus: Flughöhe aus dem Bild, kleiner Schatten am Boden, Sturz mit eigenem Blatt.
#[test]
fn fliegende_schweben_und_fallen() {
    with_profile("k2c", || {
        let w = world(0.0, &[(8, "bat", false, 10.0)]);
        let mut a = actors();
        a.listen(&frame(1.0, &w, &[]));
        assert!(foe(&a).lift.abs() < 1e-9, "die Höhe steckt im Blatt");
        let mut hit = w.clone();
        hit.enemies[0].cooldown = 1.0;
        a.listen(&frame(1.1, &hit, &[]));
        a.listen(&frame(1.2, &world(0.0, &[]), &[json!({"type": "kill", "x": 10.0})]));
        let d = &a.fallen[0];
        assert_eq!(d.fg.pose.anim, ANIM_DEATH);
        assert!(d.fg.entry.is_none(), "der Sturz beginnt mit dem ersten Bild");
        let l = a.lib.as_ref().expect("Bibliothek").borrow();
        let art = l.painted.as_deref().expect("Blätter");
        let c = clip(4, 10.0);
        let (bat, bat_k) = shadow_of(art, "gegner/fledermaus", &c);
        let (rat, rat_k) = shadow_of(art, "gegner/rattenschwarm", &Clip { w: 99.0, ..c });
        assert!(bat < rat && bat_k < rat_k);
        assert!((rat - c.w / c.density).abs() < 1e-6, "Schatten nach dem ruhenden Bild");
        let mut a = forest();
        a.listen(&frame(1.0, &w, &[]));
        assert!(foe(&a).lift > 3.0, "Papier fliegt über den Fußpunkt");
    });
}
