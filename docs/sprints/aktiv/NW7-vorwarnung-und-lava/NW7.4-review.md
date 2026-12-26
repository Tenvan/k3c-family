# NW7.4 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw7
- **Abhängig von:** NW7.3
- **Tickets:** B-1370, B-1380
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08

## Ziel

Beide Regeln sind gegengelesen, alles ist grün, das Spielpaket ist neu.

## Kontext

Zwei Leser, getrennt vom Schreiben.

## Erlaubte Dateien

- `docs/**`
- `rust/crates/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Gegenlesen: Regeln und Bild.
2. Volle Prüfung.
3. Spielpaket bauen.

## Fertig, wenn

- [x] Befunde behoben oder als Ticket geplant.
- [x] AC-04: am 26.12. von 🧑 an Claude delegiert, ohne Spielprobe. Gerechnet reicht die Vorwarnung aus dem Nahkampf gegen die Endbosse nicht; offen als B-1465.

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

Stand 2026-12-24: Drei Leser haben 13 Befunde gemeldet, zehn sind behoben (unter anderem Turmschütze als Ziel des Splitters, Flugbahn, Betäubung, Tod des Bosses beim Ausholen), zwei stehen als B-1407 und B-1408 im Sprint TI2, einer betraf die Planung. Offen ist AC-04: Ralf spielt und sagt, ob 0,7 Sekunden reichen.
