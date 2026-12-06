//! Port von `native/k3c-game/hud/kampf.go`: Kampf-Anzeige (Spiegel von src/scenes/kampfAnzeige.ts, K5.1, B-132):
//! Boss-Leiste und laufende Nacht-Events aus dem Zustand der Stufe. Der Warnkreis vor dem Flächenschlag liegt in der
//! Welt (Paket `fx`).

use k3c_sim::state::{ActiveEvent, Enemy, Merchant};

use super::data::{boss_names, boss_names_en, end_boss_phases};
use super::texts::{name_of, tf, tr};
use super::values::{SEP, format_time};

/// BossView ist die Leiste eines Bosses: Anteil HP/Maximum, Name und Phase („Phase 2 von 3“, beim Miniboss leer).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct BossView {
    pub ok: bool,
    pub id: i64,
    pub share: f64,
    pub name: String,
    pub phase: String,
}

/// boss_bar wählt den Endboss, sonst den ersten Boss; ohne Boss `ok` false.
pub fn boss_bar(lang: &str, enemies: &[Enemy]) -> BossView {
    let mut boss: Option<&Enemy> = None;
    for e in enemies.iter().filter(|e| e.boss) {
        if end_boss_phases().contains_key(&e.kind) {
            boss = Some(e);
            break;
        }
        if boss.is_none() {
            boss = Some(e);
        }
    }
    let Some(boss) = boss else {
        return BossView::default();
    };
    let share = if boss.max_hp > 0.0 {
        (boss.hp / boss.max_hp).clamp(0.0, 1.0)
    } else {
        0.0
    };
    BossView {
        ok: true,
        id: boss.id,
        share,
        name: boss_display_name(lang, &boss.kind),
        phase: phase_text(lang, &boss.kind, boss.phase),
    }
}

/// boss_display_name ist der Name eines Bosses aus data/bosses.json (B-993, B-1323): Englisch nimmt `nameEn`, sonst und
/// ohne englischen Namen gilt der deutsche. Ohne Eintrag bleibt die Id.
pub fn boss_display_name(lang: &str, kind: &str) -> String {
    if lang == "en"
        && let Some(n) = boss_names_en().get(kind)
    {
        return n.clone();
    }
    boss_names().get(kind).map_or(kind, String::as_str).to_string()
}

/// phase_text ist „Phase n von m“ eines Endbosses; Miniboss oder ohne Phase "".
pub fn phase_text(lang: &str, kind: &str, phase: i64) -> String {
    let Some(&of) = end_boss_phases().get(kind) else {
        return String::new();
    };
    if phase <= 0 {
        return String::new();
    }
    tf(lang, "boss.phase", &[("n", phase.into()), ("of", of.into())])
}

/// boss_title ist die Zeile über der Leiste: Name und Phase.
pub fn boss_title(b: &BossView) -> String {
    if b.phase.is_empty() {
        return b.name.clone();
    }
    format!("{}{SEP}{}", b.name, b.phase)
}

/// Zahl der Events, die der Schlüssel höchstens trägt.
pub const EVENTS_MAX: usize = 3;

/// EventsKey: laufende und angekündigte Events mit Restzeit in ganzen Sekunden (Zeitraffer eingerechnet) und
/// Händler-Überfall.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct EventsKey {
    pub lang: String,
    pub ids: [String; EVENTS_MAX],
    pub left: [i64; EVENTS_MAX],
    /// Dämmerungs-Ankündigung (B-995): `left` ist die Zeit bis zur Nacht
    pub soon: [bool; EVENTS_MAX],
    pub n: usize,
    pub raid: bool,
    /// Welt-Namen der Gegner der kommenden Nacht (`foes::night_foes`, B-1320), leer = keine Zeile
    pub foes: String,
}

impl EventsKey {
    /// with_dusk hängt die Welt-Events der kommenden Nacht an (`World::dusk_events`, B-995).
    pub fn with_dusk(mut self, events: &[ActiveEvent], speed: f64) -> EventsKey {
        self.push(events, speed, true);
        self
    }

    /// with_foes hängt die Zeile mit den Welt-Namen der Gegner an (B-1320).
    pub fn with_foes(mut self, names: String) -> EventsKey {
        self.foes = names;
        self
    }

    /// push nimmt Events auf, bis `EVENTS_MAX` erreicht ist.
    fn push(&mut self, events: &[ActiveEvent], speed: f64, soon: bool) {
        let speed = if speed <= 0.0 { 1.0 } else { speed };
        for e in events.iter().take(EVENTS_MAX - self.n) {
            self.ids[self.n].clone_from(&e.id);
            self.left[self.n] = (e.seconds_left / speed).ceil().max(0.0) as i64;
            self.soon[self.n] = soon;
            self.n += 1;
        }
    }
}

/// new_events_key liest höchstens drei laufende Events.
pub fn new_events_key(lang: &str, events: &[ActiveEvent], speed: f64, m: Option<&Merchant>) -> EventsKey {
    let mut k = EventsKey {
        lang: lang.to_string(),
        raid: m.is_some_and(|m| m.raid),
        ..EventsKey::default()
    };
    k.push(events, speed, false);
    k
}

/// event_banner ist eine Zeile je Event mit Restzeit (angekündigte mit „Heute Nacht“), der Händler-Überfall ohne
/// Restzeit, darunter die Gegner-Namen der Welt; ohne Event und Namen "".
pub fn event_banner(k: &EventsKey) -> String {
    let mut lines: Vec<String> = (0..k.n)
        .map(|i| {
            tf(
                &k.lang,
                if k.soon[i] { "event.soon" } else { "event.timed" },
                &[
                    ("name", name_of(&k.lang, "event", &k.ids[i], &k.ids[i]).into()),
                    ("left", format_time(k.left[i] as f64).into()),
                ],
            )
        })
        .collect();
    if k.raid {
        lines.push(tr(&k.lang, "event.merchantRaid").to_string());
    }
    if !k.foes.is_empty() {
        lines.push(tf(&k.lang, "event.foes", &[("names", k.foes.as_str().into())]));
    }
    lines.join("\n")
}
