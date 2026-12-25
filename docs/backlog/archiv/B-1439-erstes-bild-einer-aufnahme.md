# B-1439 · Erstes Bild einer Aufnahme ist vollständig

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW14
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Im ersten Bild jeder Aufnahme (`--shots`) fehlen Monarch, Goldzahl und Ebenentitel, der Beutel ist der alte. Der Takt entscheidet, was gezeichnet wird, bevor das Paket der Ebene geladen ist; eine Aufnahme lädt erst beim Zeichnen.

## Ziel

Jedes Bild einer Aufnahme zeigt den Zustand, den ein Spieler sähe.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Vor dem ersten aufgenommenen Bild sind alle Pakete der gezeigten Ebenen geladen.
- Es gilt auch für `--count 1`, zwei Spieler und getrennte Ebenen.

## Nicht-Ziele

Aufnahmen im laufenden Spiel (F12, B-1345).

## Regeln und Einschränkungen

Kein Einfluss auf die Simulation.

- **Bereich:** `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/tests/**`
- **Abhängig von:** B-1427
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

`--tick 60 --count 1` liefert ein Bild mit König, Goldzahl und Titel. Bei `--tick 300` ist der Titel regulär schon vorbei.

## Ausnahme- und Fehlerfälle

Lädt eine Ebene nicht, endet die Aufnahme mit Fehler und ohne Bild.

## Akzeptanzkriterien

- **AC-01** Test: Das erste Bild einer Aufnahme enthält Monarch und Goldzahl, zu einem und zu zwei Spielern.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
