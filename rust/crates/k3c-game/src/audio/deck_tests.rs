//! Das Mischpult der Musik: Zeiten, Pegel ohne Sprung, einmalige Stücke.

use super::*;

const DAY: Change = Change {
    out: 4.5,
    wait: 3.5,
    rise: 1.5,
};

/// Rückt n Takte vor und prüft, dass kein Stück springt.
fn run(d: &mut Deck, n: i64) {
    for _ in 0..n {
        let before = d.voices();
        d.step();
        for v in d.voices() {
            if let Some(b) = before.iter().find(|b| b.id == v.id) {
                assert!((v.gain - b.gain).abs() < 0.06, "Sprung: {b:?} → {v:?}");
            }
        }
    }
}

fn gain(d: &Deck, slot: &str) -> f64 {
    d.voices().iter().find(|v| v.slot == slot).map_or(-1.0, |v| v.gain)
}

fn playing(slot: &'static str) -> Deck {
    let mut d = Deck::default();
    d.play(slot, DAY, None);
    run(&mut d, ticks(5.0));
    assert_eq!(gain(&d, slot), 1.0);
    d
}

// AC-01: 4,5 s Abschied, das neue Stück ab 3,5 s, voll nach 5 s; dazwischen ist es nie ganz still.
#[test]
fn time_of_day_changes_softly() {
    let mut d = playing("a");
    d.play("b", DAY, None);
    run(&mut d, ticks(3.5));
    assert!(gain(&d, "b") == 0.0 && gain(&d, "a") > 0.3, "{:?}", d.voices());
    run(&mut d, ticks(0.5));
    assert!(gain(&d, "b") > 0.4 && gain(&d, "a") > 0.1, "{:?}", d.voices());
    run(&mut d, ticks(0.5));
    assert_eq!(gain(&d, "a"), -1.0, "nach 4,5 s verklungen");
    run(&mut d, ticks(0.5));
    assert_eq!(gain(&d, "b"), 1.0);
    let id = d.voices()[0].id;
    d.play("b", DAY, None);
    run(&mut d, 10);
    assert_eq!(
        (d.voices()[0].id, gain(&d, "b")),
        (id, 1.0),
        "dasselbe Stück läuft weiter"
    );
}

// Wechsel mitten im Übergang: Das zurückkehrende Stück steigt vom aktuellen Pegel, dieselbe Stimme klingt weiter.
#[test]
fn returning_piece_rises_from_its_level() {
    let mut d = playing("a");
    let id = d.voices()[0].id;
    d.play("b", DAY, None);
    run(&mut d, ticks(2.5));
    let before = gain(&d, "a");
    d.play("a", DAY, None);
    assert!((gain(&d, "a") - before).abs() < 0.03, "{before} → {}", gain(&d, "a"));
    run(&mut d, ticks(1.5));
    let v = d.voices();
    assert_eq!((v[0].slot, v[0].gain, v[0].id), ("a", 1.0, id));
    assert_eq!(v[1].slot, "", "b war noch nicht zu hören und fällt weg");
}

// Einmalige Stücke: sofort voll, enden von selbst, ein neuer Einsatz bekommt eine neue Nummer.
#[test]
fn single_pieces_end_by_themselves() {
    let now = Change {
        out: 1.0,
        wait: 0.0,
        rise: 0.0,
    };
    let mut d = playing("a");
    d.play("horn", now, Some(4.0));
    assert_eq!(gain(&d, "horn"), 1.0, "ohne Einblenden");
    let first = d.voices()[0];
    assert!(first.once);
    d.play(
        "kampf",
        Change {
            out: f64::INFINITY,
            wait: 0.0,
            rise: 1.0,
        },
        None,
    );
    run(&mut d, ticks(3.9));
    assert_eq!(gain(&d, "horn"), 1.0, "klingt unter dem neuen Stück aus");
    run(&mut d, ticks(0.2));
    assert_eq!(gain(&d, "horn"), -1.0);
    d.play("horn", now, Some(4.0));
    assert!(d.voices()[0].id > first.id, "zweites Horn beginnt von vorn");
}

#[test]
fn silence_and_voice_limit() {
    let mut d = playing("a");
    d.play("", DAY, None);
    run(&mut d, ticks(4.5));
    assert_eq!(d.voices(), [MusicVoice::default(); VOICES], "Stille");
    let quick = Change {
        out: 9.0,
        wait: 0.0,
        rise: 0.1,
    };
    for slot in ["a", "b", "c", "d", "e", "f"] {
        d.play(slot, quick, None);
        d.step();
    }
    let v = d.voices();
    assert_eq!([v[0].slot, v[1].slot, v[2].slot, v[3].slot], ["f", "e", "d", "c"]);
}
