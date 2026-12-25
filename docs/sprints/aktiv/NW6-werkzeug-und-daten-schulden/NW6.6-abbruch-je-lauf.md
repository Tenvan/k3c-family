# NW6.6 · Abbruch nach jedem Lauf und letzter Port-Vermerk im Ton

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW6.2, NW14.9
- **Tickets:** B-1282, B-1409
- **Kriterien:** AC-02, AC-04

## Ziel

Ein abgebrochenes Tuning startet keinen weiteren Lauf. Der letzte leere Ton-Test aus dem Port ist weg.

## Kontext

Hängt an NW14, weil beide Teile in k3c-game liegen und NW14 dort breit umbaut.

Stand: k3c-balance/src/tune.rs › Tuner::eval ruft run_targets(self.seeds) und kennt keinen Abbruch zwischen den Läufen. Der Weg dafür ist schon da:
- summary.rs, Zeilen 74 bis 86: run_targets_progress(n, tick: Option<\Tick>, progress).
- run.rs: Tick(Arc<dyn Fn() + Send + Sync>). Eine Panik im Tick setzt in parallel::run_all_with den Stopp und wird zu Fehler::Abbruch.
- Vorbilder: sensitivity.rs:119 (o.tick.clone()) und k3c-game/src/runs/targets.rs (v.tick(), fail(e, &stop)).

Vorentscheidungen:
- TuneOptions und Tuner bekommen das Feld tick: Option<\Tick>, Standard None. eval ruft run_targets_progress(self.seeds, self.tick.clone(), None).
- k3c-game/src/runs/tune.rs setzt tick: Some(v.tick()) und prüft stop.is_set() vor dem Start: Dann läuft nichts und es entsteht kein Bericht.
- Schon gestartete parallele Läufe dürfen am nächsten Takt enden, ein neuer startet nicht. Der Abbruch über progress mit resume_unwind entfällt, wenn der Tick ihn ersetzt.

Ton: k3c-game/src/audio/atlas_tests.rs:113 load_bank_atlas_clips_match_sprites wartet auf RU17. Die Effekte liegen inzwischen als Einzeldateien vor, der Test hat kein Ziel mehr. Entfernen samt Kopf-Kommentar (Zeilen 3 und 4) und Verweis bei load_bank_decodes_atlas_and_singles.

Fallstrick: tune.rs hat rund 400 Zeilen, die Grenze ist 400. Bei Bedarf die Hilfen score, scale und grid in eine eigene Datei ziehen.

## Erlaubte Dateien

- `rust/crates/k3c-balance/src/tune*.rs`
- `rust/crates/k3c-balance/src/lib.rs`
- `rust/crates/k3c-balance/src/codemap.md`
- `rust/crates/k3c-game/src/runs/tune.rs`
- `rust/crates/k3c-game/src/runs/balance_targets_tests.rs`
- `rust/crates/k3c-game/src/audio/atlas_tests.rs`

## Nicht-Ziele

Balancing-Läufe, Werte, Klänge und Klangcode, hud/story_tests.rs (B-1102 in NW5).

## Schritte

1. Test zuerst in tune_tests.rs: kleine Ziele (gold_targets, ein Tag, passiv), ein Arbeiter; der Tick zählt und löst beim n-ten Aufruf die Panik aus. Erwartet: Fehler::Abbruch, und nach dem Abbruch beginnt kein weiterer Lauf.
2. Feld tick einbauen und durchreichen, Kopf-Kommentar anpassen.
3. runs/tune.rs umstellen. Test in runs/balance_targets_tests.rs neben tune_schreibt_ergebnis: vorab gesetzter Stopp ergibt RunError::Aborted und keinen Bericht.
4. Ton-Atlas-Test und seine Verweise entfernen.
5. rg "wartet auf RU|Port offen" rust/crates ausführen; übrig bleiben dürfen nur die drei Tests in hud/story_tests.rs, falls NW5 noch offen ist.
6. cargo test -p k3c-balance und cargo test -p k3c-game runs:: und audio::, dann einmal check:diff.

## Fertig, wenn

- [ ] AC-02: Test mit Attrappe: Nach dem Abbruch startet kein weiterer Lauf.
- [ ] AC-02: Test: Bei vorab gesetztem Stopp läuft nichts und es entsteht kein Bericht.
- [ ] AC-04: load_bank_atlas_clips_match_sprites ist weg, die Suche nach „wartet auf RU“ und „Port offen“ findet höchstens die drei Tests von B-1102.
- [ ] AC-04: cargo test --workspace in rust ist grün.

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

Umgesetzt (autonom, Second Worker, 2026-12-25).

- AC-02 geprüft: `tune_abbruch_nach_jedem_lauf` – nach dem Abbruch beim ersten bzw. zweiten Lauf startet kein weiterer, der abgebrochene Punkt zählt nicht.
- AC-02 geprüft: `tune_mit_gesetztem_stopp_laeuft_nicht` – kein Lauf, kein Bericht, Exit „abgebrochen“.
- AC-04 geprüft: `load_bank_atlas_clips_match_sprites` ist samt Verweisen weg.
- AC-04 teilweise: Die Suche nach „wartet auf RU“ findet neben den drei Tests aus B-1102 noch sieben stillgelegte in `k3c-game/src/props/`. Sie sind auf `sprint/nw14` schon weg; diese Session durfte die Dateien nicht ändern.

Abweichung: NW14 liegt noch nicht auf `main`; auf Ralfs Wunsch nach autonomer Abarbeitung trotzdem umgesetzt. NW14 ändert die hier berührten Dateien nicht.
