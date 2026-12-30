//! B-1543: Der Stab lehnt mit dem Tempo.

use super::*;
use crate::actors::painted::painted_gait;

#[test]
fn stab_lehnt_im_galopp_am_staerksten() {
    let [stand, trot, gallop] = [0.0, 5.0, 9.0].map(|v| lean(&painted_gait(v).anim));
    assert!(stand < trot && trot < gallop, "{stand} {trot} {gallop}");
}
