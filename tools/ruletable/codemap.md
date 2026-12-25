# tools/ruletable/

## Responsibility
CLI `regeltabelle` (WZ15.2, B-462): schreibt den Block „Hub-Stufe → Gebäude“ aus `data/hub.json` in `docs/rules/materialien-gebaeude.md` (§ 3, zwischen den Marken), dazu den Block „Kosten der Gebäude“ aus `data/buildings.json`. Gleiche Daten ergeben byte-gleichen Text.

## Design
TypeScript unter bun, nur Node-APIs (RU71); Aufruf `bun tools/ruletable/main.ts [-root <ordner>]`.

- `main.ts` (Einstieg), `app.ts`: Flag `-root`; `run(root)` liest `data/hub.json`, `data/buildings.json` und das Regeldokument, ruft `block` und `replaceBlock` und schreibt nur bei einer Änderung, atomar über eine temporäre Datei im Zielordner. Exit 1 bei Fehler, 2 bei falschem Flag.
- `table.ts` (reine Logik ohne Dateizugriff): Marken `START`/`END`; `block(hubJson)` mit einer Zeile je Stufe (Material: das eine Material der Kosten samt Ausbauschritten, Gold zählt nicht, ohne Kosten Holz; Plätze aus `sites` und `islandSites` nach Art gruppiert; Mauer- und Turm-Zone; Händler nur Stufe 1); falsche Feldtypen sind ein Fehler. `replaceBlock` tauscht Start- bis End-Marke, der Rest bleibt byte-gleich, Zeilenenden folgen dem Dokument. `compareBlock` vergleicht ohne zu schreiben.
- `costs.ts` (reine Logik): `costBlock(buildingsJson)` mit einer Zeile je Gebäude, Werte je Stufe (`levels`) oder Tiefe (`costByDepth`) mit „/“ getrennt; Marken `COST_START`/`COST_END`. Nur hier, das Studio kennt diesen Block nicht.
- Details zu `table.ts`: `block` meldet Plätze außerhalb von `levels`, mehrere oder unbekannte Materialien sind ein Fehler; Marken `START`/`END` (`<!-- rules:hub-levels:start|end -->`) stehen je genau einmal im Dokument, sonst bleibt es unverändert.
- Dieselben Regeln nutzt das Studio in `rust/tools/crates/k3c-studio/src/hubplan/table.rs`. Wer die Regeln ändert, ändert beide Fassungen.

## Flow
1. `data/hub.json`, `data/buildings.json` und Dokument lesen → Block erzeugen → Marken im Dokument ersetzen.
2. Gleicher Text: `✅ regeltabelle: Block ist aktuell`; sonst schreiben und `✅ regeltabelle: Block aktualisiert`.

## Integration
- Taskfile-Task `gen:rules` in `tools/Taskfile.yml`.
- Eingabe `data/hub.json` und `data/buildings.json`, Ausgabe `docs/rules/materialien-gebaeude.md`.
- Tests: `app.test.ts`, `costs.test.ts`, `table.test.ts` (Vitest der Wurzel).
