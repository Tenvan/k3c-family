# Sound-Katalog

Katalog Ereignis → Sound → Quelle → Lizenz (B-167, SO2). Die Zuordnung steht in `data/sounds.json` (Reihenfolge = Präferenz, der erste Sound ist aktiv), Urheber und Lizenz in `public/audio/README.md` › Importe (k3c-workbench). Stand 2026-10-18, Auswahl durch 🧑 im Asset-Studio. Lizenz-Bestätigung in k3c-workbench durch 🧑 steht aus. Einbau ins Spiel: SO2.3.

## Effekte

| Ereignis | Slot | Sound (aktiv) | Quelle | Urheber | Lizenz | Status |
|---|---|---|---|---|---|---|
| Treffer | `sfx:hit` | `audio/kandidaten/kenney-impact-sounds-impactpunch-medium.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | zugeordnet |
| Gegner-Tod | `sfx:kill` | `audio/kandidaten/kenney-impact-sounds-impactsoft-medium-0.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Münze aufheben | `sfx:coin` | `audio/selbst-erzeugt-muenze-1.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Münze aufheben, Fassung 2 | `sfx:coin:2` | `audio/selbst-erzeugt-muenze-2.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Münze aufheben, Fassung 3 | `sfx:coin:3` | `audio/selbst-erzeugt-muenze-3.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Münze geben | `sfx:coinGive` | `audio/selbst-erzeugt-muenze-geben.ogg` (+1) | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Münze in den Bau werfen (3 Fassungen) | `sfx:coinPay` | `audio/selbst-erzeugt-muenze-bezahlen-1.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1430), Urteil 🧑 offen |
| Anwerben | `sfx:coinRecruit` | `audio/selbst-erzeugt-muenze-anwerben.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1430), Urteil 🧑 offen |
| Münze auf den Boden werfen (2 Fassungen) | `sfx:coinDrop` | `audio/selbst-erzeugt-muenze-wurf-1.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1485), Urteil 🧑 offen |
| Viele Münzen (Reittier, Einsiedler) | `sfx:coinPile` | `audio/selbst-erzeugt-muenzen-beutel.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1430), Urteil 🧑 offen |
| Banner aufnehmen | `sfx:bannerTaken` | `audio/selbst-erzeugt-banner-auf.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1554), Urteil 🧑 offen |
| Banner ablegen | `sfx:bannerBack` | `audio/selbst-erzeugt-banner-ab.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1554), Urteil 🧑 offen |
| Angriffsruf am Tor | `sfx:attackCall` | `audio/selbst-erzeugt-angriffsruf.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1554), Urteil 🧑 offen |
| Galopp auf der Treppe hinunter | `sfx:stairsDown` | `audio/selbst-erzeugt-treppe-ab.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1561), Urteil 🧑 offen |
| Galopp auf der Treppe hinauf | `sfx:stairsUp` | `audio/selbst-erzeugt-treppe-auf.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-1561), Urteil 🧑 offen |
| Pfeil | `sfx:arrow` | `audio/selbst-erzeugt-pfeil.ogg` (+3) | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Schlag | `sfx:strike` | `audio/kandidaten/kenney-rpg-audio-chop.ogg` (+2) | https://kenney.nl/assets/rpg-audio | Kenney | CC0 | zugeordnet |
| Bau-Fortschritt | `sfx:buildProgress` | `audio/kandidaten/kenney-impact-sounds-impactmining-000.ogg` | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | gewählt (Default Claude 2026-10-22, B-558), eingebaut SO6.4 (`buildProgress`) |
| Bau fertig | `sfx:build` | `audio/selbst-erzeugt-bau-fertig.ogg` (+2) | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Tod | `sfx:death` | `audio/kandidaten/block-rpg-1.mp3` (+2) | https://freesound.org/people/colorsCrimsonTears/sounds/641896/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Skill | `sfx:skill` | `audio/kandidaten/fire-rpg.mp3` (+3) | https://freesound.org/people/colorsCrimsonTears/sounds/563541/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Nacht naht | `sfx:warn` | `audio/kandidaten/kenney-impact-sounds-impactbell-heavy-00.ogg` (+2) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | zugeordnet |
| Ankunft: Höhle (`arrived`) | `sfx:arrived:cave` | `audio/selbst-erzeugt-ankunft-hoehle.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Ankunft: Mine (`arrived`) | `sfx:arrived:mine` | `audio/selbst-erzeugt-ankunft-mine.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Ankunft: Eisenstollen (`arrived`) | `sfx:arrived:ironhold` | `audio/selbst-erzeugt-ankunft-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Ankunft: Kristallhöhle (`arrived`) | `sfx:arrived:crystal` | `audio/selbst-erzeugt-ankunft-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Ankunft: Oberfläche (`arrived`) | `sfx:arrived` | `audio/selbst-erzeugt-ankunft-oben.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Respawn (`revive`) | `sfx:revive` | `audio/kandidaten/heal-rpg.mp3` (+3) | https://freesound.org/people/colorsCrimsonTears/sounds/562292/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Wiederbeleben durch Mitspieler (`revived`) | `sfx:revived` | `audio/kandidaten/heal-rpg.mp3` (+1) | https://freesound.org/people/colorsCrimsonTears/sounds/562292/ | colorsCrimsonTears | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Hub-Ausbau | `sfx:hub` | `audio/kandidaten/kenney-impact-sounds-impactmining-000.ogg` (+1) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Zauber Feuerball | `sfx:skill:fireball` | `audio/selbst-erzeugt-zauber-fireball.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Meteor | `sfx:skill:meteor` | `audio/selbst-erzeugt-zauber-meteor.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | neu gebaut (B-1412), nach Gehör abgenommen durch 🧑 2026-12-24 |
| Zauber Eiswall | `sfx:skill:iceWall` | `audio/selbst-erzeugt-zauber-ice-wall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Gewitter | `sfx:skill:lightningStorm` | `audio/selbst-erzeugt-zauber-lightning-storm.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | neu gebaut (B-1412), nach Gehör abgenommen durch 🧑 2026-12-24 |
| Zauber Spott | `sfx:skill:taunt` | `audio/selbst-erzeugt-zauber-taunt.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Schildstoß | `sfx:skill:shieldBash` | `audio/selbst-erzeugt-zauber-shield-bash.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Eisenwall | `sfx:skill:ironWall` | `audio/selbst-erzeugt-zauber-iron-wall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | neu gebaut (B-1412), nach Gehör abgenommen durch 🧑 2026-12-24 |
| Zauber Letztes Gefecht | `sfx:skill:lastStand` | `audio/selbst-erzeugt-zauber-last-stand.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Heilung | `sfx:skill:heal` | `audio/selbst-erzeugt-zauber-heal.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Gruppenheilung | `sfx:skill:groupHeal` | `audio/selbst-erzeugt-zauber-group-heal.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Göttlicher Schild | `sfx:skill:divineShield` | `audio/selbst-erzeugt-zauber-divine-shield.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Auferstehung | `sfx:skill:resurrection` | `audio/selbst-erzeugt-zauber-resurrection.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Rückenstich | `sfx:skill:backstab` | `audio/selbst-erzeugt-zauber-backstab.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Zauber Rauchbombe | `sfx:skill:smokeBomb` | `audio/selbst-erzeugt-zauber-smoke-bomb.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Vorbote (`windup`) | `sfx:windup` | `audio/selbst-erzeugt-vorbote.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1370), Abnahme nach Gehör durch 🧑 offen |
| Fall des Bosses (`bossDefeated`) | `sfx:bossFallen` | `audio/selbst-erzeugt-boss-fall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Boss-Auftritt | `sfx:boss` | `audio/kandidaten/kenney-impact-sounds-impactbell-heavy-00.ogg` (+1) | https://kenney.nl/assets/impact-sounds | Kenney | CC0 | Klangbild B-935: ersetzt digital-audio, Default Claude 2026-11-15 |
| Menü: Auswahl wechseln | `sfx:uiSelect` | `audio/selbst-erzeugt-ui-zeiger-1.ogg` (+1) | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Menü: Auswahl wechseln, Fassung 2 | `sfx:uiSelect:2` | `audio/selbst-erzeugt-ui-zeiger-2.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Menü: Auswahl wechseln, Fassung 3 | `sfx:uiSelect:3` | `audio/selbst-erzeugt-ui-zeiger-3.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Menü: Auswahl wechseln, Fassung 4 | `sfx:uiSelect:4` | `audio/selbst-erzeugt-ui-zeiger-4.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Menü: Auswahl wechseln, Fassung 5 | `sfx:uiSelect:5` | `audio/selbst-erzeugt-ui-zeiger-5.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (reihum mit dem Grund-Klang), Urteil 🧑 offen |
| Menü: Bestätigen; Seekarte auf, Skill-Menü auf | `sfx:uiConfirm` | `audio/selbst-erzeugt-ui-bestaetigen.ogg` (+1) | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | ersetzt 2026-12-24 (Wunsch 🧑: weicher), Urteil 🧑 offen |
| Menü: Zurück; Seekarte zu, Skill-Menü zu | `sfx:uiBack` | `audio/selbst-erzeugt-ui-zurueck.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1386), Urteil 🧑 offen |
| Menü: Abgelehnt; Schiff voll (`cargoFull`) | `sfx:uiDenied` | `audio/selbst-erzeugt-ui-abgelehnt.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1386), Urteil 🧑 offen |
| Menü: Pause | `sfx:uiPause` | `audio/selbst-erzeugt-ui-pause.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1386), Urteil 🧑 offen |
| Menü: Weiter | `sfx:uiResume` | `audio/selbst-erzeugt-ui-weiter.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1386), Urteil 🧑 offen |

Die Lücken Münze geben, Bau-Fortschritt, `revived`, Hub-Ausbau und Boss-Auftritt sind mit B-492 geschlossen, UI-Klicks mit SO7 (B-575), der Hufschlag gehört seit B-1338 zur Umgebung; jede aktive Fertigkeit hat seit B-1338 ihren eigenen Klang (Rückfall: Slot der Klasse, dann `sfx:skill`). Selbst erzeugte Töne stehen mit Rezept in `public/audio/README.md`.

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
| Tiefe: Höhle | `music:tiefe:cave` | `audio/selbst-erzeugt-musik-hoehle.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1352), Urteil 🧑 offen |
| Tiefe: Mine | `music:tiefe:mine` | `audio/selbst-erzeugt-musik-mine.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1352), Urteil 🧑 offen |
| Tiefe: Eisenstollen | `music:tiefe:ironhold` | `audio/selbst-erzeugt-musik-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1352), Urteil 🧑 offen |
| Tiefe: Kristallhöhle | `music:tiefe:crystal` | `audio/selbst-erzeugt-musik-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1352), Urteil 🧑 offen |
| Boss | `music:boss` | `audio/selbst-erzeugt-musik-boss.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1338), Abnahme nach Gehör durch 🧑 offen |
| Niederlage | `music:niederlage` | `audio/kandidaten/selbst-erzeugt-niederlage.ogg` | selbst erzeugt (Rezept `public/audio/README.md`) | Claude (selbst erzeugt) | CC0 | eingebaut (B-573): spielt bei `castleFallen`, sanftes a-Moll, bis die Lobby läuft; Ersatz durch ein Stück aus der Kandidatensuche möglich (Auswahl 🧑) |
| Sieg | `music:ende` | `audio/selbst-erzeugt-musik-sieg.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-936), Urteil 🧑 offen |
| Fest nach dem Sieg | `music:fest` | `audio/selbst-erzeugt-musik-fest.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-936), Urteil 🧑 offen |
| Fest in Sengoku | `music:fest:sengoku` | `audio/selbst-erzeugt-musik-fest-sengoku.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-936), Urteil 🧑 offen |
| Fest am Nil | `music:fest:nil` | `audio/selbst-erzeugt-musik-fest-nil.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut 2026-12-30 (B-936), Urteil 🧑 offen |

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
| Umgebung: Höhle | `ambient:tiefe:cave` | `audio/selbst-erzeugt-tiefe-hoehle.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Umgebung: Mine | `ambient:tiefe:mine` | `audio/selbst-erzeugt-tiefe-mine.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Umgebung: Eisenstollen | `ambient:tiefe:ironhold` | `audio/selbst-erzeugt-tiefe-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Umgebung: Kristallhöhle | `ambient:tiefe:crystal` | `audio/selbst-erzeugt-tiefe-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), Urteil 🧑 offen |
| Hufschlag Schritt: Höhle | `ambient:huf-schritt:cave` | `audio/selbst-erzeugt-huf-schritt-fels.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf nassem Fels; Urteil 🧑 offen |
| Hufschlag Trab: Höhle | `ambient:huf-trab:cave` | `audio/selbst-erzeugt-huf-trab-fels.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf nassem Fels; Urteil 🧑 offen |
| Hufschlag Galopp: Höhle | `ambient:huf-galopp:cave` | `audio/selbst-erzeugt-huf-galopp-fels.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf nassem Fels; Urteil 🧑 offen |
| Hufschlag Schritt: Mine | `ambient:huf-schritt:mine` | `audio/selbst-erzeugt-huf-schritt-bohlen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Bohlen; Urteil 🧑 offen |
| Hufschlag Trab: Mine | `ambient:huf-trab:mine` | `audio/selbst-erzeugt-huf-trab-bohlen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Bohlen; Urteil 🧑 offen |
| Hufschlag Galopp: Mine | `ambient:huf-galopp:mine` | `audio/selbst-erzeugt-huf-galopp-bohlen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Bohlen; Urteil 🧑 offen |
| Hufschlag Schritt: Eisenstollen | `ambient:huf-schritt:ironhold` | `audio/selbst-erzeugt-huf-schritt-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Eisen und Schlacke; Urteil 🧑 offen |
| Hufschlag Trab: Eisenstollen | `ambient:huf-trab:ironhold` | `audio/selbst-erzeugt-huf-trab-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Eisen und Schlacke; Urteil 🧑 offen |
| Hufschlag Galopp: Eisenstollen | `ambient:huf-galopp:ironhold` | `audio/selbst-erzeugt-huf-galopp-eisen.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Eisen und Schlacke; Urteil 🧑 offen |
| Hufschlag Schritt: Kristallhöhle | `ambient:huf-schritt:crystal` | `audio/selbst-erzeugt-huf-schritt-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Kristallkies; Urteil 🧑 offen |
| Hufschlag Trab: Kristallhöhle | `ambient:huf-trab:crystal` | `audio/selbst-erzeugt-huf-trab-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Kristallkies; Urteil 🧑 offen |
| Hufschlag Galopp: Kristallhöhle | `ambient:huf-galopp:crystal` | `audio/selbst-erzeugt-huf-galopp-kristall.ogg` | selbst erzeugt (`task gen:soundpaint`) | Claude (selbst erzeugt) | wie das Spiel | eingebaut (B-1351), auf Kristallkies; Urteil 🧑 offen |
