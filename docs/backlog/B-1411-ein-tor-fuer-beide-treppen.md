# B-1411 · Treppe runter und Treppe hoch sind dasselbe Tor

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Die Treppe runter und hoch, die sind unterschiedlich gestaltet. Einmal ist ein Tunnel, der gerade reingeht, und das andere ist eine Treppe. Das sollte man einheitlich machen.“ Zwei Vorschläge standen in der Vorschau (B495, B496), gewählt ist B495.

Ralf am 2026-12-24: Jede Ebene braucht eine eigene Treppengrafik, und das Ziel soll man im Hintergrund nicht sehen. Im Dialog wählte er „Nur Dunkel, B498“.

## Ziel

Man erkennt beide Treppen sofort als dasselbe Bauwerk und sieht, ob es hinab oder hinauf geht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Beide Treppen zeigen dasselbe bemooste Steintor mit Laterne in gleicher Größe.
- Runter: Gewölbe, Handläufe und Fackeln sinken nach hinten ins Dunkle.
- Hoch: Stufen steigen im Tor bis zu einer hellen Öffnung mit Tageslicht.
- Jede Ebene hat ihr eigenes Tor aus ihrem Stein und mit ihrem Schmuck (Efeu, Leuchtpilze, Türstock, Eisenbänder, Kristalle); Form, Größe und Laterne bleiben gleich.
- Hinter dem Tor ist es dunkel, hinab wie hinauf; die Zielebene ist nicht zu sehen.
- Das Spiel nimmt an jeder Treppe das Blatt der Ebene, in der sie steht (`treppe-runter`, `treppe-runter-<ebene>`, `treppe-hoch`, `treppe-hoch-<ebene>`).

## Nicht-Ziele

Eigene Tore je Welt, Änderungen am Bauplatz.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/houses/**`, `rust/crates/k3c-game/src/props/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Vorschau B495: links im Wald die Treppe runter, rechts in der Höhle die Treppe hoch.

## Ausnahme- und Fehlerfälle

Im Bau steht wie bisher das Gerüst. In der Mine führt die Treppe hoch nicht ins Freie, das Licht bleibt trotzdem hell, damit die Richtung lesbar ist.

## Akzeptanzkriterien

- **AC-01** Test: Beide Blätter haben denselben Rahmen und Fußpunkt.
- **AC-02** 🧑 Ralf erkennt im Spiel beide Treppen und ihre Richtung.
- **AC-03** Test: Am Ende der Treppe ist es in jeder Ebene dunkel, hinab wie hinauf.
- **AC-04** Test: Das Spiel fragt je Ebene und Richtung das passende Blatt an.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
