# LM6 · DEV · Rendern übersteht kurz gesperrte Dateien

- **Status:** erledigt
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** d34d53e9e
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude, 2026-11-29

## Ausgangslage

Siehe B-1305; blockiert die Abnahme-Tickets B-1301, B-1302, B-1304 und B-1306.

## Ziel

`task test` scheitert nicht mehr an kurz gesperrten Dateien. Am Ende sichtbar: grüner Lauf.

## Beteiligte und Zielgruppen

🧑 und Agenten.

## Anforderungen

B-1305 › Anforderungen.

## Nicht-Ziele

Virenscanner-Einstellungen, git in Rust-Test-Repos.

## Regeln und Einschränkungen

Wie in B-1305.

- **Bereich:** `tools/paper/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Siehe B-1305.

## Ausnahme- und Fehlerfälle

Siehe B-1305.

## Akzeptanzkriterien

- **AC-01** B-1305/AC-01.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM6.1 | `LM6.1-umbenennen-wiederholen.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-11-29: AC-01 geprüft (Ergebnis LM6.1); `task:test` und `check:dev` grün.
Abnahme-Ticket B-1307 erledigt, dazu B-1301, B-1302, B-1304, B-1306.
