# B-1375 · Der König zeigt die Zaubergeste auch in Trab und Galopp

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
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

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
