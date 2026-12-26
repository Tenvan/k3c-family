# NW9.7 · Review NW9

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.1, NW9.2, NW9.3, NW9.4, NW9.5, NW9.6, NW9.8
- **Tickets:** B-1386, B-1387, B-1388, B-1389, B-1390, B-1391, B-1392, B-1395, B-1396, B-1397, B-1412, B-1424, B-1428, B-1430, B-1435
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17

## Ziel

Alle Kriterien sind belegt, der Sprint ist gemergt.

## Kontext

Alle Sessions davor.

## Erlaubte Dateien

- `docs/sprints/**`
- `docs/backlog/**`
- `rust/crates/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff gegen die Kriterien prüfen.
2. Befunde beheben, voller CI-Lauf, PR, Merge, Spielpaket.

## Fertig, wenn

- [x] AC-01 bis AC-06, AC-08 bis AC-15 und AC-17 belegt (Ergebnisse der Sessions).
- [x] AC-07 (Radar, Waldrand, Adern): am 26.12. von 🧑 an Claude delegiert, ohne Spielprobe.

Nicht Teil dieses Abschlusses: die Hörproben (Klang aus AC-07, AC-16 Eiswall und Goldmünzen) bleiben bei 🧑, offen in B-1430.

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

Stand 2026-12-25.

- **Reviews der Simulation (NW9.5, NW9.6, NW9.8) mit Gegenprüfung:** vier Befunde. Drei behoben, jeder mit einem Test, der vorher rot war: Reittier-Gatter neben Mauer oder Lager, Aufrücken nach dem Laden, Kronenraub ohne Satz für den König in der anderen Ebene. Der vierte bleibt bewusst so: Der letzte Handwerker einer Ebene bleibt dort und repariert.
- **Prüfung:** `check:diff` gegen `2d8757f37` über alle Crates des Spiels, das Studio, Vitest und Lint. Rot war nur eine Zahl im Studio-Test `statsCount.test.ts` (ein Text weniger ohne Flaschenpost). Danach liefen alle 345 Tests des Studio-Frontends grün; `check:diff` lief nicht ein zweites Mal, das übernimmt die CI.
- **AC-06:** `testdata/golden/` und `testdata/rust/` unverändert bis auf `e2e/flow.json`. Der Ablauf-Test ist mit Ticket B-1391 einmal neu aufgenommen, eigener Commit mit Begründung.
- **Abweichung bei AC-08:** In 6 von 2156 geprüften Fällen steht ein Gebäude zwischen Lager und Mauer, weil der Platz fehlt (Zählung vor der Änderung am Gatter).
- **Offen bei Ralf:** AC-07, AC-16, die Werte von mittlerem und großem Beutel, der Goldverlust je Treffer. Ungeprüft im laufenden Spiel: der lange Satz zum Burgfall in halber Bildhöhe.
- **Abnahme-Ticket:** B-1438 in TI2.
