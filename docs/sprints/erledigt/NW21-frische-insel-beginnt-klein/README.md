# NW21 · SIM · Eine frische Insel beginnt klein

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 293a3b789
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (2026-12-27)

## Ausgangslage

Befunde vom 26.12.: keine Landstreicher am Lager, Münzen verschwinden ohne Ziel, Hammer bleibt liegen.

## Ziel

Anwerben durch Münzen funktioniert und ist nachvollziehbar. Am Ende sichtbar: besetzte Lager, Landstreicher holen Münzen.

## Beteiligte und Zielgruppen

Wer profitiert, wer arbeitet, wer entscheidet oder prüft (🧑)?

## Anforderungen

Verweise auf die Ticket-Specs (`B-009 › Anforderungen`) statt Kopien, dazu nur sprint-eigene Anforderungen.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört (verhindert Ausufern), mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-sim/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten.

## Akzeptanzkriterien

- **AC-01** Tests belegen volle Lager, das Holen geworfener Münzen und eindeutige Zahlziele.
- **AC-02** Tests belegen, dass gekaufte Werkzeuge geholt werden.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW21.1 | `NW21.1-muenzen-und-lager.md` | Umsetzung | autonom | fertig |
| NW21.2 | `NW21.2-hammer-bleibt-liegen.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-27: AC-01 umgesetzt (NW21.1, PR 983). AC-02 offen (NW21.2, B-1452).
2026-12-30: Befunde vom 28./29.12. großteils auf `main` (PR 998–1004), Abnahme durch 🧑 offen. Stand und Liste: `docs/uebergabe/README.md`.
2027-01-01: Alle Tickets abgeschlossen, zuletzt B-1510. Die Abnahme durch 🧑 läuft über die Abnahmeliste. Sim und Balance: B-1285 nach Aufhebung der Sperre.
