# NW6.2 · Stillgelegte Tests in Simulation und Balance lösen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** –
- **Tickets:** B-1409
- **Kriterien:** AC-04

## Ziel

In k3c-sim und k3c-balance wartet kein Test mehr auf einen erledigten Port-Sprint.

## Kontext

Die fünf props-Tests aus dem Ticket hat NW14.4 auf sprint/nw14 schon gelöst. Der Ton-Atlas-Test in k3c-game kommt in Session 6. Drei Tests in k3c-game/src/hud/story_tests.rs gehören zu B-1102 (NW5).

Offen in dieser Session:
- k3c-balance/src/balance_tests.rs:219 fester_lauf_wie_go: leerer Rumpf, Go gibt es nicht mehr. Entfernen.
- k3c-balance/src/profiles_tests.rs:118 mauern_zuerst_baut_mauer_aus: voller Rumpf, war schon in Go rot.
- k3c-sim/src/building/ruin_tests.rs:204 ruine_wiederaufbau_behaelt_kennung und :291 linien_platz_vor_ruine_beim_bezahlen.
- k3c-sim/src/building/upgrades_tests.rs:104 upgrade_elite_krieger.
- k3c-sim/src/combat/review_tests.rs:70 banner_bleibt_beim_stufenwechsel_am_tor und :76 gruppenfuehrer_und_schild_im_spielstand.

Vorlagen (nur lesen) mit git show go-referenz-final:<pfad>: engine/sim/building_ruin_test.go (Zeile 233), engine/sim/building_upgrades_test.go (Zeile 72), engine/sim/unit_warrior_test.go (warriorPostOf, firstHit), engine/sim/combat_review_test.go (Zeilen 49 und 68).

Sichtbare Funktionen: find_pay_target (economy/mod.rs:76), pay_one_coin und pay_site (economy/pay.rs:89 und 126). Helfer der Ruinen stehen in building/testutil.rs.

Fallstricke: unit::build (unit/mod.rs:227) und move_to_stage (island/travel.rs:109) sind privat und bleiben es. Den Bau und den Stufenwechsel über den normalen Takt auslösen. Vorbild für den Spielstand-Rundlauf ist cargo/save_tests.rs › reload.

## Erlaubte Dateien

- `rust/crates/k3c-balance/src/balance_tests.rs`
- `rust/crates/k3c-balance/src/profiles_tests.rs`
- `rust/crates/k3c-sim/src/**/*_tests.rs`
- `rust/crates/k3c-sim/src/**/*testutil.rs`
- `rust/crates/k3c-sim/tests/kein_platzhalter.rs`

## Nicht-Ziele

Spielcode und Werte ändern; andere ausgeschaltete Tests (Vermerk „lang“, Messungen, B-1407, B-1388, B-1008, Schreibwege); k3c-game.

## Schritte

1. Mit rg "wartet auf RU|Port offen" rust/crates die heutige Liste holen und mit dem Kontext abgleichen.
2. fester_lauf_wie_go samt verwaisten Hilfen entfernen.
3. mauern_zuerst_baut_mauer_aus einmal mit --ignored laufen lassen. Grün: Vermerk entfernen. Rot: Test entfernen, Grund in den Commit und Befund unter „Für den Hauptrechner“.
4. Ruinen: bis zum vollen Preis mit pay_site zahlen, dann über step_island mit einem Bauer mit Werkzeug bauen lassen; geprüft werden Zustand gebaut, Kennung Ruine und volle HP. Vorrang am Zahlziel mit find_pay_target prüfen.
5. Elite-Krieger wie upgrade_elite_bogenschuetze daneben schreiben: Posten hinter der Mauer, erster Treffer entspricht dem Schaden aus den Daten.
6. Banner und Gruppenführer nach den Go-Vorlagen schreiben, beide mit zwei Spielern. Den Banner-Test mit `native_rules = false` schreiben: Nativ zieht das Banner seit NW10.2 mit über die Treppe, das prüft `rust/crates/k3c-sim/src/island/squad_stairs_tests.rs`.
7. Verwaiste Zeilen #![allow(clippy::unimplemented)] und Vermerke „wartet auf RU“ in den Testdateien von k3c-sim streichen, Kommentar in tests/kein_platzhalter.rs anpassen.
8. Deckt ein neuer Test einen Fehler im Spielcode auf: Test nicht zurechtbiegen, sondern den Fall mit #[ignore] und Beschreibung des Fehlers lassen und unter „Für den Hauptrechner“ melden.
9. cargo test -p k3c-sim -p k3c-balance, dann einmal check:diff.

## Fertig, wenn

- [ ] AC-04: rg "wartet auf RU|Port offen" findet in k3c-sim und k3c-balance nichts mehr.
- [ ] AC-04: Die fünf Sim-Tests laufen ohne #[ignore] und haben einen vollen Rumpf, oder ein gefundener Spielfehler steht unter „Für den Hauptrechner“.
- [ ] AC-04: cargo test -p k3c-sim -p k3c-balance ist grün, testdata ist unverändert.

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
