//! Papier-Assets je Level (view.AssetSource): alles, was props im Level zeichnen kann, auch wenn es gerade nicht
//! sichtbar ist. Gebäude, Gerüste, Burg und Objekte immer; die Natur nach dem Look des Bioms (Wald: Bäume und Busch,
//! sonst Wurzeln und Höhlenbusch). Fehlt eine Datei, beendet game das Spiel mit dem Pfad (art.ErrMissing).

use super::buildings::{BUILDING_GROUP, OBJECT_GROUP};
use super::nature::{COIN_LOOK, nature_look};
use super::plan_combat::COMBAT_ASSETS;
use crate::art::skins::Skins;

/// `BUILDING_ASSETS`: alle Gebäude-Assets, die site_look, hub_look_of, scaffold_look, back_wall_look und entity_look
/// wählen.
pub const BUILDING_ASSETS: [&str; 25] = [
    "burg",
    "burg-ausbau",
    "lagerfeuer",
    "hub-geruest",
    "hintergrundmauer",
    "mauer",
    "turm",
    "schiff",
    "werkstatt",
    "bogner",
    "taverne",
    "heilplatz",
    "schmiede",
    "ruestkammer",
    "lager",
    "farm",
    "kaserne",
    "treppe-hoch",
    "treppe-runter",
    "hafen",
    "rekrutierungslager",
    "geruest-1",
    "geruest-3",
    "geruest-4",
    "geruest-6",
];

/// `OBJECT_ASSETS`: Objekte in jedem Biom (Felsen, Erz, Adern mit den Kristallfarben, Abbau-Schilder, Plantage,
/// Portal, Ausgang, Truhen, Stern, Ladeplätze, Fracht, Doppel-Truhe, Reittier-Gatter).
pub const OBJECT_ASSETS: [&str; 43] = [
    "bau",
    "felsen",
    "felsen-b",
    "felsen-c",
    "erzbrocken",
    "ader-stein",
    "ader-kupfer",
    "ader-eisen",
    "ader-kristall",
    "ader-kristall-violett",
    "ader-kristall-gruen",
    "schild-axt",
    "schild-spitzhacke",
    "setzling",
    "pappel-niedrig",
    "portal",
    "ausgang",
    "truhe",
    "truhe-offen",
    "stern",
    // RU62.2 Fracht am Steg und an Deck, RU62.4 Doppel-Truhe
    "ladeplatz-muenzen",
    "ladeplatz-truppen",
    "ladeplatz-material",
    "fracht-beutel",
    "fracht-kiste",
    "doppel-truhe",
    "doppel-truhe-offen",
    "gatter",
    // RU62.13 Himmels-Effekte des Fests
    "fest-laterne",
    "fest-bluete",
    "fest-fackel",
    // LA2.3 Licht-Assets je Welt: Fackel, Laterne, Feuerschale
    "licht-fackel-standard",
    "licht-fackel-sengoku",
    "licht-fackel-nil",
    "licht-fackel-britannien",
    "licht-laterne-standard",
    "licht-laterne-sengoku",
    "licht-laterne-nil",
    "licht-laterne-britannien",
    "licht-schale-standard",
    "licht-schale-sengoku",
    "licht-schale-nil",
    "licht-schale-britannien",
];

/// Die Wolkenbank der Vorboten (Gruppe `hintergruende`, `data/paper.json › wetter`).
pub const WEATHER_CLOUD_ASSET: &str = "hintergruende/wetter-wolkenbank";

/// `nature_assets`: Natur je Look (true = 1 Wald, sonst Höhle und Mine).
pub fn nature_assets(forest: bool) -> &'static [&'static str] {
    if forest && k3c_data::look::current().sizes {
        &[
            "tanne",
            "tanne-mittel",
            "tanne-hoch",
            "tanne-dunkel",
            "pappel",
            "pappel-hoch",
            "pappel-dunkel",
            "birke",
            "birke-mittel",
            "birke-hoch",
            "birke-dunkel",
            "busch",
        ]
    } else if forest {
        &["tanne", "pappel", "birke", "busch"]
    } else {
        &["wurzel", "hoehlenbusch"]
    }
}

/// `level_assets` nennt die Assets `gruppe/id` des Levels (Biom-ID), sortiert und jedes einmal.
pub fn level_assets(level: &str) -> Vec<String> {
    let mut out: Vec<String> =
        Vec::with_capacity(BUILDING_ASSETS.len() + OBJECT_ASSETS.len() + COMBAT_ASSETS.len() + 10);
    for id in BUILDING_ASSETS {
        out.push(format!("{BUILDING_GROUP}{id}"));
    }
    for id in OBJECT_ASSETS {
        out.push(format!("{OBJECT_GROUP}{id}"));
    }
    for id in nature_assets(nature_look(level) == 1) {
        out.push(format!("{OBJECT_GROUP}{id}"));
    }
    if k3c_data::look::current().sizes {
        // B-1149: Plantage in drei Stufen (Setzling, Jungbaum, Altbaum = mittlere Pappel)
        out.push(format!("{OBJECT_GROUP}pappel-2"));
        out.push(format!("{OBJECT_GROUP}pappel"));
        out.push(format!("{BUILDING_GROUP}geruest-schiff")); // B-1147
    }
    out.extend(super::plan_sites_gate::gate_mount_assets().iter().cloned()); // B-1325: Tiere am Reittier-Gatter
    out.push(COIN_LOOK.asset.to_string());
    out.extend(super::plan_hermit::HERMIT_ASSETS.iter().map(|a| a.to_string())); // RU62.11: Hütte, Figuren, Bauwerke
    out.push(WEATHER_CLOUD_ASSET.to_string()); // RU62.7: Wolkenbank der Taifun-Vorboten (nur sichtbar bei Wetter)
    out.extend(COMBAT_ASSETS.iter().map(|a| a.to_string()));
    // Sortieren wie `slices.Sort` (Texte, Gleichstand ohne Folgen), danach Doppelte entfernen (`slices.Compact`).
    out.sort_unstable();
    out.dedup();
    out
}

/// `skinned_assets` wie `level_assets`, dazu je Basis-Asset des Levels mit Welt-Skin das Ersatz-Asset (B-994). Die
/// Basis bleibt in der Liste: Rückfall und Pfade, die die Skins nicht kennen, zeichnen weiter.
pub fn skinned_assets(level: &str, skins: Option<&Skins>) -> Vec<String> {
    let mut out = level_assets(level);
    let Some(s) = skins else {
        return out;
    };
    let extra: Vec<String> = out
        .iter()
        .filter_map(|a| s.get(a).map(|t| t.asset.to_string()))
        .collect();
    out.extend(extra);
    out.sort_unstable();
    out.dedup();
    out
}
