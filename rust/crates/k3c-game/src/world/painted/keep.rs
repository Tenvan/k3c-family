//! Orte einer Welt, an denen keine Deko steht: alles, was der Spieler braucht oder bezahlt.

use k3c_sim::state::World as SimWorld;

use crate::art::boss_ground;

/// Rohstoff, der im Wald überall steht.
const TREE: &str = "tree";

/// Orte einer Welt, an denen keine Deko steht. Sie wachsen nur: Verschwindet ein Baum oder Portal, soll dort nicht plötzlich
/// eine Säule stehen.
#[derive(Debug, Default)]
pub(super) struct Keep {
    seed: String,
    seen: usize,
    /// Ob die Welt das gemalte Gebiet ihres Endbosses zeigt; dort steht keine Deko (NW8.4).
    pub(super) ground: bool,
    /// Ob `places` das Gebiet schon enthält.
    with_ground: bool,
    pub(super) places: Vec<f64>,
    /// Dasselbe ohne die Bäume: Ein Wahrzeichen darf im Wald zwischen und hinter den Stämmen stehen.
    pub(super) fixed: Vec<f64>,
}

/// Bauplätze (auch die noch gesperrten), Rohstoffe, Portale, Treppen, Lager und Gatter samt ihren Schildern.
/// Mit `trees` zählen auch die Bäume.
fn wanted(wd: &SimWorld, trees: bool) -> impl Iterator<Item = f64> {
    let counts = move |kind: &str| trees || kind != TREE;
    let sites = wd.sites.iter().chain(&wd.reserved).chain(&wd.parked).chain(&wd.scenery);
    let things = wd
        .nodes
        .iter()
        .filter(move |n| counts(&n.kind))
        .map(|n| n.x)
        .chain(wd.portals.iter().copied());
    let camps = wd.camps.iter().map(|c| c.x).chain(wd.gates.iter().copied());
    let hut = wd.hermit.iter().flat_map(|h| h.hut.iter().map(|h| h.x));
    let gate = wd.mount_gate.iter().map(|g| g.x).chain(hut);
    let bays = wd.cargo_bays.iter().map(|b| b.x);
    let ways = wd
        .level
        .entities
        .iter()
        .filter(move |e| counts(&e.kind))
        .map(|e| e.x)
        .chain([wd.castle.x]);
    sites
        .map(|s| s.x)
        .chain(things)
        .chain(camps)
        .chain(gate)
        .chain(bays)
        .chain(ways)
}

impl Keep {
    pub(super) fn update(&mut self, wd: &SimWorld) {
        let seen = wanted(wd, true).count();
        if self.seed == wd.seed && self.seen == seen && self.with_ground == self.ground && !self.places.is_empty() {
            return;
        }
        if self.seed != wd.seed || self.with_ground != self.ground {
            self.places.clear();
            self.fixed.clear();
            self.seed.clone_from(&wd.seed);
        }
        self.seen = seen;
        self.places.extend(wanted(wd, true));
        self.fixed.extend(wanted(wd, false));
        self.with_ground = self.ground;
        if let Some((from, to)) = boss_ground::span(wd) {
            // Dicht genug für jede Zeile mit `clear`. Die Blätter kommen erst mit dem Bau; ein Wahrzeichen weicht dem Gebiet
            // schon vorher, sonst stünde es dann darin
            let steps = (0..).map(|i| from + f64::from(i));
            let ground: Vec<f64> = steps.take_while(|x| *x <= to).collect();
            self.fixed.extend(&ground);
            if self.ground {
                self.places.extend(ground);
            }
        }
        for list in [&mut self.places, &mut self.fixed] {
            list.sort_unstable_by(f64::total_cmp);
            list.dedup();
        }
    }
}
