# tools/preview/

## Responsibility
Vorschau des gemalten Looks (Entscheidung 015, B-1331, B-1332): zeigt alle Bilder, Filme und Klänge mit festem Code und allen Fassungen und nimmt Änderungswünsche an einer Bildstelle auf. Ersetzt den Grafik- und Klangteil des Studios.

## Design
TypeScript unter bun, nur Node-APIs; die Seite ist HTML, CSS und JavaScript ohne Framework und ohne Build.

| Datei | Rolle |
|---|---|
| `main.ts` | Befehle `server`, `zeig`, `ablegen`, `wunsch`, `wache` |
| `parts.ts` | Teile der Übersicht mit Code-Buchstaben, Datenformen |
| `store.ts` | Speicher: `codes.json` (eingecheckt) und `.preview/state.json`, Änderungen nur unter Sperre (`.preview/.lock`) |
| `show.ts` | Einstellen (Code reservieren, kopieren, verkleinern, Fassung sichtbar machen) und Ablegen |
| `sketches.ts` | übernimmt fertige Arbeitsbilder aus `.work/stilproben/gemalt` und `.work/skizzen` als Skizzen ab E501 |
| `thumb.ts` | kleine Ausgaben über ffmpeg (optional) |
| `listing.ts` | Inhalt der Seite als JSON |
| `wishes.ts` | Änderungswünsche aufnehmen, listen, beantworten |
| `server.ts` | HTTP nur auf 127.0.0.1:5198; Medien nur aus `.preview/`, Prüfung von Host, Origin und Pfad, Range für Film und Ton |
| `page/` | Übersicht (`overview.js`), Großansicht (`viewer.js`), Zahlenraster (`grid.js`), Wünsche (`wishes.js`), Tasten und Takt (`main.js`) |

- Das Intro (S208) zeigt die Seite als eigenen Teil ganz oben (`page/data.js` › `introFirst`).
- Eine Nummer gibt es über alle Teile nur einmal, sie ändert sich nie; der `name` verbindet neue Fassungen mit dem Code.
- `.preview/` (Medien, Fassungen, Skizzen, Wünsche) ist nicht eingecheckt und liegt nur auf dem Rechner, auf dem gemalt wird.

## Flow
1. `task vorschau:zeig -- --teil gegner --name wolf-lauf …` → `show` → `.preview/media/<CODE>/<n>.<ext>`.
2. Seite fragt alle 3 s `GET /list`; neue Fassungen erscheinen von selbst, eine geänderte Seite lädt sich neu.
3. Klick im Bild und Satz → `POST /wish` → `task vorschau:wache` meldet ihn, `task vorschau:wunsch -- <nr> erledigt "…"` antwortet.

## Integration
- Taskfile-Namensraum `vorschau`; Tests (`*.test.ts`) im Vitest der Wurzel, Ordner je Test unter `.work/tmp`.
- `K3C_PREVIEW_ROOT` legt für Tests eine andere Wurzel fest.
