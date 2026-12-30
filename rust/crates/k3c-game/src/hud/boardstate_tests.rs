//! AC-02: Die Tafel geht beim Stehen auf und beim Weiterreiten zu, bleibt unter der halben Bildhöhe über der Krone, und jede
//! Bildhälfte hat ihre eigene.

use super::*;
use crate::hud::boardplace::{Spot, beside};
use crate::hud::fonts::scale_of;
use crate::hud::testutil::{StubView, set_world, two_players};
use crate::hud::{Hud, layout};
use crate::view::cell::{Cell, new_camera, rect};

const DT: f64 = 1.0 / 30.0;

fn sign(id: i64) -> Sign {
    Sign {
        id,
        x: 12.0,
        at: 10.0,
        top: 1.74,
    }
}

fn named(s: &Sign) -> Option<Board> {
    Some(Board {
        title: format!("Haus {}", s.id),
        ..Board::default()
    })
}

fn ticks(b: &mut BoardState, s: Option<Sign>, seconds: f64) {
    for _ in 0..(seconds / DT).round() as i64 {
        b.step(s, named, DT);
    }
}

#[test]
fn geht_auf_und_wieder_zu() {
    let mut b = BoardState::default();
    ticks(&mut b, Some(sign(1)), 0.4);
    assert!(b.open > 0.8 && b.open < 1.0, "nach 0,4 s fast offen: {}", b.open);
    ticks(&mut b, Some(sign(1)), 0.07);
    assert_eq!((b.open, b.at(-DT)), (1.0, 1.0), "offen und ruhig");
    ticks(&mut b, None, 0.2);
    assert!(
        b.open > 0.2 && b.board.title == "Haus 1",
        "beim Zuklappen bleibt der Inhalt"
    );
    assert!(b.at(-DT) > b.open, "das Bild liegt hinter dem Takt");
    ticks(&mut b, None, 0.2);
    assert!(!b.shows(), "nach 0,37 s zu");
}

#[test]
fn von_schild_zu_schild_erst_zu_dann_auf() {
    let mut b = BoardState::default();
    ticks(&mut b, Some(sign(1)), 1.0);
    b.step(Some(sign(2)), named, DT);
    assert!(b.open < 1.0 && b.board.title == "Haus 1");
    ticks(&mut b, Some(sign(2)), 1.0);
    assert!(b.open >= 1.0 && b.board.title == "Haus 2");
}

fn cell(n: i64, i: i64, x: f64) -> Cell {
    let r = rect(0, 1080 * i / n, 1920, 1080 * (i + 1) / n);
    Cell {
        index: i,
        player: i,
        rect: r,
        camera: new_camera(r, x, if n > 1 { 30.0 } else { 45.3 }),
    }
}

#[test]
fn haengt_ueber_der_krone_und_am_mast() {
    for n in [1, 2] {
        for king in [2.0, 6.0, 10.0, 14.0, 18.0, 25.0] {
            let c = cell(n, 0, king);
            for at in [8.0, 16.0] {
                let s = Sign { at, ..sign(1) };
                let k = scale_of(&c, n);
                let spot = Spot::of(&c, (&s, king), k, n > 1);
                let r = spot.rect();
                assert!(r.y >= c.rect.min.y as f64, "{n}/{king}: oben draußen");
                assert!(r.h <= c.rect.dy() as f64 / 2.0, "{n}: höher als die halbe Bildhälfte");
                assert!(r.y + r.h <= c.screen_y(4.0), "{n}/{king}: liegt auf der Krone");
                assert!(
                    spot.mast > r.x && spot.mast < r.x + r.w,
                    "{n}/{king}: Mast neben dem Tuch"
                );
                if (6.0..=18.0).contains(&king) {
                    assert!(r.x >= 0.0 && r.x + r.w <= 1920.0, "{n}/{king}: ragt aus dem Bild");
                }
            }
        }
    }
}

#[test]
fn der_tag_steht_auf_der_breiteren_seite() {
    let all = layout::Rect::new(0.0, 0.0, 1920.0, 540.0);
    let board = |x| layout::Rect::new(x, 60.0, 940.0, 170.0);
    let (from, room) = beside(all, board(210.0), (200.0, 124.0, 12.0));
    assert!(from > 1150.0 && room > 600.0, "Tafel links: der Tag rechts");
    let (from, room) = beside(all, board(850.0), (200.0, 124.0, 12.0));
    assert!(from == 200.0 && room > 600.0, "Tafel rechts: der Tag links");
}

/// Nur der König 0 steht vor einem Schild, solange er links von 5 bleibt.
struct AtFive;

impl Boards for AtFive {
    fn read(&self, _: &World, p: &Player, _: (f64, f64), _: &dyn SimView) -> Option<Sign> {
        (p.x < 5.0).then(|| sign(1))
    }
    fn board(&self, _: &str, _: &World, id: i64, _: &Player, _: &dyn SimView) -> Option<Board> {
        named(&sign(id))
    }
}

#[test]
fn zwei_koenige_haben_je_ihre_tafel() {
    let (mut w, mut f) = two_players(0);
    let mut h = Hud::new(None, Box::new(StubView));
    h.boards = Box::new(AtFive);
    let run = |h: &mut Hud, f: &mut crate::view::frame::Frame| {
        for _ in 0..30 {
            f.clock += DT;
            h.listen(f);
        }
        [h.seats[0].board.open, h.seats[1].board.open]
    };
    assert_eq!(run(&mut h, &mut f), [1.0, 0.0]);
    (w.players[0].x, w.players[1].x) = (9.0, 1.0);
    set_world(&mut f, &w);
    assert_eq!(run(&mut h, &mut f), [0.0, 1.0]);
}

/// Zählt, wie oft der Inhalt gebaut wird; `title` ist das, was der Bau gerade liest.
#[derive(Default)]
struct Counted {
    built: std::cell::Cell<usize>,
    title: std::cell::RefCell<String>,
}

impl Boards for Counted {
    fn read(&self, _: &World, _: &Player, _: (f64, f64), _: &dyn SimView) -> Option<Sign> {
        Some(sign(1))
    }
    fn board(&self, _: &str, _: &World, _: i64, _: &Player, _: &dyn SimView) -> Option<Board> {
        self.built.set(self.built.get() + 1);
        Some(Board {
            title: self.title.borrow().clone(),
            ..Board::default()
        })
    }
}

#[test]
fn gebaut_wird_nur_bei_neuem_inhalt() {
    let (from, w) = (Counted::default(), World::default());
    let (mut b, mut p, mut clock) = (BoardState::default(), Player::default(), 0.0);
    let mut frame = |b: &mut BoardState, p: &Player, lang: &str| {
        clock += 1.0 / 60.0;
        b.listen(lang, (&w, p), (0, clock), (&from, &StubView));
    };
    for _ in 0..60 {
        frame(&mut b, &p, "de");
    }
    assert!(from.built.get() <= 6, "in einer Sekunde {} mal", from.built.get());
    let m = |_: crate::hud::boardsheet::Face, s: &str, px: f64| 0.4 * px * s.len() as f64;
    b.sheet(false, &m);
    for _ in 0..60 {
        frame(&mut b, &p, "de");
        assert!(b.sheet.is_some(), "gleicher Inhalt: Die Aufteilung bleibt");
    }
    let before = from.built.get();
    p.gold = 7;
    frame(&mut b, &p, "de");
    frame(&mut b, &p, "en");
    assert_eq!(from.built.get(), before + 2, "Gold und Sprache gelten sofort");
    assert!(b.sheet.is_some());
    *from.title.borrow_mut() = "Turm".into();
    for _ in 0..15 {
        frame(&mut b, &p, "en");
    }
    assert_eq!(b.board.title, "Turm");
    assert!(b.sheet.is_none(), "neuer Inhalt wird neu verteilt");
    b.sheet(false, &m);
    assert!(b.sheet(true, &m).words.is_empty() == b.board.title.is_empty());
    assert!(b.sheet.as_ref().is_some_and(|s| s.0), "andere Fassung, neue Aufteilung");
}

/// Beide Könige stehen vor demselben Bau; `price` ist, was er noch an Gold verlangt.
struct Till(std::rc::Rc<std::cell::RefCell<String>>);

impl Boards for Till {
    fn read(&self, _: &World, p: &Player, _: (f64, f64), _: &dyn SimView) -> Option<Sign> {
        (p.vx == 0.0).then(|| sign(1))
    }
    fn board(&self, _: &str, _: &World, id: i64, _: &Player, _: &dyn SimView) -> Option<Board> {
        let mut b = named(&sign(id))?;
        let text = self.0.borrow().clone();
        if !text.is_empty() {
            b.next.price = vec![crate::view::board::Price {
                res: "gold",
                text,
                lacks: false,
            }];
        }
        Some(b)
    }
}

/// Zwei Könige am selben Bau, die Tafeln beider offen.
struct Pair {
    h: Hud,
    f: Frame,
    w: World,
    price: std::rc::Rc<std::cell::RefCell<String>>,
}

impl Pair {
    fn new(price: &str) -> Pair {
        let (w, f) = two_players(0);
        let price = std::rc::Rc::new(std::cell::RefCell::new(price.to_string()));
        let mut h = Hud::new(None, Box::new(StubView));
        h.boards = Box::new(Till(price.clone()));
        let mut all = Pair { h, f, w, price };
        assert_eq!(all.run(1.0), [1.0, 1.0]);
        all
    }

    fn run(&mut self, seconds: f64) -> [f64; 2] {
        set_world(&mut self.f, &self.w);
        for _ in 0..(seconds / DT).round() as i64 {
            self.f.clock += DT;
            self.h.listen(&self.f);
            self.f.events.clear();
        }
        [0, 1].map(|p: usize| self.h.seats[p].board.open)
    }

    fn event(&mut self, data: serde_json::Value) {
        self.f.events.push(Event {
            data: data.as_object().expect("Objekt").clone(),
            ..Event::default()
        });
    }
}

/// Nach der Auslösung zu, auch wenn der König stehen bleibt; erst Weiterreiten und Anhalten öffnet sie wieder.
#[test]
fn nach_einer_ausloesung_zu_bis_zum_naechsten_anhalten() {
    let mut a = Pair::new("");
    a.event(serde_json::json!({"type": "specialRejected", "player": 0, "x": 10.0, "reason": "coins"}));
    assert_eq!(a.run(1.0), [1.0, 1.0], "abgelehnt: Die Tafel bleibt");
    // Der Bau steht bei 10: Beide lesen ihn, beide wollen es sehen
    a.event(serde_json::json!({"type": "specialUsed", "player": 0, "x": 10.0}));
    assert_eq!(a.run(1.0), [0.0, 0.0]);
    assert_eq!(a.run(9.0), [0.0, 0.0], "wer stehen bleibt, sieht weiter den Bau");
    a.w.players[1].vx = 4.0;
    a.run(0.5);
    a.w.players[1].vx = 0.0;
    assert_eq!(a.run(1.0), [0.0, 1.0], "nur der zweite hat neu angehalten");
}

#[test]
fn mindestens_die_pause_lang_zu_und_nur_beim_eigenen_kauf() {
    let mut a = Pair::new("");
    // Gekauft hat der erste, weit weg vom Schild des zweiten
    a.event(serde_json::json!({"type": "mountBought", "player": 0, "x": 80.0}));
    a.w.players[0].vx = 4.0;
    a.run(0.5);
    a.w.players[0].vx = 0.0;
    assert_eq!(a.run(1.0), [0.0, 1.0], "zu früh");
    assert_eq!(a.run(3.0), [1.0, 1.0]);
}

/// Münze für Münze bleibt sie offen, mit der letzten klappt sie zu; Gold, das nur ausgegeben wird, schließt nichts.
#[test]
fn die_letzte_muenze_schliesst_die_tafel() {
    for done in ["", "2"] {
        let mut a = Pair::new("2");
        a.w.players[0].gold = 9;
        a.run(0.1);
        a.w.players[0].gold = 8;
        *a.price.borrow_mut() = "1/2".into();
        assert_eq!(a.run(1.0), [1.0, 1.0], "eine fehlt noch");
        a.w.players[0].gold = 7;
        *a.price.borrow_mut() = done.into();
        assert_eq!(a.run(1.0), [0.0, 1.0], "bezahlt: „{done}“, nur beim Zahler");
        let mut b = Pair::new("2");
        *b.price.borrow_mut() = done.into();
        assert_eq!(b.run(1.0), [1.0, 1.0], "niemand hat gezahlt");
    }
}

/// Ereignisse nennen den Monarchen, nicht den Platz am Gerät.
#[test]
fn ein_kauf_gehoert_dem_monarchen_des_platzes() {
    let mut a = Pair::new("");
    (a.f.seats[0].monarch, a.f.seats[1].monarch) = (1, 0);
    a.event(serde_json::json!({"type": "mountBought", "player": 0, "x": 80.0}));
    assert_eq!(a.run(1.0), [1.0, 0.0], "Monarch 0 sitzt auf Platz 1");
}

/// Ohne offene Tafel und ohne Änderung legt `check` keine neuen Texte an.
#[test]
fn ohne_tafel_entstehen_keine_texte() {
    let (w, mut b) = (World::default(), BoardState::default());
    let p = Player {
        mount: "camel".into(),
        ..Player::default()
    };
    b.listen("de", (&w, &p), (0, 0.1), (&crate::view::board::NoBoards, &StubView));
    let at = |b: &BoardState| (b.asked.lang.as_ptr(), b.asked.mount.as_ptr());
    let first = at(&b);
    for i in 2..20 {
        b.listen(
            "de",
            (&w, &p),
            (0, 0.1 * f64::from(i)),
            (&crate::view::board::NoBoards, &StubView),
        );
        assert_eq!(at(&b), first, "Takt {i}");
    }
}
