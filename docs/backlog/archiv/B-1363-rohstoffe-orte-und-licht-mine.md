# B-1363 · Die Mine hat gemalte Rohstoffe, Orte und eigenes Licht

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Schichten allein ergeben noch keine begehbare Ebene: Adern, Orte und Licht fehlen.

## Ziel

Die Mine ist im Spiel gemalt begehbar.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Orte `rails` (Gleis mit Loren im Mittelgrund), `shaft` (Schacht mit Förderkorb), `oreVein`; Ader `ader-kupfer` mit Patina.
- Licht `keine` mit Laternen und Kegeln, ferne Laternen als gemalte Glut; höchstens 24 Punktlichter je Zelle.
- Eintrag in `data/look.json` zuletzt (eine Zeile).

## Nicht-Ziele

Gegner und Bosse; neue Regeln.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/mine/**`, `data/painted/mine.json`
- **Abhängig von:** TI2
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Ist das Bild zu dunkel, wird die Umgebung `above` heller, es kommen nicht mehr Lampen dazu.

## Ausnahme- und Fehlerfälle

Ein Blatt fehlt: Diese Ebene bleibt Papier.

## Akzeptanzkriterien

- **AC-01** Test: Jede Chunk-Art und Ader der Ebene hat ein Stück.
- **AC-02** Messung: 60 Hz mit zwei Ansichten.
- **AC-03** Beobachtung: Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau.
- **AC-04** Test: Je Zelle gibt es höchstens 24 Punktlichter.

## Offene Fragen

keine

## Notizen

–
