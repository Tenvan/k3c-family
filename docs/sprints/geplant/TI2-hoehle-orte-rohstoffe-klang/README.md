# TI2 · CLI · Höhle: Orte, Rohstoffe und Klang der Tiefen

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1350, B-1351, B-1352, B-1353
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Nach TI1 ist die Höhle begehbar, aber Orte und Rohstoffe sind Papier, unter Tage ist es still und die Anzeige meldet Tageszeiten.

## Ziel

Die Höhle ist bis auf ihre Wesen fertig und klingt; die Wege für Orte, Klang und Anzeige stehen für alle Ebenen. Am Ende sichtbar: Höhle mit Adern und Orten, vier Musikstücke und Teppiche.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1350, B-1351, B-1352, B-1353 › Anforderungen.

## Nicht-Ziele

Wesen (TI3); Landschaften darunter.

## Regeln und Einschränkungen

Entscheidung 015. `data/sounds.json` und der Atlas sind Sammeldateien: Klänge und Musik aller vier Ebenen kommen hier auf einmal.

- **Bereich:** `rust/crates/k3c-game/src/{world,props,audio,hud,fx}/**`, `tools/paint/assets/{cave,things}/**`, `data/painted/cave.json`, `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`
- **Abhängig von:** TI1
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

In der Mine läuft das Minen-Stück über knarrendem Holz.

## Ausnahme- und Fehlerfälle

Klang oder Stück fehlt: Verhalten wie heute.

## Akzeptanzkriterien

- **AC-01** Jede Chunk-Art aus `data/biomes` hat ein Stück oder steht in der Liste „ohne“. (B-1350/AC-01)
- **AC-02** Orte halten Abstand zu Bauplätzen. (B-1350/AC-02)
- **AC-03** Jedes im Plan genannte Stück der Höhle ist gemalt. (B-1350/AC-03)
- **AC-04** Rohstoffe heben sich in der Vorschau von der Deko ab. (B-1350/AC-04)
- **AC-05** Jede Tiefe hat einen Fluss und einen Teppich. (B-1351/AC-01)
- **AC-06** Alle Teppiche stammen aus dem Klangerzeuger. (B-1351/AC-02)
- **AC-07** Die vier Teppiche stehen zum Anhören in der Vorschau. (B-1351/AC-03)
- **AC-08** Jede der vier Tiefen spielt ihr eigenes Stück. (B-1352/AC-01)
- **AC-09** `music:tiefe` steht nicht mehr in `PENDING_MUSIC`. (B-1352/AC-02)
- **AC-10** Die vier Stücke stehen zum Anhören in der Vorschau. (B-1352/AC-03)
- **AC-11** Steigende Aggression wird im knappen Modus gemeldet, Abend und Nacht nur in Wald und Höhle. (B-1353/AC-01)
- **AC-12** Alle fünf Ebenennamen gibt es in jeder Sprache. (B-1353/AC-02)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Session-Dateien folgen vor dem Aktivieren:

- TI2.1 · CLI · Orte je Chunk-Art (B-1350; AC-01, AC-02)
- TI2.2 · PAP · Adern, Büsche, Erzbrocken, Gatter, Bau, Felsen (B-1350; AC-03, AC-04)
- TI2.3 · CLI · Umgebungsklang aller vier Tiefen (B-1351; AC-05 bis AC-07)
- TI2.4 · CLI · Vier Musikstücke (B-1352; AC-08 bis AC-10)
- TI2.5 · CLI · Anzeige unter Tage (B-1353; AC-11, AC-12)
- TI2.6 · Review (alle)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
