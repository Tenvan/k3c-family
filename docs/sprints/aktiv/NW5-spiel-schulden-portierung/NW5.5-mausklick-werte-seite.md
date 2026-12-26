# NW5.5 · Mausklick wählt die Stelle auf der Werte-Seite

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PLAT
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.4
- **Tickets:** B-1115
- **Kriterien:** AC-04

## Ziel

Auf der Werte-Seite (F10) wählt ein Linksklick Spieler und Stelle unter dem Zeiger, auch zu zweit.

## Kontext

Stand am Zweig sprint/nw14:
- `rust/crates/k3c-platform/src/input.rs`: `InputState` hat `keys` und `pads`, keine Maus. `end_step` löscht nach jedem Takt die Flanken.
- `k3c-platform/src/backend/mod.rs::window_event` wertet Tasten, Größe und Fokus aus.
- `rust/crates/k3c-game/src/game/devvalues.rs`: `pick_at(cells, Point) -> Option<Pick>` ist fertig und getestet, wird aber nicht aufgerufen. `Game::dev_values` läuft einmal je Takt aus `game/advance.rs::tick`.
- Die Seite liest `frame.dev.pick` in `devtools/values.rs::pick_x`; ohne Wahl gilt der Monarch.

Vorentscheidungen:
- Neues Feld `InputState::mouse: MouseState { at, clicked }` mit `Option<(f32, f32)>` in logischen Koordinaten der Zeichenfläche und den Methoden `move_to`, `leave`, `click`. `click` übernimmt `at`; ohne Zeiger im Fenster passiert nichts. `end_step` löscht nur `clicked`.
- Umrechnung im Backend: `x / Fensterbreite * Frame::width()`, `y / Fensterhöhe * 1080`. `Frame::width` (`batch_wide.rs`) ist je nach Seitenverhältnis nicht 1920. Als reine Funktion `to_logical(px, size, width)` mit Test.
- Ereignisse: `CursorMoved`, `CursorLeft`, `MouseInput` mit linker Taste und `Pressed`.
- `Game::dev_values` wertet `self.raw_input.mouse.clicked` nur aus, wenn `self.dev.debug == DEBUG_VALUES` ist und kein Aufnahme-Modus läuft.
- An dieser Stelle im Takt liegen die Zellen in `self.cells`, nicht in `frame.cells` (`tick` tauscht den Puffer). `pick_at(&self.cells, …)` nutzen.
- Verlässt man die Seite, wird `dev.pick` zurückgesetzt. So gibt es einen Weg zurück zur Anzeige am Monarchen.

Fallstricke:
- Die Bildhälften liegen übereinander, nicht nebeneinander (`game/layout.rs::cell_rect`). Im Ticket heißt es „rechte Bildhälfte“; gemeint ist die Hälfte von Spieler 2, also unten.
- Die Zellen grenzen ohne Lücke aneinander. Einen eigenen Trenner gibt es nicht, die Grenzzeile gehört zur unteren Zelle.
- `InputScript` bleibt ohne Maus, sein Format ändert sich nicht.

## Erlaubte Dateien

- `rust/crates/k3c-platform/**`
- `rust/crates/k3c-game/src/game/devvalues.rs`
- `rust/crates/k3c-game/src/game/devvalues_tests.rs`
- `rust/crates/k3c-game/src/game/advance.rs`
- `rust/crates/k3c-game/src/game/codemap.md`

## Nicht-Ziele

Maus im Menü oder im normalen Spiel, eigener Mauszeiger, F12 (B-1345 in NW14).

## Schritte

1. `MouseState` in `input.rs` anlegen (reicht der Platz unter 400 Zeilen nicht, eigene Datei `mouse.rs`), Tests in `input_tests.rs`: Klick gilt genau einen Takt, ohne Zeiger kein Klick.
2. Umrechnung und Ereignisse im Backend ergänzen, Test für 16:9, 21:9 und 4:3.
3. `Game::dev_values` erweitern, Kopfkommentar „Abweichung von Go“ streichen.
4. Tests in `devvalues_tests.rs` mit zwei Zellen: Klick oben wählt Spieler 1, Klick unten Spieler 2 mit Welt-x; Klick außerhalb ändert nichts; auf anderer Seite und im Aufnahme-Modus ändert ein Klick nichts; Verlassen der Seite hebt die Wahl auf.
5. `task check:diff`, Codemaps nachziehen, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-04: Test: Ein Klick setzt die Auswahl auf Spieler und Welt-x der Zelle unter dem Zeiger, für beide Spieler.
- [ ] AC-04: Test: Außerhalb der Werte-Seite und außerhalb des Fensters ändert ein Klick nichts.
- [ ] `task rust:test -- -p k3c-platform` ist grün, auch der Allokations-Test `tests/alloc.rs`.
- [ ] `task rust:test -- -p k3c-game devvalues` ist grün.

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

- **AC-04 umgesetzt:** Ein Mausklick auf der Werte-Seite (F10) wählt Spieler und Stelle; Verlassen der Seite hebt die Wahl auf.
- **AC-04 geprüft:** `game/devvalues_tests.rs` (beide Spieler, Grenzzeile, außerhalb, Aufnahme) und `k3c-platform/src/mouse_tests.rs` (16:9, 21:9, 4:3); im echten Fenster oben und unten geklickt (als Fenster-Nachricht, nicht von Hand).
- **Im Spiel ansehen (🧑):** F10 zweimal, dann in beide Bildhälften klicken.
