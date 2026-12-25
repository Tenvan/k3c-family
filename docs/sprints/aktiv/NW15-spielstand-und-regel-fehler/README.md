# NW15 · SIM, SRV, INF · Spielstand und kleine Regel-Fehler: Abgebautes, Krone, Blutmond, Niederlage

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM, SRV, INF
- **Reife:** bereit
- **Tickets:** B-1407, B-1008, B-1408, B-1401, B-1328
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude (Aufteilung First/Second Worker 🧑 2026-12-25)

## Ausgangslage

Nach „Weiter“ stehen gefällte Bäume und geöffnete Truhen wieder da, und eine geraubte Krone ist zurück. Dazu kleine Reste in Regeln und Tests. Die Tickets kommen aus TI2, NW3, NW4 und NW6.

## Ziel

Laden stellt genau den Stand vom Speichern her. Am Ende sichtbar: Eine geöffnete Truhe bleibt nach „Weiter“ offen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher; Umsetzung Claude.

## Anforderungen

- B-1407 › Anforderungen
- B-1008 › Anforderungen
- B-1408 › Anforderungen
- B-1401 › Anforderungen
- B-1328 › Anforderungen

## Nicht-Ziele

Alte Spielstände umrechnen, andere Werte.

## Regeln und Einschränkungen

Läuft auf dem Second Worker (`Lane: zweit`). Keine Entscheidung zu Grafik oder Klang (`docs/arbeitsweise.md` › Second Worker). `testdata/` bleibt eingefroren, Ausnahmen nennt das Ticket.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-room/**`, `rust/crates/k3c-game/tests/**`, `testdata/rust/e2e/flow.json`, `docs/protocol.md`, `docs/rules/**`
- **Abhängig von:** NW10, NW14
- **Braucht 🧑:** –
- **Sperre:** spielstand

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Abgebautes, geöffnete Truhen und Skill-Punkte bleiben nach dem Laden weg (B-1407/AC-01 bis AC-03).
- **AC-02** Die Krone liegt nach dem Laden am Boden (B-1008/AC-01 bis AC-03).
- **AC-03** Der Flächenschlag der Elite-Gegner rechnet den Blutmond ein (B-1408/AC-01, AC-02).
- **AC-04** Kein Rest der Dungeon-Master-Seite (B-1401/AC-01, AC-02).
- **AC-05** Der Ablauf-Test deckt Niederlage und Hauptmenü ab (B-1328/AC-01, AC-02).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW15.1 | `NW15.1-abgebautes-bleibt-weg.md` | Umsetzung | autonom | fertig |
| NW15.2 | `NW15.2-krone-am-boden-ueberlebt-laden.md` | Umsetzung | autonom | fertig |
| NW15.3 | `NW15.3-blutmond-elite-schlag.md` | Umsetzung | autonom | fertig |
| NW15.4 | `NW15.4-dungeon-master-reste.md` | Umsetzung | autonom | fertig |
| NW15.5 | `NW15.5-ablauf-test-niederlage.md` | Umsetzung | autonom | fertig |
| NW15.6 | `NW15.6-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
