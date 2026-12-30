# RUP1 · INF · Umstellung auf Rust 1.101

- **Status:** geplant
- **Projekt:** RUP
- **Domäne:** INF
- **Reife:** Entwurf
- **Tickets:** B-1568
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Rust 1.99.

## Ziel

Alles baut mit 1.101. Am Ende sichtbar: grüner `task check:diff`.

## Beteiligte und Zielgruppen

Entwicklung.

## Anforderungen

B-1568 › Akzeptanzkriterien

## Nicht-Ziele

Keine neuen Abhängigkeiten.

## Regeln und Einschränkungen

- **Bereich:** `rust/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** deps

## Beispiele

nicht relevant

## Ausnahme- und Fehlerfälle

nicht relevant

## Akzeptanzkriterien

- **AC-01** `task check:diff` grün mit 1.101 (B-1568/AC-01).

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`. Blockierende Fragen verhindern die Freigabe.

## Sessions

- Umstellung und Befunde beheben (AC-01)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
