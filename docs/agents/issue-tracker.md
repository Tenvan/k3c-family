# Issue tracker: k3c-workbench Planung

Tickets, Sprints, Sessions und Projekte liegen als Markdown unter `docs/backlog/`, `docs/sprints/` und `docs/projekte/`.
Lesen und schreiben ausschließlich über die MCP-Tools des Servers `k3c-workbench`; nie `gh issue`, nie direkte Datei-Edits
(der Hook `tools/hooks/planGuard.ts` lehnt sie ab, Regel in `CLAUDE.md` › Planung nur über MCP).

## Konventionen

- Ein Ticket je Datei `docs/backlog/B-<nr>-<slug>.md`, immer als Kopie von `docs/vorlagen/ticket.md` (`plan_create` erledigt das).
- Jedes neue Ticket bekommt beim Anlegen **Projekt und Sprint**; fehlt ein passender Sprint, zuerst den Sprint anlegen.
- Das Ticket ist die Spec (SDD): Akzeptanzkriterien `- **AC-01** …`, Freigabe über das Feld `Spec`.
- Titel als Aussage über das Ergebnis, Begriffe aus `docs/glossar.md`.
- Triage-Zustand steht in Ticket-Feldern, nicht in Labels (siehe `triage-labels.md`).
- Kommentare und Verlauf gehören in den Abschnitt `## Notizen` (`plan_section`).

## Wenn ein Skill „publish to the issue tracker“ sagt

`plan_create` mit Typ Ticket, Projekt und Sprint; Abschnitte danach mit `plan_sections` füllen.
Ein Feature mit mehreren Tickets bekommt zuerst einen Sprint (`plan_create` Typ Sprint), die Sprint-README ist dann die Spec.

## Wenn ein Skill „fetch the relevant ticket“ sagt

`plan_get` mit der ID (`B-1313`, `LM9`, `LM9.1`). Übersicht und Suche über `plan_list`, nächste Session über `plan_next`.

## Läuft k3c-workbench nicht

Erst `bin/k3c-workbench.exe` starten und den MCP neu verbinden. Fehlt dem MCP eine Funktion, schlägt Claude eine Erweiterung
von `rust/tools/crates/k3c-workbench` vor, statt die Dateien direkt anzufassen.

## Wayfinding operations

Für `/wayfinder`. Die **Map** ist ein Sprint, die **Children** sind seine Sessions.

- **Map**: Sprint-README (`plan_get <Sprint>`), Abschnitte Notizen / Entscheidungen / offene Fragen.
- **Child ticket**: Session `<Sprint>.<n>` aus `docs/vorlagen/session.md`, die Frage im Ziel.
- **Blocking**: Feld `Abhängig von:` mit IDs; frei, wenn alle genannten erledigt sind.
- **Frontier**: `plan_next` liefert die nächste offene, freie Session nach Projekt-Rang.
- **Claim**: Session-Status `in Arbeit` per `plan_set`, bevor die Arbeit beginnt.
- **Resolve**: Ergebnis in den Abschnitt Ergebnis der Session, Status `fertig`, Verweis (Kern + ID) in die Sprint-README.
