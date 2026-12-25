# NW14 · CLI · Alte Grafik komplett abbauen: schneller laden, kleineres Paket

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1427
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude

## Ausgangslage

NW8.6 hat die letzten sichtbaren alten Bilder ersetzt. Der Rückfall auf Papier und Rig lädt und liegt noch im Code.

## Ziel

Schnellerer Start, kleineres Paket, nur noch ein Weg für Bilder.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1427 › Anforderungen

## Nicht-Ziele

Studio (NW12).

## Regeln und Einschränkungen

Reihenfolge: Prüfung beim Start, dann kein Papier mehr laden, dann Zeichenwege löschen, dann Bibliotheken und Rig, dann Daten, dann Doku, zuletzt messen. Nach jedem Schritt baut alles.

- **Bereich:** `rust/crates/**`, `data/*.json`, `tools/{rigexport,rustpaket,sync}/**`, `public/rig/**`
- **Abhängig von:** NW9
- **Braucht 🧑:** Abnahme
- **Sperre:** taskfile

## Beispiele

Siehe Ticket.

## Ausnahme- und Fehlerfälle

Siehe Ticket.

## Akzeptanzkriterien

- **AC-01** Fehlende Bilder fallen beim Bau oder Start auf (B-1427/AC-01).
- **AC-02** Papier und Rig werden nicht mehr geladen und sind entfernt (B-1427/AC-02, AC-04).
- **AC-03** Gewinn gemessen (B-1427/AC-03).
- **AC-04** 🧑 Ralf spielt das neue Paket an (B-1427/AC-05).

## Offene Fragen

keine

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
