# rust/crates/k3c-game/src/hud/

## Responsibility

HUD je Spielerhälfte (Port von `native/k3c-game/hud/`): Spielerkarte mit Leben und Gold, Uhr, Kampf- und Boss-Anzeige, Vorrat, Radar, Meldungen, Geschichtszeile, Aktions-Hinweise, geführte erste Nacht, Skill-Leiste und Skill-Menü, Seekarte am Hafen und Schiffsfahrt.

## Design

- Zustand: `state.rs`/`state_labels.rs` (`SeatState`, `listen`, `update`: je Frame fortgeschrieben; Labels für Bürger, Händler, Berufe), `banner.rs` (`BannerQueue`, `fall_text` für den Burgfall), `story.rs` (`StoryQueue`), `kampf.rs` (`BossView`; welcher Boss, sagt `view/lead_boss.rs` je Monarch), `radar.rs` (`RadarMarker`: was auf der Ebene liegt), `sitehints.rs` (Horn und Banner: Preis oder fehlender Schritt), `hints.rs` (`HintKind`, `choose_hint`), `data.rs`, `pending.rs` (Platzhalter für spätere Sim-Teile).
- Reine Rechnung (getestet): `layout.rs` (`Rect`, `Align`), `values.rs`/`values_texts.rs` (`Memo`, Zeit-, Händler-, Wellen-Texte), `glyphs.rs`, `keyline.rs`, `fonts.rs`, `icons.rs`, `skilltext.rs`.
- Texte: `texts.rs` mit `texts_de.rs`/`texts_en.rs` (nach Schlüssel sortiert, Binärsuche; `tr`, `Arg`).
- Zeichnen: `paint.rs` (`Painter` über die Plattform-Schicht), `drawcell.rs` (`draw_cell` wählt volles HUD, knappen Modus oder Skill-Seite), `draw.rs` (`LayoutCache`, Messen und Platzieren), `drawglyph.rs`, `drawmenu.rs`, `drawstock.rs`, `drawstory.rs`, `drawworld.rs`, `purse.rs`; Seekarte: `seekarte.rs` (`SeaView::ring`: der Zeiger geht über Ziele, gesperrte Inseln nur zum Ansehen und abgeschlossene), `seekarte_input.rs`, `seekarte_look.rs`, `drawsea*.rs` (Papierschnitt-Diorama); Fahrt: `voyage.rs`, `drawvoyage.rs`. Gemalte Seekarte (B-1382), Rechnen: `seachart_layout.rs` (Plätze, Grenzen, Wege, Fahrt), `seachart_camera.rs` (Kamera je Bildhälfte), `seachart_model.rs`, `seachart_view.rs`, `seachart_berth.rs` (Liegeplatz des Schiffs: der erste freie); Zustand und Hinweis an fehlende Mitspieler: `seachart_state.rs`; Zeichnen: `seachart_draw.rs`, `seachart_back.rs`, `seachart_isles.rs`, `seachart_deco.rs`, `seachart_footer.rs` (Fußzeile mit goldenen Tasten), `seachart_voyage.rs`; Bildpaket `art/chartpack.rs`, geladen nahe am Schiff (`game/chart.rs`).
- Knapper Modus (gemalte Welt, `look.json` › `painted`): `lean.rs` (`Lean` je Spieler: was wann zu sehen ist), `fade.rs` (`Fade`, `Held`, `Line`: Blenden und Zeilen der Reihe nach), `coins.rs` (`Coins`: fliegende Münzen, gezeigte Zahl, Feder des Beutels), `medal.rs` (`Medals`: Abklingzeiten), `tip.rs` (`Tip`: der eine Platz für Taste oder Rat, der alte geht vor dem neuen), `depth.rs` (Name und Zeichen der Ebene beim Betreten, wo Abend und Nacht gemeldet werden, `Eyes`: die drei Augen der Aggression ab 60 %), `leanplace.rs` (Anker, Größen, Plätze über dem König). Zeichnen: `drawlean.rs` (`Pen`, Ablauf, Vorrat), `drawtip.rs` (Hinweiszeile gleich über dem Radar), `drawpurse.rs` (Beutel), `drawsign.rs` (Tag und Ebene, Medaillons, Balken), `draweyes.rs` (Augen oben rechts), `plaque.rs` (goldene Taste), `radar_plan.rs` (`RadarPlan` je Spieler: Plätze der Radar-Zeichen, Vorrang, Scharen, nichts springt), `radar_draw.rs` (Radar unten im Fluss über die ganze Breite; `RADAR_TOP`: darüber beginnen Hinweis, Medaillons und „gesichert“), `leanart.rs` (gemalte Blätter `anzeige/…` aus `tools/paint/assets/hud`), `softpaint.rs` (weiche Kontur, Schatten, Schein). Ohne gemalte Welt, ohne gemalte Blätter oder auf einer Zeichenfläche, die nicht malen kann, gilt das volle HUD aus `draw.rs` mit der schmalen Radar-Leiste aus `drawworld.rs`.
- Skill-Seite der gemalten Welten: `skillpage.rs` (`SkillPage`: Name, Satz mit den Werten aus `data/monarch.json`, Abklingzeit, Reichweite, Taste), `skillplace.rs` (Lage: vier Klassen nebeneinander, der Geldsack unter der letzten; `FULL` und `HALF` für eine und zwei Ansichten), `drawskills.rs` (Verlauf, Klassen, Medaillons im Kranz ihres Zustands), `drawskillpick.rs` (Auswahl, Tastenzeile, Respec). Bedienung und Reihenfolge bleiben in `skillmenu.rs`; ohne die Kränze `anzeige/medaillon` gilt `drawmenu.rs`.
- Pause-Seite „Lage der Insel“: `isle.rs` (`island_rows` samt Welle, Ereignissen, Überfall und Gegnern, `island_marks` für die Karte), Quelle für `menu`, verdrahtet über `game`.
- Rollen: `overlay.rs` implementiert `view::roles::Overlay` (Skill-Menü, Seekarten-Eingabe), `skillmenu.rs` (`MenuState`, `MenuResult`).

## Flow

`listen` schreibt je Frame den `SeatState` fort (liest `view::Frame`, Sim-Welt, Daten); Draw ändert danach nur gemessene Texte und den Layout-Cache. Das Overlay läuft je Takt über `update` und liefert Aktionen an die Sitzung zurück; gezeichnet wird je Zelle auf `Layer::HUD`/`OVERLAY`.

## Integration

- Abhängigkeiten: `view` (Frame, Cell, Layer, Rollen), `k3c_sim`, `k3c_data`, `k3c_level`, `k3c_platform`, `art`, `props` (Preis- und Asset-Hilfen).
- Konsumenten: `game::packages`/`parts`/`shared` (HUD als Drawer, Listener, Overlay, `VoyageDrawer`), `still::compose` (`build_hud`).
