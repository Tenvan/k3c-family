# rust/crates/k3c-game/src/audio/

## Responsibility

Ton im nativen Spiel: Klang-Effekte, Menü-Klänge, Musik nach Tageszeit und Gefahr, Umgebung (Wald, Fluss, Feuer, Wetter,
Hufschlag) zur Lage des Frames. Ohne Gerät, bei Treiberfehler, ohne Ton-Dateien, in Tests und im Aufnahme-Modus bleibt das
Spiel stumm, nie ein Absturz.

## Design

Zwei Schichten. Planer (reine Logik, getestet):

- `register.rs`: Slot-Register `Register` (Busse `sfx`, `music`, `ambient`; Mischpegel; Fackel-Versätze aus `light.json`), `load_register`, Skill-Slots. `tuning.rs`: Stellwerte aus `data/sounds.json` › `mischung`: `Landscape` (Pegel, Reichweiten, Gangarten der Umgebung), `Times` (Musikwechsel) und `Fight` (Nahkampf, Zauber bei Nacht), samt Prüfung; `Echoes` = Hall je Ebene (`raeume`: `anteil` der Effekte, `hufe` des Hufschlags).
- `events.rs` (Ereignis → `SoundCue`, gegebene Münze nach ihrem Ziel in `give_slot`, Menü-Aktion → Klang in `cue_slot`, `attenuation`, `night_gain`, Wetter) und `ears.rs` (sichtbarer Ausschnitt je lokalem Spieler; das lauteste Ohr gilt).
- `danger.rs` (`Watch`: Angriff ab der Warteschlange der Welle, Wachen nur in der Nähe, Boss ab der Sicht eines Spielers, besiegt oder weggeritten), `music.rs` (`MusicState`, Übergangstabelle, Zeiten der Wechsel `change`, `Score`), `deck.rs` (`Deck`: Pegel der bis zu vier klingenden Stücke, einmalige Stücke), `duck.rs` (Absenken unter Warnglocken).
- `delay.rs` (`Delay`): Treffer an Gegnern, ihr Tod und der Fall des Bosses klingen erst, wenn der Zauber desselben Bilds einschlägt (`art::spelltime`). Ein Gewitter trifft in jedem Takt, solange die Welt es führt (`w.storms`); hörbar ist sein Einschlag und danach alle 0,4 s ein Treffer. Auch die Entwarnung wartet auf den Einschlag (`falling`). In der Pause steht alles Wartende mit dem Bild.
- `clash.rs` (`Clash`): Schlag und Treffer im Nahkampf unter den Zaubern halten, dichte Folgen treten zurück (`mischung.kampf`, `tuning::Fight`).
- `tape.rs` (nur Tests): Tonband statt Soundkarte (48 kHz, Stereo) mit denselben Räumen und demselben Begrenzer (`k3c_platform::{Hall, Limiter}`); damit schreibt `ride_tests.rs` den Ritt vom Wald in die Höhle (`K3C_RITT`) und `game/film/soundtrack_tests.rs` die Tonspur des Startfilms.
- `ambient.rs` (`Ambience`): Schichten mit nachgeführtem Pegel aus Tageszeit, Baumdichte und Abstand; Hufschlag je Gangart; in der Pause gedämpft.
- `depths.rs` (`LEVELS`): je Ebene unter Tage Musik, Teppich, Hufschlag, Raum und Klang der Ankunft über die Biom-ID; `ahead` nennt die Klänge der Ebene, vor deren Eingang oder Treppe ein Spieler steht (`Mix::soon`), damit der Wechsel ohne Lücke einsetzt. Bei zwei Spielern in verschiedenen Stufen teilt `ambient.rs` die Umgebung nach Spielern, die Musik folgt der flachsten Tiefe.
- `omen.rs`: Vorbote beim Ausholen (`windup`), mit Mindestabstand aus `data/sounds.json` (`mischung.vorbote`), damit die Flammenspur nicht trommelt.
- `mix.rs` (`Planner`, `Mix`): alles zusammen je Takt. `Frame::scenery`: Hinter dem Menü nur Menüstück und Landschaft; der Startfilm klingt wie ein Spieltag und endet im Menüstück. `Mix::bell` ist die Glocke einer Welle als Ersatz für das Horn.

Gerät: `bank.rs` (kurze Effekte, beim ersten hörbaren Mix geladen), `store.rs` (`Store`: Musik, Umgebung und lange Effekte (`bank::in_background`),
in einem eigenen Faden dekodiert, nach einer Minute ohne Nutzung freigegeben; Warnung, Kampf, Entwarnung, Boss, Hufschlag und
Zauber bleiben geladen; fällt der Faden aus, steht das einmal im Log), `takes.rs` (`Takes`: Fassungen `:2` bis `:5` eines Klangs reihum), `output.rs` (`Output`-Trait, `Silent`, `Device` über
`k3c_platform::AudioOut`; hält laufende Effekte in der Pause an, Klänge der Bedienung nicht, schickt Klänge unter Tage in ihren Raum) und `speech.rs` (der Erzähler der Filme: eine Stimme, blendet beim Abbruch in rund 0,15 s aus; seine Sätze lädt der Vorrat erst mit dem Film) und `tracks.rs` (`follow` hält die langen Stimmen auf Stand und wiederholt abgewiesene Starts, Effekte belegen
höchstens `MAX_EFFECTS` Stimmen, die Glocke läutet nur, wenn das Horn nicht zu hören ist). `mod.rs`: `Sound { plan: Planner, out: Box<dyn Output> }`, `Sound::new` (stumm in Tests oder bei
fehlendem Register), `new_silent`, `new_sound`. Tests nehmen `NullAudio` oder `testutil::FakeAudio`.

## Flow

`Sound` ist `view::layer::Listener`: je Takt einmal `listen`, `Planner::plan` leitet aus dem Frame (Ereignisse, Cues,
Zellen, Welt) den `Mix` ab, `Output` spielt ihn über das Gerät. Ein Angriff: Warnung sofort, Kampf nach 16,4 s, Entwarnung
mit dem letzten Gegner, danach die Tageszeit. Ein Boss im Bild hat sein eigenes Stück; im Startfilm entscheidet `Frame::tone`. Im Aufnahme-Modus (`Frame::recording`) wird gerechnet, aber nicht ausgegeben.

## Integration

- Abhängigkeiten: `art::spelltime`, `k3c_platform` (`AudioOut`, `decode_audio`, Log), `k3c_data::light`, `view::frame::Frame`, `view::layer::Listener`; Dateien unter `public/audio/` (Musik, Umgebung, Zauber und Fall des Bosses aus `tools/soundpaint`).
- Konsument: `game` (Paketbildung).
- `level_tests.rs` misst Menüklänge und Pfeilhagel gegen die Musik auf dem Tonband.
- `day_tests.rs` spielt einen Tag im Zeitraffer; mit `K3C_KLANG_SPUR=<Datei>` schreibt er die Pegel für den Mitschnitt der Vorschau (`tools/soundpaint/dayTrack.ts`).
