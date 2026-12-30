//! Gegenden einer Ebene (B-1393): Wo welche liegt, steht je Welt fest und hängt nur an Seed und Breite, nie an der
//! Simulation. Zwischen zweien liegt ein breiter Übergang: Panoramen blenden mit der Lage der Kamera über, Stücke der
//! Spielebene gehören zu der Gegend, in der sie stehen. Jede Zelle fragt mit ihrer eigenen Kamera.

use std::sync::OnceLock;

use k3c_data::painted::{BACKDROP, Kind, Mood, Region, Row};
use k3c_sim::state::World as SimWorld;

use crate::art::brush::{Luck, MID, UNIT, View, smooth};

/// Übliche Länge einer Gegend und Breite des Übergangs in Units; ein Bild zeigt etwa 42.
const LENGTH: f64 = 130.0;
const BLEND: f64 = 34.0;
/// So stark schwankt die Länge einer Gegend.
const SWAY: f32 = 0.2;
/// Mitten im Übergang verdichtet sich der Nebel um diesen Anteil und verdeckt, was überblendet.
const MIST: f32 = 0.5;
/// So weit reicht die Gegend der Siedlung (`home`) links und rechts von ihr, und so viel lässt sie den Nachbarn.
const WAY: f64 = 130.0;
const YARD: f64 = 40.0;
const LEAST: f64 = 60.0;
const SEED: u32 = 0x6E_6E_D5;

/// Gegenden einer Welt von links nach rechts.
#[derive(Debug, Default)]
pub struct Regions {
    seed: Option<String>,
    /// Rechtes Ende in Units und Nummer der Gegend.
    stretches: Vec<(f64, usize)>,
}

/// Fester Startwert aus dem Seed der Welt (FNV-1a).
pub(super) fn seed_of(text: &str, salt: u32) -> u32 {
    text.bytes()
        .fold(0x811C_9DC5 ^ salt, |h, b| (h ^ u32::from(b)).wrapping_mul(0x0100_0193))
}

/// Nummer der einzigen Gegend für Bildproben (`K3C_REGION=2`), wie `K3C_HOUR` für die Stunde.
fn fixed_region() -> Option<usize> {
    static REGION: OnceLock<Option<usize>> = OnceLock::new();
    *REGION.get_or_init(|| std::env::var("K3C_REGION").ok()?.parse().ok())
}

/// `n` Nummern unter `kinds`: In jeder Runde kommen alle vor, zwei Nachbarn sind nie gleich.
pub(super) fn rounds(seed: u32, kinds: usize, n: usize) -> Vec<usize> {
    let mut out: Vec<usize> = Vec::with_capacity(n + kinds);
    let mut luck = Luck::of(seed, 0);
    while kinds > 0 && out.len() < n {
        let mut round: Vec<usize> = (0..kinds).collect();
        for i in (1..kinds).rev() {
            let j = (0..=i).collect::<Vec<_>>();
            round.swap(i, luck.pick(&j).copied().unwrap_or(i));
        }
        if kinds > 1 && out.last() == round.first() {
            round.swap(0, kinds - 1);
        }
        out.append(&mut round);
    }
    out.truncate(n);
    out
}

/// Passt Gegenden in den Platz von `from` bis `to` ein: Zu kurze schieben ihre Nachbarn weiter, die übrigen bleiben liegen.
/// Jede behält `LEAST` oder, wo es eng ist, einen gleichen Teil; keine entfällt.
#[allow(clippy::cast_precision_loss)]
fn squeeze(side: &mut [(f64, usize)], from: f64, to: f64) {
    let least = LEAST.min((to - from) / side.len().max(1) as f64);
    let mut edge = from;
    for s in side.iter_mut() {
        edge = s.0.max(edge + least);
        s.0 = edge;
    }
    edge = to + least;
    for s in side.iter_mut().rev() {
        edge = s.0.min(edge - least);
        s.0 = edge;
    }
    if let Some(last) = side.last_mut() {
        last.0 = to;
    }
}

impl Regions {
    /// Legt die Gegenden der Welt fest, wenn sie neu ist.
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        clippy::cast_precision_loss
    )]
    pub fn update(&mut self, wd: &SimWorld, all: &[Region]) {
        let kinds = all.len();
        if self.seed.as_deref() == Some(wd.seed.as_str()) {
            return;
        }
        self.seed = Some(wd.seed.clone());
        self.stretches.clear();
        if kinds == 0 {
            return;
        }
        let seed = seed_of(&wd.seed, SEED);
        let n = ((wd.width_units / LENGTH).round() as usize).max(kinds);
        let mut luck = Luck::of(seed, 1);
        let shares: Vec<f64> = (0..n)
            .map(|_| f64::from(luck.between(1.0 - SWAY, 1.0 + SWAY)))
            .collect();
        let sum: f64 = shares.iter().sum();
        let mut to = 0.0;
        for (share, kind) in shares.into_iter().zip(rounds(seed, kinds, n)) {
            to += share / sum * wd.width_units;
            self.stretches.push((to, kind));
        }
        if let Some(home) = all.iter().position(|r| r.home) {
            self.settle(home, wd.hub_x);
        }
    }

    /// Legt die Gegend `home` um die Siedlung bei `hub`: Sie tauscht den Platz mit der, die dort läge, und reicht so weit den Weg
    /// zurück, wie der Vorspann einer Welt anreitet. So bleiben Nachbarn verschieden und alle Gegenden vertreten.
    fn settle(&mut self, home: usize, hub: f64) {
        let i = self.stretches.partition_point(|s| s.0 <= hub - WAY / 2.0);
        let Some((to, other)) = self.stretches.get(i).copied() else {
            return;
        };
        for s in &mut self.stretches {
            s.1 = match s.1 {
                k if k == home => other,
                k if k == other => home,
                k => k,
            };
        }
        if i > 0 {
            let start = if i > 1 { self.stretches[i - 2].0 } else { 0.0 };
            let left = self.stretches[i - 1].0;
            self.stretches[i - 1].0 = left.min((hub - WAY).max(start + LEAST));
        }
        if let Some(next) = self.stretches.get(i + 1).map(|s| s.0) {
            self.stretches[i].0 = to.max((hub + YARD).min(next - LEAST));
        }
        self.surround(i, hub);
    }

    /// Weitet die Heimat `i`, wo sie die Siedlung noch nicht ganz deckt; dann geben die Nachbarn nach.
    fn surround(&mut self, i: usize, hub: f64) {
        let (from, to) = (hub - YARD, hub + YARD);
        let end = self.stretches.last().map_or(0.0, |s| s.0);
        if self.stretches[i].0 < to && i + 1 < self.stretches.len() {
            self.stretches[i].0 = to;
            squeeze(&mut self.stretches[i + 1..], to, end);
        }
        if i > 0 && self.stretches[i - 1].0 > from {
            squeeze(&mut self.stretches[..i], 0.0, from);
        }
    }

    /// Die beiden Gegenden an der Stelle `u` (Units) und der Anteil der zweiten; außerhalb eines Übergangs ist er 0.
    pub fn at(&self, u: f64) -> Option<(usize, usize, f32)> {
        let last = self.stretches.len().checked_sub(1)?;
        if let Some(k) = fixed_region() {
            return Some((k, k, 0.0));
        }
        let i = self.stretches.partition_point(|s| s.0 <= u).min(last);
        let (to, own) = self.stretches[i];
        #[allow(clippy::cast_possible_truncation)]
        let near = |edge: f64| (0.5 + (u - edge) / BLEND) as f32;
        if i < last && near(to) > 0.0 {
            return Some((own, self.stretches[i + 1].1, smooth(0.0, 1.0, near(to))));
        }
        if i > 0 && near(self.stretches[i - 1].0) < 1.0 {
            let before = self.stretches[i - 1];
            return Some((before.1, own, smooth(0.0, 1.0, near(before.0))));
        }
        Some((own, own, 0.0))
    }

    /// Anteil 0 … 1 der Gegenden aus `mask` an der Stelle `u`; eine Zeile ohne Gegend gilt überall.
    pub fn share(&self, mask: u32, u: f64) -> f32 {
        if mask == 0 {
            return 1.0;
        }
        self.at(u).map_or(0.0, |(a, b, t)| {
            let has = |k: usize| f32::from(u8::from(mask & (1 << k) != 0));
            has(a) * (1.0 - t) + has(b) * t
        })
    }

    /// Ob ein Stück an der festen Stelle `u` dasteht. `roll` (0 … 1) entscheidet im Übergang, zu welcher Gegend sie gehört:
    /// Mit demselben Wurf steht dort genau eine der beiden Arten.
    pub fn stands(&self, mask: u32, u: f64, roll: f32) -> bool {
        let own = |(a, b, t)| if roll < t { b } else { a };
        mask == 0 || self.at(u).map(own).is_some_and(|k| mask & (1 << k) != 0)
    }

    /// Lichtstimmung an der Stelle `u`; im Übergang mischt sie sich, und der Nebel steht dichter.
    pub fn mood(&self, all: &[Region], u: f64) -> Option<Mood> {
        let (a, b, t) = self.at(u)?;
        let mut out = all.get(a)?.mood.mix(&all.get(b)?.mood, t);
        out.fog *= 1.0 + MIST * 4.0 * t * (1.0 - t);
        Some(out)
    }
}

/// Ob die Zeile mit der Kamera überblendet, statt an festen Stellen zu stehen.
pub(super) fn backdrop(r: &Row) -> bool {
    matches!(r.kind, Kind::Strip | Kind::One | Kind::Rays | Kind::Depths)
        || r.kind == Kind::Scatter && r.scroll < BACKDROP
}

/// Deckkraft eines Panoramas: In der Mitte des Übergangs stehen beide ganz da, so scheint nie der Grund durch.
pub(super) fn cross(share: f32) -> f32 {
    smooth(0.0, 0.5, share)
}

/// Stelle der Welt (Units), an der ein Stück bei `x` mitten im Bild steht; `scroll` = sein Anteil der Kamerafahrt.
pub(super) fn home(v: &View, x: f32, scroll: f32) -> f64 {
    f64::from((x - MID) / scroll.max(BACKDROP) + v.cam) / f64::from(UNIT)
}

#[cfg(test)]
#[path = "regions_tests.rs"]
mod regions_tests;
