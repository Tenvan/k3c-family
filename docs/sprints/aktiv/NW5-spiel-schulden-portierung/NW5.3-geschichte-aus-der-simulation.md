# NW5.3 · Die Geschichte der Welt erscheint im Spiel

- **Status:** in Arbeit
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.2
- **Tickets:** B-1102
- **Kriterien:** AC-03

## Ziel

Die Zeilen der Geschichte kommen aus `k3c_sim::story` und erscheinen in beiden Bildhälften. `hud/pending.rs` ist gelöscht, die drei ausgesetzten Tests laufen.

## Kontext

Stand am Zweig sprint/nw14, unverändert offen: `rust/crates/k3c-game/src/hud/pending.rs` besteht nur noch aus dem Platzhalter der Geschichte (`WorldDef` mit `story_*`, `campaign_world` liefert `None`, `story_done_lines`). Einziger Nutzer ist `hud/story.rs` (`Hud::story`, `story_points`). Deshalb erscheint die Geschichte heute nie.

Vorhanden:
- `k3c_sim::story` hat freie Funktionen mit der Welt als erstem Argument: `story_start`, `story_arrival`, `story_boss`, `story_defeated`, `story_victory` (`k3c-sim/src/story/points.rs`).
- `k3c_sim::island::WorldDef` trägt `story` (`WorldStory`) und `islands[].story` (`IslandStory`, Felder sind `Option<Vec<String>>`).
- `local/campaign.rs`: `Campaign::def: Option<WorldDef>` und `ok`, gefüllt in `Session::begin_campaign`; `Campaign::frame` baut `view::story::Campaign`, dort fehlt das Feld `world`.
- Zeichnen ist fertig: `hud/drawlean.rs` und `hud/drawstory.rs`. Die Spielschrift `public/schrift/k3c-feder.ttf` hat alle Zeichen der vier Welten, auch die japanischen in `data/worlds/sengoku.json`.

Vorentscheidungen:
- `view::story::Campaign` bekommt `pub world: Option<Rc<k3c_sim::island::WorldDef>>`. `Eq` entfällt dort im `derive`, falls `WorldDef` es nicht hat; `PartialEq` bleibt.
- `local::Campaign::def` wird `Option<Rc<WorldDef>>`, damit kein Takt die Welt kopiert. `frame` gibt sie nur bei `ok` weiter.
- `story_start_len` ist die Länge von `world.story.start`, `story_done_lines` die Länge von `islands[id].story.done`, sonst 0. Beides sind kleine private Funktionen in `hud/story.rs`.
- Die Vorlage der drei Tests ist Go: `git show go-referenz-final:native/k3c-game/hud/story_test.go` (`storyWorld`, `TestGeschichteWendepunkte`, Teil mit `bossSpawned` aus `TestGeschichteAblauf`, Teil `Run` und `Fresh` aus `TestGeschichteNeuesSpielUndBeitritt`). Die Zeilen stehen zum Teil schon als Konstanten in `hud/story_tests.rs`.

Fallstricke:
- `story_points` läuft jeden Takt. Zeilen nur bei `fresh`, bei passenden Ereignissen und beim Wechsel zum Sieg bilden, sonst entstehen Allokationen je Takt.
- `is_island_boss` (freiwilliger Endboss, B-1419) bleibt.
- Am Spielende hält `end_holding` das Hauptmenü jetzt wirklich auf, höchstens `END_HOLD_MAX` (360) Takte. Tests, die nach dem Sieg das Menü erwarten, können dadurch später dort ankommen; dann den Test mit Begründung anpassen, nicht die Konstante.
- Weicht `flow.json` unter `testdata` ab, nicht neu aufnehmen. Ursache suchen, sonst Session blockiert melden.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/view/**`
- `rust/crates/k3c-game/src/local/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/tests/**`

## Nicht-Ziele

Neue oder geänderte Zeilen der Geschichte, andere Zeiten der Einblendung, neues Aussehen der Einblendung. Änderungen an `k3c-sim` und `data/worlds`.

## Schritte

1. Feld `world` in `view/story.rs` ergänzen, Kommentar „Offen (RU10)“ dort und in `local/campaign.rs` entfernen.
2. `local/campaign.rs`: `def` als `Rc`, `frame` gibt `world` weiter. Test in `local/campaign_tests.rs`: neues Spiel und geladenes Spiel tragen die Welt, eine unlesbare Welt ergibt `None` und das Spiel läuft.
3. `hud/story.rs` auf `k3c_sim::story` umstellen, `hud/pending.rs` samt `pub mod pending;` löschen.
4. Die drei Tests mit `#[ignore = "wartet auf RU19"]` nach der Go-Vorlage ausfüllen, dabei beide Spieler prüfen, auch in verschiedenen Stufen. Fall „Welt ohne Geschichte“ aufnehmen.
5. Test mit der echten Welt `data/worlds/sengoku.json` zu zweit: erst die beiden Startzeilen, danach die Ankunft der ersten Insel, in beiden Hälften.
6. `task check:diff`, Codemap von `hud` nachziehen, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-03: `task rust:test -- -p k3c-game story` ist grün, `git grep -n "wartet auf RU19" -- rust/crates/k3c-game` liefert nichts.
- [ ] AC-03: `rust/crates/k3c-game/src/hud/pending.rs` fehlt.
- [ ] AC-03: Der Sengoku-Test zeigt Start- und Ankunftszeile für Spieler 1 und Spieler 2.
- [ ] Die Tests `alloc_je_bild` und `run_smoke` sind grün, `git diff --stat -- testdata` ist leer.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
