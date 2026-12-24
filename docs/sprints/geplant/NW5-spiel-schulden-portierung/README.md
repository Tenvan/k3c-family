# NW5 · CLI · Spiel-Schulden aus der Portierung: Zwischenbilder, Importregel, Fenster, Maus, Symbol, Geschichte, F12

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1090, B-1091, B-1094, B-1102, B-1115, B-1118, B-1345
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Beim Umzug nach Rust blieben Lücken. Am 2026-12-24 am Code geprüft: Skill-Absturz und Laden je Stufe sind gelöst, das Laden der Welt am Stück endet mit der alten Grafik (B-1383).

## Ziel

Fenster, Bildschirmfoto und Geschichte arbeiten vollständig, die Platzhalter sind weg. Am Ende sichtbar: Fenstermodus wählbar, EXE mit Symbol, F12 speichert das echte Bild.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1090 › Anforderungen
- B-1091 › Anforderungen
- B-1094 › Anforderungen
- B-1102 › Anforderungen
- B-1115 › Anforderungen
- B-1118 › Anforderungen
- B-1345 › Anforderungen

## Nicht-Ziele

Neue Funktionen im Spiel.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/**`, `rust/crates/k3c-platform/**`, `rust/crates/k3c-game/build.rs`, `rust/crates/k3c-game/assets/**`, `rust/Cargo.lock`, `tools/rustpaket/**`
- **Abhängig von:** NW4
- **Braucht 🧑:** Freigabe, Abnahme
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
- **AC-05** EXE mit Symbol und Manifest (B-1118/AC-01, AC-02).
- **AC-06** F12 speichert das Fensterbild (B-1345/AC-01, AC-02).
- **AC-07** 🧑 Ralf nimmt Fenstermodi und Symbol ab (B-1094/AC-03, B-1118/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Zwischenbilder und Importregel (AC-01)
- Fenster-API und Maus (AC-02, AC-04)
- Geschichte aus der Simulation (AC-03)
- Symbol und Manifest (AC-05)
- F12 (AC-06)
- Review (AC-01 bis AC-07)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
