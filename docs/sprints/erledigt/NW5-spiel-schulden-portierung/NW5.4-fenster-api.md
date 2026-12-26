# NW5.4 · Fenster, rahmenlos und Vollbild mit Größe und Lage

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PLAT
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.3
- **Tickets:** B-1094
- **Kriterien:** AC-02

## Ziel

Die Optionen schalten zwischen Fenster mit Rahmen, rahmenlosem Fenster in Monitorgröße und Vollbild. Das Fenster kommt mit der Startgröße aus `--size` mittig zurück.

## Kontext

Stand am Zweig sprint/nw14 (NW14.7 ändert im selben Ordner F12 und löscht Spiegel und Fluss):
- `rust/crates/k3c-platform/src/lib.rs`: Trait `App` mit `fullscreen() -> Option<bool>`.
- `k3c-platform/src/backend/mod.rs`: `Config { fullscreen, size, … }`, `WinLoop::create` öffnet mit `LogicalSize`, `sync_fullscreen` schaltet randloses Vollbild.
- `k3c-game/src/game/window.rs`: `window_rect` ist fertig, wird aber nicht angewendet. `apply_window` merkt nur den Modus, `fullscreen_wish` meldet für rahmenlos und Vollbild dasselbe.
- `--size` wirkt schon beim Öffnen (`game/launch.rs::run` setzt `Config::size` aus `args.w`, `args.h`; Vorgabe 1280x720). Es fehlt nur beim Zurückschalten.
- `App::fullscreen` implementieren `game/mod.rs`, `game/launch.rs` (`Launch`) und `k3c-platform/examples/probe/two.rs`.
- Vorlage: `git show go-referenz-final:native/k3c-game/game/window.go` (`applyWindow`).

Vorentscheidungen:
- Neue Datei `k3c-platform/src/window.rs`: `pub enum WindowMode { Fullscreen, Window { x: i32, y: i32, w: u32, h: u32, frame: bool } }`, Maße in logischen Pixeln, Lage relativ zum Monitor.
- `App::fullscreen` wird ersetzt durch `fn window(&self) -> Option<WindowMode>` (Vorgabe `None` = nichts ändern) und `fn monitor(&mut self, w: u32, h: u32)` (Vorgabe leer). `Config::fullscreen` bleibt.
- `WinLoop` meldet die Monitorgröße beim Öffnen und nach `WindowEvent::Moved` und `ScaleFactorChanged`: `current_monitor()`, sonst `primary_monitor()`, umgerechnet mit `scale_factor()`. `Runner` bekommt dafür `app_mut`.
- Neue Datei `backend/window.rs` mit kleinem Trait `Port` (ist Vollbild, Vollbild setzen, wiederherstellen, Rahmen setzen, Größe und Lage setzen), umgesetzt für `winit::window::Window` und im Test für eine Attrappe. Die Funktion `sync(port, want, last)` hält die Reihenfolge von Go ein: Aus dem Vollbild erst nur das Vollbild verlassen und den Wunsch offen lassen, im nächsten Bild minimiert oder maximiert aufheben, dann Rahmen, Größe, Lage.
- Der Start im Fenster löst keinen Wunsch aus (`Game::window` ist leer wie `WINDOW_FRAMED`). So bleiben Messläufe mit `--size 1920x1080` (`tools/measure/measure.ps1`) unbeschnitten.
- `Game::apply_window` rechnet `window_rect` mit Monitor, `args.w`, `args.h` und legt den `WindowMode` in einem Feld ab. Ist der Monitor noch unbekannt, merkt es den Modus nicht und versucht es im nächsten Takt.
- Vollbild bleibt randlos (`Fullscreen::Borderless(None)`), kein exklusiver Modus.

Fallstricke:
- `set_outer_position` erwartet physische Pixel im Koordinatenraum aller Monitore: Position des Monitors addieren und die Lage mit dem Skalierungsfaktor malnehmen.
- `Launch` baut `Game` erst beim ersten Bild. Die vorher gemeldete Monitorgröße dort merken und an `Game` weiterreichen.
- Der Wunsch wird nur bei Änderung gesetzt, sonst springt ein von Hand verschobenes Fenster zurück.
- Die Taste ist F11 (rechter Stick am Pad), nicht F wie im Ticket.

## Erlaubte Dateien

- `rust/crates/k3c-platform/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/tests/**`

## Nicht-Ziele

Mehrere Fenster, Wahl des Monitors, exklusives Vollbild, Änderungen am Menü oder an der Anzeige, Änderungen am Takt. Die Meldung „Spielfenster nach vorn“ des Cheat-Fensters bleibt.

## Schritte

1. `WindowMode` und die beiden Methoden in `App` anlegen, `fullscreen` in allen drei Umsetzungen ersetzen.
2. `backend/window.rs` mit `Port`, `sync` und Tests gegen die Attrappe schreiben: Fenster, rahmenlos, Vollbild, Wechsel vom Vollbild ins Fenster über zwei Bilder, gleicher Wunsch ohne zweiten Aufruf.
3. `WinLoop` umstellen: `sync_fullscreen` entfällt, Monitor melden.
4. `game/window.rs`: `apply_window` wendet `window_rect` an, `fullscreen_wish` wird zu `window_wish`. Log-Zeile „🚦 Anzeige“ um Breite und Höhe ergänzen. Kopfkommentar „Abweichung“ streichen.
5. `game/window_tests.rs` anpassen: `fullscreen_toggles` und `window_rect_cases` bleiben, `fullscreen_wish_follows_settings` prüft jetzt alle drei Modi, dazu Startgröße über 90 Prozent, unbekannter Monitor und Aufnahme-Modus.
6. Kein Durchschalten von Hand: Das Verhalten belegen die Tests mit der Attrappe und `window_tests.rs`. Die drei Modi am Bildschirm prüft Ralf (AC-06); im Ergebnis unter „Für den Hauptrechner“ notieren, worauf er achten soll: Fenster kommt mittig zurück, Titelleiste sichtbar, richtige Größe bei Skalierung über 100 Prozent.
7. Codemaps der Plattform nachziehen, `task check:diff`, Review-Agent (über 150 Zeilen), Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-02: `task rust:test -- -p k3c-platform window` zeigt mit der Attrappe, dass Größe, Lage und Rahmen gesetzt werden.
- [ ] AC-02: `task rust:test -- -p k3c-game window` ist grün, `window_rect_cases` ist unverändert.
- [ ] AC-02: Test: Mit `--size 1600x900` und Monitor 1920x1080 ergibt der Wechsel von Vollbild auf Fenster 1600x900 an 160/90.
- [ ] AC-02: Im Aufnahme-Modus (`--shots`) gibt es keinen Wunsch, belegt durch einen Test.
- [ ] `git grep -n "fn fullscreen" -- rust/crates` liefert nichts mehr.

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

- **AC-02 umgesetzt:** Fenster, rahmenlos und Vollbild wechseln mit Größe und Lage; die Startgröße kommt aus den Einstellungen. Lage und Größe gelten für die Innenfläche, die Titelleiste ragt nie oben hinaus.
- **AC-02 geprüft:** `backend/window_tests.rs` und `game/window_tests.rs`; 1801 Tests in `k3c-game` und `k3c-platform` und clippy grün. Im echten Fenster (ein Monitor, 100 %) alle drei Modi, Start aus gespeichertem Modus und F12 nach dem Wechsel.
- **Dabei behoben:** Vollbild aus dem minimierten Fenster kam ohne Rahmen zurück. Dafür gibt es keinen Test.
- **Ungeprüft:** Skalierung über 100 %, zweiter Monitor, Umschalten über das Optionen-Menü und den rechten Stick.
- **Beobachtung:** Ein Start endete vor der ersten Log-Zeile mit 0xC000013A, drei weitere liefen. Ursache offen.
- **Im Spiel ansehen (🧑):** Optionen › Anzeige alle drei Modi, F11 und rechter Stick, möglichst auch am zweiten Monitor.
