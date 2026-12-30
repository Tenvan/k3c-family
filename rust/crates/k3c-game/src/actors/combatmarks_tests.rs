//! Port von `native/k3c-game/actors/combatmarks_test.go`.

use k3c_sim::state::Crown;

use super::*;

/// Ohne Beute sitzt die geraubte Krone dicht über dem Kopf des Diebs, mit Beute über dem Goldkreis.
#[test]
fn geraubte_krone_schwebt_nicht() {
    use super::super::marks::{LOOT_ABOVE, LOOT_RADIUS, stolen_crown_foot};
    assert!((10.0..=16.0).contains(&stolen_crown_foot(0.0, false)));
    assert!(stolen_crown_foot(0.0, true) >= LOOT_ABOVE + LOOT_RADIUS);
}

#[test]
fn variant_anim_faelle() {
    assert!(
        variant_anim(0) == "idle"
            && variant_anim(1) == "idle@spieler1"
            && variant_anim(4) == "idle@spieler4"
            && variant_anim(5) == "idle",
        "Variante je Spieler 1 bis 4, sonst Grundvariante"
    );
}

#[test]
fn crown_carrier_faelle() {
    let w = SimWorld {
        players: vec![
            Player {
                id: 1,
                index: 0,
                crown: Some(Crown {
                    state: CROWN_PLAYER.to_string(),
                    carrier: 2,
                    ..Crown::default()
                }),
                ..Player::default()
            },
            Player {
                id: 2,
                index: 1,
                ..Player::default()
            },
        ],
        ..SimWorld::default()
    };
    assert!(
        !crown_carrier(&w, &w.players[0]) && crown_carrier(&w, &w.players[1]),
        "Träger der fremden Krone falsch erkannt"
    );
}
