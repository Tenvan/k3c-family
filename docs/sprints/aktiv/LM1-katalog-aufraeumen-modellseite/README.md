# LM1 · DEV · Katalog aufräumen und Einstellungsseite für lokale Modelle

- **Status:** aktiv
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** b332f8f90
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-11-29 🧑 Chat

## Ausgangslage

Siehe B-1296 und B-1297.

## Ziel

Der Katalog ist aufgeräumt und das Studio verwaltet lokale Modelle. Am Ende sichtbar: Seite „Einstellungen › Lokale Modelle“.

## Beteiligte und Zielgruppen

🧑 als Designer und Abnehmer.

## Anforderungen

B-1296 › Anforderungen, B-1297 › Anforderungen.

## Nicht-Ziele

Überarbeiten mit Modell (B-1298).

## Regeln und Einschränkungen

Wie in den Tickets.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `rust/tools/crates/k3c-assetkit/**`, `rust/tools/crates/k3c-workbench/src/playtest/**`, `tools/k3c-studio/frontend/**`, `docs/decisions/005-papierschnitt-assets-mcp.md`, `CLAUDE.md`
- **Abhängig von:** –
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** B-1296/AC-01, AC-02.
- **AC-02** B-1297/AC-01 bis AC-05.

## Offene Fragen

keine blockierende; Download-Liste siehe B-1297.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM1.1 | `LM1.1-katalog-aufraeumen.md` | Umsetzung | autonom | in Arbeit |
| LM1.2 | `LM1.2-einstellungsseite.md` | Umsetzung | autonom | offen |
| LM1.3 | `LM1.3-review.md` | Review | autonom | offen |

- LM1.1: Katalog aufräumen (B-1296/AC-01, AC-02)
- LM1.2: Einstellungsseite (B-1297/AC-01 bis AC-04)
- LM1.3: Review

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
