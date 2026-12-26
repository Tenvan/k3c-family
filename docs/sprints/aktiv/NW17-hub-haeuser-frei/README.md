# NW17 · SIM · Der Hub wächst mit, Häuser stehen frei

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** B-1437, B-1448, B-1449
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-26 🧑 im Gespräch

## Ausgangslage

Häuser im Hub überdecken sich und werden einzeln an festen Bauplätzen gekauft. Ralf will den Hub wie in Kingdom Two Crowns: Er wächst mit Stufen und Mauern, die Häuser entstehen und wandern von selbst.

## Ziel

Der Hub wächst mit Stufen und Mauern, und jedes Haus ist ganz zu sehen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1437 › Anforderungen
- B-1448 › Anforderungen
- B-1449 › Anforderungen

## Nicht-Ziele

Größere Häuser (Entscheidung bei Ralf), neue Bilder, andere Preise.

## Regeln und Einschränkungen

Nur mit `native_rules`. Von den eingefrorenen Vergleichsdaten ändert sich nur `testdata/rust/e2e/flow.json` (🧑 2026-12-26).

- **Bereich:** `data/{hub,sizes,buildings}.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-room/src/**`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/**`, `docs/rules/**`, `testdata/rust/e2e/flow.json`
- **Abhängig von:** NW5
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1437 und B-1448.

## Ausnahme- und Fehlerfälle

Siehe B-1437 und B-1448.

## Akzeptanzkriterien

- **AC-01** Kein gemaltes Haus überdeckt ein anderes, einen gebauten Turm oder eine gebaute Mauer (B-1437/AC-01).
- **AC-02** Häuser wandern mit Hub- und Mauerausbau, nachts bei fallender Mauer nicht (B-1437/AC-02, B-1437/AC-03).
- **AC-03** Alte Spielstände werden sauber abgelehnt, neue laden gleich wieder (B-1448/AC-03).
- **AC-04** Von den eingefrorenen Vergleichsdaten ändert sich nur `flow.json` (B-1437/AC-04).
- **AC-05** 🧑 Ralf erkennt jedes Haus und erlebt den Ausbau wie in K2C (B-1437/AC-05, B-1448/AC-05).
- **AC-06** Zu dichte Mauern verhindern ein Haus, Cheat und Spielziel kommen damit zurecht (B-1437/AC-06, B-1437/AC-07, B-1448/AC-04).
- **AC-07** Freigeschaltete Häuser mit Platz stehen ohne Kauf da, steigen mit dem Hub und sind unzerstörbar (B-1448/AC-01, B-1448/AC-02, B-1448/AC-06).
- **AC-08** Spielstände tragen Major, Minor und Patch, unladbare ältere verschwinden beim Start (B-1449/AC-01, B-1449/AC-02, B-1449/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW17.1 | `NW17.1-plaetze-nach-gemalter-breite.md` | Umsetzung | autonom | verworfen |
| NW17.2 | `NW17.2-review.md` | Review | autonom | in Arbeit |
| NW17.3 | `NW17.3-haeuser-frei-verteilen.md` | Umsetzung | autonom | fertig |
| NW17.4 | `NW17.4-haeuser-entstehen-von-selbst.md` | Umsetzung | autonom | fertig |
| NW17.5 | `NW17.5-spielstaende-versionieren.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
