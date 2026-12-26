use super::*;
use crate::source::Source;

fn widths() -> SiteWidths {
    let raw = Source::Embedded.read(crate::sizes::FILE).expect("sizes.json");
    crate::sizes::painted_widths(&raw).expect("sizes.json")
}

/// Alle Plätze stehen, wie auf der obersten Stufe.
fn all(_: &HubSite) -> bool {
    true
}

/// Ganz unten stehen nur Heilplatz, Kaserne und Lager.
fn deep(s: &HubSite) -> bool {
    !s.top_only
}

fn hub(stands: Stands) -> HubData {
    let mut h = crate::load_all(&Source::Embedded).expect("Daten").hub;
    spread(&mut h, &widths(), stands, None);
    h
}

fn side_of<'a>(h: &'a HubData, side: f64, stands: Stands) -> Vec<&'a HubSite> {
    let sites = h.sites.iter().chain(&h.island_sites).filter(|s| stands(s));
    let mut v: Vec<_> = sites.filter(|s| s.offset_units * side > 0.0).collect();
    v.sort_by(|a, b| a.offset_units.abs().total_cmp(&b.offset_units.abs()));
    v
}

#[test]
fn haeuser_turm_und_mauer_halten_die_luecke() {
    let w = widths();
    for stands in [&all as Stands, &deep] {
        let h = hub(stands);
        for (i, side) in [-1.0, 1.0].into_iter().enumerate() {
            let mut edge = w.castle / 2.0;
            for s in side_of(&h, side, stands) {
                let half = width_of(&w, &s.kind) / 2.0;
                if half == 0.0 {
                    continue;
                }
                let left = s.offset_units.abs() - half;
                assert!(left + 1e-9 >= edge + w.gap, "{} bei {}", s.kind, s.offset_units);
                edge = s.offset_units.abs() + half;
            }
            let g = ground(&h, &w, stands)[i];
            let half = width_of(&w, "tower") / 2.0;
            assert!(g.tower - half + 1e-9 >= edge + w.gap, "Turm {}", g.tower);
            let free = g.wall - g.tower - half - width_of(&w, "wall") / 2.0;
            assert!(
                free + 1e-9 >= w.gap && g.wall - g.tower >= w.pay_gap,
                "Mauer {}",
                g.wall
            );
        }
    }
}

#[test]
fn reihenfolge_seite_und_treppen_bleiben() {
    let raw = crate::load_all(&Source::Embedded).expect("Daten").hub;
    let new = hub(&all);
    for side in [-1.0, 1.0] {
        let kinds = |h: &HubData| -> Vec<String> {
            let v = side_of(h, side, &all).into_iter().filter(|s| s.kind != STORAGE);
            v.map(|s| s.kind.clone()).collect()
        };
        assert_eq!(kinds(&raw), kinds(&new));
    }
    for (a, b) in raw.sites.iter().zip(&new.sites) {
        assert!(
            b.offset_units.abs() >= a.offset_units.abs(),
            "{} rückt nach außen",
            a.kind
        );
        if a.kind.starts_with("stairs") {
            assert_eq!(a, b);
        }
    }
}

/// Fehlt eine Breite, die die Insel braucht, lädt das Spiel nicht.
#[test]
fn fehlende_breiten_sind_ein_fehler() {
    let e = crate::sizes::painted_widths(r#"{"gemalteHaeuser": {"burg": 15, "breiten": {"tower": 4, "wall": 3}}}"#);
    assert!(e.unwrap_err().to_string().contains("storage"));
    let e = crate::sizes::painted_widths("{}");
    assert!(e.is_err());
}

#[test]
fn zweiter_lauf_aendert_nichts() {
    let mut h = hub(&all);
    let before = h.clone();
    spread(&mut h, &widths(), &all, None);
    assert_eq!(before, h);
}

/// Was auf der Stufe nicht steht, schiebt nichts und bleibt.
#[test]
fn fehlende_haeuser_schieben_nicht() {
    let raw = crate::load_all(&Source::Embedded).expect("Daten").hub;
    let h = hub(&deep);
    for (a, b) in raw.sites.iter().zip(&h.sites).filter(|(a, _)| !deep(a)) {
        assert_eq!(a, b);
    }
    assert!(ground(&h, &widths(), &deep)[1].wall < ground(&hub(&all), &widths(), &all)[1].wall);
}

/// Das Bauwerk des Einsiedlers rückt als letztes Haus vor dem Lager mit.
#[test]
fn bauwerk_steht_zwischen_den_anderen_und_dem_lager() {
    let w = widths();
    let mut h = crate::load_all(&Source::Embedded).expect("Daten").hub;
    for s in &mut h.island_sites {
        s.offset_units = 40.0;
    }
    let mut hall = HubSite {
        kind: "hermitHall".into(),
        offset_units: 48.0,
        ..HubSite::default()
    };
    spread(&mut h, &w, &all, Some(&mut hall));
    let at = |kind: &str| {
        let s = h.sites.iter().chain(&h.island_sites).find(|s| s.kind == kind);
        s.expect("Platz").offset_units
    };
    assert!(at("armory") < hall.offset_units && hall.offset_units < at("storage"));
}
