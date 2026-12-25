//! Gegner und Bosse je Takt: Bewegung und Richtung aus der Simulation, dazu, was nur gemalte Wesen brauchen: der Einstieg in den
//! Schlag nach dem Treffermoment im Manifest und der Schatten der Schwebenden. Rufe stehen in `call.rs`, das Ausholen zum
//! Flächenangriff in `windup.rs`, Schwärme in `swarm.rs`.

use k3c_sim::state::{Enemy, World};

use super::Actors;
use super::anim::{ANIM_IDLE, Motion, Want, figure_want, shift};
use super::call::CALL;
use super::catalog::skinned;
use super::figures::{Class, FLEE_ALPHA, Figure, Key, WarnKey};
use super::swarm::Place;
use crate::art::skins::Skins;
use crate::art::{Clip, Painted};

/// Schaden entsteht, sobald die Simulation zuschlägt: So kurz vor dem gemalten Treffer steigt das Bild ein (Sekunden), beim Schuss
/// knapper, weil das Geschoss gleich zu sehen ist.
const BLOW_LEAD: f64 = 0.11;
const SHOT_LEAD: f64 = 0.05;
/// Plätze zweier Gleicher am selben Ort neben ihrer Mitte (Units).
const PAIR: [f64; 2] = [-0.25, 0.25];
/// Schwebende werfen einen kleineren, blasseren Schatten auf den Boden; ihre Höhe steckt im Bild.
const HOVER: [&str; 4] = [
    "gegner/fledermaus",
    "gegner/feuergeist",
    "gegner/grubengeist",
    "gegner/moorgeist",
];
const HOVER_SHADOW: (f32, f32) = (0.6, 0.7);

/// Platz des gemalten Gegners `e` neben seinem Welt-x, fest je Kennung: Beschworene entstehen alle am selben Ort und laufen gleich
/// schnell, sonst sähe man nur einen.
fn spread(e: &Enemy) -> f64 {
    let i = usize::try_from(e.id).unwrap_or(0);
    if e.boss { 0.0 } else { PAIR[i % PAIR.len()] }
}

/// Breite (Punkte im Blatt) und Stärke des Bodenschattens: bei Gegnern nach dem ruhenden Bild, damit er beim Ausholen nicht wächst.
pub(super) fn shadow_of(art: &Painted, asset: &str, clip: &Clip) -> (f32, f32) {
    let foe = asset.starts_with("gegner/") || asset.starts_with("bosse/");
    let calm = art.clip(asset, ANIM_IDLE).filter(|_| foe).unwrap_or(clip);
    let (size, alpha) = if HOVER.contains(&asset) {
        HOVER_SHADOW
    } else {
        (1.0, 1.0)
    };
    (calm.w / calm.density * size, alpha)
}

impl Actors {
    /// Treffermoment der gemalten Bewegung laut Manifest in Sekunden.
    pub(super) fn hit(&self, asset: &str, anim: &str) -> Option<f64> {
        self.lib.as_ref()?.borrow().painted.as_ref()?.hit(asset, anim)
    }

    /// Einstieg in Schlag, Wurf oder Schuss nach dem Treffermoment; `None` ohne Angabe im Manifest (Wald: `painted::lead`).
    pub(super) fn entry(&self, asset: &str, anim: &str, shot: bool) -> Option<f64> {
        let lead = if shot { SHOT_LEAD } else { BLOW_LEAD };
        self.hit(asset, anim).map(|t| (t - lead).max(0.0))
    }

    /// Bewegung eines gemalten Gegners: Rufe gehen vor, ein Schlag wartet auf ihr Ende und steigt beim Treffermoment ein.
    fn foe_want(&self, fg: &mut Figure, e: &Enemy, want: Want) -> Want {
        let call = self.call_of(fg, e);
        if let Some(wu) = e.windup {
            return self.windup_want(fg, e, wu);
        }
        fg.caller.windup = None;
        if let Some((anim, entry)) = call {
            fg.entry = Some(entry);
            return Want {
                anim: anim.to_string(),
                once: true,
                restart: true,
                ..Want::default()
            };
        }
        if self.calling(fg) {
            return Want {
                anim: CALL.to_string(),
                ..Want::default()
            };
        }
        // Der Endboss greift im Takt nach dem Bodenschlag schon wieder an: Erst schwingt der Schlag aus, sonst schlüge er
        // im Bild zweimal.
        if want.once && e.boss && self.swinging(fg) {
            return Want {
                anim: fg.pose.anim.clone(),
                ..Want::default()
            };
        }
        if want.once {
            let lag = fg.swarm.map_or(0.0, Place::lag);
            let entry = self.entry(&fg.look.asset, &want.anim, e.has("ranged"));
            fg.entry = entry.map(|t| (t - lag).max(0.0));
        }
        want
    }

    pub(super) fn listen_enemy(&mut self, stage: i64, e: &Enemy, skins: Option<&Skins>, w: &World) {
        let Some(mut look) = self
            .cat
            .as_ref()
            .and_then(|c| c.enemy(&e.kind, e.boss))
            .map(|l| skinned(l, skins))
        else {
            self.warn(
                WarnKey {
                    what: "gegner".to_string(),
                    name: e.kind.clone(),
                },
                &"unbekannte Gegner-Art",
            );
            return;
        };
        if let Some(own) = self.own_sheet(e) {
            look.asset = own.to_string();
        }
        let k = Key {
            stage,
            class: Class::Enemy,
            id: e.id,
        };
        let mut fg = self.figure(k, look.clone(), false);
        let (mut want, dir) = figure_want(&Motion {
            known: fg.known,
            prev_x: fg.x,
            x: e.x,
            prev_cd: fg.cd,
            cd: e.cooldown,
            attack_cooldown: true,
        });
        (fg.lift, fg.side) = (look.lift, 0.0);
        if fg.painted {
            if !fg.known {
                fg.phase = shift(e.id).fract();
                self.join_swarm(&mut fg, stage, e, w.hub_x);
            }
            let side = fg.swarm.map_or_else(|| spread(e), Place::side);
            (fg.lift, fg.side) = (0.0, side); // die Flughöhe steckt im Bild
            want = self.foe_want(&mut fg, e, want);
        }
        self.apply(&mut fg, &want);
        self.move_on(&mut fg, e.x);
        self.stride(&mut fg, e.x);
        if dir != 0 {
            fg.left = dir < 0;
        } else if e.boss && fg.painted {
            self.boss_gaze(&mut fg, e, &w.players);
        }
        fg.known = true;
        fg.x = e.x;
        fg.cd = e.cooldown;
        fg.alpha = look.alpha;
        fg.ui = 1.0;
        if e.fleeing {
            fg.alpha *= FLEE_ALPHA;
            fg.ui = FLEE_ALPHA;
        }
        self.figs.insert(k, fg);
    }
}

#[cfg(test)]
#[path = "foes_tests.rs"]
pub mod foes_tests;
