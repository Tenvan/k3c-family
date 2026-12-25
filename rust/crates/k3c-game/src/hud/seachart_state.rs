//! Stand der gemalten Seekarte je Bildhälfte (B-1382, NW8.3): Modell, Kamera, Fußzeile und Zeit, dazu die Hinweise bei
//! fehlendem Mitspieler. `chart_listen` läuft im Takt, `ChartSeat::glide` je gezeichnetem Bild.

use k3c_data::scenes_sea::CameraRule;

use super::Hud;
use super::seachart_camera::{ChartCamera, MAX_LAG, camera_target};
use super::seachart_footer::Footer;
use super::seachart_model::ChartModel;
use super::seekarte_input::at_harbor;
use super::texts::{tf, tr};
use crate::view::MAX_PLAYERS;
use crate::view::frame::Frame;

/// Ab so vielen Bildbreiten Abstand springt die Kamera bis auf eine Breite heran (Zeiger im Kreis bei sehr vielen
/// Inseln: die Feder bräuchte sonst viele Sekunden).
const FAR_SCREENS: f64 = 2.0;

/// Die Karte einer Bildhälfte.
#[derive(Debug, Default)]
pub struct ChartSeat {
    pub model: ChartModel,
    pub cam: ChartCamera,
    pub footer: Footer,
    /// Zeit der Animationen; steht in der Pause
    pub time: f64,
    /// Uhr des letzten gezeichneten Bilds; `None`: eben erst geöffnet
    pub(super) last: Option<f64>,
    pub(super) hold: f64,
    pub(super) pointed: f64,
}

impl ChartSeat {
    /// Karte zu: Beim nächsten Öffnen steht die Kamera wieder auf dem Schiff.
    pub fn shut(&mut self) {
        self.last = None;
    }

    /// Führt Zeit und Kamera bis zur Uhr `clock` und liefert den linken Bildrand. Beim Öffnen steht sie `openHold`
    /// Sekunden auf dem Schiff, dann gleitet sie zur Insel unter dem Zeiger; ein neues Ziel beendet das Warten.
    pub fn glide(&mut self, rule: &CameraRule, clock: f64, paused: bool, width: f64) -> f64 {
        let bounds = self.model.bounds;
        let pointed = self.model.pointed_x();
        let ship = camera_target(bounds, width, self.model.ship_x());
        let dt = match self.last {
            None => {
                self.cam.snap(ship);
                (self.hold, self.pointed) = (rule.open_hold, pointed);
                0.0
            }
            Some(_) if paused => 0.0,
            Some(at) => (clock - at).clamp(0.0, MAX_LAG),
        };
        self.last = Some(clock);
        self.time += dt;
        if (pointed - self.pointed).abs() > 0.5 {
            (self.hold, self.pointed) = (0.0, pointed);
        }
        self.hold = (self.hold - dt).max(0.0);
        let target = if self.hold > 0.0 {
            ship
        } else {
            camera_target(bounds, width, pointed)
        };
        let away = self.cam.glide.x - target;
        if dt > 0.0 && away.abs() > FAR_SCREENS * width {
            self.cam.snap(target + away.signum() * width);
        }
        self.cam.advance(rule, target, dt);
        self.cam.glide.x
    }
}

/// Alles, was die gemalte Karte zwischen zwei Bildern behält.
#[derive(Debug, Default)]
pub struct ChartState {
    /// Welt der laufenden Insel
    pub world: String,
    pub paused: bool,
    pub seats: [ChartSeat; MAX_PLAYERS],
    pub voyage: ChartSeat,
    /// „Warten auf Spieler n“, leer ohne fehlenden Mitspieler
    pub waiting: String,
    waiting_for: (usize, String),
    /// je Spieler die bestätigte Wahl, auf die er schon hingewiesen wurde
    pub(super) told: [String; MAX_PLAYERS],
}

impl ChartState {
    /// Zeit der Wellen auf der Fahrt: die der Hafenkarte, um die Fahrzeit weiter.
    pub fn sea_time(&self, elapsed: f64) -> f64 {
        self.seats.iter().map(|s| s.time).fold(0.0, f64::max) + elapsed
    }
}

impl Hud {
    /// Schreibt Welt, Kamera-Öffnung und die Hinweise bei fehlendem Mitspieler fort.
    pub(super) fn chart_listen(&mut self, f: &Frame) {
        let island = &f.campaign.island;
        let entry = f.route.iter().find(|r| r.id == *island).or_else(|| f.route.first());
        let world = entry.map_or("", |r| r.world.as_str());
        if self.chart.world != world {
            self.chart.world = world.to_string();
        }
        for (p, st) in self.seats.iter().enumerate() {
            if !st.sea.open {
                self.chart.seats[p].shut();
            }
        }
        self.tell_missing(f);
    }

    /// Native Regeln (B-1381): Wer nicht am Steg steht, liest einmal je bestätigter Wahl, dass das Schiff auf ihn
    /// wartet; auf der Karte steht, auf wen.
    fn tell_missing(&mut self, f: &Frame) {
        let sw = f
            .stages
            .iter()
            .filter_map(|s| s.world.as_ref()?.island_switch.as_ref())
            .find(|s| s.open);
        let Some(sw) = sw.filter(|s| s.manual && s.missing) else {
            self.chart.waiting.clear();
            self.chart.waiting_for = (0, String::new());
            self.chart.told.iter_mut().for_each(String::clear);
            return;
        };
        let mut first = 0;
        for seat in &f.seats {
            let Some(p) = usize::try_from(seat.player).ok().filter(|p| *p < MAX_PLAYERS) else {
                continue;
            };
            let world = f.stage(seat.stage).and_then(|s| s.world.as_deref());
            let away = match (f.monarch(seat.player), world) {
                (Some(m), Some(w)) => m.crown.is_none() && !at_harbor(w, m),
                _ => false,
            };
            if !away {
                continue;
            }
            if first == 0 {
                first = p + 1;
            }
            if sw.choice.is_empty() {
                self.chart.told[p].clear();
            } else if self.chart.told[p] != sw.choice {
                self.chart.told[p].clone_from(&sw.choice);
                let text = tr(&self.lang, "sea.chart.call");
                self.seats[p].banner.add(text);
                self.seats[p].lean_note(text);
            }
        }
        if self.chart.waiting_for.0 != first || self.chart.waiting_for.1 != self.lang {
            self.chart.waiting_for = (first, self.lang.clone());
            self.chart.waiting = match first {
                0 => tr(&self.lang, "sea.missing").to_string(),
                n => tf(&self.lang, "sea.chart.waiting", &[("n", (n as i64).into())]),
            };
        }
    }
}
