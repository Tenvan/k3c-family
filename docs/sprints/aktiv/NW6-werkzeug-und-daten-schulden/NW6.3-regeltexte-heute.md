# NW6.3 · Regeltexte nennen heutige Preise, Werkstätten und Wege

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW14.9
- **Tickets:** B-1429
- **Kriterien:** AC-06

## Ziel

Wer die Regeln liest, findet das heutige Spiel. Preise der Gebäude stehen in einer erzeugten Tabelle.

## Kontext

Bei Widerspruch gelten data/ und die nativen Regeln, der Fall kommt ins Ergebnis.

Fundstellen:
- docs/rules/buerger.md, Zeilen 16, 17, 21, 22, 33, 35 bis 39, 42 und 50: Schwert aus der Werkstatt, Elite aus der Schmiede, Händler bei Hub-Mitte +8, Tausch 10 Material = 5 Gold, Rüstungsstufen.
- docs/release/itch-io.md, Zeile 27: Tiefen-Eingänge.
- docs/rules/zielkorridore.md: Zeile 17 (5 bis 20 Gold am Morgen) hat in Zeile 23 schon einen Vorbehalt. Zeile 99 (Gold-Bilanz) ebenso. Der Abschnitt ab Zeile 107 ist als historisch markiert, die Tabelle ab Zeile 163 rechnet mit alten Beträgen.
- docs/rules/materialien-gebaeude.md § 3 bis § 3.2: Zeile 67 warnt vor alten Preisen, die Tabelle § 3.2 nennt sie noch.
- data/buildings.json, Zeilen 5, 14 und 15: Feld heißt „notes“, nicht „note“.

Heute gilt: Bogen vom Bogner, Schwert aus der Schmiede, Rüstung aus der Rüstkammer macht aus Kämpfern Elite, Werkstatt baut Werkzeuggürtel. Händler Kaufen +16 und Verkaufen +20, nur Tiefe 0. Tausch laut data/economy.json › merchant: 10 Material, 2 Gold. Native Ausnahmen stehen im Code, etwa belt_cost in k3c-sim/src/unit/hammer.rs und die Lager-Plätze in island/storage_place.rs.

Vorentscheidungen:
- Neuer zweiter Block rules:building-costs in materialien-gebaeude.md, erzeugt aus data/buildings.json (Name, Material, Gold, HP, Bauzeit, erste Stufe) in der neuen Datei tools/ruletable/costs.ts. Der Block rules:hub-levels bleibt byte-gleich, denn das Studio schreibt ihn mit eigener Fassung (rust/tools/crates/k3c-studio/src/hubplan/table.rs).
- Handpreise im Text fallen weg und verweisen auf den Block. Native Preise, die nur im Code stehen, bleiben im Text mit Fundstelle.
- Zielkorridore bleiben als Zahlen stehen (B-1388: erst das nächste Balancing ändert sie). Nur klar markieren, was alte Skala ist.
- Die Struktur in k3c-data/src/buildings.rs kennt „notes“ nicht, darum bricht buildings_wie_go durch neue Notizen nicht. Test trotzdem laufen lassen.

`testdata/rust/runs/world-values-standard.json` und `world-values-nil.json` enthalten die alten Notizen aus `buildings.json` wörtlich. Ohne Ausnahme in `runs_ref.rs` wird der Vergleich rot. `tests/rulesDocs.test.ts` gibt es noch nicht, die Session legt die Datei an.

## Erlaubte Dateien

- `docs/rules/*.md`
- `docs/release/itch-io.md`
- `data/buildings.json`
- `tools/ruletable/**`
- `tests/rulesDocs.test.ts`
- `tools/Taskfile.yml`
- `rust/crates/k3c-game/tests/runs_ref.rs`

## Nicht-Ziele

Werte oder Regeln ändern, die Seite für itch.io neu schreiben (Browser, Server: NW13), docs/rules/archiv, Grafik- und Klangregeln (klang.md, Zielmaß der Grafik § 3.4).

## Schritte

1. Jede Fundstelle gegen data/ und den nativen Code prüfen und in einer Liste für das Ergebnis festhalten.
2. costs.ts mit Test schreiben, in app.ts als zweiten Block einhängen; Marken und Verhalten wie in table.ts.
3. Marken in materialien-gebaeude.md setzen, task gen:rules laufen lassen, Handpreise in § 3 und § 3.2 ersetzen.
4. buerger.md, zielkorridore.md und die eine Zeile in itch-io.md berichtigen (Wechsel über gebaute Treppen).
5. notes der Zeilen workshop, smithy und armory in data/buildings.json neu formulieren, sonst nichts in der Datei anfassen.
6. In `runs_ref.rs` eine Ausnahme nach dem Muster `without_hub_notes` ergänzen, die nur die geänderten Notizen aus `buildings.json` auf beiden Seiten entfernt; `testdata/` bleibt unverändert.
7. In `tools/Taskfile.yml` › `rules` die `desc` um `data/buildings.json` und den neuen Block erweitern, sonst nichts ändern.
8. tests/rulesDocs.test.ts: beide erzeugten Blöcke sind aktuell; „Tiefen-Eingang“ steht in docs/rules (ohne archiv) und docs/release nur in Zeilen, die ihn als früher oder als „ohne native Regeln“ kennzeichnen.
9. task test -- ruletable, task test -- rulesDocs, cargo test -p k3c-data, dann einmal check:diff.

## Fertig, wenn

- [ ] AC-06: Test: Beide erzeugten Tabellen sind aktuell, kein Regeltext nennt Tiefen-Eingänge als heutigen Weg.
- [ ] AC-06: Das Ergebnis listet jede geprüfte Stelle mit Datei, altem Text und Quelle in data/ oder im Code.
- [ ] AC-06: In data/buildings.json sind nur Felder „notes“ geändert, cargo test -p k3c-data ist grün.
- [ ] AC-06: `cargo test -p k3c-game --test runs_ref` ist grün.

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
