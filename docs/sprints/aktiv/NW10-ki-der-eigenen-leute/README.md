# NW10 · SIM, CLI · KI der eigenen Leute: Analyse, Vorschläge, Verbesserungen

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM, CLI
- **Reife:** bereit
- **Tickets:** B-1398
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „NW10 auch freigeben“ in der Sitzung

## Ausgangslage

Beim Anspielen am 2026-12-24 fielen Ralf Schwächen im Verhalten der eigenen Leute auf.

## Ziel

Ein besseres Spielerlebnis durch klügere eigene Leute. Am Ende sichtbar: die von Ralf ausgewählten Verbesserungen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1398 › Anforderungen

## Nicht-Ziele

Gegner-KI, Balancing.

## Regeln und Einschränkungen

Auswahl getroffen am 2026-12-24. Neue Werte in `data/` sind vorläufig. Läuft auf dem Second Worker (`Lane: zweit`). Keine Entscheidung zu Grafik oder Klang (`docs/arbeitsweise.md` › Second Worker). `testdata/` bleibt eingefroren, Ausnahmen nennt das Ticket.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/{actors,props,hud,replay}/**`, `rust/crates/k3c-game/tests/runs_ref.rs`, `data/{economy,troops,bosses}.json`, `data/worlds/*.json`, `docs/rules/**`, `docs/protocol.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Ticket.

## Ausnahme- und Fehlerfälle

Siehe Ticket.

## Akzeptanzkriterien

- **AC-01** 🧑 Ralf hat aus den Vorschlägen ausgewählt (B-1398/AC-01, erfüllt 2026-12-24).
- **AC-02** Alle ausgewählten Verbesserungen sind umgesetzt und getestet (B-1398/AC-02, AC-03).
- **AC-03** 🧑 Ralf spielt Bosskampf und Nacht an (B-1398/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW10.1 | `NW10.1-mir-nach-und-rueckzug.md` | Umsetzung | autonom | offen |
| NW10.2 | `NW10.2-gefolge-treppen-und-geleit.md` | Umsetzung | autonom | offen |
| NW10.3 | `NW10.3-zielwahl-und-gegenfeuer.md` | Umsetzung | autonom | offen |
| NW10.4 | `NW10.4-deckung-und-heilplatz.md` | Umsetzung | autonom | offen |
| NW10.5 | `NW10.5-kluge-handwerker-und-tiefenwache.md` | Umsetzung | autonom | offen |
| NW10.6 | `NW10.6-anzeige-banner-und-rueckzug.md` | Umsetzung | autonom | offen |
| NW10.7 | `NW10.7-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
