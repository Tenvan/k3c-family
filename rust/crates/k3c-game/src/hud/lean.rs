//! Die Anzeige (Entscheidung 015): Im Bild bleibt nur der Münzbeutel. Alles andere erscheint, wenn man es braucht, und
//! blendet weich ein und aus: Tageswechsel, Vorrat, Abklingzeiten, „gesichert“, Nacht-Events, Meldungen. Den Rest zeigt die
//! Pause (`isle.rs`). Hier steht nur, was wann zu sehen ist; gezeichnet wird in `drawlean.rs`. Die Werte füllt `state.rs`.

use super::banner::{BANNER_MAX_CHARS, BANNER_SECONDS, fit_banner, worth_a_note};
use super::city::short_in_city;
use super::coins::Coins;
use super::dayclock::turn;
use super::depth::{Eyes, has_daylight, stirred, title};
use super::fade::{Fade, Held, Line, Sign, Trail};
use super::foes::night_foes;
use super::hints::{PRICE_TAG_RANGE_UNITS, at_price_tag};
use super::medal::Medals;
use super::state::{SeatState, note_text};
use super::texts::{name_of, tf, tr};
use super::tip::{Tip, Wish};
use super::values::stock_of;
use crate::view::frame::{Frame, Stage};
use crate::view::simview::SimView;
use k3c_sim::state::{Player, World};

/// Größter Zeitschritt einer Blende: Auch nach einem Hänger springt nichts.
const MAX_STEP: f64 = 0.1;
/// So lange steht der Vorrat nach einer Änderung.
pub const STOCK_SECONDS: f64 = 3.0;
/// Nach dem Verlassen eines Bauplatzes steht er noch so lange: Auf dem Ritt durch die Burg blinkt er sonst zwischen zwei
/// Plätzen aus und ein.
pub const STOCK_LINGER: f64 = 1.5;
/// Zuwachs zeigt den Vorrat höchstens so oft, sonst stünde er bei fleißigen Bauern dauernd da; Ausgaben zeigen ihn immer.
pub const STOCK_QUIET: f64 = 30.0;
/// So lange steht eine Zeile der Nacht-Events.
pub const TONIGHT_SECONDS: f64 = 4.5;
/// Dauer des Hüpfers, mit dem ein Rohstoff seinen Zuwachs zeigt.
pub const HOP_SECONDS: f64 = 0.55;
/// Tageszeit, die eine Zeile bekommt: Morgen und Tag zählen als eine.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Time {
    Day(i64),
    Dusk,
    Night,
}

impl Time {
    fn of(w: &World) -> Time {
        match w.cycle.phase.as_str() {
            "dusk" => Time::Dusk,
            "night" => Time::Night,
            _ => Time::Day(w.cycle.day),
        }
    }
}

/// Lean ist die Anzeige eines Spielers.
#[derive(Debug, Default)]
pub struct Lean {
    /// Die Hälfte ist dunkel, ihre Ebene lädt: Meldungen warten, alles andere beginnt mit dem Aufgehen neu.
    pub(super) dark: bool,
    /// In der Pause schweigt die Anzeige, die Seite „Lage der Insel“ sagt mehr.
    pub quiet: bool,
    /// das Spiel, zu dem der Stand gehört; `None` vor dem ersten Takt
    run: Option<u64>,
    clock: f64,
    /// Länge des letzten Takts, dazwischen rechnet `lag`
    dt: f64,
    /// zuletzt gemeldete Tageszeit; wo man den Himmel nicht sieht, bleibt sie stehen
    time: Option<Time>,
    /// Stufe und ihre letzte Welle
    wave: Option<(i64, i64)>,
    /// große Zeile: Ebene, Tag, Dämmerung, Nacht, Welle
    pub day: Line,
    /// Bei zwei Ansichten steht die große Zeile neben dem Bossbalken statt in der Mitte; gilt, bis sie ausgeblendet ist.
    pub aside: bool,
    /// die Augen des nahenden Angriffs unter Tage
    pub eyes: Eyes,
    pub tonight: Line,
    told: Vec<String>,
    told_foes: bool,
    /// Ablehnungen, Fehler und seltene Wendungen
    pub notes: Line,
    seen: Option<[i64; 5]>,
    stock_hold: f64,
    stock_rest: f64,
    pub stock: Fade,
    /// B-1517: Stand der Tageszeit-Uhr 0..1 und ob sie unter den Augen steht.
    pub dial: (f64, bool),
    /// Zeit seit dem letzten Zuwachs je Rohstoff, negativ: hüpft, sobald der Vorrat eingeblendet ist
    hops: [f64; 5],
    /// Beutel: gezeigte Zahl und fliegende Münzen
    pub coins: Coins,
    pub medals: Medals,
    pub saved: Fade,
    /// die eine Hinweiszeile unten
    pub tip: Tip,
    /// die Skill-Seite blendet ein
    pub skills: Fade,
    pub travel: Held,
    /// Fortschritt der Reise, gleitet von Kästchen zu Kästchen
    pub travel_share: f64,
    pub boss: Held,
    pub boss_share: f64,
    /// heller Rest, der dem Verlust nachläuft
    pub boss_trail: Trail,
}

impl Lean {
    /// Der Anfang im laufenden Spiel.
    fn fresh(f: &Frame) -> Lean {
        Lean {
            run: Some(f.campaign.run),
            clock: f.clock,
            hops: [HOP_SECONDS; 5],
            ..Lean::default()
        }
    }

    /// Reiht ein, was in der Ebene des Spielers eine Meldung wert ist.
    fn report(&mut self, lang: &str, f: &Frame, at: (&Stage, &World), monarch: i64) {
        for e in f.events_of(at.0.index).filter(|e| worth_a_note(e)) {
            let text = note_text(lang, f, at, e, monarch);
            self.notes.say(fit_banner(&text, BANNER_MAX_CHARS), BANNER_SECONDS);
        }
    }

    /// Zeit seit dem letzten Takt; Pause und Ladebild halten die Blenden an.
    fn tick(&mut self, f: &Frame) -> f64 {
        let dt = f.clock - self.clock;
        self.clock = f.clock;
        self.quiet = f.paused;
        let dt = if f.paused || f.loading {
            0.0
        } else {
            dt.clamp(0.0, MAX_STEP)
        };
        self.dt = dt;
        dt
    }

    /// Zeit des Bildes `now` gegen den letzten Takt: Gezeichnet wird bis zu einem Takt dahinter, also höchstens 0.
    pub fn lag(&self, now: Option<f64>) -> f64 {
        now.map_or(0.0, |n| (n - self.clock).clamp(-self.dt, 0.0))
    }

    /// Zeit des letzten Takts.
    pub fn clock(&self) -> f64 {
        self.clock
    }

    /// Anteil des Bildes zwischen vorigem (0) und letztem Takt (1).
    pub fn share(&self, lag: f64) -> f64 {
        if self.dt > 0.0 { 1.0 + lag / self.dt } else { 1.0 }
    }

    /// Mit `crowded` braucht der Bossbalken die Mitte: Die nächste Zeile steht daneben, eine, die noch in der Mitte
    /// steht, räumt den Platz. Wo eine Zeile steht, ändert sich nur, solange man sie nicht sieht.
    pub fn make_room(&mut self, crowded: bool) {
        if self.day.fade.gone() {
            self.aside = crowded;
        } else if crowded && !self.aside {
            self.day.yield_place();
        }
    }

    /// Name der Ebene beim Betreten, Tageswechsel und Wellen; beim Einstieg nennt die Zeile einmal den Stand.
    fn times(&mut self, lang: &str, f: &Frame, (stage, w): (&Stage, &World), dt: f64) {
        let before = self.wave.filter(|(s, _)| *s == stage.index).map(|(_, n)| n);
        if before.is_none() {
            let (name, sign) = title(lang, f, stage, w);
            self.day.instead(name, sign, BANNER_SECONDS);
        }
        let time = Time::of(w);
        if has_daylight(w) && self.time != Some(time) {
            self.time = Some(time);
            let (text, sign) = match time {
                Time::Day(n) => (tf(lang, "lean.day", &[("n", n.into())]), Sign::Day),
                Time::Dusk => (tr(lang, "lean.dusk").to_string(), Sign::Dusk),
                Time::Night => (tr(lang, "lean.night").to_string(), Sign::Night),
            };
            self.day.say_as(text, sign, BANNER_SECONDS);
        }
        let (wave, below) = (before.is_some_and(|n| w.wave > n), stirred(w));
        if wave && below {
            // Unter Tage zählt nicht die Nummer: Jetzt sind sie da
            let text = tr(lang, "lean.coming").to_string();
            self.day.instead(text, Sign::Eyes, BANNER_SECONDS);
        } else if wave {
            let text = tf(lang, "lean.wave", &[("n", w.wave.into())]);
            self.day.say_as(text, Sign::Wave, BANNER_SECONDS);
        }
        self.wave = Some((stage.index, w.wave));
        self.day.step(dt);
        let level = w.aggression.filter(|_| below && !w.peace);
        self.eyes.step(level, wave && below, f.settings.flashes_off, dt);
    }

    /// Nacht-Events: jedes einmal je Nacht, angekündigte zu Beginn der Dämmerung, dazu die Gegner der Nacht. Wo man den
    /// Himmel nicht sieht, nur der Überfall auf den Händler.
    fn night(&mut self, lang: &str, w: &World, dt: f64) {
        let (time, sky) = (Time::of(w), has_daylight(w));
        if matches!(time, Time::Day(_)) {
            self.told.clear();
            self.told_foes = false;
        }
        if sky {
            self.tell(lang, w.dusk_events.iter().map(|e| e.id.as_str()), true);
            self.tell(lang, w.night_events.iter().map(|e| e.id.as_str()), false);
        }
        let raid = w.merchant.as_ref().is_some_and(|m| m.raid);
        self.tell(lang, raid.then_some("merchantRaid").into_iter(), false);
        if sky && time == Time::Dusk && !self.told_foes {
            self.told_foes = true;
            let names = night_foes(w);
            if !names.is_empty() {
                let text = tf(lang, "event.foes", &[("names", names.into())]);
                self.tonight.say(text, TONIGHT_SECONDS);
            }
        }
        self.tonight.step(dt);
    }

    fn tell<'a>(&mut self, lang: &str, ids: impl Iterator<Item = &'a str>, soon: bool) {
        let mut names = String::new();
        for id in ids {
            if self.told.iter().any(|t| t == id) {
                continue;
            }
            self.told.push(id.to_string());
            if !names.is_empty() {
                names.push_str(", ");
            }
            names.push_str(&name_of(lang, "event", id, id));
        }
        if !names.is_empty() {
            let text = if soon {
                tf(lang, "lean.tonight", &[("names", names.into())])
            } else {
                names
            };
            self.tonight.say(text, TONIGHT_SECONDS);
        }
    }

    /// Vorrat: am Bauplatz immer, sonst kurz nach einer Änderung.
    fn stocks(&mut self, now: [i64; 5], at_site: bool, dt: f64) {
        let old = self.seen.replace(now).unwrap_or(now);
        let spent = now.iter().zip(old).any(|(n, o)| *n < o);
        if spent || (now != old && self.stock_rest <= 0.0) {
            self.stock_hold = STOCK_SECONDS;
            self.stock_rest = STOCK_QUIET;
        }
        self.stock_hold = (self.stock_hold - dt).max(0.0);
        if at_site {
            self.stock_hold = self.stock_hold.max(STOCK_LINGER);
        }
        self.stock_rest = (self.stock_rest - dt).max(0.0);
        self.stock.step(self.stock_hold > 0.0, dt);
        for (hop, (n, o)) in self.hops.iter_mut().zip(now.iter().zip(old)) {
            *hop += dt;
            // Ein laufender Hüpfer landet erst, bevor der nächste kommt
            if *n > o && *hop >= HOP_SECONDS {
                *hop = if self.stock.alpha() < 0.5 { -0.2 } else { 0.0 };
            }
        }
    }

    /// Höhe des Hüpfers 0..1 für den Rohstoff `i`: erst hoch, dann ein kleiner Nachhüpfer.
    pub fn hop(&self, i: usize, lag: f64) -> f64 {
        let t = self.hops.get(i).map_or(1.0, |h| (h + lag) / HOP_SECONDS);
        if !(0.0..1.0).contains(&t) {
            return 0.0;
        }
        let (t, high) = if t < 0.64 {
            (t / 0.64, 1.0)
        } else {
            ((t - 0.64) / 0.36, 0.3)
        };
        high * 4.0 * t * (1.0 - t)
    }

    /// Reise und Boss: Text, Fortschritt und der nachlaufende Verlust.
    fn bars(&mut self, travel: &str, boss: (&str, Option<f64>), dt: f64) {
        self.travel.step(travel, dt);
        let done = self.travel.text.matches('■').count() as f64 / 10.0;
        if self.travel.fade.gone() {
            self.travel_share = done;
        }
        self.travel_share += (done - self.travel_share) * (6.0 * dt).min(1.0);
        let gone = self.boss.fade.gone();
        self.boss.step(boss.0, dt);
        if let Some(share) = boss.1 {
            self.boss_share = share;
        }
        if gone {
            self.boss_trail.reset(self.boss_share);
        }
        self.boss_trail.step(self.boss_share, dt);
    }
}

/// Ob der Monarch bei `x` etwas bauen oder ausbauen kann: Preisschild, bezahlbarer Platz oder Hub-Ausbau an der Burg.
fn at_building_site(w: &World, x: f64, hub: bool, sv: &dyn SimView) -> bool {
    let close = |at: f64| (at - x).abs() < PRICE_TAG_RANGE_UNITS;
    (hub && close(w.castle.x)) || at_price_tag(w, x, sv) || w.sites.iter().any(|s| close(s.x) && sv.site_payable(w, s))
}

impl SeatState {
    /// Schreibt die Anzeige fort, nachdem `update` die Werte gelesen hat; `hub` = die Burg nimmt Münzen für den
    /// Ausbau.
    pub fn lean_step(
        &mut self,
        lang: &str,
        f: &Frame,
        (stage, w): (&Stage, &World),
        m: &Player,
        hub: bool,
        sv: &dyn SimView,
    ) {
        if self.loads {
            return self.lean_wait(lang, f, (stage, w));
        }
        if self.lean.run != Some(f.campaign.run) {
            self.lean = Lean::fresh(f);
        }
        let mut l = std::mem::take(&mut self.lean);
        let dial = turn(&w.cycle.phase, w.cycle.progress);
        (l.dark, l.dial) = (false, (dial, stirred(w)));
        let dt = l.tick(f);
        // Allein ist unter dem Balken Platz, in einer Hälfte liegen dort die Preisschilder
        let split = f.seats.len() > 1;
        l.make_room(split && (self.boss.ok || !l.boss.fade.gone()));
        l.times(lang, f, (stage, w), dt);
        l.night(lang, w, dt);
        l.report(lang, f, (stage, w), self.monarch);
        l.notes.step(dt);
        l.stocks(
            stock_of(Some(&w.stock)),
            at_building_site(w, m.x, hub, sv) || short_in_city(w, m.x),
            dt,
        );
        l.coins.step(m.gold, dt);
        l.medals.step(&self.slots, dt);
        l.saved.step(f.clock < self.saved_until, dt);
        let wish = Wish {
            action: (self.hint_kind, &self.hint_s),
            guide: (self.guide, &self.guide_s),
            profile: &self.profile,
        };
        l.tip.step(lang, &wish, dt);
        if self.menu.open {
            l.skills.step(true, dt);
        } else {
            l.skills = Fade::default();
        }
        let boss = self.boss.ok.then_some(self.boss.share);
        // Der Balken kommt erst, wenn die Mitte frei ist
        let blocked = split && !l.aside && !l.day.fade.gone() && l.boss.fade.gone();
        let name = if self.boss.ok && !blocked { &self.boss_s } else { "" };
        l.bars(&self.travel_s, (name, boss), dt);
        self.lean = l;
    }

    /// Hinter der dunklen Hälfte steht die Zeit: Was geschieht, kommt nach dem Aufgehen zur Sprache.
    fn lean_wait(&mut self, lang: &str, f: &Frame, at: (&Stage, &World)) {
        let same = self.lean.run == Some(f.campaign.run);
        if !self.lean.dark || !same {
            let notes = std::mem::take(&mut self.lean.notes);
            self.lean = Lean {
                dark: true,
                notes: if same { notes } else { Line::default() },
                ..Lean::fresh(f)
            };
        }
        self.lean.clock = f.clock;
        self.lean.report(lang, f, at, self.monarch);
    }

    /// Meldung an den Spieler (Ablehnung, Fehler); vor dem ersten Takt verfällt sie.
    pub fn lean_note(&mut self, text: &str) {
        if self.lean.run.is_some() {
            self.lean.notes.say(fit_banner(text, BANNER_MAX_CHARS), BANNER_SECONDS);
        }
    }
}

#[cfg(test)]
#[path = "lean_tests.rs"]
mod lean_tests;
