# tools/preview/

## Responsibility
Vorschau des gemalten Looks (Entscheidung 015, B-1331, B-1332): zeigt Bilder, Filme, Klänge, Welten und Gebäude mit festem Code, dazu alle Reittiere, und nimmt Änderungswünsche an einer Bildstelle auf. Ersetzt Asset-Seiten, Welten-Editor und Gebäude-Planer des Studios, aber nur zum Ansehen.

## Design
TypeScript unter bun, nur Node-APIs; die Seite ist HTML, CSS und JavaScript ohne Framework und ohne Build.

| Datei | Rolle |
|---|---|
| `main.ts` | Befehle `server`, `bauen`, `zeig`, `ablegen`, `wunsch`, `code`, `wache` |
| `parts.ts` | Teile der Stücke mit Code-Buchstaben, Datenformen |
| `slots.ts`, `slots.json` | Plätze (B-1573): Datenform von Seite, Abschnitt und Platz; Zuordnung der Stücke über ihren Namen; Ausnahmen in der Tabelle |
| `slotworlds.ts`, `slotbuildings.ts`, `slotshared.ts` | Plätze der Welten und Tiefen, ihrer Gebäude und der gemeinsamen Seiten, gelesen aus `data/` |
| `pages.ts`, `moved.ts`, `origins.ts` | Menü mit allen Seiten samt Werkbank; wohin alte Reiter heute führen; welche Welt ein Bild zeigt |
| `store.ts` | Speicher: `codes.json` (eingecheckt) und `.preview/state.json`, Änderungen nur unter Sperre (`.preview/.lock`) |
| `show.ts` | Einstellen (Code reservieren, kopieren, verkleinern, Fassung sichtbar machen) und Ablegen |
| `recipes/` | Rezepte (B-1569): je Teil eine Datei, ein Rezept je Zeile, Schlüssel ist der Code; dazu `laeufe.json` (Spielläufe), `staende.json` (Spielstände in Kurzform), `daten.json` (geänderte Spieldaten, z. B. nur eine Bildschicht) |
| `build/recipes.ts` | Datenformen und Prüfung der Rezepte, Vollständigkeit gegen `codes.json` |
| `build/build.ts` | Auswahl, Überspringen, Reihenfolge, höchstens n Spiele zugleich; ein Fehler trifft nur sein Stück |
| `build/capture.ts`, `build/stand.ts` | Spiel im Aufnahmemodus starten; Spielstand und Datenvariante schreiben |
| `build/sheets.ts`, `build/sheetjob.ts`, `build/pixels.ts`, `build/ffmpeg.ts` | je Stück ein eigener Prozess: Bögen, Reihen und Filme aus den gemalten Blättern; PNG lesen und schreiben; ffmpeg-Aufrufe |
| `build/dye.ts` | färbt Landschaftsblätter, die nur als Tonwert gemalt sind, mit den Farbreihen aus `data/painted` (`farben` am Rezept, etwa `forest/day`); rechnet `male_stamm` und `male_blatt` aus `paint.wgsl` nach |
| `build/key.ts` | Schlüssel aus Rezept, Spiel, Daten und Blättern: gleich heißt überspringen |
| `sketches/` | verkleinerte Skizzen zu offener Arbeit und zum Stil samt Mal-Quellen (B-1570), Übersicht in `README.md`; Quellen enden auf `.txt`, damit Lint, tsc und Vitest sie nicht als Code werten |
| `sketches.ts`, `thumb.ts` | Arbeitsbilder als Skizzen ab E501; kleine Ausgaben über ffmpeg (optional) |
| `listing.ts` | alle Seiten als JSON: je Platz eine Kachel mit Zustand (`own`, `shared`, `missing`, `absent`), Grund, Code, Bildern; dazu Wünsche und alte Adressen |
| `wishes.ts`, `lookup.ts` | Änderungswünsche; was ein Code meint und in welcher Datei es steht |
| `places.ts` | feste Codes W… und G… in `places.json` (eingecheckt, Abschrift in `.preview/`), Schlüssel ist der Ort in den Daten |
| `gamedata.ts`, `facts.ts`, `pictures.ts` | `data/*.json` lesen; Werte in deutschen Worten mit Einheit; Ausschnitte der gemalten Blätter |
| `worlds.ts`, `specials.ts`, `level.ts` | Welten mit Inseln und Ebenen; was eine Welt anders macht; Abschnitte einer Ebene aus `k3c-game sim world` |
| `buildings.ts` | Gebäude, Stufen und Bauplätze mit den Bildern und Werten der gewählten Welt; ein Gebäude, das nur in den `overrides.buildings` einer Welt steht, gilt als eigenes dieser Welt |
| `mounts.ts` | Reittiere: alle Tiere aus `paper.json` › `reittiere` mit Welt, Preis und Stärke aus `mounts.json` und `monarch.json` (mehrere Einträge je Tier: es zählt der der gewählten Welt), Stand („im Spiel“, „Entwurf“, „wird noch gemalt“); einzige Stelle der deutschen Tiernamen |
| `server.ts` | HTTP nur auf 127.0.0.1:5198, liest nur (außer `POST /wish`); Prüfung von Host, Origin und Pfad, Range für Film und Ton |
| `web/` | Seite: Adresse (`route.js`), Ablauf (`main.js`), Menü (`rail.js`), Kopf und Abschnitte (`page.js`), Kachel und Platzhalter (`tile.js`), Großansicht (`viewer.js`, `medium.js`, Werte und Ausbaustufen aus `details.js`), Ansichten „Inseln und Ebenen“ (`worlds.js`, `strip.js`) und „Bauplan“ (`buildings.js`), Detailfeld (`drawer.js`), Startseite mit gemerkten Änderungen (`start.js`, `wishrow.js`); geprüft in `web.test.ts` (happy-dom) |

- Aufbau: jede Welt und jede Tiefe hat dieselben sechs Abschnitte (Überblick, Landschaft, Gebäude, Gegner, Reittiere, Musik und Klang) mit denselben Plätzen in derselben Folge; Gemeinsames folgt demselben Muster. Je Platz eine Kachel, alles Weitere in der Großansicht. Entwürfe, Bausteine, Vergleiche, Befunde, Skizzen und Abgelegtes stehen nur in der Werkbank. Unter Landschaft stehen je Ebene `gegend-1` bis `gegend-4` (Titel und Reihenfolge in `slotworlds.ts` › `REGIONS`) und das Blatt der Wahrzeichen, im Überblick der Tiefen ein Kampfbild.
- Seite, Abschnitt und Platz stehen in der Adresse (`#/aegypten/gebaeude/castle`, `#S89`, `#W3-6`). Alte Adressen (`#/gegner/Wolf`, `#/welten/Aufbau/nil`) löst `homeOf` in `web/route.js` auf; ohne Welt gilt die zuletzt geöffnete.
- Jede Kachel mit Bild trägt einen Code: den des Stücks, sonst G… des Gebäudes oder W… des Reittiers, sonst einen festen Platz-Code W… (Schlüssel `kachel/<seite>/<abschnitt>/<platz>` in `places.json`).
- Eine neue Datei in `data/worlds/` erscheint ohne Codeänderung; fehlt das Spiel, fehlt nur der Querschnitt.
- `entwurf-…` und `…-skizze…` landen in der Werkbank. Ein Stück namens `entwurf-reittier-<id>` (`<id>` wie in `paper.json`, z. B. `weisser-wolf`) zählt als Entwurf seines Tiers, sein Film heißt `entwurf-reittier-<id>-gang`.
- Eine Nummer gibt es über alle Teile nur einmal, sie ändert sich nie; der `name` verbindet neue Fassungen mit dem Code.
- `bauen` ersetzt die zuletzt gebaute Fassung (`built` in `state.json`), eine von Hand eingestellte bleibt darunter liegen.
- Bei jedem neuen Stück gehört ein Rezept dazu, sonst schlägt `recipes.test.ts` fehl. Abgelegte Stücke tragen `shelved` und meist einen Grund (`reason`).
- Neues Rezept finden: Lauf und Stand in `recipes/` anlegen, mit `task vorschau:bauen -- <code>` bauen, den Takt am Bild prüfen.
- Läufe kennen `spieler` und `begleiter`; in `eingabe` haben Begleiter die Nummern 2 und 3 (`W` wechselt den König, `1` heilt). Fertige Szenen als `vorlage` liegen in `tools/paint/scenes/`.
- `.preview/` (Medien, Fassungen, Skizzen, Wünsche) ist nicht eingecheckt; `task vorschau:bauen` füllt es auf jedem Rechner neu. Wünsche und Arbeitsbilder entstehen dort nicht wieder.

## Neue Bilder auf ihren Platz
Ein Stück fällt über seinen Namen auf seinen Platz, ohne Eintrag und ohne Codeänderung:

1. Ort: `--welt <id>` oder die Kennung im Namen (`nil`, `sengoku`, `britannien`, `wald`; `hoehle`, `mine`, `eisen`, `kristall`). Vorsilben wie `spiel-` und `film-` zählen nicht.
2. Platz: der längste passende Wortstamm aus `names`, etwa `nil-tag`, `sengoku-zu-zweit`, `britannien-landschaft-lichtung`, `sengoku-dojo`, `nil-schrein`, `koenig-weisser-wolf`, `film-begleiter`. Heißt ein Stück anders, kommt eine Zeile in `slots.json` › `stuecke`.
3. Gemalte Blätter des Spiels (`public/grafik/gemalt/gebaeude-<welt>/<haus>`, `objekte/licht-…-<welt>`, `figuren/monarch-<tier>`) erscheinen auch ohne Stück.
4. Passt nichts, steht das Stück in der Werkbank unter „Ohne Platz“.

Eine neue Welt, ein neues Gebäude, ein neuer Gegner in `data/` erscheint sofort als Platzhalter. Zeigt ein Bild sichtbar eine andere Welt, steht das in `slots.json` › `zeigt`, bei Stücken mit der letzten betroffenen Fassung (`bis`): Der Platz gilt dann als „fehlt noch“, eine neuere Fassung zählt wieder von selbst.

## Flow
1. `task vorschau:zeig -- --teil gegner --name wolf-lauf …` → `show` → `.preview/media/<CODE>/<n>.<ext>`.
2. Seite fragt alle 3 s `GET /list`; neue Fassungen erscheinen von selbst, eine geänderte Seite lädt sich neu.
3. Klick im Bild und Satz → `POST /wish` → `task vorschau:wache` meldet ihn, `task vorschau:wunsch -- <nr> erledigt "…"` antwortet.

4. `task vorschau:bauen` → Rezepte wählen → Spielläufe, Blätter, Klänge, Skizzen nach `.work/vorschau/bau-<pid>/` → `show` → `.preview/`.

## Integration
- Ein Stand darf statt der Kurzform eine `vorlage` nennen (Spielstand im Repo, etwa aus `tools/paint/scenes`). `zeit`, `phase`, `spieler` (`x`, `ebene`) und `welle` ändern die Vorlage, so genügt eine Szene für mehrere Stücke. Filme nennen in `ton` den Code eines Klang-Rezepts, `tonAb` ist der Beginn darin in Sekunden. `film` nennt am Lauf auch eine Welt und zeigt dann ihr Intro. Die Tonspuren der Intros (`ab`, `ein`, `aus` in Sekunden) sind am Film des Spiels gemessen, Bild und Ton beginnen beide mit Takt 1; `recipes.test.ts` meldet, wenn die Einstellungen im Drehbuch (`rust/crates/k3c-game/src/game/film`) nicht mehr dazu passen. `build/work.ts` räumt den Arbeitsordner `bau-<pid>` auch bei Fehler und Strg+C weg und meldet Reste abgebrochener Baue, ohne sie zu löschen.
- Gegenden (B-1393): Welche Gegend an einer Stelle liegt, folgt aus Seed und Breite der Welt (`rust/crates/k3c-game/src/world/painted/regions.rs`), Rezepte wählen sie nur über `kamera` oder den Startort. Ändern sich dort Reihenfolge, Längen oder die Liste `regions` in `data/painted/`, die Läufe `gegend-*` und `schicht-*` am Bild prüfen. Lichtloch, Säulen, Förderrad, Lavahalle und Kristallherz gibt es nur in der ersten Gegend ihrer Tiefe.
- `bauen` braucht die Release-EXE, `public/grafik/gemalt` und ffmpeg; `K3C_PREVIEW_GAME` und `K3C_PREVIEW_DATA` nennen eine andere EXE und andere Spieldaten.
- Taskfile-Namensraum `vorschau`; Tests (`*.test.ts`) im Vitest der Wurzel, Ordner je Test unter `.work/tmp`.
- `K3C_PREVIEW_ROOT` legt für Tests eine andere Wurzel fest.
