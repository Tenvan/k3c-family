# B-1351 · Jede Tiefe hat ihren eigenen Umgebungsklang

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

Unter Tage klingt nur das Feuer (`rust/crates/k3c-game/src/audio/ambient.rs`), sonst ist es still.

## Ziel

Man hört, wo man ist: Tropfen und Wind, Holz und Ketten, Glut und Hämmer, Kristallklang, dazu überall der Fluss.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Ein Klangteppich je Tiefe aus dem Klangerzeuger, für alle vier Ebenen auf einmal.
- Der Fluss klingt in jeder Tiefe.

## Nicht-Ziele

Musik (eigenes Ticket); neue Ereignisklänge.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`
- **Abhängig von:** TI1
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

In der Mine knarrt Holz, im Eisenstollen grollt Glut.

## Ausnahme- und Fehlerfälle

Klang fehlt: Stille wie heute, kein Fehler im Spiel.

## Akzeptanzkriterien

- **AC-01** Test: Jede Tiefe hat einen Fluss und einen Teppich.
- **AC-02** Test: Alle Teppiche stammen aus dem Klangerzeuger.
- **AC-03** Beobachtung: Die vier Teppiche stehen zum Anhören in der Vorschau.

## Offene Fragen

keine

## Notizen

–
