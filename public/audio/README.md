# Klänge und ihre Herkunft

Jede Datei unter `public/audio/` steht hier mit Quelle und Lizenz; `tools/soundpaint/soundpaint.test.ts` prüft die Zeilen der selbst erzeugten.

## Probe-Stücke und Kandidaten (SO3.2)

`probe-a` (C-Dur-Akkord, 2 Hz Tremolo): 8 s, mono, `.ogg` und `.mp3`, ursprünglich für die Crossfade-Probe
der früheren Hörprobenseite (entfernt, B-822; heute spielen es die Tests und das Beispiel `probe` von `k3c-platform`; `probe-b` ist entfernt). **Selbst erzeugt, keine fremden Inhalte** (kein Credit nötig). Die Hörprobe zeigt die Sound-Slots des
Slot-Registers `data/sounds.json` (B-298, M10; früher `kandidaten.json`); Zuordnungen stehen in `data/sounds.json`. Fremde Dateien nur mit Quelle und Lizenz (B-165).

```bash
ffmpeg -f lavfi -i "aevalsrc='(sin(2*PI*262*t)+sin(2*PI*330*t)+sin(2*PI*392*t))/3*0.4*(0.7+0.3*sin(2*PI*2*t))':d=8:s=44100" -ac 1 -map_metadata -1 -c:a libvorbis -q:a 2 probe-a.ogg
# mp3: -c:a libmp3lame -b:a 48k
```

## Selbst erzeugte Töne (SO7)

Ohne Netz und ohne fremde Dateien erzeugt (Claude, 2026-10-23), Lizenz CC0: Synthese in Python (nur Standardbibliothek, Sinus mit Obertönen und exponentiellem Ausklingen, 22,05 kHz mono), danach `ffmpeg -map_metadata -1 -c:a libvorbis -q:a 3`. Sie liegen unter `kandidaten/` und stehen wie die fremden Dateien in der Credit-Tabelle unten.

- `selbst-erzeugt-ui-select.ogg` (B-575): 90 ms, 880 Hz, Obertöne 1 und 0,2, Abklingen 45/s.
- `selbst-erzeugt-ui-confirm.ogg` (B-575): 220 ms, zwei Töne 660 Hz (ab 0 s) und 990 Hz (ab 70 ms), Abklingen 18/s und 16/s.
- `selbst-erzeugt-niederlage.ogg` (B-573): 16 s nahtlose Schleife, 60 bpm, Akkordfolge a-Moll, F-Dur, d-Moll, E-Dur (Bass A2, F2, D2, E2 plus Achtel-Arpeggio), darüber eine absteigende Melodie in Glockenklang; Ausklänge laufen über das Schleifenende hinweg.

## Musik und Umgebung der gemalten Welt (B-1338)

`task gen:soundpaint` (`tools/soundpaint`, TypeScript unter bun) rechnet die Dateien `selbst-erzeugt-*.ogg` in diesem Ordner. **Selbst erzeugt, keine fremden Inhalte**: Synthese mit festem Seed, keine Aufnahmen, keine Samples (einzige Ausnahme: das Metall der Münzen, B-1485), keine fremden Melodien; ffmpeg kodiert nur (Ogg Vorbis, 48 kHz, stereo). Nicht von Hand ändern, sondern das Rezept.

- Musik (`selbst-erzeugt-musik-*.ogg`, `tools/soundpaint/music/`): Morgen und Tag mit Laute und Flöte, Abend und Nacht mit Harfe und Streichern, dazu das Menüstück; -20 LUFS (Nacht -21), Güte q3. Je Ebene der Tiefe ein Stück um dasselbe Motiv: Höhle (Harfe, ferne Flöte), Mine (tiefe Laute, Holz und Eisen), Eisenstollen (Amboss, tiefe Streicher), Kristallhöhle (Glas, atmende Streicher); -21 LUFS, Kristall -22. Warnung (Horn, Trommel, tiefe Streicher, 19,2 s) und Entwarnung (7,6 s) klingen einmal. Der Kampf teilt Tempo 66 und Puls mit der Warnung und ist mit -28 LUFS bewusst leise (q4, damit die Naht nicht auffällt). Der Boss nimmt Bordun und Seufzer des Kampfes auf, langsamer (Tempo 56, 57,9 s) und schwerer; -25,5 LUFS, also 2,5 LU über dem Kampf und 5 LU unter dem Menü.
- Umgebung (`tools/soundpaint/nature/`): `wind-wald`, `voegel-morgen`, `voegel-tag`, `grillen`, `kauz`, `fluss`, `feuer`, `sturm`, `flut`, `huf-schritt`, `huf-trab`, `huf-galopp`, dazu je Ebene der Tiefe `tiefe-hoehle`, `tiefe-mine`, `tiefe-eisen`, `tiefe-kristall` und die Hufe auf ihrem Boden (`huf-schritt-fels`, `-bohlen`, `-eisen`, `-kristall`, ebenso Trab und Galopp; trocken, den Hall gibt das Spiel); alle -26 LUFS, Güte q2. Den Pegel nach Ort und Tageszeit setzt das Spiel.
- Zauber (`selbst-erzeugt-zauber-*.ogg`, `tools/soundpaint/spells/`): je aktiver Fertigkeit ein Klang aus Atem, Feuer, Eis, Donner, Holz, Eisen, Harfe, Glocke und Glas. Er beginnt mit dem Ereignis `skillCast`; der Einschlag liegt auf der Zeittafel des Spiels (`art/spelltime.rs`). Der Fall des Bosses (`selbst-erzeugt-boss-fall.ogg`) schlägt nach 0,5 s auf, danach folgt sein letzter Atem. Lautester Moment (400 ms) -18 LUFS, Gewitter und Fall des Bosses etwa -15,5, Meteor -13,2 (Regel: `docs/rules/klang.md` › Zauber); Güte q4. Meteor (Druckschlag mit Haltezeit, Knall, brechender Fels, Trümmer), Gewitter (ein naher Knall, der in langes Rollen übergeht) und Eisenwall (vierzehn Schilde in einem rauen Schlag, 1,7 s) sind seit B-1412 neu gebaut und von 🧑 nach Gehör abgenommen (`spells/impact.ts`, `spells/rumble.ts`).
- Ankunft (`selbst-erzeugt-ankunft-*.ogg`, `spells/arrival.ts`): ein Klang je Ebene und einer für die Oberfläche, 1,4 s. Ein Luftzug, nach 0,2 s zwei Hufe auf dem Boden der Ebene, darunter ein leiser Celloton in ihrer Tonart; unter Tage ohne Hall gebaut, den gibt das Spiel dazu. Lautester Moment -24 LUFS, Güte q4.
- Signale (`selbst-erzeugt-ui-*.ogg`, `-muenze-*`, `-bau-fertig`, `-pfeil`, `tools/soundpaint/cues/`): kurze Klänge der Menüs und des Alltags aus Holz, Harfe, einem kleinen Glöckchen und Leder, in D-Dur wie das Menüstück. Sie ersetzen die Sinustöne aus SO7 und vier Kenney-Klänge. Zeiger in fünf, Münze in drei Fassungen, damit schnelle Folgen nicht rattern. Lautester Moment (400 ms): Zeiger -31,5 LUFS, übrige Menüs -25 bis -27,5, Münze -25,5, geben -27, Bau -21, Pfeil -33; Schwerpunkt unter 1,8 kHz, kaum Energie über 5 kHz; Güte q5.
- Münzen (`selbst-erzeugt-muenze-*.ogg`, `-muenzen-beutel`, B-1485, B-1430, `cues/coins.ts`): Griffe aus zwei Aufnahmen von Kenney (`kandidaten/kenney-rpg-audio-handlecoins.ogg` und `-handlecoins2.ogg`, CC0), über 6,5 kHz um zwei Drittel gedämpft; Leder, Holz, Hand und Erde darunter sind gerechnet. Aufheben, Geben, Bezahlen, Anwerben, Wegwerfen und der volle Beutel klingen verschieden; lautester Moment -24 bis -27 LUFS.
- Rufe (`selbst-erzeugt-banner-auf.ogg`, `-banner-ab`, `-angriffsruf`, B-1554, `cues/calls.ts`): Hörner, Pauken und Harfe in D. Dort steht auch der Galopp auf der Treppe (`-treppe-ab`, `-treppe-auf`, B-1561), trocken gebaut.
- Vorbote (`selbst-erzeugt-vorbote.ogg`, B-1370, `cues/play.ts`): 1,3 s, ein dumpfer Trommelschlag, dann schwillt ein tiefes Grollen bis 0,7 s an (so lange holt ein Flächenschlag aus); lautester Moment -27 LUFS, Güte q5.
- Schleifen: Der Nachklang des Endes liegt gefaltet auf dem Anfang. `task gen:soundpaint -- --pruefen` misst Lautheit, Spitze, Naht und Einschlag aller Dateien.

## Gesprochene Intro-Sätze (B-1522)

`stimme/intro-*.ogg` (deutsch) und `stimme/intro-*-en.ogg` (englisch) spricht `tools/tts/sprechen.py` lokal mit Qwen3-TTS 1.7B (Apache 2.0, Alibaba Qwen). Die Stimme ist per Beschreibung erzeugt, sie ahmt keine wirkliche Person nach. Texte: `tools/tts/intro.json`.

## Importe (k3c-workbench)

Mit k3c-workbench importierte Kandidaten (B-298): je Datei eine Zeile. „Lizenz prüfen“ gilt, bis 🧑 die Lizenz in k3c-workbench bestätigt.

Kenney-Dateien (Packs Digital Audio, RPG Audio, Impact Sounds, Interface Sounds, alle CC0) liegen unverändert vor. Die OpenGameArt-Stücke (Musik, alle CC0) sind zum Hören aus den Originalen neu auf Ogg Vorbis 96 kbit/s kodiert (`ffmpeg -c:a libvorbis -b:a 96k -ac 2`, Metadaten entfernt), damit die Kandidaten klein bleiben (zusammen etwa 9 MB statt 28 MB); die Wahl entscheidet später, ob das Original nachgeladen wird. Urheber bei OpenGameArt sind die dortigen Benutzernamen.

| Ordner | Pack | Urheber | Lizenz | Quelle | Status |
|---|---|---|---|---|---|
| kandidaten/kenney-digital-audio-spacetrash2.ogg | Kenney Digital Audio: spaceTrash2 | Kenney | CC0 | https://kenney.nl/assets/digital-audio | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-zapthreetonedown.ogg | Kenney Digital Audio: zapThreeToneDown | Kenney | CC0 | https://kenney.nl/assets/digital-audio#zapThreeToneDown | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-drawknife1.ogg | Kenney RPG Audio: drawKnife1 | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#drawKnife1 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-phaserup2.ogg | Kenney Digital Audio: phaserUp2 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#phaserUp2 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-laser5.ogg | Kenney Digital Audio: laser5 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#laser5 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-knifeslice.ogg | Kenney RPG Audio: knifeSlice | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#knifeSlice | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-knifeslice2.ogg | Kenney RPG Audio: knifeSlice2 | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#knifeSlice2 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-chop.ogg | Kenney RPG Audio: chop | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#chop | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-metallatch.ogg | Kenney RPG Audio: metalLatch | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#metalLatch | Lizenz erkannt (Kenney) |
| kandidaten/kenney-impact-sounds-impactmining-000.ogg | Kenney Impact Sounds: impactMining_000 | Kenney | CC0 | https://kenney.nl/assets/impact-sounds#impactMining_000 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-lowdown.ogg | Kenney Digital Audio: lowDown | Kenney | CC0 | https://kenney.nl/assets/digital-audio#lowDown | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-lowthreetone.ogg | Kenney Digital Audio: lowThreeTone | Kenney | CC0 | https://kenney.nl/assets/digital-audio#lowThreeTone | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-powerup3.ogg | Kenney Digital Audio: powerUp3 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#powerUp3 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-highup.ogg | Kenney Digital Audio: highUp | Kenney | CC0 | https://kenney.nl/assets/digital-audio#highUp | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-phaserup5.ogg | Kenney Digital Audio: phaserUp5 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#phaserUp5 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-powerup7.ogg | Kenney Digital Audio: powerUp7 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#powerUp7 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-powerup11.ogg | Kenney Digital Audio: powerUp11 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#powerUp11 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-twotone1.ogg | Kenney Digital Audio: twoTone1 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#twoTone1 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-zapthreetoneup.ogg | Kenney Digital Audio: zapThreeToneUp | Kenney | CC0 | https://kenney.nl/assets/digital-audio#zapThreeToneUp | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-phasejump3.ogg | Kenney Digital Audio: phaseJump3 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#phaseJump3 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-phaserdown2.ogg | Kenney Digital Audio: phaserDown2 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#phaserDown2 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-handlecoins.ogg | Kenney RPG Audio: handleCoins | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#handleCoins | Lizenz erkannt (Kenney) |
| kandidaten/kenney-rpg-audio-handlecoins2.ogg | Kenney RPG Audio: handleCoins2 | Kenney | CC0 | https://kenney.nl/assets/rpg-audio#handleCoins2 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-pepsound3.ogg | Kenney Digital Audio: pepSound3 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#pepSound3 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-impact-sounds-impactpunch-medium.ogg | Kenney Impact Sounds: impactPunch_medium_000 | Kenney | CC0 | https://kenney.nl/assets/impact-sounds#impactPunch_medium_000 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-impact-sounds-impactsoft-medium-0.ogg | Kenney Impact Sounds: impactSoft_medium_000 | Kenney | CC0 | https://kenney.nl/assets/impact-sounds#impactSoft_medium_000 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-impact-sounds-impactmetal-light-0.ogg | Kenney Impact Sounds: impactMetal_light_000 | Kenney | CC0 | https://kenney.nl/assets/impact-sounds#impactMetal_light_000 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-impact-sounds-impactbell-heavy-00.ogg | Kenney Impact Sounds: impactBell_heavy_000 | Kenney | CC0 | https://kenney.nl/assets/impact-sounds#impactBell_heavy_000 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-interface-sounds-bong-001.ogg | Kenney Interface Sounds: bong_001 | Kenney | CC0 | https://kenney.nl/assets/interface-sounds#bong_001 | Lizenz erkannt (Kenney) |
| kandidaten/kenney-digital-audio-threetone2.ogg | Kenney Digital Audio: threeTone2 | Kenney | CC0 | https://kenney.nl/assets/digital-audio#threeTone2 | Lizenz erkannt (Kenney) |
| kandidaten/selbst-erzeugt-niederlage.ogg | Niederlage (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Selbst erzeugte Töne“ | erzeugt 2026-10-23 (B-573) |
| kandidaten/selbst-erzeugt-ui-select.ogg | UI-Klick Auswahl | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Selbst erzeugte Töne“ | erzeugt 2026-10-23 (B-575) |
| kandidaten/selbst-erzeugt-ui-confirm.ogg | UI-Klick Bestätigen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Selbst erzeugte Töne“ | erzeugt 2026-10-23 (B-575) |
| kandidaten/block-rpg-1.mp3 | Block - [Rpg] 1 | colorsCrimsonTears | CC0 | https://freesound.org/people/colorsCrimsonTears/sounds/641896/ | Lizenz erkannt (freesound) |
| kandidaten/shieldhit1.mp3 | SHIELDHIT1 | fonografico | CC0 | https://freesound.org/people/fonografico/sounds/636103/ | Lizenz erkannt (freesound) |
| kandidaten/fire-rpg.mp3 | Fire - Rpg | colorsCrimsonTears | CC0 | https://freesound.org/people/colorsCrimsonTears/sounds/563541/ | Lizenz erkannt (freesound) |
| kandidaten/fireball.mp3 | Fireball | Aldurim | CC0 | https://freesound.org/people/Aldurim/sounds/867421/ | Lizenz erkannt (freesound) |
| kandidaten/heal-rpg.mp3 | Heal - Rpg | colorsCrimsonTears | CC0 | https://freesound.org/people/colorsCrimsonTears/sounds/562292/ | Lizenz erkannt (freesound) |
| kandidaten/whoosh-swipe-fight-sounds-sword-air.mp3 | Whoosh Swipe Fight Sounds Sword Air | benniknop | CC0 | https://freesound.org/people/benniknop/sounds/317849/ | Lizenz erkannt (freesound) |
| kandidaten/status-effect-healing.mp3 | Status effect/Healing | hotpin7 | CC0 | https://freesound.org/people/hotpin7/sounds/852189/ | Lizenz erkannt (freesound) |
| selbst-erzeugt-musik-morgen.ogg | Morgen (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-tag.ogg | Tag (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-abend.ogg | Abend (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-nacht.ogg | Nacht (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-menue.ogg | Hauptmenü (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-warnung.ogg | Warnung | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-kampf.ogg | Kampf (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-boss.ogg | Boss (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-entwarnung.ogg | Entwarnung | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-wind-wald.ogg | Laub und Wind | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-voegel-morgen.ogg | Vögel am Morgen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-voegel-tag.ogg | Vögel am Tag | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-grillen.ogg | Grillen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-kauz.ogg | Waldkauz und Frösche | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-fluss.ogg | Fluss | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-feuer.ogg | Lagerfeuer | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-sturm.ogg | Sturm | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-flut.ogg | Flut | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-huf-schritt.ogg | Hufschlag Schritt | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-huf-trab.ogg | Hufschlag Trab | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-huf-galopp.ogg | Hufschlag Galopp | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-fireball.ogg | Zauber: Feuerball | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-ice-wall.ogg | Zauber: Eiswall | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-lightning-storm.ogg | Zauber: Gewitter | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | neu erzeugt 2026-12-25 (B-1412) |
| selbst-erzeugt-zauber-meteor.ogg | Zauber: Meteor | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | neu erzeugt 2026-12-25 (B-1412) |
| selbst-erzeugt-zauber-taunt.ogg | Zauber: Spott | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-shield-bash.ogg | Zauber: Schildstoß | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-iron-wall.ogg | Zauber: Eisenwall | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | neu erzeugt 2026-12-25 (B-1412) |
| selbst-erzeugt-zauber-last-stand.ogg | Zauber: Letztes Gefecht | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-heal.ogg | Zauber: Heilung | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-group-heal.ogg | Zauber: Gruppenheilung | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-divine-shield.ogg | Zauber: Göttlicher Schild | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-resurrection.ogg | Zauber: Auferstehung | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-backstab.ogg | Zauber: Rückenstich | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-zauber-smoke-bomb.ogg | Zauber: Rauchbombe | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-boss-fall.ogg | Fall des Bosses | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-23 (B-1338) |
| selbst-erzeugt-musik-hoehle.ogg | Höhle (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-musik-mine.ogg | Mine (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-musik-eisen.ogg | Eisenstollen (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-musik-kristall.ogg | Kristallhöhle (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-tiefe-hoehle.ogg | Höhle: Tropfen, ferner Wasserfall, Luftzug | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-tiefe-mine.ogg | Mine: Balken, Förderrad, Ketten, Staub | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-tiefe-eisen.ogg | Eisenstollen: Lava, Glut, warmes Eisen, Dampf | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-tiefe-kristall.ogg | Kristallhöhle: Obertöne, Eisknacken, Glas | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-schritt-fels.ogg | Hufschlag Schritt auf nassem Fels | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-trab-fels.ogg | Hufschlag Trab auf nassem Fels | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-galopp-fels.ogg | Hufschlag Galopp auf nassem Fels | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-schritt-bohlen.ogg | Hufschlag Schritt auf Bohlen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-trab-bohlen.ogg | Hufschlag Trab auf Bohlen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-galopp-bohlen.ogg | Hufschlag Galopp auf Bohlen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-schritt-eisen.ogg | Hufschlag Schritt auf Eisen und Schlacke | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-trab-eisen.ogg | Hufschlag Trab auf Eisen und Schlacke | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-galopp-eisen.ogg | Hufschlag Galopp auf Eisen und Schlacke | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-schritt-kristall.ogg | Hufschlag Schritt auf Kristallkies | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-trab-kristall.ogg | Hufschlag Trab auf Kristallkies | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-huf-galopp-kristall.ogg | Hufschlag Galopp auf Kristallkies | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ankunft-hoehle.ogg | Ankunft: Höhle (nasser Fels) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ankunft-mine.ogg | Ankunft: Mine (Bohlen) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ankunft-eisen.ogg | Ankunft: Eisenstollen (Eisen) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ankunft-kristall.ogg | Ankunft: Kristallhöhle (Kristallkies) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ankunft-oben.ogg | Ankunft: Oberfläche (Gras) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zeiger-1.ogg | Menü: Zeiger, Fassung 1 | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zeiger-2.ogg | Menü: Zeiger, Fassung 2 | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zeiger-3.ogg | Menü: Zeiger, Fassung 3 | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zeiger-4.ogg | Menü: Zeiger, Fassung 4 | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zeiger-5.ogg | Menü: Zeiger, Fassung 5 | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-bestaetigen.ogg | Menü: Bestätigen | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-zurueck.ogg | Menü: Zurück | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-abgelehnt.ogg | Menü: Abgelehnt | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-pause.ogg | Menü: Pause | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-ui-weiter.ogg | Menü: Weiter nach der Pause | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-bau-fertig.ogg | Bau fertig | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-vorbote.ogg | Vorbote eines Flächenschlags | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-pfeil.ogg | Pfeil | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-24 |
| selbst-erzeugt-musik-sieg.ogg | Sieg (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-936) |
| selbst-erzeugt-musik-fest.ogg | Fest nach dem Sieg (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-936) |
| selbst-erzeugt-musik-fest-sengoku.ogg | Fest in Sengoku (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-936) |
| selbst-erzeugt-musik-fest-nil.ogg | Fest am Nil (Schleife) | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-936) |
| selbst-erzeugt-muenze-1.ogg | Münze aufheben, Fassung 1 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-2.ogg | Münze aufheben, Fassung 2 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-3.ogg | Münze aufheben, Fassung 3 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-geben.ogg | Münze geben | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-bezahlen-1.ogg | Münze in den Bau werfen, Fassung 1 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-bezahlen-2.ogg | Münze in den Bau werfen, Fassung 2 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-bezahlen-3.ogg | Münze in den Bau werfen, Fassung 3 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-anwerben.ogg | Anwerben mit einer Münze | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-wurf-1.ogg | Münze auf den Boden werfen, Fassung 1 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenze-wurf-2.ogg | Münze auf den Boden werfen, Fassung 2 | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-muenzen-beutel.ogg | Viele Münzen auf einmal | Claude (selbst erzeugt) | CC0 | geschnitten aus kandidaten/kenney-rpg-audio-handlecoins.ogg und -handlecoins2.ogg (Kenney, CC0), dazu gerechnetes Leder, Holz und Erde | erzeugt 2026-12-30 (B-1485) |
| selbst-erzeugt-banner-auf.ogg | Banner aufnehmen: Fanfare | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-1554) |
| selbst-erzeugt-banner-ab.ogg | Banner ablegen: Signal | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-1554) |
| selbst-erzeugt-angriffsruf.ogg | Angriffsruf am Tor | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-1554) |
| selbst-erzeugt-treppe-ab.ogg | Galopp auf der Treppe hinunter | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-1561) |
| selbst-erzeugt-treppe-auf.ogg | Galopp auf der Treppe hinauf | Claude (selbst erzeugt) | CC0 | selbst erzeugt, Rezept im Abschnitt „Musik und Umgebung der gemalten Welt“ | erzeugt 2026-12-30 (B-1561) |
