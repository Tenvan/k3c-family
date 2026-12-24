# B-1091 · Importregel der Fachmodule hat fünf bekannte Ausnahmen

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** RSU
- **Erstellt:** 2026-11-18
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der Test `game/imports_tests.rs` (Port der Importregel, B-792) fand in den bereits portierten Fachmodulen Verstöße, die als Liste `KNOWN` im Test stehen: `props` nutzt `crate::actors` (nature, paint, plan, testutil), `hud` nutzt `crate::props::simview` und `props::pending` (mod, hints, state, values, testutil, values_tests), `hud/draw_tests.rs` nutzt `crate::replay::trace`, `menu/image_tests.rs` nutzt `crate::still`, `actors/draw_tests.rs` nutzt `k3c_rig`. In Go gilt: Fachpakete importieren einander nie; der gemeinsame `SimView` liegt dort nicht in `props`.

## Ziel

Keine Ausnahmen mehr in `KNOWN`: gemeinsame Typen (`SimView`, Economy, Figuren-Maße) wandern nach `view` oder `art`, Tests nutzen `art` statt `k3c_rig`.

## Beteiligte und Zielgruppen

Entwicklung: Ralf und Claude.

## Anforderungen

- `KNOWN` im Test ist leer und wird gelöscht.
- Das Verhalten bleibt gleich.

## Nicht-Ziele

Neue Regeln für die Fachmodule.

## Regeln und Einschränkungen

Klasse A.

- **Bereich:** `rust/crates/k3c-game/src/**`
- **Abhängig von:** B-1090
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein neuer Import quer zwischen zwei Fachmodulen lässt den Test rot werden.

## Ausnahme- und Fehlerfälle

Lässt sich eine Ausnahme nur mit großem Umbau auflösen, bleibt sie mit Grund stehen und steht im Ergebnis.

## Akzeptanzkriterien

- **AC-01** `cargo test -p k3c-game game::imports` grün ohne `KNOWN`.

## Offene Fragen

keine

## Notizen

Entstanden in RU26.2. Zusätzlich lässt der Test `k3c_det` (Mathematik, wie Gos `math`) und für `view` `k3c_platform` (Canvas) zu.

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter: `KNOWN` hat noch fünf Einträge.
