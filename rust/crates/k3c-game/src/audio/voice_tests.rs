//! B-1520: Jeder deutsche Satz des Intros hat eine Aufnahme.

use super::testutil::public_dir;
use super::voice::{VOICE, slot_of};

#[test]
fn jede_aufnahme_liegt_unter_public() {
    for (line, slot, file) in VOICE {
        assert_eq!(slot_of(line), Some(*slot));
        assert!(public_dir().join(file).is_file(), "{file}");
    }
}
