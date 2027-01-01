//! Port von `native/k3c-game/hud/state.go`: Zustand je Spieler, einmal je Frame fortgeschrieben (`listen`): Texte (nur bei
//! geändertem Schlüssel neu), Meldungen, „gesichert“, Hinweise, Radar und Vorrat. `draw` liest nur.

use super::Hud;
use super::banner::{event_text, fall_text, str_of};
use super::hints::{GuideHint, GuideId, GuideSeen, HintKey, HintKind, action_hint, guide_keys, hint_text, step_guide};
use super::icons::{StockPart, stock_parts};
use super::kampf::{BossView, boss_bar, boss_title};
use super::keyline::KeyLine;
use super::radar::{RadarMarker, radar_markers};
use super::seekarte::SeaView;
use super::skillmenu::{MenuEntry, MenuState, SlotView, slot_views};
use super::skillpage::SkillPage;
use super::skilltext::MenuKey;
use super::story::StoryQueue;
use super::texts::tr;
use super::values::*;
use crate::view::MAX_PLAYERS;
use crate::view::frame::{CueKind, Event, Frame, Seat, Stage};
use crate::view::settings::Settings;
use crate::view::simview::SimView;
use k3c_sim::skills::SLOTS;
use k3c_sim::state::purse::purse_max_of;
use k3c_sim::state::{Player, World};

/// SAVED_SECONDS: so lange steht nach dem Speichern „gesichert“ (B-186).
pub const SAVED_SECONDS: f64 = 2.0;

/// SeatState ist alles, was das HUD für einen Spieler (`Seat::player`) zeichnet.
#[derive(Debug, Default)]
pub struct SeatState {
    pub active: bool,
    pub monarch: i64,
    pub stage: i64,
    /// Eingabe-Profil des Geräts (`Settings::profile_of`, B-894)
    pub profile: String,
    pub x: f64,
    pub width_units: f64,
    pub gold_s: String,
    pub travel_s: String,
    pub hint_s: String,
    pub guide_s: String,
    pub boss: BossView,
    pub boss_s: String,
    pub guide: GuideHint,
    /// Geschichtszeile (story.go, B-974)
    pub story: StoryQueue,
    pub saved_until: f64,
    pub radar: Vec<RadarMarker>,

    pub m_gold: Memo<GoldKey>,
    /// Vorrat im Bild (`icons.rs`), gebaut aus `stock_k`
    pub parts: Vec<StockPart>,
    pub stock_k: StockKey,
    pub m_travel: Memo<TravelKey>,
    pub m_hint: Memo<super::hints::HintKey>,
    pub m_boss: Memo<BossView>,

    pub menu: MenuState,
    pub gate: super::gatemap::GateMenu,
    pub entries: Vec<MenuEntry>,
    /// Schlüssel, aus dem Fußzeile und Seite gebaut sind (Go: `mMenu`)
    pub m_menu: Option<MenuKey>,
    /// Fußzeile der Skill-Seite
    pub menu_line: KeyLine,
    /// Texte der Skill-Seite (`drawskills.rs`)
    pub page: SkillPage,
    pub slots: [SlotView; SLOTS],
    /// Seekarte am Hafen (seekarte.go)
    pub sea: SeaView,
    /// Die Hälfte des Spielers ist dunkel (`Frame::dark`) oder ihre gemalte Ebene lädt noch (`Library::loads`)
    pub loads: bool,
    /// Tafel am Schild (B-1432)
    pub board: super::boardstate::BoardState,
    /// was gerade im Bild steht
    pub lean: super::lean::Lean,
    pub hint_kind: HintKind,
}

/// put schreibt s nach dst, ohne zu allozieren, wenn der Text gleich bleibt.
pub(super) fn put(dst: &mut String, s: &str) {
    if dst != s {
        dst.clear();
        dst.push_str(s);
    }
}

/// guide_bits liest die Bitmaske der Einstellungen (Go: `guideSeen(int)` schneidet auf 8 Bit).
fn guide_bits(v: i64) -> GuideSeen {
    GuideSeen(v as u8)
}

impl Hud {
    /// Go: `(*hud).Listen`: schreibt den Zustand aller Spieler des Frames fort (`Listener`).
    pub fn listen(&mut self, f: &Frame) {
        self.paint.outline.sweep();
        let lang_only = Settings {
            language: f.settings.language.clone(),
            ..Settings::default()
        };
        self.lang = lang_only.normalized().language;
        // Pause zeigt das Pause-Menü (menu), kein eigenes Band
        self.cells = f.seats.len().min(MAX_PLAYERS);
        self.guide = !f.settings.guide_off;
        self.seen = GuideSeen(guide_bits(f.settings.guide_seen).0 | self.pending.0);
        self.cues(f);
        let mut seen = [false; MAX_PLAYERS];
        for s in &f.seats {
            if s.player < 0 || s.player as usize >= MAX_PLAYERS {
                continue;
            }
            let p = s.player as usize;
            seen[p] = true;
            let level = f.stage(s.stage).map(|st| st.level.as_str());
            self.seats[p].loads = f.dark[p] || level.is_some_and(|l| self.loads(l));
            let at = f
                .stage(s.stage)
                .and_then(|st| st.world.as_deref())
                .zip(f.monarch(s.player));
            if let Some(at) = at {
                let from = (self.boards.as_ref(), self.view.as_ref());
                self.seats[p].board.hear(f, s.stage, s.monarch);
                self.seats[p].board.listen(&self.lang, at, (s.stage, f.clock), from);
            }
            self.seats[p].update(&self.lang, self.guide, &mut self.seen, self.view.as_ref(), f, s);
        }
        for (p, st) in self.seats.iter_mut().enumerate() {
            if !seen[p] {
                st.active = false;
                st.menu = MenuState::default();
                st.sea = SeaView::default();
            }
        }
        self.story(f);
        self.chart_listen(f);
        self.pending = GuideSeen(self.seen.0 & !guide_bits(f.settings.guide_seen).0);
    }

    /// cues: gespeichert setzt „gesichert“, Fehler und Ablehnungen kommen als Meldung (Spieler -1: an alle).
    fn cues(&mut self, f: &Frame) {
        for c in &f.cues {
            for (p, st) in self.seats.iter_mut().enumerate() {
                let mine = c.player < 0 || c.player == p as i64;
                match c.kind {
                    CueKind::Saved => st.saved_until = f.clock + SAVED_SECONDS,
                    k if is_report(k) && mine && !c.text.is_empty() => {
                        st.lean_note(&c.text);
                    }
                    _ => {}
                }
            }
        }
    }
}

/// is_report: Ablehnung, fehlgeschlagenes Speichern und Fehler kommen als Meldung.
fn is_report(k: CueKind) -> bool {
    matches!(k, CueKind::Denied | CueKind::SaveFailed | CueKind::Error)
}

impl SeatState {
    /// update liest den Platz s aus dem Frame.
    pub fn update(&mut self, lang: &str, guide: bool, seen: &mut GuideSeen, sv: &dyn SimView, f: &Frame, s: &Seat) {
        let found = f
            .stage(s.stage)
            .and_then(|stage| stage.world.as_deref().map(|w| (stage, w)))
            .zip(f.monarch(s.player));
        let Some(((stage, w), m)) = found else {
            self.active = false;
            self.menu = MenuState::default();
            self.sea = SeaView::default();
            return;
        };
        self.active = true;
        self.monarch = m.index;
        self.stage = s.stage;
        self.x = m.x;
        self.profile = f.settings.profile_of(s.device).to_string();
        let e = sv.economy_of(w);
        self.card(lang, w, m);
        self.world(lang, w, e.stock_max);
        self.hints(lang, w, m, guide, seen, sv);
        radar_markers(&mut self.radar, w, m.index);
        self.width_units = w.width_units;
        self.skills(lang, w, m);
        let hub = e
            .hub_upgrade
            .as_ref()
            .is_some_and(|u| u.state.is_empty() && u.gold > u.paid);
        self.lean_step(lang, f, (stage, w), m, hub, sv);
        self.sea
            .refresh_with(lang, &self.profile, w.island_switch.as_ref(), &f.route, &f.chronicle);
    }

    /// card: Gold und Skill-Slots. Die Münz-Obergrenze kommt vom Spieler (`purse_max_of`, B-922), nicht aus der
    /// Insel-Wirtschaft.
    fn card(&mut self, lang: &str, w: &World, m: &Player) {
        let mut purse = purse_max_of(w, m, w.island_ref_view().as_ref()); // Go: `w.island` (B-1125)
        if purse <= 0 {
            purse = super::data::purse_max_gold();
        }
        let k = GoldKey {
            lang: lang.to_string(),
            gold: m.gold,
            max: purse,
        };
        put(&mut self.gold_s, self.m_gold.get(k, gold_text));
        self.slots = slot_views(&m.slots, &m.cooldowns);
    }

    /// world: Vorrat, Reise und Boss der Stufe.
    fn world(&mut self, lang: &str, w: &World, stock_max: i64) {
        let sk = StockKey {
            primary: w.biome.primary_resource.clone(),
            stock: stock_of(Some(&w.stock)),
            max: stock_max,
        };
        if self.stock_k != sk {
            stock_parts(&mut self.parts, &sk);
            self.stock_k = sk;
        }
        put(
            &mut self.travel_s,
            self.m_travel.get(new_travel_key(lang, w.travel.as_ref()), travel_text),
        );
        self.boss = boss_bar(lang, &w.enemies, self.x);
        put(&mut self.boss_s, self.m_boss.get(self.boss.clone(), boss_title));
    }

    /// hints: Aktions-Hinweis über dem Monarchen und Hinweis der geführten ersten Nacht (nur mit Anleitung an, B-809).
    fn hints(&mut self, lang: &str, w: &World, m: &Player, guide: bool, seen: &mut GuideSeen, sv: &dyn SimView) {
        let mut hint = action_hint(lang, w, m, sv);
        // Die offene Seekarte braucht keinen Hinweis darunter; die Hub-Stufe nennt die Tafel schon selbst
        if (self.sea.manual && self.sea.open) || (hint.kind == HintKind::NeedsHub && self.board.shows()) {
            hint = HintKey {
                lang: lang.to_string(),
                ..HintKey::default()
            };
        }
        self.hint_kind = hint.kind;
        put(&mut self.hint_s, self.m_hint.get(hint, hint_text));
        self.guide = if guide {
            step_guide(self.guide, w, m.x, m.crown.is_some(), seen)
        } else {
            GuideHint::default()
        };
        self.guide_s.clear();
        if self.guide.id != GuideId::None {
            self.guide_s.push_str(tr(lang, guide_keys(self.guide.id)));
        }
    }
}

/// note_text ist die Meldung zum Ereignis `e` der Stufe für den König `monarch` ("" = keine).
pub(super) fn note_text(lang: &str, f: &Frame, (stage, w): (&Stage, &World), e: &Event, monarch: i64) -> String {
    // Der Kronenraub steht in jeder Ebene mit König, `gameOver` nur in der des Raubs
    let ends = |e: &Event| matches!(e.type_(), "gameOver" | "crownStolen");
    let over = || f.events_of(stage.index).any(ends);
    match e.type_() {
        "castleFallen" if over() => tr(lang, "ev.castleFallenLost").to_string(),
        "castleFallen" if e.data.contains_key("biome") => fall_text(lang, &e.data, monarch),
        // B-995: die Zusatzgruppe des Überfalls, nur wo er in der Stufe wirkt
        "eventStarted" if str_of(&e.data, "event") == "raid" && w.night_events.iter().any(|n| n.id == "raid") => {
            tr(lang, "ev.raidArrived").to_string()
        }
        _ => event_text(lang, e),
    }
}
