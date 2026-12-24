//! Port von `native/k3c-game/fx/fx.go` (Teil `stageFx`): die laufenden Effekte und Status-Markierungen einer Stufe.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_sim::state::{Event as SimEvent, World};

use super::effects::{
    Effect, FLASH_MIN_GAP, Kind, MAX_LIVE_PIECES, RING_PX, UNIT_PX, cargo_full_for, coin_loss_for, config, damage_for,
    effect_for, num_of, str_of,
};
use super::looks::skill_look;
use super::painted_leaves::{body_px, dress};
use super::painted_shots::Flights;
use super::slams::{self, Running, Watch};
use super::spells::Spells;
use super::status::{AuraCache, Mark};
use crate::art::Painted;
use crate::art::flashes::Flashes;
use crate::art::spelltime::Seen;
use crate::view::frame::{Event, Frame};

/// `StageFx` sind die laufenden Effekte und Status-Markierungen einer Stufe.
#[derive(Debug)]
pub struct StageFx {
    pub index: i64,
    pub effects: Vec<Effect>,
    pub pieces: i64,
    pub spots: BTreeMap<String, f64>,
    pub marks: Vec<Mark>,
    /// Blitz-Kontingent, in gemalten Stufen mit den Todesblitzen der Gegner geteilt
    pub flashes: Flashes,
    /// Optionen › Blitze aus (Settings.FlashesOff, B-809): keine Blitz-Effekte
    pub no_flash: bool,
    pub auras: AuraCache,
    /// Gemalte Grafik der Stufe (`None`: Papierschnitt)
    pub painted: Option<Rc<Painted>>,
    /// Wo die Geschosse der gemalten Stufe begannen
    pub flights: Flights,
    /// Laufende Zauber der gemalten Stufe
    pub spells: Spells,
    /// Laufende Flächenschläge der gemalten Stufe
    pub slams: Vec<Running>,
    watch: Watch,
    /// Ausbaustufe je Platz im letzten Bild: Das Ereignis `upgraded` nennt keinen Ort
    levels: Vec<(i64, i64)>,
    /// Ort des letzten Treffers in diesem Takt (Ziel eines Rückenstichs)
    aim: Option<f64>,
    /// Die Welt, die diese Stufe zuletzt zeigte
    seen: Option<Seen>,
}

impl StageFx {
    pub fn new(index: i64) -> StageFx {
        StageFx {
            index,
            effects: Vec::new(),
            pieces: 0,
            spots: BTreeMap::new(),
            marks: Vec::new(),
            flashes: Flashes::default(),
            no_flash: false,
            auras: AuraCache::default(),
            painted: None,
            flights: Flights::default(),
            spells: Spells::default(),
            slams: Vec::new(),
            watch: Watch::default(),
            levels: Vec::new(),
            aim: None,
            seen: None,
        }
    }

    /// Vergisst alles, was läuft (die Stufe zeigt eine andere Welt oder war eine Weile fort).
    pub fn clear(&mut self) {
        self.effects.clear();
        self.pieces = 0;
        self.spells = Spells::default();
        self.slams.clear();
        self.watch = Watch::default();
        self.flights = Flights::default();
        self.levels.clear(); // der alte Stand sagt nichts über Ausbauten
    }

    /// Räumt auf, wenn die Stufe eine andere Welt zeigt: geladen, neu begonnen, Filmschnitt oder Menü. `true` = andere Welt.
    pub fn enter(&mut self, w: &World, f: &Frame) -> bool {
        let Some(s) = &mut self.seen else {
            self.seen = Some(Seen::of(w, f));
            return false;
        };
        let other = s.changed(w, f);
        if other {
            self.clear();
        }
        other
    }

    /// Ob jetzt etwas aufblitzen darf: gemalt aus dem gemeinsamen Kontingent, im Papierschnitt nach dessen eigener Grenze.
    fn may_flash(&self, now: f64) -> bool {
        let (list, stage) = (&self.flashes, self.index);
        !self.no_flash
            && if self.painted.is_some() {
                list.join(stage, now)
            } else {
                list.claim(stage, now, FLASH_MIN_GAP)
            }
    }

    /// `expire` lässt abgelaufene Effekte fallen.
    pub fn expire(&mut self, now: f64) {
        let mut keep = std::mem::take(&mut self.effects);
        keep.retain(|e| now - e.start < e.look.duration && now >= e.start - e.wait);
        self.pieces = keep.iter().filter(|e| !e.waits()).map(Effect::pieces).sum();
        self.effects = keep;
        slams::expire(&mut self.slams, now);
    }

    /// `event` legt die Effekte eines Ereignisses an: Zuordnung aus `effect_for`, dazu Schadenszahl und Skill-Wirkung.
    pub fn event(&mut self, lang: &str, e: &Event, w: &World, now: f64) {
        let typ = match e.type_() {
            // Ein Ausbau ist gemalt ein fertiger Bau; der Papierschnitt zeigt dafür nichts
            "upgraded" if self.painted.is_some() => "built",
            t => t,
        };
        let px = |index: i64| match w.players.iter().find(|p| p.index == index) {
            Some(p) => (p.x, true),
            None => (0.0, false),
        };
        // Gemalt sitzt ein Treffer auf der Körpermitte seines Ziels
        let hit = self.painted.is_some() && typ == "hit";
        let body = hit.then(|| body_px(&str_of(&e.data, "target")));
        let (mut fx, ok) = effect_for(lang, &e.data, typ, &px, &mut self.spots);
        fx.y = body.unwrap_or(fx.y);
        if e.type_() == "upgraded" {
            fx.x = self.raised(&e.data, w).unwrap_or(fx.x);
        }
        // Was ein Zauber trifft, zeigt sich erst mit seinem Einschlag
        let foe = typ == "kill" || hit && str_of(&e.data, "target") == "enemy";
        let wait = if self.painted.is_some() && foe {
            self.spells.wait(fx.x, now)
        } else {
            0.0
        };
        if foe && hit {
            self.aim = Some(fx.x);
        }
        fx.wait = wait;
        if ok {
            self.spawn(fx, now);
        }
        match typ {
            "hit" => self.damage(&e.data, (body, wait), now),
            "cargoFull" => {
                let (fx, ok) = cargo_full_for(lang, &e.data, w);
                if ok {
                    self.spawn(fx, now);
                }
            }
            "skillCast" => self.skill(&e.data, w, now),
            "strike" | "bossSpawned" | "bossPhase" if self.painted.is_some() => {
                let slam = self.watch.slam(e, w, now);
                self.slams.extend(slam.map(|slam| Running { slam, at: now }));
            }
            _ => {}
        }
    }

    /// Schadenszahl (gemalt: Splitter) und Münzschauer eines Treffers; `body` = Höhe am Körper, `wait` = Verzögerung.
    fn damage(&mut self, d: &SimEvent, (body, wait): (Option<f64>, f64), now: f64) {
        let (mut fx, ok) = damage_for(d);
        (fx.y, fx.wait) = (body.unwrap_or(fx.y), wait);
        if ok {
            self.spawn(fx, now);
        }
        let (fx, ok) = coin_loss_for(d);
        // Schadenszahl hat Vorrang
        if ok && self.pieces + fx.pieces() < MAX_LIVE_PIECES {
            self.spawn(fx, now);
        }
    }

    /// Gewirkte Fertigkeit: gemalter Zauber, ohne Blatt der Lichtschein bzw. Ring am Wirkort.
    fn skill(&mut self, d: &SimEvent, w: &World, now: f64) {
        let art = self.painted.clone();
        if art.is_some_and(|a| self.spells.cast(d, w, &a, now, self.aim)) {
            return;
        }
        let (fx, ok) = cast_for(d);
        if ok {
            self.spawn(fx, now);
        }
    }

    /// Vor den Ereignissen eines Bilds: nur in gemalten Stufen.
    pub fn prepare<'a>(&mut self, events: impl Iterator<Item = &'a Event>, now: f64) {
        self.aim = None;
        if self.painted.is_none() {
            return;
        }
        let mut spells = std::mem::take(&mut self.spells);
        spells.prepare(events.map(|e| &e.data), now);
        spells.flash(now, self.no_flash, &|| self.may_flash(now));
        self.spells = spells;
        self.land(now);
    }

    /// Zeigt, was mit seinem Zauber gerade einschlägt. Ein Treffer blitzt nur mit, wenn der Einschlag es darf; für mehr als
    /// `MAX_LIVE_PIECES` Teile ist auch jetzt kein Platz.
    fn land(&mut self, now: f64) {
        let mut list = std::mem::take(&mut self.effects);
        list.retain_mut(|e| {
            if !e.waits() || now < e.start {
                return true;
            }
            e.wait = 0.0;
            let room = self.pieces + e.pieces() <= MAX_LIVE_PIECES;
            let shown = room && (!config(e.kind).flash || self.may_flash(now));
            self.pieces += if shown { e.pieces() } else { 0 };
            shown
        });
        self.effects = list;
    }

    /// Nach den Ereignissen: Zauber altern, Ausbaustufen merken.
    pub fn settle(&mut self, w: &World, now: f64) {
        let Some(art) = self.painted.clone() else {
            return;
        };
        let mut spells = std::mem::take(&mut self.spells);
        spells.update(w, &art, now, &|| self.may_flash(now));
        self.spells = spells;
        self.levels.clear();
        self.levels.extend(w.sites.iter().map(|s| (s.id, s.level)));
    }

    /// Ort des Platzes, dessen Ausbau das Ereignis meldet: Seine Stufe ist seit dem letzten Bild gestiegen. Jeder Platz
    /// zählt einmal, damit zwei gleichzeitig fertige Mauern beide stauben.
    fn raised(&mut self, d: &SimEvent, w: &World) -> Option<f64> {
        let kind = str_of(d, "kind");
        let up = |s: &&k3c_sim::state::Site| {
            s.kind == kind && self.levels.iter().any(|(id, level)| *id == s.id && *level < s.level)
        };
        let (id, level, x) = w.sites.iter().find(up).map(|s| (s.id, s.level, s.x))?;
        if let Some(l) = self.levels.iter_mut().find(|l| l.0 == id) {
            l.1 = level;
        }
        Some(x)
    }

    /// `spawn` hängt einen Effekt an: höchstens `MAX_LIVE_PIECES` Teile (wartende zählen für sich), Blitze höchstens 3 je
    /// Sekunde (abgeschaltet keine; ein wartender Treffer fragt erst beim Einschlag, `land`), derselbe Text an derselben Stelle nur einmal (ein gehaltener Skill meldet castFailed je Takt).
    pub fn spawn(&mut self, mut e: Effect, now: f64) {
        e.start = now + e.wait;
        if let Some(art) = &self.painted {
            let Some(painted) = dress(e, art, &self.effects) else {
                return;
            };
            e = painted;
        }
        let late = e.waits();
        let used = if late {
            let waiting = self.effects.iter().filter(|o| o.waits());
            waiting.map(Effect::pieces).sum()
        } else {
            self.pieces
        };
        if used + e.pieces() > MAX_LIVE_PIECES {
            return;
        }
        if !e.text.is_empty() && e.kind == Kind::NoTarget {
            for o in &self.effects {
                if o.text == e.text && o.x - e.x < 1.0 && e.x - o.x < 1.0 {
                    return;
                }
            }
        }
        if config(e.kind).flash && (self.no_flash || !late && !self.may_flash(now)) {
            return;
        }
        if !late {
            self.pieces += e.pieces();
        }
        self.effects.push(e);
    }
}

/// `cast_for` ist der Ring eines gewirkten Skills am Wirkort, ein Flächenzauber mit dem Radius des Skills.
pub fn cast_for(d: &SimEvent) -> (Effect, bool) {
    let l = skill_look(&str_of(d, "skill"));
    let (x, has_x) = num_of(d, "x");
    let Some(mut l) = l.filter(|_| has_x) else {
        return (Effect::none(), false);
    };
    let (r, _) = num_of(d, "radius");
    if r > 0.0 {
        l.radius = r * UNIT_PX;
    }
    let mut e = Effect::new(Kind::Skill, x, RING_PX);
    e.look = l;
    (e, true)
}
