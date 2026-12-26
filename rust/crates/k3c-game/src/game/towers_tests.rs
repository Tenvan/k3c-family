//! Turm aus zwei Fachmodulen: `props` malt den Bau, `actors` die Brüstung davor.

/// Die Brüstung (`actors::towers`) ist genauso abgedunkelt wie der beschädigte Turm darunter.
#[test]
fn bruestung_so_dunkel_wie_der_turm() {
    use crate::props::buildings::{DAMAGE_SHADE, damage_stage};
    for hp in [100.0, 80.0, 50.0, 10.0] {
        let shade = DAMAGE_SHADE[damage_stage("built", hp, 100.0) as usize];
        assert!(
            (crate::actors::towers::wear(hp, 100.0) - (1.0 - shade)).abs() < 1e-6,
            "{hp}"
        );
    }
}
