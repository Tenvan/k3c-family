# KN1 · CLI, DEV · Kampf-Nachlauf aus KMP

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** CLI, DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

KMP ist geschlossen; seine offenen Tickets liegen hier. Umsetzbar sind B-1322, B-1320 und die Nachweise zu B-1003; die Mount-Frage B-1034 ist beantwortet, reine Lauf-Tickets sind erledigt.

## Ziel

Fehlende Boss-Grafik hält das Spiel nicht an, Welt-Gegner haben sichtbare Namen, die Editor-Auswahl ist belegt.

## Beteiligte und Zielgruppen

Spieler am PC, Claude setzt um, 🧑 prüft nachträglich.

## Anforderungen

B-1322, B-1320, B-1003 › Akzeptanzkriterien (ohne Sichtprüfungen 🧑).

## Nicht-Ziele

Sim, Balance, Gen; B-1289 (Sichtprüfungen 🧑).

## Regeln und Einschränkungen

Jede Mechanik mit 2 Spielern.

- **Bereich:** `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-game/src/art/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/menu/**`, `rust/tools/crates/k3c-studio/src/world/**`, `tools/k3c-studio/frontend/src/world/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Sengoku in der Dämmerung: die Warnung nennt Ninja und Samurai.

## Ausnahme- und Fehlerfälle

Welt ohne umbenannte Gegner → keine zusätzliche Zeile.

## Akzeptanzkriterien

- **AC-01** Boss ohne ladbares Sheet wird als Platzhalter gezeichnet, genau ein Log (Test).
- **AC-02** Der angezeigte Gegner-Name kommt aus dem Wertesatz der Welt (Test).
- **AC-03** Auswahl Wetter, Reittier, Figur im Studio ist durch Tests belegt, `task:check:dev` grün.

## Offene Fragen

keine (autonom entschieden: Ort der Namen ist die Dämmerungs-Warnung; „Grafik fehlt“ wird nur für Boss-Sheets aufgeweicht)

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| KN1.1 | `KN1.1-boss-platzhalter.md` | Umsetzung | autonom | fertig |
| KN1.2 | `KN1.2-gegner-namen-der-welt.md` | Umsetzung | autonom | fertig |
| KN1.3 | `KN1.3-editor-auswahl-nachweise.md` | Umsetzung | autonom | fertig |
| KN1.4 | `KN1.4-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 bis AC-03 laut Ergebnissen KN1.1–KN1.3; `task:check` grün, `task:check:dev` bis auf zwei Git-Fixture-Tests grün (flackern unter Last, einzeln grün, B-1324). Review durch getrennten Agenten: keine schweren Befunde.
Behoben vorab: keine. Offen (🧑): Sichtprüfung B-1320 (Gegner-Namen in Sengoku), B-1289. Neue Tickets: keine; Gen/Sim: nicht berührt, Abnahme-Läufe des Projekts laufen über B-1316.
