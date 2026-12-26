# NW17 · SIM · SIM · Häuser im Hub stehen frei nebeneinander

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** B-1437, B-1447
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 autonom, Claude

## Ausgangslage

Gebaute Häuser im Hub überdecken sich, am deutlichsten Kaserne und Schmiede (B-1437). Das Spreizen aus B-1182 wirkt nur in `load_game`, die vier Welten rechnen mit den rohen Plätzen, und die Breiten stammen aus der alten Papiergrafik.

## Ziel

Jedes Haus im Hub ist ganz zu sehen, in jeder Welt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1437 › Anforderungen

## Nicht-Ziele

Größere Häuser (Entscheidung bei Ralf), neue Bilder, andere Preise.

## Regeln und Einschränkungen

Nur mit `native_rules`; eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `data/{hub,sizes}.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/{world,hub,island}/**`, `rust/crates/k3c-game/src/props/**`, `docs/rules/materialien-gebaeude.md`
- **Abhängig von:** NW5
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1437.

## Ausnahme- und Fehlerfälle

Siehe B-1437.

## Akzeptanzkriterien

- **AC-01** Kein gemaltes Haus überlappt ein anderes, den Turm oder die Mauer der ersten Zone, in allen vier Welten und jeder Tiefe (B-1437/AC-01).
- **AC-02** Alte Spielstände laden, Gebäude behalten Stufe und HP (B-1437/AC-02).
- **AC-03** Eingefrorene Vergleichsdaten bleiben unverändert und grün (B-1437/AC-03).
- **AC-04** 🧑 Ralf erkennt jedes Haus im Hub (B-1437/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW17.1 | `NW17.1-plaetze-nach-gemalter-breite.md` | Umsetzung | autonom | blockiert |
| NW17.2 | `NW17.2-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
