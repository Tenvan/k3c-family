# rust/crates/k3c-game/src/view/

## Responsibility

Der eingefrorene Vertrag zwischen Spielzustand und Darstellung (Port von `native/k3c-game/view`): Frame, Zellen und Kameras, Ebenen, Eingabe-Typen, Einstellungen, Rollen-Traits und die Session-Schnittstelle der Menüs. Braucht ein Fachpaket mehr, gibt es ein Ticket statt eines Eingriffs.

## Design

- Zustand: `frame.rs` (`Frame`, `Stage`, `Seat`, `Outcome`, `Event`, `Cue`, `RouteIsland`), `story.rs` (`Campaign`, `EndHolder`), `voyage.rs` (`Voyage`, `VoyageDrawer`), `crown.rs`, `seal.rs` (Siegel je Schwierigkeitsgrad, gemeinsam für Menü und HUD), `weather.rs` (`Sight`, `sight_of`, `veil_of`: Wetterlage für `world` und `fx`).
- Geometrie und Ebenen: `cell.rs` (`Point`, `Rectangle`, `Camera`, `screen_x`, `parallax_x`), `layer.rs` (`Layer`: FAR, MID, NEAR, GROUND, BUILDINGS, ACTORS, RIVER, EFFECTS, HUD, OVERLAY; Drawer), `lead_boss.rs` (welcher Boss oben in der Anzeige steht; wählt je Monarch, also je Bildhälfte: Bosse bis 40 Units an ihm zuerst, dann Endboss der Insel vor Miniboss vor freiwilligem Endboss).
- Eingabe: `input.rs` (`DeviceKind`, `DeviceID`, `Command`, `Action`, `Input`, Traits `Source`, `KeyboardSource`), `keys.rs`, `profile.rs` (Tastatur-Profile, `default_controls`).
- Rollen: `roles.rs` (`CameraRule`, `AssetSource`, `Overlay`, `Finisher`; `AssetSource` meldet Papier und wird nur noch von `still/` gelesen, das Spiel lädt gemalte Pakete aus `art::packs`).
