//! B-1279: Die Daten einer Variante gehören `Arc`s und sind nach `with_data` frei (kein `Box::leak`).

use std::sync::Arc;

use super::{current_data, varied_source, with_data};

#[test]
fn variantendaten_sind_nach_dem_lauf_frei() {
    let (src, _, _) = varied_source("economy.json:purse.startGold", 10).expect("Variante");
    let (shared, prices) = with_data(src, || {
        let ctx = current_data().expect("Daten der Variante im Lauf");
        Ok((Arc::downgrade(&ctx.shared), Arc::downgrade(&ctx.prices)))
    })
    .expect("Lauf");
    assert!(current_data().is_none(), "danach gilt wieder data/");
    assert!(shared.upgrade().is_none(), "Shared nach dem Lauf freigegeben");
    assert!(prices.upgrade().is_none(), "Preise nach dem Lauf freigegeben");
}
