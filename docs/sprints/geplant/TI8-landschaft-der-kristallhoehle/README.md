# TI8 · PAP · Landschaft der Kristallhöhle

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** PAP
- **Reife:** Entwurf
- **Tickets:** B-1367, B-1368
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Die Kristallhöhle ist Papierschnitt; die Wege für Daten, Pakete, Orte und Klang stehen (TI1, TI2).

## Ziel

Die Kristallhöhle ist gemalt begehbar, mit pulsierendem Kristallherz. Am Ende sichtbar: Ralf reitet durch die Kristallkathedrale.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1367, B-1368 › Anforderungen.

## Nicht-Ziele

Gegner und Bosse; neue Regeln.

## Regeln und Einschränkungen

Entscheidung 015. `data/look.json` (eine Zeile) zuletzt, nach `git merge origin/main`.

- **Bereich:** `tools/paint/assets/crystal/**`, `data/painted/crystal.json`
- **Abhängig von:** TI2
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Der König reitet aus der Ebene darüber hinein: Das Bild ist sofort gemalt.

## Ausnahme- und Fehlerfälle

Paket fehlt oder kaputt: Papier.

## Akzeptanzkriterien

- **AC-01** Mindestens drei Schichten liegen hinter dem Weg. (B-1367/AC-01)
- **AC-02** Die Landschaft braucht höchstens 80 MiB. (B-1367/AC-02)
- **AC-03** Die Säulen halten den Abstand `clear` zu Bauplätzen, Rohstoffen, Portalen und Ausgängen ein. (B-1367/AC-03)
- **AC-04** Ein Bild je Schicht steht in der Vorschau. (B-1367/AC-04)
- **AC-05** Jede Chunk-Art und Ader der Ebene hat ein Stück. (B-1368/AC-01)
- **AC-06** 60 Hz mit zwei Ansichten. (B-1368/AC-02)
- **AC-07** Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau. (B-1368/AC-03)
- **AC-08** Der Puls bleibt unter 3 Hz (Blitzschutz). (B-1368/AC-04)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Session-Dateien folgen vor dem Aktivieren:

- TI8.1 · PAP · Ferne, Wände, Decke (B-1367; AC-01)
- TI8.2 · PAP · Säulen, Boden, Ufer, Vordergrund (B-1367; AC-02 bis AC-04)
- TI8.3 · PAP · Rohstoffe und Orte (B-1368; AC-05)
- TI8.4 · CLI · Licht und Abstimmung im Spiel (B-1368; AC-06 bis AC-08)
- TI8.5 · Review: Daumennägel aller fünf Ebenen (alle)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
