# NW5.2 · Importregel der Fachmodule ohne Ausnahmen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.1
- **Tickets:** B-1091
- **Kriterien:** AC-01

## Ziel

Die Liste `KNOWN` in `rust/crates/k3c-game/src/game/imports_tests.rs` ist gelöscht. Kein Fachmodul greift mehr auf ein anderes zu.

## Kontext

Am Zweig sprint/nw14 stehen noch vier Einträge in `KNOWN` (der fünfte, `k3c_rig`, ist weg):

1. `props/` → `actors`: `props/nature.rs` und `props/plan.rs` holen `actors::catalog::UNIT_PX`, `props/paint.rs` holt `actors::gauge`, `props/plan_board_tests.rs` nutzt `actors::gauge::HIGH` und `actors::towers::wear`.
2. `hud/` → `props`: `hints.rs`, `isle.rs`, `lean.rs`, `mod.rs`, `state.rs`, `values.rs`, `testutil.rs` und die Tests `hints_tests.rs`, `isle_tests.rs`, `values_tests.rs` nutzen `props::simview::SimView` und aus `props::pending` die Typen `LiveSimView`, `Economy`, `HubUpgrade`, `CombatSpot`, `SpotState`.
3. `hud/draw_tests.rs` → `replay`: nur der Test `listen_und_draw_auf_welten_der_aufzeichnung` (`replay::trace::load`).
4. `menu/scenic_tests.rs` → `still`: nur der Test `jede_seite_liegt_ohne_welt_auf_dunklem_grund` (`still::raster::SoftCanvas`).

NW14.6 und NW14.7 löschen Teile von `hud`, `art` und `still`. Zuerst mit `git grep -n "crate::props\|crate::actors\|crate::replay\|crate::still" -- rust/crates/k3c-game/src/hud rust/crates/k3c-game/src/props rust/crates/k3c-game/src/menu` prüfen, was übrig ist. Schon verschwundene Fälle nur aus der Liste nehmen.

Vorentscheidungen:
- Neue Datei `view/simview.rs` mit Trait `SimView`, `LiveSimView` samt `impl` und `sim_spot`, dazu `CombatSpot` und `SpotState` unverändert aus `props/pending.rs`. `props/simview.rs` und `props/pending.rs` entfallen.
- `view` darf nur `k3c_sim` und `k3c_platform` nutzen, `Economy` enthält aber `k3c_data::hub::Stock`. Darum entfallen die Kopien `Economy` und `HubUpgrade`: `SimView::economy_of` liefert `k3c_sim::economy::view::Economy` (gleiche Felder, gleiche Namen; den öffentlichen Pfad in `k3c-sim/src/economy/mod.rs` nachsehen). `k3c-sim` bleibt unverändert. Falls `still/simview.rs` nach NW14 noch lebt, bekommt es ein eigenes kleines Struct zum Lesen, denn der Sim-Typ hat kein `Deserialize`.
- `actors/gauge.rs` zieht nach `art/gauge.rs` (es nutzt schon `art::gilt`), `UNIT_PX` nach `art/mod.rs`. `actors/catalog.rs` behält `pub use crate::art::UNIT_PX`, damit die übrigen Nutzer in `actors` bleiben, wie sie sind.
- Tests, die zwei Module brauchen, wandern dorthin, wo alles erlaubt ist: der Aufzeichnungs-Test nach `replay/hud_tests.rs`, der Menügrund-Test und `bruestung_so_dunkel_wie_der_turm` nach `game/`. Dafür nötige Testhelfer höchstens auf `pub(crate)` unter `#[cfg(test)]` öffnen.

Fallstricke: Reine Verschiebung, kein Bildpunkt ändert sich. `actors/gauge.rs` nur bewegen, Farben und Maße bleiben. Der Test prüft auch Pfade in Kommentaren nicht, aber `crate::{…}`-Gruppen und `super::super`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/view/**`
- `rust/crates/k3c-game/src/art/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/actors/**`
- `rust/crates/k3c-game/src/menu/**`
- `rust/crates/k3c-game/src/replay/**`
- `rust/crates/k3c-game/src/still/**`
- `rust/crates/k3c-game/src/game/**`

## Nicht-Ziele

Neue Regeln für die Fachmodule. Änderungen an Farben, Maßen oder Zeichenfolge. Änderungen an `k3c-sim`. Der Platzhalter `hud/pending.rs` (Session 3).

## Schritte

1. Bestand mit dem `git grep` aus dem Kontext aufnehmen.
2. `view/simview.rs` anlegen, `hud`, `props`, `replay/neutral.rs` und, falls vorhanden, `still/simview.rs` umstellen. `props/simview_tests.rs` nach `view/simview_tests.rs` verschieben; braucht der Test `k3c_data`, stattdessen nach `game/`.
3. `gauge.rs` und `UNIT_PX` nach `art` verschieben, Nutzer in `props` und `actors` umstellen.
4. Die drei modulübergreifenden Tests verschieben.
5. `KNOWN` und die Funktion `known` löschen, Aufrufe in `violations` und den Kopfkommentar anpassen.
6. Codemaps in `view`, `art`, `props`, `hud` und `actors` nachziehen.
7. `task check:diff`, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-01: `task rust:test -- -p k3c-game game::imports` ist grün, `git grep -n KNOWN -- rust/crates/k3c-game/src/game/imports_tests.rs` liefert nichts.
- [ ] AC-01: Der Test `import_rule_catches_cross_import` läuft unverändert weiter.
- [ ] Alle Tests von `k3c-game` sind grün, kein Test ist gestrichen oder neu auf `ignore` gesetzt.
- [ ] `git diff --stat -- testdata rust/crates/k3c-sim` ist leer.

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

2026-12-26

- **AC-01 umgesetzt:** `KNOWN` und `known` sind weg, die Importregel gilt ohne Ausnahme. Neu sind `view/simview.rs` und `art/gauge.rs`; `props/simview.rs` und `props/pending.rs` sind gelöscht, `Economy` und `HubUpgrade` kommen aus `k3c_sim::economy`.
- **AC-01 geprüft:** `import_rule` grün, `import_rule_catches_cross_import` unverändert, 1666 Tests in `k3c-game` und clippy grün. Kein Test gestrichen, `k3c-sim` und `testdata` unverändert.
- **Im Spiel ansehen (🧑):** Lebens- und Baubalken und Preise an Bauplätzen wie vorher.
