# WL2 · DEV · Welt-Art im Welten-Editor: Ableger oder komplett neu

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Eine Welt erbt über `extends` in `data/worlds/<id>.json` Assets und Werte der Basis-Welt `standard`. Ob sie nur ein Ableger sein soll oder ein eigener Look mit eigenen Einheiten, steht nirgends. Die Statistik „Stand der Welt“ des Welten-Editors (`tools/k3c-studio/frontend/src/world/`) zählt nur Inseln, Stufen, Etappen, Geschichte und geplante Chunks. Die übrigen Punkte des früheren Titels (Fünf-Inseln-Standard, Auto-Reload, Geschichten, Prompts, Werte-Baum) sind erledigt; es bleibt B-1217.

## Ziel

Jede Welt hat eine Art: **Ableger/Episode** oder **komplett neu**. Die Statistik zeigt je Art, was für eine funktionierende Welt noch fehlt. Am Ende sichtbar: im Studio zeigt „Stand der Welt“ für einen Ableger ohne eigene Assets Grün, für eine neue Welt ohne eigene Assets „fehlt“.

## Beteiligte und Zielgruppen

Welten-Designer im Studio; Claude setzt um; 🧑 hat die Spec am 2026-11-21 freigegeben.

## Anforderungen

B-1217 › Akzeptanzkriterien. Pfade gelten im Studio (Go ist entfernt): Frontend `tools/k3c-studio/frontend/src/world/**`, Backend `rust/tools/crates/k3c-studio/src/world/**`.

- Mindestausstattung einer neuen Welt (offen im Ticket, autonom): der Vorschlag des Tickets gilt.
- Geplante Sessions: WL2.1 Feld `kind` in Welt-Datei, Laden und `world_check` (AC-02 Teil Prüfung); WL2.2 „Welt anlegen“ und `world_create` nehmen die Art an (AC-02); WL2.3 Statistik rechnet je Art, Chunks-Zeile als Info (AC-01, AC-03); WL2.4 Review.

## Nicht-Ziele

Neue Welten anlegen, Assets für Welten erzeugen, Balancing der Welten.

## Regeln und Einschränkungen

Neue Datei-Felder nur mit Lade-Prüfung (`k3c-data`); fehlt `kind` in einer bestehenden Welt, gilt Ableger, damit alte Dateien gültig bleiben. Oberfläche nur über `@webkit` (Atomic Design).

- **Bereich:** `tools/k3c-studio/frontend/src/world/**`, `rust/tools/crates/k3c-studio/src/world/**`, `rust/crates/k3c-data/src/**`, `data/worlds/**`, `docs/rules/welten.md`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Neue Welt `nil2` als Ableger von `standard` ohne eigene Assets → Statistik grün. Dieselbe Welt als „komplett neu“ → Zeile „eigene Assets: fehlt“.

## Ausnahme- und Fehlerfälle

Unbekannter Wert für die Art → `world_check` meldet den gültigen Wertebereich und ändert nichts. Welt ohne Feld → gilt als Ableger.

## Akzeptanzkriterien

- **AC-01** Statistik rechnet je Art (Vitest `statsCount.test.ts`: Ableger ohne eigene Assets grün, neu ohne eigene Assets mit „fehlt“, B-1217/AC-01).
- **AC-02** „Welt anlegen“ und `world_create` nehmen die Art an, die Datei enthält sie, `world_check` prüft den Wert (B-1217/AC-02).
- **AC-03** Die Zeile für geplante Chunks ist eine Info ohne Warnfarbe (B-1217/AC-03).
- **AC-04** `task check:dev` grün.

## Offene Fragen

keine (autonom entschieden: Mindestausstattung laut Vorschlag im Ticket)

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WL2.1 | `WL2.1-art-bei-anlage.md` | Umsetzung | autonom | fertig |
| WL2.2 | `WL2.2-review.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 bis AC-03 waren im Code und in Tests schon umgesetzt (WL2.1), AC-04 check:dev grün (WL2.2). Offen für 🧑: `kind` in `world_create` und im Dialog (Golden `mcp_tools_golden` einfrieren oder öffnen).
