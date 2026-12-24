# B-1366 · Die gemalte Lava zeigt genau die Schadenszone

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

Lava schadet mit 5 je Sekunde auf 8 Units (`rust/crates/k3c-sim/src/world/lava.rs`), gezeichnet wird sie nur auf dem Papierweg (`rust/crates/k3c-game/src/world/ground.rs`). In einer gemalten Ebene stürbe der König an etwas Unsichtbarem.

## Ziel

Der gemalte Eisenstollen zeigt die Lava genau dort, wo sie schadet.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- `rust/crates/k3c-game/src/world/painted/lava.rs` zeichnet den Streifen.
- Die Lava steht, bevor der Eisenstollen in `data/look.json` gemalt wird.

## Nicht-Ziele

Schaden oder Breite der Lava ändern.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/world/painted/**`, `tools/paint/assets/ironhold/**`
- **Abhängig von:** TI2
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Der König steht am Rand des Streifens: Schaden beginnt dort, wo die Glut beginnt.

## Ausnahme- und Fehlerfälle

Streifen fehlt: Der Eisenstollen bleibt Papier.

## Akzeptanzkriterien

- **AC-01** Test: Der gemalte Streifen deckt die Schadenszone auf 0,1 Units genau.
- **AC-02** Test: Ohne gemalten Lavastreifen gilt der Eisenstollen nicht als gemalt.

## Offene Fragen

keine

## Notizen

–
