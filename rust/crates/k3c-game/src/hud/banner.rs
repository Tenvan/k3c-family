//! Port von `native/k3c-game/hud/banner.go`.
//!
//! Meldungen (Spiegel von HudScene.ts › eventText/showBanner und bannerQueue.ts, B-414): Ereignis → Text, Kürzen auf
//! eine Zeile. Reihenfolge und Dauer stehen in `fade.rs` (`Line`).
//!
//! Abweichung von Go: `numOf`/`strOf` lesen das Ereignis (`serde_json`-Map) wie `fx::effects`; sie sind hier nachgebaut,
//! nicht importiert (RU20.3).

use super::data::building_names;
use super::texts::{name_of, tf, tr};
use super::values::res_name;
use crate::view::frame::Event;
use crate::view::settings::LANGUAGE_ENGLISH;
use k3c_sim::state::Event as SimEvent;

/// Dauer einer Meldung in Sekunden; bei mehr als zwei wartenden die Hälfte.
pub const BANNER_SECONDS: f64 = 2.8;

/// BANNER_MAX_CHARS: längste Meldung in Zeichen; längerer Text wird mit „…“ gekürzt. Die längste Meldung der Texte
/// (Burgfall, 88 Zeichen) passt ganz (B-813); was nicht in die Zelle passt, zeichnet draw kleiner (fitPx).
pub const BANNER_MAX_CHARS: usize = 90;

/// fit_banner macht eine Meldung einzeilig (Umbrüche und Leerraum zu einem Leerzeichen) und kürzt sie auf max Zeichen.
pub fn fit_banner(text: &str, max_chars: usize) -> String {
    let one = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if one.chars().count() <= max_chars {
        return one;
    }
    let head: String = one.chars().take(max_chars - 1).collect();
    format!("{}…", head.trim_end_matches(' '))
}

/// event_text ist der Text der Meldung zu einem Ereignis der Simulation ("" = keine).
pub fn event_text(lang: &str, e: &Event) -> String {
    let d = &e.data;
    let key = format!("ev.{}", e.type_());
    match e.type_() {
        "skillPoint" | "castleFallen" | "stageSafe" => tr(lang, &key).to_string(),
        "crownStolen" | "crownTaken" | "crownRestored" | "crownPickedUp" | "crownFallen" => {
            tf(lang, &key, &[("p", (int_of(d, "player") + 1).into())])
        }
        // B-1490: der Kauf beim Händler ist sonst nicht zu sehen
        "traded" => {
            let amount = int_of(d, "amount");
            let key = if amount < 0 { "ev.sold" } else { "ev.traded" };
            let res = res_name(lang, &str_of(d, "resource"));
            let kv = [("p", (int_of(d, "player") + 1).into()), ("n", amount.abs().into())];
            let gold = ("gold", int_of(d, "gold").abs().into());
            tf(lang, key, &[kv[0].clone(), kv[1].clone(), gold, ("res", res.into())])
        }
        "destroyed" => tf(lang, &key, &[("name", site_name(lang, &str_of(d, "kind")).into())]),
        _ => String::new(),
    }
}

/// Der Burgfall in einem Satz (B-1435): welche Ebene, dann nur, was der König `monarch` wirklich verliert. Die Angaben
/// stehen im Ereignis (`k3c_sim::island::defeat::fall_event`).
pub fn fall_text(lang: &str, d: &SimEvent, monarch: i64) -> String {
    let unnamed = tf(lang, "ev.fallen", &[("name", str_of(d, "name").into())]);
    let fell = name_of(lang, "ev.fallen", &str_of(d, "biome"), &unnamed);
    let is = |key: &str| d.get(key).is_some_and(|v| v == true);
    let gold = d.get("gold").and_then(serde_json::Value::as_array);
    let mine = gold.is_some_and(|all| all.iter().any(|v| *v == monarch));
    let lost = [
        (is("hub"), "ev.lost.hub"),
        (mine, "ev.lost.gold"),
        (is("stock"), "ev.lost.stock"),
    ];
    let mut lost: Vec<&str> = lost
        .iter()
        .filter(|(on, _)| *on)
        .map(|(_, key)| tr(lang, key))
        .collect();
    if lost.is_empty() {
        lost.push(tr(lang, "ev.lost.none"));
    }
    format!("{fell}: {}", lost.join(", "))
}

/// site_name ist der Name einer Bauart aus `data/building-texts.json` (B-1432), sonst die ID.
pub fn site_name(lang: &str, kind: &str) -> String {
    let names = building_names().get(kind);
    names
        .map_or(kind, |n| if lang == LANGUAGE_ENGLISH { &n.en } else { &n.de })
        .to_string()
}

/// num_of liest eine Zahl aus einem Ereignis (ganze Zahl oder `f64`; fehlt: 0).
pub fn num_of(d: &SimEvent, key: &str) -> f64 {
    match d.get(key) {
        Some(serde_json::Value::Number(n)) => n.as_f64().unwrap_or(0.0),
        _ => 0.0,
    }
}

/// int_of: `num_of`, gerundet wie `math.Round`.
#[allow(clippy::cast_possible_truncation)]
pub fn int_of(d: &SimEvent, key: &str) -> i64 {
    num_of(d, key).round() as i64
}

/// str_of liest einen Text aus einem Ereignis ("" ohne Text).
pub fn str_of(d: &SimEvent, key: &str) -> String {
    match d.get(key) {
        Some(serde_json::Value::String(s)) => s.clone(),
        _ => String::new(),
    }
}

/// Ob ein Ereignis eine Meldung wert ist: was das Spiel wendet oder außerhalb des Bildes geschieht. Was
/// man sieht (Truhe, fertiger Bau, neuer Bogenschütze), bleibt still; Tag und Wellen haben ihre eigene Zeile.
pub fn worth_a_note(e: &Event) -> bool {
    matches!(
        e.type_(),
        "castleFallen"
            | "crownFallen"
            | "crownPickedUp"
            | "crownRestored"
            | "crownStolen"
            | "crownTaken"
            | "traded"
            | "destroyed"
            | "eventStarted"
            | "skillPoint"
            | "stageSafe"
    )
}
