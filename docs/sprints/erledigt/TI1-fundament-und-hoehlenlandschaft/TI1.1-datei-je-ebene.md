# TI1.1 · Datendatei je Ebene und Lader

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SRV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** ti1/1-datei-je-ebene
- **Abhängig von:** GM4
- **Tickets:** B-1346
- **Kriterien:** AC-01, AC-02

## Ziel

`data/painted.json` ist in eine Datei je Ebene geteilt, der Lader prüft sie streng, der Wald bleibt gleich.

## Kontext

Plan `.work/plan-tiefen.md` Abschnitt 1.2 mit Beispiel der Datei. Lader `rust/crates/k3c-data/src/painted.rs`, eingebettete Liste `rust/crates/k3c-data/src/source.rs` (ab Zeile 29). Die Schalter je Ebene stehen in `data/look.json`.

## Erlaubte Dateien

- `data/painted.json`
- `data/painted/**`
- `rust/crates/k3c-data/src/painted*.rs`
- `rust/crates/k3c-data/src/source*.rs`
- `rust/crates/k3c-data/src/lib.rs`
- `rust/crates/k3c-game/src/world/painted/**`
- `tools/rustpaket/**`
- `tools/sync/**`
- `data/codemap.md`
- `rust/crates/k3c-data/src/codemap.md`

## Nicht-Ziele

Neue Landschaften; Umbau der Zeichenwege (TI1.2).

## Schritte

1. Test schreiben, der die Waldtafeln vor der Teilung festhält.
2. Format `keys`, `tones`, `light`, `far`, `rows`, `ground`, `front`, `lamps`, `shade`, `trees`, `places` im Lader.
3. Wald nach `data/painted/forest.json`, eingebettete Liste und Paketbau anpassen.

## Fertig, wenn

- [x] AC-01 nachgewiesen.
- [x] AC-02 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-01: k3c-data/src/painted_tests.rs: tafeln_des_walds_sind_unveraendert (Prüfsumme über 401 Zeiten); tones, keys, sun, moon in forest.json gleich HEAD:data/painted.json
- AC-02: k3c-data/src/painted_tests.rs: fehler_nennen_datei_und_feld (Reihe far[4].ramp, Lichtart light.kind, leer: far, rows.near, ground)
