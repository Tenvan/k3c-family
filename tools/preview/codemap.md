# tools/preview/

## Responsibility
Vorschau des gemalten Looks (Entscheidung 015, B-1331, B-1332): zeigt Bilder, Filme, Klänge, Welten und Gebäude mit festem Code, dazu alle Reittiere, und nimmt Änderungswünsche an einer Bildstelle auf. Ersetzt Asset-Seiten, Welten-Editor und Gebäude-Planer des Studios, aber nur zum Ansehen.

## Design
TypeScript unter bun, nur Node-APIs; die Seite ist HTML, CSS und JavaScript ohne Framework und ohne Build.

| Datei | Rolle |
|---|---|
| `main.ts` | Befehle `server`, `zeig`, `ablegen`, `wunsch`, `code`, `wache` |
| `parts.ts` | Teile der Stücke mit Code-Buchstaben, Datenformen |
| `pages.ts` | Menüpunkte mit ihren Reitern und die Zuordnung der Gruppen; Unbekanntes landet auf der Seite seines Teils |
| `store.ts` | Speicher: `codes.json` (eingecheckt) und `.preview/state.json`, Änderungen nur unter Sperre (`.preview/.lock`) |
| `show.ts` | Einstellen (Code reservieren, kopieren, verkleinern, Fassung sichtbar machen) und Ablegen |
| `sketches.ts`, `thumb.ts` | Arbeitsbilder als Skizzen ab E501; kleine Ausgaben über ffmpeg (optional) |
| `listing.ts` | Seiten mit Stücken und Wünschen als JSON |
| `wishes.ts`, `lookup.ts` | Änderungswünsche; was ein Code meint und in welcher Datei es steht |
| `places.ts` | feste Codes W… und G… in `places.json` (eingecheckt, Abschrift in `.preview/`), Schlüssel ist der Ort in den Daten |
| `gamedata.ts`, `facts.ts`, `pictures.ts` | `data/*.json` lesen; Werte in deutschen Worten mit Einheit; Ausschnitte der gemalten Blätter |
| `worlds.ts`, `specials.ts`, `level.ts` | Welten mit Inseln und Ebenen; was eine Welt anders macht; Abschnitte einer Ebene aus `k3c-game sim world` |
| `buildings.ts` | Gebäude, Stufen und Bauplätze mit den Bildern und Werten der gewählten Welt; ein Gebäude, das nur in den `overrides.buildings` einer Welt steht, gilt als eigenes dieser Welt |
| `mounts.ts` | Stall: alle Tiere aus `paper.json` › `reittiere` mit Welt, Preis und Stärke aus `mounts.json` und `monarch.json` (mehrere Einträge je Tier: es zählt der der gewählten Welt), Stand („im Spiel“, „Entwurf“, „wird noch gemalt“); einzige Stelle der deutschen Tiernamen |
| `server.ts` | HTTP nur auf 127.0.0.1:5198, liest nur (außer `POST /wish`); Prüfung von Host, Origin und Pfad, Range für Film und Ton |
| `web/` | Seite: Adresse (`route.js`), Ablauf (`main.js`), Menü (`rail.js`), Reiter in Zeilen (`tabs.js`), Welten (`worlds.js`, `strip.js`), Bauplan (`buildings.js`), Stall (`mounts.js`), Galerie, Großansicht (`viewer.js`), Detailfeld (`drawer.js`), Startseite mit gemerkten Änderungen (`start.js`, `wishrow.js`); geprüft in `web.test.ts` (happy-dom) |

- Menüpunkt, Reiter und Ort stehen in der Adresse (`#/gegner/Wolf`, `#S89`, `#W3-6`); die gewählte Welt merkt sich der Browser.
- Eine neue Datei in `data/worlds/` erscheint ohne Codeänderung; fehlt das Spiel, fehlt nur der Querschnitt.
- Ein Stück namens `entwurf-reittier-<id>` (`<id>` wie in `paper.json`, z. B. `weisser-wolf`) erscheint von selbst im Stall, sein Film heißt `entwurf-reittier-<id>-gang` und steht dort als zweiter Code; die Gruppe heißt „Reittiere: Entwürfe“. Das alte Papierbild zeigt der Stall nie.
- Zieht ein Reiter auf eine andere Seite um, führt die alte Adresse dorthin (`homeOf` in `web/data.js`).
- Eine Nummer gibt es über alle Teile nur einmal, sie ändert sich nie; der `name` verbindet neue Fassungen mit dem Code.
- `.preview/` (Medien, Fassungen, Skizzen, Wünsche) ist nicht eingecheckt und liegt nur auf dem Rechner, auf dem gemalt wird.

## Flow
1. `task vorschau:zeig -- --teil gegner --name wolf-lauf …` → `show` → `.preview/media/<CODE>/<n>.<ext>`.
2. Seite fragt alle 3 s `GET /list`; neue Fassungen erscheinen von selbst, eine geänderte Seite lädt sich neu.
3. Klick im Bild und Satz → `POST /wish` → `task vorschau:wache` meldet ihn, `task vorschau:wunsch -- <nr> erledigt "…"` antwortet.

## Integration
- Taskfile-Namensraum `vorschau`; Tests (`*.test.ts`) im Vitest der Wurzel, Ordner je Test unter `.work/tmp`.
- `K3C_PREVIEW_ROOT` legt für Tests eine andere Wurzel fest.
