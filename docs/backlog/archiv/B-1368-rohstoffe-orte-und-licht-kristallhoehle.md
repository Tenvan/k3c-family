# B-1368 · Die Kristallhöhle hat gemalte Rohstoffe, Orte und eigenes Licht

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

Die Kristallhöhle ist im Spiel gemalt begehbar.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Orte `geode`, `grotto`; Adern `ader-kristall`, `-violett` (gedämpft), `-gruen`; Bau des Endbosses in Kristallfassung.
- Licht `fern` mit `pulse`; Figuren dunkel mit eisblauer Lichtkante.
- Eintrag in `data/look.json` zuletzt (eine Zeile).

## Nicht-Ziele

Gegner und Bosse; neue Regeln.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/crystal/**`, `data/painted/crystal.json`
- **Abhängig von:** TI2
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Prismen mit Glut kosten zwei Blätter je Stück und sind am ehesten über dem Budget.

## Ausnahme- und Fehlerfälle

Ein Blatt fehlt: Diese Ebene bleibt Papier.

## Akzeptanzkriterien

- **AC-01** Test: Jede Chunk-Art und Ader der Ebene hat ein Stück.
- **AC-02** Messung: 60 Hz mit zwei Ansichten.
- **AC-03** Beobachtung: Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau.
- **AC-04** Test: Der Puls bleibt unter 3 Hz (Blitzschutz).

## Offene Fragen

keine

## Notizen

–
