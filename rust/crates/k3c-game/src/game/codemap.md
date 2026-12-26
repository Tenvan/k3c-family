# rust/crates/k3c-game/src/game/

## Responsibility

Die Spielschleife des nativen Spiels (Port von `native/k3c-game/game/`): `Game` ist eine `k3c_platform::App` und verbindet Sim-Sitzung, Eingabe, Menü-Stapel und die Fachmodule (world, props, actors, fx, hud, Audio) zu Takt und Bild. Dazu Start, Abnahme- und Messmodi, Entwickler-Werkzeuge.

## Design

- Kern: `mod.rs` (`Game`, `new`, `frame`), `advance.rs` (ein Takt), `draw.rs` (ein Bild), `play.rs` (Takt ohne offenen Screen), `sim.rs` (Trait `Sim`: die Simulation aus Sicht der Schleife; `local::Session` implementiert ihn). Die Zeitsammlung entfällt: `k3c_platform::Clock` liefert 30 Hz, höchstens 4 Takte je Bild und `alpha`.
- Zusammenbau: `parts.rs` (`Parts::assemble`), `packages.rs` (`packages`, `Libs`: ein Eintrag je Fachmodul), `shared.rs` (`Shared`, `HudOverlay`, `HudVoyage`, `HudEnd`: ein Zustand hinter mehreren `view`-Rollen), `layout.rs` (`cells`, `Cameras::follow`, Split-Screen-Zellen), `blend.rs` (Zwischenbilder, auch für `replay`), `devices.rs` (verbundene Geräte, Neubelegung), `stack.rs` (`Mode`, `Stack`: Menü-Stapel, reine Logik), `keytable.rs`, `isletable.rs` (Zeilen der Seite „Lage der Insel“ aus `hud`).
- Laden und Anzeige, nur gemalte Pakete (`art::Packs`; was eine Ebene braucht, sagt ihr Stand, nicht eine eigene Liste): `levels.rs` (Welt-Skins der Stufen), `loading.rs`/`loadscreen.rs` (Ladebildschirm für ein frisches Spiel und eine neue Insel, bis eine Hälfte etwas zeigen kann; Messungen und Aufnahmen zeigen ihn nie), `loading_beside.rs` (Vorladen und Laden neben dem Spiel: nur die Hälfte des wartenden Spielers bleibt dunkel; meldet eine betretene Ebene, die kaputt ist), `loading_view.rs` (welches gemalte Ladebild gilt, auf dem Ladebildschirm und über der wartenden Hälfte; beim Aufblenden nur, wenn es schon ganz stand), `loading_exits.rs` (für welche Treppe sich das Vorladen lohnt), `loading_riders.rs` (welche Reiter geladen sein müssen: gerittenes Tier je Spieler, vor dem Gatter das neue), `levels_painted.rs` (`Planner`: welche gemalten Stücke zum Paket einer Ebene gehören), `chart.rs` (wann die Bilder der gemalten Seekarte gebraucht werden: Monarch nahe am Schiff oder Fahrt), `voyage.rs` (Schiffsfahrt beim Inselwechsel), `fault.rs` (Fehlerzustand; die ersten zwei Sekunden beendet keine Taste, weil A im Spiel bezahlt; `level_fault`: Meldung zur kaputten Ebene mit ihrem Namen aus den Daten), `notice.rs`, `overlay.rs`, `window.rs`, `workdir.rs` (Arbeitsordner = Paket).
- Startfilm und Kulisse: `film/` (`Film`: eigene Insel im Speicher; `shots.rs` Drehbuch, `set.rs` Aufbau einer Einstellung, `curtain.rs` Balken, Zeile, Titel, `host.rs` Anschluss an die Schleife, `wish.rs` Schalter `--film`). HUD und Chronik hören den leeren Frame, die Zeichner der Welt den des Films (`Parts::scenic`).
- Start: `start.rs` (Vorlauf, Szene ohne Menü), `launch.rs` (`Launch`, `build_game`, `open_session`; `load_painted` prüft zuerst die gemalte Grafik und startet ohne sie nicht; `launch_art_tests.rs` prüft das Laden über alle Welten und Ebenen), `run.rs`, `flags.rs` (Ersatz für Go-`flag`), `scene.rs` (`Args`, `Scene`).
- Abnahme und Messung: `shots*.rs` (Aufnahme-Modus `--shots`; Vorlauf und Takte laden auf der Zeichenfläche der Aufnahme, bevor die Listener hören, darum ist schon das erste Bild vollständig, ohne Vorlauf zeigt es den ersten Takt; `shots_art_tests.rs` prüft es am ganzen Spiel), `script.rs` (feste Eingabe `--input`), `menu.rs`, `measure*.rs` (`--measure`, je Bild, Last-Szene), `stress.rs`/`stressreport.rs` (Stresstest aus dem Testing-Menü), `modes.rs`.
- Entwickler: `devkeys.rs` (F-Tasten), `devshot.rs` (F12: wünscht das fertige Fensterbild über `Canvas::want_shot` und schreibt es im nächsten Bild nach `reports/`; lässt sich die Fläche nicht lesen, steht es im Log), `devvalues.rs`, `devwinhost.rs` (Cheat-Fenster, `Game` als Host der Befehle), `clock.rs`.

## Flow

`run::run` liest Schalter, `launch` öffnet über `local` die Session und baut `Game` samt `Parts`. Je Takt: Eingabe lesen, Geräte beobachten, dann Menü-Stapel oder `play` (Befehle an `Sim`, `Frame` holen, Kameras und Listener fortschreiben, Ladeanzeige und Schiffsfahrt prüfen). Je Bild: Zellen und Kameras, Zwischenbilder, Drawer in Ebenen-Reihenfolge, Overlay und Meldungen.

## Integration

- Abhängigkeiten: `view` (Vertrag, am stärksten), `k3c_platform`, `k3c_sim`, `k3c_data`, `k3c_room`, `k3c_devproto`; crate-intern `art`, `actors`, `audio`, `devtools`, `devwin`, `hud`, `input`, `local`, `menu`, `world`.
- Konsumenten: Einstieg des Programms `k3c-game` (Unterbefehl `play` bzw. ohne Unterbefehl); `replay` nutzt `game::measure`-Bericht.
- `imports_tests.rs` prüft die erlaubten Importe.
- `old_art_tests.rs` prüft, dass die gemalte Welt kein Blatt vermisst, keine Farbform malt und nichts leer lässt (B-1383/AC-02): alle Welten und Ebenen, zwei Spieler, Tag und Nacht; `ALLOWED` nennt Ausnahmen mit Grund. `old_art_late.rs` spielt die letzte Insel bis Sieg und Niederlage sowie Startfilm und Kulisse, `old_art_show.rs` baut das Spiel ohne Bilder zusammen, `old_art_stage.rs` und `old_art_folk.rs` füllen die Stufen. Ohne gemalte Bilder übersprungen, mit `K3C_PAINTED_REQUIRE` (CI) ein Fehler.
