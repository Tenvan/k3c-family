# Sound-Katalog

Katalog Ereignis → Sound → Quelle → Lizenz (B-167, SO2). Die Zuordnung steht in `data/sounds.json` (Reihenfolge = Präferenz, der erste Sound ist aktiv), Urheber und Lizenz in `public/audio/README.md` › Importe (k3c-workbench). Stand 2026-10-18, Auswahl durch 🧑 im Asset-Studio. Lizenz-Bestätigung in k3c-workbench durch 🧑 steht aus. Einbau ins Spiel: SO2.3.

## Effekte

| Ereignis | Slot | Sound (aktiv) | Quelle | Urheber | Lizenz | Status |
|---|---|---|---|---|---|---|
| Treffer | `sfx:hit` | `audio/kandidaten/kenney-impact-sounds-impactpunch-medium.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | zugeordnet |
| Gegner-Tod | `sfx:kill` | `audio/kandidaten/kenney-impact-sounds-impactsoft-medium-0.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Münze aufheben | `sfx:coin` | `audio/kandidaten/kenney-rpg-audio-handlecoins.ogg` (+2) | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | zugeordnet |
| Münze geben | `sfx:coinGive` | `audio/kandidaten/kenney-rpg-audio-handlecoins2.ogg` | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | gewählt (Default Claude 2026-10-22, B-558), eingebaut SO6.4 (`coinGive`) |
| Pfeil | `sfx:arrow` | `audio/kandidaten/kenney-rpg-audio-drawknife1.ogg` (+2) | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Schlag | `sfx:strike` | `audio/kandidaten/kenney-rpg-audio-chop.ogg` (+2) | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | zugeordnet |
| Bau-Fortschritt | `sfx:buildProgress` | `audio/kandidaten/kenney-impact-sounds-impactmining-000.ogg` | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | gewählt (Default Claude 2026-10-22, B-558), eingebaut SO6.4 (`buildProgress`) |
| Bau fertig | `sfx:build` | `audio/kandidaten/kenney-rpg-audio-metallatch.ogg` (+1) | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | zugeordnet |
| Tod | `sfx:death` | `audio/kandidaten/block-rpg-1.mp3` (+2) | https://freesound.org/people/colorsCrimsonTears/sounds/641896/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Skill | `sfx:skill` | `audio/kandidaten/fire-rpg.mp3` (+3) | https://freesound.org/people/colorsCrimsonTears/sounds/563541/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Nacht naht | `sfx:warn` | `audio/kandidaten/kenney-impact-sounds-impactbell-heavy-00.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | zugeordnet |
| Portal öffnet | `sfx:portal` | `audio/kandidaten/fire-rpg.mp3` (+3) | https://freesound.org/people/colorsCrimsonTears/sounds/563541/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Respawn (`revive`) | `sfx:revive` | `audio/kandidaten/heal-rpg.mp3` (+3) | https://freesound.org/people/colorsCrimsonTears/sounds/562292/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Wiederbeleben durch Mitspieler (`revived`) | `sfx:revived` | `audio/kandidaten/heal-rpg.mp3` (+1) | https://freesound.org/people/colorsCrimsonTears/sounds/562292/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Hub-Ausbau | `sfx:hub` | `audio/kandidaten/kenney-impact-sounds-impactmining-000.ogg` (+1) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Skill je Klasse | – | – | – | – | – | **Lücke** (B-576): gemeinsamer Ton `sfx:skill` (Rückfall); der Snapshot nennt weder Klasse noch Skill-Auslösung eines Spielers (nur Preset-Punkte, `types.ts`), ein Ereignis je gewirktem Skill fehlt |
| Boss-Auftritt | `sfx:boss` | `audio/kandidaten/kenney-impact-sounds-impactbell-heavy-00.ogg` (+1) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| UI-Klicks | `sfx:uiSelect` | `audio/kandidaten/selbst-erzeugt-ui-select.ogg` | selbst erzeugt (Rezept `public/audio/README.md`) | Claude (selbst erzeugt) | CC0 | eingebaut (B-575): Auswahl wechseln in Lobby und Optionen, kein Server-Ereignis (Q08) |
| UI-Klick Bestätigen | `sfx:uiConfirm` | `audio/kandidaten/selbst-erzeugt-ui-confirm.ogg` | selbst erzeugt (Rezept `public/audio/README.md`) | Claude (selbst erzeugt) | CC0 | eingebaut (B-575): Bestätigen (Enter, A, Tippen) |

Die Lücken Münze geben, Bau-Fortschritt, `revived`, Hub-Ausbau und Boss-Auftritt sind mit B-492 geschlossen, UI-Klicks mit SO7 (B-575), der Hufschlag gehört seit B-1338 zur Umgebung; offen bleibt nur Skill je Klasse (B-576). Selbst erzeugte Töne (UI-Klicks, Niederlage-Stück) stehen mit Rezept in `public/audio/README.md`.

## Musik (Auswahl SO4.1 vorentschieden, Einbau SO4.3)

| Zustand | Slot | Sound (aktiv) | Quelle | Urheber | Lizenz | Status |
|---|---|---|---|---|---|---|
| Morgen | `music:morgen` | `audio/selbst-erzeugt-musik-morgen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Tag | `music:tag` | `audio/selbst-erzeugt-musik-tag.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Abend | `music:abend` | `audio/selbst-erzeugt-musik-abend.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Nacht | `music:nacht` | `audio/selbst-erzeugt-musik-nacht.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Warnung vor dem Angriff (einmal) | `music:warnung` | `audio/selbst-erzeugt-musik-warnung.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Kampf | `music:kampf` | `audio/selbst-erzeugt-musik-kampf.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Entwarnung (einmal) | `music:entwarnung` | `audio/selbst-erzeugt-musik-entwarnung.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Menü und Lobby | `music:lobby` | `audio/selbst-erzeugt-musik-menue.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Tiefe/Höhle | `music:tiefe` | `audio/kandidaten/8-bit-cave-loop.ogg` | https://opengameart.org/content/8-bit-cave-loop | Wolfgang_ | CC0 | gewählt (bestätigt 🧑 2026-10-23, B-554; übrige Kandidaten 2026-10-24 entfernt), spielt im Spiel |
| Boss | `music:boss` | `audio/kandidaten/nes-shooter-music-boss.ogg` | https://opengameart.org/content/nes-shooter-music-5-tracks-3-jingles | SketchyLogic | CC0 | gewählt (bestätigt 🧑 2026-10-23, B-554; übrige Kandidaten 2026-10-24 entfernt), spielt im Spiel |
| Niederlage | `music:niederlage` | `audio/kandidaten/selbst-erzeugt-niederlage.ogg` | selbst erzeugt (Rezept `public/audio/README.md`) | Claude (selbst erzeugt) | CC0 | eingebaut (B-573): spielt bei `castleFallen`, sanftes a-Moll, bis die Lobby läuft; Ersatz durch ein Stück aus der Kandidatensuche möglich (Auswahl 🧑) |
| Sieg | `music:ende` | `audio/kandidaten/8-bit-victory-loop.ogg` | https://opengameart.org/content/8-bit-victory-loop | Wolfgang_ | CC0 | zugeordnet für Sieg (Zustand `ending`, noch kein Auslöser); läuft nicht bei Niederlage (B-573) |

## Umgebung (B-1338)

| Klang | Slot | Sound (aktiv) | Quelle | Urheber | Lizenz | Status |
|---|---|---|---|---|---|---|
| Laub und Wind | `ambient:wind` | `audio/selbst-erzeugt-wind-wald.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Vögel am Morgen | `ambient:voegel-morgen` | `audio/selbst-erzeugt-voegel-morgen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Vögel am Tag | `ambient:voegel-tag` | `audio/selbst-erzeugt-voegel-tag.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Grillen | `ambient:grillen` | `audio/selbst-erzeugt-grillen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Kauz | `ambient:kauz` | `audio/selbst-erzeugt-kauz.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Fluss | `ambient:fluss` | `audio/selbst-erzeugt-fluss.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Feuer und Fackeln | `ambient:feuer` | `audio/selbst-erzeugt-feuer.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Sturm | `ambient:sturm` | `audio/selbst-erzeugt-sturm.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Flut | `ambient:flut` | `audio/selbst-erzeugt-flut.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Hufschlag Schritt | `ambient:huf-schritt` | `audio/selbst-erzeugt-huf-schritt.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Hufschlag Trab | `ambient:huf-trab` | `audio/selbst-erzeugt-huf-trab.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
| Hufschlag Galopp | `ambient:huf-galopp` | `audio/selbst-erzeugt-huf-galopp.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), nach den Klangproben von 🧑 2026-12-23 |
