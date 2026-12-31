//! Die Worte der Schilder in beiden Sprachen. Der deutsche Text steht dort, wo ihn ein Schild zeigt, und ist zugleich der
//! Schlüssel; fehlt die Übersetzung, bleibt er stehen (ein Test hält Aufrufe und Tabelle gleich). Namen der Gebäude stehen in
//! `building_texts.rs`.

use crate::view::settings::LANGUAGE_ENGLISH;

/// Sprache der Schilder.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Lang {
    #[default]
    De,
    En,
}

/// Deutsch → Englisch.
pub(super) const WORDS: [(&str, &str); 132] = [
    (",", "."),
    ("Alle zum bedrohten Tor", "All to the threatened gate"),
    ("Alle {n} Meister sind da", "All {n} masters are here"),
    ("Angriff", "Attack"),
    ("Aufbauen", "Rebuild"),
    ("Ausbauen", "Upgrade"),
    ("Ausbildung", "Training"),
    ("Ausdauer", "Stamina"),
    ("Banner", "Banner"),
    ("Bauabschnitt {n} von {m}", "Building stage {n} of {m}"),
    ("Bauen", "Build"),
    ("Baumeister", "Builder"),
    ("Baumschule trägt {n}-fach", "Nursery yields {n} times"),
    ("Bauplatz", "Unbuilt"),
    ("Bergmann", "Miner"),
    ("Beutel fasst nur {n}", "Purse holds only {n}"),
    ("Bleibt als Held", "Stays as a hero"),
    ("Blick der Sphinx", "Gaze of the sphinx"),
    ("Bogen", "Bow"),
    ("Die Flut ist da", "The flood is here"),
    ("Die Gruppen sind schon draußen", "The groups are already out"),
    ("Dir fehlen {n} Gold", "You need {n} more gold"),
    ("Ein Versuch, kostenlos", "One try, free"),
    ("Einsiedler", "Hermit"),
    ("Eisen", "Iron"),
    (
        "Erholt sich im Wald doppelt so schnell",
        "Recovers twice as fast in the forest",
    ),
    (
        "Erholt sich im Wald {n}-mal so schnell",
        "Recovers {n} times as fast in the forest",
    ),
    ("Erst Bäume roden", "Clear the trees first"),
    ("Erst ab Burg Stufe {n}", "Needs castle level {n}"),
    ("Es ist dein bis zum Morgen", "Yours until morning"),
    ("Fertig", "Complete"),
    ("Galoppiert nachts, ohne zu ermüden", "Gallops at night without tiring"),
    ("Gebaut wird erst am Tag", "Work resumes by day"),
    ("Gegner vor ihm werden langsamer", "Slows the enemies ahead of it"),
    ("Gehört dir", "Yours"),
    ("Geselle", "Journeyman"),
    ("Gibt", "Gives"),
    ("Gold", "gold"),
    ("Gürtel", "Tool belt"),
    ("Hat heute schon geblickt", "Has gazed tonight"),
    ("Heilt Leute in seiner Nähe", "Heals people nearby"),
    ("Held ernennen", "Name a hero"),
    ("Heute Nacht", "Tonight"),
    ("Heute kein Gast", "No guest today"),
    ("Heute keine Welle", "No wave tonight"),
    ("Hochwasser", "High water"),
    ("Holz", "Wood"),
    ("Hält doppelt so lange durch", "Lasts twice as long"),
    ("Hält {n} % länger durch", "Lasts {n} % longer"),
    ("In 1 Nacht", "In 1 night"),
    ("In {n} Nächten", "In {n} nights"),
    ("Kaserne bauen", "build barracks"),
    ("Katana", "Katana"),
    ("Kaufen", "Buy"),
    ("Kein Gegner am Tor", "No enemy at the gate"),
    ("Kein Ziel auf dieser Seite", "No target on this side"),
    ("Kein freier Krieger", "No free warrior"),
    ("Keine Flut in Sicht", "No flood in sight"),
    ("Kommt heute von links", "Comes from the left"),
    ("Kommt heute von rechts", "Comes from the right"),
    ("Krieger", "warriors"),
    ("Kristall", "Crystal"),
    ("Kupfer", "Copper"),
    ("Leer, lädt am Tag", "Empty, charges by day"),
    ("Limit {n}/{m}: Kaserne bauen", "Limit {n}/{m}: add barracks"),
    ("Material laden", "Load supplies"),
    ("Meister wartet", "A master waits"),
    ("Münzen laden", "Load coins"),
    ("Nur bei rotem Mond", "Only under a red moon"),
    ("Nächste Flut", "Next flood"),
    ("Nächster am Morgen", "Next one at dawn"),
    ("Nächster in {n} Tagen", "Next one in {n} days"),
    ("Pause noch {n} s", "Rests {n} s more"),
    ("Portal: Reiseziele ansehen", "Portal: show destinations"),
    ("Regal ist voll", "Shelf is full"),
    ("Reiche Ernte", "Rich harvest"),
    ("Rennt Gegner im Galopp um", "Runs enemies down at a gallop"),
    ("Ruf wirkt noch {n} s", "Call lasts {n} s more"),
    ("Rückzug", "Retreat"),
    ("Rüstung", "Armor"),
    ("Schiff voll", "Ship is full"),
    ("Schild", "Shield"),
    ("Schläft bis zur Nacht", "Sleeps until night"),
    ("Schnellreiseportal", "Travel portal"),
    ("Schritt {n} von {m}", "Step {n} of {m}"),
    ("Schwert", "Sword"),
    ("Schwert ziehen", "Pull the sword"),
    ("Schützen", "archers"),
    ("Soldatenlimit", "Troop limit"),
    ("Sonnenstrahl", "Sunbeam"),
    ("Stein", "Stone"),
    ("Stufe {n}", "Level {n}"),
    ("Stärkste Welle", "Strongest wave"),
    ("Tempo", "Speed"),
    ("Tiefe", "Depth"),
    ("Tor-Material fehlt", "gate material missing"),
    ("Trommel schlagen", "Beat the drum"),
    ("Truppe laden", "Load troops"),
    ("Versuch vorbei", "Your try is over"),
    ("Voll geladen", "Fully charged"),
    ("Wach, wartet auf Gegner", "Awake, waits for enemies"),
    ("Wartet auf Bauer", "Waiting for a worker"),
    ("Wartet auf Material", "Waiting for material"),
    ("Wird gerade gebaut", "Being built"),
    ("Wittert alle Gegner der Ebene", "Scents every enemy of the level"),
    ("Zeigt sich am Abend", "Shows at dusk"),
    ("Zieht eine Glutspur", "Leaves a trail of embers"),
    ("Zu {n} % geladen", "{n} % charged"),
    ("alle hierher", "everyone here"),
    ("ausbauen", "upgrade"),
    ("bringt", "earns"),
    ("Treu, ohne besondere Stärke", "Loyal, no special strength"),
    ("Tausch kostet nichts", "Swap is free"),
    ("dein Pferd", "your horse"),
    ("dein Tier", "your mount"),
    ("erst roden", "clear first"),
    ("gebaut", "built"),
    ("hält {n} statt {m} aus", "{n} instead of {m} HP"),
    ("lädt Truppen und Material", "carries troops and goods"),
    ("verschüttet", "buried"),
    ("voll ausgebaut", "fully upgraded"),
    ("wartet auf Bauer", "waiting for a worker"),
    ("wartet auf Material", "waiting for material"),
    ("wartet: Gefahr", "waiting: danger"),
    ("wirkt selbst Zauber", "casts its own spells"),
    ("wächst mit der Burg", "grows with the castle"),
    ("zum halben Preis", "at half the price"),
    ("{n} % schneller im Galopp", "Gallops {n} % faster"),
    ("{n} % schneller und ausdauernder", "{n} % faster, with more stamina"),
    ("{n} statt {m} Kämpfer", "{n} instead of {m} fighters"),
    ("{n} von {m} Plätzen besetzt", "{n} of {m} seats taken"),
    ("{n} von {m} im Regal", "{n} of {m} on the shelf"),
];

impl Lang {
    /// Sprache der Einstellungen (`Settings::language`).
    pub fn of(language: &str) -> Lang {
        if language == LANGUAGE_ENGLISH {
            Lang::En
        } else {
            Lang::De
        }
    }

    /// Der Text `de` in dieser Sprache.
    pub fn say(self, de: &str) -> &str {
        if self == Lang::De {
            return de;
        }
        WORDS.iter().find(|(d, _)| *d == de).map_or(de, |(_, en)| en)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Texte in `say("…")` des Quelltexts.
    fn said(src: &str) -> Vec<&str> {
        src.split("say(\"")
            .skip(1)
            .filter_map(|s| s.split('"').next())
            .collect()
    }

    #[test]
    fn jedes_gesagte_wort_hat_englisch() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/props");
        let mut found = 0;
        for e in std::fs::read_dir(dir).expect("props") {
            let path = e.expect("Eintrag").path();
            if path.ends_with("words.rs") {
                continue;
            }
            let src = std::fs::read_to_string(&path).expect("Quelltext");
            for word in said(&src) {
                found += 1;
                let known = WORDS.iter().any(|(d, _)| *d == word);
                assert!(known, "{}: „{word}“ hat keine Übersetzung", path.display());
            }
        }
        assert!(found > 20, "nur {found} Aufrufe gefunden");
    }

    #[test]
    fn deutsch_bleibt_und_unbekanntes_faellt_zurueck() {
        assert_eq!(Lang::De.say("Kaufen"), "Kaufen");
        assert_eq!(Lang::of("en").say("Kaufen"), "Buy");
        assert_eq!(Lang::En.say("Unbekannt"), "Unbekannt");
        assert_eq!(Lang::of("de"), Lang::De);
    }
}
