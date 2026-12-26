//! Tests zu `devshot.rs`; die Dateien entstehen in eigenen Ordnern unter `.work/tmp` und werden danach entfernt.

use k3c_platform::{NullCanvas, Shot};

use super::*;
use crate::art::pngio::read_png;
use crate::art::record::Record;
use crate::art::testutil::temp_dir;
use crate::game::play_testutil::play_game;

/// Die Bilder in `dir`; der Ordner ist danach weg.
fn images(dir: &Path) -> Vec<Image> {
    let files = std::fs::read_dir(dir).unwrap().flatten();
    let all = files.map(|f| read_png(&f.path()).unwrap()).collect();
    let _ = std::fs::remove_dir_all(dir);
    all
}

#[test]
fn save_shot_names_the_file_by_time() {
    let dir = temp_dir("devshot-name");
    let img = Image {
        width: 2,
        height: 2,
        pix: vec![255; 16],
    };
    let path = save_shot(&dir, &Zeit::from_unix(1_700_000_000, 123_456_789), &img).unwrap();
    assert_eq!(path.file_name().unwrap(), "shot-20231114-221320.123.png");
    assert_eq!(images(&dir), [img]);
}

/// Ohne F12 fragt das Spiel nie nach dem Bild (B-1345 AC-02).
#[test]
fn dev_shot_without_request_does_nothing() {
    let (mut g, _) = play_game(Vec::new());
    let (mut c, dir) = (Record::whole(), temp_dir("devshot-still"));
    for _ in 0..3 {
        g.dev_shot(&mut c, &dir);
    }
    assert_eq!(c.wishes, 0);
    assert!(images(&dir).is_empty());
}

/// F12 wünscht genau ein Bild und schreibt es unverändert, sobald es da ist (B-1345 AC-01).
#[test]
fn dev_shot_writes_the_picture_of_the_window() {
    let (mut g, _) = play_game(Vec::new());
    let (mut c, dir) = (Record::whole(), temp_dir("devshot-bild"));
    g.shot_next = true;
    g.dev_shot(&mut c, &dir);
    g.dev_shot(&mut c, &dir);
    assert_eq!(c.wishes, 1);
    let rgba: Vec<u8> = [[10, 20, 30, 255], [40, 50, 60, 255], [70, 80, 90, 255]].concat();
    c.shot = Some(Shot {
        width: 3,
        height: 1,
        rgba: rgba.clone(),
    });
    g.dev_shot(&mut c, &dir);
    g.dev_shot(&mut c, &dir);
    let want = Image {
        width: 3,
        height: 1,
        pix: rgba,
    };
    assert_eq!(images(&dir), [want]);
}

/// Lässt sich die Fläche nicht lesen, schreibt F12 nichts, statt Erfolg zu melden; der Wunsch ist verbraucht.
#[test]
fn dev_shot_writes_nothing_where_the_window_is_unreadable() {
    let (mut g, _) = play_game(Vec::new());
    let (mut c, dir) = (NullCanvas::default(), temp_dir("devshot-ohne"));
    g.shot_next = true;
    g.dev_shot(&mut c, &dir);
    assert!(!g.shot_next);
    assert!(images(&dir).is_empty());
}
