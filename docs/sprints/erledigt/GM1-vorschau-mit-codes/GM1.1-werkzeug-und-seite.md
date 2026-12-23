# GM1.1 · Vorschau als festes Werkzeug mit Codes, Fassungen und Wünschen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm1/1-werkzeug-und-seite
- **Abhängig von:** –
- **Tickets:** B-1331, B-1332
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07

## Ziel

`tools/preview/` ersetzt die Wegwerf-Vorschau: gleiche Seite, gleiche Codes, sauber geschnitten, getestet, über `task vorschau` erreichbar. Entscheidung 015 und Glossar liegen bei.

## Kontext

Lauffähige Vorlage in `.work/vorschau/` (`register.ts`, `server.ts`, `zeig.ts`, `ablegen.ts`, `wunsch.ts`, `wache.ts`, `seite.html`, `seite.js`), dazu `verzeichnis.json` und `fassungen/`. Sie ist dicht geschrieben und muss für Lint und Dateigrenzen zerlegt werden. Maler nutzen währenddessen `.work/vorschau/zeig.ts`: Schnittstelle der Befehle beibehalten, die Umstellung macht der Hauptagent.

## Erlaubte Dateien

- `tools/preview/**`
- `Taskfile.yml`
- `tsconfig.json`
- `tools/checkdiff/**`
- `.gitignore`
- `docs/decisions/015-gemalter-look.md`
- `docs/decisions/005-papierschnitt-assets-mcp.md`
- `CLAUDE.md`
- `tools/codemap.md`

## Nicht-Ziele

Studio-Seiten entfernen; Rust ändern; neue Abhängigkeiten.

## Schritte

1. Speicher (`store.ts`): `codes.json` eingecheckt, Zustand und Medien in `.preview/`, Sperre gegen gleichzeitige Schreiber.
2. Befehle: zeig, ablegen, wunsch, wache, umzug (Bestand übernehmen).
3. Server und Medien mit Range, Host-, Origin- und Pfadprüfung.
4. Seite in kleine Module zerlegen, Verhalten der Vorlage beibehalten.
5. Taskfile mit Namensraum `vorschau`, Einträge in `tsconfig.json`, `tools/checkdiff/select.ts` und `.gitignore`.
6. Tests zu AC-01 bis AC-03 und AC-06.

## Fertig, wenn

- [ ] AC-01 bis AC-03, AC-06: Vitest `tools/preview` grün.
- [ ] AC-04: im Browser bedient (Bildschirmfoto).
- [ ] AC-05: Zahl und Codes der Stücke vor und nach dem Umzug gleich.
- [ ] AC-07: Entscheidung 015 und Glossar vorhanden.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen `task test -- tools/preview`.

## Ergebnis

- AC-01 geprüft: Vitest `tools/preview/store.test.ts` (zehn gleichzeitige bun-Prozesse, zehn Codes; zurückgesetztes `codes.json` vergibt keine Nummer doppelt).
- AC-02 geprüft: `store.test.ts` (nur neuer Inhalt ergibt eine Fassung, alte Dateien unverändert, fünf gleiche Aufrufe zugleich ergeben eine).
- AC-03 geprüft: `server.test.ts` (acht Pfade nach außen, fremder Host, fremder Origin, falscher Typ, zu lang, kaputter Zustand).
- AC-04 geprüft: im Browser per Tastatur bedient (Sprung, Blättern, Fassungen, Raster 91 Felder, Zeitlupe 0,25, Pause, Esc), `grid.test.ts`.
- AC-05 geprüft: 38 Stücke mit gleichen Codes, 70 Fassungen, 136 Skizzen übernommen (einmaliges Skript in `.work/`, kein eigener Befehl).
- AC-06 geprüft: `server.test.ts` (Wunsch speichern, beantworten, zurückziehen).
- AC-07 umgesetzt: Entscheidung 015, Glossar (Gemalter Look, Vorschau, Fassung), CLAUDE.md.
- Review (Sonnet, getrennt): sechs Befunde, alle behoben und mit Tests abgesichert.
- Nebenbei angelegt: B-1333 mit Sprint KO1 (Projekt KOP), Idee 🧑 zum dritten Spieler.
