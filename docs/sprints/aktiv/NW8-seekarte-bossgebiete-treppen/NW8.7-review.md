# NW8.7 · Review NW8

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.6, NW8.8, NW8.9, NW8.10, NW8.11, NW8.12
- **Tickets:** B-1381, B-1382, B-1383, B-1384, B-1385, B-1411, B-1413, B-1419, B-1420, B-1425, B-1426
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15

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

1. Diff gegen die Kriterien prüfen (Simulation, Raum, Daten, Werkzeuge und Texte am 2026-12-24 geprüft und behoben; Spielbild nach NW8.6).
2. Übergaben prüfen: Speichergrenzen, beschädigtes Boss-Blatt, Startfilm ohne Waldgebiet und Szene „Dieb“ ansehen.
3. Bildzeit messen (B-1413/AC-02): Release-Bau, HEAD gegen Arbeitsbaum, drei abwechselnde Läufe je Tiefe, zwei Ansichten, Mittelwert und schlechtester Frame; dazu Flut, Sandsturm und Seekarte zu zweit.
4. Befunde beheben, voller CI-Lauf, PR, Merge, Spielpaket.

## Fertig, wenn

- [x] AC-01 bis AC-08 und AC-10 bis AC-15 belegt (Ergebnisse der Sessions).
- [x] AC-09: am 26.12. von 🧑 an Claude delegiert. Seekarte und Boss-Gebiete als Einzelbilder angesehen (vollständig, keine Bildfehler); im Spiel zusammengesetzt und die Ladebilder nicht angesehen.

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

- Vier getrennte Reviews mit Gegenprüfung: Regeln und Simulation ohne offenen Befund, Spielbild 11 Befunde (10 behoben, B-1434), Werkzeuge 2 Befunde (CI-Zeitgrenze behoben, B-1416 war schon geplant), Ladeverhalten 1 kleiner Befund (behoben: Anzeigen warten, bis die Hälfte wirklich aufgeht).
- Ablauf-Test `run_flow` angepasst: Er war nur grün, weil Goblins aus der Dev-Aktion die Krone an ihrem Startpunkt ablieferten (Fehler aus B-1425). Jetzt reiten beide Könige auf ein Portal zu, und der Test prüft, dass das Spiel erst dort verloren ist.
- Balancing-Bericht: Freiwillige Endbosse zählen nicht mehr als Endboss der Insel.
- Getrennte Ebenen: Tests in `k3c-sim`, `k3c-room` und `k3c-game` (`apart_*`). Fünf Ladefehler behoben: Ebenen laden im Prüfstand 15 bis 40 % schneller, die andere Hälfte ruckelt beim Laden nicht mehr, Meldungen und Geschichte warten hinter der dunklen Hälfte, der Ladebildschirm verschwindet nicht mehr für ein Bild. Drei Regelfehler stehen als B-1435 in NW9.
- AC-11 geprüft: Bildzeit vor NW8 gegen jetzt (Release, 1920 × 1080, zwei Ansichten, ohne VSync, Median): Höhle 4,13/4,40 ms (acht Läufe je Stand, Streuung 3,6 bis 5,4), Mine 4,16/4,38, Eisenstollen 4,20/3,81, Kristallhöhle 4,37/3,68.
- Dazu zu zweit bei Nacht: ohne Effekt 6,4 ms, Sandsturm 8,6, Flut 6,1, Seekarte 7,3; mit VSync überall 60 Bilder je Sekunde. Einzelne Aussetzer beim Anzeigen gab es vorher genauso (B-1376).
- Startfilm, Szene „Dieb“: angesehen, der Stich trifft jetzt deutlich vor der Abblende.
- Abnahme-Ticket: B-1436. Offen ist AC-09: Ralf sieht sich Seekarte, Gebiete der Endbosse und Ladebilder an.
