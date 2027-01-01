//! B-1386: Klänge starten ohne Speicheranforderung. Der Zeiger klingt in jedem Bild (seine fünf Fassungen reihum), dazu Münze
//! und Bezahlen; nach dem Aufwärmen zählt jedes `Device::apply` 0 Allokationen (`k3c-alloc-probe`, je Thread).
#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)] // Testcode: Fehlschlag ist der Befund

use std::path::Path;
use std::sync::Arc;

use k3c_alloc_probe::{CountingAlloc, measure};
use k3c_game::audio::mix::{Mix, Request};
use k3c_game::audio::output::{Output, new_device};
use k3c_game::audio::register::load_register;
use k3c_platform::NullAudio;

#[global_allocator]
static ALLOC: CountingAlloc = CountingAlloc;

const SLOTS: [&str; 3] = ["sfx:uiSelect", "sfx:coin", "sfx:coinPay"];

#[test]
fn klaenge_starten_ohne_speicheranforderung() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let read = |name: &str| std::fs::read(root.join("data").join(name)).map_err(|e| e.to_string());
    let mut reg = load_register(&read).expect("Register");
    reg.effects
        .retain(|slot, _| SLOTS.iter().any(|s| slot.split(':').take(2).eq(s.split(':'))));
    reg.music.clear();
    reg.ambient.clear();
    assert_eq!(reg.effects.len(), 11, "Zeiger, Münze und Bezahlen: {:?}", reg.effects);
    let mut device = new_device(root.join("public"), Arc::new(reg));
    device.open = Box::new(|| Ok(Box::new(NullAudio::default())));
    let mix = Mix {
        effect_bus: 1.0,
        effects: SLOTS
            .iter()
            .map(|s| Request {
                slot: (*s).into(),
                gain: 1.0,
                room: None,
            })
            .collect(),
        ..Mix::default()
    };
    for _ in 0..30 {
        device.apply(&mix);
    }
    let bank = device.bank.as_ref().expect("Bank geladen");
    assert_eq!(bank.singles.len(), 11, "alle Fassungen klingen: {:?}", bank.notes);
    for i in 0..60 {
        let ((), n) = measure(|| device.apply(&mix));
        assert_eq!(n.allocs, 0, "Bild {i}: {} Bytes", n.bytes);
    }
}
