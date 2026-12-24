# TI1.3 · Ebenen-Pakete: Vorladen, Freigeben, Hochladen nach Bytes

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/3-pakete-und-vorladen
- **Abhängig von:** TI1.2
- **Tickets:** B-1347
- **Kriterien:** AC-07, AC-08, AC-09, AC-10, AC-11

## Ziel

Höchstens zwei Ebenenpakete liegen geladen, der Wechsel bleibt ruckelfrei.

## Kontext

Plan Abschnitt 2 (Messung, Aufbau, Obergrenzen). Neu `rust/crates/k3c-game/src/art/packs.rs`; Vorbild `art/library.rs` (ab Zeile 116) und `game/loading.rs`. Blätter je Ebene `actors/levels.rs` (`level_sheets`), Vorlauf über `travel_points`. `painted_for` liefert „Paket bereit“; Aufrufer: `actors/{figures,painted,jobmarks,towers}.rs`, `fx/{painted,mod}.rs`, `hud/{lean,mod,drawlean,drawskills,leanart}.rs`, `props/mod.rs`, `game/film/host.rs`, `world/water_weather.rs`, `menu/scenic_map.rs`. Speicherformel: Pixel × 4 × Blätter × 21/16.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/art/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/src/actors/**`
- `rust/crates/k3c-game/src/fx/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-game/src/menu/**`
- `rust/crates/k3c-platform/src/frame_canvas.rs`
- `rust/crates/k3c-platform/src/backend/gpu_upload.rs`
- `rust/crates/k3c-platform/src/backend/mips.rs`

## Nicht-Ziele

Monarch-Blätter für Spieler 2 zusammenlegen.

## Schritte

1. Tests für Grenzen, Freigabe und Bytes je Bild.
2. Pakete, Vorladen in höchstens drei Fäden, Streifen für große Blätter.
3. Blende je Hälfte hält bis „bereit“.
4. Wechsel mit zwei Ansichten messen und Ergebnis nennen.

## Fertig, wenn

- [ ] AC-07 bis AC-09, AC-11: Tests in `k3c-game` und `k3c-platform` grün.
- [ ] AC-10: Messwerte im Ergebnis; verfehlt heißt nachbessern, keine zweite Ebene.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
