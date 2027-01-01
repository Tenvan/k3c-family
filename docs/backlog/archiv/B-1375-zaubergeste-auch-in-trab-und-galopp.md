# B-1375 · Der König zeigt die Zaubergeste auch in Trab und Galopp

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Wer im Trab oder Galopp zaubert, sieht den Zauber, aber keine Geste des Königs: Das Blatt `figuren/monarch/zauber` gibt es nur im Stand.

## Ziel

Zaubern fühlt sich beim Reiten genauso gut an wie im Stand.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Die Geste liegt als Oberkörper über der laufenden Gangart.

## Nicht-Ziele

Neue Zauber, andere Wirkung.

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look), zwei Spieler gleichzeitig.

- **Bereich:** `rust/crates/k3c-game/src/actors/**`, `tools/paint/assets/figures/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Galopp und Feuerball: Der Arm hebt sich, das Pferd läuft weiter.

## Ausnahme- und Fehlerfälle

Fehlt das Blatt, bleibt es bei der Gangart.

## Akzeptanzkriterien

- **AC-01** Test: In jeder Gangart folgt auf einen Zauber die Geste.
- **AC-02** Ein Film steht mit Code in der Vorschau.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Zaubergeste in jeder Gangart im Spiel. Zauberblätter laden bei Bedarf in 0,14 bis 0,24 s (Release, ohne echte Grafikkarte gemessen), auch während eines Ebenenwechsels; Startfilm und Wiedergabe laden ihre Zauber vorab. Review abgearbeitet. Offen: Abnahme durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: zaubergeste). Befunde daraus werden neue Tickets.
