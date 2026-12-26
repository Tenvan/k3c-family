# rust/crates/k3c-game/src/props/

## Responsibility

Zeichnet Bauten, Natur und Objekte aus dem Spielzustand : Burg mit Wachstumsreihe, Bauplätze mit Stufe, Schaden und Ruine, Mauern, Baustellen, Preis-Anzeigen und Wartegründe, Bäume, Felsen, Adern, Plantage, Portal, Hafen, Fracht, Truhen, Münzen, Händler, Einsiedler und den Bau des Endbosses: das Gebiet der Ebene (`boss_ground.rs`, Anordnung in `data/painted-scenes/boss-grounds.json`; `Front` zeichnet das Vordere über den Figuren, sofern angemeldet), sonst `plan_lair.rs` (`objekte/bau` und Findlinge). Fackeln zeichnet `world`.

## Design

- Zustand: `listen.rs` (`Infos`, `HubState`, `StageInfo`, `listen`: abgeleiteter Zustand je Update), `simview.rs` (Trait `SimView`: Naht zu Sim-Funktionen), `pending.rs` (`LiveSimView`, `Economy`, `CombatSpot` als Platzhalter), `data.rs` (`Values` aus `data/`: Namen, Kosten).
- Auswahl-Regeln: `buildings.rs` (`Look`, `site_look`, `stage_anim`), `nature.rs`, `sites.rs` (`nearest_tags`, Regale, Texte). Jedes Bild, das sie nennen, muss gemalt sein (`looks_tests.rs`).
- Zeichenliste (rein, getestet): `plan.rs` (`Planner`, `Item`, `Shape`, Trait `Sheets`: Maße und Merkpunkte der gemalten Blätter; `piece` legt ein Bild an und meldet den Tests ein fehlendes Blatt über `art::asked::lack`) mit Teilen `plan_castle`, `plan_sites` (+ `_cargo`, `_gate`, `_marks`), `plan_entities`, `plan_objects`, `plan_combat`, `plan_cost`, `plan_hermit`, `plan_merchant`; `plan_board.rs` (Schilder: Preise, Wartetexte und Namen auf einer Höhe über der Krone, je Bildhälfte nur die des eigenen Königs, nie zwei übereinander; `UNDER_BOARD`: der Lebensbalken der Burg darunter); `rim.rs` (dunkler Saum um Schrift und Münzen der Schilder); `coin_heap.rs` (viele Münzen als Haufen), `late_loot.rs` (Beute eines Zaubers erst beim Einschlag, steht in der Pause); `decor_glow.rs` (Lichter der Kristall-Adern, `Shine`), `veins.rs` (Adern: Licht und Schein über der Kristall-Ader, Zeichen und Laterne der markierten; sie stehen vor den Findlingen), `coin_fountain.rs`.
- Zeichnen: `paint.rs` (`paint`: Zeichenliste auf die Zelle, Goldschrift, Balken in Goldfassung), `painted.rs` (`Works`: Bauten und Dinge mit Fensterlicht nach Tageszeit, Feuer an Merkpunkten, Portalwirbel, bündige Mauer, Laub der Baumschule); Texte über den Bauten stehen in Goldschrift (`art/gilt.rs`), Glut für Fehlendes und Volles, Silber für Gesperrtes; Schaden liegt als gemalter Riss auf der Wand (`wound` in `plan_sites_marks.rs`).

## Flow

`listen` rechnet je Update die `Infos`; je Zelle baut `Planner` die Zeichenliste (liegt auf `Layer::BUILDINGS`), `paint::paint` zeichnet sie. Ohne gemalte Ebene (Vorladen) zeichnet `Props` nichts.

## Integration

- Abhängigkeiten: `k3c_sim` (Zustand, stark), `k3c_data`, `k3c_level`, `k3c_platform`, `view`, `art`, `actors`.
- Konsumenten: `game::packages`/`parts`, `hud` (Preis-Hilfen), `replay::neutral` (`NeutralSimView`).
