# LM3 · DEV · Variationen aus vorhandenen Assets ableiten

- **Status:** geplant
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Siehe B-1299.

## Ziel

Aus einem Asset lassen sich Variationen ableiten. Am Ende sichtbar: Vorschläge nebeneinander, „anlegen“.

## Beteiligte und Zielgruppen

🧑 als Designer und Abnehmer.

## Anforderungen

B-1299 › Anforderungen.

## Nicht-Ziele

Einbinden ins Spiel; B-1300.

## Regeln und Einschränkungen

Wie in B-1299.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`, `docs/glossar.md`
- **Abhängig von:** LM2
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1299.

## Ausnahme- und Fehlerfälle

Siehe B-1299.

## Akzeptanzkriterien

- **AC-01** B-1299/AC-01 bis AC-04.

## Offene Fragen

keine

## Sessions

- LM3.1: Ableiten und anlegen (B-1299/AC-01 bis AC-03)
- LM3.2: Review

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
