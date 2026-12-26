# NW12 · DEV · Studio entfernen: Fenster, MCP-Server und Verweise

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** Entwurf
- **Tickets:** B-1404, B-1405, B-1406
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Ralf am 2026-12-24: Anpassungen am Spiel nur noch im Gespräch mit Claude, das Studio kann komplett raus. Die Vorschau zeigt nach NW11, was die Editoren zeigten.

## Ziel

Ein Werkzeug weniger, kürzere Prüfläufe, ein klarer Weg für Änderungen. Am Ende sichtbar: `task --list` ohne Studio.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1404 › Anforderungen
- B-1405 › Anforderungen
- B-1406 › Anforderungen

## Nicht-Ziele

Umbau der Workbench, Balancing-Läufe.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/k3c-studio/**`, `rust/tools/**`, `tools/webkit/**`, `tools/checkdiff/**`, `tests/**`, `.mcp.json`, `.claude/**`, `Taskfile.yml`, `.github/workflows/ci.yml`, `rust/crates/k3c-balance/Taskfile.yml`, `CLAUDE.md`, `docs/**`
- **Abhängig von:** NW11
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** taskfile

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Läufe und Berichte gehen über task, die Sperre gilt weiter (B-1404/AC-01, AC-02).
- **AC-02** Kein Code und keine Einstellung nennt das Studio (B-1405/AC-01, AC-02).
- **AC-03** Regeln, Agenten und Skills nennen den neuen Weg (B-1406/AC-01).
- **AC-04** 🧑 Ralf bestätigt vor dem Löschen und nimmt Entscheidung 016 an (B-1405/AC-03, B-1406/AC-02).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW12.1 | `NW12.1-laeufe-ueber-task.md` | Umsetzung | autonom | fertig |

Entwurf, Dateien entstehen vor dem Aktivieren:

- Läufe über task (AC-01)
- Ralfs Bestätigung einholen, Tag `studio-final`, Studio entfernen (AC-02, AC-04)
- Assetkit auflösen, gemeinsamen Code kürzen (AC-02)
- Entscheidung 016, Regeln, Agenten, Skills (AC-03, AC-04)
- Review (AC-01 bis AC-04)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
