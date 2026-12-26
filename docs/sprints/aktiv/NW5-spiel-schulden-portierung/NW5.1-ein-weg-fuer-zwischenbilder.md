# NW5.1 · Wiedergabe nutzt die Zwischenbilder des Spiels

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW14.9
- **Tickets:** B-1090
- **Kriterien:** AC-01

## Ziel

Es gibt nur noch einen `Blend`: Die Wiedergabe ruft `game::blend::Blend` auf, `rust/crates/k3c-game/src/replay/blend.rs` ist gelöscht.

## Kontext

Stand am Zweig sprint/nw14 (nach NW14.5), NW14.6 bis NW14.8 ändern hier nichts Wesentliches.

- `rust/crates/k3c-game/src/replay/blend.rs`: eigener `Blend` auf einer `World` und einer Kamera-Liste, dazu `glide`, `JUMP_UNITS` (6.0) und `MAX_CAMS` (4).
- `rust/crates/k3c-game/src/game/blend.rs`: `Blend::new(on)`, `capture(&Frame, &[Cell])`, `apply(&mut Frame, &mut [Cell], a)`, `restore(&mut Frame, &mut [Cell])`. Es holt `glide` und `JUMP_UNITS` per `pub use crate::replay::blend::…`.
- Einziger Nutzer des alten Typs ist `replay/app.rs` (`ReplayApp::step`, `draw`, `cam_xs`, `set_cam_xs`). `replay/mod.rs` hat `pub mod blend;` und `pub use blend::Blend;`.

Vorentscheidungen:
- `glide` und `JUMP_UNITS` ziehen nach `game/blend.rs`. `replay` darf `game` nutzen (`NOT_FACH` in `game/imports_tests.rs`), `replay/layout.rs` tut es schon.
- Einziger Unterschied im Verhalten: Der alte `Blend` schob auch `World::time`, der des Spiels schiebt nur `Frame::clock`. Es gilt das Spiel (Beispiel im Ticket). Münzen (`props/coin_heap.rs`, `coin_pose(c, w.time)`) laufen in der Wiedergabe danach wie im Spiel.

Fallstricke:
- `frame.cells` ist eine Kopie von `self.cells`. Nach `apply` und nach `restore` jeweils `self.frame.cells.clone_from(&self.cells)` aufrufen, sonst zeichnen Teile mit alter Kamera.
- `game::Blend` nutzt `Rc::make_mut`. Hielte ein Modul eine zweite `Rc`, klonte es still die Welt. Darum bleibt vor `apply` die Prüfung `Rc::strong_count(..) == 1` als `debug_assert!`.
- `game::Blend` ordnet Kameras nach `Cell::index`; `replay/layout.rs::cells` setzt ihn bereits.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/replay/**`
- `rust/crates/k3c-game/src/game/blend.rs`
- `rust/crates/k3c-game/src/game/blend_tests.rs`
- `rust/crates/k3c-game/src/game/codemap.md`

## Nicht-Ziele

Verhalten der Zwischenbilder im Spiel ändern. `KNOWN` in `game/imports_tests.rs` (Session 2). Aufzeichnungen unter `testdata/`.

## Schritte

1. `task rust:test -- -p k3c-game replay` laufen lassen und den Prüfwert der Tests als Vergleich merken.
2. `glide` und `JUMP_UNITS` samt Kommentaren nach `game/blend.rs` holen, das `pub use` und den Kopfkommentar zur Kopie entfernen.
3. `ReplayApp` umstellen: `blend: Blend::new(true)`, in `step` `capture(&self.frame, &self.cells)`, in `draw` `apply` und `restore` auf `self.frame` und `self.cells`, danach je `frame.cells` nachziehen. `cam_xs`, `set_cam_xs` und die Zuweisungen `self.frame.clock = w.time` in `draw` entfernen.
4. `replay/blend_tests.rs` durchgehen: Fälle, die `game/blend_tests.rs` noch nicht hat (Alpha 0, 0,5 und 1, Sprung über `JUMP_UNITS`, unbekannte Einheit, Puffer bleiben stehen), dorthin übertragen, dann die Datei löschen.
5. Neuer Test in `replay`: Eine Aufzeichnung (`testdata/rust/trace/nacht-300.jsonl.gz`, Leser `replay::trace::load`) ergibt nach `draw` mit Alpha 0,5 wieder denselben Zustand und dieselben Kameras wie davor.
6. `replay/blend.rs` löschen, `replay/mod.rs` und `replay/codemap.md` anpassen.
7. `task check:diff`, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-01: `rust/crates/k3c-game/src/replay/blend.rs` fehlt, und `git grep -n "struct Blend" -- rust/crates/k3c-game` liefert genau eine Zeile in `game/blend.rs`.
- [ ] AC-01: `task rust:test -- -p k3c-game` ist grün, darunter `replay_headless` und `replay_trace` mit unveränderten Prüfwerten.
- [ ] AC-01: Der neue Test zeigt, dass `restore` Welt, Uhr und Kameras der Wiedergabe zurücksetzt.
- [ ] `git diff --stat -- testdata` ist leer.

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

- **AC-01 umgesetzt:** `replay/blend.rs` ist gelöscht, `struct Blend` gibt es nur in `game/blend.rs`; `glide` und `JUMP_UNITS` liegen dort.
- **AC-01 geprüft:** Der Prüfwert der Aufzeichnung `nacht-300` ist unverändert. `replay/app_tests.rs` zeigt über 60 Takte, dass `draw` Welt, Uhr und Kameras zurücksetzt. 1666 Tests in `k3c-game` grün, `testdata` unverändert.
- **Gewollter Unterschied:** `World::time` gleitet in der Wiedergabe nicht mehr mit, Münzen drehen wie im Spiel.
- **Im Spiel ansehen (🧑):** Eine Aufzeichnung gleitet ruhig.
