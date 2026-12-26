# NW11 · DEV · Vorschau zeigt Welten und Gebäude mit Codes, nur zum Ansehen

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** B-1402, B-1403, B-1410, B-1414, B-1415, B-1421
- **Start-Commit:** e6984626e
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung

## Ausgangslage

Die Vorschau zeigt Bilder, Filme und Klänge in einer langen Seite. Aufbau der Welten und Gebäude steht nur im Studio, das entfällt. Ralf hat den Sprint am 2026-12-24 vorgezogen.

## Ziel

Ralf sieht Welten und Gebäude vollständig, nennt einen Code, und Claude ändert genau diese Stelle. Am Ende sichtbar: Menü mit zehn Punkten und Umschalter für die Welt auf 127.0.0.1:5198.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1402 › Anforderungen
- B-1403 › Anforderungen
- B-1410 › Anforderungen
- B-1414 › Anforderungen
- B-1415 › Anforderungen
- B-1421 › Anforderungen

## Nicht-Ziele

Bearbeiten von Spieldaten in der Oberfläche; eigene Wünsche lassen sich ändern.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/preview/**`, `docs/glossar.md`, `docs/decisions/015-gemalter-look.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Alle Welten mit Inseln, Ebenen und festen Codes (B-1402/AC-01, AC-02, AC-03).
- **AC-02** Alle Gebäude und Bauplätze mit Werten und festen Codes (B-1403/AC-01, AC-02, AC-03).
- **AC-03** Die Seite nimmt außer Wünschen und deren Änderung nichts an (B-1402/AC-04).
- **AC-04** 🧑 Ralf vermisst keine Angabe aus den alten Editoren und findet sich im Menü zurecht (B-1402/AC-05, B-1403/AC-04, B-1410/AC-04).
- **AC-05** Menü und Umschalter der Welt (B-1410/AC-01, AC-02, AC-03).
- **AC-06** Gebäudeseite je Welt gegliedert (B-1414/AC-01, AC-02, AC-03).
- **AC-07** Gemerkte Änderungen auf der Startseite, änderbar (B-1415/AC-01, AC-02, AC-03, AC-04).
- **AC-08** Eigene Seite Reittiere (B-1421/AC-01, AC-02, AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW11.1 | `NW11.1-menue-welten-gebaeude.md` | Umsetzung | autonom | fertig |
| NW11.2 | `NW11.2-review.md` | Review | autonom | blockiert |
| NW11.3 | `NW11.3-gebaeude-je-welt-und-gemerkte-aenderungen.md` | Umsetzung | autonom | fertig |
| NW11.4 | `NW11.4-seite-reittiere.md` | Umsetzung | autonom | fertig |

Entwurf, Dateien entstehen vor dem Aktivieren:

- Daten der Welten lesen, Codes vergeben und auflösen (AC-01)
- Ansicht Welten: Route, Querschnitt, Streifen je Ebene (AC-01, AC-03)
- Ansicht Gebäude: Hub-Stufen, Karten, Werte (AC-02)
- Review (AC-01 bis AC-04)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
