//! Gemalte Figuren (Entscheidung 015): Jeder Look hat sein Blatt unter `gemalt/`; fehlt es, bleibt die Stelle leer. Licht, Lichtkante und Farbe der Tageszeit rechnet die Szene. Gangarten laufen
//! nach der zurückgelegten Strecke, darum rutschen Hufe und Füße nicht; alles andere läuft nach der Zeit der Pose.

use k3c_platform::{Art, Canvas, Cloth, Paint};
use k3c_sim::state::Troop;

use super::Actors;
use super::anim::{ANIM_ATTACK, ANIM_IDLE, GAIT_GALLOP, GAIT_STAND, GAIT_TROT, GAIT_WALK, MOVE_EPS, Want, anim_time};
use super::catalog::UNIT_PX;
use super::figures::Figure;
use super::foes::shadow_of;
use super::gestures::STRIKE;
use super::graze::{GRAZE, graze_frame};
use crate::art::arms::TROT_FROM;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

/// Zusätze über dem Grundbild (Namen in `tools/paint`).
pub const CROWN: &str = "+krone";
pub const LOAD: &str = "+last";
/// Spielart des Handwerkers auf dem Weg zum Baum (B-1463).
const AXE: &str = "@axt";
const BUILD: &str = "bauen";
pub(super) const SIT: &str = "sitzt";
/// Ab diesem Tempo (Units je Sekunde) galoppiert das gemalte Pferd; der Ritt (5) ist ein Trab, Shift ein Galopp.
const GALLOP_FROM: f64 = 6.5;
/// Weiter springt eine Figur nur beim Stufenwechsel oder Laden: Das zählt nicht als Schritt.
pub(super) const JUMP: f64 = 2.0;

/// Einstieg in den gemalten Schlag in Sekunden: Pfeil und Schaden entstehen zu seinem Beginn, darum steigt das Bild kurz vor
/// dem Loslassen der Sehne (Bild 12) und vor dem Treffer von Klinge, Keule oder Biss ein. Wesen, deren Manifest den Treffer nennt,
/// steigen danach ein (`foes::entry`).
pub(super) fn lead(asset: &str, anim: &str) -> f64 {
    if anim == STRIKE {
        0.47
    } else if anim != ANIM_ATTACK {
        0.0
    } else if asset.ends_with("bogenschuetze") {
        0.45
    } else if asset.ends_with("krieger") || asset.ends_with("ninja") {
        0.22
    } else if asset.ends_with("haeuptling") {
        0.25
    } else if asset.starts_with("gegner/") || asset.starts_with("bosse/") {
        0.2
    } else {
        0.0
    }
}

/// Gangart des gemalten Pferds beim Tempo `vx`.
pub fn painted_gait(vx: f64) -> Want {
    let gait = match vx.abs() {
        v if v <= MOVE_EPS => GAIT_STAND,
        v if v < TROT_FROM => GAIT_WALK,
        v if v < GALLOP_FROM => GAIT_TROT,
        _ => GAIT_GALLOP,
    };
    Want {
        anim: gait.to_string(),
        gait: gait.to_string(),
        ..Want::default()
    }
}

/// Bewegung einer gemalten Truppe: Bauen und Hacken sind zweierlei, Landstreicher sitzen zur Hälfte am Feuer.
pub fn painted_want(mut want: Want, t: &Troop, fells: bool) -> Want {
    let builds = t
        .job
        .as_ref()
        .is_some_and(|j| matches!(j.r#type.as_str(), "build" | "repair" | "upgrade"));
    // B-1463: Die Axt ist für Bäume; Stein und Erz schlägt der Handwerker mit dem Hammer
    let hammers = builds || (t.hammer && !fells);
    if want.anim == ANIM_ATTACK && !want.once && hammers {
        want.anim = BUILD.to_string();
    }
    if want.anim == ANIM_IDLE && t.data_kind() == "vagrant" && t.id % 2 == 0 {
        want.anim = SIT.to_string();
    }
    want
}

/// Die Bewegung `anim` mit Zusatz oder Spielart `suffix`, ohne dafür einen Namen zusammenzusetzen.
fn special<'a>(art: &'a Painted, id: &str, anim: &str, suffix: &str) -> Option<&'a Clip> {
    let fits = |k: &str| k.strip_suffix(suffix).is_some_and(|k| k == anim);
    art.clips(id)?.iter().find(|(k, _)| fits(k)).map(|(_, c)| c)
}

/// Grundbild der Pose: die Spielart, sonst die Bewegung selbst, sonst die Ruhe.
pub(super) fn base<'a>(art: &'a Painted, fg: &Figure) -> Option<&'a Clip> {
    let id = &fg.look.asset;
    let own = |anim: &str| {
        let own = fg.axe.then(|| special(art, id, anim, AXE)).flatten();
        own.or_else(|| art.clip(id, anim))
    };
    own(&fg.pose.anim)
        .or_else(|| own(ANIM_IDLE))
        .or_else(|| own(GAIT_STAND))
}

impl Figure {
    /// `body` mit dem Stoff des Spielers, wenn das Bild eine Maske dafür hat.
    pub(super) fn dressed(&self, art: &Painted, clip: &Clip, body: &Paint) -> Paint {
        let masked = art.has_cloth(&self.look.asset, clip);
        Paint {
            cloth: if masked { self.cloth } else { Cloth::None },
            ..*body
        }
    }

    /// Bild der Bewegung `c` zur Zeit `now` beim Welt-x `x`.
    pub(super) fn frame_of(&self, c: &Clip, now: f64, x: f64) -> i64 {
        if c.stride > 0.0 {
            return self.step_of(c, x);
        }
        if self.pose.anim == GRAZE {
            return graze_frame(c, now - self.pose.start);
        }
        let shift = if self.walk.fresh && self.pose.anim == ANIM_IDLE {
            0.0
        } else {
            self.shift
        };
        let t = anim_time(&self.pose, now, shift);
        if self.pose.dur > 0.0 {
            if let Some(w) = self.wind.filter(|w| (w.start - self.pose.start).abs() < 1e-9) {
                return c.once(w.at(t));
            }
            c.once(t + self.entry.unwrap_or_else(|| lead(&self.look.asset, &self.pose.anim)))
        } else {
            c.at(t)
        }
    }
}

impl Brush<'_> {
    /// Bild `i` der Bewegung samt Last; `slip` hält den stehenden Fuß auf seiner Stelle. Liefert die Lage des Bilds.
    #[allow(clippy::cast_possible_truncation)]
    fn figure(
        &mut self,
        art: &Painted,
        fg: &Figure,
        (clip, anim): (&Clip, &str),
        (i, slip): (i64, f64),
        at: Place,
        body: &Paint,
    ) -> Place {
        let at = Place {
            x: at.x + slip as f32 * UNIT,
            shear: Figure::shear(clip, slip),
            ..at
        };
        self.stamp(clip, i, at, &fg.dressed(art, clip, body));
        if !fg.extra.is_empty()
            && let Some(over) = special(art, &fg.look.asset, anim, fg.extra)
        {
            self.stamp(over, i, at, body);
        }
        at
    }
}

impl Actors {
    /// Ob das Blatt `asset` geladen ist.
    pub(super) fn has_painting(&self, asset: &str) -> bool {
        let art = |l: &std::cell::RefCell<crate::art::Library>| {
            l.borrow().painted.as_ref().is_some_and(|p| p.clips(asset).is_some())
        };
        self.lib.as_deref().is_some_and(art)
    }

    /// Ob das gemalte Stück `asset` die Bewegung `anim` hat.
    pub(super) fn has_clip(&self, asset: &str, anim: &str) -> bool {
        let find = |l: &crate::art::Library| l.painted.as_ref()?.clip(asset, anim).map(|_| ());
        self.lib.as_ref().is_some_and(|l| find(&l.borrow()).is_some())
    }

    /// Schreibt die Gangart mit dem Weg bis `x` fort.
    pub(super) fn stride(&self, fg: &mut Figure, x: f64) {
        let way = (fg.trod(x) - fg.trod(fg.x)).abs();
        if !fg.known || way > JUMP {
            return;
        }
        let Some(lib) = &self.lib else {
            return;
        };
        let l = lib.borrow();
        if let Some(c) = l.painted.as_deref().and_then(|a| base(a, fg))
            && c.stride > 0.0
        {
            fg.phase = (fg.phase + way / c.stride).fract();
        }
    }

    /// Ob der Zusatz der Figur (Last) in ihrer jetzigen Bewegung gemalt ist.
    pub(super) fn shows_extra(&self, fg: &Figure) -> bool {
        let find = |l: &crate::art::Library| {
            special(l.painted.as_deref()?, &fg.look.asset, &fg.pose.anim, fg.extra).map(|_| ())
        };
        !fg.extra.is_empty() && self.lib.as_ref().is_some_and(|l| find(&l.borrow()).is_some())
    }

    /// Dauer der gemalten Bewegung in Sekunden, Angriffe ab ihrem Einstieg.
    pub(super) fn painted_seconds(&self, asset: &str, anim: &str) -> Option<f64> {
        self.seconds_from(asset, anim, lead(asset, anim))
    }

    /// Dauer der gemalten Bewegung ab dem Einstieg `entry`.
    pub(super) fn seconds_from(&self, asset: &str, anim: &str, entry: f64) -> Option<f64> {
        let l = self.lib.as_ref()?.borrow();
        let s = l.painted.as_ref()?.clip(asset, anim)?.seconds() - entry;
        (s > 0.0).then_some(s)
    }

    /// Höhe der ruhenden gemalten Figur über dem Fußpunkt in Spiel-Pixeln; die Blätter der Schläge und Sprünge sind höher als
    /// der Kopf, Balken und Zeichen hingen sonst in der Luft.
    pub(super) fn painted_top(&self, fg: &Figure) -> Option<f64> {
        let l = self.lib.as_ref()?.borrow();
        let (art, id) = (l.painted.as_deref()?, &fg.look.asset);
        let calm = art.clip(id, ANIM_IDLE).or_else(|| art.clip(id, GAIT_STAND));
        let c = calm.or_else(|| base(art, fg))?;
        Some(f64::from(c.foot.1 / c.density) * UNIT_PX)
    }

    /// Zeichnet die gemalte Figur mit Schatten, Zusätzen und Glut der Stärke `glow`; `false`, wenn ihr Blatt fehlt.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_painted(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, x: f64, glow: f32) -> bool {
        let Some(lib) = &self.lib else {
            return false;
        };
        let l = lib.borrow();
        let Some((art, clip)) = l.painted.as_deref().and_then(|a| Some((a, base(a, fg)?))) else {
            #[cfg(test)]
            crate::art::asked::lack(&fg.look.asset, &fg.pose.anim);
            return false;
        };
        let v = View::new(c);
        let y = WALK - fg.lift as f32 * UNIT;
        let at = Place::new(v.x(fg.place(x)), y).flipped(fg.left);
        let i = fg.frame_of(clip, self.now, x);
        let slip = fg.slip(clip, x);
        let alpha = fg.alpha as f32;
        let sky = dst.sky();
        let b = &mut Brush { dst, v };
        if fg.lift <= 0.0 {
            let (wide, dim) = shadow_of(art, &fg.look.asset, clip);
            b.shadow(art, wide * UNIT, at, sky, alpha * dim);
        }
        let body = Paint {
            alpha,
            foot: (y, 1.0),
            tint: [fg.tone(); 3],
            ..Paint::new(Art::Body)
        };
        let at = b.figure(art, fg, (clip, &fg.pose.anim), (i, slip), at, &body);
        if let Some(old) = fg.walk.fade.filter(|o| o.rest > 0.0)
            && let Some(clip) = art.clip(&fg.look.asset, old.anim)
        {
            let at = Place::new(b.v.x(old.at), y).flipped(fg.left);
            let pale = Paint {
                alpha: alpha * old.rest as f32,
                ..body
            };
            b.figure(art, fg, (clip, old.anim), (old.frame, old.slip), at, &pale);
        }
        if let Some(tex) = clip.glow {
            let light = Paint {
                alpha: alpha * glow,
                haze: 1.0,
                ..Paint::new(Art::Color)
            };
            b.stamp(&Clip { tex, ..*clip }, i, at, &light);
        }
        true
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
