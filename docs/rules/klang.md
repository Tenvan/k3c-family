# Regelwerk: Klang

Beschlossen nach dem Live-Test von 🧑 am 2026-11-15 (B-935, Projekt SND): Der Klang war zu konsolenlastig, mit Pieptönen
und zu schnell für gemütliche Couch-Abende. Zuordnung der Klänge: `data/sounds.json` (erste Wahl je Slot klingt),
Katalog `docs/assets/sounds.md`, Urheber und Lizenz `public/audio/README.md`. Begriffe: [Glossar](../glossar.md)
(Klangbild, Mischpegel, Ducking).

## 1. Klangbild

**Regel:** Jeder Klang des Spiels passt zu einem ruhigen Abend auf der Couch, mehrere Leute vor einem Fernseher:

| Merkmal | Bedeutung |
|---|---|
| warm | Schwerpunkt in Bass und Mitten, keine spitzen Höhen |
| akustisch | echte Instrumente und Geräusche statt Synthesizer |
| Holz | Bauen, Schläge, Treffer klingen nach Holz, Stein und Werkzeug |
| Stoff | weiche, dumpfe Aufpralle (Gegner fallen, Schritte, Beutel) |
| Glocken | Warnungen und Ankündigungen als tiefe Glocke, nicht als Signalton |
| gedämpft | leise im Mix, keine Pegelspitzen; Musik tritt hinter das Spiel zurück |
| langsam | ruhige Tempi, weiche Ein- und Ausklänge, kein hektisches Wiederholen |

**Ausschlüsse:** Kein Slot nutzt als erste Wahl

- Synth-Piepen (Sinus- und Rechteck-Töne als Rückmeldung, „Powerup“-Fanfaren),
- 8-Bit und Chiptune,
- schrille Hochfrequenz (Laser, Phaser, Zap),
- Klänge der Kenney-Pakete „digital-audio“ und „interface-sounds“.

**Begründung:** Gleichmäßiger, leiser Klang ermüdet nicht und stört Gespräche im Raum nicht; Holz, Stoff und Glocken
passen zur gemalten Welt (Entscheidung 015).

**Prüfung:** `rust/crates/k3c-game/src/audio/klang_tests.rs` prüft die erste Wahl jedes Slots gegen die Ausschlüsse
(Namensteile `kenney-digital-audio-`, `kenney-interface-sounds-`, `8-bit`, `chiptune`, `nes-`). Alle Musik-Slots klingen
mit selbst erzeugten Stücken (B-936); ein Effekt-Slot hat keine Ausnahme.

**Hell dürfen klingen:** Münzen und Eis. Metall und Frost brauchen Höhen, sonst erkennt man sie nicht (B-1430, B-1485).
Den Rest prüft das Ohr von 🧑 am TV (B-935/AC-03).

## 2. Mischpegel

**Regel:** Der Abschnitt `mischung` in `data/sounds.json` dämpft die Busse vor den Einstellungen des Spielers
(`effekte`, `musik`, je 0 … 1) und formt das Ducking bei Warnungen (`duckPegel` 0 … 1, `duckAnstieg`, `duckHalten`,
`duckAbklingen` in Sekunden). Das Ducking senkt die Musik weich und nur so weit, dass die Warnung hörbar bleibt; es
springt nicht.

`mischung.kampf` hält den Nahkampf unter den Zaubern: `pegel` für Schlag und Treffer, `zusammen` = Anteil des leiseren im
selben Takt (zusammen höchstens 2 dB lauter als der lautere allein), `folge` und `erholung` lassen dichte Schläge
zurücktreten. Nachts klingen Zauber mit `zauberNachts`, alles andere gedämpfter. Hinter allen Stimmen sitzt ein Begrenzer:
Die Summe übersteuert nie, unter der Decke bleibt der Klang unverändert.

**Begründung:** Die Einstellungen bleiben 0 … 1 für den Spieler; der Grundpegel des Spiels ist eine Mischentscheidung
und gehört in die Daten, nicht in den Code.

**Verweis:** `rust/crates/k3c-game/src/audio/register.rs` (liest und prüft die Werte), `duck.rs` (Ducking), `clash.rs` (Nahkampf),
`rust/crates/k3c-platform/src/audio/limiter.rs` (Begrenzer).

## 3. Musik und Umgebung der gemalten Welt

**Regel (B-1338, Entscheidung 🧑 2026-12-23):**

- Musik folgt der Tageszeit: morgens und tags Laute und Flöte, abends und nachts Harfe und Streicher. Das alte Stück klingt
  aus, bevor das neue einsetzt.
- Gefahr kündigt sich vor dem Sichtkontakt deutlich an. Im Kampf selbst ist die Musik dünn und leise, nach dem letzten
  Gegner folgt eine kurze Entwarnung.
- Umgebung (Vögel, Grillen, Kauz, Laub, Fluss, Feuer, Wetter, Hufschlag) folgt Ort, Tageszeit und Gangart, immer weich
  nachgeführt; in der Pause wird sie gedämpft. Bei zwei Spielern in derselben Stufe gilt das jeweils nähere Ohr.
- **Unter Tage (B-1351, B-1352):** Jede Ebene (Höhle, Mine, Eisenstollen, Kristallhöhle) hat ein eigenes Musikstück, einen
  eigenen Klangteppich, den Hufschlag auf ihrem Boden und einen eigenen Hall für Effekte und Hufe; der Fluss fließt überall,
  Feuer bleibt. Warnung, leiser Kampf und Entwarnung gelten wie oben. Beim Wechsel der Ebene blenden Musik und Umgebung in
  etwa 1,5 s über, ohne Loch. Dazu klingt die Ankunft leise mit: ein Luftzug, zwei Hufe auf dem neuen Boden, ein tiefer Ton
  in der Tonart der Ebene (zurück oben: Gras und Harfe).
- **Zwei Spieler in verschiedenen Ebenen:** Die Musik folgt der flacheren (steht einer oben, der Tageszeit), die Umgebung
  mischt beide je zur Hälfte.
- **Vorbote (B-1370):** Holt ein Flächenschlag aus, klingt ein tiefes, leises Grollen, das mit dem Schlag seinen Gipfel
  erreicht; höchstens alle 1,5 s, für die Flammenspur höchstens alle 8 s (`mischung.vorbote`).
- In der Pause halten laufende Effekte an und klingen danach an ihrer Stelle weiter; Menüklänge klingen.
- Alle Stücke entstehen aus Code (`tools/soundpaint`, `task gen:soundpaint`), nichts ist einem anderen Spiel nachgebaut.

**Verweis:** `rust/crates/k3c-game/src/audio/{music,danger,ambient,depths,ears,deck,store}.rs`, Hall
`rust/crates/k3c-platform/src/audio/hall.rs`, Werte `data/sounds.json` › `mischung` (`landschaft.tiefe`, `raeume`, `uebergaenge.ebene`).

## 4. Zauber

**Regel (B-1338, B-1412):** Alle Zauber sind gleich laut: Ihr lautester Moment (400 ms) liegt bei -18 LUFS. Keiner hat höhere
Spitzen als die übrigen. Lauter dürfen nur sein:

| Klang | Lautester Moment | Warum |
|---|---|---|
| Gewitter, Fall des Bosses | etwa -15,5 LUFS | naher Blitz und Ende eines Bosskampfs |
| Meteor | -13,2 LUFS | der stärkste und seltenste Zauber (120 s Abklingzeit); 🧑 hat diese Fassung am 2026-12-24 nach Gehör abgenommen |

Die Wucht kommt aus Druck, Haltezeit und der Stille davor, nicht aus höheren Spitzen. Schwere Schläge sind Rauschen und tiefer
Druck; klingende Teiltöne machen aus dem Schildwall ein Glockenspiel, einzelne Klopfer aus dem Blitz einen umfallenden Stuhl.

**Prüfung:** `tools/soundpaint/soundpaint.test.ts` misst Meteor, Gewitter und Eisenwall gegen die übrigen Zauber;
`task gen:soundpaint -- --pruefen` misst jede fertige Datei (Lautheit ±0,5 LU, Spitze unter -1 dBTP, Einschlag auf 20 ms).

**Verweis:** `tools/soundpaint/spells/recipes.ts` (Zeiten, Dauer, Lautheit, Decke je Zauber).

## 5. Bedienung

**Regel (B-1386):** Jede Menü-Aktion hat ihren Klang aus Holz und Harfe, passend zum Menüstück. Er setzt weich ein (in der
ersten Millisekunde höchstens ein Zehntel der Spitze), und sein lautester Moment liegt mindestens 4 LU unter dem Menüstück.

| Aktion | Klang |
|---|---|
| Auswahl bewegen, Wert ändern | `sfx:uiSelect`, fünf Fassungen |
| Bestätigen, Skill-Menü auf, Seekarte auf | `sfx:uiConfirm` |
| Zurück mit B oder Esc, Skill-Menü zu, Seekarte zu | `sfx:uiBack` |
| Abgelehnt, Schiff voll | `sfx:uiDenied` |
| Pause | `sfx:uiPause` |
| Weiter nach der Pause | `sfx:uiResume` |

- **Fassungen:** Slots `<slot>:2` bis `<slot>:5` klingen mit dem Grund-Klang reihum, nie zufällig; fehlt eine, spielt der
  Grund-Klang. Höchstens vier Stimmen je Grund-Klang, alle Fassungen zusammen. Auch die Münzen nutzen das: Aufheben und
  Bezahlen je drei Fassungen, Wurf auf den Boden zwei.
- **Zwei Spieler:** Blättern beide im selben Takt oder melden zwei Stellen dieselbe Aktion, klingt sie einmal.
- Die Nacht dämpft diese Klänge nicht, und in der Pause klingen sie aus, statt mit dem Spiel stehen zu bleiben.
- **Pfeile:** Auch bei einem Schuss je Takt bleiben sie nachts mindestens 2 LU unter der Kampfmusik (gemessen -33,4 zu
  -30,7 LUFS); am Tag liegen sie höchstens 2 LU darüber (-29,0).

**Prüfung:** `rust/crates/k3c-game/src/audio/{events,takes,level}_tests.rs`; `level_tests.rs` misst die fertigen Dateien mit den
Mischpegeln und der Stimmen-Grenze des Spiels, der alte 8-Bit-Klick fällt dort durch.

**Verweis:** `rust/crates/k3c-game/src/audio/events.rs` › `cue_slot`, `takes.rs`; Rezepte `tools/soundpaint/cues/`.
