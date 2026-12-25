# NW14 · CLI · Alte Grafik komplett abbauen: schneller laden, kleineres Paket

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1427, B-1345, B-1439
- **Start-Commit:** 8a3cda6d4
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
- B-1345 › Anforderungen
- B-1439 › Anforderungen

## Nicht-Ziele

Studio (NW12).

## Regeln und Einschränkungen

Entscheidung 015. Die Reihenfolge ist fest: Prüfung beim Start, dann kein Papier mehr laden, dann Zeichenwege löschen, dann Bibliothek und Rig, dann Daten, Doku und Messung. Nach jeder Session baut alles, und kein Spieler sieht ein leeres oder schwarzes Bild.

`testdata/` bleibt unverändert. Die Bildvergleiche gegen das alte Go-Spiel entfallen, weil es diese Bilder nicht mehr gibt.

- **Bereich:** `rust/crates/**`, `rust/Cargo.lock`, `rust/Taskfile.yml`, `rust/paket/**`, `rust/demo/**`, `data/**`, `public/rig/**`, `tools/**`, `tests/**`, `Taskfile.yml`, `.github/workflows/**`, `.gitattributes`, `docs/**`, `README.md`, `requirements.md`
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
- **AC-05** F12 speichert das Fensterbild (B-1345/AC-01, AC-02).
- **AC-06** Das erste Bild einer Aufnahme ist vollständig (B-1439/AC-01).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW14.1 | `NW14.1-pruefung-beim-start.md` | Umsetzung | autonom | fertig |
| NW14.2 | `NW14.2-kein-papier-laden.md` | Umsetzung | autonom | fertig |
| NW14.3 | `NW14.3-welt-und-wasser.md` | Umsetzung | autonom | fertig |
| NW14.4 | `NW14.4-objekte.md` | Umsetzung | autonom | fertig |
| NW14.5 | `NW14.5-figuren-effekte-menue.md` | Umsetzung | autonom | fertig |
| NW14.6 | `NW14.6-anzeige.md` | Umsetzung | autonom | fertig |
| NW14.7 | `NW14.7-paket-bibliothek-rig.md` | Umsetzung | autonom | fertig |
| NW14.8 | `NW14.8-daten-doku-messung.md` | Umsetzung | autonom | fertig |
| NW14.9 | `NW14.9-review.md` | Review | autonom | in Arbeit |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
