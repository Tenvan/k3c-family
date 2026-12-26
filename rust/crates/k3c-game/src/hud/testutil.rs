//! Hilfen der HUD-Tests (Go: `twoPlayers`, `keys1`, `pad` aus `overlay_test.go`; die Insel kommt mit RU10 aus
//! `sim.CreateIsland`, hier baut `two_players` die Welt von Hand).

#![allow(clippy::unimplemented)] // HudSession bedient nur learn, respec und Einstellungen

use std::cell::RefCell;
use std::path::Path;
use std::rc::Rc;

use k3c_platform::{Affine, Canvas, Filter, FontId, NullCanvas, Rect as PRect, TexId, Vertex};

use super::{Hud, HudDrawer};
use crate::art::{Config, Font, Library, Painted, load_font};
use crate::view::cell::{Cell, new_camera, rect};
use crate::view::frame::{Cue, CueKind, Frame, RouteIsland, Seat, Stage};
use crate::view::input::{Action, DeviceID, DeviceInput, DeviceKind, Input};
use crate::view::layer::{Drawer, Listener};
use crate::view::session::{Fehler, NewGame, SaveInfo, Session, WorldInfo};
use crate::view::settings::{Settings, default_settings};
use crate::view::simview::{CombatSpot, SimView, SpotState};
use k3c_data::biome::Biome;
use k3c_sim::economy::Economy;
use k3c_sim::state::{CycleInfo, Player, Site, SwitchState, SwitchTarget, World};

pub const KEYS1: DeviceID = DeviceID::new(DeviceKind::Keyboard, 0);
pub const PAD: DeviceID = DeviceID::new(DeviceKind::Gamepad, 0);

/// StubView liefert für jede Welt dieselbe, leere Wirtschaft (die Sim-Seite kommt mit RU15 und RU18).
pub struct StubView;

/// ShipView: wie `StubView`, aber das Schiff nimmt Münzen, bis sein Ausbau läuft (Laderaum, B-1434).
pub struct ShipView;

impl SimView for ShipView {
    fn site_payable(&self, _w: &World, s: &Site) -> bool {
        s.kind == "ship" && s.upgrade.is_empty()
    }
    fn economy_of(&self, w: &World) -> Economy {
        StubView.economy_of(w)
    }
    fn site_gold_left(&self, w: &World, s: &Site) -> (i64, bool) {
        StubView.site_gold_left(w, s)
    }
    fn site_needs_clearing(&self, w: &World, s: &Site) -> bool {
        StubView.site_needs_clearing(w, s)
    }
    fn shield_rack(&self, w: &World) -> (f64, i64, bool) {
        StubView.shield_rack(w)
    }
    fn combat_spots(&self, w: &World) -> Vec<CombatSpot> {
        StubView.combat_spots(w)
    }
    fn at_lair(&self, w: &World, p: &Player) -> bool {
        StubView.at_lair(w, p)
    }
    fn spot_near(&self, w: &World, s: &CombatSpot, p: &Player) -> bool {
        StubView.spot_near(w, s, p)
    }
    fn spot_state(&self, w: &World, s: &CombatSpot, p: &Player) -> SpotState {
        StubView.spot_state(w, s, p)
    }
}

impl SimView for StubView {
    fn economy_of(&self, _w: &World) -> Economy {
        Economy::default()
    }
    fn site_gold_left(&self, _w: &World, _s: &Site) -> (i64, bool) {
        (0, false)
    }
    fn site_payable(&self, _w: &World, _s: &Site) -> bool {
        false
    }
    fn site_needs_clearing(&self, _w: &World, _s: &Site) -> bool {
        false
    }
    fn shield_rack(&self, _w: &World) -> (f64, i64, bool) {
        (0.0, 0, false)
    }
    fn combat_spots(&self, _w: &World) -> Vec<CombatSpot> {
        Vec::new()
    }
    fn at_lair(&self, _w: &World, _p: &Player) -> bool {
        false
    }
    fn spot_near(&self, _w: &World, _s: &CombatSpot, _p: &Player) -> bool {
        false
    }
    fn spot_state(&self, _w: &World, _s: &CombatSpot, _p: &Player) -> SpotState {
        SpotState::default()
    }
}

/// hud ist ein HUD ohne Grafik (Go: `New(nil)`).
pub fn hud() -> Hud {
    Hud::new(None, Box::new(StubView))
}

/// painted_hud: wie `hud`, mit einer Bibliothek und (leerer) gemalter Grafik.
pub fn painted_hud() -> Hud {
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Dateien");
    lib.painted = Some(Rc::new(Painted::default()));
    Hud::new(Some(Rc::new(RefCell::new(lib))), Box::new(StubView))
}

/// font ist die Schrift des Spiels; fehlt ihre Datei, die eingebaute.
pub fn font() -> Font {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/schrift/k3c.ttf");
    load_font(&path, false).expect("Schrift")
}

/// Zeichenfläche, die Textur und Quelle jedes Sprites merkt.
#[derive(Default)]
pub struct Sprites(pub Vec<(TexId, PRect)>);

impl Canvas for Sprites {
    fn size(&self) -> (f32, f32) {
        (1920.0, 1080.0)
    }
    fn texture_with(&mut self, _: &[u8], _: u32, _: u32, _: Filter) -> TexId {
        TexId(0)
    }
    fn free_texture(&mut self, _: TexId) {}
    fn sprite(&mut self, t: TexId, src: PRect, _: PRect, _: [f32; 4]) {
        self.0.push((t, src));
    }
    fn sprite_tf(&mut self, t: TexId, src: PRect, _: Affine, _: [f32; 4]) {
        self.0.push((t, src));
    }
    fn mesh(&mut self, _: TexId, _: &[Vertex], _: &[u16]) {}
    fn rect(&mut self, _: PRect, _: [f32; 4]) {}
    fn stroke_rect(&mut self, _: PRect, _: f32, _: [f32; 4]) {}
    fn fill_circle(&mut self, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_circle(&mut self, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_line(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn fill_path(&mut self, _: &[[f32; 2]], _: [f32; 4]) {}
    fn text(&mut self, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn font(&mut self, _: &[u8]) -> Result<FontId, String> {
        Err("keine Schrift".to_string())
    }
    fn text_font(&mut self, _: FontId, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn text_width(&self, _: FontId, _: &str, _: f32) -> f32 {
        0.0
    }
}

/// two_players baut eine Insel mit zwei Monarchen und freien Skill-Punkten; Spieler 1 an der Tastatur, 2 am Pad.
pub fn two_players(points: i64) -> (World, Frame) {
    let w = World {
        biome: Biome {
            id: "forest".to_string(),
            name: "Wald".to_string(),
            primary_resource: "wood".to_string(),
            ..Default::default()
        },
        cycle: CycleInfo {
            phase: "day".to_string(),
            day: 1,
            seconds_left: 100.0,
            ..Default::default()
        },
        players: (0..2)
            .map(|i| Player {
                index: i,
                id: i + 1,
                x: 10.0 * i as f64,
                ..Default::default()
            })
            .collect(),
        skill_points: points,
        ..Default::default()
    };
    let seat = |player: i64, device: DeviceID| Seat {
        player,
        device,
        monarch: player,
        stage: 0,
        lost: false,
    };
    let mut f = Frame {
        stages: vec![Stage {
            index: 0,
            level: w.biome.id.clone(),
            ..Default::default()
        }],
        seats: vec![seat(0, KEYS1), seat(1, PAD)],
        settings: default_settings(),
        ..Default::default()
    };
    set_world(&mut f, &w);
    (w, f)
}

/// set_world zeigt dem Frame den aktuellen Stand der Welt (der Frame hält eine Kopie).
pub fn set_world(f: &mut Frame, w: &World) {
    f.stages[0].world = Some(Rc::new(w.clone()));
}

/// HudSession erfüllt `Session` für Overlay-Tests: Lernen und Respec werden mitgeschrieben (Go: `session`,
/// `settingsSession`), Einstellungen gelesen und geschrieben; der Rest ist unbenutzt (`unimplemented!`).
pub struct HudSession {
    /// mitgeschriebene Aufrufe: "learn <id>", "respec"
    pub sent: Vec<String>,
    /// Antwort auf `learn` und `respec`
    pub fail: Option<Fehler>,
    pub cur: Settings,
    /// Zahl der `set_settings`-Aufrufe
    pub sets: usize,
    /// mitgeschriebene Wahlen der Seekarte: "<Spieler>:<Insel>"
    pub picks: Vec<String>,
    /// Antwort auf `choose_island`
    pub choose_err: Option<Fehler>,
}

impl Default for HudSession {
    fn default() -> Self {
        Self {
            sent: Vec::new(),
            fail: None,
            cur: default_settings(),
            sets: 0,
            picks: Vec::new(),
            choose_err: None,
        }
    }
}

impl Session for HudSession {
    fn new_game(&mut self, _g: NewGame) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn continue_game(&mut self, _devices: &[DeviceID]) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn load(&mut self, _name: &str, _devices: &[DeviceID]) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn list(&mut self) -> Result<Vec<SaveInfo>, Fehler> {
        unimplemented!()
    }
    fn delete(&mut self, _name: &str) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn save(&mut self) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn close(&mut self) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn active(&self) -> bool {
        unimplemented!()
    }
    fn pause(&mut self, _on: bool) {
        unimplemented!()
    }
    fn join(&mut self, _d: DeviceID) -> Result<i64, Fehler> {
        unimplemented!()
    }
    fn leave(&mut self, _player: i64) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn rebind(&mut self, _player: i64, _d: DeviceID) -> Result<(), Fehler> {
        unimplemented!()
    }
    fn learn(&mut self, _player: i64, skill: &str) -> Result<(), Fehler> {
        self.sent.push(format!("learn {skill}"));
        self.fail.clone().map_or(Ok(()), Err)
    }
    fn respec(&mut self, _player: i64) -> Result<(), Fehler> {
        self.sent.push("respec".to_string());
        self.fail.clone().map_or(Ok(()), Err)
    }
    fn choose_island(&mut self, player: i64, island: &str) -> Result<(), Fehler> {
        self.picks.push(format!("{player}:{island}"));
        self.choose_err.clone().map_or(Ok(()), Err)
    }
    fn set_settings(&mut self, s: Settings) -> Result<(), Fehler> {
        self.cur = s.normalized();
        self.sets += 1;
        Ok(())
    }
    fn settings(&self) -> Settings {
        self.cur.clone()
    }
    fn seats(&self) -> Vec<Seat> {
        unimplemented!()
    }
    fn world_list(&self) -> Vec<WorldInfo> {
        unimplemented!()
    }
    fn world(&self) -> String {
        unimplemented!()
    }
}

/// input baut die Eingabe der Tastatur (`a`) und des Pads (`b`) für ein Update (Go: `input`).
pub fn input(a: &[Action], b: &[Action]) -> Input {
    let dev = |device, actions: &[Action]| DeviceInput {
        device,
        actions: actions.to_vec(),
        ..DeviceInput::default()
    };
    Input {
        devices: vec![dev(KEYS1, a), dev(PAD, b)],
    }
}

/// has_cue meldet, ob unter `cues` einer der Art `k` für Spieler `p` ist.
pub fn has_cue(cues: &[Cue], k: CueKind, p: i64) -> bool {
    cues.iter().any(|c| c.kind == k && c.player == p)
}

/// sea_route: Welt mit Etappen: a (1), b und c (2), d (3); abgelegt wird von a, Ziele sind b und c (Go: `seaRoute`).
pub fn sea_route() -> Vec<RouteIsland> {
    let isl = |id: &str, etappe| RouteIsland {
        id: id.to_string(),
        name: id.to_uppercase(),
        etappe,
        ..RouteIsland::default()
    };
    vec![isl("a", 1), isl("b", 2), isl("c", 2), isl("d", 3)]
}

/// open_switch: offener Wechselpunkt mit Wahl `choice`; die Simulation nennt die aktuelle Insel a (Go: `openSwitch`).
pub fn open_switch(choice: &str) -> SwitchState {
    let target = |id: &str| SwitchTarget {
        id: id.to_string(),
        name: id.to_uppercase(),
        etappe: 2,
    };
    SwitchState {
        open: true,
        choice: choice.to_string(),
        completed: vec!["a".to_string()],
        targets: vec![target("b"), target("c")],
        ..SwitchState::default()
    }
}

/// sea_world: zwei Monarchen am Schiff (Spieler 0 Tastatur, 1 Pad), Frame mit Route (Go: `seaWorld`). Nach jeder Änderung
/// der Welt `set_world` aufrufen.
pub fn sea_world() -> (World, Frame) {
    let (mut w, mut f) = two_players(0);
    w.sites.push(Site {
        kind: "ship".to_string(),
        x: 50.0,
        ..Site::default()
    });
    (w.players[0].x, w.players[1].x) = (50.0, 51.0); // Steg-Radius 3 (data/hub.json)
    f.route = sea_route();
    set_world(&mut f, &w);
    (w, f)
}

/// pay_input: Eingabe beider Spieler mit gehaltener Bezahl-Taste (`pay1`, `pay2`) und den Flanken `a`, `b`.
pub fn pay_input(pay1: bool, pay2: bool, a: &[Action], b: &[Action]) -> Input {
    let mut inp = input(a, b);
    inp.devices[0].command.pay = pay1;
    inp.devices[1].command.pay = pay2;
    inp
}

/// Zwei Hälften übereinander, je Spieler eine.
pub fn cells() -> [Cell; 2] {
    std::array::from_fn(|i| {
        let r = rect(0, 360 * i as i64, 1280, 360 * (i as i64 + 1));
        Cell {
            index: i as i64,
            player: i as i64,
            rect: r,
            camera: new_camera(r, 0.0, 1.0),
        }
    })
}

/// library lädt die Schrift ohne Sheets (None, wenn die Schrift fehlt).
pub fn library() -> Option<Rc<RefCell<Library>>> {
    let cfg = Config {
        font_path: Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/schrift/k3c.ttf"),
        strict_font: true,
        ..Config::default()
    };
    Library::new(cfg).ok().map(|l| Rc::new(RefCell::new(l)))
}

/// Lauscht einmal und zeichnet beide Hälften.
pub fn draw_both(d: &mut HudDrawer, f: &Frame, c: &mut NullCanvas) {
    d.listen(f);
    for cell in &cells() {
        d.draw(c, f, cell);
    }
}
