# B-1318 · Der Welten-Lader lehnt overrides › welt-events ab, keine Welt kann Überfall, Sandsturm oder Nebel einschalten

- **Domäne:** SRV
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** WN2
- **Projekt:** WZN
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`rust/crates/k3c-data/src/world.rs` `OVERRIDE_FILES` nennt zehn Dateien ohne `welt-events`; die Sim-Liste (`k3c-sim/src/world/values.rs`) kennt sie. Eine Welt mit `overrides › welt-events` lädt nicht („unbekannte Datei“).

## Ziel

Welten können Überfall, Sandsturm und Nebel einschalten.

## Beteiligte und Zielgruppen

Spieler; Weltdesign im Studio.

## Anforderungen

`welt-events` ist eine erlaubte Override-Datei im Lader, in der Sim, im Spiel und im Studio; der Wert wirkt bis in die geladene Insel.

## Nicht-Ziele

Änderung der Basiswerte, Spielstand-Format.

## Regeln und Einschränkungen

`testdata/golden` und `testdata/rust` unverändert.

- **Bereich:** `rust/crates/k3c-data/**`, `rust/crates/k3c-sim/**`, `rust/tools/crates/k3c-studio/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Welt mit `welt-events › events › raid › everyNights: 5` → in Nacht 5 kommt der Überfall.

## Ausnahme- und Fehlerfälle

Unbekannte Datei → wie bisher Meldung mit der Liste.

## Akzeptanzkriterien

- **AC-01** Test: Eine Welt-Datei mit `welt-events`-Override lädt, und die aufgelösten Werte tragen den Überfall mit dem gesetzten Abstand.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
