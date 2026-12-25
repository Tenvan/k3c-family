# NW6.9 · Review NW6

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW6.1, NW6.2, NW6.3, NW6.4, NW6.5, NW6.6, NW6.7, NW6.8
- **Tickets:** B-895, B-1155, B-1276, B-1282, B-1330, B-1376, B-1409, B-1429
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07

## Ziel

Der ganze Sprint ist gegen seine Kriterien geprüft, Befunde sind behoben und der PR ist gemergt.

## Kontext

Ablauf nach docs/arbeitsweise.md › Review-Session und Skill second-worker. Reviewer-Agent getrennt vom Schreiben.

Blickpunkte:
- Planung: Studio und Knopf der Oberfläche legen weiter Tickets an.
- Welt-Schalter: Jede Welt verhält sich wie vorher, das Studio läuft.
- Tests: Kein Test wurde abgeschwächt, um grün zu werden.
- Grenze: git diff origin/main zeigt keine Änderung an tools/paint/assets, public/grafik, public/audio, tools/soundpaint, data/sounds.json, testdata/golden und testdata/rust.

B-1409/AC-01 ist wörtlich erst erfüllt, wenn NW5 die drei Tests in hud/story_tests.rs gelöst hat (B-1102). Stehen sie noch, das im Ergebnis nennen, der Sprint darf trotzdem abschließen: Sie warten auf ein offenes Ticket.

## Erlaubte Dateien

- `rust/**`
- `data/**`
- `docs/**`
- `testdata/planung/**`
- `tests/**`
- `tools/k3c-workbench/**`
- `tools/preview/*.ts`
- `tools/ruletable/**`

## Nicht-Ziele

Neue Funktionen, Simulation, Balancing, Gen-Läufe, manuelle Abnahmen, Tickets anlegen.

## Schritte

1. git merge origin/main, dann den Diff des Sprints von einem Reviewer-Agent gegen AC-01 bis AC-07 lesen lassen.
2. Grenze zu Grafik, Klang und eingefrorenen Daten mit git diff --stat prüfen.
3. Befunde beheben, größere Punkte unter „Für den Hauptrechner“ notieren.
4. check_run task:check, danach check_run task:check:dev, danach cargo test --workspace in rust.
5. Ticket-Status und Abnahme-Abschnitt der README eintragen, die Abnahme von B-1429 bleibt bei Ralf.
6. PR gegen main öffnen. Der PR startet keine Rust-Tests, darum den vollen Lauf von Hand starten: `gh workflow run ci.yml --ref sprint/nw6`. Erst wenn er grün ist: `gh pr merge --squash` (Auto-Merge ist im Repo aus). Danach Branch und Dateien in .work aufräumen.

## Fertig, wenn

- [ ] AC-01: Unbekannter Sprint wird abgelehnt, neue Tickets stehen auf „eingeplant“, planung_golden ist grün.
- [ ] AC-02: Test mit Attrappe belegt den Abbruch nach dem laufenden Lauf.
- [ ] AC-03: Test aller vier Welten ist grün, die sechs Dateien haben kein Feld worlds, das Studio besteht seine Tests.
- [ ] AC-04: Suche nach „wartet auf RU“ und „Port offen“ findet nichts außer den Tests von B-1102, cargo test --workspace ist grün.
- [ ] AC-05: Notizen von B-895 belegen unter 500 MiB nach einer Stunde.
- [ ] AC-06: Test der Regeltexte ist grün, das Ergebnis von Session 3 nennt jede Stelle.
- [ ] AC-07: Notizen von B-1376 enthalten Werte beider Rechner und die Ursache.
- [ ] AC-01: task check und task check:dev sind grün, der PR ist gemergt.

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
