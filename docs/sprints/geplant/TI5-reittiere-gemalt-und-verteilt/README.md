# TI5 · CLI · Alle Reittiere gemalt und in den Welten verteilt

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1422, B-1423, B-1433
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)

## Ausgangslage

Definiert sind zwölf Tiere (`data/paper.json › reittiere`). Gemalt sind Pferd, Rappe und Kamel; es fehlen Schimmel, Einhorn, Pegasus, Hirsch, Elefant, Wolf, weißer Wolf, Höllenhund und Albtraum. Im Spiel stehen nur Rappe (Sengoku) und Kamel (Ägypten), je Welt ein Tier an einem Gatter.

## Ziel

Alle zwölf Reittiere sind gemalt und in den Welten zu finden.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1422 › Anforderungen
- B-1423 › Anforderungen
- B-1433 › Anforderungen

## Nicht-Ziele

Fliegen, Reittiere für Truppen.

## Regeln und Einschränkungen

Ralf hat am 2026-12-24 Entwürfe, Verteilung, Fähigkeiten und Preise gewählt. Das Schild am Gatter nutzt die Tafel aus B-1432 (NW3).

- **Bereich:** `tools/paint/assets/mounts-*/**`, `rust/crates/k3c-game/src/{art,actors,hud,props}/**`, `rust/crates/k3c-sim/src/mounts/**`, `data/mounts.json`
- **Abhängig von:** NW8, NW3
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** 🧑 Ralf gefallen die Entwürfe (B-1422/AC-01, erfüllt 2026-12-24).
- **AC-02** Die neun Tiere sind mit allen Bewegungen im Spiel (B-1422/AC-02, AC-03).
- **AC-03** 🧑 Ralf hat die Verteilung gewählt (B-1423/AC-01, erfüllt 2026-12-24).
- **AC-04** Die Tiere sind in den Welten zu finden und zu kaufen (B-1423/AC-02, AC-03, AC-04, AC-06).
- **AC-05** Jedes Tier hat seine eigene Fähigkeit (B-1423/AC-05).
- **AC-06** Vor jedem Gatter steht ein Schild mit Preis und Stärken (B-1433/AC-01, AC-02).
- **AC-07** 🧑 Ralf gefallen die Schilder (B-1433/AC-03).

## Offene Fragen

Welches Tier steht wo, welche Stärke hat es, was kostet es?

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Neun Tiere mit allen Bewegungen malen (AC-01, AC-02)
- Verteilung, Kauf und Fähigkeiten in der Simulation (AC-03, AC-04, AC-05)
- Schilder an den Gattern (AC-06, AC-07)
- Review (AC-01 bis AC-07)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
