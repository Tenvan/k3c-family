# B-1380 · Im Eisenstollen fließt in jeder Partie Lava

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW3
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der Lava-Anteil des Eisenstollens (`data/biomes/ironhold.json`, `lavaShare`, 0 bis 3) wird je Seed gewürfelt. Fällt eine 0, gibt es in der Partie keine Lava.

## Ziel

Der Eisenstollen zeigt in jeder Partie sein stärkstes Bild.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Der kleinste gewürfelte Lava-Anteil ist 1, jede Insel mit Eisenstollen hat mindestens einen Lava-Chunk.

## Nicht-Ziele

Anderer Schaden der Lava, mehr Lava als heute im höchsten Fall.

## Regeln und Einschränkungen

Level-Generierung bleibt deterministisch. Eingefrorene Goldens können sich ändern; dieses Ticket ist dafür der Anlass.

- **Bereich:** `data/biomes/ironhold.json`, `rust/crates/k3c-level/**`, `testdata/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** golden

## Beispiele

Zehn neue Partien: In jedem Eisenstollen fließt Lava.

## Ausnahme- und Fehlerfälle

Setzt eine Welt-Datei den Anteil fest auf 0, gilt die Welt-Datei.

## Akzeptanzkriterien

- **AC-01** Test: Für 100 Seeds und jede Inselgröße hat der Eisenstollen mindestens einen Lava-Chunk.
- **AC-02** Test: Eine Welt-Datei mit festem Anteil 0 bleibt ohne Lava.

## Offene Fragen

keine

## Notizen

Entscheidung 🧑 2026-12-24: Lava in jeder Partie.
