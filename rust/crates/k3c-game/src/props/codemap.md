# rust/crates/k3c-game/src/props/

## Responsibility

Zeichnet Bauten, Natur und Objekte aus dem Spielzustand (Port von `native/k3c-game/props/`): Burg mit Wachstumsreihe, Bauplätze mit Stufe, Schaden und Ruine, Mauern, Baustellen, Preis-Anzeigen und Wartegründe, Bäume, Felsen, Adern, Plantage, Portal, Hafen, Fracht, Truhen, Münzen, Händler, Einsiedler und den Bau des Endbosses: gemalt das Gebiet der Ebene (`boss_ground.rs`, Anordnung in `data/painted-scenes/boss-grounds.json`; `Front` zeichnet das Vordere über den Figuren, sofern angemeldet), sonst `plan_lair.rs` (`objekte/bau` und Findlinge). Fackeln zeichnet `world`.

## Design

- Zustand: `listen.rs` (`Infos`, `HubState`, `StageInfo`, `listen`: abgeleiteter Zustand je Update), `simview.rs` (Trait `SimView`: Naht zu Sim-Funktionen), `pending.rs` (`LiveSimView`, `Economy`, `CombatSpot` als Platzhalter), `data.rs` (`Values` aus `data/`: Namen, Kosten).
- Auswahl-Regeln: `buildings.rs` (`Look`, `site_look`, `stage_anim`), `nature.rs`, `sites.rs` (`nearest_tags`, Regale, Preis-Tafeln), `assets.rs` (`level_assets`: Papier-Assets je Level).
- Zeichenliste (rein, getestet): `plan.rs` (`Planner`, `Item`, `Shape`, Trait `Sheets`) mit Teilen `plan_castle`, `plan_sites` (+ `_cargo`, `_gate`, `_marks`), `plan_entities`, `plan_objects`, `plan_combat`, `plan_cost`, `plan_hermit`, `plan_merchant`; `plan_board.rs` (Schilder der gemalten Welt: Preise, Wartetexte und Namen auf einer Höhe über der Krone, je Bildhälfte nur die des eigenen Königs, nie zwei übereinander; `UNDER_BOARD`: der Lebensbalken der Burg darunter); `rim.rs` (dunkler Saum um Schrift und Münzen der Schilder); `coin_heap.rs` (viele Münzen als Haufen), `late_loot.rs` (Beute eines Zaubers erst beim Einschlag, steht in der Pause); `decor.rs`/`decor_glow.rs` (Natur-Eigenschaften; gemalte Kristall-Adern bekommen Lichter, `Shine`), `veins.rs` (gemalte Adern: Licht und Schein über der Kristall-Ader, Zeichen und Laterne der markierten; sie stehen vor den Findlingen), `coin_fountain.rs`.
- Zeichnen: `paint.rs` (`Painter` über `k3c_platform`), `painted.rs` (`Works`: gemalte Bauten und Dinge mit Fensterlicht nach Tageszeit, Feuer an Merkpunkten, Portalwirbel, bündige Mauer, Laub der Baumschule); Texte über gemalten Bauten stehen in Goldschrift (`art/gilt.rs`), Glut für Fehlendes und Volles, Silber für Gesperrtes; Schaden liegt als gemalter Riss auf der Wand (`wound` in `plan_sites_marks.rs`).

## Flow

`listen` rechnet je Update die `Infos`; je Zelle baut `Planner` die Zeichenliste (liegt auf `Layer::BUILDINGS`), `Painter::paint` zeichnet sie. Assets des Levels meldet `level_assets` über die `view`-Rolle `AssetSource`.

## Integration

- Abhängigkeiten: `k3c_sim` (Zustand, stark), `k3c_data`, `k3c_level`, `k3c_platform`, `view`, `art`, `actors`.
- Konsumenten: `game::packages`/`parts`, `still::compose` (`build_props`, `props_library`), `hud` (Preis- und Asset-Hilfen), `replay::neutral` (`NeutralSimView`).
