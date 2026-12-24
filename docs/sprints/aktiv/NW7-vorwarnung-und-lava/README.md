# NW7 · SIM, CLI · Flächenschläge kündigen sich an, Lava in jeder Partie

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM, CLI
- **Reife:** bereit
- **Tickets:** B-1370, B-1380
- **Start-Commit:** 5f8cf18ad
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Dialog in der Sitzung

## Ausgangslage

Flächenschläge treffen ohne Ansage (B-1370). Der Lava-Anteil des Eisenstollens wird gewürfelt und kann 0 sein (B-1380). Ralf hat beides am 2026-12-24 entschieden.

## Ziel

Wer aufpasst, reitet aus jedem Flächenschlag heraus, und jeder Eisenstollen hat Lava. Am Ende sichtbar: Der Boden leuchtet 0,7 Sekunden genau dort auf, wo der Schlag trifft.

## Beteiligte und Zielgruppen

Spieler am PC und Fernseher; 🧑 nimmt das Ausweichen im Spiel ab.

## Anforderungen

- B-1370 › Anforderungen
- B-1380 › Anforderungen
- Beide Regeln gelten nur mit den nativen Regeln (`WorldValues::native_rules`); Vergleichsläufe mit Go bleiben, wie sie sind.

## Nicht-Ziele

Andere Schadenswerte, andere Abstände der Schläge, neue Fähigkeiten, Balancing-Läufe.

## Regeln und Einschränkungen

`testdata/golden/` und `testdata/rust/` bleiben eingefroren. Höchstens drei Blitze je Sekunde. Zwei Spieler gleichzeitig.

- **Bereich:** `data/bosses.json`, `data/enemies.json`, `data/biomes/ironhold.json`, `docs/rules/**`, `rust/crates/k3c-data/**`, `rust/crates/k3c-level/**`, `rust/crates/k3c-sim/**`, `rust/crates/k3c-game/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets. Ein betäubter Gegner holt nicht weiter aus, ein fliehender bricht ab.

## Akzeptanzkriterien

- **AC-01** Zwischen Warnung und Treffer liegt genau die Ausholzeit aus den Daten, für `aoe`, `flameTrail` und `shardThrow` (B-1370/AC-01).
- **AC-02** Wer die Fläche vor dem Ende verlässt, bleibt ohne Treffer (B-1370/AC-02).
- **AC-03** Die Ereignisse nennen Ort und Halbmesser der Schadensfläche (B-1370/AC-03).
- **AC-04** Beobachtung: Ralf kann im Spiel ausweichen und findet die Zeit angemessen (B-1370/AC-04).
- **AC-05** Für 100 Seeds und jede Inselgröße hat der Eisenstollen mindestens einen Lava-Chunk (B-1380/AC-01).
- **AC-06** Eine Welt-Datei mit festem Anteil 0 bleibt ohne Lava (B-1380/AC-02).
- **AC-07** Die gezeichnete Warnfläche deckt sich in Ort und Breite mit der Schadensfläche, für jeden Boss und beide Elite-Gegner.
- **AC-08** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW7.1 | `NW7.1-lava-in-jeder-partie.md` | Umsetzung | autonom | fertig |
| NW7.2 | `NW7.2-ausholen-in-der-simulation.md` | Umsetzung | autonom | fertig |
| NW7.3 | `NW7.3-warnflaeche-im-bild.md` | Umsetzung | autonom | fertig |
| NW7.4 | `NW7.4-review.md` | Review | autonom | in Arbeit |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
