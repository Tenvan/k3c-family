# rust/crates/k3c-game/src/menu/

## Responsibility

Die Menü-Bildschirme des nativen Spiels (Port von `native/k3c-game/menu/`): Hauptmenü, Weltauswahl, Lobby für 1 bis 2 Spieler, Spielstände, Optionen mit Steuerung, Lizenzen, Pause, Tastenbelegung, Lage der Insel, Tasten-Test und Testing (Stresstest), über der lebenden gemalten Welt oder, ohne sie, auf dunklem Grund über das ganze Fenster.

## Design

- Jeder Bildschirm ist ein `view::screen::Screen` (`MainScreen`, `WorldPickScreen`, `LobbyScreen`, `SavesScreen`, `OptionsScreen`, `ControlsScreen`, `PauseScreen`, `TableScreen`, `PadTestScreen`, `TestingScreen`). Untermenüs über `StepKind::Push`, zurück über `Pop`; Stapeltiefe höchstens drei, Rückfragen liegen im Bildschirm.
- Gemeinsames: `keys.rs` (`Key`, `Base`, `Note`), `draw.rs` (`Page`, `Row`, `Painter`: Schrift, Rechtecke und `lay`, der Grund unter jeder Seite), `layout.rs` (`Geom`, Farben, `MAX_ROWS`), `table.rs` (Inhalt der Tafeln).
- Zeichnen: `Painter::ground` (`view::screen::Ground`, setzt `game` vor jedem Bild) sagt, ob eine Welt dahinter steht (`World`) oder der dunkle Grund deckt (`Dark`); alles darüber ist derselbe Weg: `scenic.rs` (Zeilen, Zeichen des Spiels, Rückfrage), `scenic_table.rs` (Tafeln, `table_place`), `scenic_map.rs` (Kartenzeile der Insel und Siegel), `scenic_saves.rs` (Reise eines Spielstands; Inhalt aus `saves_preview.rs`), `scenic_cards.rs` (gemalte Karten der Weltauswahl; ohne Bild eine dunkle Karte mit Namen). Goldschrift, Linien und Kronen kommen aus `art/gilt.rs`.
- Texte: `texts.rs` (`TextKey`, `tr`, `tr1`) mit Daten in `texts_data.rs` (Deutsch, Englisch), `testing_text.rs`.
- Daten: `stress_presets.rs` (aus `data/`, `load_stress_presets`), `licenses.rs`, `version.rs`, `padtest_read.rs` (`PadSource`, `InputPads`), `placeholder.rs` (`PlaceholderSession` für Tests und Vorschau).

## Flow

`game::stack` hält den Menü-Stapel und ruft je Takt `update` des obersten `Screen` mit der `view::input::Input`. Der Bildschirm liest und ändert Spielstand, Einstellungen und Welten über `view::session::Session` und gibt einen `Step` (Push, Pop, Spiel starten, Beenden) zurück; gezeichnet wird auf `Layer::OVERLAY`-Ebene der Zelle.

## Integration

- Abhängigkeiten: `view` (Vertrag, dominant), `k3c_platform`, `k3c_data`, `art`, `still` (Bild-Tests).
- Konsumenten: `game` (`menu.rs`, `stack`, `parts`, `stress`) über `view::screen::Menus`/`MenuPages`; die Sitzung kommt aus `local`.
