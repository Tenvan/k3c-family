//! Port von `native/k3c-game/hud/seekarte_input.go`: Eingabe der Seekarte als Teil des Overlays (`overlay.rs`).
//! Mit nativen Regeln (B-1381) öffnet die Karte nur mit einem Druck der Aktionstaste am Schiff; offen verbraucht sie
//! alle Eingaben ihres Spielers, B und Esc schließen sie und nehmen seine Wahl zurück (leere Insel-ID), ebenso ein
//! verlorener Steg, die verlorene Krone oder das Gerät. Ohne native Regeln wie in Go: Die Karte steht offen, die Flanken
//! zählen nur am Steg (`harbor_reach`), der Monarch läuft beim Blättern mit, B bleibt unbelegt. A ist im Spiel auch
//! Bezahlen: Ein Bestätigen am Steg verbraucht die Eingabe des Spielers (`Overlay::consumed`), damit nichts mitbezahlt
//! wird, und zwar bis er A loslässt: Bezahlen ist ein gehaltener Befehl (B-1006).
//! Nimmt das Schiff selbst Münzen (Laderaum), öffnet nur ein kurzer Druck die Karte, Halten zahlt (B-1434).

use std::sync::OnceLock;

use super::Hud;
use super::seekarte::SeaView;
use super::texts::tr;
use crate::props::simview::SimView;
use crate::view::frame::{Cue, CueKind, Frame, Seat};
use crate::view::input::{Action, DeviceInput, Input};
use crate::view::session::Session;
use k3c_data::Source;
use k3c_sim::state::{Player, World};
use k3c_sim::world::vals;

/// SHIP_KIND ist die Art des Schiffs am Steg (sim ship.go); der Steg liegt am Schiff.
pub const SHIP_KIND: &str = "ship";

/// DEFAULT_REACH gilt, wenn data/hub.json nicht lesbar ist (Wert von `hub.travel.rangeUnits`).
pub const DEFAULT_REACH: f64 = 3.0;

/// harbor_reach ist `hub.travel.rangeUnits` aus data/hub.json: derselbe Radius, in dem die Simulation Spieler am Steg
/// zählt (island_switch.go). Wer dort steht, bedient die Karte; wer außerhalb steht, hindert den Wechsel ohnehin.
pub fn harbor_reach() -> f64 {
    static REACH: OnceLock<f64> = OnceLock::new();
    *REACH.get_or_init(read_reach)
}

fn read_reach() -> f64 {
    let raw = match Source::from_env().read("hub.json") {
        Ok(raw) => raw,
        Err(e) => {
            k3c_platform::log::warn(
                "💥 hub.json nicht gelesen, Steg-Radius der Seekarte Rückfall",
                &[("err", &e)],
            );
            return DEFAULT_REACH;
        }
    };
    match k3c_data::hub::load(&raw) {
        Ok(hub) if hub.travel.range_units > 0.0 => hub.travel.range_units,
        Ok(_) => {
            k3c_platform::log::warn(
                "💥 hub.travel.rangeUnits unbrauchbar, Steg-Radius der Seekarte Rückfall",
                &[],
            );
            DEFAULT_REACH
        }
        Err(e) => {
            k3c_platform::log::warn(
                "💥 hub.travel.rangeUnits unbrauchbar, Steg-Radius der Seekarte Rückfall",
                &[("err", &e)],
            );
            DEFAULT_REACH
        }
    }
}

/// at_harbor meldet, ob der Monarch `m` in der Stufe `w` am Schiff steht.
pub fn at_harbor(w: &World, m: &Player) -> bool {
    let r = harbor_reach();
    w.sites.iter().any(|s| s.kind == SHIP_KIND && (m.x - s.x).abs() <= r)
}

/// So viele Takte (30 je Sekunde) misst das Schiff einen Druck; hält der Spieler länger, zahlt er (B-1434).
pub const HOLD_TICKS: u32 = 8;

/// hold_open meldet, ob Halten am Schiff bezahlt: Es nimmt Münzen (Laderaum), und der Monarch `m` steht in
/// Zahl-Reichweite. Eingabe und Hinweis fragen dasselbe.
pub fn hold_open(w: &World, m: &Player, sv: &dyn SimView) -> bool {
    let ship = w.sites.iter().find(|s| s.kind == SHIP_KIND && sv.site_payable(w, s));
    ship.is_some_and(|s| (m.x - s.x).abs() <= vals(w).economy.pay_range_units)
}

/// withdraw nimmt die Wahl des Spielers zurück (die Simulation ignoriert es, wenn er nicht gewählt hat). Eine
/// Ablehnung heißt: Der Wechselpunkt ist zu oder das Schiff legt schon ab, dann gibt es nichts zurückzunehmen.
fn withdraw(s: &mut dyn Session, player: i64) {
    if let Err(e) = s.choose_island(player, "") {
        k3c_platform::log::info("🚫 Seekarte: Rücknahme abgelehnt", &[("player", &player), ("err", &e)]);
    }
}

/// Was die Eingabe mit der verlangten Karte (native Regeln) macht.
enum Lid {
    /// zu und nicht verlangt
    Idle,
    /// zu, der Druck wird noch gemessen (B-1434)
    Press,
    /// eben geöffnet
    Opened,
    /// eben mit B bzw. Esc geschlossen
    Shut,
    /// Menu-Taste des Pads, View und Menu gemeinsam oder Pos1: Pause wie überall
    Pause,
    /// offen: blättern und bestätigen
    Use,
}

/// press misst den Druck auf die geschlossene Karte: `Some`, solange sie zu bleibt; `None` öffnet sie.
fn press(sea: &mut SeaView, di: &DeviceInput, hold: bool) -> Option<Lid> {
    let hit = di.actions.contains(&Action::Confirm);
    let held = std::mem::take(&mut sea.press);
    if held == 0 && !hit {
        return Some(Lid::Idle);
    }
    if held > 0 && di.actions.iter().any(|a| matches!(a, Action::Menu | Action::Home)) {
        return Some(Lid::Pause);
    }
    // Losgelassen, noch einmal gedrückt oder nichts mehr zu bezahlen: Es war ein Tippen
    if !di.command.pay || !hold || (held > 0 && hit) {
        return None;
    }
    if held >= HOLD_TICKS {
        return Some(Lid::Idle); // gehalten: ab jetzt zahlt die Simulation
    }
    sea.press = held + 1;
    Some(Lid::Press)
}

fn lid(sea: &mut SeaView, di: &DeviceInput, hold: bool) -> Lid {
    if !sea.open {
        if let Some(shut) = press(sea, di, hold) {
            return shut;
        }
        sea.ask(); // der Druck öffnet nur, er wählt noch nicht
        return Lid::Opened;
    }
    if di.actions.contains(&Action::Back) {
        sea.shut();
        sea.hold = di.command.pay; // zahlt erst nach dem Loslassen wieder
        return Lid::Shut;
    }
    if di.actions.iter().any(|a| matches!(a, Action::Menu | Action::Home)) {
        return Lid::Pause;
    }
    Lid::Use
}

impl Hud {
    /// update_sea bedient die Seekarte des Spielers `seat`; Monarch ohne Krone, getrenntes Gerät oder fern vom Steg:
    /// keine Eingabe (eine verlangte Karte schließt). `busy`: das Skill-Menü hat die Eingabe schon verbraucht, dann wird nur die Sperre geführt.
    /// Rückgabe: Eingabe verbraucht (Bestätigen am Steg, auch bei Ablehnung, und danach, solange der Spieler A hält:
    /// `SeaView::hold`, B-1006).
    pub fn update_sea(&mut self, input: &Input, f: &Frame, s: &mut dyn Session, seat: &Seat, busy: bool) -> bool {
        let Some(p) = usize::try_from(seat.player).ok().filter(|p| *p < self.seats.len()) else {
            return false;
        };
        let (di, ok) = input.of(seat.device);
        let world = f.stage(seat.stage).and_then(|g| g.world.as_deref());
        let pier = f.monarch(seat.player).zip(world);
        let pier = pier.filter(|(m, w)| m.crown.is_none() && at_harbor(w, m));
        let sea = &mut self.seats[p].sea;
        let hold = sea.manual && !sea.open && pier.is_some_and(|(m, w)| hold_open(w, m, self.view.as_ref()));
        if !sea.offered || !ok || seat.lost || pier.is_none() {
            (sea.hold, sea.press) = (false, 0); // Steg verlassen, Krone verloren, Gerät getrennt, Karte zu: Sperre endet
            if sea.manual && sea.asked {
                sea.shut();
                withdraw(s, seat.player);
            }
            return false;
        }
        sea.hold = sea.hold && di.command.pay; // losgelassen: Sperre endet, A zahlt wieder
        if busy {
            sea.press = 0;
            return sea.hold;
        }
        let mut cue = |kind: CueKind, text: &str| {
            self.cue_buf.push(Cue {
                kind,
                player: seat.player,
                text: text.to_string(),
                ..Cue::default()
            });
        };
        if sea.manual {
            match lid(sea, &di, hold) {
                Lid::Idle => return sea.hold,
                Lid::Press => return true,
                Lid::Opened => {
                    cue(CueKind::ChartOpened, "");
                    return true;
                }
                Lid::Shut => {
                    withdraw(s, seat.player);
                    cue(CueKind::ChartShut, "");
                    return true;
                }
                Lid::Pause => return false,
                Lid::Use => {}
            }
        }
        let (moved, said, used) = browse(sea, &di, s, seat.player);
        if moved {
            cue(CueKind::Move, "");
        }
        if let Some(kind) = said {
            let denied = kind == CueKind::Denied;
            cue(kind, if denied { tr(&self.lang, "sea.denied") } else { "" });
        }
        used
    }
}

/// browse blättert und bestätigt auf der offenen Karte; liefert: Zeiger bewegt, Cue der Wahl, Eingabe verbraucht.
fn browse(sea: &mut SeaView, di: &DeviceInput, s: &mut dyn Session, player: i64) -> (bool, Option<CueKind>, bool) {
    let r = sea.step(&di.actions);
    if r.denied {
        sea.hold = true; // wie eine abgelehnte Wahl: A zahlt nicht mit, bis es losgelassen ist
        return (r.moved, Some(CueKind::Denied), true);
    }
    if r.pick.is_empty() {
        return (r.moved, None, sea.manual || sea.hold);
    }
    sea.hold = true; // gilt, bis ein Update A nicht mehr gehalten sieht
    if let Err(e) = s.choose_island(player, &r.pick) {
        // Grund steht im Log, der Cue in der Sprache des Spiels
        k3c_platform::log::info("🚫 Seekarte abgelehnt", &[("player", &player), ("err", &e)]);
        return (r.moved, Some(CueKind::Denied), true);
    }
    (r.moved, Some(CueKind::Confirm), true)
}
