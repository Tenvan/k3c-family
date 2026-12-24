# NW11 · DEV · Vorschau zeigt Welten und Gebäude mit Codes, nur zum Ansehen

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** Entwurf
- **Tickets:** B-1402, B-1403
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Die Vorschau zeigt Bilder, Filme und Klänge. Aufbau der Welten und Gebäude steht nur im Studio, das entfällt.

## Ziel

Ralf sieht Welten und Gebäude vollständig, nennt einen Code, und Claude ändert genau diese Stelle. Am Ende sichtbar: zwei neue Teile auf 127.0.0.1:5198.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1402 › Anforderungen
- B-1403 › Anforderungen

## Nicht-Ziele

Bearbeiten in der Oberfläche.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/preview/**`, `docs/glossar.md`
- **Abhängig von:** NW10
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Alle Welten mit Inseln, Ebenen und festen Codes (B-1402/AC-01, AC-02, AC-03).
- **AC-02** Alle Gebäude und Bauplätze mit Werten und festen Codes (B-1403/AC-01, AC-02, AC-03).
- **AC-03** Die Seite nimmt außer Wünschen nichts an (B-1402/AC-04).
- **AC-04** 🧑 Ralf vermisst keine Angabe aus den alten Editoren (B-1402/AC-05, B-1403/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Daten der Welten lesen, Codes vergeben und auflösen (AC-01)
- Ansicht Welten: Route, Querschnitt, Streifen je Ebene (AC-01, AC-03)
- Ansicht Gebäude: Hub-Stufen, Karten, Werte (AC-02)
- Review (AC-01 bis AC-04)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
