//! Positionen der Bauten und Objekte an fünf Ständen (RU16.6, B-1014).
//!
//! Die Zustände `props-<name>.state.json.gz` und die Antworten der Sim-Funktionen `props-<name>.simview.json` (Orakel für
//! `FixedSimView`) stammen aus Go. Den Pixelvergleich mit dem Go-Bild gibt es nicht mehr: Er maß den Boden aus Papier (NW14.3).
#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)] // Testcode: Fehlschlag ist der Befund

use std::path::{Path, PathBuf};

use k3c_game::props::plan::{Item, Planner, visible};
use k3c_game::props::simview::SimView;
use k3c_game::still::{self, FixedSimView, StillState};

/// Die fünf Stände einer Basis und zwei Stände für die Deckkraft von Glut und Kristall-Schein (Wald mit den Eigenschaften glow und brightness).
const STAENDE: [&str; 7] = [
    "basis-tag",
    "baustelle",
    "mauer-ruine",
    "wald-plantage",
    "kampf",
    "glut",
    "kristall",
];

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

fn bild(name: &str, ext: &str) -> PathBuf {
    root().join("testdata/rust/bild").join(format!("props-{name}.{ext}"))
}

fn state(name: &str) -> StillState {
    let v = FixedSimView::load(&bild(name, "simview.json")).unwrap();
    still::load_state(&bild(name, "state.json.gz")).unwrap().with_simview(v)
}

/// Ohne Grafik: Die fünf Zustände und ihre Sim-Antworten sind lesbar, Hub-Stufe und Varianten stehen in der Welt.
#[test]
fn zustaende_lassen_sich_laden() {
    for name in STAENDE {
        let s = state(name);
        assert_eq!(s.world.players.len(), 2, "{name}");
        assert_eq!(s.world.biome.id, "forest", "{name}");
        assert!(s.world.hub_level >= 1, "{name}: Hub-Stufe fehlt");
        assert!(!s.world.sites.is_empty(), "{name}");
        assert!(
            s.world.nodes.iter().any(|n| !n.variant.is_empty()),
            "{name}: Knoten ohne Variante"
        );
        assert!(s.simview.is_some(), "{name}");
    }
}

fn has_item(list: &[Item], x: f64) -> bool {
    list.iter().any(|i| (i.x - x).abs() < 1e-9)
}

/// AC-02: Burg, Plätze, Natur und Objekte stehen an den Positionen des Zustands. Der Planer (ohne Grafik, Platzhalter-
/// Formen) legt für jedes sichtbare Ding des Zustands einen Eintrag der Zeichenliste an dessen x.
#[test]
fn bauten_stehen_an_den_positionen_des_zustands() {
    let mut checked = 0;
    for name in STAENDE {
        let s = state(name);
        let view = s.simview.clone().unwrap();
        let (frame, cells) = s.frame();
        let mut infos = k3c_game::props::listen::Infos::default();
        infos.listen(&frame, &view);
        let w = &s.world;
        for (i, c) in cells.iter().enumerate() {
            let mut p = Planner::new(None);
            p.viewer = w.players.iter().position(|m| m.index == s.seats[i].monarch);
            p.plan(Some(w), infos.info(0), &c.camera, s.clock, &view);
            let all: Vec<Item> = p.body.iter().chain(&p.top).cloned().collect();
            let k = &c.camera;
            assert!(
                has_item(&all, w.castle.x) || !visible(k, w.castle.x, 8.0),
                "{name}: Burg bei {}",
                w.castle.x
            );
            // unbezahlte Plätze ohne Schild und Preis zeichnen nichts, alle anderen sichtbaren einen Eintrag
            let drawn = |x: &&k3c_sim::state::Site| x.state != "unpaid" && view.site_visible(w, x);
            for site in w.sites.iter().filter(|x| drawn(x) && visible(k, x.x, 5.0)) {
                assert!(
                    has_item(&all, site.x),
                    "{name}: Platz {} ({}) bei x={}",
                    site.id,
                    site.kind,
                    site.x
                );
                checked += 1;
            }
            let nurseries: Vec<f64> = w
                .sites
                .iter()
                .filter(|x| x.kind == "nursery" && x.state == "built")
                .map(|x| x.x)
                .collect();
            for n in w.nodes.iter().filter(|n| visible(k, n.x, 3.0)) {
                if n.kind == "tree" && nurseries.iter().any(|x| (x - n.x).abs() <= 12.0) {
                    continue; // Plantage-Baum: die Plantage zeichnet ihn nach Plätzen
                }
                assert!(has_item(&all, n.x), "{name}: {} bei x={}", n.kind, n.x);
                checked += 1;
            }
        }
    }
    assert!(checked >= 100, "zu wenige Positionen geprüft: {checked}");
}
