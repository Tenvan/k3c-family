# tools/soundpaint/

## Responsibility
CLI `task gen:soundpaint` (B-1338): rechnet Musik, Umgebungsklänge, Zauberklänge und die kurzen Signale (Menüs, Münze, Bau, Pfeil) der gemalten Welt aus Rezepten und schreibt sie als OGG nach `public/audio/selbst-erzeugt-<name>.ogg` (eingecheckt). Alles ist Synthese mit festem Seed, keine Aufnahmen und keine fremden Dateien (Ausnahme: das Metall der Münzen, B-1485); ffmpeg kodiert und misst nur.

## Design
TypeScript unter bun, nur Node-APIs; Klänge als `Float32Array` mit 48 kHz.

- `main.ts`: Auswahl nach Namen, `--pruefen` misst nur; Exit 1 bei Mängeln (Lautheit ±0,5 LU, Spitze, Naht, Einschlag eines Zaubers ±20 ms, Klangfarbe eines Signals).
- `registry.ts`: die Liste aller Klänge mit Ziel-Lautheit, Schleife und Vorbis-Güte.
- `desk.ts`: Mischpult für ein Musikstück (`Stueck` aus Spuren): Raum, Lautheit, Begrenzer; Schleifen falten den Nachklang auf den Anfang (`schliesse`), `drehe` verlegt den Einstieg.
- `voices.ts`, `worker.ts`, `pool.ts`: jede Stimme rechnet in einem eigenen Faden (höchstens acht).
- `encode.ts`: OGG und MP3 schreiben, lesen, messen (`ebur128`, `naht`, `einschlag`).
- `dsp/`: Zufall mit Seed, Filter, Faltung, Hall, Raum, Bühne, Lautheit. `instruments/`: Laute, Flöte, Fiedel, Streicher, Harfe, Rahmentrommel; `deep.ts` das leise Schlagwerk der Tiefe (Balken, Kette, Amboss, Glas). `score/`: Noten, Timing, Phrasen. `music/`: je Stück eine Datei. `nature/`: Rezepte für Wald, Fluss, Feuer, Wetter, Hufe, Horn, die Höhle (`cave.ts`) und die drei Ebenen darunter (`depths.ts`), Hufe unter Tage (`grounds.ts`). `spells/`: je aktiver Fertigkeit ein Klang; `recipes.ts` nennt Zeiten (wie `art/spelltime.rs`), Dauer, Lautheit, Fassung (Startwert) und weiche Decke, `parts.ts` die Bausteine, `impact.ts` die für wuchtige Einschläge (Druckschlag, Knall, Risse, Brocken), `rumble.ts` Rauschen, Grollen, Donnerrollen und das Glätten eines fertigen Klangs, `mage`, `tank`, `healer`, `thief` die Zauber, `fall` den Fall des Bosses und `arrival` die Ankunft je Ebene (`EREIGNISSE`, mit ihrem Slot).
- `cues/`: kurze Signale; `recipes.ts` nennt Slot, Dauer und Lautheit (`SIGNALE`), `menu.ts` baut die Menüklänge, `play.ts` Bau, Pfeil und Vorbote, `coins.ts` die Münzen (Metall aus zwei CC0-Aufnahmen unter `public/audio/kandidaten/`, sonst gerechnet), `calls.ts` Banner, Angriffsruf und den Galopp auf der Treppe. Ein Signal klingt warm (`WARM`), Münzen dürfen hell sein (`METALL`). Weitere Fassungen eines Klangs haben den Slot `<slot>:2` …. `dsp/spectrum.ts` misst Schwerpunkt und Höhenanteil.
- `dayTrack.ts`: mischt aus einer Pegelspur des Spiels einen Mitschnitt für die Vorschau.

## Flow
`main` → `klaenge()` → Musik über `mische(stueck())`, Umgebung über `natur(rezept)`, Zauber über `zauber(id)`, Signale über `signal(name)` → `schreibeOgg` → `miss` und Bericht je Klang.

## Integration
- Das Spiel spielt die Dateien über `data/sounds.json` (Busse `music`, `ambient` und `sfx`: Zauber im Slot `sfx:skill:<Fertigkeit>`, Fall des Bosses in `sfx:bossFallen`, Ankunft in `sfx:arrived[:<Biom>]`, `rust/crates/k3c-game/src/audio/`); Herkunft und Rezept stehen in `public/audio/README.md`.
- Die Längen von Warnung und Entwarnung stehen auch in `data/sounds.json` › `mischung.uebergaenge` (`warnungDauer`, `entwarnungDauer`); `soundpaint.test.ts` vergleicht sie mit den Stücken.
- Mitschnitt: `K3C_KLANG_SPUR=<datei> cargo test -p k3c-game --lib a_day_in_the_game`, dann `bun tools/soundpaint/dayTrack.ts <datei> <ziel.mp3>`.
