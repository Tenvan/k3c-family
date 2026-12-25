# NW9 · SIM, CLI · Befunde vom Anspielen: Ausdauer, Startgold, Radar, Waldrand, Klang

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** SIM, CLI
- **Reife:** bereit
- **Tickets:** B-1386, B-1387, B-1388, B-1389, B-1390, B-1391, B-1392, B-1395, B-1396, B-1397, B-1412, B-1424, B-1428, B-1430, B-1435
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen

## Ausgangslage

Ralf hat am 2026-12-24 das Spielpaket angespielt und dabei Stellen angesagt.

## Ziel

Alle Befunde dieses Anspielens sind behoben. Am Ende sichtbar: Radar im Fluss, weicher Waldrand, 100 Gold zum Start, langer Galopp.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1386 › Anforderungen
- B-1387 › Anforderungen
- B-1388 › Anforderungen
- B-1389 › Anforderungen
- B-1390 › Anforderungen
- B-1391 › Anforderungen
- B-1392 › Anforderungen
- B-1395 › Anforderungen
- B-1396 › Anforderungen
- B-1397 › Anforderungen
- B-1412 › Anforderungen
- B-1424 › Anforderungen
- B-1428 › Anforderungen
- B-1430 › Anforderungen
- B-1435 › Anforderungen

## Nicht-Ziele

Balancing-Läufe.

## Regeln und Einschränkungen

Entscheidung 015. `testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `rust/**`, `data/**`, `tools/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** NW8
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Galopp hält dreimal so lange, jeder startet mit 100 Gold im Beutel (B-1388/AC-01, AC-02).
- **AC-02** Die Flaschenpost ist entfernt (B-1389/AC-01, AC-02).
- **AC-03** Das Radar liegt im Fluss über die ganze Breite jeder Bildhälfte (B-1387/AC-01, AC-02).
- **AC-04** Der Waldrand blendet stetig aus (B-1390/AC-01).
- **AC-05** Jede Menü-Aktion hat einen weichen neuen Klang (B-1386/AC-01).
- **AC-06** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün; nur der Ablauf-Test wird über seinen Schreibweg (B-1426) mit Nachweis neu aufgenommen.
- **AC-07** 🧑 Ralf nimmt Radar, Waldrand, Adern und Klang ab.
- **AC-08** Das Lager steht auf beiden Seiten hinter der äußersten Mauer, dort wird abgeliefert (B-1391/AC-01, AC-02, AC-03).
- **AC-09** Leute gibt es nur oben, sie verteilen sich von selbst auf die Tiefen (B-1392/AC-01, AC-02, AC-03).
- **AC-10** Jede Ader hat ein eigenes, auffälliges Bild (B-1395/AC-01, AC-02).
- **AC-11** Eigene Leute stehen nie übereinander (B-1396/AC-01, AC-02, AC-03).
- **AC-12** Truppen bekämpfen Gegner auf dem Weg zum Endboss (B-1397/AC-01, AC-02, AC-03).
- **AC-13** Meteor, Gewitter und Eisenwall klingen wuchtig (B-1412/AC-01, AC-02).
- **AC-14** Waffen von oben kommen in der Tiefe an (B-1424/AC-01, AC-02, AC-03).
- **AC-15** Der Kronendieb ist in jeder Ebene einzuholen (B-1428/AC-01, AC-02).
- **AC-16** Eiswall knistert, Münzen klimpern wie Gold (B-1430/AC-01, AC-02).
- **AC-17** Getrennte Spieler erfahren von einem Burgfall, repariert wird in jeder Ebene, kein Bürger geht beim Laden verloren (B-1435/AC-01, AC-02, AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW9.1 | `NW9.1-werte-und-flaschenpost.md` | Umsetzung | autonom | offen |
| NW9.2 | `NW9.2-radar-im-fluss.md` | Umsetzung | autonom | offen |
| NW9.3 | `NW9.3-waldrand.md` | Umsetzung | autonom | offen |
| NW9.4 | `NW9.4-menueklaenge.md` | Umsetzung | autonom | offen |
| NW9.5 | `NW9.5-lager-aussen-camps-oben.md` | Umsetzung | autonom | offen |
| NW9.6 | `NW9.6-trupp-mit-abstand.md` | Umsetzung | autonom | offen |
| NW9.7 | `NW9.7-review.md` | Review | autonom | offen |
| NW9.8 | `NW9.8-getrennte-ebenen.md` | Umsetzung | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
