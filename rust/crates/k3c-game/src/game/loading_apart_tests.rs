//! Zwei Spieler in getrennten Ebenen beim Laden: beide wechseln zugleich, einer kehrt vor dem Ende um, viele schnelle
//! Wechsel. Baut auf den Hilfen von `loading_beside_tests.rs` auf.

use super::*;

/// Spieler 1 in der Ebene `a`, Spieler 2 in der Ebene `b`.
fn split(g: &mut Game, a: &str, b: &str) {
    g.frame.stages = stages(&[a, b]);
    g.frame.seats = seats(&[0, 1]);
    g.sync_levels();
}

/// Ein Spiel mit Spieler 1 in der Mine und Spieler 2 in der Höhle, beides fertig geladen.
fn mine_and_cave(name: &str, c: &mut Batch) -> Game {
    let mut g = cave_game(name, c, &[60.0, 60.0]);
    split(&mut g, "mine", "cave");
    wait(&mut g, c, "mine");
    g.sync_levels();
    g.frame.clock += 1.0;
    g.sync_levels();
    assert!(
        g.load.beside.veils.iter().all(|v| *v == Veil::Open),
        "Ausgangslage offen"
    );
    g
}

/// Beide verlassen die Höhle im selben Takt, jeder in eine andere noch nicht geladene Ebene: kein Ladebildschirm über
/// dem ganzen Fenster, keine Hälfte geht vor ihrer Ebene auf, und am Ende liegen genau die zwei besuchten Ebenen.
#[test]
fn beide_wechseln_zugleich_in_zwei_neue_ebenen() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("apart-zugleich", c, &[60.0, 60.0]);
        split(&mut g, "forest", "mine");
        assert_eq!([g.held(0), g.held(1)], [true, true], "beide Hälften dunkel");
        assert!(!g.loading(), "das Spiel läuft hinter den Blenden weiter");
        for _ in 0..100_000 {
            run(&mut g, c, 1);
            g.sync_levels();
            assert!(!g.loading());
            for (p, level) in [(0, "forest"), (1, "mine")] {
                assert!(g.held(p) || state(&g, level) == Pack::Ready, "{level} geht zu früh auf");
            }
            if !g.held(0) && !g.held(1) {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert_eq!(
            ["forest", "mine", "cave"].map(|l| state(&g, l)),
            [Pack::Ready, Pack::Ready, Pack::Absent]
        );
        assert!(!g.held(0) && !g.held(1), "beide offen");
        assert_eq!(g.fault(), None);
    });
}

/// Spieler 2 geht hinauf und kehrt um, bevor der Wald fertig ist: Seine Hälfte zeigt die Höhle wieder, das halbe Paket
/// des Waldes ist weg, und die Hälfte von Spieler 1 bleibt die ganze Zeit offen.
#[test]
fn umkehren_vor_dem_ende_des_ladens() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = mine_and_cave("apart-umkehr", c);
        split(&mut g, "mine", "forest");
        assert_eq!([g.held(0), g.held(1)], [false, true]);
        run(&mut g, c, 1);
        assert_ne!(state(&g, "forest"), Pack::Ready, "noch unterwegs");
        split(&mut g, "mine", "cave");
        assert_eq!(state(&g, "forest"), Pack::Absent, "das halbe Paket ist verworfen");
        for _ in 0..100_000 {
            assert!(!g.held(0), "Spieler 1 merkt nichts");
            assert!(g.held(1) || state(&g, "cave") == Pack::Ready);
            assert_eq!(g.frame.dark, [false, g.held(1)], "das HUD weiß es");
            run(&mut g, c, 1);
            g.sync_levels();
            if !g.held(1) {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(!g.held(1) && g.fault().is_none());
        assert_eq!(state(&g, "forest"), Pack::Absent);
    });
}

/// Zwanzig schnelle Wechsel zwischen Wald und Höhle, mit unterschiedlich viel Zeit dazwischen: nie liegen mehr als zwei
/// Ebenen, und danach belegt die Grafikkarte so viel wie vorher.
#[test]
fn schnelles_hin_und_her_laesst_nichts_liegen() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = mine_and_cave("apart-schnell", c);
        let levels = |g: &Game| {
            let all = ["forest", "cave", "mine"];
            all.iter().filter(|l| state(g, l) != Pack::Absent).count()
        };
        let before = c.memory();
        for i in 0..20_u64 {
            split(&mut g, "mine", if i % 2 == 0 { "forest" } else { "cave" });
            for _ in 0..=i % 4 {
                run(&mut g, c, 1);
                std::thread::sleep(std::time::Duration::from_millis(i % 3));
                assert!(levels(&g) <= LEVELS, "Wechsel {i}");
                assert!(!g.held(0) && !g.loading(), "Wechsel {i}: Spieler 1 spielt weiter");
            }
        }
        wait(&mut g, c, "cave");
        run(&mut g, c, 2);
        assert_eq!(c.memory(), before, "Speicher wie vor den Wechseln");
        assert_eq!(state(&g, "forest"), Pack::Absent);
        assert!(!g.held(1) && g.fault().is_none());
    });
}

/// Wer während des Aufgehens weiterzieht, sieht sofort wieder die Blende und nicht halb die alte Ebene.
#[test]
fn weiterziehen_waehrend_die_blende_aufgeht() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = mine_and_cave("apart-weiter", c);
        split(&mut g, "mine", "forest");
        wait(&mut g, c, "forest");
        g.sync_levels();
        g.frame.clock += 0.2;
        g.sync_levels();
        assert!(
            matches!(g.load.beside.veils[1], Veil::Opening { .. }),
            "geht gerade auf"
        );
        split(&mut g, "mine", "cave");
        g.frame.cells = (0..2)
            .map(|p| Cell {
                player: p,
                index: p,
                rect: rect(0, 540 * p, 1920, 540 * (p + 1)),
                ..Cell::default()
            })
            .collect();
        let half = Rect::new(0.0, 540.0, 1920.0, 540.0);
        assert_eq!(paint(&mut g, c, false), [(half, 1.0)], "ganz zu, nur in Hälfte 2");
    });
}

/// Ein geladener Spielstand mit zwei Spielern in zwei Ebenen: Zwischen Papier und gemaltem Paket verschwindet der
/// Ladebildschirm auch für ein einziges Bild nicht.
#[test]
fn ladebildschirm_bleibt_stehen_bis_eine_haelfte_aufgeht() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("apart-stand", "cave", c);
        split(&mut g, "forest", "mine");
        assert!(g.loading(), "frisches Spiel");
        g.load.shown = true;
        g.sync_levels();
        for i in 0..100_000 {
            run(&mut g, c, 1);
            assert!(
                g.loading() || !g.all_dark(),
                "Bild {i}: weder Ladebildschirm noch Spiel"
            );
            g.sync_levels();
            if !g.loading() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(!g.loading() && !g.all_dark(), "eine Hälfte ist offen");
    });
}

#[path = "loading_broken_tests.rs"]
mod broken;
