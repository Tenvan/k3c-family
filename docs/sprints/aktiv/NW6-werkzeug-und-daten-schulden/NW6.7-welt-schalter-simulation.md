# NW6.7 · Welt-Dateien tragen ihre Schalter, Simulation und Spiel lesen sie

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW6.2, NW6.6, NW14.9, NW10.7
- **Tickets:** B-1155
- **Kriterien:** AC-03

## Ziel

Fracht, Koop-Truhe, Fest, Einsiedler, Reittier und Wetter einer Welt stehen in ihrer eigenen Datei. Simulation und Spiel lesen nur noch dort.

## Kontext

Hängt an NW10 (data/worlds, k3c-sim) und NW14 (k3c-data, k3c-game). Die Felder worlds der sechs Dateien bleiben in dieser Session stehen, weil Studio und Vorschau sie noch lesen. Session 8 entfernt sie. So baut jeder Commit.

Heutige Zuordnung:
- sengoku: Fracht, Koop-Truhe, Fest lanterns, Einsiedler swordsmith, Reittier sengokuHorse, Wetter taifun.
- nil: Fracht, Koop-Truhe, Fest torches, Einsiedler priestess, Reittier camel, Wetter flut.
- standard und britannien: nichts.
Vor dem Start gegen data/{cargo,coop,festival,hermits,mounts,weather}.json gegenprüfen.

Vorentscheidungen:
- Kopf-Feld in sengoku.json: "features": {"cargo": true, "coop": true, "festival": "lanterns", "hermit": "swordsmith", "mount": "sengokuHorse", "weather": "taifun"}. nil.json entsprechend.
- features wird nicht über extends vererbt, denn heute gilt die Zuordnung nur je Welt-ID.
- k3c-data/src/world.rs: neue Struktur WorldFeatures mit deny_unknown_fields. WorldFile nutzt deny_unknown_fields, darum auch die Liste FIELDS erweitern. Leere Felder nicht schreiben (skip_serializing_if), sonst bricht standard_welt_wie_go in tree_rest_tests.rs.
- k3c-sim/src/island/worlds.rs: WorldDef bekommt features. build_world prüft jeden Wert gegen die Kataloge in data; die Fehlermeldung nennt Welt, Feld und Wert.

Leser zum Umstellen: island/create.rs (world_has_cargo, world_has_coop und die enable_-Aufrufe, etwa Zeilen 188 bis 197), cargo/mod.rs:149, coop/mod.rs:29, festival/mod.rs:68, hermit/mod.rs:83 und 147, mounts/mod.rs:40, weather/mod.rs:60, 70 und 110. Die Insel hält ihre Welt in Island.world.

k3c-game (Stand NW14): game/levels_painted.rs › pieces liest self.data.mounts.worlds, ebenso levels_painted_tests.rs, levels_painted_spare_tests.rs und old_art_show.rs. Planner bekommt eine Tabelle Welt-ID zu Reittier, beim Öffnen aus den Welt-Dateien gelesen.

Fallstrick: Tests legen heute data.<datei>.worlds.insert("test", …) an (testutil.rs der sechs Module, mounts/keep_tests.rs:22, mounts/gate_tests.rs:107, coop/chest_tests.rs:142, hermit/hut_tests.rs:73, island/side_awake_tests.rs:108 und 147). Sie setzen künftig features der Test-Welt.

## Erlaubte Dateien

- `data/worlds/sengoku.json`
- `data/worlds/nil.json`
- `rust/crates/k3c-data/src/world*.rs`
- `rust/crates/k3c-data/src/lib.rs`
- `rust/crates/k3c-sim/src/island/**`
- `rust/crates/k3c-sim/src/{cargo,coop,festival,hermit,mounts,weather}/**`
- `rust/crates/k3c-game/src/game/levels_painted*.rs`
- `rust/crates/k3c-game/src/game/old_art_show.rs`

## Nicht-Ziele

Neue Funktionen für Welten, geänderte Werte, Studio, Vorschau, Entfernen der alten Felder, Aussehen oder Auswahl der Bilder.

## Schritte

1. Test zuerst: Tabelle aller vier Welten mit Fracht, Koop, Fest, Einsiedler, Reittier und Wetter; er läuft gegen den alten Stand grün und bleibt es.
2. WorldFeatures in k3c-data anlegen, Lesen und Fehlerfälle testen (unbekanntes Feld, unbekannter Wert).
3. features in sengoku.json und nil.json eintragen.
4. WorldDef füllen und prüfen, dann die sechs Module und create.rs umstellen, Tests nachziehen.
5. Planner in k3c-game umstellen, geladene Blätter je Welt bleiben gleich.
6. Übergangstest: Die alten Felder worlds und die neuen features sagen für jede Welt dasselbe. Session 8 entfernt ihn.
7. cargo test -p k3c-data -p k3c-sim -p k3c-room und cargo test -p k3c-game levels_painted, Reviewer-Agent (Domäne SIM), dann einmal check:diff.

## Fertig, wenn

- [ ] AC-03: Test: Für jede der vier Welten sind dieselben sechs Funktionen an wie vorher, mit ein und zwei Spielern.
- [ ] AC-03: Test: Ein unbekannter Wert in features wird mit Welt, Feld und Wert abgelehnt.
- [ ] AC-03: rg "\.worlds" findet in k3c-sim und k3c-game keinen Leser der sechs Dateien mehr.
- [ ] AC-03: testdata/golden und testdata/rust sind unverändert und grün.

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

Umgesetzt (autonom, Second Worker, 2026-12-25). `sengoku.json` und `nil.json` nennen Fracht, Koop, Fest, Einsiedler, Reittier und Wetter im Kopf-Feld `features`; Sim und Spiel lesen nur noch dieses Feld. Die alten Listen `worlds` bleiben bis NW6.8.

- AC-03 geprüft: `jede_welt_hat_ihre_funktionen` (alle vier Welten, ein und zwei Spieler) lief vor dem Umbau gegen den alten Stand grün und danach ebenso.
- AC-03 geprüft: `unbekannte_funktion_wird_abgelehnt` – die Meldung nennt Welt-Datei, Feld und Wert; `standard_welt_lehnt_funktionen_ab` hält die alte Regel für `standard`.
- AC-03 geprüft: Leser der sechs alten Listen gibt es in k3c-sim und k3c-game nur noch im Übergangstest `alte_listen_und_features_sind_gleich`.
- AC-03 geprüft: `testdata/` unverändert, Tests von k3c-data, k3c-sim und k3c-room grün, in k3c-game `levels_painted` und `old_art`.

Review (k3c-reviewer): keine schweren Befunde; die fehlende Regel für `standard` ist nachgetragen.

Zu beachten: Bis NW6.8 schreibt `world_set` im Studio Reittier, Einsiedler und Wetter noch in die alten Dateien, das Spiel sieht das nicht. Schon gebaute EXEs kennen `features` nicht und lehnen `sengoku` und `nil` vermutlich ab, bis neu gebaut ist.

Abweichung: `k3c-sim/src/island/switch_testutil.rs` hat jetzt `TestGame` (Daten und Funktionen der Test-Welt).
