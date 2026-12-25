//! Schadensblätter: Die Pagode nimmt ihre eigenen, alle anderen Bauten die Risse auf Stein oder Holz.

use super::*;

#[test]
fn pagode_zeigt_eigenen_schaden() {
    for (anim, pose) in [("stand", "stand"), ("stand.s3", "idle")] {
        let (look, at) = crack_of("tower", PAGODA, anim, 3).expect("Schaden");
        assert_eq!((look.asset, look.anim), ("objekte/riss-pagode-3", pose));
        assert_eq!((at.x, at.y, at.k), (0.0, 0.0, 1.0));
    }
    let (stone, _) = crack_of("tower", "gebaeude-paper/turm", "stand.s2", 1).expect("Schaden");
    assert_eq!(stone.asset, "objekte/riss-1");
    assert!(crack_of("tower", PAGODA, "stand", 0).is_none() && crack_of("tower", PAGODA, "stand", 4).is_none());
}
