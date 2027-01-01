//! Zeichenliste, Teil 3: feste Objekte und Natur (`entities`, `exit_sign`, `nodes`, `plantation_tree`).

use k3c_data::painted_tables::paints_trees;
use k3c_sim::state::{ResourceNode, World};
use k3c_sim::world::travel::exit_open;

use super::data::values;
use super::nature::{anim_phase, deco_roots, entity_look, mine_sign_look, node_look, object, on_plot, variant_look};
use super::plan::{GOLD, Item, Planner, Shape, WHITE, px, visible};
use super::plan_board::{Kind, OVER_KING};
use super::plan_combat::portal_down;
use super::plan_lair::LAIR_HALF;
use super::plan_objects::fell_shrink;
use super::veins::{REACH, is_vein};
use crate::view::cell::Camera;

/// `PENNANT_MAX`: höchste Lage von Balken über Knoten (Baumhöhe, pennant.ts › PENNANT_MAX_HEIGHT).
pub fn pennant_max() -> f64 {
    px(360.0)
}

impl Planner {
    /// `entities`: feste Objekte des Levels (Portal, Ausgang mit Schild, Busch, Hafen-Steg, Rekrutierungslager, Bau).
    pub fn entities(&mut self, w: &World, k: &Camera, biome: &str) {
        for e in &w.level.entities {
            if e.kind == "lair" {
                // NW8.4: Das gemalte Gebiet ersetzt Bau und Findlinge (`boss_ground`, gezeichnet in `Props::draw`)
                if visible(k, e.x, LAIR_HALF) && !self.ground {
                    self.lair(e.x);
                }
                continue;
            }
            let Some((l, dx)) = entity_look(&e.kind, biome) else {
                continue;
            };
            let x = e.x + dx;
            if e.kind == "recruitCamp" && !w.camps.iter().any(|c| c.x == e.x) {
                continue; // B-1392: unter Tage und nach seinem Fall gibt es das Lager nicht mehr
            }
            if e.kind == "exit" && !exit_open(w) {
                continue; // B-1385: kein Tiefen-Eingang, weder Bild noch Schild
            }
            if !visible(k, x, 4.0) || (e.kind == "portal" && portal_down(w, e.x)) {
                continue;
            }
            self.piece(l, x, 0.0, anim_phase(x, 8));
            if e.kind == "exit" {
                self.exit_sign(w, x);
            }
        }
    }

    /// `exit_sign`: „Tiefe n / alle hierher“ über dem Ausgang, ohne tiefere Stufe „verschüttet“.
    pub fn exit_sign(&mut self, w: &World, x: f64) {
        let n = w.biome.depth + 1;
        let lang = self.lang;
        let deeper = values().depths.contains(&n);
        self.board(x, Kind::Note, |p| {
            if !deeper {
                return p.label_sized(x, OVER_KING, lang.say("verschüttet"), WHITE, 0.8);
            }
            p.label_sized(x, OVER_KING, lang.say("alle hierher"), WHITE, 0.7);
            p.label_sized(x, OVER_KING + 0.85, &format!("{} {n}", lang.say("Tiefe")), WHITE, 0.82);
        });
    }

    /// `nodes`: Bäume, Felsen, Erz, Büsche und Adern mit Deko-Wurzeln, Abbau-Schild und Fortschritt; Plantage-Bäume später.
    /// Die Adern kommen zuletzt, sonst verdecken Findlinge ihren Karren, ihre Hacke und das Zeichen des Auftrags.
    pub fn nodes(&mut self, w: &World, k: &Camera, biome: &str) {
        for (veins, half) in [(false, 3.0), (true, REACH)] {
            for n in w.nodes.iter().filter(|n| is_vein(&n.kind) == veins) {
                if visible(k, n.x, half) && !self.plantation_tree(w, n) {
                    self.node(n, biome);
                }
            }
        }
    }

    /// `node`: ein Knoten mit Zeichen und Fortschritt.
    fn node(&mut self, n: &ResourceNode, biome: &str) {
        let drawn = n.kind == "tree" && paints_trees(biome); // die Welt zeichnet ihn selbst
        if n.kind == "tree" && !drawn {
            self.roots.clear();
            let per = values().roots_by_biom.get(biome).copied().unwrap_or(0);
            deco_roots(&mut self.roots, n.x, biome, per);
            for i in 0..self.roots.len() {
                self.piece(object("wurzel"), n.x + self.roots[i], 0.0, 0);
            }
        }
        let l = variant_look(&n.kind, &n.variant).unwrap_or_else(|| node_look(&n.kind, n.x, biome));
        let h = if drawn {
            px(158.0)
        } else if let Some((_, h)) = self.size(l) {
            self.body.push(Item {
                shape: Shape::Sprite,
                look: l,
                x: n.x,
                phase: anim_phase(n.x, 8),
                sy: fell_shrink(n.progress),
                ..Default::default()
            });
            self.vein_lights(n);
            h
        } else {
            self.lack(l);
            return;
        };
        if n.marked && !self.bare && !self.vein_mark(n, l) {
            self.mine_sign(n);
        }
        if n.progress > 0.0 {
            self.bar(n.x, h.min(pennant_max()) + px(28.0), px(50.0), n.progress, GOLD);
        }
    }

    /// Abbau-Schild links am Knoten.
    fn mine_sign(&mut self, n: &ResourceNode) {
        self.piece(mine_sign_look(&n.kind), n.x - px(24.0), 0.0, anim_phase(n.x, 4));
    }

    /// `plantation_tree` meldet, ob der Knoten ein Baum auf einem Platz einer gebauten Baumschule ist (plantation.ts).
    pub fn plantation_tree(&self, w: &World, n: &ResourceNode) -> bool {
        if n.kind != "tree" {
            return false;
        }
        let (slots, strip) = values()
            .buildings
            .get("nursery")
            .map_or((0, 0.0), |b| (b.plantation.slots, b.plantation.strip_units));
        w.sites.iter().any(|s| {
            s.kind == "nursery"
                && s.state == "built"
                && (n.x - s.x).abs() <= strip + 1.0
                && on_plot(n.x, s.x, slots, strip)
        })
    }
}
