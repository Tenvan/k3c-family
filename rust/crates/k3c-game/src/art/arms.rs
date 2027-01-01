//! Der gehobene Arm der Gesten (B-1375): Im Ritt und mit dem Banner in der Zügelhand liegt nur er über der laufenden Gangart,
//! gedreht und geschoben wie der Oberkörper darunter. Figur (`actors`) und Zauber (`fx`) rechnen hier dieselbe Stelle aus.

use k3c_sim::state::Player;

use super::Painted;
use super::riders::Monarch;

/// Blatt der Arme mit den Bewegungen der Gesten, eines je Monarch für alle Reittiere (`tools/paint/assets/king/arms.ts`).
pub const ARMS: &str = "figuren/gesten";
const QUEEN_ARMS: &str = "figuren/gesten-monarchin";

/// Das Blatt der Arme zum Reiterblatt `sheet`.
pub fn arms_of(sheet: &str) -> &'static str {
    match Monarch::on(sheet) {
        Monarch::King => ARMS,
        Monarch::Queen => QUEEN_ARMS,
    }
}
/// Ab diesem Tempo (Units je Sekunde) trabt das Tier; langsamer spielt der König die ganze Geste mit stehenden Beinen.
pub const TROT_FROM: f64 = 2.3;
const SHOULDER: &str = "schulter";
const BELT: &str = "guertel";

/// Ob sich bei einer Geste nur der Arm hebt.
pub fn only_arm(p: &Player) -> bool {
    p.vx.abs() >= TROT_FROM || p.banner != 0
}

/// Lage des Arms an der Figur: Verschiebung in Units (x nach vorn, y nach unten) nach der Drehung im Bogenmaß um den Fußpunkt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Joint {
    pub at: [f64; 2],
    pub turn: f64,
}

impl Joint {
    /// Setzt Schulter und Gürtel des Arms auf die der Figur.
    fn of([to, belt]: [[f64; 2]; 2], [from, own]: [[f64; 2]; 2]) -> Joint {
        let tilt = |a: [f64; 2], b: [f64; 2]| (b[1] - a[1]).atan2(b[0] - a[0]);
        let turn = tilt(to, belt) - tilt(from, own);
        let [x, y] = (Joint { at: [0.0; 2], turn }).map(from);
        Joint {
            at: [to[0] - x, to[1] - y],
            turn,
        }
    }

    /// Punkt des Arms auf der Figur.
    pub fn map(&self, [x, y]: [f64; 2]) -> [f64; 2] {
        let (sin, cos) = self.turn.sin_cos();
        [self.at[0] + cos * x - sin * y, self.at[1] + sin * x + cos * y]
    }
}

impl Painted {
    /// Wo der Arm der Geste `(anim, Bild)` auf dem Reiter `sheet` in seiner Bewegung `(anim, Bild)` sitzt.
    pub fn joint(&self, sheet: &str, ride: (&str, i64), arm: (&str, i64)) -> Option<Joint> {
        let of = |id: &str, (anim, i): (&str, i64)| {
            Some([self.point(id, anim, SHOULDER, i)?, self.point(id, anim, BELT, i)?])
        };
        Some(Joint::of(of(sheet, ride)?, of(arms_of(sheet), arm)?))
    }
}

#[cfg(test)]
#[path = "arms_tests.rs"]
mod arms_tests;
