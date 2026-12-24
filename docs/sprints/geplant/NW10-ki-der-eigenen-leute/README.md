# NW10 · SIM · KI der eigenen Leute: Analyse, Vorschläge, Verbesserungen

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** Entwurf
- **Tickets:** B-1398
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „NW10 auch freigeben“ in der Sitzung

## Ausgangslage

Beim Anspielen am 2026-12-24 fielen Ralf Schwächen im Verhalten der eigenen Leute auf.

## Ziel

Ein besseres Spielerlebnis durch klügere eigene Leute. Am Ende sichtbar: die von Ralf ausgewählten Verbesserungen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1398 › Anforderungen

## Nicht-Ziele

Gegner-KI, Balancing.

## Regeln und Einschränkungen

Decision-Gate nach der Analyse: ohne Ralfs Auswahl keine Umsetzung.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,combat,island}/**`, `docs/rules/kampf.md`
- **Abhängig von:** NW9
- **Braucht 🧑:** Auswahl der Vorschläge, Abnahme
- **Sperre:** –

## Beispiele

Siehe Ticket.

## Ausnahme- und Fehlerfälle

Siehe Ticket.

## Akzeptanzkriterien

- **AC-01** 🧑 Ralf hat aus den Vorschlägen ausgewählt (B-1398/AC-01).
- **AC-02** Die ausgewählten Verbesserungen sind umgesetzt und getestet (B-1398/AC-02, AC-03).

## Offene Fragen

keine. Welche Vorschläge umgesetzt werden, wählt Ralf nach der Analyse (AC-01); die Freigabe ersetzt diese Auswahl nicht.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
