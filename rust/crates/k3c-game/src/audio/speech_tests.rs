//! B-1572: Der Erzähler verstummt mit seinem Film, und nie sprechen zwei Sätze zugleich.

use std::cell::{Cell, RefCell};
use std::rc::Rc;
use std::sync::Arc;

use crate::audio::mix::Planner;
use crate::audio::output::{Device, Output};
use crate::audio::register::Register;
use crate::audio::store::IDLE_TICKS;
use crate::audio::testutil::{FakePlayer, FakeState, fake_device, real_register, settle};
use crate::audio::voice::all;
use crate::view::frame::{Frame, Scenery};
use crate::view::settings::default_settings;

/// Planer und Gerät mit zwei Sätzen auf der Platte.
struct Stage {
    plan: Planner,
    out: Device,
    st: Rc<RefCell<FakeState>>,
    lines: [&'static str; 2],
}

fn stage(name: &str) -> Stage {
    let two: Vec<_> = all().take(2).collect();
    let reg = Register::default();
    let st: Rc<RefCell<FakeState>> = Rc::default();
    let out = fake_device(name, reg.clone(), &st, &Rc::new(Cell::new(0)));
    for v in &two {
        let file = out.dir.join(v.2);
        std::fs::create_dir_all(file.parent().expect("Ordner")).expect("Ordner");
        std::fs::write(file, v.0).expect("Satz");
    }
    Stage {
        plan: Planner::new(Arc::new(reg)),
        out,
        st,
        lines: [two[0].0, two[1].0],
    }
}

impl Stage {
    /// Ein Takt, in dem der Film `said` spricht; liefert die klingenden Stimmen.
    fn tick(&mut self, said: Option<&'static str>) -> Vec<FakePlayer> {
        let f = Frame {
            settings: default_settings(),
            voice: said,
            scenery: Scenery::Film,
            ..Frame::default()
        };
        self.out.apply(self.plan.plan(&f));
        if self.out.ctx.is_some() {
            settle(&mut self.out);
        }
        self.st
            .borrow()
            .players
            .iter()
            .filter(|p| p.is_playing())
            .cloned()
            .collect()
    }
}

/// Bricht der Film ab, blendet der Satz in 0,15 s aus und endet; er beginnt nicht wieder.
#[test]
fn abgebrochener_satz_verstummt() {
    let mut s = stage("satz-ende");
    let line = s.lines[0];
    let mut last = 0.0;
    for _ in 0..20 {
        last = s.tick(Some(line)).first().map_or(0.0, |p| p.vol);
    }
    assert!(last > 0.0, "der Satz klingt");
    for t in 1..=5 {
        let now = s.tick(None).first().map_or(0.0, |p| p.vol);
        assert!(now < last, "Takt {t}: {now} statt leiser als {last}");
        last = now;
    }
    assert!(s.tick(None).is_empty(), "nach 0,15 s ist Ruhe");
    assert_eq!(s.st.borrow().players.len(), 1);
}

/// Folgt gleich der nächste Satz (abgebrochener Startfilm, dann ein neues Spiel), wartet er das Ausblenden ab.
#[test]
fn nie_zwei_saetze_zugleich() {
    let mut s = stage("satz-wechsel");
    let [a, b] = s.lines;
    for t in 0..80 {
        // auch derselbe Satz von vorn: der Film beginnt neu
        let said = [Some(a), None, Some(a), Some(b)][t / 20].filter(|_| t != 21);
        let on = s.tick(said);
        assert!(on.len() <= 1, "Takt {t}: {} Stimmen", on.len());
    }
    let players = s.st.borrow().players.clone();
    assert_eq!(players.len(), 3, "jeder Satz einmal");
    assert!(players[2].is_playing() && players[2].vol > 0.0 && players[2].sound != players[1].sound);
}

/// Beim Start lädt kein Satz mit; erst der Film bestellt seine, und eine Weile danach sind sie wieder frei.
#[test]
fn saetze_laden_erst_mit_dem_film() {
    let reg = real_register();
    assert!(
        all().all(|v| !reg.effects.values().any(|f| f == v.2)),
        "nicht in der Bank"
    );
    let mut s = stage("satz-vorrat");
    s.tick(Some(s.lines[0]));
    assert_eq!(s.st.borrow().loads, 1, "nur der gesprochene");
    let mut f = Frame {
        settings: default_settings(),
        script: s.lines.to_vec(),
        ..Frame::default()
    };
    s.out.apply(s.plan.plan(&f));
    settle(&mut s.out);
    assert_eq!(s.st.borrow().loads, 2, "der nächste liegt bereit");
    f.script.clear();
    for _ in 0..IDLE_TICKS + 10 {
        s.out.apply(s.plan.plan(&f));
    }
    assert_eq!(s.st.borrow().freed.len(), 2);
}
