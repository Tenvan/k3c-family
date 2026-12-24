# NW7.1 · Lava in jeder Partie

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw7
- **Abhängig von:** –
- **Tickets:** B-1380
- **Kriterien:** AC-05, AC-06, AC-08

## Ziel

Jeder Eisenstollen einer echten Partie hat mindestens einen Lava-Chunk.

## Kontext

`generate_with` (`rust/crates/k3c-level/src/level_gen.rs`) würfelt freie Chunks nach `chunkWeights`; auch bei Lava-Anteil 1 kann keiner fallen. Die Goldens rechnen mit `Options::default()` und `native_rules = false`.

## Erlaubte Dateien

- `data/biomes/ironhold.json`
- `rust/crates/k3c-data/src/biome.rs`
- `rust/crates/k3c-level/src/**`
- `rust/crates/k3c-sim/src/world/**`
- `rust/crates/k3c-sim/src/island/**`
- `docs/rules/stufen.md`

## Nicht-Ziele

Mehr Lava, wenn schon welche da ist; anderer Schaden.

## Schritte

1. Datenfeld `minChunks` im Biom, geprüft beim Laden.
2. Schalter in `Options`, den die Welt nur mit `native_rules` setzt.
3. Fehlt Lava nach dem Würfeln, wird ein frei gewürfelter Chunk aus einem eigenen Zufalls-Strom zu Lava.
4. Tests und Regeltext.

## Fertig, wenn

- [x] AC-05 nachgewiesen.
- [x] AC-06 nachgewiesen.
- [x] AC-08 nachgewiesen.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-05 geprüft: `jede_groesse_hat_lava_100_seeds` (k3c-level), dazu `eisenstollen_hat_lava_und_bleibt_beim_laden_gleich` (k3c-sim).
- AC-06 geprüft: `fester_anteil_null_bleibt_ohne_lava` und `anteil_null_aus_der_welt_datei_bleibt_ohne_lava`.
- AC-08 geprüft: `cargo test --workspace` mit 3721 Tests grün, `testdata/` unverändert.
- Neues Ticket: B-1407 (Abgebautes steht nach dem Laden wieder da, außer im Eisenstollen).
