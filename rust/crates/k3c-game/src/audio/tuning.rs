//! Stellwerte der Umgebung und der Musikwechsel aus data/sounds.json › mischung (B-1338): Pegel, Reichweiten, Gangarten und
//! Zeiten. `register` liest sie mit den Slots und prüft sie; ein fehlender oder unsinniger Wert ist ein Fehler.

use serde::Deserialize;

use super::deck::Change;

/// Abschnitt `landschaft`: Pegel 0 … 1 vor dem Bus, Abstände in Units, Zeiten in Sekunden bis fast zum Ziel (95 %).
/// Die Dateien sind alle gleich laut (-26 LUFS), die Pegel sind also die Mischung.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Landscape {
    #[serde(rename = "wind")]
    pub wind: f64,
    /// kommt im dichten Wald dazu (Laub)
    #[serde(rename = "windImWald")]
    pub wind_wood: f64,
    #[serde(rename = "fluss")]
    pub river: River,
    #[serde(rename = "voegelMorgen")]
    pub birds_dawn: f64,
    #[serde(rename = "voegelTag")]
    pub birds_day: f64,
    #[serde(rename = "grillen")]
    pub crickets: f64,
    #[serde(rename = "kauz")]
    pub owl: f64,
    /// Anteil, der ohne Bäume bleibt
    #[serde(rename = "voegelOhneWald")]
    pub birds_open: f64,
    #[serde(rename = "grillenOhneWald")]
    pub crickets_open: f64,
    #[serde(rename = "kauzOhneWald")]
    pub owl_open: f64,
    /// Anteil der Vögel, solange ein Angriff läuft
    #[serde(rename = "voegelBeiGefahr")]
    pub birds_danger: f64,
    /// Sturm und Flut, überall gleich laut
    #[serde(rename = "wetter")]
    pub weather: f64,
    #[serde(rename = "lagerfeuer")]
    pub campfire: f64,
    #[serde(rename = "fackel")]
    pub torch: f64,
    /// Anteil der Fackeln bei hellem Tag
    #[serde(rename = "fackelAmTag")]
    pub torch_day: f64,
    /// Faktor in der Pause: gedämpft statt abgeschnitten
    #[serde(rename = "inPause")]
    pub pause: f64,
    /// Umkreis um die Bildmitte, in dem Bäume zum Wald zählen, und die Zahl, ab der er dicht ist
    #[serde(rename = "waldUmkreis")]
    pub grove_radius: f64,
    #[serde(rename = "waldDicht")]
    pub grove_full: f64,
    #[serde(rename = "lagerfeuerReichweite")]
    pub campfire_reach: f64,
    #[serde(rename = "fackelReichweite")]
    pub torch_reach: f64,
    /// bis zu diesem Abstand steht man am Feuer
    #[serde(rename = "amFeuer")]
    pub at_fire: f64,
    #[serde(rename = "tiefe")]
    pub depth: Deep,
    #[serde(rename = "gleitenWald")]
    pub slow: f64,
    #[serde(rename = "gleitenFeuer")]
    pub near: f64,
    #[serde(rename = "gleitenGrillen")]
    pub hush: f64,
    #[serde(rename = "gleitenHufe")]
    pub hooves: f64,
    /// so viel schneller gleiten die Schichten im Startfilm (alle paar Sekunden ein Schnitt)
    #[serde(rename = "filmTempo")]
    pub film_pace: f64,
    #[serde(rename = "schritt")]
    pub walk: Gait,
    #[serde(rename = "trab")]
    pub trot: Gait,
    #[serde(rename = "galopp")]
    pub gallop: Gait,
}

/// Der Fluss je Tageszeit.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct River {
    #[serde(rename = "morgen")]
    pub dawn: f64,
    #[serde(rename = "tag")]
    pub day: f64,
    #[serde(rename = "abend")]
    pub dusk: f64,
    #[serde(rename = "nacht")]
    pub night: f64,
}

/// Die Umgebung unter Tage.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Deep {
    /// der Klangteppich der Ebene
    #[serde(rename = "teppich")]
    pub carpet: f64,
    /// Der Fluss fließt auch hier, unabhängig von der Tageszeit.
    #[serde(rename = "fluss")]
    pub river: f64,
    /// So schnell blendet die Umgebung beim Wechsel der Stufe über.
    #[serde(rename = "gleiten")]
    pub glide: f64,
}

/// Der Nachhall einer Ebene (Abschnitt `raeume`, Schlüssel = Biom).
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Echoes {
    /// Sekunden bis zum Verklingen
    #[serde(rename = "nachhall")]
    pub seconds: f64,
    /// Sekunden bis zum ersten Rückwurf
    #[serde(rename = "vorlauf")]
    pub before: f64,
    /// Oberhalb dieser Frequenz in Hz schlucken die Wände
    #[serde(rename = "hoehen")]
    pub tone: f64,
    /// Anteil der Effekte, der in den Raum geht
    #[serde(rename = "anteil")]
    pub share: f64,
    /// Anteil des Hufschlags; mehr als bei den Effekten, am Hall hört man die Höhle (B-1560)
    #[serde(rename = "hufe")]
    pub hooves: f64,
}

impl Echoes {
    pub fn check(&self, biome: &str) -> Result<(), String> {
        let section = format!("raeume › {biome}");
        each(
            &section,
            &[("anteil", self.share), ("hufe", self.hooves)],
            level,
            "nicht in [0, 1]",
        )?;
        let sizes = [
            ("nachhall", self.seconds),
            ("vorlauf", self.before),
            ("hoehen", self.tone),
        ];
        each(&section, &sizes, positive, "nicht größer als 0")
    }
}

/// Eine Gangart: ab diesem Tempo (Units/s), Pegel des Hufschlags.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Gait {
    #[serde(rename = "ab")]
    pub from: f64,
    #[serde(rename = "pegel")]
    pub level: f64,
}

/// Abschnitt `uebergaenge`: Zeiten der Musikwechsel in Sekunden (`music::change`). Der Null-Wert (Register ohne Abschnitt,
/// Tests) wechselt hart.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Times {
    /// das erste Stück nach dem Start
    #[serde(rename = "beginn")]
    pub first: Change,
    #[serde(rename = "tageszeit")]
    pub daytime: Change,
    /// zwischen Oberfläche und Tiefe und von Ebene zu Ebene
    #[serde(rename = "ebene")]
    pub level: Change,
    /// ins Hauptmenü, aus dem Menü und aus einem Kampf ohne Entwarnung
    #[serde(rename = "menue")]
    pub menu: Change,
    #[serde(rename = "warnung")]
    pub warning: Change,
    #[serde(rename = "kampf")]
    pub battle: Change,
    #[serde(rename = "entwarnung")]
    pub clear: Change,
    /// von der Entwarnung zurück zur Tageszeit; die Entwarnung klingt dabei zu Ende
    #[serde(rename = "rueckkehr")]
    pub back: Change,
    #[serde(rename = "niederlage")]
    pub defeat: Change,
    /// Einsatz des Kampfs nach Beginn der Warnung: sechs Dreiertakte im Tempo 66, beide Stücke teilen den Puls
    #[serde(rename = "kampfNach")]
    pub battle_after: f64,
    /// Einsatz der Tageszeit nach Beginn der Entwarnung, unter ihrem letzten Akkord
    #[serde(rename = "rueckkehrNach")]
    pub back_after: f64,
    /// Länge der einmaligen Stücke
    #[serde(rename = "warnungDauer")]
    pub warning_length: f64,
    #[serde(rename = "entwarnungDauer")]
    pub clear_length: f64,
    /// Leiser als mit dieser Lautstärke gilt das Horn als überhörbar: Dann läutet die Glocke.
    #[serde(rename = "hornHoerbarAb")]
    pub horn_audible: f64,
}

/// Abschnitt `vorbote`: Mindestabstände des Klangs vor einem Flächenschlag (`omen`), in Sekunden.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Omen {
    #[serde(rename = "abstand")]
    pub gap: f64,
    /// für die Flammenspur
    #[serde(rename = "spur")]
    pub trail: f64,
}

/// Abschnitt `kampf`: wie laut Schlag und Treffer klingen, damit ein Nahkampf unter den Zaubern bleibt (`clash`), und wie
/// laut Zauber nachts sind.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Fight {
    /// Pegel beider Klänge vor dem Bus (ihre Dateien sind lauter als alle Zauber)
    #[serde(rename = "pegel")]
    pub level: f64,
    /// im selben Takt klingt der leisere höchstens mit diesem Anteil des lauteren
    #[serde(rename = "zusammen")]
    pub together: f64,
    /// Pegel eines Schlags gleich nach dem vorigen
    #[serde(rename = "folge")]
    pub again: f64,
    /// Sekunden Ruhe, bis ein Schlag wieder voll klingt
    #[serde(rename = "erholung")]
    pub rest: f64,
    /// Pegel der Zauber bei Nacht; alles andere dämpft `events::night_gain`
    #[serde(rename = "zauberNachts")]
    pub spell_night: f64,
}

impl Fight {
    /// Pegel und Anteile in [0, 1], die Erholung größer 0.
    pub fn check(&self) -> Result<(), String> {
        let levels = [
            ("pegel", self.level),
            ("zusammen", self.together),
            ("folge", self.again),
            ("zauberNachts", self.spell_night),
        ];
        each("kampf", &levels, level, "nicht in [0, 1]")?;
        each("kampf", &[("erholung", self.rest)], positive, "nicht größer als 0")
    }
}

/// Prüft benannte Werte; der erste, der `ok` nicht erfüllt, ist der Fehler.
fn each(section: &str, values: &[(&str, f64)], ok: fn(f64) -> bool, want: &str) -> Result<(), String> {
    match values.iter().find(|(_, v)| !ok(*v)) {
        Some((key, v)) => Err(format!("❌ data/sounds.json › mischung › {section}: {key} {v} {want}")),
        None => Ok(()),
    }
}

fn level(v: f64) -> bool {
    (0.0..=1.0).contains(&v)
}

fn positive(v: f64) -> bool {
    v > 0.0 && v.is_finite()
}

impl Landscape {
    /// Pegel und Anteile in [0, 1], Abstände und Zeiten größer 0, die Gangarten aufsteigend ab dem Stand.
    pub fn check(&self) -> Result<(), String> {
        let levels = [
            ("wind", self.wind),
            ("windImWald", self.wind_wood),
            ("fluss.morgen", self.river.dawn),
            ("fluss.tag", self.river.day),
            ("fluss.abend", self.river.dusk),
            ("fluss.nacht", self.river.night),
            ("voegelMorgen", self.birds_dawn),
            ("voegelTag", self.birds_day),
            ("grillen", self.crickets),
            ("kauz", self.owl),
            ("voegelOhneWald", self.birds_open),
            ("grillenOhneWald", self.crickets_open),
            ("kauzOhneWald", self.owl_open),
            ("voegelBeiGefahr", self.birds_danger),
            ("tiefe.teppich", self.depth.carpet),
            ("tiefe.fluss", self.depth.river),
            ("wetter", self.weather),
            ("lagerfeuer", self.campfire),
            ("fackel", self.torch),
            ("fackelAmTag", self.torch_day),
            ("inPause", self.pause),
            ("schritt.pegel", self.walk.level),
            ("trab.pegel", self.trot.level),
            ("galopp.pegel", self.gallop.level),
        ];
        each("landschaft", &levels, level, "nicht in [0, 1]")?;
        let sizes = [
            ("waldUmkreis", self.grove_radius),
            ("waldDicht", self.grove_full),
            ("lagerfeuerReichweite", self.campfire_reach),
            ("fackelReichweite", self.torch_reach),
            ("amFeuer", self.at_fire),
            ("tiefe.gleiten", self.depth.glide),
            ("gleitenWald", self.slow),
            ("gleitenFeuer", self.near),
            ("gleitenGrillen", self.hush),
            ("gleitenHufe", self.hooves),
            ("filmTempo", self.film_pace),
        ];
        each("landschaft", &sizes, positive, "nicht größer als 0")?;
        let from = [self.walk.from, self.trot.from, self.gallop.from];
        if from[0] != 0.0 || !(from[0] < from[1] && from[1] < from[2]) {
            return Err(format!(
                "❌ data/sounds.json › mischung › landschaft: Gangarten ab {from:?} nicht aufsteigend ab 0"
            ));
        }
        Ok(())
    }
}

impl Times {
    /// Zeiten endlich und nicht negativ (`aus` darf fehlen), Kampf und Rückkehr setzen vor dem Ende von Warnung und
    /// Entwarnung ein.
    pub fn check(&self) -> Result<(), String> {
        let changes = [
            ("beginn", self.first),
            ("tageszeit", self.daytime),
            ("ebene", self.level),
            ("menue", self.menu),
            ("warnung", self.warning),
            ("kampf", self.battle),
            ("entwarnung", self.clear),
            ("rueckkehr", self.back),
            ("niederlage", self.defeat),
        ];
        for (key, c) in changes {
            let good = |v: f64| v >= 0.0 && v.is_finite();
            if c.out.is_nan() || c.out < 0.0 || !good(c.wait) || !good(c.rise) {
                return Err(format!(
                    "❌ data/sounds.json › mischung › uebergaenge: {key} aus {} / pause {} / ein {} ungültig",
                    c.out, c.wait, c.rise
                ));
            }
        }
        let lengths = [
            ("kampfNach", self.battle_after),
            ("rueckkehrNach", self.back_after),
            ("warnungDauer", self.warning_length),
            ("entwarnungDauer", self.clear_length),
        ];
        each("uebergaenge", &lengths, positive, "nicht größer als 0")?;
        each(
            "uebergaenge",
            &[("hornHoerbarAb", self.horn_audible)],
            level,
            "nicht in [0, 1]",
        )?;
        if self.battle_after > self.warning_length || self.back_after > self.clear_length {
            return Err(format!(
                "❌ data/sounds.json › mischung › uebergaenge: kampfNach {} / rueckkehrNach {} hinter dem Ende des Stücks",
                self.battle_after, self.back_after
            ));
        }
        Ok(())
    }
}

#[cfg(test)]
#[path = "tuning_tests.rs"]
mod tuning_tests;
