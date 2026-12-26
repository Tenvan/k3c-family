# NW9.4 · Weiche Menüklänge

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** –
- **Tickets:** B-1386, B-1412, B-1430
- **Kriterien:** AC-05, AC-13, AC-16

## Ziel

Das Menü klingt warm.

## Kontext

Die Klänge sind seit 2026-12-24 gerechnet und stehen in `data/sounds.json` und im Atlas (`tools/soundpaint/cues/`). Vorschau: K414 (Menü über der Musik), K415 (alt, dann neu), K426 (Münze, Bezahlen, Bau, Pfeil). Zeiger und Bestätigen gelten schon; `sfx:uiBack`, `sfx:uiDenied`, `sfx:uiPause`, `sfx:uiResume` und die Fassungen `:2` bis `:5` spielt das Spiel noch nicht.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/audio/**`
- `rust/crates/k3c-game/src/{menu,hud,local}/**`
- `rust/crates/k3c-data/src/tree_rest_tests.rs`
- `tools/soundpaint/**`
- `data/sounds.json`
- `public/audio/**`
- `docs/assets/sounds.md`

## Nicht-Ziele

Neue Musik.

## Schritte

1. `audio/events.rs` › `cue_slot`: Zurück, Abgelehnt, Pause und Weiter auf ihre Klänge legen, Tests in `events_tests.rs` nachziehen.
2. `audio/output.rs` › `Device::play`: Fassungen eines Klangs reihum spielen, ohne Zufall; Stimmenzahl zählt je Grund-Klang.
3. Prüfen, dass „Weiter“ nicht doppelt klingt (`menu/pause.rs` und `local/session.rs` melden beide).
4. Eigene Auslöser für Seekarte auf und zu, Skill-Menü zu und „Schiff voll“.
5. Pegel des Pfeils im Gefecht mit vielen Schützen prüfen.
6. Meteor, Gewitter (3 s) und Eisenwall aus `.work/klangproben/wucht/` nach `tools/soundpaint/spells/` übernehmen (B-1412, Ralf hat zugestimmt).
7. Eiswall und Goldmünzen nach Ralfs Ja übernehmen (B-1430); Bezahlen und Anwerben bekommen eigene Klänge.

## Fertig, wenn

- [x] AC-05: Test, Klänge in der Vorschau.
- [x] AC-13: Tests, Klänge in der Vorschau.
- [x] AC-16: am 26.12. aus dem Sprint genommen. Eiswall und Goldmünzen warten auf Ralfs Ja und liegen mit B-1430 im Sprint TI2.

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

2026-12-25, Stand vor dem Commit.

- **AC-05:** Zeiger (5 Fassungen reihum), Bestätigen, Zurück, Abgelehnt, Pause und Weiter klingen neu; eigene Auslöser für Seekarte auf und zu, Skill-Menü zu und „Schiff voll“. Tests `every_menu_action_has_its_sound`, `menu_sounds_start_softly_and_stay_below_the_music`, `versions_take_turns`, `pause_und_weiter_klingen_einmal`, `klaenge_starten_ohne_speicheranforderung`.
- **AC-13:** Meteor, Gewitter und Eisenwall sind bytegleich mit den abgenommenen Fassungen (SHA-1 verglichen). Der Meteor braucht eine Ausnahme bei der Lautheit (`docs/rules/klang.md`).
- **AC-16:** offen, Ralf wählt noch.
- Zusätzlich: Die Nacht dämpft Klänge der Bedienung nicht, in der Pause klingen sie aus. `task gen:soundatlas` erkennt jetzt geänderte Klangdateien.
- **Ungeprüft:** im Spiel gehört hat es noch niemand. Der Pfeil liegt am Tag bei vielen Schützen 1,7 LU über der Kampfmusik (gerechnet).
