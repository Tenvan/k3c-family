# B-1393 · Jede Landschaft hat mehrere deutlich verschiedene Hintergründe

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI3
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 in der Höhle: „Die ist sehr langläufig und gleich. Wir brauchen viel mehr deutlich unterschiedlichere Hintergrundbilder für alle Landschaften, nicht nur durch kleine Hügel, die anders sind.“ Ausdrücklich nach hinten geschoben.

## Ziel

Wer eine Ebene durchreitet, kommt durch erkennbar verschiedene Gegenden.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede der fünf Ebenen hat mehrere Gegenden mit eigenem Hintergrund, eigener Form und eigener Lichtstimmung.
- Die Gegenden gehen fließend ineinander über und liegen je Welt fest.

## Nicht-Ziele

Neue Spielregeln je Gegend.

## Regeln und Einschränkungen

Entscheidung 015, Speichergrenzen der Pakete je Ebene.

- **Bereich:** `tools/paint/assets/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Höhle: Tropfsteinhalle, unterirdischer See, enger Spalt mit Wurzeln, Pilzwald, eingestürzte Kuppel mit Tageslicht.

## Ausnahme- und Fehlerfälle

Zu zweit in verschiedenen Gegenden: Beide Bildhälften zeigen ihre eigene, der Speicher reicht für beide.

## Akzeptanzkriterien

- **AC-01** Test: Auf jeder Ebene einer Standardinsel kommen mindestens drei verschiedene Gegenden vor.
- **AC-02** Beobachtung: Ralf erkennt die Gegenden auf den ersten Blick auseinander.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
