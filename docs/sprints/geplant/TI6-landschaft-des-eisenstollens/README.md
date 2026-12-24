# TI6 · PAP · Landschaft des Eisenstollens

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** PAP
- **Reife:** Entwurf
- **Tickets:** B-1364, B-1365, B-1366
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Der Eisenstollen ist Papierschnitt; die Wege für Daten, Pakete, Orte und Klang stehen (TI1, TI2).

## Ziel

Der Eisenstollen ist gemalt begehbar, mit Glutlicht und sichtbarer Lava. Am Ende sichtbar: Ralf reitet durch die Schmiedestadt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1364, B-1365, B-1366 › Anforderungen.

## Nicht-Ziele

Gegner und Bosse; neue Regeln.

## Regeln und Einschränkungen

Entscheidung 015. `data/look.json` (eine Zeile) zuletzt, nach `git merge origin/main`. Reihenfolge fest: Lava vor dem Eintrag in `data/look.json`.

- **Bereich:** `tools/paint/assets/ironhold/**`, `data/painted/ironhold.json`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** TI2
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Der König reitet aus der Ebene darüber hinein: Das Bild ist sofort gemalt.

## Ausnahme- und Fehlerfälle

Paket fehlt oder kaputt: Papier.

## Akzeptanzkriterien

- **AC-01** Mindestens drei Schichten liegen hinter dem Weg. (B-1364/AC-01)
- **AC-02** Die Landschaft braucht höchstens 80 MiB. (B-1364/AC-02)
- **AC-03** Die Säulen halten den Abstand `clear` zu Bauplätzen, Rohstoffen, Portalen und Ausgängen ein. (B-1364/AC-03)
- **AC-04** Ein Bild je Schicht steht in der Vorschau. (B-1364/AC-04)
- **AC-05** Jede Chunk-Art und Ader der Ebene hat ein Stück. (B-1365/AC-01)
- **AC-06** 60 Hz mit zwei Ansichten. (B-1365/AC-02)
- **AC-07** Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau. (B-1365/AC-03)
- **AC-08** Der gemalte Streifen deckt die Schadenszone auf 0,1 Units genau. (B-1366/AC-01)
- **AC-09** Ohne gemalten Lavastreifen gilt der Eisenstollen nicht als gemalt. (B-1366/AC-02)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Session-Dateien folgen vor dem Aktivieren:

- TI6.1 · PAP · Ferne, Wände, Decke (B-1364; AC-01)
- TI6.2 · PAP · Säulen, Boden, Ufer, Vordergrund (B-1364; AC-02 bis AC-04)
- TI6.3 · PAP · Rohstoffe und Orte (B-1365; AC-05)
- TI6.4 · CLI · Lavastreifen, vor dem Eintrag in `look.json` (B-1366; AC-08, AC-09)
- TI6.5 · CLI · Licht und Abstimmung im Spiel (B-1365; AC-06, AC-07)
- TI6.6 · Review: Daumennägel aller fünf Ebenen (alle)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
