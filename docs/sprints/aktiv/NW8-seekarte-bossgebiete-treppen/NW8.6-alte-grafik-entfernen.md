# NW8.6 · Alte Grafik entfernen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.3, NW8.4, NW8.5
- **Tickets:** B-1383
- **Kriterien:** AC-04, AC-08

## Ziel

In der gemalten Welt ist nirgends mehr alte Grafik zu sehen.

## Kontext

Liste der Stellen aus der Bestandsaufnahme vom 2026-12-24.

## Erlaubte Dateien

- `public/grafik/**`
- `data/paper.json`
- `tools/paper/**`
- `tools/k3c-studio/**`
- `rust/tools/**`
- `rust/crates/k3c-game/src/**`
- `tests/**`

## Nicht-Ziele

Eingefrorene Vergleichsdaten; Laden, Zeichenwege und Dateien der alten Grafik (B-1427, NW14).

## Schritte

1. Krone, Angriffsbanner, Schild, Beute, Welt-Skins, Tasten der Seekarte und Münz-Symbol gemalt zeichnen.
2. Hochformat-Stücke der Seekarte samt Tests entfernen, Lage des Schiffs in der Bildhälfte.
3. Paketprüfung um die fehlenden gemalten Gruppen ergänzen.
4. Test über alle Welten und Ebenen: kein Papierblatt angefragt.
5. Getrenntes Review.

## Fertig, wenn

- [x] AC-04: Test `gemalte_welt_fragt_kein_altes_bild_an` (`game/old_art_tests.rs`).
- [x] AC-08: `testdata/golden/` unverändert; `testdata/rust/e2e/flow.json` ändert NW8.12 (B-1426), nicht diese Session.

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

Stand 2026-12-25:

- AC-04 geprüft: Vier Welten mal fünf Ebenen für zwei Spieler bei Tag und Nacht, dazu letzte Insel, Sieg, Niederlage, Startfilm und Menü-Kulisse fragen kein Papierblatt und kein Rig an. Gegenprobe ohne gemalte Stücke wird rot. Bis zum ersten vollen CI-Lauf nur lokal belegt.
- Benannte Ausnahmen ohne gemaltes Blatt: Pfeil, Schein und Funken der Flaschenpost (fällt mit B-1389 weg) und Wolkenbank des Taifuns (B-1417).
- Goldene Tasten in der Seekarte, das Schiff liegt frei neben der Insel, Hochformat ist entfernt; unter der offenen Karte schweigt die Anzeige.
- CI und Release malen die Bilder jetzt vor den Tests und brechen ab, wenn welche fehlen (`K3C_PAINTED_REQUIRE`).
- Getrenntes Review: fünf Befunde, alle behoben. Die Palme in Ägypten folgt mit B-1417.
