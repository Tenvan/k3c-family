# NW6.8 · Studio und Vorschau lesen die Welt-Schalter, alte Felder fallen weg

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW6.3, NW6.7
- **Tickets:** B-1155
- **Kriterien:** AC-03

## Ziel

Die sechs Dateien haben kein Feld worlds mehr. Studio und Vorschau arbeiten mit features der Welt-Datei weiter.

## Kontext

Das Studio bleibt lauffähig, NW12 (Studio entfernen) ist keine Voraussetzung.

Studio (rust/tools/crates/k3c-studio/src/world): catalog.rs hält PICKS für Einsiedler, Reittier und Wetter und schreibt sie über worlds_of, render_worlds, set_pick, check_pick und apply_picks in hermits.json, mounts.json und weather.json. Künftig liest und schreibt es features.hermit, features.mount und features.weather der Welt-Datei, mit value_span und write_atomic wie bisher. Fracht, Koop und Fest bietet das Studio nicht an, sie bleiben beim Schreiben unangetastet. edit.rs › HEADER_KEYS bleibt ohne features, damit niemand das Objekt als Ganzes überschreibt. delete.rs und rename.rs müssen die sechs Dateien nicht mehr nachziehen. mcpsrv/tools_world.rs (etwa Zeile 191) beschreibt den Weg. Namen der Tool-Parameter und das Verhalten nach außen bleiben gleich.

Vorschau, nur Lesewege: tools/preview/mounts.ts › stallOf, tools/preview/specials.ts (Zeilen 80 bis 91, mount) und lookup.ts:29 lesen data/mounts.json › worlds. Künftig features.mount der Welt-Datei. Keine Seite, kein Bild und kein Code (F14, K222) ändert sich.

k3c-data/src/{cargo,coop,festival,hermits,mounts,weather}.rs: Feld worlds und seine Prüfungen entfernen. Die Regel, dass die Standard-Welt weder Fest noch Einsiedler noch Reittier hat, muss seit Session 7 beim Bauen der Welt gelten; fehlt sie dort, hier nachtragen.

Fallstricke: Zuerst die Werkzeuge umstellen, dann die Felder löschen, alles in einem Commit. datadoc/datadoc_tests.rs (Zeilen 60 und 63) nennt die Dateien. Die Nutzung des Ports 5181 ist tabu, ein offenes Studio nicht beenden.

## Erlaubte Dateien

- `data/{cargo,coop,festival,hermits,mounts,weather}.json`
- `data/codemap.md`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-sim/src/{cargo,coop,festival,hermit,island,mounts,weather}/**`
- `rust/tools/crates/k3c-studio/src/**`
- `tools/preview/*.ts`
- `docs/rules/*.md`

## Nicht-Ziele

Neue Felder im Studio, Umbau der Vorschau, geänderte Bilder oder Codes, Werte der sechs Dateien.

## Schritte

1. Studio: Tests in catalog_tests.rs auf features umstellen (Welt anlegen, Reittier setzen und leeren, umbenennen, löschen), danach catalog.rs, delete.rs, rename.rs und Beschreibungen anpassen.
2. Vorschau: mounts.ts, specials.ts und lookup.ts umstellen, Tests mounts.test.ts und places.test.ts nachziehen. Die Liste der Einträge muss vorher und nachher gleich sein.
3. Feld worlds aus den sechs Dateien und den Strukturen in k3c-data streichen, Übergangstest aus Session 7 entfernen.
4. Test in k3c-data: Keine der sechs Dateien hat noch ein Feld worlds.
5. rg nach Verweisen auf das Feld in docs/rules, codemaps und Kommentaren, Texte anpassen; Begriff „Welt-Schalter“ ins Glossar.
6. cargo test in rust für k3c-data und k3c-sim, cargo test -p k3c-studio in rust/tools, task test -- preview, dann einmal check:diff.

## Fertig, wenn

- [ ] AC-03: Test: Die sechs Dateien haben kein Feld worlds mehr.
- [ ] AC-03: Der Test mit der Tabelle aller vier Welten aus Session 7 ist unverändert grün.
- [ ] AC-03: Test: Das Studio setzt, ändert und leert Einsiedler, Reittier und Wetter in der Welt-Datei, Fracht, Koop und Fest bleiben dabei erhalten.
- [ ] AC-03: Test: Die Vorschau zeigt je Welt dasselbe Reittier wie vorher, testdata/golden und testdata/rust sind unverändert.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
