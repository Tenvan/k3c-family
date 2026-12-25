//! Kleine gemalte Welt für Tests: Ordner mit Blättern und ein Buch, das jeder Ebene ihre Stücke nennt.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::rc::Rc;

use super::packs::{Book, Lair, Need};
use super::painted::Painted;
use super::testutil::temp_dir;

pub fn png(path: &Path, w: u32, h: u32) {
    let mut enc = ::png::Encoder::new(std::fs::File::create(path).unwrap(), w, h);
    enc.set_color(::png::ColorType::Rgba);
    enc.set_depth(::png::BitDepth::Eight);
    let mut out = enc.write_header().unwrap();
    out.write_image_data(&vec![255; (w * h * 4) as usize]).unwrap();
    out.finish().unwrap();
}

/// Seitenlänge der Blätter und ihre Größe samt zwei Verkleinerungsstufen.
pub const SIDE: u32 = 64;
pub const SHEET: u64 = 64 * 64 * 4 * 21 / 16;

/// Legt das ruhende Stück `id` an.
pub fn piece(root: &Path, id: &str) {
    piece_from(root, id, "");
}

/// Wie [`piece`], gemalt von der Quellgruppe `source`.
pub fn piece_from(root: &Path, id: &str, source: &str) {
    let dir = root.join("gemalt").join(id);
    std::fs::create_dir_all(&dir).unwrap();
    png(&dir.join("ruhe.png"), SIDE, SIDE);
    let row = format!(r#"{{"datei":"ruhe.png","rahmen":[0,0,2,2],"frameW":{SIDE},"frameH":{SIDE}}}"#);
    let text = format!(r#"{{"quelle":"{source}","animationen":{{"ruhe":{row}}}}}"#);
    std::fs::write(dir.join("manifest.json"), text).unwrap();
}

/// Ordner mit einem gemeinsamen Stück, drei Ebenen und einem Licht, das `forest` und `cave` teilen.
pub fn grafik(name: &str) -> PathBuf {
    let root = temp_dir(name);
    let ids = "figuren/koenig wald/baum-1 wald/baum-2 hoehle/fels mine/stollen licht/schein bosse/haeuptling";
    ids.split(' ').for_each(|id| piece(&root, id));
    root
}

/// Buch zu [`grafik`]; der Bau bringt den Häuptling.
#[derive(Default)]
pub struct Shelfmark {
    /// Ebenen, deren Prüfung scheitert
    pub bad: Vec<&'static str>,
    /// Ebenen, deren Tabelle kaputt ist
    pub torn: Vec<&'static str>,
}

impl Book for Shelfmark {
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String> {
        let list = match need.level.as_str() {
            "forest" => "wald/baum- licht/schein",
            "cave" => "hoehle/fels licht/schein gegner/noch-nicht-gemalt",
            "mine" => "mine/stollen",
            l => return Err(format!("Ebene {l} unbekannt")),
        };
        if self.torn.contains(&need.level.as_str()) {
            return Err("Tabelle kaputt".to_string());
        }
        let boss = (need.lair != Lair::None).then_some("bosse/haeuptling");
        let mount = need.world.is_some().then_some("mine/stollen"); // steht für das Tier am Gatter
        let ground = ["bossplatz/a", "bossplatz/b"].into_iter().filter(|_| boss.is_some());
        Ok(list
            .split(' ')
            .chain(boss)
            .chain(mount)
            .chain(ground)
            .map(String::from)
            .collect())
    }

    /// Jede Ebene braucht ihre Landschaft, wie im Spiel.
    fn check(&self, level: &str, art: &Painted) -> Result<(), String> {
        if self.bad.contains(&level) {
            return Err("gewollt".to_string());
        }
        let land = match level {
            "forest" => "wald/baum-1",
            "cave" => "hoehle/fels",
            _ => "mine/stollen",
        };
        let there = art.clip(land, "ruhe").is_some();
        there.then_some(()).ok_or_else(|| format!("{land} fehlt"))
    }
}

pub fn need(level: &str) -> Need {
    Need {
        level: level.to_string(),
        lair: Lair::None,
        skins: Rc::new(BTreeMap::new()),
        world: None,
    }
}

/// Legt den Reiter `id` mit einer Bewegung in zwei Farben an.
pub fn rider(root: &Path, id: &str) {
    let dir = root.join("gemalt").join(id);
    std::fs::create_dir_all(&dir).unwrap();
    for f in ["a.png", "b.png", "n.png", "g.png"] {
        png(&dir.join(f), SIDE, SIDE);
    }
    let row = |file: &str| {
        format!(
            r#"{{"datei":"{file}","normalen":"n.png","glut":"g.png","rahmen":[0,0,32,32],"frameW":{SIDE},"frameH":{SIDE},"treffer":0.5}}"#
        )
    };
    let text = format!(
        r#"{{"animationen":{{"hieb":{},"hieb@spieler2":{}}}}}"#,
        row("a.png"),
        row("b.png")
    );
    std::fs::write(dir.join("manifest.json"), text).unwrap();
}
