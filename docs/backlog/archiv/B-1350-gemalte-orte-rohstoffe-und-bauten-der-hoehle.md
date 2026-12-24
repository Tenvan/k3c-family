# B-1350 · Orte, Rohstoffe und Bauteile der Tiefen sind gemalt

- **Domäne:** PAP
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

Nach TI1 steht die Höhle, aber Chunk-Arten, Adern, Büsche, Erzbrocken, Gatter und der Bau des Endbosses sind noch Papier.

## Ziel

Alles, was in der Höhle steht, ist gemalt, und der Weg für Orte gilt für alle Ebenen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- `rust/crates/k3c-game/src/world/painted/places.rs` zeichnet je Chunk-Art ein Stück mit Abstand zu Bauplätzen.
- `ader-stein`, `hoehlenbusch`, `erzbrocken`, `gatter`, `bau`, `felsen-b`, `felsen-c`; `chasm`, `crystals`, `cavern`.
- Abgrund liegt hinter der Gehlinie, der Weg läuft sichtbar durch.

## Nicht-Ziele

Orte und Adern von Mine, Eisenstollen und Kristallhöhle (TI4, TI6, TI8).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/world/painted/**`, `rust/crates/k3c-game/src/props/**`, `tools/paint/assets/{cave,things}/**`, `data/painted/cave.json`
- **Abhängig von:** TI1
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Am `chasm` sieht man den Abgrund mit Dunst hinter dem Weg, nicht darin.

## Ausnahme- und Fehlerfälle

Eine Chunk-Art ohne Stück steht ausdrücklich in der Liste „ohne“.

## Akzeptanzkriterien

- **AC-01** Test: Jede Chunk-Art aus `data/biomes` hat ein Stück oder steht in der Liste „ohne“.
- **AC-02** Test: Orte halten Abstand zu Bauplätzen.
- **AC-03** Test: Jedes im Plan genannte Stück der Höhle ist gemalt.
- **AC-04** Beobachtung: Rohstoffe heben sich in der Vorschau von der Deko ab.

## Offene Fragen

keine

## Notizen

–
