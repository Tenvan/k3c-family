# rust/crates/k3c-game/src/audio/

## Responsibility

Ton im nativen Spiel: Klang-Effekte, Menü-Klänge, Musik nach Tageszeit und Gefahr, Umgebung (Wald, Fluss, Feuer, Wetter,
Hufschlag) zur Lage des Frames. Ohne Gerät, bei Treiberfehler, ohne Ton-Dateien, in Tests und im Aufnahme-Modus bleibt das
Spiel stumm, nie ein Absturz.

## Design

Zwei Schichten. Planer (reine Logik, getestet):

- `register.rs`: Slot-Register `Register` (Busse `sfx`, `music`, `ambient`; Mischpegel; Fackel-Versätze aus `light.json`), `load_register`, Skill-Slots. `tuning.rs`: Stellwerte aus `data/sounds.json` › `mischung`: `Landscape` (Pegel, Reichweiten, Gangarten der Umgebung) und `Times` (Musikwechsel), samt Prüfung.
- `events.rs` (Ereignis → `SoundCue`, `attenuation`, `night_gain`, Wetter) und `ears.rs` (sichtbarer Ausschnitt je lokalem Spieler; das lauteste Ohr gilt).
- `danger.rs` (`Watch`: Angriff ab der Warteschlange der Welle, Wachen nur in der Nähe, besiegt oder weggeritten), `music.rs` (`MusicState`, Übergangstabelle, Zeiten der Wechsel `change`, `Score`), `deck.rs` (`Deck`: Pegel der bis zu vier klingenden Stücke, einmalige Stücke), `duck.rs` (Absenken unter Warnglocken).
- `ambient.rs` (`Ambience`): Schichten mit nachgeführtem Pegel aus Tageszeit, Baumdichte und Abstand; Hufschlag je Gangart; in der Pause gedämpft.
- `mix.rs` (`Planner`, `Mix`): alles zusammen je Takt. `Frame::scenery`: Hinter dem Menü nur Menüstück und Landschaft; der Startfilm klingt wie ein Spieltag und endet im Menüstück. `Mix::bell` ist die Glocke einer Welle als Ersatz für das Horn.

Gerät: `atlas.rs` und `bank.rs` (kurze Effekte, beim ersten hörbaren Mix geladen), `store.rs` (`Store`: Musik und Umgebung,
in einem eigenen Faden dekodiert, nach einer Minute ohne Nutzung freigegeben; Warnung, Kampf, Entwarnung und Hufschlag
bleiben geladen; fällt der Faden aus, steht das einmal im Log), `output.rs` (`Output`-Trait, `Silent`, `Device` über
`k3c_platform::AudioOut`: `follow` hält die langen Stimmen auf Stand und wiederholt abgewiesene Starts, Effekte belegen
höchstens `MAX_EFFECTS` Stimmen, die Glocke läutet nur, wenn das Horn nicht zu hören ist). `mod.rs`: `Sound { plan: Planner, out: Box<dyn Output> }`, `Sound::new` (stumm in Tests oder bei
fehlendem Register), `new_silent`, `new_sound`. Tests nehmen `NullAudio` oder `testutil::FakeAudio`.

## Flow

`Sound` ist `view::layer::Listener`: je Takt einmal `listen`, `Planner::plan` leitet aus dem Frame (Ereignisse, Cues,
Zellen, Welt) den `Mix` ab, `Output` spielt ihn über das Gerät. Ein Angriff: Warnung sofort, Kampf nach 16,4 s, Entwarnung
mit dem letzten Gegner, danach die Tageszeit. Im Aufnahme-Modus (`Frame::recording`) wird gerechnet, aber nicht ausgegeben.

## Integration

- Abhängigkeiten: `k3c_platform` (`AudioOut`, `decode_audio`, Log), `k3c_data::light`, `view::frame::Frame`, `view::layer::Listener`; Dateien unter `public/audio/` (Musik und Umgebung aus `tools/soundpaint`).
- Konsument: `game` (Paketbildung).
- `day_tests.rs` spielt einen Tag im Zeitraffer; mit `K3C_KLANG_SPUR=<Datei>` schreibt er die Pegel für den Mitschnitt der Vorschau (`tools/soundpaint/dayTrack.ts`).
