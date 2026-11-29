# LM2 · DEV · Assets im Katalog mit lokalem Modell überarbeiten

- **Status:** aktiv
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** ae9dff5d6
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (2026-11-29)

## Ausgangslage

Siehe B-1298.

## Ziel

Ein Asset lässt sich im Katalog mit einem lokalen Modell überarbeiten. Am Ende sichtbar: Prompt, Vorschlag, Übernehmen.

## Beteiligte und Zielgruppen

🧑 als Designer und Abnehmer.

## Anforderungen

B-1298 › Anforderungen.

## Nicht-Ziele

B-1299, B-1300.

## Regeln und Einschränkungen

Wie in B-1298.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `tools/k3c-studio/frontend/**`, `tools/paper/fixtures/ui/**`, `docs/decisions/005-papierschnitt-assets-mcp.md`, `docs/standards/paper-mcp.md`, `docs/glossar.md`
- **Abhängig von:** LM1
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1298.

## Ausnahme- und Fehlerfälle

Siehe B-1298.

## Akzeptanzkriterien

- **AC-01** B-1298/AC-01 und AC-02 (Einzelteile, neu rendern).
- **AC-02** B-1298/AC-08 (Probe mit echten Modellen).
- **AC-03** B-1298/AC-03 bis AC-07 und AC-10 (Vorschlag, Übernehmen, Modellanbindung, Vorbild).

B-1298/AC-09 bleibt manuelle Abnahme 🧑.

## Offene Fragen

Siehe B-1298.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM2.1 | `LM2.1-einzelteile-neu-rendern.md` | Umsetzung | autonom | in Arbeit |
| LM2.2 | `LM2.2-probe-modelle.md` | Umsetzung | autonom | offen |
| LM2.3 | `LM2.3-vorschlag-uebernehmen.md` | Umsetzung | autonom | offen |
| LM2.4 | `LM2.4-review.md` | Umsetzung | autonom | offen |

- LM2.1: Einzelteile und neu rendern
- LM2.2: Probe mit echten Modellen
- LM2.3: Vorschlag, Übernehmen, Modellanbindung
- LM2.4: Review

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
