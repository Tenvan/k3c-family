# NW9.3 · Fließender Waldrand

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** –
- **Tickets:** B-1390
- **Kriterien:** AC-04

## Ziel

Der Wald öffnet sich weich ins Licht.

## Kontext

`world/painted/woods.rs` (Waldgrund, Licht am Rand), `cover.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-game/src/render/**`
- `tools/paint/assets/**`
- `data/painted/**`

## Nicht-Ziele

Neue Bäume.

## Schritte

1. Ursache der Kante belegen.
2. Ausblenden und Strahlen am Rand neu, in allen Tageszeiten ansehen.

## Fertig, wenn

- [x] AC-04: Test und Vergleichsbilder.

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

- **Ursache:** Die Strahlen fielen am Rand auf 0,9 Unit von voll auf null, senkrecht statt entlang des Strahls; der Waldgrund war wolkig und gelbgrün vor blauer Landschaft.
- **AC-04:** Ein weicher Schleier (`woods.rs › veil`, Umkreis 9 Units) steuert Waldgrund, Strahlen, Nebel und ferne Bäume. Tests für Stetigkeit an beiden Rändern, Lichtungen, jede Tageszeit und das Fällen; ein Grafiktest war mit dem alten Shader rot.
- **Bilder:** 16 Fälle (Morgen, Mittag, Abend, Nacht), zu zweit, Blutmond, Sandsturm, Regen, Ritt über den Rand. Die Tiefen sind punktgleich geblieben. Vorschau S668.
- **Messung:** Intel-Grafik, zwei Ansichten, Median 5,31 → 5,27 ms (1080p). Der schlechteste Frame war wegen paralleler Last nicht belastbar messbar.
- **Ungeprüft:** Wälder der eigenen Welten und Flut mit dem neuen Rand. B-1390/AC-02 (Ralfs Urteil) steht aus.
