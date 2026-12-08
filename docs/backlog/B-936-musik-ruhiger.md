# B-936 · Ruhigere, langsamere Musikstücke passend zur Atmosphäre finden oder erzeugen

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** live
- **Status:** eingeplant
- **Sprint:** AB1
- **Projekt:** NAC
- **Erstellt:** 2026-11-15
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Live-Test 🧑 2026-11-15: Die Musik ist zu schnell und unruhig für Couch-Abende. Gefragt ist: ruhigere Stücke finden oder selbst erstellen.

## Ziel

Je Musik-Zustand (Tag, Abend, Nacht, Kampf, Menü) ein ruhiges, langsames Stück passend zur Papierschnitt-Atmosphäre, mit geklärter Lizenz.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

Wege, abgewogen in einem Variantenvergleich vor der Umsetzung:
1. **Freie Bibliotheken** mit CC0/CC-BY (z. B. OpenGameArt, Freesound, Kevin MacLeod/incompetech, Pixabay Music): schnell, Lizenz je Stück prüfen.
2. **KI-Musik** (z. B. Suno, Udio, ElevenLabs Music, Stable Audio): eigene Stücke nach Beschreibung; Nutzungsrechte des Anbieters prüfen.
3. **Prozedural selbst erzeugt** in Go (Synthese aus Sinus/Rauschen plus Hüllkurven und Hall, rendert `.ogg`): voll eigene Rechte, gut für Ambient und Glöckchen, schwach für echte Melodien.
4. **Komponieren als Noten** (MIDI per Skript) und Rendern mit freiem Soundfont (z. B. FluidSynth): eigene Melodien, warmer Klang, mehr Aufwand.
- „SoundCraft“ gibt es als Unity-Plugin; ein Werkzeug „AniCraft“ ist nicht auffindbar (ungeprüft, Name bei 🧑 nachfragen). Für K3C (Go, kein Unity) taugt das Plugin nicht direkt.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Umgehängt (B-1143, 2026-11-19): Die Lizenz- und Quellenangaben der Musik stehen im Rust-Paket (`rust/paket/**`, RU57.1 Lizenzen); das Go-Menü `licensefile` entfällt mit RU37.

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `data/sounds.json`, `public/audio/**`, `rust/paket/**`
- **Abhängig von:** B-935, RU57
- **Braucht 🧑:** Entscheidung
- **Größe:** M
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Variantenvergleich mit Empfehlung, Entscheidung durch 🧑.
- **AC-02** Neue Stücke je Zustand in `data/sounds.json`, Lizenz im Lizenzfile.
- **AC-03** Abhören am TV durch 🧑.

## Offene Fragen

Welcher Weg (1–4)? Entscheidung nach dem Variantenvergleich (🧑).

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
