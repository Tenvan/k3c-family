//! Die Lage der Seiten prüfen `scenic_tests.rs` und `table_tests.rs`.

use super::layout::text_scale;

/// Die Debug-Schrift wächst in ganzen Schritten und wird nie kleiner als ihr Bild.
#[test]
fn debug_schrift_waechst_in_ganzen_schritten() {
    assert!(text_scale(10.0) == 1.0 && text_scale(43.0) == 3.0, "text_scale");
}
