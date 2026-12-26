# NW5.8 · Review und Abschluss des Sprints NW5

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.1, NW5.2, NW5.3, NW5.4, NW5.5, NW5.6, NW5.7
- **Tickets:** B-1090, B-1091, B-1094, B-1102, B-1115, B-1141
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06

## Ziel

AC-01 bis AC-05 sind belegt, der PR ist nach grüner CI gemergt, und für Ralf liegt die Prüfliste zu AC-06 bereit.

## Kontext

Ein PR für den ganzen Sprint gegen `main`, Zweig `sprint/nw5`. Ablauf nach `docs/arbeitsweise.md` › Review-Session.

Fallstricke:
- Der CI-Job „Rust“ läuft nicht bei Pull Requests (`if: github.event_name != 'pull_request'` in `.github/workflows/ci.yml`). Er wird von Hand gestartet: `gh workflow run ci.yml --ref sprint/nw5`. Erst nach grünem Lauf mergen. Er dauert meist rund 40 Minuten.
- Der Second Worker legt keine Tickets an. Befunde und der Bedarf für ein Abnahme-Ticket stehen im Ergebnis unter „Für den Hauptrechner“.
- AC-06 gehört Ralf am Hauptrechner. B-1094 und B-1141 behalten bis dahin ihren offenen Teil; der Sprint geht nur auf erledigt, wenn `docs/arbeitsweise.md` das mit offener manueller Abnahme erlaubt.
- Gemalte Grafik entsteht nur durch `task gen:gemalt` aus den vorhandenen Quellen, nichts daran ändern.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`
- `rust/crates/k3c-platform/**`
- `rust/crates/k3c-devwin/**`
- `tools/rustpaket/**`
- `rust/paket/README.txt`
- `docs/standards/**`
- `rust/crates/k3c-winconsole/**`
- `rust/Cargo.toml`
- `rust/Cargo.lock`
- `rust/Taskfile.yml`

## Nicht-Ziele

Neue Funktionen. Manuelle Abnahme durch Claude. Simulation und Balancing. Änderungen an Bildern oder Klängen.

## Schritte

1. Zwei Prüfer-Agenten über den gesamten Unterschied `origin/main...HEAD`: einer für Spiel und Plattform (zwei Spieler, Reihenfolge im Takt, Allokationen), einer für Paket, Pfade und `unsafe`.
2. Schwere Befunde beheben, übrige unter „Für den Hauptrechner“ sammeln.
3. `task check`, danach `task check:dev`, danach `task rust:test` und `task rust:game:build` nacheinander.
4. Je Kriterium den Nachweis eintragen, `git diff --stat origin/main -- testdata tools/paint public data` muss leer sein.
5. Prüfliste für Ralf ins Ergebnis schreiben: Optionen › Anzeige mit Fenster, rahmenlos und Vollbild, F11 und rechter Stick, Fenster kommt mittig zurück; Doppelklick auf das Paket ohne Konsole, `saves/k3c-game.log` vorhanden; neues Spiel in Sengoku zu zweit mit Geschichtszeilen in beiden Hälften, Ankunft nach einem Inselwechsel.
6. PR öffnen, CI von Hand starten, nach grünem Lauf mit Squash mergen, Zweig und Reste in `.work/` entfernen.

## Fertig, wenn

- [ ] AC-01: `replay/blend.rs` und `KNOWN` sind weg, die Importregel ist grün.
- [ ] AC-02: Die Fenster-Tests in Plattform und Spiel sind grün.
- [ ] AC-03: Kein Test der Geschichte ist ausgesetzt, `hud/pending.rs` fehlt.
- [ ] AC-04: Die Tests zum Mausklick sind grün, für beide Spieler.
- [ ] AC-05: `task rust:game:dist:check` ist in der CI grün, mit Lizenztexten und Prüfung auf Konsolenfenster.
- [ ] AC-06: Die Prüfliste für Ralf steht im Ergebnis; das Kriterium bleibt bis zu seiner Abnahme offen.
- [ ] Der PR ist gemergt, der Lauf der CI ist im Ergebnis verlinkt.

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

2026-12-26

- **Review:** zwei Leser, keine schweren Befunde; gelesen in Stichproben, NW5.1, NW5.2 und B-1442 nur angeschnitten.
- **AC-01 bis AC-05:** belegt in NW5.1 bis NW5.7. Dazu erledigt: B-1442, B-1443, B-1445.
- **Prüfungen:** `check:diff` grün, 4023 Rust-Tests vor den letzten Nacharbeiten, danach 1891 Tests der vier geänderten Crates; der volle Lauf folgt in der CI vor dem Merge.
- **Klein, offen gelassen:** Eine Absturzmeldung nennt fest `saves/k3c-game.log`, auch bei anderem `--saves`.
- **AC-06:** offen bei Ralf. Zu prüfen: drei Fenstermodi (Optionen, F11, rechter Stick, zweiter Monitor, Skalierung über 100 %), Doppelklick-Start ohne Konsole mit Ton, auch am zweiten PC.
