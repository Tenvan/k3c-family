# NW5 · CLI, PLAT, INF · Spiel-Schulden aus der Portierung: Zwischenbilder, Importregel, Fenster, Maus, Symbol, Geschichte, F12

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** CLI, PLAT, INF
- **Reife:** bereit
- **Tickets:** B-1090, B-1091, B-1094, B-1102, B-1115, B-1141
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung; Tickets umverteilt 2026-12-25, Claude

## Ausgangslage

Beim Umzug nach Rust blieben Lücken. Am 2026-12-24 am Code geprüft: Skill-Absturz und Laden je Stufe sind gelöst, das Laden der Welt am Stück endet mit der alten Grafik (B-1383).

## Ziel

Fenster, Geschichte und Paket arbeiten vollständig, die Platzhalter sind weg. Am Ende sichtbar: Fenstermodus wählbar, Start per Doppelklick ohne Konsole.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1090 › Anforderungen
- B-1091 › Anforderungen
- B-1094 › Anforderungen
- B-1102 › Anforderungen
- B-1115 › Anforderungen
- B-1141 › Anforderungen

## Nicht-Ziele

Neue Funktionen im Spiel.

## Regeln und Einschränkungen

Läuft auf dem Second Worker (`Lane: zweit`). Keine Entscheidung zu Grafik oder Klang (`docs/arbeitsweise.md` › Second Worker). `testdata/` bleibt eingefroren, Ausnahmen nennt das Ticket.

- **Bereich:** `rust/crates/k3c-game/**`, `rust/crates/k3c-platform/**`, `rust/crates/k3c-winconsole/**`, `rust/crates/k3c-devwin/tests/**`, `rust/Cargo.toml`, `rust/Cargo.lock`, `rust/Taskfile.yml`, `rust/paket/**`, `tools/rustpaket/**`, `docs/standards/**`
- **Abhängig von:** NW14, NW16
- **Braucht 🧑:** Abnahme, Gerät
- **Sperre:** deps

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Es gibt nur noch einen Weg für Zwischenbilder und keine Ausnahme der Importregel (B-1090/AC-01, B-1091/AC-01).
- **AC-02** Fenster, rahmenlos und Vollbild wechseln, Startgröße einstellbar (B-1094/AC-01, AC-02).
- **AC-03** Die Geschichte kommt aus der Simulation (B-1102/AC-01, AC-02).
- **AC-04** Mausklick wählt in der Werte-Seite (B-1115/AC-01, AC-02).
- **AC-05** Das Paket hat volle Lizenztexte und startet ohne Konsolenfenster (B-1141/AC-01, AC-02).
- **AC-06** 🧑 Ralf nimmt Fenstermodi und Paketstart ab (B-1094/AC-03, B-1141/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW5.1 | `NW5.1-ein-weg-fuer-zwischenbilder.md` | Umsetzung | autonom | fertig |
| NW5.2 | `NW5.2-importregel-ohne-ausnahmen.md` | Umsetzung | autonom | fertig |
| NW5.3 | `NW5.3-geschichte-aus-der-simulation.md` | Umsetzung | autonom | fertig |
| NW5.4 | `NW5.4-fenster-api.md` | Umsetzung | autonom | fertig |
| NW5.5 | `NW5.5-mausklick-werte-seite.md` | Umsetzung | autonom | fertig |
| NW5.6 | `NW5.6-volle-lizenztexte.md` | Umsetzung | autonom | fertig |
| NW5.7 | `NW5.7-start-ohne-konsole.md` | Umsetzung | autonom | in Arbeit |
| NW5.8 | `NW5.8-review.md` | Review | autonom | offen |

Entwurf, Dateien entstehen vor dem Aktivieren:

- Zwischenbilder und Importregel (AC-01)
- Fenster-API und Maus (AC-02, AC-04)
- Geschichte aus der Simulation (AC-03)
- Symbol und Manifest (AC-05)
- Review (AC-01 bis AC-06)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
