# B-1353 · Die Anzeige meldet unter Tage Aggression statt Abend und Nacht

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

Der knappe Modus (`rust/crates/k3c-game/src/hud/lean.rs`) meldet auch unter Tage Abend und Nacht und kennt keine Aggression, obwohl sie dort die Wellen auslöst. `biome.ironhold` und `biome.crystal` fehlen in den Texten.

## Ziel

Unter Tage sagt die Anzeige, was dort gefährlich wird, und nennt jede Ebene beim Namen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Meldung bei steigender Aggression; Abend und Nacht nur in Wald und Höhle.
- Namen aller fünf Ebenen in jeder Sprache.
- Bodenstaub der gemalten Effekte unter Tage geprüft.

## Nicht-Ziele

Neue Anzeigeelemente.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/fx/**`
- **Abhängig von:** TI1
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

In der Mine steigt die Aggression: Der knappe Modus meldet es.

## Ausnahme- und Fehlerfälle

Keine Aggression: keine Meldung.

## Akzeptanzkriterien

- **AC-01** Test: Steigende Aggression wird im knappen Modus gemeldet, Abend und Nacht nur in Wald und Höhle.
- **AC-02** Test: Alle fünf Ebenennamen gibt es in jeder Sprache.

## Offene Fragen

keine

## Notizen

–
