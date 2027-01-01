# B-936 · Sieg und Fest klingen ruhig und warm wie der Rest der Musik

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW3
- **Projekt:** NAC
- **Erstellt:** 2026-11-15
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit GM3 erzeugt `tools/soundpaint` fast die ganze Musik selbst (B-1338). Vier Stücke sind noch fremde 8-Bit-Musik: `music:ende`, `music:fest`, `music:fest:sengoku`, `music:fest:nil` (Liste `PENDING_MUSIC` in `audio/klang_tests.rs`). Herkunft: Ralfs Wunsch nach ruhiger Musik vom 2026-11-15 und 2026-11-22.

## Ziel

Kein Stück fällt mehr aus dem Klangbild.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Die vier Stücke kommen aus `tools/soundpaint` mit den Instrumenten der gemalten Welt; Sengoku und Nil haben eine eigene Färbung.
- `PENDING_MUSIC` ist leer, die alten Dateien und ihre Lizenzzeilen entfallen.
- `docs/rules/klang.md` verweist nicht mehr auf B-935.

## Nicht-Ziele

Musik der Tageszeiten, der Tiefen und des Kampfes.

## Regeln und Einschränkungen

Entscheidung 015, Klangbild in `docs/rules/klang.md`. Musik zuerst als Hörprobe mit Code in der Vorschau.

- **Bereich:** `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`, `rust/crates/k3c-game/src/audio/**`, `docs/rules/klang.md`
- **Abhängig von:** NW9
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Endboss besiegt: ruhiges, festliches Stück mit Laute und Harfe statt Chiptune.

## Ausnahme- und Fehlerfälle

Eine Welt ohne eigenes Fest-Stück spielt `music:fest`.

## Akzeptanzkriterien

- **AC-01** Test: `PENDING_MUSIC` ist leer, alle Musik stammt aus eigener Erzeugung.
- **AC-02** 🧑 Ralf wählt die vier Stücke in der Vorschau.

## Offene Fragen

keine

## Notizen

SoundCraft (ArtCraft, https://craft.wiki/apps/soundcraft/overview/, gelesen 2026-11-15): freie Open-Source-DAW (MIT/Apache-2.0), Windows/macOS/Linux/Web, Pre-Alpha. Eingebaut: Subtraktiv-Synth, Drum-Synth, Sampler, MIDI-Editor, Effekte (EQ, Hall, Delay), Bounce nach WAV/AIFF/FLAC mit LUFS-Angabe; jeder Befehl per Kommandozeile oder KI-Agent steuerbar. Passt zu Weg 4 und Weg 3: Claude kann Sessions bauen, mischen und bouncen; für das Spiel danach nach Ogg wandeln (SoundCraft exportiert kein Ogg). Risiko: Pre-Alpha, CLI-Umfang ungeprüft.
- Spieltest 2026-11-22-11, Befund f2: „Die Musik im Menü ist ein bisschen nervig. Die sollte noch ruhiger gemacht werden. Eine ruhigere, transzendiale Musik.“ (Hauptmenü)

### Variantenvergleich (SN1.2, 2026-12-06, AC-01)

**Bestand:** Zwölf Musik-Slots in `data/sounds.json`. Bis auf `music:niederlage` (selbst erzeugt, 60 bpm, CC0) sind es OpenGameArt-Kandidaten (CC0) mit Chiptune- oder 8-Bit-Charakter; `klang_tests.rs` führt elf davon als Ausnahmen (`PENDING_MUSIC`). Die Werkzeuge liegen vor: Python-Standardbibliothek und `ffmpeg` (Ogg Vorbis) erzeugten bereits `selbst-erzeugt-niederlage.ogg`. Angaben zu fremden Anbietern stammen aus dem Gedächtnis und sind vor jeder Nutzung je Stück zu prüfen (ungeprüft).

| Weg | Aufwand | Rechte | Passt zur Stimmung | Neue Abhängigkeit | Risiko |
|---|---|---|---|---|---|
| 1 Freie Bibliotheken | niedrig je Stück, Suche aufwändig | CC0 unkritisch; CC-BY braucht Namensnennung im Paket; Pixabay und Freesound je Stück prüfen | hängt vom Fund ab, selten genau „ruhig, Papier, Couch“ | nein | Lizenz je Stück, Stil bricht zwischen Zuständen |
| 2 KI-Musik | niedrig | Nutzungsrechte hängen vom Tarif des Anbieters ab, Rechtslage der Trainingsdaten offen | gut steuerbar, aber nicht reproduzierbar | Konto, Kosten | Rechtslage, Abo, kein Rohmaterial im Repo |
| 3 Prozedural (Python/ffmpeg) | mittel, Werkzeug steht | voll eigen (CC0) | Ambient, Glocken, Drones sehr gut; echte Melodien schwach | nein | klingt „Synth“, wenn nicht gut gemischt |
| 4 Noten als MIDI plus Soundfont | hoch (Skript, Soundfont, Renderer) | eigene Melodien; Soundfont-Lizenz prüfen | warm, akustisch, gut | ja (Renderer wie FluidSynth oder SoundCraft, Soundfont) | neue Abhängigkeit braucht Zustimmung 🧑; Pre-Alpha (SoundCraft) |

**Empfehlung:** Zuerst Weg 3 als Pilot für drei Zustände (Menü/Lobby, Nacht, Tiefe) — Ambient aus Drones, Glocken und Holzperkussion bei 50 bis 60 bpm, ohne neue Abhängigkeit, nach dem bewährten Verfahren von `niederlage`. 🧑 hört den Pilot; gefällt er, folgen Tag, Abend, Kampf, Boss und Fest. Gefällt er nicht, ist Weg 4 der nächste Schritt (dann mit Zustimmung zur Abhängigkeit). Weg 2 nur, wenn 🧑 die Rechtslage selbst akzeptiert; Weg 1 nur mit CC0 und nur als Ergänzung.

**Entscheidung 🧑 (offen):** Weg 1, 2, 3 oder 4; Empfehlung 3 mit dem Pilot. AC-02 und AC-03 folgen erst nach dieser Entscheidung.

2026-12-24, NAC aufgeräumt: Der Weg ist entschieden (selbst erzeugen, GM3); übrig sind vier Stücke, von AB1 nach NW3 verschoben.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: siegmusik, klangwahl). Befunde daraus werden neue Tickets.
