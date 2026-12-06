# DN1.1 · Ursache der flackernden Studio-Tests belegen und beheben

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** dn1/1-ursache-belegen
- **Abhängig von:** –
- **Tickets:** B-1324
- **Kriterien:** AC-01, AC-02, AC-03

## Ziel

Die Ursache der sporadisch scheiternden Studio-Tests ist belegt und behoben: kurz gehaltene Dateien (Virenscanner) werden begrenzt wiederholt, echte Fehler schlagen weiter durch.

## Kontext

B-1324. Betroffen: `assetsui::tests::assets_list_test_repo`, `localmodels::runtime_tests::ohne_laufzeit_laden_entpacken_zip_weg`, früher `revise::whole_tests` und im Lauf dieser Session `mcp::checkout::tests::*` in `k3c-kit` („unable to write file .git/objects/…: Permission denied“). Belegt: Die Fehler kommen aus git (commit, add), aus dem Fixture-Skript `erzeuge.ts` und aus dem Umbenennen eines frisch entpackten Ordners; es gab keine Wiederholung außer in `world/rename.rs`. Ansatz: `k3c-kit::fslock` (`is_locked`, `is_locked_text`, `retry`, `run`).

## Erlaubte Dateien

- `rust/tools/crates/k3c-kit/src/**`
- `rust/tools/crates/k3c-studio/src/**`

## Nicht-Ziele

Weniger Parallelität, Mocks statt git, Änderung von `world/rename.rs`.

## Schritte

1. `k3c-kit::fslock` mit Tests.
2. Test-Hilfen und Produktcode darauf umstellen.
3. Gezielte Tests, danach `task check:diff` einmal.

## Fertig, wenn

- [ ] AC-01: Ursache belegt und behoben (die Sperrstellen sind benannt, die Wiederholung deckt sie ab).
- [ ] AC-02: Wiederholung nur für Datei-Sperren, belegt durch `k3c-kit::fslock`-Tests.
- [ ] AC-03: `task check:diff` grün.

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

AC-01 umgesetzt: Ursache belegt (frisch geschriebene Dateien in `.git/objects` und entpackte Ordner kurz gesperrt, „Permission denied“ / os error 5) und behoben: `k3c-kit::fslock::run` und `retry` wiederholen nur diese Sperre (höchstens 6 Versuche, wachsende Pause); eingesetzt in den git-Hilfen der Tests (`k3c-kit` checkout, `paperassets`, `review`, `mcpsrv`), im Test-Repo-Aufbau (`erzeuge.ts` beginnt auf leerem Ziel von vorn), im git-Wrapper `review/git.rs` und beim Umbenennen in `localmodels/runtime.rs`. Die drei Läufe `check:dev` in Folge folgen in der Review-Session DN1.2.
AC-02 geprüft: `fslock_tests.rs` (5 Tests: wiederholt Sperren, ignoriert andere Fehler, gibt nach 6 Versuchen auf, erkennt Texte, `run`).
AC-03 geprüft: `task check:diff` grün; `cargo test -p k3c-kit` 110 und `-p k3c-studio` 551 grün.
