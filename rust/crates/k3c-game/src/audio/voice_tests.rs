//! B-1520: Jeder Satz des Intros hat je Sprache eine Aufnahme.

use super::testutil::public_dir;
use super::voice::{all, slot_of};

#[test]
fn jede_aufnahme_liegt_unter_public() {
    for (line, slot, file) in all() {
        assert_eq!(slot_of(line), Some(*slot));
        assert!(public_dir().join(file).is_file(), "{file}");
    }
}
