# NW16 · CLI · Hinweise an Horn, Turm, Mauer und Schiff

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1243, B-1251, B-1434
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude (Aufteilung First/Second Worker 🧑 2026-12-25)

## Ausgangslage

Beim Anspielen blieb unklar, warum Horn, Turm und Mauer nicht reagieren. Der Laderaum ist nach dem Endboss nicht mehr zu bezahlen.

## Ziel

Das Spiel erklärt sich an diesen Stellen selbst. Am Ende sichtbar: Der fehlende Schritt steht in der Zeile über dem Fluss.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher; Umsetzung Claude.

## Anforderungen

- B-1243 › Anforderungen
- B-1251 › Anforderungen
- B-1434 › Anforderungen

## Nicht-Ziele

Neue Grafik, andere Preise oder Voraussetzungen.

## Regeln und Einschränkungen

Läuft auf dem Second Worker (`Lane: zweit`). Keine Entscheidung zu Grafik oder Klang (`docs/arbeitsweise.md` › Second Worker). `testdata/` bleibt eingefroren, Ausnahmen nennt das Ticket. Nur Text und Bedienung; Info-Schilder (B-1432) entstehen in NW3.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-sim/src/combat/spots.rs`, `docs/rules/bedienung.md`
- **Abhängig von:** NW14, NW10
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Am Rufhorn steht, was zum Auslösen fehlt (B-1243/AC-01, AC-02).
- **AC-02** Turm und Mauer nennen die nötige Hub-Stufe (B-1251/AC-01, AC-02).
- **AC-03** Am Schiff öffnet ein kurzer Druck die Seekarte, Halten bezahlt den Laderaum (B-1434/AC-01 bis AC-03).
- **AC-04** 🧑 Ralf nimmt Hinweise und Bedienung ab (B-1243/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW16.1 | `NW16.1-horn-hinweis.md` | Umsetzung | autonom | fertig |
| NW16.2 | `NW16.2-ausbau-hinweis.md` | Umsetzung | autonom | fertig |
| NW16.3 | `NW16.3-schiff-tippen-halten.md` | Umsetzung | autonom | fertig |
| NW16.4 | `NW16.4-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-25, Claude (Second Worker): AC-01 bis AC-03 belegt (Ergebnisse NW16.1 bis NW16.4).
Behoben: Das Horn zählte Krieger der anderen Seite mit.
AC-04 offen, Abnahme durch Ralf; Prüfpunkte und Ticket-Text stehen im Ergebnis von NW16.4.
Keine Sim-, Balance- oder Gen-Läufe nötig, die Simulation ist im Verhalten unverändert.
