# B-1581 · Das Licht wandert fließend mit der Tageszeit-Uhr

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-31, Ralf: „Die Übergänge zu den Tageszeiten kann man ein bisschen fließender machen, von der Helligkeit her. Wenn wirklich der Cut ist, dann kommt die Meldung, aber man kann ja trotzdem schon dimmen langsam, so wie es auf der Uhr auch ist.“ Gemessen: Morgens war es nach rund 35 Sekunden fast taghell, bis zum Ende des Tages blieb das Licht gleich.

## Ziel

Die Helligkeit wandert fließend mit der Uhr, die Meldung kommt beim Wechsel der Tageszeit.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Schon am späten Tag wird es langsam dunkler, bis in die ersten Minuten der Nacht.
- Schon vor dem Morgengrauen wird es heller, bis in den frühen Tag.
- Gilt für alle Welten und für Höhlen mit Tageslicht.
- Der Startfilm behält seine Lichtstimmungen.

## Nicht-Ziele

Andere Dauer der Tageszeiten, andere Zeitpunkte für Meldung und Wellen, neue Farben.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/world/painted`, `rust/crates/k3c-game/src/game/film/set.rs`, `docs/rules/bedienung.md`
- **Abhängig von:** B-1576
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Zwei Minuten vor der Dämmerung färbt sich der Himmel gelb, in der Dämmerung rot, die Nacht beginnt violett und wird nach gut einer Minute blau.

## Ausnahme- und Fehlerfälle

Unter Tage ohne Tageslicht ändert sich nichts.

## Akzeptanzkriterien

- **AC-01** Test: Das Licht läuft stetig und nie rückwärts durch den Tag und steht beim Wechsel zur Nacht und zum Morgen dazwischen.
- **AC-02** Test: Zur selben Lichtstunde zeichnet der Wald genau wie vorher.
- **AC-03** 🧑 Ralf erlebt einen Abend und einen Morgen und findet den Übergang fließend.

## Offene Fragen

keine

## Notizen

Gemessene Helligkeit im Wald (0 bis 255): Tag 125, Ende des Tages 101, Mitte der Dämmerung 70, Beginn der Nacht 55, Beginn des Morgengrauens 59, dessen Mitte 104, Ende 123.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: uhr-neu). Befunde daraus werden neue Tickets.
