# B-1008 · Die Krone liegt nach dem Laden dort am Boden, wo der Gegner sie trug

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW15
- **Projekt:** NAC
- **Erstellt:** 2026-11-15
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Trägt ein Gegner beim „Spiel verlassen“ eine Krone, hat der Monarch sie nach „Weiter“ zurück: Der Spielstand (`IslandPlayerSave`) kennt keine Krone. Ein Test beschreibt das Sollverhalten und ist stillgelegt (`island/save_crown_tests.rs`).

## Ziel

Ein Kronenraub lässt sich nicht durch Verlassen und Weiter abbrechen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Liegt die Krone am Boden, liegt sie nach dem Laden am selben Ort.
- Trägt ein Gegner sie, liegt sie nach dem Laden dort am Boden, wo er war; der Monarch ist ohne Krone.
- Gilt für jeden der zwei Monarchen, deterministisch.

## Nicht-Ziele

Gegner im Spielstand speichern.

## Regeln und Einschränkungen

Kronenregeln in `docs/rules/kampf.md` § 5 und § 6. Alte Spielstände dürfen brechen. B-1407 ändert denselben Speicher-Code, darum nicht gleichzeitig umsetzen.

- **Bereich:** `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-room/**`
- **Abhängig von:** NW10
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** spielstand

## Beispiele

Gegner trägt die Krone von Spieler 2, Spiel verlassen, Weiter → Krone liegt am Boden, Spieler 2 muss sie aufheben.

## Ausnahme- und Fehlerfälle

Krone schon im Portal (geraubt) → Niederlage steht fest, Laden ändert nichts.

## Akzeptanzkriterien

- **AC-01** Test: Der stillgelegte Test in `island/save_crown_tests.rs` läuft und ist grün.
- **AC-02** Test: Krone beim Gegner speichern und laden ergibt Krone am Boden an seinem Ort, Monarch ohne Krone, mit zwei Spielern.
- **AC-03** `tests/e2e_flow.rs` bleibt grün.

## Offene Fragen

keine

## Notizen

Gemeldet vom Agenten NA1.2; Verhalten nicht von Claude nachgestellt (ungeprüft).

2026-12-24, AB1/BAL11 aufgeräumt: Entschieden durch Ralf (Dialog): Krone liegt nach dem Laden am Boden. Von AB1 nach NW3 verschoben.
