# B-1251 · Turm und Mauer nennen die Hub-Stufe für den nächsten Ausbau

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW16
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f15 (Zeitpunkt 1795365218831 ms Unix).

> was im gesamten Spielkonzept jetzt noch fehlt: Mauern und Turmausbau. Das geht ja nur, wenn ich den Hub ausbaue, korrekt? Das müsste man natürlich bei jedem Turm sagen können.

- **Spielkontext:** Insel 1 Stufe 0, Welt standard, Nacht, Tag 1

## Ziel

An jedem Turm und jeder Mauer ist klar, warum es gerade nicht weitergeht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Steht ein Monarch an einem Turm oder einer Mauer, deren nächste Stufe der Hub noch sperrt, nennt die Hinweiszeile die nötige Hub-Stufe.
- Ist die höchste Stufe erreicht, erscheint kein Hinweis.
- Die Bindung selbst bleibt (`k3c-sim/src/hub/level.rs`, `data/buildings.json`).

## Nicht-Ziele

Andere Stufen oder Preise.

## Regeln und Einschränkungen

Nutzt den festen Platz der Hinweiszeile. Texte deutsch und englisch.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** B-1243
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Hub-Stufe 2, Monarch am Turm Stufe 2: „Nächster Ausbau ab Hub-Stufe 3“.

## Ausnahme- und Fehlerfälle

Weicht eine Welt in den Werten ab, gilt ihr Wert.

## Akzeptanzkriterien

- **AC-01** Test: Bei gesperrter Stufe steht die richtige Hub-Stufe im Hinweis, für Turm und Mauer.
- **AC-02** Test: Texte deutsch und englisch passen in die Zeile.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Die Bindung an die Hub-Stufe ist gebaut (alter AC-01), übrig ist der Hinweis; von AB1 nach NW3 verschoben.
