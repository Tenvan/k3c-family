//! B-1439: Schon das erste Bild einer Aufnahme zeigt, was ein Spieler sähe: König, Goldzahl und Titel, allein, zu zweit und in
//! getrennten Ebenen. Gemessen am ganzen Spiel mit der gemalten Grafik des Repos.

use std::collections::BTreeSet;

use k3c_platform::{Cloth, TexId};

use super::*;
use crate::art::Monarch;
use crate::art::packs::Pack;
use crate::art::record::Record;
use crate::game::Libs;
use crate::game::launch::launch_tests::art::{libs, painted_grafik};
use crate::game::scene::parse_args;
use crate::local::settings::SETTINGS_FILE;
use crate::local::testutil::{TWO_DEVICES, TempDir, switch_stage};
use crate::view::session::{NewGame, Session as _};

/// Zeichenfläche der Aufnahme, die jedes Bild aufhebt.
struct Reel {
    now: Record,
    shots: Vec<Record>,
}

impl Surface for Reel {
    fn canvas(&mut self) -> &mut dyn Canvas {
        &mut self.now
    }

    fn next_image(&mut self) -> Result<Image, String> {
        self.shots.push(self.now.cut());
        Ok(Image {
            width: 1,
            height: 1,
            pix: vec![0; 4],
        })
    }
}

/// Texturen des Monarchen `who` auf dem Pferd.
fn monarch(libs: &Libs, who: Monarch) -> BTreeSet<TexId> {
    let art = libs.shared.as_ref().unwrap().borrow().packs.as_ref().unwrap().art();
    art.clips(who.horse()).unwrap().values().map(|c| c.tex).collect()
}

/// Texturen des Beutels, neben dem die Goldzahl steht.
fn purse(libs: &Libs) -> BTreeSet<TexId> {
    let art = libs.shared.as_ref().unwrap().borrow().packs.as_ref().unwrap().art();
    let clips = art.clips("anzeige/beutel").unwrap();
    clips.values().map(|c| c.tex).collect()
}

/// Ein Spielstand, in dem Spieler 1 in der Höhle steht und Spieler 2 im Wald.
fn apart(dir: &TempDir) {
    let a = args(dir, &[]);
    let mut s = open_recording(&a);
    let g = NewGame {
        name: "getrennt".into(),
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    };
    s.new_game(g).unwrap();
    switch_stage(&mut s);
    s.save().unwrap();
}

fn args(dir: &TempDir, extra: &[&str]) -> Args {
    let mut v = vec!["--saves".to_string(), dir.dir()];
    v.extend(extra.iter().map(|s| (*s).to_string()));
    parse_args(&v, "s").unwrap()
}

/// Nimmt mit `--count 1` auf und prüft das Bild; `levels` sind die gezeigten Ebenen, `titles` der Titel je Spieler. Mit
/// `queen_first` steht der Tausch in der Datei der Einstellungen (B-1589).
fn first_image(libs: &Libs, reel: &mut Reel, (extra, levels, titles): Case, queen_first: bool) {
    let dir = TempDir::new();
    apart(&dir);
    let settings = format!("{{\"queenFirst\": {queen_first}}}");
    std::fs::write(dir.path().join(SETTINGS_FILE), settings).unwrap();
    let out = dir.path().join("bilder").display().to_string();
    let common = ["--shots", &out, "--count", "1", "--input", "0@0=-"];
    let a = args(&dir, &[&common, extra].concat());
    let mut g = build_game(&a, open_recording(&a), libs).unwrap();
    record(&mut g, reel).unwrap();

    let shot = reel.shots.pop().unwrap();
    assert!(reel.shots.is_empty(), "{extra:?}: ein Bild");
    let shown: Vec<&str> = g.frame.stages.iter().map(|s| s.level.as_str()).collect();
    assert_eq!(shown, levels, "{extra:?}");
    let lib = libs.shared.as_ref().unwrap().borrow();
    let ready = |l: &&str| lib.pack_of(l) == Some(Pack::Ready);
    assert!(levels.iter().all(ready), "{extra:?}");

    assert_eq!(g.frame.cells.len(), g.frame.seats.len());
    for cell in &g.frame.cells {
        let half = cell.rect.to_rect();
        let inside = |x: f32, y: f32| x >= half.x && x < half.x + half.w && y >= half.y && y < half.y + half.h;
        let king = monarch(libs, Monarch::of(cell.player, queen_first));
        // Die Farbe kommt aus der Maske (B-1373)
        let own = |c: Cloth| matches!(c, Cloth::Dyed(_)) == (cell.player == 1) && c != Cloth::None;
        let worn = |s: &&crate::art::record::Stamp| s.paint.is_some_and(|p| own(p.cloth));
        let mut stamps = shot.stamps.iter().filter(|s| king.contains(&s.tex)).filter(worn);
        let who = format!("{extra:?}, Spieler {}", cell.player + 1);
        assert!(
            stamps.any(|s| inside(s.at.x + s.at.w / 2.0, s.at.y + s.at.h / 2.0)),
            "{who}: kein Monarch"
        );
        let texts: BTreeSet<&str> = shot
            .texts
            .iter()
            .filter(|(_, x, y)| inside(*x, *y))
            .map(|(s, ..)| s.as_str())
            .collect();
        let purse = purse(libs);
        let bag = shot
            .stamps
            .iter()
            .find(|s| purse.contains(&s.tex) && inside(s.at.x, s.at.y));
        let bag = bag.unwrap_or_else(|| panic!("{who}: kein Beutel")).at;
        let gold = g.frame.monarch(cell.player).unwrap().gold.to_string();
        let beside = |(s, x, y): &(String, f32, f32)| {
            *s == gold && *x > bag.x && *x < bag.x + 3.0 * bag.w && (*y - bag.y).abs() < bag.h
        };
        assert!(shot.texts.iter().any(beside), "{who}: keine Goldzahl {gold}: {texts:?}");
        if let Some(title) = titles.get(cell.player as usize) {
            assert!(texts.contains(title), "{who}: kein Titel {title}: {texts:?}");
        }
    }
}

/// Schalter der Aufnahme, gezeigte Ebenen und Titel je Spieler (leer: Nach fünf Sekunden steht keiner mehr im Bild).
type Case = (
    &'static [&'static str],
    &'static [&'static str],
    &'static [&'static str],
);

#[test]
fn erstes_bild_zeigt_koenig_goldzahl_und_titel() {
    let Some(grafik) = painted_grafik() else { return };
    let mut reel = Reel {
        now: Record::whole(),
        shots: Vec::new(),
    };
    let libs = libs(&grafik, reel.canvas());
    // Jede Aufnahme braucht eine Ebene, die noch nicht liegt
    let runs: [Case; 5] = [
        (
            &["--seed", "k3c", "--tick", "60", "--players", "1", "--depth", "1"],
            &["cave"],
            &["Höhle"],
        ),
        (&["--seed", "k3c", "--tick", "300", "--players", "1"], &["forest"], &[]),
        (
            &["--seed", "k3c", "--tick", "60", "--players", "2", "--depth", "2"],
            &["mine"],
            &["Mine", "Mine"],
        ),
        (
            &["--load", "getrennt", "--tick", "60", "--players", "2"],
            &["forest", "cave"],
            &["Höhle", "Alpenquelle"],
        ),
        // Ohne Vorlauf: der erste Takt statt eines leeren Bilds
        (&["--seed", "k3c", "--players", "1", "--depth", "2"], &["mine"], &[]),
    ];
    for (i, run) in runs.into_iter().enumerate() {
        let lib = libs.shared.as_ref().unwrap();
        let new = |l: &&str| lib.borrow().pack_of(l) != Some(Pack::Ready);
        assert!(run.1.iter().any(new), "{:?}: es fehlt nichts", run.0);
        first_image(&libs, &mut reel, run, i % 2 == 1);
    }
}

/// Laden im Takt ist nur Anzeige: Dieselben Schalter ergeben mit und ohne Zeichenfläche dieselbe Welt.
#[test]
fn laden_im_takt_aendert_die_simulation_nicht() {
    let Some(grafik) = painted_grafik() else { return };
    let mut c = Record::whole();
    let libs = libs(&grafik, &mut c);
    let mut worlds = Vec::new();
    for load in [true, false] {
        let dir = TempDir::new();
        let out = dir.path().join("bilder").display().to_string();
        let a = [
            "--seed",
            "k3c",
            "--tick",
            "120",
            "--players",
            "2",
            "--depth",
            "1",
            "--shots",
            &out,
        ];
        let a = args(&dir, &a);
        let mut g = build_game(&a, open_recording(&a), &libs).unwrap();
        let canvas: Option<&mut dyn Canvas> = if load { Some(&mut c) } else { None };
        g.prerun(canvas).unwrap();
        worlds.push(g.frame.stages.iter().map(|s| s.world.clone()).collect::<Vec<_>>());
    }
    assert!(!worlds[0].is_empty() && worlds[0].iter().all(Option::is_some));
    assert!(worlds[0] == worlds[1], "die Welt hängt am Laden");
}

/// Takt 0 gibt es im Bild nicht: Die Aufnahme zeigt dafür den ersten, die folgenden Bilder behalten ihren Takt.
#[test]
fn takt_null_verschiebt_die_folgenden_bilder_nicht() {
    let dir = TempDir::new();
    let out = dir.path().join("bilder").display().to_string();
    let a = args(&dir, &["--seed", "k3c", "--shots", &out, "--at", "0,1,4"]);
    let mut reel = Reel {
        now: Record::whole(),
        shots: Vec::new(),
    };
    let mut g = build_game(&a, open_recording(&a), &Libs::default()).unwrap();
    record(&mut g, &mut reel).unwrap();
    assert_eq!((reel.shots.len(), g.frame.tick), (3, 4));
    assert!(reel.shots.iter().all(|s| !s.rects.is_empty()));
}
