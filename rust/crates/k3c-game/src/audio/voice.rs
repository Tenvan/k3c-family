//! Die gesprochenen Sätze des Intros (B-1520): Text der Einstellung, Klang-Slot, Datei unter `public/`.

pub const VOICE: &[(&str, &str, &str)] = &[
    ("Der Tank hält stand.", "voice.intro01", "audio/stimme/intro-01.ogg"),
    (
        "Der Zauberer ruft Feuer, Eis und Sturm.",
        "voice.intro02",
        "audio/stimme/intro-02.ogg",
    ),
    (
        "Der Heiler schützt, was lebt.",
        "voice.intro03",
        "audio/stimme/intro-03.ogg",
    ),
    (
        "Der Dieb kommt aus dem Schatten.",
        "voice.intro04",
        "audio/stimme/intro-04.ogg",
    ),
    (
        "Und tief im Wald wartet der Häuptling.",
        "voice.intro05",
        "audio/stimme/intro-05.ogg",
    ),
    (
        "Ein Wald. Ein Fluss. Eine Krone.",
        "voice.intro06",
        "audio/stimme/intro-06.ogg",
    ),
    (
        "Ein Feuer und ein paar Münzen.",
        "voice.intro07",
        "audio/stimme/intro-07.ogg",
    ),
    (
        "Aus einem Feuer wird eine Burg.",
        "voice.intro08",
        "audio/stimme/intro-08.ogg",
    ),
    ("Dann sinkt die Sonne.", "voice.intro09", "audio/stimme/intro-09.ogg"),
    (
        "Mit der Nacht kommt die Gier.",
        "voice.intro10",
        "audio/stimme/intro-10.ogg",
    ),
];

/// Slot zum Satz `line`, `None` ohne Aufnahme.
pub fn slot_of(line: &str) -> Option<&'static str> {
    VOICE.iter().find(|v| v.0 == line).map(|v| v.1)
}
