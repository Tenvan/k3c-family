//! Füllstufen des Beutels: leer nur ohne Gold, prall nur voll.

use super::purse_level;

#[test]
fn stufen_des_beutels() {
    let of = |n| purse_level(n, "14/30");
    assert_eq!(
        [0, 1, 10, 11, 20, 21, 29].map(of),
        ["leer", "wenig", "wenig", "halb", "halb", "viel", "viel"]
    );
    assert_eq!([30, 31].map(of), ["prall", "prall"]);
    assert_eq!(purse_level(5, ""), "wenig", "ohne Obergrenze gilt die übliche");
}
