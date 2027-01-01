# NW22 · CLI · Münzwurf, Intro als Spielszene, Werkzeug in der Hand

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 293a3b789
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (2026-12-27)

## Ausgangslage

Befunde vom 26.12. zu Münzwurf, Intro, Lager, Musik, Abnahme-Taste und Werkzeug.

## Ziel

Das Spiel zeigt, was passiert, und hat ein Intro. Am Ende sichtbar: Intro im Hauptmenü, Lager im Radar, fliegende Münze.

## Beteiligte und Zielgruppen

Wer profitiert, wer arbeitet, wer entscheidet oder prüft (🧑)?

## Anforderungen

Verweise auf die Ticket-Specs (`B-009 › Anforderungen`) statt Kopien, dazu nur sprint-eigene Anforderungen.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört (verhindert Ausufern), mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/**`, `tools/paper/**`
- **Abhängig von:** NW21.1
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten.

## Akzeptanzkriterien

- **AC-01** Münzwurf, Intro, Lageranzeige, Musik und Abnahme-Taste sind im Spiel (B-1461, B-1462, B-1474 bis B-1477).
- **AC-02** Der Handwerker trägt Werkzeug nach Tätigkeit (B-1463).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW22.1 | `NW22.1-muenzwurf-intro-lager-musik.md` | Umsetzung | autonom | fertig |
| NW22.2 | `NW22.2-werkzeug-in-der-hand.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-27: AC-01 umgesetzt (NW22.1, PR 983), Abnahme durch 🧑 offen. AC-02 offen (NW22.2, B-1463).
2027-01-01: Alle Tickets abgeschlossen, zuletzt B-1582 (Messung am Gerät steht in der Abnahmeliste). Die Abnahme durch 🧑 läuft über die Abnahmeliste. Sim und Balance: B-1285 nach Aufhebung der Sperre.
