//! Die gesprochenen Sätze des Intros (B-1520, B-1522): Text der Einstellung, Name, Datei unter `public/`. Jeder Satz
//! liegt deutsch und englisch vor; Texte und Töne entstehen aus `tools/tts/intro.json` mit `tools/tts/sprechen.py`.

#[path = "voice_tales.rs"]
mod tales;

const INTRO: &[(&str, &str, &str)] = &[
    (
        "Tief im Wald, wo der Fluss am leisesten fließt, reitet ein König und sucht eine neue Heimat.",
        "voice.intro01",
        "audio/stimme/intro-01.ogg",
    ),
    (
        "Deep in the forest, where the river runs quietest, a king rides out to find a new home.",
        "voice.intro01en",
        "audio/stimme/intro-01-en.ogg",
    ),
    (
        "An einem kleinen Feuer findet er Menschen, die nichts mehr haben als Hoffnung. Ein paar Münzen genügen, und sie folgen ihm.",
        "voice.intro02",
        "audio/stimme/intro-02.ogg",
    ),
    (
        "By a small fire he finds people who have nothing left but hope. A few coins are enough, and they follow him.",
        "voice.intro02en",
        "audio/stimme/intro-02-en.ogg",
    ),
    (
        "Stein um Stein, Winter um Winter, wird aus dem Feuer eine Burg.",
        "voice.intro03",
        "audio/stimme/intro-03.ogg",
    ),
    (
        "Stone by stone, winter by winter, the fire becomes a castle.",
        "voice.intro03en",
        "audio/stimme/intro-03-en.ogg",
    ),
    (
        "Doch jeden Abend, wenn die Sonne hinter den Bäumen versinkt, treibt er sein Pferd nach Hause.",
        "voice.intro04",
        "audio/stimme/intro-04.ogg",
    ),
    (
        "But every evening, when the sun sinks behind the trees, he spurs his horse for home.",
        "voice.intro04en",
        "audio/stimme/intro-04-en.ogg",
    ),
    (
        "Denn mit der Nacht kommt die Gier. Und sie will nur eines: die Krone.",
        "voice.intro05",
        "audio/stimme/intro-05.ogg",
    ),
    (
        "For with the night comes the greed. And it wants only one thing: the crown.",
        "voice.intro05en",
        "audio/stimme/intro-05-en.ogg",
    ),
    (
        "Da stellt sich der Tank vor die Seinen und weicht keinen Schritt.",
        "voice.intro06",
        "audio/stimme/intro-06.ogg",
    ),
    (
        "Then the tank steps in front of his people, and does not yield an inch.",
        "voice.intro06en",
        "audio/stimme/intro-06-en.ogg",
    ),
    (
        "Der Zauberer ruft Feuer, Eis und Sturm, bis die Nacht taghell wird.",
        "voice.intro07",
        "audio/stimme/intro-07.ogg",
    ),
    (
        "The mage calls fire, ice and storm, until the night is bright as day.",
        "voice.intro07en",
        "audio/stimme/intro-07-en.ogg",
    ),
    (
        "Der Heiler hält seine Hand über alles, was lebt.",
        "voice.intro08",
        "audio/stimme/intro-08.ogg",
    ),
    (
        "The healer holds a hand over everything that lives.",
        "voice.intro08en",
        "audio/stimme/intro-08-en.ogg",
    ),
    (
        "Und der Dieb? Den sieht man erst, wenn es zu spät ist.",
        "voice.intro09",
        "audio/stimme/intro-09.ogg",
    ),
    (
        "And the thief? You only see him when it is too late.",
        "voice.intro09en",
        "audio/stimme/intro-09-en.ogg",
    ),
    (
        "Nur einer fürchtet sie nicht. Tief im Wald wartet der Häuptling.",
        "voice.intro10",
        "audio/stimme/intro-10.ogg",
    ),
    (
        "Only one does not fear them. Deep in the forest, the chieftain is waiting.",
        "voice.intro10en",
        "audio/stimme/intro-10-en.ogg",
    ),
];

/// Alle Aufnahmen: der Startfilm und die Intros der Welten.
pub fn all() -> impl Iterator<Item = &'static (&'static str, &'static str, &'static str)> {
    INTRO.iter().chain(tales::TALES)
}

/// Datei zum Satz `line` in seiner Sprache, `None` ohne Aufnahme.
pub fn file_of(line: &str) -> Option<&'static str> {
    all().find(|v| v.0 == line).map(|v| v.2)
}

/// Name zum Satz `line` in seiner Sprache, `None` ohne Aufnahme.
#[cfg(test)]
pub fn slot_of(line: &str) -> Option<&'static str> {
    all().find(|v| v.0 == line).map(|v| v.1)
}
