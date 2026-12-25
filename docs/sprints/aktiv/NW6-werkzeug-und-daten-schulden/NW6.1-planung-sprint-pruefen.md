# NW6.1 · Planung prüft den Sprint und legt Tickets eingeplant an

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** –
- **Tickets:** B-1276, B-1330
- **Kriterien:** AC-01

## Ziel

plan_create und plan_set lehnen unbekannte Sprints ab. Ein neues Ticket mit Projekt und Sprint steht sofort auf „eingeplant“.

## Kontext

Stand: planning/edit.rs › set prüft nur das Feld Projekt (check_project_ref in planning/projects.rs, etwa Zeile 269), der Sprint bleibt ungeprüft. planning/create.rs › create_ticket baut das Ticket über k3c_assetkit::ticket::{defaults, draft, add_to_index} und set_fields.

Vorentscheidungen:
- Neue Funktion check_sprint_ref(root, value) in planning/store_resolve.rs neben find_sprint. „–“ ist erlaubt, ein fehlender Sprint ergibt genau: unbekannter Sprint "ZZ9". find_sprint sucht in geplant, aktiv und erledigt, darum gilt auch ein erledigter Sprint als vorhanden.
- Aufruf in edit.rs nur bei Art Ticket und nur, wenn der Aufruf das Feld Sprint setzt. In create_ticket immer, vor dem ersten Schreiben.
- In create_ticket gilt: Sind Projekt und Sprint gesetzt und steht der Status auf „offen“, wird er „eingeplant“, auch wenn „offen“ ausdrücklich kam. Ohne Projekt oder Sprint bleibt es im Kern bei „offen“; das MCP-Tool lehnt diesen Fall über ticket_planned (mcp/planning.rs, etwa Zeile 81) ohnehin ab.

Fallstricke:
- defaults() in k3c-assetkit/src/ticket/draft.rs nicht ändern. Das Studio und der Knopf der Oberfläche nutzen sie, create_tests.rs › kern_ticket_besteht_die_regeln erwartet dort „offen“.
- testdata/planung hat genau 174 Fälle (tests/planung_golden.rs › FAELLE_GESAMT). Es gibt keinen Schreibweg mehr, die Fälle werden von Hand angepasst. Die README dort nennt noch UPDATE_GOLDEN und Go.
- docs/vorlagen/ticket.md und testdata/planung/_vorlagen/ticket.md sind heute gleich und müssen gleich bleiben.
- „offen“ bleibt als Statuswert für den Altbestand gültig (tests/planningDocs.ts, allowed() in edit.rs).
- Tests mit Sprint-Feld brauchen den Sprint in ihrer Fixture: mcp/planning_tests.rs (Zeilen 84 und 149), planning/store_tests.rs (Zeile 20).
- Die laufende Workbench-EXE kennt die neue Regel erst nach Neubau und Neustart.

## Erlaubte Dateien

- `rust/tools/crates/k3c-workbench/src/planning/**`
- `rust/tools/crates/k3c-workbench/src/mcp/planning.rs`
- `rust/tools/crates/k3c-workbench/src/mcp/planning_tests.rs`
- `rust/tools/crates/k3c-workbench/src/mcp/instructions.md`
- `rust/tools/crates/k3c-workbench/tests/**`
- `testdata/planung/**`
- `docs/vorlagen/ticket.md`
- `docs/arbeitsweise.md`
- `docs/agents/issue-tracker.md`

## Nicht-Ziele

Knopf „Ticket anlegen“ der Oberfläche und des Studios, CLAUDE.md, Umbau alter Tickets.

## Schritte

1. Tests zuerst: plan_set mit unbekanntem Sprint wird abgelehnt und die Datei bleibt byte-gleich; vorhandener, erledigter Sprint und „–“ gehen; plan_create mit unbekanntem Sprint schreibt weder Datei noch Index.
2. check_sprint_ref in store_resolve.rs anlegen und in edit.rs und create.rs aufrufen.
3. Statusregel in create_ticket einbauen, vor dem Eintrag in den Index.
4. Golden-Fall ticket-sprint-unbekannt-akzeptiert umbenennen in fehler-ticket-sprint-unbekannt: antwort.txt wird FEHLER: unbekannter Sprint "ZZ9", Zeilenende wie bei den anderen Fehlerfällen, nachher gleich vorher. Die Zahl 174 bleibt.
5. Im Golden-Fall ticket-anlegen-mit-sprint-und-projekt die Zeile Status aus aufruf.json streichen; Datei und Index zeigen weiter „eingeplant“.
6. In beiden Fassungen der Ticket-Vorlage die Statuswerte auf „eingeplant | erledigt | verworfen“ kürzen.
7. testdata/planung/README.md, mcp/instructions.md (Zeile 46 und ab 72), Tool-Beschreibung in mcp/planning.rs und docs/arbeitsweise.md (Zeilen 119 und 120) auf die neue Regel bringen. Hält tests/tool_liste.rs Beschreibungen fest, dort nachziehen.
8. cargo test -p k3c-workbench in rust/tools und task test -- planning, dann einmal check:diff, danach EXE mit task k3c-workbench:build neu bauen und neu starten.

## Fertig, wenn

- [ ] AC-01: Test: plan_set und plan_create lehnen einen unbekannten Sprint ab, die Dateien bleiben unverändert.
- [ ] AC-01: Test: Vorhandener und erledigter Sprint sowie „–“ gehen weiter.
- [ ] AC-01: Test: Ein ohne Status angelegtes Ticket mit Projekt und Sprint steht in Datei und Index auf „eingeplant“.
- [ ] AC-01: planung_golden läuft mit 174 Fällen grün, beide Ticket-Vorlagen sind gleich.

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

- AC-01 geprüft: `sprint_ref_tests` zeigt, dass `plan_set` und `plan_create` einen unbekannten Sprint mit `unbekannter Sprint "ZZ9"` ablehnen und keine Datei ändern.
- AC-01 geprüft: Vorhandener und erledigter Sprint sowie `–` gehen weiter.
- AC-01 geprüft: Ein Ticket mit Projekt und Sprint steht in Datei und Index auf „eingeplant“, auch wenn der Aufruf „offen“ nennt.
- AC-01 geprüft: `planung_golden` mit 174 Fällen grün, beide Ticket-Vorlagen gleich.

### Abweichungen

- Der Sprint muss als ID genannt sein (`X1`). Ein Ordnername wie `X1-thema` zählt nicht als vorhandener Sprint.
- `plan_create` steht in `tests/tool_liste.rs` jetzt bei den Tools, deren Beschreibung von der Go-Fassung abweicht.
