# DN1 · DEV · Flackernde Werkzeug-Tests

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude

## Ausgangslage

Befund aus WN4.4 und KN1.4: Studio-Tests mit Datei- und git-Zugriffen scheitern unter Last sporadisch (`assetsui::tests::assets_list_test_repo`, `localmodels::runtime_tests::ohne_laufzeit_laden_entpacken_zip_weg`, früher `revise` und `review`, Meldung „Zugriff verweigert“, os error 5). Einzeln laufen sie grün. Vermutet: Virenscanner oder Parallelität hält frische Dateien offen (B-1324).

## Ziel

`task:check:dev` ist auf Ralfs Rechner verlässlich. Am Ende sichtbar: drei grüne Läufe `check:dev` in Folge.

## Beteiligte und Zielgruppen

Alle, die vor dem Commit `check:diff` und `check:dev` laufen lassen; Claude setzt um; 🧑 muss nichts abnehmen.

## Anforderungen

B-1324 › Akzeptanzkriterien, dazu:

- Geplante Sessions: DN1.1 Ursache belegen (Fixture-Zugriffe der betroffenen Tests auflisten, Zugriff-verweigert-Stellen messen, „vermutet“ in „belegt“ wandeln); DN1.2 beheben (gemeinsame Test-Hilfe mit Wiederholung bei os error 5 für Datei- und git-Zugriffe, Fixtures in `.work/` statt Systemordner, keine feste Wartezeit); DN1.3 drei Dauerläufe und Review.
- Die Hilfe liegt einmal im gemeinsamen Test-Code der Studio-Crates, nicht je Test.

## Nicht-Ziele

Weniger Parallelität als Dauerlösung (höchstens als Befund), Umbau der Tests auf Mocks, Änderung des Produktcodes ohne Bezug zur Ursache.

## Regeln und Einschränkungen

Schreiben nur im Repo (`.work/`, nicht `%TEMP%`). Wiederholung nur für erwartbare Datei-Sperren (os error 5 und 32), mit Obergrenze und Log; echte Fehler schlagen weiter durch.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `rust/tools/crates/k3c-workbench/**`, `Taskfile.yml`, `rust/tools/Taskfile.yml`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

`task:check:dev` unter Last: `assets_list_test_repo` scheitert heute einmal von fünf Läufen; nach dem Sprint dreimal grün nacheinander.

## Ausnahme- und Fehlerfälle

Ein Test scheitert auch nach den Wiederholungen → das Log nennt Datei und Versuche, der Test schlägt fehl (kein Verschlucken). Ursache ist der Virenscanner und nicht behebbar → Ausnahme dokumentieren, Ticket für eine Scanner-Ausnahme bei 🧑.

## Akzeptanzkriterien

- **AC-01** Ursache belegt und behoben; drei Läufe `task:check:dev` in Folge grün (B-1324/AC-01).
- **AC-02** Die Wiederholung gilt nur für Datei-Sperren und ist durch einen Test belegt.
- **AC-03** `task check:diff` grün.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| DN1.1 | `DN1.1-ursache-belegen.md` | Umsetzung | autonom | fertig |
| DN1.2 | `DN1.2-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 bis AC-03 laut DN1.1 und DN1.2; `task check` grün, drei Läufe `task:check:dev` in Folge grün (nach Korrektur der Workbench-git-Hilfen). Review: keine schweren Befunde. Behoben im Lauf: `gitcommit` und zwei Workbench-Testhilfen ohne Wiederholung. Neue Tickets: keine; Sim, Balance, Gen nicht berührt, kein Abnahme-Ticket nötig. Offen: 🧑 muss nichts abnehmen; ob es nach einer Woche Alltag stabil bleibt, zeigt sich erst im Gebrauch.
