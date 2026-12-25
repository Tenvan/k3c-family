//! RU42 (B-1075): Allokationen je Bild der Wiedergabe gegen `NullCanvas`, gezaehlt je Thread von `k3c-alloc-probe`.
//! Nach 120 Aufwaermbildern zaehlt jedes Bild `step` plus `draw`. Die Obergrenze `MAX_ALLOCS_JE_BILD` steht fest:
//! Der Test schlaegt fehl, wenn ein Bild mehr allokiert. Sinkt der Wert, die Grenze mit absenken (Ratsche).
//! Die gemalte Grafik (`task gen:gemalt`) ist nicht eingecheckt: Ohne sie ueberspringt der Test; `K3C_GRAFIK_DIR` zeigt
//! auf einen anderen Ordner, `K3C_PAINTED_REQUIRE=1` macht das Fehlen zum Fehler. Das erste Bild laedt alles und zaehlt nicht.
//!
//! `cargo test --release -p k3c-game --test alloc_je_bild -- --nocapture` nennt Mittel, Maximum und Summe.
#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)] // Testcode: Fehlschlag ist der Befund

use std::path::{Path, PathBuf};

use k3c_alloc_probe::{CountingAlloc, measure};
use k3c_game::replay::app::ReplayApp;
use k3c_game::replay::trace::load_stream;
use k3c_platform::{App, InputState, NullCanvas, STEP};

#[global_allocator]
static ALLOC: CountingAlloc = CountingAlloc;

const WARMUP: usize = 120;
/// Obergrenze der Allokationen in einem Bild (`step` + `draw`) nach dem Aufwaermen.
/// Gemessen 2026-12-25 mit der gemalten Grafik (NW14.2, deterministisch, Debug und Release gleich): Maximum 743 (step 743,
/// draw 1), Mittel 419,0, alle 179 Bilder allokieren. Vorher 941 (B-1257), mit Papier zuletzt 745 (draw 19). Rest:
/// `World::clone` je Takt in `step` (B-1077, braucht Aenderungen in k3c-sim); Ziel 0, Grenze beim Abbau mitsenken.
const MAX_ALLOCS_JE_BILD: u64 = 743;

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

fn grafik_da() -> bool {
    let dir = k3c_game::still::config(&root(), None).grafik_dir;
    let probe = std::fs::read_dir(dir.join("gemalt/landschaft"))
        .is_ok_and(|d| d.flatten().any(|e| e.path().join("manifest.json").is_file()));
    if !probe {
        const MISSING: &str = "gemalte Grafik fehlt (task gen:gemalt)";
        assert!(std::env::var_os("K3C_PAINTED_REQUIRE").is_none(), "{MISSING}");
        eprintln!("uebersprungen: {MISSING}");
    }
    probe
}

#[test]
fn allokationen_je_bild_unter_obergrenze() {
    if !grafik_da() {
        return;
    }
    let file = root().join("testdata/rust/trace/nacht-300.jsonl.gz");
    let t = load_stream(&file).expect("Aufzeichnung laden");
    let mut app = ReplayApp::with_config(t, Some(k3c_game::still::config(&root(), None)));
    let (input, mut canvas) = (InputState::default(), NullCanvas::painting());
    app.draw(&mut canvas, 0.0);
    for _ in 0..WARMUP {
        app.step(&input, STEP);
        app.draw(&mut canvas, 0.5);
    }
    let (mut n, mut summe, mut bytes, mut max, mut mit) = (0u64, 0u64, 0u64, 0u64, 0u64);
    let (mut max_step, mut max_draw) = (0u64, 0u64);
    while !app.done() {
        let ((), s) = measure(|| app.step(&input, STEP));
        let ((), d) = measure(|| app.draw(&mut canvas, 0.5));
        let c = k3c_alloc_probe::Counts {
            allocs: s.allocs + d.allocs,
            bytes: s.bytes + d.bytes,
        };
        max_step = max_step.max(s.allocs);
        max_draw = max_draw.max(d.allocs);
        n += 1;
        summe += c.allocs;
        bytes += c.bytes;
        max = max.max(c.allocs);
        mit += u64::from(c.allocs > 0);
    }
    assert!(n > 0, "keine Bilder nach dem Aufwaermen");
    assert!(canvas.painted > 0, "nichts Gemaltes gezeichnet");
    println!(
        "Bilder: {n} · Allokationen je Bild: Mittel {:.1}, Maximum {max} (step {max_step}, draw {max_draw}) · Bilder mit Allokation: {mit} · Summe {summe} ({bytes} Bytes)",
        summe as f64 / n as f64
    );
    assert!(
        max <= MAX_ALLOCS_JE_BILD,
        "ein Bild allokiert {max} mal, Obergrenze {MAX_ALLOCS_JE_BILD} (Puffer wiederverwenden, PERF-Ticket in RU43)"
    );
}
