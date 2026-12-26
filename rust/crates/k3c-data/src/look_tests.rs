//! RU55.1 (B-1043): data/look.json mit dem Profil k2c.

use super::*;
use crate::testutil::raw;

#[test]
fn datei_hat_die_eingebauten_werte_des_standards() {
    let l = load(&raw(FILE)).expect("look.json");
    let k2c = &l.profiles[K2C];
    assert_eq!((k2c.world_share, k2c.view_units), (0.58, 13.828_125));
    assert_eq!(*k2c, Look::default(), "eingebaute Werte sind die der Datei");
    assert_eq!(l.profiles.len(), 1);
}

#[test]
fn fehlende_felder_gelten_als_eingebauter_wert() {
    let l = load(r#"{"profiles": {"x": {"worldShare": 0.5}}}"#).expect("laden");
    let x = &l.profiles["x"];
    assert_eq!(x.world_share, 0.5);
    assert_eq!((x.view_units, x.glow.torch_spread), (13.828_125, 2.0));
}

#[test]
fn kaputtes_json_ist_ein_fehler() {
    assert!(load(r#"{"profiles": 3}"#).is_err());
}

#[test]
fn spiel_laeuft_mit_k2c() {
    assert!(profile("gibt-es-nicht").is_none());
    assert_eq!(current(), profile(K2C).expect("Standard"));
    // unbekannter Name: Profil unverändert
    assert_eq!(with_profile("x", current), current());
}
